// What a student is asking for. No AI service: only words, course codes and what was said just before.
import { FACULTIES } from '../../data/subjects.mjs';

export const plain = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’'`]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

/** How many letters are different, up to 3. */
export function apart(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 3;
    let last = Array.from({ length: b.length + 1 }, (_, i) => i);
    let before = null;
    for (let i = 1; i <= a.length; i++) {
        const now = [i];
        for (let j = 1; j <= b.length; j++) {
            now[j] = Math.min(last[j] + 1, now[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            if (before && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) now[j] = Math.min(now[j], before[j - 2] + 1); // two letters swapped
        }
        before = last;
        last = now;
    }
    return Math.min(3, last[b.length]);
}

const KNOWN = ['prerequisite', 'prerequisites', 'corequisite', 'professor', 'professors', 'instructor', 'teacher', 'teaches', 'semester', 'waitlist', 'schedule', 'withdraw', 'deadline', 'deadlines', 'winter', 'summer', 'credits', 'average', 'difficult', 'difficulty', 'register', 'registration', 'enroll', 'shuttle', 'tuition', 'advisor', 'available', 'offered', 'electives', 'elective', 'easiest', 'hardest', 'unlock', 'calculate', 'calculator', 'graduation', 'courses', 'course', 'reading', 'compare'];
/** The same text with small typing mistakes put right, only for words we look for. */
export const spell = (text) => text.replace(/[a-z]{6,}/g, (word) => (KNOWN.includes(word) ? word : KNOWN.find((k) => k.length >= 6 && k[0] === word[0] && apart(word, k) <= (k.length > 8 ? 2 : 1) && !k.startsWith(word) && !word.startsWith(k)) ?? word));

const NOT_SUBJECT = new Set(['fall', 'wint', 'the', 'and', 'for', 'take', 'than', 'with', 'from', 'over', 'have', 'need', 'about', 'only', 'room', 'year', 'may', 'jan', 'feb', 'mar', 'apr', 'jun', 'june', 'jul', 'july', 'aug', 'sep', 'sept', 'oct', 'nov', 'dec', 'term', 'all', 'top', 'any', 'are', 'gpa', 'pay', 'did', 'done', 'was', 'what', 'level', 'like', 'some', 'more', 'both', 'of', 'to']);

/** Course codes in the text, in order: { codes, missing }. "COMP 248 and 249" gives both; a bare "249" uses the subject we were talking about. */
export function readCodes(text, known, subject = null) {
    const subjects = known.subjects;
    const codes = [];
    const missing = [];
    let last = null;
    const add = (own, number, letter) => {
        const full = `${own} ${number}${letter}`.toUpperCase();
        const code = known.has(full) ? full : `${own} ${number}`.toUpperCase();
        const list = known.has(code) ? codes : missing;
        if (!list.includes(code)) list.push(code);
    };
    for (const m of text.matchAll(/(?:\b([a-z]{3,4})[\s-]*)?(?<!\d)(\d{3,4})([a-z]?)\b/g)) {
        const [, word, number, letter] = m;
        const after = text.slice(m.index + m[0].length);
        if (word && subjects.has(word.toUpperCase())) { last = word.toUpperCase(); add(last, number, letter); continue; }
        if (/^\s*-?(level|credits?|students|people|seats)\b/.test(after) || /^(19|20)\d\d$/.test(number)) continue;
        if (word && !NOT_SUBJECT.has(word)) {
            const near = [...subjects].filter((s) => apart(word.toUpperCase(), s) === 1 && known.has(`${s} ${number}`));
            missing.push(`${word.toUpperCase()} ${number}`);
            if (near.length) missing.near = near.map((s) => `${s} ${number}`);
            continue;
        }
        const own = last ?? subject;
        if (own && (known.has(`${own} ${number}`) || last)) { last = own; add(own, number, letter); }
    }
    return { codes, missing };
}

/** "winter", "winter 2027", "next summer": { season, year }. */
export function readTerm(text) {
    const [, season] = /\b(fall|autumn|winter|summer)\b/.exec(text) ?? [];
    if (!season) return null;
    const [, year] = /\b(20\d\d)\b/.exec(text) ?? [];
    return { season: season === 'autumn' ? 'Fall' : season[0].toUpperCase() + season.slice(1), year: year ?? null };
}

const NAMES = FACULTIES.flatMap((f) => f.subjects.map(([code, name]) => [code, plain(name)]));
const SHORT = { cs: 'COMP', 'computer science': 'COMP', 'comp sci': 'COMP', compsci: 'COMP', software: 'SOEN', maths: 'MATH', math: 'MATH', psych: 'PSYC', econ: 'ECON', bio: 'BIOL', accounting: 'ACCO', chemistry: 'CHEM', polisci: 'POLI', 'poli sci': 'POLI', business: 'COMM', mechanical: 'MECH', electrical: 'ELEC', civil: 'CIVI', building: 'BLDG', aerospace: 'AERO', industrial: 'INDU', french: 'FRAN', finance: 'FINA', marketing: 'MARK' };
/** A whole subject: "SOEN", "psychology". */
export const readSubject = (rest, subjects) => (/^[a-z]{3,4}$/.test(rest) && subjects.has(rest.toUpperCase()) ? rest.toUpperCase() : SHORT[rest] ?? NAMES.find(([, name]) => name === rest)?.[0] ?? null);

// What can be asked about one course. The first that fits wins.
const ABOUT_COURSE = [
    ['alert', /\b(alerts?|notify|notified|notification|tell me when|let me know)\b/],
    ['unlocks', /\b(unlocks?|opens? up|leads? to|comes? next|take next)\b|\b(what|which)\b.*\b(after|once i (pass|finish|did|do))\b|^after\b/],
    ['prereqs', /\b(pre-?\s?reqs?|pre-?requisites?|co-?reqs?|co-?requisites?|requirements?|eligible|allowed)\b|\bdo i need\b|\bneeded (for|before)\b|\bneed (for|before|to)\b|\bbefore\b|\bcan i (take|do|register|enroll)\b/],
    ['compare', /\b(vs|versus|compare|easier|harder|better|difference)\b/],
    ['who', /\b(who|teach(es|ing)?|taught|teachers?|profs?|professors?|instructors?)\b/],
    ['seats', /\bhow many (people|students)\b(?!.*\b(fail|pass|drop|get|got))|\b(seats?|spots?|space|spaces|full|open|waitlist(ed)?|wait list|available|availability|get in|get into|sections?|room left)\b/],
    ['times', /\b(times?|days?|schedule|timetable|lectures?|tutorials?|tuts?|labs?)\b/],
    ['terms', /\b(offered|offering|offer|given|(which|what) (terms?|semesters?|season)|only in|every (term|semester)|when (is|can|do|does|will))\b/],
    ['grades', /\b(hard|easy|difficult|difficulty|tough|averages?|grades?|fail(s|ed|ing)?|pass(es|ed|ing)?|workload|worth it|heavy|scary|bird|gpa)\b/],
    ['credits', /\bcredits?\b/],
    ['same', /\b(equivalents?|equivalences?|same as|replace[sd]?)\b/],
    ['info', /\b(about|cover(s|ed)?|description|topics?|learn|describe|content)\b/],
];
export const courseIntent = (text) => ABOUT_COURSE.find(([, find]) => find.test(text))?.[0] ?? null;

// Questions that are not about one course. The first that fits wins.
const GENERAL = [
    ['crisis', /\b(suicid\w*|kill myself|end my life|want to die|hurt myself|self[- ]?harm)\b/],
    ['shuttle', /\b(shuttle|bus)\b/],
    ['gpa', /\b(gpa|grade points?|4\.3|out of 4)\b|\b(what|how much)\b.*\b[a-d][+-](?!\w).*\b(worth|points?)\b/],
    ['dne', /\b(dne|disc|drop|dropping|dropped|withdraw(al|ing)?|refund)\b/],
    ['swap', /\bswap(ping)?\b/],
    ['alert', /\b(alerts?|notify|notified|notification)\b/],
    ['waitlist', /\b(waitlists?|waitlisted|wait lists?)\b(?=.*\b(work|mean|how|rules?|position|move|chance|many)\b)|\b(how|what|does)\b.*\b(waitlists?|wait lists?)\b|^wait ?lists?$|\bhow\b.*\bfull (course|class)\b/],
    ['dates', /\b(deadlines?|last day|important dates|academic dates|reading week|midterm break|spring break|holidays?|exam period|finals?( week| exams?)?|exams?|(winter|christmas|summer) break|first day|cr\/?nc)\b|\b(when|what day|what date|how long|days until)\b.*\b(starts?|begins?|ends?|exams?|over|graduation|graduate|convocation|semester|classes|closed|break|school)\b|\b(is|are)\b.*\b(university|school|concordia|campus)\b.*\b(open|closed)\b/],
    ['register', /\b(how|where)\b.*\b(register|enroll?|sign up|add a (course|class))\b|^(register|registration|how to register)$/],
    ['tuition', /\b(tuition|fees?|scholarships?|bursar(y|ies)|financial aid|loans?)\b/],
    ['advisor', /\b(advisors?|advisers?|advising|academic advice)\b/],
    ['library', /\blibrary\b/],
    ['coop', /\b(co-?op|internships?)\b/],
    ['transfer', /\b(transfer credits?|transfer)\b/],
    ['pass', /\b(passing (grade|mark)|pass mark|minimum grade|grade to pass)\b/],
    ['load', /\b(full|part)[ -]?time\b|\bcourse load\b|\bhow many (courses|credits|classes)\b/],
    ['plan', /\b(what|which)( courses| classes)? (should|can|do) i take\b|\b(core courses|major|minor|degree|graduate|graduating|pathfinder|course sequence|sequence|(plan|planning) my|program requirements|electives do i need)\b/],
];
export const generalIntent = (text) => GENERAL.find(([, find]) => find.test(text))?.[0] ?? null;

const HELLO = /^(hi+|hey+|hello+|hola|bonjour|salut|yo|sup|good (morning|afternoon|evening)|hiya)( (there|clara|again))?\W*$/;
const THANKS = /^(ok(ay)? )?(thanks?|thank you|thx|ty|merci|perfect|great|awesome|nice|cool|ok(ay)?|got it|good|amazing|love it|solid)( (so much|a lot|you|clara|man|bro))*\W*$/;
const BYE = /^(bye+|goodbye|see you|see ya|later|good night)( clara)?\W*$/;
const WHO = /\b(who (are|made|built) (you|this)|what are you|are you (a |an )?(bot|robot|ai|human|real|person|chatgpt)|your name)\b/;
const HELP = /^(help|menu|start|\?+)\W*$|\bwhat (can|do) (you|u) (do|know|answer)\b|\bhow (can|do) (you|u) (help|work)\b|\bwhat (can|should) i ask\b/;
const HOW = /^(how are (you|u)|how r u|hows it going|whats up|how you doing)\W*$/;
export const smallTalk = (text) => (HELLO.test(text) ? 'hello' : THANKS.test(text) ? 'thanks' : BYE.test(text) ? 'bye' : HOW.test(text) ? 'howareyou' : WHO.test(text) ? 'whoareyou' : HELP.test(text) ? 'help' : null);

export const wantsEasy = (text) => (/\b(easiest|easy|bird|highest (averages?|grades?)|gpa boosters?|boost my gpa)\b/.test(text) && /\b(courses?|class(es)?|electives?|easiest|birds?|highest)\b/.test(text) ? 'easy' : /\b(hardest|lowest (averages?|grades?))\b/.test(text) ? 'hard' : null);

export const asksProf = (text) => /\b(prof|profs|professors?|dr|teachers?|instructors?|rmp|ratemyprof(essors?)?|ratings?|rate|reviews?)\b/.test(text);
export const pointsBack = (text) => /\b(it|its|that|this|that one|this one|the (course|class)|there|them|they)\b/.test(text);
export const pointsAtPerson = (text) => /\b(he|she|him|her|his|hes|shes)\b/.test(text);
export const continues = (text) => /^(and|what about|how about|what of|ok(ay)? and|same for|or)\b/.test(text);
export const asksList = (text) => /\b(courses|classes|electives|list|anything|something)\b/.test(text);

const FILLER = new Set('and lab labs tutorial tutorials tut tuts lecture lectures time times day days schedule unlock unlocks cover covers covered people students enrolled fail pass waitlisted equivalent equivalents alert notify together whats hows whos wheres intro introduction basics beginner he she him her his hes shes compare vs versus or without no any a an and the of in on to for or with about how i im ill me my we you your is are was be do does did can could should would will what whats which who whos when where why want wanna like need take taking took learn learning study studying course courses class classes elective electives tell show list find give get search look any some all please hey hi clara there it its that this term terms semester semesters fall winter summer next year good best know info information offered offer offering available open something anything interesting undergraduate undergrad graduate level at concordia teach teaches teaching taught by have has prof profs professor professors dr teacher teachers instructor instructors rating ratings rate rmp ratemyprof ratemyprofessors ratemyprofessor review reviews hard easy difficult difficulty easiest hardest average averages highest lowest grade grades prerequisite prerequisites prereq prereqs credit credits seats seat spots spot full waitlist description descriptions explain describe what about more ones one from bird boost gpa if think opinion'.split(' '));
/** A course title without the small words, so that it can be compared with what was typed. */
export const titleWords = (title) => plain(title).split(/[^\p{L}\p{N}+#-]+/u).filter((w) => w && !/^(and|the|of|in|on|to|for|a|an|intro|introduction|with)$/.test(w)).join(' ');
/** The words that carry the subject: "are there any courses about video games?" becomes "video games". */
export const subjectOf = (text) => text.replace(/\b(20\d\d|[1-9]00)\b(-?\s*level)?/g, ' ').split(/[^\p{L}\p{N}+#-]+/u).filter((w) => w && !FILLER.has(w)).join(' ');

/** Letter grades with their credits: "A in COMP 248, B+ (4 credits)" . `creditsOf` knows a course's credits. */
export function readGrades(raw, creditsOf) {
    const found = [];
    const list = [...raw.matchAll(/(?<![\w+.-])(A\+|A-|A|B\+|B-|B|C\+|C-|C|D\+|D-|D|F|[abcd][+-])(?![\w+-]|['’])/g)];
    list.forEach((m, i) => {
        const part = raw.slice(m.index + m[0].length, list[i + 1]?.index ?? raw.length);
        const [, subject, number] = /^\W*(?:in|for|on)?\W*([A-Za-z]{3,4})[\s-]*(\d{3,4})/.exec(part) ?? [];
        const code = subject ? `${subject.toUpperCase()} ${number}` : null;
        const said = /^\D{0,14}(\d(?:\.\d+)?)\s*-?\s*(?:credits?|cr)\b/i.exec(part)?.[1];
        const known = code ? creditsOf(code) : null;
        found.push({ grade: m[0].toUpperCase(), code: known === null || known === undefined ? null : code, credits: said ? Number(said) : known ?? 3, sure: !!said || (known ?? null) !== null });
    });
    return found;
}

/** Someone is looking for courses on a subject, and not asking something else that we should not guess about. */
export function wantsTopic(text, rest) {
    if (asksList(text) || /\b(about|learn|learning|study|studying|interested|topic|into)\b/.test(text)) return true;
    return !/^(how|do|does|did|is|are|am|can|could|should|would|will|where|why|when|who|tell|what|whats|give|please|i|my)\b/.test(text) && text.split(' ').length - rest.split(' ').length <= 2;
}
