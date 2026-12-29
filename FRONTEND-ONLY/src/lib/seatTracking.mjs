// Pure rules for the all-course seat test: what is due, what changed, and what it adds up to.
// Used by scripts/seat-tracker (records) and by /testing (shows the results).
//
// Firestore collection `seat_tracking`:
//   state                    { searches: { [key]: { at, classes, courses, ms, split, failedAt } }, lastRun, official }
//   detail_2264              the test courses: { countsAt, sections: { 'COMP 232|1452': { name, status, cap, ... } },
//                              and alerted or reserved ones: followed: { at: { 'ENGR 391': time }, counts: { 'ENGR 391|7': { at, status, cap, ... } } } }
//   2264_COMP_UGRD_200       { courses: { '232': history as in seatHistory.mjs }, counts: { '1452': { at, status, cap, ... } },
//                              info: { '1452': { at, note, shared: [{ course, classNbr, enrolled, waitlisted }], was?: [{ note, until }],
//                              numbers: [[time, enrolled, cap, waitlisted, waitCap]] } } } a line whenever a daily look finds new numbers
//   log_2026-12-26           { changes: [[time, scope, course, class, section, what, before, after, cap?]], messages: [[time, text]] }
import { montrealToday } from './terms.mjs';

export const TEST_COURSES = [
    'COMP 333', 'COMP 232', 'BIOL 203', 'POLI 208', 'INST 250',
    'COMP 248', 'COMP 249', 'ENGR 213', 'ENGR 371', 'COMM 217',
];

/**
 * Winter 2027 courses whose seats reserved for some programs should open to everyone around the start of term.
 * All their classes are counted, because one with reserved seats left says "Open" while others wait for them.
 */
export const RESERVED_COURSES = [
    'ENGR 245', 'MIAE 211', 'MIAE 221', // their notes give January 8 or 9
    'MATH 203', 'MATH 204', 'MATH 205', 'MATH 208', 'MATH 209', 'MATH 251', // "two weeks before classes begin"
];

const MINUTE = 60 * 1000;
// A little under 3 hours and 1 day, because runs start every 10 minutes and not on the dot.
export const SWEEP_MINUTES = 180;
const SWEEP_MS = (SWEEP_MINUTES - 5) * MINUTE;
const EMPTY_MS = (24 * 60 - 5) * MINUTE;
const RETRY_MS = 30 * MINUTE;
const FULL_COUNTS_MS = (12 * 60 - 5) * MINUTE;
const FOLLOWED_MS = 28 * MINUTE;
const INFO_MS = (24 * 60 - 5) * MINUTE;
const MAX_LOGGED_NOTE = 300; // the full text stays with the class
const LEVELS = {
    UGRD: ['200', '300', '400'],
    GRAD: ['500', '600', '700', '800'],
    CCCE: ['200', '300', '400', '500', '600', '700', '800'],
    PDEV: ['200', '300', '400', '500', '600', '700', '800'],
};
const MAX_LOG_CHANGES = 8000; // keeps a day inside Firestore's 1 MB per document

export const logId = (now = new Date()) => `log_${montrealToday(now)}`;
/** Every Montreal day from the first run to today, as YYYY-MM-DD. */
export function daysSince(startedAt, now = Date.now()) {
    const days = new Set();
    for (let at = startedAt; at < now; at += 12 * 60 * MINUTE) days.add(montrealToday(new Date(at)));
    return [...days.add(montrealToday(new Date(now)))];
}

export const trackingId = (term, key) => `${term}_${key.replaceAll(' ', '_')}`;

/** A subject with too many classes is searched one level at a time. */
export const splitSearch = (key) => LEVELS[key.split(' ')[1]].map((level) => `${key} ${level}`);

/** Searches to run now, the longest-waiting first. Subjects with no classes are only retried daily. */
export function dueSearches(keys, searches, now = Date.now()) {
    const all = keys.flatMap((key) => (searches[key]?.split ? splitSearch(key) : [key]));
    const waited = (key) => now - (searches[key]?.at ?? 0);
    return all
        .filter((key) => {
            const known = searches[key];
            if (known?.failedAt && now - known.failedAt < RETRY_MS) return false;
            return waited(key) >= (known?.classes === 0 ? EMPTY_MS : SWEEP_MS);
        })
        .sort((a, b) => waited(b) - waited(a));
}

/**
 * Whether to read a class's exact numbers now. Full classes are read twice a day: a class with a waitlist
 * keeps saying "Closed" when a student drops, so only the numbers show it. A new status is read right away.
 */
export function countsDue(status, known, now = Date.now(), every = FULL_COUNTS_MS) {
    if (status === 'Unknown') return false;
    if (known && known.status !== status) return true;
    return status !== 'Open' && now - (known?.at ?? 0) >= every;
}

/** Whether to read a class's note and shared classes now: about once a day. */
export const infoDue = (known, now = Date.now()) => now - (known?.at ?? 0) >= INFO_MS;

/**
 * Saves a class's info. The numbers also cover classes that say "Open": when seats reserved for a program
 * are released, their waitlists empty. Returns [before, after] if its note changed, else null. The first sighting is only a baseline.
 */
export function applyInfo(infos, classNbr, { note, shared }, counts, now = Date.now()) {
    const known = infos[classNbr];
    const changed = known !== undefined && known.note !== note;
    const was = changed ? [...(known.was ?? []), { note: known.note, until: now }] : known?.was;
    const latest = [counts.enrolled, counts.cap, counts.waitlisted, counts.waitCap];
    const numbers = known?.numbers ?? [];
    const isNew = latest.some((value, i) => value !== numbers.at(-1)?.[i + 1]);
    infos[classNbr] = { at: now, note, shared, numbers: isNew ? [...numbers, [now, ...latest]] : numbers, ...(was && { was }) };
    return changed ? [known.note, note].map((text) => text.slice(0, MAX_LOGGED_NOTE)) : null;
}

/** Alerted and reserved courses to count now, the longest-waiting first: about every 30 minutes. */
export const dueFollowed = (courses, countedAt, now = Date.now()) => courses
    .filter((course) => !TEST_COURSES.includes(course) && now - (countedAt[course] ?? 0) >= FOLLOWED_MS)
    .sort((a, b) => (countedAt[a] ?? 0) - (countedAt[b] ?? 0));

/** Saves new values for a section and returns [what, before, after] for each change. The first sighting is only a baseline. */
export function applyValues(sections, key, values) {
    const known = sections[key] ??= {};
    const changes = [];
    for (const [what, after] of Object.entries(values)) {
        const before = known[what];
        known[what] = after;
        if (before !== undefined && before !== after && what !== 'name') changes.push([what, before, after]);
    }
    return changes;
}

export function addChange(log, change) {
    if (log.changes.length < MAX_LOG_CHANGES) log.changes.push(change);
    else log.dropped = (log.dropped ?? 0) + 1;
}

export const toChange = ([time, scope, course, classNbr, section, what, before, after, cap]) => (
    { time, scope, course, classNbr, section, what, before, after, cap });

/** Every time a section opened, with how long it stayed open (null while still open). */
export function findOpenings(changes) {
    const bySection = new Map();
    for (const change of changes) {
        if (change.what !== 'status') continue;
        const key = `${change.course}|${change.classNbr}`;
        bySection.set(key, [...(bySection.get(key) ?? []), change]);
    }
    return [...bySection.values()].flatMap((list) => list
        .map((change, i) => ({ ...change, closedAt: list[i + 1]?.time ?? null }))
        .filter((change) => change.after === 'Open')
        .map((change) => ({
            ...change,
            minutes: change.closedAt && Math.round((new Date(change.closedAt) - new Date(change.time)) / MINUTE),
        })))
        .sort((a, b) => a.time.localeCompare(b.time));
}

/**
 * Every time spots were freed in a full class, and when it was seen full again (null if not yet).
 * Shows the net difference between two checks: a drop refilled in between is not seen.
 */
export function findDrops(changes, capOf = () => undefined) {
    const drops = [];
    const waiting = new Map(); // class -> its drops that are not refilled yet
    for (const change of changes) {
        if (change.what !== 'enrolled') continue;
        const cap = Number(change.cap ?? capOf(change));
        const [before, after] = [Number(change.before), Number(change.after)];
        const key = `${change.course}|${change.classNbr}`;
        if (after >= cap) {
            for (const drop of waiting.get(key) ?? []) drop.refilledAt = change.time;
            waiting.delete(key);
        }
        if (before < cap || after >= before) continue;
        const drop = { ...change, cap, spots: before - after, refilledAt: null };
        drops.push(drop);
        if (after < cap) waiting.set(key, [...(waiting.get(key) ?? []), drop]);
    }
    return drops;
}

/**
 * Answers the questions the test is for.
 * `changes` must be in time order. Lengths come only from the test courses, which are checked every 10 minutes.
 */
export function summarise(changes) {
    const test = changes.filter((c) => c.scope === 'test');
    const count = (what) => test.filter((c) => c.what === what).length;
    const testOpenings = findOpenings(test);
    const closedAgain = testOpenings.filter((o) => o.minutes !== null);
    const byHour = Array(24).fill(0);
    const hour = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: '2-digit', hourCycle: 'h23' });
    for (const c of test) byHour[Number(hour.format(new Date(c.time)))]++;
    const lengths = closedAgain.map((o) => o.minutes).sort((a, b) => a - b);
    return {
        counts: Object.fromEntries(['status', 'cap', 'enrolled', 'waitCap', 'waitlisted'].map((what) => [what, count(what)])),
        allOpenings: findOpenings(changes).length,
        testOpenings,
        closedAgain: closedAgain.length,
        medianOpenMinutes: lengths.length ? lengths[Math.floor(lengths.length / 2)] : null,
        // On average, how many of those a check every 3 hours would have seen.
        caughtBySweep: closedAgain.reduce((sum, o) => sum + Math.min(1, o.minutes / SWEEP_MINUTES), 0),
        byHour,
    };
}
