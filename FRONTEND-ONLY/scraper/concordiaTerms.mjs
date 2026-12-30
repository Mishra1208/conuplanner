// Keeps the term list in step with Concordia: the terms from the public class search,
// and the last day to add a course from the academic dates page.
import { TERMS, updateTerms } from '../src/lib/terms.mjs';
import { fetchSearchPage } from './concordiaHttp.mjs';

const DATES_URL = 'https://www.concordia.ca/students/undergraduate/undergraduate-academic-dates.html';
const TIMEOUT_MS = 10000;
const RELOAD_MS = 6 * 60 * 60 * 1000;
const RETRY_MS = 5 * 60 * 1000; // after Concordia did not answer
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const toText = (html) => html.replace(/<[^>]*>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ').trim();

/** The term menu of the class search page: [{ code: '2264', label: 'Winter 2027' }]. */
export function parseTerms(html) {
    const [, options] = /<select\b[^>]*name=["']CLASS_SRCH_WRK2_STRM\$35\$["'][^>]*>([\s\S]*?)<\/select>/.exec(html) ?? [];
    const terms = [...(options ?? '').matchAll(/<option\b[^>]*value=["'](\d{4})["'][^>]*>([\s\S]*?)<\/option>/g)]
        .map(([, code, text]) => ({ code, label: toText(text) }))
        // Leaves out anything we could not name or date, like "ALL TERMS (2026-2027)".
        .filter(({ label }) => /^(Summer|Fall|Winter) \d{4}$|^Fall\/Winter \d{4}-\d{2}$/.test(label));
    if (terms.length === 0) throw new Error('Concordia’s class search has no terms we recognise');
    return terms;
}

/** Last day to add a course, by term label: { 'Winter 2027': '2027-01-25' }. */
export function parseAddDeadlines(html) {
    const deadlines = {};
    for (const [, season, year, section] of html.matchAll(/<h2[^>]*>\s*(Summer|Fall|Winter) term (\d{4})\s*<\/h2>([\s\S]*?)(?=<h2|$)/g)) {
        for (const [, month, monthYear, days] of section.matchAll(/<h3[^>]*>\s*([A-Z][a-z]+) (\d{4})\s*<\/h3>([\s\S]*?)(?=<h3|$)/g)) {
            for (const [, date, text] of days.matchAll(/<div class="date[^"]*">([\s\S]*?)<\/div>\s*<div class="text[^"]*">([\s\S]*?)<\/div>/g)) {
                const day = /(\d{1,2})$/.exec(toText(date))?.[1];
                if (!day || !MONTHS.includes(month) || !/^Last day to add\b.*\bcourses/.test(toText(text))) continue;
                const iso = `${monthYear}-${String(MONTHS.indexOf(month) + 1).padStart(2, '0')}-${day.padStart(2, '0')}`;
                const label = `${season} ${year}`;
                // Summer has two: the later one, for second-term courses, closes the term.
                if (!deadlines[label] || iso > deadlines[label]) deadlines[label] = iso;
            }
        }
        // Two-term courses have the same deadline as fall ones.
        const fall = season === 'Fall' && deadlines[`Fall ${year}`];
        if (fall) deadlines[`Fall/Winter ${year}-${String(Number(year) + 1).slice(2)}`] = fall;
    }
    return deadlines;
}

async function fetchAddDeadlines() {
    const res = await fetch(DATES_URL, { headers: { 'User-Agent': 'Mozilla/5.0' }, cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!res.ok) throw new Error(`Academic dates page returned HTTP ${res.status}`);
    return parseAddDeadlines(await res.text());
}

let loaded = null; // { at, ok, done }

/** Updates the term list from Concordia, at most every 6 hours. Resolves to false, and keeps the known list, if Concordia does not answer. */
export async function loadTerms() {
    if (loaded && Date.now() - loaded.at < (loaded.ok ? RELOAD_MS : RETRY_MS)) return loaded.done;
    const entry = loaded = { at: Date.now(), ok: true };
    entry.done = (async () => {
        const [terms, deadlines] = await Promise.allSettled([fetchSearchPage(TIMEOUT_MS).then(parseTerms), fetchAddDeadlines()]);
        for (const { reason } of [terms, deadlines]) if (reason) console.error(`Term list: ${reason.message}`);
        entry.ok = terms.status === 'fulfilled' && deadlines.status === 'fulfilled';
        const dates = deadlines.value ?? {};
        // Without the menu, still correct the deadlines of the terms already known.
        updateTerms((terms.value ?? TERMS).map((t) => ({ ...t, addDeadline: dates[t.label] ?? TERMS.find((known) => known.code === t.code)?.addDeadline })));
        return entry.ok;
    })();
    return entry.done;
}

/** Asks Concordia only when a term is not known yet, so most requests never wait for it. */
export async function ensureTerm(code) {
    if (!TERMS.some((t) => t.code === String(code))) await loadTerms();
}
