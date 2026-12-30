// Turns what the recorder saved about a class into plain facts for Seat Finder.
// Only repeats what Concordia shows (its numbers, its class notes); never guesses who can register.
import { readHistory } from './seatInsights.mjs';
import { splitSearch, trackingId } from './seatTracking.mjs';

const DAY = 24 * 60 * 60 * 1000;
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const DATE = new RegExp(`\\b(${MONTHS.join('|')})\\s+(\\d{1,2})(?:st|nd|rd|th)?\\b(?:,?\\s*(20\\d\\d))?`, 'gi');

/** The saved searches that can hold a course: its subject in each career, or only its level of a big subject. */
export function searchesFor(subject, number, searches) {
    const level = number.length > 3 ? null : `${number[0]}00`;
    return Object.keys(searches).flatMap((key) => (searches[key].split ? splitSearch(key) : [key]))
        .filter((key, i, all) => all.indexOf(key) === i && searches[key]?.classes > 0)
        .filter((key) => {
            const [keySubject, , keyLevel] = key.split(' ');
            return keySubject === subject && (!keyLevel || !level || keyLevel === level);
        });
}
export const documentsFor = (term, keys) => keys.map((key) => trackingId(term, key));

/** Splits a note into sentences without breaking "B.Sc." or an email address. */
const sentences = (note) => note.replace(/\s+/g, ' ').trim()
    .split(/(?<=[a-z0-9)]{2}[.!?])\s*(?=[A-Z])|(?<=credit)\s+(?=This )/).map((s) => s.replace(/\s+\.$/, '').trim()).filter(Boolean);

/** The date a sentence names, in the year closest to now unless it gives one. */
function namedDate(sentence, now) {
    const [match] = sentence.matchAll(DATE);
    if (!match) return null;
    const month = MONTHS.indexOf(match[1].toLowerCase());
    const at = (year) => Date.UTC(year, month, Number(match[2]) + 1, 5); // the end of that day in Montreal
    if (match[3]) return { text: match[0], at: at(Number(match[3])) };
    const thisYear = new Date(now).getUTCFullYear();
    const [nearest] = [thisYear - 1, thisYear, thisYear + 1].map(at).sort((a, b) => Math.abs(a - now) - Math.abs(b - now));
    return { text: match[0], at: nearest };
}

/**
 * What a class note says about reserved seats, in Concordia's own words. Null if it says nothing.
 *   some: only part of the seats; until: the day it says they are released; passed: that day is over
 *   oldTerm: it names an earlier term, so it may be left over from another year
 */
export function readReservation(note, termLabel, now = Date.now()) {
    if (!note || !/\breserv(e|ed|ation)\b/i.test(note)) return null;
    const all = sentences(note);
    const about = all.filter((s) => /reserv|waitlist|remaining seats|limited space/i.test(s));
    const first = about.find((s) => /reserv/i.test(s));
    const release = about.map((s) => (/remove|release|lift|open(ed)?\b|until/i.test(s) ? namedDate(s, now) : null)).find(Boolean);
    const year = Number(/20\d\d/.exec(termLabel)?.[0]);
    const old = /\b(?:Fall|Winter|Summer)\s+(20\d\d)\b/i.exec(about.join(' '));
    return {
        quote: about.join(' '),
        some: /\b(some|certain number|portion|majority|most|limited)\b/i.test(first),
        until: release?.text ?? null,
        passed: release ? release.at < now : false,
        oldTerm: old && Number(old[1]) < year ? old[0] : null,
    };
}

/** The newest numbers we have for a class, from its counts and the daily look. */
export function newestCounts(candidates) {
    return candidates.filter(Boolean).sort((a, b) => b.at - a.at)[0] ?? null;
}
export function dailyCounts(info) {
    if (!info?.numbers.length) return null;
    const [, enrolled, cap, waitlisted, waitCap] = info.numbers.at(-1);
    return { at: info.at, enrolled, cap, waitlisted, waitCap };
}

/** Numbers older than a day and a half are not worth showing. */
const MAX_AGE = 1.5 * DAY;

/** Everything Seat Finder shows about one class, next to its live status. */
export function classFacts({ classNbr, info, counts, history }, termLabel, now = Date.now()) {
    const newest = newestCounts([...counts, dailyCounts(info)]);
    const numbers = newest && now - newest.at <= MAX_AGE ? {
        at: newest.at,
        ...Object.fromEntries(['enrolled', 'cap', 'waitlisted', 'waitCap'].map((key) => [key, Number(newest[key]) || 0])),
    } : null;
    return {
        numbers,
        note: info?.note.replace(/\s+/g, ' ').trim() ?? '',
        reserved: readReservation(info?.note, termLabel, now),
        seen: readHistory(history, info?.numbers),
        shared: (info?.shared ?? []).filter((s) => s.classNbr !== classNbr).map((s) => s.course),
    };
}

/** All classes of a course, from the tracker's documents: { [classNbr]: facts }. */
export function courseFacts({ subject, number, termLabel, documents, detail, now = Date.now() }) {
    const course = `${subject} ${number}`;
    const facts = {};
    for (const saved of documents) {
        for (const [classNbr, history] of Object.entries(saved.courses?.[number]?.sections ?? {})) {
            const test = detail?.sections?.[`${course}|${classNbr}`];
            facts[classNbr] = classFacts({
                classNbr,
                history: history.since ? history : null,
                info: saved.info?.[classNbr],
                counts: [test?.cap && { ...test, at: detail.countsAt }, detail?.followed?.counts[`${course}|${classNbr}`], saved.counts?.[classNbr]],
            }, termLabel, now);
        }
    }
    return facts;
}

/**
 * The one line that answers "can I get in?" for a class. The live status always wins: saved numbers that
 * disagree with it are older, so they are left out (`numbers: null`).
 */
export function verdict(status, facts) {
    let numbers = facts?.numbers ?? null;
    if (numbers) {
        const full = numbers.enrolled >= numbers.cap;
        const listFull = numbers.waitlisted >= numbers.waitCap;
        if ((status === 'Open' && full) || (status === 'Closed' && !full && !listFull) || status === 'Unknown') numbers = null;
    }
    const reserved = facts?.reserved && !facts.reserved.passed ? facts.reserved : null;
    const waiting = numbers?.waitlisted ?? 0;
    const people = `${waiting} on waitlist`;
    if (status === 'Open') {
        if (reserved && !reserved.some) return { tone: 'care', title: 'Open, but reserved', numbers };
        if (waiting > 0) return { tone: 'care', title: `Open, ${people}`, numbers };
        if (reserved) return { tone: 'care', title: 'Open, some seats reserved', numbers };
        return { tone: 'good', title: 'Open', numbers };
    }
    if (status === 'Waitlist') return { tone: 'wait', title: waiting ? `Full, ${people}` : 'Full, waitlist open', numbers };
    if (status === 'Closed') return { tone: 'full', title: waiting && numbers.waitlisted >= numbers.waitCap ? 'Full, waitlist full' : 'Full', numbers };
    return { tone: 'unknown', title: 'Status unknown', numbers: null };
}

/**
 * What a waitlist on an open class means for someone who wants to register, or null.
 * Concordia doesn't say who gets a free seat, so this promises nothing either way.
 */
export function waitingAdvice(status, facts) {
    const { numbers } = verdict(status, facts);
    if (status !== 'Open' || !numbers?.waitlisted) return null;
    const { waitlisted } = numbers;
    const people = waitlisted === 1 ? '1 person is' : `${waitlisted} people are`;
    const { reserved } = facts;
    if (reserved && !reserved.passed && !reserved.some) return `${people} also on the waitlist.`;
    const free = numbers.cap - numbers.enrolled;
    const seats = `${free} ${free === 1 ? 'seat was' : 'seats were'} free at the last count, but ${people} still on the waitlist.`;
    if (waitlisted > free) return `${seats} That is more people than free seats, so getting in may be hard.`;
    return `${seats} You can try to register, but it may not go through. Check the prerequisites first, and pick an open tutorial or lab if the course has one.`;
}

const KINDS = { LEC: 'Lectures', TUT: 'Tutorials', LAB: 'Labs', SEM: 'Seminars', CON: 'Conferences', STU: 'Studios', ONL: 'Online', TL: 'Tutorial and lab', WKS: 'Workshops', FWK: 'Fieldwork' };
const ONE = { Lectures: 'Lecture', Tutorials: 'Tutorial', Labs: 'Lab', Seminars: 'Seminar', Conferences: 'Conference', Studios: 'Studio', Workshops: 'Workshop' };
/** "GI-X-LAB 12 Wk" -> { kind: 'Labs', name: 'Lab GI-X' }. Unknown forms keep Concordia's own name. */
export function sectionName(section) {
    const [, code, type] = /^(.+)-([A-Z]{2,3})\b/.exec(section) ?? [];
    const kind = KINDS[type] ?? 'Other classes';
    return { kind, name: KINDS[type] ? `${ONE[kind] ?? kind} ${code}` : section };
}

/**
 * Lectures first, then the rest in Concordia's order: [{ kind, sections, open }].
 * `scarce` has the tutorials or labs with a quarter or fewer open while a lecture is open: students usually need one of each.
 */
export function groupByKind(sections) {
    const groups = new Map();
    for (const section of sections) {
        const { kind } = sectionName(section.section);
        if (!groups.has(kind)) groups.set(kind, { kind, sections: [], open: 0 });
        const group = groups.get(kind);
        group.sections.push(section);
        if (section.status === 'Open') group.open++;
    }
    const list = [...groups.values()].sort((a, b) => (b.kind === 'Lectures') - (a.kind === 'Lectures'));
    const lectureOpen = groups.get('Lectures')?.open > 0;
    const scarce = lectureOpen ? list.filter((g) => ['Tutorials', 'Labs'].includes(g.kind) && g.open <= g.sections.length / 4) : [];
    return { groups: list, scarce };
}

const DAYS = { Mo: 'Mon', Tu: 'Tue', We: 'Wed', Th: 'Thu', Fr: 'Fri', Sa: 'Sat', Su: 'Sun' };
/** "MoWe 1:15PM - 2:30PM" -> "Mon and Wed, 1:15 to 2:30 PM" */
function readableTime(time) {
    const [, days, from, half, to, end] = /^(\S+) (\d{1,2}:\d\d)([AP]M) - (\d{1,2}:\d\d)([AP]M)$/.exec(time);
    const names = days.match(/../g).map((d) => DAYS[d] ?? d);
    return `${names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]}, ${from}${half === end ? '' : ` ${half}`} to ${to} ${end}`;
}

/** Meeting times without the repeats Concordia lists for each block of weeks. */
export function meetingTimes(time) {
    const times = time?.match(/(?:[A-Z][a-z])+ \d{1,2}:\d\d[AP]M - \d{1,2}:\d\d[AP]M/g);
    if (!time || time === 'TBA') return 'No meeting time listed';
    // Anything else in the text (a room, a missing time) is shown as it is.
    return times && times.join(' ') === time.replace(/\s+/g, ' ').trim() ? [...new Set(times)].map(readableTime).join('; ') : time;
}

/** "20 min ago", "3 h ago", "yesterday". */
export function ago(at, now = Date.now()) {
    const minutes = Math.max(0, Math.round((now - at) / 60000));
    if (minutes < 60) return minutes < 2 ? 'just now' : `${minutes} min ago`;
    return minutes < 24 * 60 ? `${Math.round(minutes / 60)} h ago` : 'yesterday';
}

// Seen in our own counts since Dec 26, 2026: waitlisted students are moved in at these times in Montreal.
const MOVE_HOURS = [0, 4, 8, 12, 16, 20];
/** The next time waitlists usually move, e.g. "4:30 PM". */
export function nextMove(now = Date.now()) {
    const [hour, minute] = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .format(new Date(now)).split(':').map(Number);
    const next = MOVE_HOURS.find((h) => h * 60 + 30 > hour * 60 + minute) ?? 0;
    return `${next % 12 || 12}:30 ${next < 12 ? 'AM' : 'PM'}`;
}
