// What our own recorder has seen in a course's classes, in plain sentences for Seat Finder.
// Only things that happened. No usual times and no chances: those wait until we have data from a normal term (Beta 2).
import { sectionName } from './seatFacts.mjs';

const at = (time, options) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Toronto', ...options }).format(new Date(time));
export const shortDay = (time) => at(time, { month: 'short', day: 'numeric' });
/** Most classes are checked every 3 hours, so only the hour is given. */
export function roughTime(time) {
    const hour = Math.round(new Date(time) / 36e5) * 36e5;
    return `${shortDay(hour)} around ${at(hour, { hour: 'numeric' }).replace(/\s/g, ' ')}`;
}

/**
 * What happened to one class: how often it opened, and how often its full waitlist got a free spot.
 * The status before the first change is not saved, so a first change to "Waitlist" is not counted: the class may have been open.
 */
export function readHistory(history, numbers = []) {
    if (!history) return null;
    const changes = history.changes ?? [];
    const opened = changes.filter(([, status]) => status === 'Open');
    const spots = changes.filter(([, status], i) => status === 'Waitlist' && changes[i - 1]?.[1] === 'Closed');
    const [first, last] = [numbers[0], numbers.at(-1)];
    return {
        since: new Date(history.since).getTime(),
        opened: opened.length,
        openedAt: opened.at(-1)?.[0] ?? null,
        spots: spots.length,
        spotAt: spots.at(-1)?.[0] ?? null,
        waitlist: first && first !== last ? { from: Number(first[3]), to: Number(last[3]), since: first[0], until: last[0] } : null,
    };
}

const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
const people = (n) => (n === 0 ? 'nobody' : n === 1 ? '1 person' : `${n} people`);
const last = (n, time) => (n === 1 ? `We saw it on ${roughTime(time)}.` : `The last time we saw it was ${roughTime(time)}.`);

/** The sentences for a course, the most useful first: { since, lines: [{ kind, classNbr, name, text }] }. Null when nothing was recorded. */
export function courseInsights(sections, facts) {
    const known = sections.filter((s) => facts[s.classNbr]?.seen);
    if (!known.length) return null;
    const since = Math.min(...known.map((s) => facts[s.classNbr].seen.since));
    const opened = [], spots = [], moved = [];
    for (const { section, classNbr } of known) {
        const { seen } = facts[classNbr];
        const add = (list, kind, time, text) => list.push({ kind, classNbr, name: sectionName(section).name, time: new Date(time).getTime(), text });
        if (seen.opened) add(opened, 'opened', seen.openedAt, `went from full to open ${times(seen.opened)}. ${last(seen.opened, seen.openedAt)}`);
        if (seen.spots) add(spots, 'spot', seen.spotAt, `got a free waitlist spot ${times(seen.spots)} after its waitlist was full. ${last(seen.spots, seen.spotAt)}`);
        // Changes of one person are normal and say little.
        if (seen.waitlist && Math.abs(seen.waitlist.to - seen.waitlist.from) >= 2) {
            const { from, to, since: start, until } = seen.waitlist;
            add(moved, 'moved', until, `had ${people(from)} waiting on ${shortDay(start)} and ${people(to)} on ${shortDay(until)}.`);
        }
    }
    const lines = [opened, spots, moved].flatMap((list) => list.sort((a, b) => b.time - a.time));
    if (!opened.length && known.some((s) => ['Closed', 'Waitlist'].includes(s.status))) {
        lines.push({ kind: 'none', text: 'We have not seen a full class here open again yet.' });
    }
    return { since, lines };
}

/**
 * Which lecture each tutorial belongs to, from Concordia's own codes: tutorial "S SA" and lecture "S", "SSSA" and "SS".
 * Labs and other codes do not follow this, so they are left out: { [tutorial's class number]: 'S' }.
 */
export function pairTutorials(sections) {
    const code = (s, type) => new RegExp(`^(.+)-${type}\\b`).exec(s.section)?.[1];
    const lectures = new Set(sections.map((s) => code(s, 'LEC')).filter(Boolean));
    const pairs = {};
    for (const s of sections) {
        const [, start, rest] = /^(.{2})([A-Z]{2})$/.exec(code(s, 'TUT') ?? '') ?? [];
        const lecture = start?.trim();
        if (lectures.has(lecture) && rest[0] === lecture.at(-1)) pairs[s.classNbr] = lecture;
    }
    return pairs;
}
