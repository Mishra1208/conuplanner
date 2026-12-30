// Search inside the course descriptions: what a course is about, not what it is called.

/** Concordia's data often only says "Please see UGRD Calendar": that is no description. */
export const described = (text) => (/^(please )?see (the )?(ugrd|grad|undergraduate|graduate)/i.test(text) ? '' : text);

const RULE = /^(Prerequisites?|Corequisites?|Co-requisites?|NOTES?|Notes?)\b\s*(\/|:|\d)|^(Students who (have|has)|This course may not be|If prerequisites? are not|The following courses? must|Never Taken)|may not take this course for credit/;
/** The part of a description that says what the course covers. Rules and notes name other courses, so the search leaves them out. */
export function about(text) {
    const own = text.split(/(?<=[.!?])\s+(?=[\p{Lu}\d])|(?<=[a-z\d)]\.)(?=[A-Z][a-z])/u).filter((sentence) => !RULE.test(sentence)).join(' ').trim();
    // Where the text runs on without full stops, the rule and the subject are one sentence: better to search all of it.
    return own.length < 40 && text.length > 200 ? text : own;
}

// The drawers of the cabinet, in sets: [set, drawers], and each drawer is [id, name, beginnings of the words that belong to it].
// A word with two meanings is written out: "programming" alone would also find recreation programs.
export const SETS = [
    ['Computing', [
        ['programming', 'Programming', ['computer program', 'programming language', 'programming technique', 'programming concept', 'programming for', 'structured programming', 'parallel programming', 'multicore programming', 'statistical programming', 'web programming', 'object-oriented', 'software development', 'python', 'java', 'c++']],
        ['ai', 'AI', ['artificial intelligence', 'machine learning', 'neural network', 'deep learning', 'pattern recognition']],
        ['security', 'Cybersecurity', ['cybersecurity', 'cyber security', 'cryptograph', 'information systems security', 'information security', 'computer security', 'network security', 'malware']],
        ['data', 'Data', ['database', 'data mining', 'big data', 'data science', 'data analytics']],
        ['algorithms', 'Algorithms', ['algorithm', 'data structure']],
        ['web', 'Web', ['web programming', 'web development', 'web-based', 'web application', 'mobile app', 'web service', 'web design', 'website']],
        ['games', 'Games', ['video game', 'computer game', 'game design', 'game development', 'game studio', 'gaming']],
        ['hardware', 'Hardware', ['microprocessor', 'microcontroller', 'computer architecture', 'computer organization', 'digital system', 'embedded system', 'fpga', 'operating system', 'system hardware']],
    ]],
    ['Engineering', [
        ['robots', 'Robots', ['robot', 'cyborg', 'mechatronic']],
        ['aircraft', 'Aircraft', ['aircraft', 'aerodynamic', 'avionic', 'aerospace', 'space flight']],
        ['buildings', 'Buildings', ['buildings', 'building engineering', 'building design', 'building envelope', 'building science', 'building system', 'building material', 'building structure', 'building service', 'solar building']],
        ['structures', 'Structures', ['bridges', 'structural analysis', 'structural design', 'reinforced concrete', 'steel structure', 'structural system', 'foundation design']],
        ['energy', 'Energy', ['renewable energy', 'solar energy', 'wind energy', 'power system', 'energy conversion', 'thermodynamic', 'energy system', 'heat transfer']],
        ['electronics', 'Electronics', ['electronics', 'electronic circuit', 'integrated circuit', 'circuit analysis', 'circuit design', 'electric circuit', 'transistor', 'semiconductor', 'amplifier']],
        ['manufacturing', 'Manufacturing', ['manufacturing', 'machining', '3d printing']],
        ['water', 'Water', ['wastewater', 'hydraul', 'fluid mechanics', 'water resource', 'hydrolog']],
    ]],
    ['Business', [
        ['startups', 'Startups', ['entrepreneur', 'startup', 'start-up', 'new venture']],
        ['investing', 'Investing', ['investment', 'investing', 'stock market', 'portfolio management', 'securities']],
        ['marketing', 'Marketing', ['marketing', 'advertis', 'consumer behavio']],
        ['accounting', 'Accounting', ['accounting', 'auditing']],
        ['leadership', 'Leadership', ['leadership', 'negotiation']],
        ['supply', 'Supply chains', ['supply chain', 'logistics', 'inventory']],
        ['taxes', 'Taxes', ['taxation', 'income tax', 'taxes']],
        ['property', 'Real estate', ['real estate']],
    ]],
    ['Science', [
        ['space', 'Space', ['astronom', 'astrophysic', 'galax', 'planets', 'planetary', 'outer space', 'solar system', 'spacecraft', 'space flight', 'the universe']],
        ['climate', 'Climate', ['climate change', 'climate system', 'global warming', 'changing climate']],
        ['animals', 'Animals', ['animal', 'wildlife', 'zoolog', 'vertebrate']],
        ['food', 'Food', ['food', 'nutrition', 'culinar']],
        ['brain', 'Brain', ['brain', 'neurosci', 'neurobiolog']],
        ['genetics', 'Genetics', ['genetic', 'genom']],
        ['health', 'Health', ['health']],
        ['sport', 'Sport', ['sport', 'athlet']],
    ]],
    ['Arts and society', [
        ['film', 'Film', ['film', 'cinema']],
        ['music', 'Music', ['music', 'jazz']],
        ['photography', 'Photography', ['photograph']],
        ['theatre', 'Theatre', ['theatre', 'theatrical', 'introduction to acting']],
        ['dance', 'Dance', ['dance', 'choreograph']],
        ['poetry', 'Poetry', ['poetry', 'poem']],
        ['crime', 'Crime', ['crime', 'criminal', 'criminolog', 'forensic']],
        ['myths', 'Myths', ['myth', 'folklore']],
    ]],
];
export const TOPICS = SETS.flatMap(([, drawers]) => drawers);

const SKIP = new Set(['a', 'an', 'and', 'the', 'of', 'in', 'on', 'to', 'for', 'or', 'with', 'about', 'how', 'i', 'want', 'learn', 'course', 'courses', 'class', 'classes']);
// Short forms that the descriptions write in full.
const FULL = { ai: 'artificial intelligence', ml: 'machine learning', hr: 'human resource', vr: 'virtual reality' };
const ACCENTS = { a: 'aàâä', c: 'cç', e: 'eéèêë', i: 'iîï', o: 'oôö', u: 'uùûü' };

const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const loose = (text) => [...text].map((c) => (ACCENTS[c] ? `[${ACCENTS[c]}]` : c === ' ' ? '\\s+' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('');
// A long word also finds its longer forms (robot, robotics). A short one has to be the whole word, so that "art" is not "article".
const starts = (words) => new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.join('|')})[\\p{L}\\p{N}]*`, 'giu');
const pattern = (word) => {
    if (word.length < 4) return new RegExp(`(?<![\\p{L}\\p{N}])(?:${loose(word)}s?${FULL[word] ? `|${loose(FULL[word])}` : ''})(?![\\p{L}\\p{N}])`, 'giu');
    return starts([loose(/[^siu]s$/.test(word) && !word.endsWith('ics') ? word.slice(0, -1) : word)]);
};

/** What to look for: every pattern has to be found. */
export const wordsOf = (query) => {
    const all = plain(query).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
    const useful = all.filter((w) => !SKIP.has(w));
    return useful.map(pattern);
};
export const topicWords = (id) => { const topic = TOPICS.find(([own]) => own === id); return topic ? [starts(topic[2].map(loose))] : []; };

const count = (text, find) => text.match(find)?.length ?? 0;

/** Courses that mention every word, best first, in two lists: undergraduate courses in recent schedules, and the rest.
 *  `texts` is { "COMP 352": what it covers }. With `query`, a course code works too. */
export function findAbout(courses, texts, words, query = '') {
    const code = plain(query).replace(/[\s-]+/g, '');
    const phrase = plain(query).trim();
    const now = [];
    const rest = [];
    if (!words.length && !code) return { now, rest };
    const byNumber = /^[a-z]{3,4}\d{1,4}[a-z]*$/.test(code); // a course code, not a topic
    for (const course of courses) {
        const [name, title] = course;
        const text = texts[name] ?? '';
        const own = name.replace(' ', '').toLowerCase();
        let score = 0;
        if (code && (byNumber ? own.startsWith(code) : name.split(' ')[0].toLowerCase() === code)) score = own === code ? 500 : byNumber ? 300 : 1;
        if (!byNumber && words.length && words.every((w) => title.search(w) >= 0 || text.search(w) >= 0)) {
            score += 10 + words.reduce((sum, w) => sum + (title.search(w) >= 0 ? 40 : 0) + Math.min(count(text, w), 5) * 4, 0);
            if (phrase && plain(title) === phrase) score += 80;
            if (words.length > 1 && plain(`${title} ${text}`).includes(phrase)) score += 60;
        }
        if (score) (course[3] && !course[4] ? now : rest).push([score, course]);
    }
    const sorted = (list) => list.sort((a, b) => b[0] - a[0] || a[1][0].localeCompare(b[1][0], 'en', { numeric: true })).map(([, course]) => course);
    return { now: sorted(now), rest: sorted(rest) };
}

/** The whole text cut in pieces: [piece, 1 if it is one of the words]. */
export function marks(text, words) {
    const hits = words.flatMap((w) => [...text.matchAll(w)].map((m) => [m.index, m.index + m[0].length])).sort((a, b) => a[0] - b[0]);
    const parts = [];
    let at = 0;
    for (const [from, to] of hits) {
        if (from < at || from === to) continue;
        if (from > at) parts.push([text.slice(at, from), 0]);
        parts.push([text.slice(from, to), 1]);
        at = to;
    }
    if (at < text.length) parts.push([text.slice(at), 0]);
    return parts;
}
