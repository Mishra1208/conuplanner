// Reads Concordia's public class search with plain HTTP requests.
// No browser and no npm packages, so it is cheap on Vercel and starts instantly in GitHub Actions.

const SEARCH_URL = 'https://campus.concordia.ca/psc/pscsprd/EMPLOYEE/SA/c/CU_EXT.CU_CLASS_SEARCH.GBL';
const REQUEST_TIMEOUT_MS = 20000;
const SUBJECT_TIMEOUT_MS = 45000; // Whole subjects take up to about 20 seconds.
const LONG_LIST_TIMEOUT_MS = 180000; // Lists over 100 classes: 184 took 116 seconds.
const MAX_REDIRECTS = 5;

const FIELD = {
    term: 'CLASS_SRCH_WRK2_STRM$35$',
    subject: 'SSR_CLSRCH_WRK_SUBJECT$1',
    number: 'SSR_CLSRCH_WRK_CATALOG_NBR$2',
    career: 'SSR_CLSRCH_WRK_ACAD_CAREER$0',
    openOnly: 'SSR_CLSRCH_WRK_SSR_OPEN_ONLY$chk$5',
};

const STATUS_BY_ICON = { OPEN_ICN: 'Open', WAITLIST_ICN: 'Waitlist', CLOSED_ICN: 'Closed' };
const NO_RESULTS = 'The search returns no results';
const OVER_100 = 'Your search will return over 100 classes'; // can be accepted
const OVER_300 = 'Your search will exceed the maximum limit'; // cannot

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

function decode(text) {
    return text.replace(/&(#x?[\da-f]+|\w+);/gi, (all, entity) => {
        if (entity[0] !== '#') return ENTITIES[entity.toLowerCase()] ?? all;
        const isHex = entity[1].toLowerCase() === 'x';
        return String.fromCodePoint(isHex ? parseInt(entity.slice(2), 16) : parseInt(entity.slice(1), 10));
    });
}

const toText = (html) => decode(html.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function getAttr(tag, name) {
    const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i'));
    return m ? decode(m[1] ?? m[2]) : undefined;
}

/** Text of the span or link with exactly this id. */
function textById(html, id) {
    const m = html.match(new RegExp(`<(span|a)\\b[^>]*\\sid=['"]${escapeRe(id)}['"][^>]*>([\\s\\S]*?)</\\1>`));
    return m ? toText(m[2]) : '';
}

/** Hidden PeopleSoft fields that must be sent back with every request. */
function hiddenFields(html) {
    const fields = {};
    for (const [tag] of html.matchAll(/<input\b[^>]*>/gi)) {
        const name = getAttr(tag, 'name');
        if (name && getAttr(tag, 'type') === 'hidden') fields[name] = getAttr(tag, 'value') ?? '';
    }
    return fields;
}

function createSession(timeoutMs = REQUEST_TIMEOUT_MS) {
    const cookies = new Map();
    return async function request(body, limitMs = timeoutMs) {
        let url = SEARCH_URL;
        let payload = body && new URLSearchParams(body);
        for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
            const res = await fetch(url, {
                method: payload ? 'POST' : 'GET',
                body: payload,
                redirect: 'manual',
                cache: 'no-store',
                signal: AbortSignal.timeout(limitMs),
                headers: {
                    'User-Agent': 'Mozilla/5.0',
                    Cookie: [...cookies].map(([k, v]) => `${k}=${v}`).join('; '),
                },
            });
            for (const cookie of res.headers.getSetCookie()) {
                const pair = cookie.split(';')[0];
                const eq = pair.indexOf('=');
                cookies.set(pair.slice(0, eq), pair.slice(eq + 1));
            }
            const location = res.headers.get('location');
            if (res.status >= 300 && res.status < 400 && location) {
                url = new URL(location, url).href;
                payload = undefined;
                continue;
            }
            if (!res.ok) throw new Error(`Concordia class search returned HTTP ${res.status}`);
            return res.text();
        }
        throw new Error('Concordia class search redirected too many times');
    };
}

function parseMeetingTime(time) {
    const m = time.match(/^([A-Za-z]+)\s+(\d{1,2}:\d{2}[AP]M)\s*-\s*(\d{1,2}:\d{2}[AP]M)/i);
    return m
        ? { days: m[1], startTime: m[2], endTime: m[3] }
        : { days: 'TBA', startTime: '', endTime: '' };
}

/** Turns a results page into sections. Throws if the page is not a results page. */
export function parseSections(html) {
    const rows = [...html.matchAll(/<a\b[^>]*\sid="MTG_CLASS_NBR\$(\d+)"[^>]*>\s*(\d+)\s*<\/a>/g)];
    if (rows.length === 0) {
        if (html.includes(NO_RESULTS)) return [];
        throw new Error('Concordia class search returned a page we do not recognise');
    }

    return rows.map(([, index, classNbr]) => {
        const start = html.indexOf(`id="win0divDERIVED_CLSRCH_SSR_STATUS_LONG$${index}"`);
        const icon = start === -1 ? null : html.slice(start, start + 800).match(/data-gh-replace="(\w+)"/);
        const section = textById(html, `MTG_CLASSNAME$${index}`) || 'N/A';
        const time = textById(html, `MTG_DAYTIME$${index}`) || 'N/A';
        return {
            id: classNbr,
            classNbr,
            section,
            // The icon is the only reliable signal: waitlisted rows also contain hidden "Closed" text.
            status: STATUS_BY_ICON[icon?.[1]] ?? 'Unknown',
            time,
            ...parseMeetingTime(time),
            instructor: textById(html, `MTG_INSTR$${index}`) || 'Staff',
            location: textById(html, `MTG_ROOM$${index}`) || 'TBA',
            type: section.includes('TUT') ? 'TUT' : section.includes('LAB') ? 'LAB' : 'LEC',
            term: 'Unknown',
        };
    });
}

async function search(term, subject, number) {
    const request = createSession();
    const fields = {
        ...hiddenFields(await request()),
        [FIELD.term]: term,
        [FIELD.subject]: subject,
        [FIELD.number]: number,
        [FIELD.openOnly]: 'N',
        ICAction: 'CLASS_SRCH_WRK2_SSR_PB_CLASS_SRCH',
    };
    return { request, fields, html: await request(fields) };
}

/** All sections of a course with their live status. */
export async function fetchSeats(term, subject, number) {
    const { html } = await search(term, subject, number);
    return parseSections(html);
}

/** Exact seat counts for one section. */
export async function fetchSectionDetails(term, subject, number, classNbr) {
    const { request, fields, html } = await search(term, subject, number);
    const row = html.match(new RegExp(`<a\\b[^>]*\\sid="MTG_CLASS_NBR\\$(\\d+)"[^>]*>\\s*${escapeRe(String(classNbr))}\\s*</a>`));
    if (!row) throw new Error(`Class ${classNbr} was not found for ${subject} ${number}`);

    const detail = await request({ ...fields, ...hiddenFields(html), ICAction: `MTG_CLASSNAME$${row[1]}` });
    const count = (name) => textById(detail, `SSR_CLS_DTL_WRK_${name}`);
    if (!count('ENRL_CAP')) throw new Error(`Seat counts were not available for class ${classNbr}`);
    return {
        capacity: count('ENRL_CAP'),
        waitlistCapacity: count('WAIT_CAP') || '0',
        enrolled: count('ENRL_TOT') || '0',
        waitlisted: count('WAIT_TOT') || '0',
        available: count('AVAILABLE_SEATS') || '0',
        prerequisites: 'See course description',
    };
}

/** Exact numbers from a class's own page. */
function parseCounts(page, classNbr) {
    const [cap, enrolled, waitCap, waitlisted] = ['ENRL_CAP', 'ENRL_TOT', 'WAIT_CAP', 'WAIT_TOT']
        .map((name) => textById(page, `SSR_CLS_DTL_WRK_${name}`));
    if (!page.includes(classNbr) || !/^\d+$/.test(cap)) throw new Error(`Seat counts were not available for class ${classNbr}`);
    return { cap, enrolled: enrolled || '0', waitCap: waitCap || '0', waitlisted: waitlisted || '0' };
}

/**
 * The rest of a class's own page: its note, e.g. "This section is reserved for SOEN students only.",
 * and the other courses that share the class. The seat counts of a shared class are for all of them together.
 */
export function parseInfo(page) {
    const shared = [];
    for (let i = 0; textById(page, `CLASS_NAME$${i}`); i++) {
        const name = textById(page, `CLASS_NAME$${i}`).match(/^([A-Z]+ \w+)-.*\((\d+)\)$/); // "LOYC 240-EC LEC (4696)"
        if (!name) continue; // never worth losing the seat counts for
        const count = (what) => textById(page, `DERIVED_CLS_CMB_${what}_TOT$${i}`) || '0';
        shared.push({ course: name[1], classNbr: name[2], enrolled: count('ENRL'), waitlisted: count('WAIT') });
    }
    return { note: textById(page, 'DERIVED_CLSRCH_SSR_CLASSNOTE_LONG'), shared };
}

/**
 * All sections of a course, plus exact seat counts and class info for the ones `wantsCounts(section)` picks.
 * Each count is one more request, so they are read one at a time.
 */
export async function fetchSeatsWithCounts(term, subject, number, wantsCounts) {
    const { request, fields, html } = await search(term, subject, number);
    const sections = parseSections(html);
    for (const [index, section] of sections.entries()) {
        if (!wantsCounts(section)) continue;
        const page = await request({ ...fields, ...hiddenFields(html), ICAction: `MTG_CLASSNAME$${index}` });
        section.counts = parseCounts(page, section.classNbr);
        section.info = parseInfo(page);
    }
    return sections;
}

/** Splits a whole-subject results page into { [courseNumber]: sections }. */
export function parseCourses(html) {
    const total = parseSections(html).length;
    const headings = [...html.matchAll(/aria-label="[A-Z]{3,4}\s+([A-Z\d]+)\s+-/g)];
    const courses = {};
    let found = 0;
    headings.forEach((heading, i) => {
        const part = html.slice(heading.index, headings[i + 1]?.index);
        if (!part.includes('id="MTG_CLASS_NBR$')) return;
        const sections = parseSections(part);
        courses[heading[1]] = [...(courses[heading[1]] ?? []), ...sections];
        found += sections.length;
    });
    // Never file a section under the wrong course, or lose one, without noticing.
    if (found !== total) throw new Error(`Only ${found} of ${total} sections could be matched to a course`);
    return courses;
}

/**
 * Every course of a subject in one search, e.g. ('2264', 'COMP', 'UGRD', '200').
 * Returns { courses, readClass }, where readClass(classNbr) asks for one class's { counts, info }.
 * Returns null when there are over 100 classes: search again one level at a time.
 */
export async function fetchSubject(term, subject, career, level) {
    const request = createSession(SUBJECT_TIMEOUT_MS);
    let html = await request({
        ...hiddenFields(await request()),
        [FIELD.term]: term,
        [FIELD.subject]: subject,
        [FIELD.career]: career,
        [FIELD.openOnly]: 'N',
        ...(level && {
            [`SSR_CLSRCH_WRK_CU_CRSE_LVL_${level}$3`]: 'Y',
            [`SSR_CLSRCH_WRK_CU_CRSE_LVL_${level}$chk$3`]: 'Y',
        }),
        ICAction: 'CLASS_SRCH_WRK2_SSR_PB_CLASS_SRCH',
    });
    const over300 = html.includes(OVER_300);
    if (over300 || html.includes(OVER_100)) {
        if (!level) return null;
        if (over300) throw new Error('One level has over 300 classes, more than Concordia lists');
        // One level alone is over 100: accept the warning and take the long page.
        html = await request({ ...hiddenFields(html), ICAction: '#ICSave' }, LONG_LIST_TIMEOUT_MS);
    }
    const courses = parseCourses(html);
    const fields = hiddenFields(html);
    const rowOf = new Map([...html.matchAll(/<a\b[^>]*\sid="MTG_CLASS_NBR\$(\d+)"[^>]*>\s*(\d+)\s*<\/a>/g)].map(([, row, nbr]) => [nbr, row]));
    return {
        courses,
        readClass: async (classNbr) => {
            const page = await request({ ...fields, ICAction: `MTG_CLASSNAME$${rowOf.get(classNbr)}` });
            return { counts: parseCounts(page, classNbr), info: parseInfo(page) };
        },
    };
}
