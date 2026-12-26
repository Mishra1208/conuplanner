// Links that open Seat Finder on one section, e.g. /pages/seat-finder?term=2264&course=ENGR-213&class=1833
import { TERMS } from './terms.mjs';

export function buildWatchLink(origin, { term, subject, number }, classNbr) {
    const params = new URLSearchParams({ term, course: `${subject}-${number}`, class: classNbr });
    return `${origin}/pages/seat-finder?${params}`;
}

/** Reads a watch link's query string. Returns null unless every part is valid, since anyone can edit a link. */
export function parseWatchLink(search) {
    const params = new URLSearchParams(search);
    const term = params.get('term');
    const course = /^([A-Z]{3,4})-(\d{3,4}[A-Z]?)$/.exec((params.get('course') ?? '').toUpperCase());
    const classNbr = params.get('class') ?? '';
    if (!course || !TERMS.some((t) => t.code === term) || !/^\d{1,6}$/.test(classNbr)) return null;
    return { query: { term, subject: course[1], number: course[2] }, classNbr };
}
