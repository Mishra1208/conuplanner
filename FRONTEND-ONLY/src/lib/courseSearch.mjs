// Course search for every page. A course here is a row of the small list, described at `row` below.

const SMALL = new Set(['and', 'of', 'the', 'in', 'to', 'for', 'on', 'a', 'an', 'at', 'by', 'or', 'with', 'from', 'de', 'des', 'du', 'la', 'le', 'les', 'et']);
const CAPS = /^(I{1,3}|IV|VI{0,3}|IX|I{1,2}[AB]|AI|HIV|MBA|CFA|ESL|SQL|UML|UX|UI|CSS|LTE|HR|EU|US|CJS)$/;

/** Many titles are stored in capitals. This makes them read like the others. */
export function readable(title) {
    if (title !== title.toUpperCase()) return title;
    let first = true;
    return title.replace(/[\p{L}\p{N}'’]+/gu, (word) => {
        const lower = word.toLowerCase();
        const shown = CAPS.test(word) ? word : !first && SMALL.has(lower) ? lower : lower[0].toUpperCase() + lower.slice(1);
        first = false;
        return shown;
    });
}

const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** The courses that best match a code ("comp 35", "comp352") or words from the title ("data str"), best first. */
export function findCourses(courses, query, limit = 6) {
    const text = plain(query).trim();
    if (!text) return [];
    const code = text.replace(/[\s-]+/g, '');
    const words = text.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const found = [];
    for (const course of courses) {
        const ownCode = plain(course[0]).replace(' ', '');
        const title = plain(course[1]);
        let score = 0;
        if (code && ownCode.startsWith(code)) score = ownCode === code ? 300 : 200;
        else if (words.length && words.every((w) => title.startsWith(w) || new RegExp(`[^\\p{L}\\p{N}]${w}`, 'u').test(title) || ownCode.startsWith(w))) {
            score = title === text ? 70 : title.startsWith(text) ? 60 : 40;
        } else continue;
        if (course[3]) score += 8; // listed in a term
        if (/ [1-4]\d\d$/.test(course[0])) score += 35; // undergraduate courses first
        if (words.length === 1 && text.length > 3 && text.startsWith(ownCode.slice(0, 4))) score += 15; // "psychology" and PSYC
        if (course[0].startsWith('COMP ')) score += 1; // COMP 352 before COEN 352, which has the same name
        found.push([score, course]);
    }
    return found.sort((a, b) => b[0] - a[0] || a[1][0].localeCompare(b[1][0], 'en', { numeric: true })).slice(0, limit).map(([, course]) => course);
}

/** One course of the small list: [code, title, credits, terms it is usually offered in ("FW"), 1 if it is not an undergraduate course]. */
export const row = (c) => {
    const terms = ['Fall', 'Winter', 'Summer'].filter((t) => c.terms.includes(t)).map((t) => t[0]).join('');
    return c.career === 'UGRD' ? [c.code, readable(c.title), Number(c.credits), terms] : [c.code, readable(c.title), Number(c.credits), terms, 1];
};

/** Puts back the spaces missing from Concordia's text: "week.Prerequisite", "COMP248". The words stay the same. */
export const tidy = (text) => (text ?? '')
    .replace(/([.;:)])(?=(Prerequisite|Corequisite|Co-requisite|NOTE|Note)\b)/g, '$1 ')
    .replace(/([a-z]:)(?=[a-z])/g, '$1 ')
    .replace(/\b([A-Z]{3,4})(?=\d{3})/g, '$1 ')
    .replace(/\s+/g, ' ')
    .trim();
