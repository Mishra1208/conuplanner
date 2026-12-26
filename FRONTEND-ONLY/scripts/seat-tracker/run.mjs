// Records seat changes for every course, so "Will it open?" can launch with real data.
// Runs in GitHub Actions next to the seat alerts. Sends no emails and reads no student data.
//
//   node scripts/seat-tracker/run.mjs            check and record
//   node scripts/seat-tracker/run.mjs --dry-run  check only, save nothing (needs no database)
//
// Each run:
//   1. the 10 test courses: status every run, exact seat counts every 30 minutes
//   2. Concordia's official file, once an hour
//   3. all other courses, a few subjects at a time, so each is seen about every 3 hours
import { readFileSync } from 'node:fs';
import { fetchSeatsWithCounts, fetchSubject } from '../../scraper/concordiaHttp.mjs';
import { recordStatuses } from '../../src/lib/seatHistory.mjs';
import { TEST_COURSES, addChange, applyValues, dueSearches, logId, splitSearch, trackingId } from '../../src/lib/seatTracking.mjs';
import { currentTerm, isTermOpen } from '../../src/lib/terms.mjs';
import { connect } from '../seat-alerts/firestore.mjs';
import { compareOfficial, readOfficial } from './official.mjs';

const MINUTE = 60 * 1000;
const COUNTS_EVERY = 28 * MINUTE;
const OFFICIAL_EVERY = 55 * MINUTE;
const OFFICIAL_URL = 'https://opendata.concordia.ca/datasets/sis/CU_SR_OPEN_DATA_SCHED.csv';
const PAUSE_MS = 500; // One request at a time, with a rest, to go easy on Concordia.
const MAX_FAILURES = 3; // In a row: Concordia is struggling, so leave it alone until the next run.
const dryRun = process.argv.includes('--dry-run');
const budgetMs = Number(process.env.SWEEP_SECONDS ?? 240) * 1000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const term = currentTerm().code;

function note(log, text) {
    console.log(text);
    log.messages.push([new Date().toISOString(), text]);
}

async function checkTestCourses(detail, log) {
    const countsDue = Date.now() - (detail.countsAt ?? 0) >= COUNTS_EVERY;
    let sectionsSeen = 0;
    let changed = 0;
    let failed = 0;
    for (const course of TEST_COURSES) {
        try {
            const keyOf = (s) => `${course}|${s.classNbr}`;
            // A new status also asks for the counts, to see what caused it.
            const sections = await fetchSeatsWithCounts(term, ...course.split(' '), (s) => (
                countsDue || detail.sections[keyOf(s)]?.status !== s.status));
            for (const s of sections) {
                // An unreadable status is not a change.
                const values = { name: s.section, ...(s.status !== 'Unknown' && { status: s.status }), ...s.counts };
                for (const [what, before, after] of applyValues(detail.sections, keyOf(s), values)) {
                    changed++;
                    addChange(log, [new Date().toISOString(), 'test', course, s.classNbr, s.section, what, before, after]);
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
    if (countsDue && failed < TEST_COURSES.length) detail.countsAt = Date.now();
    note(log, `Test courses: ${sectionsSeen} sections${countsDue ? ' with seat counts' : ''}, ${changed} changes, ${failed} failed`);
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

async function saveSubject(db, key, courses, log) {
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
    if (changed) await db.saveTracking(id, saved);
}

async function sweep(db, state, log, deadline) {
    const keys = JSON.parse(readFileSync(new URL('./searches.json', import.meta.url), 'utf8'));
    const queue = dueSearches(keys, state.searches);
    let done = 0;
    let classes = 0;
    let failures = 0;
    while (queue.length > 0 && Date.now() < deadline && failures < MAX_FAILURES) {
        const key = queue.shift();
        const started = Date.now();
        let courses;
        try {
            courses = await fetchSubject(term, ...key.split(' '));
            failures = 0;
        } catch (error) {
            failures++;
            state.searches[key] = { ...state.searches[key], failedAt: Date.now() };
            note(log, `Could not check ${key}: ${error.message}`);
            await sleep(PAUSE_MS);
            continue;
        }
        if (courses === null) {
            state.searches[key] = { split: true };
            queue.unshift(...splitSearch(key));
        } else {
            const count = Object.values(courses).reduce((sum, sections) => sum + sections.length, 0);
            // Database errors are not caught: they must turn the run red.
            if (count > 0) await saveSubject(db, key, courses, log);
            state.searches[key] = { at: started, classes: count, courses: Object.keys(courses).length, ms: Date.now() - started };
            classes += count;
            done++;
        }
        await sleep(PAUSE_MS);
    }
    if (failures >= MAX_FAILURES) note(log, 'Concordia is slow or failing, so the rest waits for the next run');
    note(log, `All courses: ${done} searches, ${classes} classes, ${queue.length} still waiting`);
}

function practiceDatabase() {
    const documents = {};
    return {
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
    if (state.term !== term) Object.assign(state, { term, searches: {} });

    try {
        await checkTestCourses(detail, log);
        await checkOfficialFile(state, detail, log);
        await sweep(db, state, log, started + budgetMs);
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
