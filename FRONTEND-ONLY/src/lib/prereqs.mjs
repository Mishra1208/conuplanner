// Which courses come before which.
// One entry of the table: [needed first, before or in the same term, state]. A need is a list of courses where any one is enough.
import { tidy } from './courseSearch.mjs';

export const CLEAR = 0; // the rule is only these courses
export const MORE = 1; // these courses, and something else such as credits or permission
export const UNCLEAR = 2; // the wording can be read in more than one way: the first list only names the courses in it

const CODE = '[A-Z]{3,4} \\d{3,4}[A-Z]?';
const codes = (text) => [...new Set(text.match(new RegExp(`\\b${CODE}\\b`, 'g')) ?? [])];

/** Reads one of Concordia's rules. Anything it does not fully understand comes back as UNCLEAR, never as a guess. */
export function readRule(raw, own) {
    let text = ` ${tidy(raw ?? '')} `;
    if (!text.trim()) return [[], [], CLEAR];
    // "EDUC 361 or 362" means EDUC 361 or EDUC 362.
    for (let i = 0; i < 6; i++) text = text.replace(/\b([A-Z]{3,4}) (\d{3,4}[A-Z]?)(\s*(?:,\s*or|,\s*and|,|\/|\bor\b|\band\b)\s*)(\d{3}[A-Z]?)\b(?!\s*(?:-?level|credits))/g, '$1 $2$3$1 $4');
    text = text.replace(/\bpréalables?\s*:/gi, 'Prerequisite:').replace(/\s(ou|et)\s(?=l['’]équivalent|[A-Z]{4} \d)/g, (_, w) => (w === 'ou' ? ' or ' : ' and ')).replace(/l['’]équivalent/gi, 'equivalent');
    let more = false;
    text = text.replace(/(\d)(?=[A-Z][a-z])/g, '$1. ');
    // "You must complete 1 of the following rules" is Concordia's wording for "any one of these". Two of them in one rule are not read.
    const any = (text.match(/you must complete 1 of the following rules/gi) ?? []).length;
    text = text.replace(/you must complete 1 of the following rules/gi, any === 1 ? ' ; one of ' : ' ; ?? ');
    // Courses that must not have been taken are not needed first.
    text = text.replace(/(students who have (received|earned|taken)|never taken|must not have (taken|completed)|anti-?req|(may|can) ?not take|have (received|earned) credit).*?(?=[;.]|pre-?req|co-?req|you must|$)/gi, ' ; ');
    text = text.replace(/pre-?requisites?\s*\/\s*co-?requisites?\s*:?\s*(?=the following)/gi, ' ; ');
    text = text.replace(/the following courses? must be completed( previously)?( or concurrently)?\s*:?/gi, (_, a, b) => (b ? ' ; @same ; ' : ' ; @first ; '));
    const together = /co-?requisite/i.test(text);
    if (together && /pre-?req/i.test(text)) text = text.replace(/co-?requisites?/gi, ' ?? ');
    text = text.replace(/\bone of\s+(courses?\s+)?(pre-?requisites?|co-?requisites?)\s*:/gi, ' ; one of ').replace(/\b(courses?\s+)?(pre-?requisites?|pre-?req|co-?requisites?)\b\s*[:.]?/gi, ' ; ');
    text = text.replace(/,?\s*\b(or|and)\s+(its\s+|the\s+)?equivalents?\b/gi, ' ').replace(/[,;]?\s*\b(or|and)\s+(written\s+)?permission of[^;.]*/gi, () => { more = true; return ' ; '; });
    text = text.replace(/,?\s*\bwith a (minimum )?grade of [A-D][+-]?( or (higher|better))?/gi, () => { more = true; return ' '; });
    // "plus a minimum of 3 credits of ..." and "24 credits including ..." ask for credits as well as courses.
    text = text.replace(/[,;]?\s*\b(and|plus)\s+(at least|a minimum|minimum)[^;.]*/gi, (part) => { if (codes(part).length) return ' ?? '; more = true; return ' ; '; });
    text = text.replace(/[^;.]*\bcredits\b[^;.]*\bincluding\b/gi, (part) => { if (codes(part).length) return ' ?? '; more = true; return ' ; '; });
    const unclear = () => [codes(text).filter((c) => c !== own).map((c) => [c]), [], UNCLEAR];
    if (text.includes('??')) return unclear();
    const need = [];
    const also = [];
    let sticky = false; // "previously or concurrently:" holds for the whole list after it
    for (const part of text.split(/[;.]/)) {
        if (part.includes('@')) { sticky = part.includes('@same'); continue; }
        const named = codes(part).filter((c) => c !== own);
        if (!named.length) { if (/[a-z0-9]/i.test(part)) more = true; continue; }
        const same = sticky || together || /previously or concurrently|concurrently|same (time|term)/i.test(part);
        const one = /\b(one of|either)\b/i.test(part);
        const words = part.replace(/previously or concurrently|concurrently|previously|\bone of\b|\beither\b/gi, ' ').replace(new RegExp(`\\b${CODE}\\b`, 'g'), '#').replace(/\s+/g, ' ').replace(/^[\s,]+|[\s,]+$/g, '');
        let groups = null;
        if (/^#$/.test(words) || /^#( ?(or|\/|, ?or) ?#)+$/i.test(words)) groups = [named];
        else if (one && /^#(( ?, ?| ?, ?or | or )#)+$/i.test(words)) groups = [named];
        else if (!one && /^#(( ?, ?| ?, ?and | and )#)+$/i.test(words)) groups = named.map((c) => [c]);
        if (!groups || (same && !sticky && !together && groups.length > 1)) return unclear();
        (same ? also : need).push(...groups);
    }
    return [need, also, more ? MORE : CLEAR];
}

/** Every course that needs something first. `checked` are the rules we compared with the calendar by hand; they win. */
export function prereqTable(list, checked) {
    const table = {};
    for (const c of list) {
        const code = `${c.subject} ${c.catalogue}`;
        const known = checked[code];
        const entry = known ? [known.p ?? [], known.q ?? [], known.m || known.n || known.e || known.two ? MORE : CLEAR] : readRule(c.prereq, code);
        if (entry[0].length || entry[1].length || entry[2]) table[code] = entry;
    }
    return table;
}

const NONE = [[], [], CLEAR];
export const keyOf = (group) => group.join('|');
const entryOf = (table, code) => table[code] ?? NONE;

/**
 * Everything on the way to `code`. `picks` says which course was picked where any one of several is enough: { "A 1|B 1": "A 1" }.
 * Stops: { key, group, course (null until picked), level (1 = right before) }. Lines: { from, to, same }.
 */
export function wayTo(table, code, picks = {}) {
    const stops = new Map([[code, { key: code, group: [code], course: code, level: 0 }]]);
    const lines = [];
    const reaches = (from, to) => from === to || lines.some((l) => l.from === from && reaches(l.to, to));
    const queue = [code];
    while (queue.length) {
        const to = stops.get(queue.shift());
        const [need, also, state] = to.course ? entryOf(table, to.course) : NONE;
        if (state === UNCLEAR) { to.unclear = true; continue; }
        for (const [groups, same] of [[need, false], [also, true]]) {
            for (const group of groups) {
                const course = group.length === 1 ? group[0] : picks[keyOf(group)] ?? null;
                const key = keyOf(group);
                if (reaches(to.key, key) || lines.some((l) => l.from === key && l.to === to.key)) continue; // a circle in the rules, or already there
                if (!stops.has(key)) { stops.set(key, { key, group, course, level: 0 }); queue.push(key); }
                lines.push({ from: key, to: to.key, same });
            }
        }
    }
    // The level is the longest way to the course.
    for (let moved = true; moved;) {
        moved = false;
        for (const l of lines) if (stops.get(l.from).level <= stops.get(l.to).level) { stops.get(l.from).level = stops.get(l.to).level + 1; moved = true; }
    }
    // A longer way through another stop already shows the order, so the short cut is not drawn.
    const longer = (from, to, direct) => lines.some((l) => l !== direct && l.from === from && l.to !== to && reaches(l.to, to));
    return { stops: [...stops.values()], lines: lines.filter((l) => !longer(l.from, l.to, l)) };
}

/** Passed courses, and everything that had to come before them. */
export function allPassed(way, passed) {
    const done = new Set(way.stops.filter((s) => s.level > 0 && s.group.some((c) => passed.has(c))).map((s) => s.key));
    let grew = true;
    while (grew) {
        grew = false;
        for (const { from, to } of way.lines) if (done.has(to) && !done.has(from)) { done.add(from); grew = true; }
    }
    return done;
}

/** Courses whose rule includes `code`: [course, kind, other needs]. kind: 'needs' it, 'option' = one of several, 'named' = the rule is unclear. */
export function opens(table, code, had = new Set()) {
    const found = [];
    for (const [course, [need, also, state]] of Object.entries(table)) {
        const all = [...need, ...also];
        const own = all.filter((g) => g.includes(code));
        if (!own.length || course === code) continue;
        if (state === UNCLEAR) { found.push([course, 'named', [], true]); continue; }
        found.push([course, own.some((g) => g.length === 1) ? 'needs' : 'option', all.filter((g) => !g.includes(code) && !g.some((c) => had.has(c))), state === MORE]);
    }
    return found;
}
