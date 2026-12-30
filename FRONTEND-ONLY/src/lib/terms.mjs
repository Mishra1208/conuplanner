// Concordia's terms. The list follows Concordia's own class search: scraper/concordiaTerms.mjs reads it and
// calls updateTerms, so nothing here needs editing for a new term. The terms below are only what is known
// before that, or when Concordia does not answer.

/** The last day to add a course, from Concordia's academic dates page. Newer ones are read automatically. */
const ADD_DEADLINES = {
    'Summer 2026': '2026-07-09',
    'Fall 2026': '2026-09-21',
    'Fall/Winter 2026-27': '2026-09-21',
    'Winter 2027': '2027-01-25',
    'Summer 2027': '2027-07-06',
    'Fall 2027': '2027-09-20',
    'Fall/Winter 2027-28': '2027-09-20',
    'Winter 2028': '2028-01-24',
};

export const TERMS = [
    { code: '2261', label: 'Summer 2026' },
    { code: '2262', label: 'Fall 2026' },
    { code: '2263', label: 'Fall/Winter 2026-27' },
    { code: '2264', label: 'Winter 2027' },
].map((term) => ({ ...term, addDeadline: ADD_DEADLINES[term.label] }));

/** For a term whose deadline is not published yet: the end of the month it usually falls in. */
function usualDeadline(label) {
    const year = /\d{4}/.exec(label)[0];
    return `${year}-${label.startsWith('Summer') ? '07-31' : label.startsWith('Fall') ? '09-30' : '01-31'}`;
}

/** Adds Concordia's terms to the list, or corrects them. Terms Concordia has dropped stay known, so old links keep their names. */
export function updateTerms(terms) {
    for (const { code, label, addDeadline } of terms) {
        const term = { code, label, addDeadline: addDeadline ?? ADD_DEADLINES[label] ?? usualDeadline(label) };
        const index = TERMS.findIndex((t) => t.code === code);
        if (index === -1) TERMS.push(term);
        else TERMS[index] = term;
    }
    TERMS.sort((a, b) => a.code.localeCompare(b.code));
}

/** Today's date in Montreal as YYYY-MM-DD. */
export function montrealToday(now = new Date()) {
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Toronto', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(now);
}

/** True while students can still add courses, so seat alerts are useful. */
export function isTermOpen(code, now = new Date()) {
    const term = TERMS.find((t) => t.code === String(code));
    return !!term && montrealToday(now) <= term.addDeadline;
}

/** The next term students can register in, or the latest one if all have closed. */
export function currentTerm(now = new Date()) {
    return TERMS.find((t) => isTermOpen(t.code, now)) ?? TERMS[TERMS.length - 1];
}

/** The terms to choose from: those students can still register in, and any that `keep(term)` asks for. */
export function termChoices(keep = () => false, now = new Date()) {
    const current = currentTerm(now);
    return TERMS.filter((t) => t === current || isTermOpen(t.code, now) || keep(t));
}

export function termLabel(code) {
    return TERMS.find((t) => t.code === String(code))?.label ?? `Term ${code}`;
}
