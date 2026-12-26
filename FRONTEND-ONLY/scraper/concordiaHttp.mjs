// Reads Concordia's public class search with plain HTTP requests.
// No browser and no npm packages, so it is cheap on Vercel and starts instantly in GitHub Actions.

const SEARCH_URL = 'https://campus.concordia.ca/psc/pscsprd/EMPLOYEE/SA/c/CU_EXT.CU_CLASS_SEARCH.GBL';
const REQUEST_TIMEOUT_MS = 20000;
const MAX_REDIRECTS = 5;

const FIELD = {
    term: 'CLASS_SRCH_WRK2_STRM$35$',
    subject: 'SSR_CLSRCH_WRK_SUBJECT$1',
    number: 'SSR_CLSRCH_WRK_CATALOG_NBR$2',
    openOnly: 'SSR_CLSRCH_WRK_SSR_OPEN_ONLY$chk$5',
};

const STATUS_BY_ICON = { OPEN_ICN: 'Open', WAITLIST_ICN: 'Waitlist', CLOSED_ICN: 'Closed' };
const NO_RESULTS = 'The search returns no results';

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

function createSession() {
    const cookies = new Map();
    return async function request(body) {
        let url = SEARCH_URL;
        let payload = body && new URLSearchParams(body);
        for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
            const res = await fetch(url, {
                method: payload ? 'POST' : 'GET',
                body: payload,
                redirect: 'manual',
                cache: 'no-store',
                signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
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
