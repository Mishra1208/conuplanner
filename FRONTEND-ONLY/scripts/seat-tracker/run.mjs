// Records seat changes for every course, so "Will it open?" can launch with real data.
// Runs in GitHub Actions next to the seat alerts. Sends no emails and reads no student data.
//
//   node scripts/seat-tracker/run.mjs            check and record
//   node scripts/seat-tracker/run.mjs --dry-run  check only, save nothing (needs no database)
//
// Each run:
//   1. the 10 test courses: status every run, exact seat counts every 30 minutes
//   2. about every 30 minutes, exact counts for the full classes of courses students set alerts for,
//      and for every class of the courses with reserved seats that should open soon
//   3. Concordia's official file, once an hour
//   4. all other courses, a few subjects at a time, so each is seen about every 3 hours,
//      with exact seat counts for full classes about twice a day, and every class's note about once a day
import { readFileSync } from 'node:fs';
import { fetchSeatsWithCounts, fetchSubject } from '../../scraper/concordiaHttp.mjs';
import { loadTerms } from '../../scraper/concordiaTerms.mjs';
import { recordStatuses } from '../../src/lib/seatHistory.mjs';
import { RESERVED_COURSES, TEST_COURSES, addChange, applyInfo, applyValues, countsDue, dueFollowed, dueSearches, infoDue, logId, splitSearch, trackingId } from '../../src/lib/seatTracking.mjs';
import { currentTerm, isTermOpen } from '../../src/lib/terms.mjs';
import { connect } from '../seat-alerts/firestore.mjs';
import { compareOfficial, readOfficial } from './official.mjs';

const MINUTE = 60 * 1000;
const COUNTS_EVERY = 28 * MINUTE;
const OFFICIAL_EVERY = 55 * MINUTE;
const OFFICIAL_URL = 'https://opendata.concordia.ca/datasets/sis/CU_SR_OPEN_DATA_SCHED.csv';
const FOLLOWED_BUDGET_MS = 90 * 1000; // per run; courses that do not fit go first next time
const INFO_PER_RUN = 150; // Classes opened only for their note. Full classes are opened for their counts anyway.
const COUNT_PAUSE_MS = 100;
const PAUSE_MS = 500; // One request at a time, with a rest, to go easy on Concordia.
// Opening a class from a list of 184 took Concordia 17 seconds, but under 1 from its own course's list.
const BIG_LIST = 80;
const MAX_FAILURES = 3; // In a row: Concordia is struggling, so leave it alone until the next run.
const dryRun = process.argv.includes('--dry-run');
const budgetMs = Number(process.env.SWEEP_SECONDS ?? 240) * 1000;
const COUNTS_EXTRA_MS = 2 * MINUTE; // Counts for the last subject may run over. GitHub stops the job at 9 minutes.

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
await loadTerms(); // so recording moves to a new term by itself
const term = currentTerm().code;

function note(log, text) {
    console.log(text);
    log.messages.push([new Date().toISOString(), text]);
}

async function checkTestCourses(detail, log) {
    const allCounts = Date.now() - (detail.countsAt ?? 0) >= COUNTS_EVERY;
    let sectionsSeen = 0;
    let changed = 0;
    let failed = 0;
    for (const course of TEST_COURSES) {
        try {
            const keyOf = (s) => `${course}|${s.classNbr}`;
            // A new status also asks for the counts, to see what caused it.
            const sections = await fetchSeatsWithCounts(term, ...course.split(' '), (s) => (
                allCounts || detail.sections[keyOf(s)]?.status !== s.status));
            for (const s of sections) {
                // An unreadable status is not a change.
                const values = { name: s.section, ...(s.status !== 'Unknown' && { status: s.status }), ...s.counts };
                for (const [what, before, after] of applyValues(detail.sections, keyOf(s), values)) {
                    changed++;
                    addChange(log, [new Date().toISOString(), 'test', course, s.classNbr, s.section, what, before, after, s.counts?.cap]);
                    console.log(`${course} ${s.section} (${s.classNbr}) ${what}: ${before} -> ${after}`);
                }
            }
            sectionsSeen += sections.length;
        } catch (error) {
            failed++;
            note(log, `Could not check ${course}: ${error.message}`);
        }
        await sleep(PAUSE_MS);
    }
    if (allCounts && failed < TEST_COURSES.length) detail.countsAt = Date.now();
    note(log, `Test courses: ${sectionsSeen} sections${allCounts ? ' with seat counts' : ''}, ${changed} changes, ${failed} failed`);
}

/** Saves a full class's numbers and logs what changed since the last count. */
function saveCounts(counts, key, scope, course, section, values, log) {
    for (const [what, before, after] of applyValues(counts, key, values)) {
        addChange(log, [new Date().toISOString(), scope, course, section.classNbr, section.section, what, before, after, values.cap]);
    }
    Object.assign(counts[key], { at: Date.now(), status: section.status });
}

async function countFollowed(followedCourses, detail, log) {
    const { at, counts } = detail.followed ??= { at: {}, counts: {} };
    const stopAt = Date.now() + FOLLOWED_BUDGET_MS;
    const queue = dueFollowed(followedCourses, at);
    let counted = 0;
    let failures = 0;
    let done = 0;
    for (const course of queue) {
        if (Date.now() >= stopAt || failures >= MAX_FAILURES) break;
        const keyOf = (s) => `${course}|${s.classNbr}`;
        try {
            const sections = await fetchSeatsWithCounts(term, ...course.split(' '), (s) => (
                RESERVED_COURSES.includes(course) ? s.status !== 'Unknown' : countsDue(s.status, counts[keyOf(s)], Date.now(), 0)));
            for (const s of sections.filter((section) => section.counts)) {
                saveCounts(counts, keyOf(s), 'alert', course, s, s.counts, log);
                counted++;
            }
            at[course] = Date.now();
            done++;
            failures = 0;
        } catch (error) {
            failures++;
            note(log, `Could not count ${course}: ${error.message}`);
        }
        await sleep(PAUSE_MS);
    }
    if (queue.length > 0) note(log, `Alerted and reserved courses: ${counted} classes counted in ${done} courses, ${queue.length - done} still waiting`);
}

async function checkOfficialFile(state, detail, log) {
    const official = state.official ??= { tries: 0, answers: 0 };
    if (Date.now() - (official.triedAt ?? 0) < OFFICIAL_EVERY) return;
    official.triedAt = Date.now();
    official.tries++;
    try {
        const head = await fetch(OFFICIAL_URL, { method: 'HEAD', signal: AbortSignal.timeout(15000) });
        if (!head.ok) throw new Error(`HTTP ${head.status}`);
        official.answers++;
        const version = head.headers.get('last-modified') ?? head.headers.get('etag') ?? `size ${head.headers.get('content-length')}`;
        if (version === official.version) return note(log, `Official file: no new version since ${version}`);
        const res = await fetch(OFFICIAL_URL, { signal: AbortSignal.timeout(90000) });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const classes = readOfficial(await res.text(), term, TEST_COURSES);
        note(log, `Official file: new version ${version}, ${Object.keys(classes).length} classes for the test courses`);
        for (const line of compareOfficial(classes, official.classes, detail.sections)) note(log, `Official file: ${line}`);
        Object.assign(official, { version, classes });
    } catch (error) {
        const noAnswer = error.name === 'TimeoutError' || error.cause?.code === 'UND_ERR_CONNECT_TIMEOUT';
        note(log, `Official file: not available (${noAnswer ? 'the server did not answer' : error.cause?.code ?? error.message})`);
    }
}

/** Opens the classes whose numbers or note are due. Returns how many of each; the rest wait for the next visit. */
async function readClasses(subject, { courses, readClass }, { counts, info }, log, stopAt, countedElsewhere, infoLeft) {
    const isBig = Object.values(courses).flat().length > BIG_LIST;
    const done = { counted: 0, info: 0, infoOnly: 0 };
    let planned = 0;
    let failures = 0;
    for (const [number, sections] of Object.entries(courses)) {
        const course = `${subject} ${number}`;
        const wantsCounts = (s) => !countedElsewhere.has(course) // every 30 minutes, see above
            && countsDue(s.status, counts[s.classNbr]);
        const due = sections.filter((s) => wantsCounts(s) || (infoDue(info[s.classNbr]) && planned++ < infoLeft));
        if (due.length === 0) continue;
        let read = readClass;
        if (isBig) {
            // One search for the whole course, made when its first class is read.
            let found;
            read = async (classNbr) => {
                found ??= await fetchSeatsWithCounts(term, subject, number, (s) => due.some((d) => d.classNbr === s.classNbr));
                const section = found.find((s) => s.classNbr === classNbr);
                if (!section) throw new Error('no longer listed');
                return section;
            };
        }
        for (const s of due) {
            if (Date.now() >= stopAt || failures >= MAX_FAILURES) return done;
            try {
                const page = await read(s.classNbr);
                if (wantsCounts(s)) {
                    saveCounts(counts, s.classNbr, 'all', course, s, page.counts, log);
                    done.counted++;
                } else {
                    done.infoOnly++;
                }
                const newNote = applyInfo(info, s.classNbr, page.info, page.counts);
                if (newNote) addChange(log, [new Date().toISOString(), 'all', course, s.classNbr, s.section, 'note', ...newNote]);
                done.info++;
                failures = 0;
            } catch (error) {
                failures++;
                note(log, `Could not open ${course} (${s.classNbr}): ${error.message}`);
            }
            await sleep(COUNT_PAUSE_MS);
        }
    }
    return done;
}

async function saveSubject(db, key, result, log, stopAt, countedElsewhere, infoLeft) {
    const { courses } = result;
    const id = trackingId(term, key);
    const saved = (await db.getTracking(id)) ?? { courses: {} };
    const [subject] = key.split(' ');
    const now = new Date();
    let changed = false;
    for (const [number, sections] of Object.entries(courses)) {
        const course = `${subject} ${number}`;
        const before = saved.courses[number];
        const next = recordStatuses(before, sections, now);
        if (!next) continue;
        changed = true;
        saved.courses[number] = next;
        if (TEST_COURSES.includes(course)) continue; // already logged, more precisely
        for (const s of sections) {
            const old = before?.sections[s.classNbr]?.status;
            const status = next.sections[s.classNbr]?.status;
            if (old && old !== status) addChange(log, [now.toISOString(), 'all', course, s.classNbr, s.section, 'status', old, status]);
        }
    }
    saved.counts ??= {};
    saved.info ??= {};
    const read = await readClasses(subject, result, saved, log, stopAt, countedElsewhere, infoLeft);
    if (changed || read.info > 0) await db.saveTracking(id, saved);
    return read;
}

async function sweep(db, state, log, deadline, countedElsewhere) {
    const keys = JSON.parse(readFileSync(new URL('./searches.json', import.meta.url), 'utf8'));
    const queue = dueSearches(keys, state.searches);
    let done = 0;
    let classes = 0;
    const read = { counted: 0, info: 0, infoOnly: 0 };
    let failures = 0;
    while (queue.length > 0 && Date.now() < deadline && failures < MAX_FAILURES) {
        const key = queue.shift();
        const started = Date.now();
        let result;
        try {
            result = await fetchSubject(term, ...key.split(' '));
            failures = 0;
        } catch (error) {
            failures++;
            state.searches[key] = { ...state.searches[key], failedAt: Date.now() };
            note(log, `Could not check ${key}: ${error.message}`);
            await sleep(PAUSE_MS);
            continue;
        }
        if (result === null) {
            state.searches[key] = { split: true };
            queue.unshift(...splitSearch(key));
        } else {
            const { courses } = result;
            const listMs = Date.now() - started;
            const count = Object.values(courses).reduce((sum, sections) => sum + sections.length, 0);
            // Database errors are not caught: they must turn the run red.
            if (count > 0) {
                const more = await saveSubject(db, key, result, log, deadline + COUNTS_EXTRA_MS, countedElsewhere, INFO_PER_RUN - read.infoOnly);
                for (const what of Object.keys(read)) read[what] += more[what];
            }
            state.searches[key] = { at: started, classes: count, courses: Object.keys(courses).length, ms: listMs };
            classes += count;
            done++;
        }
        await sleep(PAUSE_MS);
    }
    if (failures >= MAX_FAILURES) note(log, 'Concordia is slow or failing, so the rest waits for the next run');
    note(log, `All courses: ${done} searches, ${classes} classes, ${read.counted} full classes counted, ${read.info} class notes read, ${queue.length} still waiting`);
}

function practiceDatabase() {
    const documents = {};
    return {
        listHistory: async () => new Map([[`${term}_ENGR_391`], [`${term}_MECH_371`], [`${term}_PSYC_443`]]),
        getTracking: async (id) => documents[id] ?? null,
        saveTracking: async (id, data) => { documents[id] = structuredClone(data); },
    };
}

async function main() {
    if (!isTermOpen(term)) return console.log('No term is open for adding courses. Nothing to record.');
    const started = Date.now();
    const db = dryRun ? practiceDatabase() : await connect(process.env.FIREBASE_CLIENT_EMAIL, process.env.FIREBASE_PRIVATE_KEY);
    const today = logId();
    const detailId = `detail_${term}`;
    const [state, detail, log] = [
        (await db.getTracking('state')) ?? { startedAt: started, searches: {} },
        (await db.getTracking(detailId)) ?? { sections: {} },
        (await db.getTracking(today)) ?? { changes: [], messages: [] },
    ];
    // Seat history has one entry per course that students set alerts for, and no student data.
    const alerted = [...(await db.listHistory([term])).keys()].map((id) => id.split('_').slice(1).join(' '));
    const followed = [...new Set([...alerted, ...RESERVED_COURSES])];
    if (state.term !== term) Object.assign(state, { term, searches: {} });

    try {
        await checkTestCourses(detail, log);
        await countFollowed(followed, detail, log);
        await checkOfficialFile(state, detail, log);
        await sweep(db, state, log, started + budgetMs, new Set([...TEST_COURSES, ...followed]));
    } finally {
        state.lastRun = { at: started, seconds: Math.round((Date.now() - started) / 1000) };
        // The log goes first: it is the only copy of what changed.
        await db.saveTracking(today, log);
        await db.saveTracking(detailId, detail);
        await db.saveTracking('state', state);
    }
    console.log(`Finished in ${state.lastRun.seconds}s${dryRun ? ' (dry run, nothing saved)' : ''}`);
}

await main();
