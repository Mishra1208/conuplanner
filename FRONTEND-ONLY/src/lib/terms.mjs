// Single source of truth for Concordia terms. Add new terms here each year.
// `addDeadline` is the last day students can add a course (see src/data/academic-dates.json).
export const TERMS = [
    { code: '2261', label: 'Summer 2026', addDeadline: '2026-07-09' },
    { code: '2262', label: 'Fall 2026', addDeadline: '2026-09-21' },
    { code: '2263', label: 'Fall/Winter 2026-27', addDeadline: '2026-09-21' },
    { code: '2264', label: 'Winter 2027', addDeadline: '2027-01-25' },
];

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

export function termLabel(code) {
    return TERMS.find((t) => t.code === String(code))?.label ?? `Term ${code}`;
}
