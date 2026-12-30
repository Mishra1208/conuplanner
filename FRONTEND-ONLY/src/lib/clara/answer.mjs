// Clara's answers. Every number and rule comes from the site's own data or from a Concordia page that is linked. When there is no answer, she says so.
import { findCourses } from '../courseSearch.mjs';
import { about, findAbout, wordsOf } from '../courseWords.mjs';
import { FEW, describe } from '../grades.mjs';
import { POINTS, nearest, termGpa } from '../gpa.mjs';
import { MORE, UNCLEAR, opens } from '../prereqs.mjs';
import { groupByKind, meetingTimes, sectionName, verdict, waitingAdvice } from '../seatFacts.mjs';
import { montrealToday } from '../terms.mjs';
import { DATES, DATES_PAGE } from '../../data/concordiaDates.mjs';
import { asksList, asksProf, continues, courseIntent, generalIntent, plain, pointsAtPerson, pointsBack, readCodes, readGrades, readSubject, readTerm, smallTalk, spell, subjectOf, titleWords, wantsEasy, wantsTopic } from './understand.mjs';

const SEASON = { F: 'Fall', W: 'Winter', S: 'Summer' };
const HUB = 'https://www.concordia.ca/students';
const and = (list, word = 'and') => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} ${word} ${list.at(-1)}`);
const many = (n, one, more = `${one}s`) => `${n.toLocaleString('en-CA')} ${n === 1 ? one : more}`;
const slug = (code) => code.replace(' ', '-');
const day = (date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(new Date(`${date}T12:00:00Z`));
const daysTo = (date, today) => Math.round((Date.parse(date) - Date.parse(today)) / 864e5);
const inDays = (n) => (n === 0 ? 'today' : n === 1 ? 'tomorrow' : `in ${n} days`);
const START = ['What do I need before COMP 352?', 'Any seats in COMP 249?', 'When is the last day to drop?', 'Courses about video games'];

/** The start of a description: whole sentences, not too long. */
export function brief(text, max = 260) {
    const own = about(text ?? '');
    if (own.length <= max) return own;
    const cut = own.slice(0, max);
    const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('; '));
    return stop > 90 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

const usually = (row) => (row[3] ? and([...row[3]].map((t) => SEASON[t])) : null);
const next = (code, skip) => [['prereqs', `What do I need before ${code}?`], ['seats', `Any seats in ${code}?`], ['grades', `Is ${code} hard?`], ['unlocks', `What does ${code} unlock?`], ['who', `Who teaches ${code}?`]].filter(([id]) => id !== skip).slice(0, 3).map(([, q]) => q);

// ---- one course ----

async function info(row, _, data) {
    const [code, title, credits] = row;
    const [text = '', rule = ''] = (await data.details(code.split(' ')[0]))[code.split(' ')[1]] ?? [];
    return {
        say: text ? [] : [`Concordia’s data has no description for ${code}, only the facts below. The official calendar may say more.`],
        card: { kind: 'course', code, title, credits, terms: usually(row), text: brief(text), rule },
        links: [['Full description', `/pages/courses/descriptions#${slug(code)}`], ...(text ? [] : [['Official calendar', `https://www.concordia.ca/academics/${row[4] ? 'graduate' : 'undergraduate'}/calendar/current.html`]])],
    };
}

const needText = (groups) => and(groups.map((g) => (g.length > 1 ? `one of ${and(g, 'or')}` : g[0])));

async function prereqs(row, ask, data) {
    const [code, title] = row;
    const [table, details] = await Promise.all([data.prereqs(), data.details(code.split(' ')[0])]);
    const rule = details[code.split(' ')[1]]?.[1] ?? '';
    const [need, also, state] = table[code] ?? [[], [], 0];
    const links = [['See the tree', `/pages/tree?code=${slug(code)}`]];
    const card = rule ? { kind: 'rule', code, title, text: rule } : null;
    if (!need.length && !also.length && !state) return { say: [`I found no prerequisite for ${code} ${title} in Concordia’s data. Check the calendar too, because some rules are only written there.`], card, links: [['Official calendar', `https://www.concordia.ca/academics/${row[4] ? 'graduate' : 'undergraduate'}/calendar/current.html`]] };
    if (state === UNCLEAR) return { say: [`The rule for ${code} can be read in more than one way, so here are Concordia’s own words. An advisor can confirm it.`], card, links };
    if (ask.asked) {
        const [before, during] = [need, also].map((groups) => groups.find((g) => g.includes(ask.asked)));
        const group = before ?? during;
        const when = before ? ' first' : ', before it or in the same term';
        return { say: [!group ? `No. The rule for ${code} does not name ${ask.asked}. Here is what it says.` : group.length === 1 ? `Yes. ${code} asks for ${ask.asked}${when}.` : `It is one way. ${code} asks for one of ${and(group, 'or')}${when}.`], card, links };
    }
    if (ask.had?.length) {
        const missing = (groups) => groups.filter((g) => !g.some((c) => ask.had.includes(c)));
        const [a, b] = [missing(need), missing(also)];
        const say = [];
        if (!a.length && !b.length) say.push(state === MORE ? `You have the courses that ${code} asks for. The rule also asks for something else, so read it below.` : `Yes. With ${and(ask.had)}, you have the courses that ${code} asks for.`);
        else {
            if (a.length) say.push(`Not with only ${and(ask.had)}. Before ${code} you also need ${needText(a)}.`);
            if (b.length) say.push(`${a.length ? 'You also need' : 'Almost. You also need'} ${needText(b)}, before ${code} or in the same term.`);
            if (state === MORE) say.push('The rule also asks for something else, so read it below.');
        }
        return { say, card, links };
    }
    const say = [];
    if (need.length) say.push(`Before ${code} ${title} you need ${needText(need)}.`);
    if (also.length) say.push(`${need.length ? 'You also need' : `For ${code} ${title} you need`} ${needText(also)}, before it or in the same term.`);
    if (state === MORE) say.push(say.length ? 'The rule also asks for something else, so read it below.' : `${code} asks for something other than a course. Here is the rule.`);
    return { say, card, links };
}

/** Two courses in one term: does one have to come before the other? */
async function together([a, b], _, data) {
    const table = await data.prereqs();
    const state = (c) => table[c[0]]?.[2] ?? 0;
    const first = (x, y) => table[y[0]]?.[2] !== UNCLEAR && (table[y[0]]?.[0] ?? []).some((g) => g.length === 1 && g[0] === x[0]);
    const links = [['See the tree', `/pages/tree?code=${slug(b[0])}`]];
    if (first(a, b) || first(b, a)) { const [x, y] = first(a, b) ? [a, b] : [b, a]; return { say: [`No. ${y[0]} needs ${x[0]} first, so they can’t go in the same term.`], links, ask: next(y[0], '') }; }
    if (state(a) === UNCLEAR || state(b) === UNCLEAR) return { say: ['One of those rules can be read in more than one way, so I can’t say. Look at both prerequisites, or ask an advisor.'], links, ask: [a, b].map((c) => `What do I need before ${c[0]}?`) };
    return { say: [`I see no rule that puts ${a[0]} and ${b[0]} in different terms. You still need the prerequisites of both, and class times that don’t overlap.`], links, ask: [a, b].map((c) => `What do I need before ${c[0]}?`) };
}

async function unlocks(row, _, data) {
    const [code] = row;
    const [table, known] = await Promise.all([data.prereqs(), data.courses()]);
    const rows = new Map(known.map((c) => [c[0], c]));
    const all = opens(table, code).filter(([c]) => rows.get(c)?.[3] && (row[4] || !rows.get(c)[4]));
    const order = (list) => list.map(([c]) => rows.get(c)).sort((a, b) => (b[0].split(' ')[0] === code.split(' ')[0]) - (a[0].split(' ')[0] === code.split(' ')[0]) || a[0].localeCompare(b[0], 'en', { numeric: true }));
    const sure = order(all.filter(([, kind]) => kind === 'needs'));
    const option = order(all.filter(([, kind]) => kind !== 'needs'));
    const links = [['See the tree', `/pages/tree?code=${slug(code)}`]];
    if (!all.length) return { say: [`No course in recent schedules asks for ${code} first.`], links };
    const say = [sure.length ? `${many(sure.length, 'course')} in recent schedules ${sure.length === 1 ? 'needs' : 'need'} ${code} first.${option.length ? ` ${many(option.length, 'more', 'more')} ${option.length === 1 ? 'names' : 'name'} it as one of the choices.` : ''}` : `${many(option.length, 'course')} in recent schedules ${option.length === 1 ? 'names' : 'name'} ${code} as one of the choices.`, all.length === 1 ? 'It may ask for other courses too.' : 'Most of them ask for other courses too.'];
    return { say, card: { kind: 'courses', rows: [...sure, ...option] }, links };
}

/** The term someone means, among those with an open class list. */
async function pickTerm(ask, data) {
    const terms = await data.terms();
    if (!ask.term) return { term: terms[0], terms };
    return { term: terms.find((t) => t.label.startsWith(ask.term.season) && !t.label.includes('/') && (!ask.term.year || t.label.includes(ask.term.year))) ?? null, terms };
}
const named = (term) => `${term.season}${term.year ? ` ${term.year}` : ''}`;

async function live(row, ask, data) {
    const [code] = row;
    const { term, terms } = await pickTerm(ask, data);
    const finder = [['Open Seat Finder', `/pages/seat-finder?course=${slug(code)}`]];
    if (!term) return { stop: { say: [`Concordia’s class list for ${named(ask.term)} is not open, so I can’t see its classes. I can check ${and(terms.map((t) => t.label), 'or')}.`, ...(row[3] ? [`${code} is usually offered in ${usually(row)}.`] : [])], links: finder } };
    const [subject, number] = code.split(' ');
    const [sections, facts] = await Promise.all([data.seats(term.code, subject, number), data.facts(term.code, subject, number).catch(() => ({}))]);
    if (!sections.length) return { stop: { say: [`I see no ${code} classes in ${term.label}.${row[3] ? ` It is usually offered in ${usually(row)}.` : ''}`], links: finder } };
    return { term, sections, facts, finder };
}

async function seats(row, ask, data) {
    const [code, title] = row;
    const got = await live(row, ask, data);
    if (got.stop) return got.stop;
    const { term, sections, facts, finder } = got;
    const { groups, scarce } = groupByKind(sections);
    const main = groups.find((g) => g.kind === ask.kind) ?? groups[0];
    const rows = main.sections.map((s) => { const fact = facts[s.classNbr]; const v = verdict(s.status, fact); return { name: sectionName(s.section).name, time: meetingTimes(s.time), who: s.instructor && s.instructor !== 'Staff' ? s.instructor : '', ...v, advice: waitingAdvice(s.status, fact), quote: fact?.reserved?.passed ? '' : (fact?.reserved?.quote || fact?.note || '').replace(/[\s.]+$/, '.') }; });
    const open = rows.filter((r) => r.tone === 'good' || r.tone === 'care');
    const care = rows.filter((r) => r.tone === 'care');
    const wait = rows.filter((r) => r.tone === 'wait');
    const kind = main.kind.toLowerCase();
    const say = ask.kind && main.kind !== ask.kind ? [`I see no ${ask.kind.toLowerCase()} for ${code} in ${term.label}.`] : [];
    if (ask.when) say.push(`Here ${rows.length === 1 ? 'is' : 'are'} the ${code} ${rows.length === 1 ? kind.replace(/s$/, '') : kind} for ${term.label}.`);
    else if (open.length) say.push(`${rows.some((r) => r.tone === 'good') ? 'Yes. ' : ''}${open.length} of ${rows.length} ${rows.length === 1 ? kind.replace(/s$/, '') : kind} in ${code} ${title} ${open.length === 1 ? 'is' : 'are'} open for ${term.label}.`);
    else if (wait.length) say.push(`${code} ${title} is full for ${term.label}, but ${wait.length === 1 ? 'one waitlist is' : `${wait.length} waitlists are`} open.`);
    else say.push(rows.every((r) => r.tone === 'unknown') ? `Concordia shows no clear status for ${code} right now.` : `${code} ${title} is full for ${term.label}, and I see no open waitlist.`);
    if (rows.some((r) => r.title.includes('reserved'))) say.push('Some seats are reserved. Read the notes below before you register.');
    else if (care.length) say.push('People are on a waitlist for an open class, so getting in may not work.');
    if (scarce.length && main === groups[0]) say.push(`Watch the ${and(scarce.map((g) => g.kind.toLowerCase()))}: ${and(scarce.map((g) => `${g.open} of ${g.sections.length} open`))}.`);
    return { say, card: { kind: 'seats', rows, term: term.label }, links: open.length ? finder : [['Get an email when it opens', finder[0][1]]] };
}

const times = (row, ask, data) => seats(row, { ...ask, when: true }, data);

async function who(row, ask, data) {
    const [code] = row;
    const got = await live(row, ask, data);
    if (got.stop) return got.stop;
    const { term, sections, finder } = got;
    const lectures = groupByKind(sections).groups[0].sections;
    const names = [...new Set(lectures.map((s) => s.instructor).filter((n) => n && n !== 'Staff' && n !== 'TBA'))];
    if (!names.length) return { say: [`Concordia has not named who teaches ${code} in ${term.label} yet. It only says “Staff”.`], links: [...finder, ['Compare professors', '/pages/professor-comparison']] };
    const rated = await Promise.all(names.slice(0, 5).map(async (name) => { const p = (await data.professors(name).catch(() => [])).find((x) => fits(x, name)); return p ?? { name, count: 0 }; }));
    return { say: [`${and(names)} ${names.length === 1 ? 'teaches' : 'teach'} ${code} in ${term.label}.`, ...(rated.some((p) => p.count) ? ['Ratings are from RateMyProfessors, by students who chose to leave one.'] : [])], card: { kind: 'profs', rows: rated }, links: [['Compare professors', '/pages/professor-comparison']] };
}

async function terms(row, ask, data) {
    const [code, title] = row;
    const usual = usually(row);
    if (ask.term) {
        const open = (await pickTerm(ask, data)).term;
        if (open) return seats(row, ask, data);
        if (!usual) return { say: [`${code} is not in the recent schedules I have, so I can’t say if it will run in ${named(ask.term)}.`] };
        const yes = row[3].includes(ask.term.season[0]);
        return { say: [yes ? `Usually yes. ${code} ${title} is normally offered in ${usual}.` : `Usually not. ${code} ${title} is normally offered in ${usual}.`, 'Concordia decides each year, so check again when the schedule is out.'] };
    }
    return usual ? { say: [`${code} ${title} is usually offered in ${usual}.`, 'Concordia decides each year, so check the schedule before you plan around it.'] } : { say: [`${code} ${title} is not in the recent schedules I have, so it may not run every year.`] };
}

async function grades(row, _, data) {
    const [code] = row;
    const all = await data.grades();
    const own = all[code];
    if (!own) return { say: [`Nobody has shared past grades for ${code} yet, so I can’t say how it usually goes.`], links: [['Courses with grades', '/insights'], ['Compare professors', '/pages/professor-comparison']] };
    const d = describe(own[1]);
    const everyone = describe(Object.values(all).map((x) => x[1]).reduce((a, b) => a.map((n, i) => n + b[i])));
    const gap = d.average - everyone.average;
    const say = [`The average in ${code} was ${d.letter} (${d.average.toFixed(2)} out of 4.3), and ${Math.round(d.passed)}% passed.`];
    if (d.total < FEW) say.push(`That is only ${many(d.total, 'student')}, too few to judge the course.`);
    else say.push(Math.abs(gap) < 0.15 ? 'That is close to the average of all the grades we have.' : gap < 0 ? `That is lower than the average of all the grades we have (${everyone.average.toFixed(2)}), so expect some work.` : `That is higher than the average of all the grades we have (${everyone.average.toFixed(2)}).`);
    return { say, card: { kind: 'grades', code, grades: own[1], classes: own[0], total: d.total }, links: [['All past grades', `/insights?course=${slug(code)}`]] };
}

async function compare(rows, _, data) {
    const all = await data.grades();
    const list = rows.slice(0, 3).map((r) => ({ row: r, d: all[r[0]] ? describe(all[r[0]][1]) : null }));
    const known = list.filter((x) => x.d && x.d.total >= FEW);
    const say = [];
    if (known.length > 1) {
        const [a, b] = [...known].sort((x, y) => y.d.average - x.d.average);
        say.push(a.d.average - b.d.average < 0.15 ? `Past grades are about the same in ${a.row[0]} and ${b.row[0]}.` : `Past grades were higher in ${a.row[0]}. That does not make it the right one for you, so read what each covers.`);
    } else say.push(`I don’t have enough past grades to compare ${known.length || list.some((x) => x.d) ? 'both' : 'them'}. Here is what I know.`);
    return { say, card: { kind: 'compare', rows: list.map(({ row: r, d }) => ({ code: r[0], title: r[1], credits: r[2], terms: usually(r), average: d ? `${d.letter} (${d.average.toFixed(2)})` : null, total: d?.total ?? 0 })) } };
}

const credits = async (row) => ({ say: [row[2] <= 12 ? `${row[0]} ${row[1]} is ${many(row[2], 'credit')}.` : `${row[0]} ${row[1]} is not counted in normal credits. Check its page at Concordia.`] });
async function same(row, _, data) {
    const [subject, number] = row[0].split(' ');
    const equal = (await data.details(subject))[number]?.[2];
    return { say: [equal ? `Concordia lists this as equivalent to ${row[0]}: ${equal}` : `Concordia’s data lists no equivalent for ${row[0]}.`, 'An advisor decides what counts for your degree.'], links: [['Find your advisor', `${HUB}/registration/advising.html`]] };
}
const alert = async (row) => ({ say: [row ? `Open ${row[0]} in Seat Finder and choose “Email me when it opens” on a full class. We email you when a seat opens.` : 'Find your course in Seat Finder and choose “Email me when it opens” on a full class. We email you when a seat opens.', 'It is free.'], links: [['Open Seat Finder', `/pages/seat-finder${row ? `?course=${slug(row[0])}` : ''}`]] });

const COURSE = { info, prereqs, unlocks, seats, times, who, terms, grades, credits, same, alert };

// ---- professors ----

/** Every word of the name asked for is in this person's name. */
export const fits = (p, name) => { const own = plain(p.name).split(/[\s.-]+/); return plain(name).split(/[\s.-]+/).filter((w) => w.length > 1).every((w) => own.some((n) => n === w || (w.length > 3 && n.startsWith(w)))); };

async function twoProfessors(text, data) {
    const names = text.replace(/^.*?\b(compare|between)\b/, '').split(/\b(?:and|vs|versus|or|with)\b|,/).map((n) => subjectOf(n)).filter((n) => /^[a-z][a-z .'-]+$/.test(n)).slice(0, 3);
    if (names.length < 2) return null;
    const found = await Promise.all(names.map(async (n) => (await data.professors(n)).find((p) => fits(p, n))));
    if (found.some((p) => !p)) return null;
    return { say: [`Here ${found.length === 2 ? 'are both' : 'are all three'}, from RateMyProfessors.`, ...(found.some((p) => p.count < 10) ? ['Under 10 ratings says little about a professor.'] : [])], card: { kind: 'profs', rows: found }, links: [['Compare them side by side', `/pages/professor-comparison?ids=${found.map((p) => p.id).join(',')}`]], memory: { prof: found[0].name, intent: 'prof' } };
}

async function professor(name, data) {
    const found = (await data.professors(name)).filter((p) => fits(p, name));
    if (!found.length) return null;
    const [top, ...others] = found;
    const say = [];
    if (!top.count) say.push(`${top.name} (${top.department}) has no ratings on RateMyProfessors yet.`);
    else {
        say.push(`${top.name} has ${top.quality.toFixed(1)} out of 5 from ${many(top.count, 'rating')} on RateMyProfessors.`);
        if (top.count < 10) say.push('Under 10 ratings says little about a professor.');
    }
    return { say, card: { kind: 'profs', rows: [top], big: true }, links: [['Compare professors', `/pages/professor-comparison?ids=${top.id}`]], ask: others.slice(0, 3).map((p) => `How is Prof ${p.name}?`), memory: { prof: top.name, intent: 'prof' } };
}

// ---- lists of courses ----

async function byTopic(topic, ask, data) {
    const [courses, words] = await Promise.all([data.courses(), data.words()]);
    const find = wordsOf(topic);
    if (!find.length) return null;
    let { now, rest } = findAbout(courses, words, find, '');
    if (ask.term) now = now.filter((c) => c[3].includes(ask.term.season[0]));
    if (ask.level) now = now.filter((c) => c[0].split(' ')[1][0] === ask.level);
    if (!now.length && (ask.term || ask.level)) rest = [];
    const rows = now.length ? now : rest;
    if (!rows.length) return null;
    return { say: [now.length ? `${many(now.length, 'undergraduate course')} ${now.length === 1 ? 'mentions' : 'mention'} “${topic}”${ask.term ? `, usually offered in ${ask.term.season}` : ''}.` : `No undergraduate course in recent schedules mentions “${topic}”, but ${many(rest.length, 'other course')} ${rest.length === 1 ? 'does' : 'do'}.`], card: { kind: 'courses', rows }, links: [['See them with descriptions', `/pages/courses/descriptions?q=${encodeURIComponent(topic)}`]] };
}

async function bySubject(subject, ask, data) {
    const rows = (await data.courses()).filter((c) => c[0].startsWith(`${subject} `) && c[3] && !c[4] && (!ask.term || c[3].includes(ask.term.season[0])) && (!ask.level || c[0].split(' ')[1][0] === ask.level)).sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true }));
    const what = `${subject} ${ask.level ? `${ask.level}00-level ` : ''}`;
    if (!rows.length) return { say: [`I found no ${what}undergraduate courses${ask.term ? ` usually offered in ${ask.term.season}` : ' in recent schedules'}.`], links: [['Search every course', `/pages/courses/descriptions?subject=${subject}`]] };
    return { say: [`${many(rows.length, `${what}undergraduate course`)} ${ask.term ? `${rows.length === 1 ? 'is' : 'are'} usually offered in ${ask.term.season}` : `${rows.length === 1 ? 'is' : 'are'} in recent schedules`}.`], card: { kind: 'courses', rows }, links: [[`All ${subject} courses`, `/pages/courses/descriptions?subject=${subject}`]] };
}

async function noPrereqs(subject, ask, data) {
    if (!subject) return { say: ['In which subject? For example: COMP courses with no prerequisites.'], ask: ['COMP courses with no prerequisites', 'PSYC courses with no prerequisites'] };
    const [table, all] = await Promise.all([data.prereqs(), data.courses()]);
    const rows = all.filter((c) => c[0].startsWith(`${subject} `) && c[3] && !c[4] && !table[c[0]] && (!ask.term || c[3].includes(ask.term.season[0])) && (!ask.level || c[0].split(' ')[1][0] === ask.level)).sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true }));
    return { say: [`Concordia’s data lists no prerequisite for ${many(rows.length, `${subject} course`)} in recent schedules.`, 'Some rules are only in the calendar, so open the course before you register.'], card: rows.length ? { kind: 'courses', rows } : null, links: [[`All ${subject} courses`, `/pages/courses/descriptions?subject=${subject}`]] };
}

async function byGrades(way, subject, ask, data) {
    const [all, courses] = await Promise.all([data.grades(), data.courses()]);
    const rows = new Map(courses.map((c) => [c[0], c]));
    const list = Object.entries(all).filter(([code]) => rows.has(code) && (!subject || code.startsWith(`${subject} `)) && (!ask.level || code.split(' ')[1][0] === ask.level) && (!ask.term || rows.get(code)[3].includes(ask.term.season[0]))).map(([code, [, g]]) => [describe(g), rows.get(code)]).filter(([d]) => d.total >= FEW).sort((a, b) => (way === 'easy' ? b[0].average - a[0].average : a[0].average - b[0].average));
    if (!list.length) return { say: [`I don’t have enough shared grades${subject ? ` in ${subject}` : ''} to answer that yet.`], links: [['Courses with grades', '/insights']] };
    return { say: [`These had the ${way === 'easy' ? 'highest' : 'lowest'} past averages${subject ? ` in ${subject}` : ''}, out of ${many(list.length, 'course')} with at least ${FEW} shared grades.`, way === 'easy' ? 'A high average does not mean little work. Check that it counts for your degree.' : 'A low average does not mean you will struggle.'], card: { kind: 'courses', rows: list.slice(0, 8).map(([d, c]) => [...c.slice(0, 3), c[3], c[4] ?? 0, `${d.letter} ${d.average.toFixed(2)}`]) }, links: [['All past grades', '/insights']] };
}

// ---- Concordia, dates and the site ----

const KINDS = [['closed', /(winter|christmas) break/], ['reading', /reading week|midterm break|spring break|\bbreak\b/], ['exams', /\bfinals?\b|\bexams?\b/], ['crnc', /cr ?\/? ?nc/], ['graduate', /graduat|convocation/], ['dne', /\bdne\b|refund/], ['disc', /\bdisc\b/], ['add', /\badd\b|regist|enrol/], ['closed', /holiday|(winter|christmas) break|closed|\bopen\b/], ['last', /last (day of|class)|\bends?\b|\bover\b|finish/], ['start', /start|begin|first day|\bback\b/]];
function dates(text, ask, today) {
    const ahead = DATES.filter(([from, , term, , to]) => (to ?? from) >= today && (!ask.term || term.startsWith(ask.term.season) && (!ask.term.year || term.endsWith(ask.term.year))));
    const drop = /\bdrop|withdraw/.test(text) && !/\b(dne|disc)\b|refund/.test(text);
    const kind = drop ? 'drop' : KINDS.find(([, find]) => find.test(text))?.[0] ?? null;
    const of = (k) => ahead.filter((d) => (k === 'drop' ? ['dne', 'disc'].includes(d[3]) : d[3] === k));
    const links = [['Concordia’s academic dates', DATES_PAGE]];
    const list = kind ? of(kind) : ahead.filter((d) => d[2] === ahead[0]?.[2]);
    if (!list.length) return { say: [`I don’t have that date${ask.term ? ` for ${named(ask.term)}` : ''}. Concordia’s page has all of them.`], links };
    const term = list[0][2];
    const shown = list.filter((d) => d[2] === term || kind === 'closed').slice(0, 9);
    const [from, what, , , to] = shown[0];
    const say = kind ? [from <= today && to ? `Right now: ${what}.` : `${what}: ${day(from)}, ${inDays(daysTo(from, today))}.`] : [`Here are the dates still to come for ${term}.`];
    if (kind === 'drop') say.push('After the DNE date you still pay for the course, and DISC shows on your record. It does not change your GPA.');
    if (kind === 'exams') say.push('Your own exam times are in Concordia’s exam schedule.');
    if (kind === 'exams') links.unshift(['Exam schedule', `${HUB}/exams/schedule.html`]);
    return { say, card: shown.length > 1 ? { kind: 'dates', rows: shown.map((d) => [d[0], d[1], daysTo(d[0], today)]), term: kind === 'closed' ? '' : term } : null, links, ask: ['What is the difference between DNE and DISC?', 'When is reading week?', 'When do finals start?'] };
}

const ends = (kind, today) => DATES.find(([from, , , k]) => k === kind && from >= today);
function dne(text, ask, today) {
    if (/\b(when|last day|deadline|until|date|how long|by when)\b/.test(text)) return dates(text, ask, today);
    const [a, b] = [ends('dne', today), ends('disc', today)];
    return {
        say: ['DNE means the course leaves your record and you get your tuition back. DISC means it stays on your record as discontinued and you still pay, but it does not change your GPA.', 'Not going to class is not the same as dropping it. You have to drop it in your Student Centre.', 'If dropping would make you part-time, ask an advisor first. It can affect aid, loans and a study permit.'],
        card: a && b ? { kind: 'dates', term: a[2], rows: [a, b].map((d) => [d[0], d[1], daysTo(d[0], today)]) } : null,
        links: [['Concordia on DNE and DISC', `${HUB}/registration/advising/dne-disc.html`]], ask: ['When is the last day to add a course?', 'How do I swap a course?'],
    };
}

function gpa(raw, text, courses) {
    const calc = [['Open the GPA calculator', '/pages/gpa']];
    const find = new Map(courses.map((c) => [c[0], c[2]]));
    const list = readGrades(raw, (code) => find.get(code));
    if (list.length === 1 && !list[0].code && !/\b(calculate|my gpa)\b/.test(text)) return { say: [`${list[0].grade} is worth ${POINTS[list[0].grade].toFixed(1)} points at Concordia, out of 4.3.`], card: { kind: 'scale', on: list[0].grade }, links: calc };
    if (list.length > 1) {
        const sum = termGpa(list);
        return { say: [`Those ${list.length} grades make a GPA of ${sum.gpa.toFixed(2)} out of 4.3, over ${many(sum.credits, 'credit')}.`, ...(list.some((g) => !g.sure) ? ['I counted 3 credits where you didn’t say. Change that in the calculator if it is different.'] : [])], card: { kind: 'gpa', rows: list }, links: calc };
    }
    const [, own] = /\b([0-4]\.\d{1,2})\b/.exec(text) ?? [];
    if (own && Number(own) <= 4.3 && /\b(good|bad|letter|ok|okay|decent|equal|what is)\b/.test(text)) return { say: [`A ${own} GPA is closest to a ${nearest(Number(own))} average on Concordia’s 4.3 scale.`, 'If it is good enough depends on what you need it for. Scholarships, co-op and grad schools each set their own minimum.'], card: { kind: 'scale', on: nearest(Number(own)) }, links: calc };
    if (/\b(need|raise|reach|goal|boost|bring up|improve|get)\b/.test(text)) return { say: ['The calculator can tell you the grades you need to reach a GPA. Put in your GPA now, your credits, and your goal.'], links: calc };
    return { say: ['Each grade is worth points, up to 4.3 for an A+. Multiply the points by the course’s credits, add them up, and divide by all the credits.', 'Tell me your grades and I’ll do it, for example: GPA with A- in COMP 248 and B+ in MATH 204.'], card: { kind: 'scale' }, links: calc, ask: ['GPA with A- in COMP 248 and B+ in MATH 204', 'What is a B+ worth?'] };
}

const FIXED = {
    crisis: { say: ['I’m really sorry you’re going through this. I’m only a course guide, but people are there for you right now.', 'Call or text 9-8-8, any time, free, anywhere in Canada. If you are in danger, call 911.'], links: [['9-8-8 helpline', 'https://988.ca']], ask: [] },
    shuttle: { say: ['The shuttle between SGW and Loyola is free for Concordia students. It runs Monday to Friday and takes about 30 minutes.', 'It can leave early when it is full. Times change by term, so check the schedule.'], links: [['Shuttle schedule', 'https://www.concordia.ca/maps/shuttle-bus.html']] },
    swap: { say: ['Use “swap” in your Student Centre. It adds the new course and drops the old one together, so you don’t lose your place. It works with waitlists too.', 'Swap doesn’t work after the DNE deadline or if you have a financial hold. Don’t use it to change a tutorial or lab when the lecture is full: you could lose the course.'], links: [['Concordia on registration', `${HUB}/registration.html`]], ask: ['When is the last day to add a course?', 'How do waitlists work?'] },
    waitlist: { say: ['If a course is full, you may be able to join its waitlist. When a place opens, Concordia can enrol you by itself, up to the DNE deadline, and emails you.', 'You can wait for one section of a course, and up to 6 credits a term. A waitlist never guarantees a place.', 'See your position in your Student Centre schedule, in list view.'], links: [['Concordia on waitlists', `${HUB}/registration.html`], ['Open Seat Finder', '/pages/seat-finder']], ask: ['When is the last day to add a course?', 'How do I swap a course?'] },
    register: { say: ['You register in Concordia’s Student Centre, not here. Add the course to your cart, choose Enroll, then check that it is in your schedule. The cart alone does not register you.', 'If it refuses, it is often a time conflict or a missing prerequisite.'], links: [['How to register', `${HUB}/registration.html`]], ask: ['When is the last day to add a course?', 'How do waitlists work?'] },
    tuition: { say: ['I don’t know your fees. They depend on your status and your courses. Concordia’s page has the amounts, aid and payment dates.'], links: [['Fees and financial aid', `${HUB}/financial.html`]] },
    advisor: { say: ['Your advisor’s contact is in your Student Centre, in the Advisor section. Ask them about anything that decides your degree.'], links: [['Concordia advising', `${HUB}/registration/advising.html`]] },
    library: { say: ['Concordia’s library site has the opening hours, books and study rooms.'], links: [['Concordia Library', 'https://library.concordia.ca']] },
    coop: { say: ['I don’t know the co-op rules. Concordia’s co-op page has the programs and how to apply.'], links: [['Concordia co-op', 'https://www.concordia.ca/academics/co-op.html']] },
    transfer: { say: ['I can’t tell which of your credits transfer. An advisor in your faculty decides that.'], links: [['Concordia advising', `${HUB}/registration/advising.html`]] },
    pass: { say: ['I don’t want to guess that one. The grade you need can depend on your program and on the course that comes next. Your advisor can tell you.'], links: [['Concordia advising', `${HUB}/registration/advising.html`]], ask: ['What is a C- worth?', 'How do I calculate my GPA?'] },
    load: { say: ['I can’t tell what is right for you. The number of courses affects aid, loans and study permits, so ask your advisor.', 'If you study at Gina Cody or John Molson, the Degree Pathfinder shows a normal load for each term.'], links: [['Concordia advising', `${HUB}/registration/advising.html`], ['Open Degree Pathfinder', '/pages/degree-tracker']] },
    plan: { say: ['The Degree Pathfinder plans every term for you, with the right order of courses. It covers Gina Cody and John Molson undergraduate programs.', 'Always check the plan with your advisor.'], links: [['Open Degree Pathfinder', '/pages/degree-tracker']], ask: ['What can I take after COMP 249?', 'When is the last day to apply to graduate?'] },
    hello: { say: ['Hi! Ask me about a course, seats, a professor, your GPA or a Concordia date.'], ask: START },
    howareyou: { say: ['Doing well, thanks. What are you looking for?'], ask: START },
    thanks: { say: ['Happy to help. Anything else?'] },
    bye: { say: ['Good luck with your courses!'] },
    whoareyou: { say: ['I’m Clara, ConU Planner’s guide. I’m a program, not a person or a paid AI. I look things up in Concordia’s course data, so I can miss a question, but I don’t make up answers.', 'I’m not part of Concordia, so confirm big decisions with an advisor.'], ask: START },
    help: { say: ['Here is what I can look up:', 'Courses: what they cover, prerequisites, credits, terms and what they unlock.', 'Right now: open seats, waitlists and class times.', 'Past grades, professor ratings, your GPA and Concordia’s dates.'], ask: START },
};

const lost = (text) => ({ say: [`I don’t have an answer for ${text ? `“${text.length > 60 ? `${text.slice(0, 60)}…` : text}”` : 'that'}. I’d rather say so than guess.`, 'Try a course code, a topic, a professor’s name or a date.'], links: [['Search every course', '/pages/courses'], ['Ask the team', '/contact']], ask: START.slice(0, 3), lost: true });

/** One answer: { say, card, links, ask, memory }. `memory` is what the last answer left behind. */
export async function answer(raw, memory = {}, data, now = new Date()) {
    const typed = String(raw).slice(0, 300).trim();
    const text = spell(plain(typed));
    const keep = (result, more = {}) => ({ links: [], card: null, ...result, ask: result.ask ?? [], memory: { ...memory, wait: null, ...more, ...result.memory } });
    if (!text) return keep(lost(''));
    const today = montrealToday(now);
    const small = smallTalk(text);
    if (small && !(memory.wait && small === 'help')) return keep(FIXED[small]);

    const courses = await data.courses();
    if (!courses.length) return keep({ say: ['I can’t reach the course list right now. Please try again in a moment.'], failed: true });
    const rows = new Map(courses.map((c) => [c[0], c]));
    rows.subjects = new Set(courses.map((c) => c[0].split(' ')[0]));
    const ask = { term: readTerm(text), level: /\b([1-9])00\b\s*-?\s*level/.exec(text)?.[1] ?? null, kind: /\b(tuts?|tutorials?)\b/.test(text) ? 'Tutorials' : /\blabs?\b/.test(text) ? 'Labs' : null };
    const { codes, missing } = readCodes(text, rows, memory.course?.split(' ')[0] ?? null);
    const general = generalIntent(text);
    let intent = courseIntent(text.replace(/^(and |ok(ay)? )?(what|how) about\b/, ''));

    if (general === 'crisis') return keep(FIXED.crisis);
    if (general === 'gpa' && (readGrades(typed, () => null).length || !codes.length)) return keep(gpa(typed, text, courses));
    if (general === 'dates' && !(codes.length && !/last day|deadline|begin|start/.test(text))) return keep(dates(text, ask, today));
    if (general === 'dne' && !(codes.length && intent && intent !== 'terms')) return keep(dne(text, ask, today));

    const run = async (row, kind) => {
        const code = row[0];
        const result = await COURSE[kind](row, ask, data);
        return keep({ ask: next(code, kind), ...result }, { course: code, intent: kind });
    };
    const pick = (kind) => (kind === 'compare' ? 'info' : kind);

    if (codes.length) {
        const named = codes.map((c) => rows.get(c));
        if (codes.length > 1) {
            const forWhat = /\bneed(?:ed)?\s+([a-z]{3,4})[\s-]*(\d{3,4}[a-z]?)\s+(?:for|before|to (?:take|do))\b/.exec(text) ?? /\bis\s+([a-z]{3,4})[\s-]*(\d{3,4}[a-z]?)\s+(?:needed|required|a prereq\w*)\b/.exec(text);
            const asked = forWhat && `${forWhat[1]} ${forWhat[2]}`.toUpperCase();
            if (codes.includes(asked)) { ask.asked = asked; return run(rows.get(codes.find((c) => c !== asked)), 'prereqs'); }
            if (codes.length === 2 && /\b(together|same (term|semester|time)|at once)\b/.test(text)) return keep(await together(named, ask, data), { course: codes[0], intent: 'prereqs' });
            const take = [...text.matchAll(/\b(?:take|taking|register for|enroll in|do|for|into)\s+([a-z]{3,4})[\s-]*(\d{3,4}[a-z]?)/g)].map((m) => `${m[1]} ${m[2]}`.toUpperCase()).filter((c) => codes.includes(c));
            if (/\b(can|could|may|allowed|eligible|ready|need|enough)\b/.test(text) && /\b(after|if|with|have|did|done|passed|finished|completed|taken|took|and)\b/.test(text)) {
                const target = take[0] ?? codes[0];
                ask.had = codes.filter((c) => c !== target);
                return run(rows.get(target), 'prereqs');
            }
            if (!intent || ['compare', 'grades', 'info'].includes(intent)) return keep({ ask: codes.slice(0, 2).map((c) => `What is ${c} about?`), ...(await compare(named, ask, data)) }, { course: codes[0], intent: 'info' });
        }
        if (!intent && ask.term) intent = 'terms';
        if (!intent && memory.wait) intent = memory.wait;
        if (!intent && continues(text) && memory.intent) intent = memory.intent;
        return run(named[0], pick(intent) ?? 'info');
    }
    if (missing.length) {
        const near = missing.near ?? [];
        const subject = missing[0].split(' ')[0];
        return keep({ say: [`I can’t find ${missing[0]} in Concordia’s course list.${near.length ? ` Did you mean ${and(near.slice(0, 3), 'or')}?` : ''}`], ask: near.length ? near.slice(0, 3).map((c) => `Tell me about ${c}`) : rows.subjects.has(subject) ? [`${subject} courses`] : [], links: [['Search every course', '/pages/courses']] });
    }

    const rest = subjectOf(text);
    const subject = readSubject(rest, rows.subjects);
    if (/\b(no|without( any)?)\s+(pre-?\s?req\w*|requirements?)/.test(text)) return keep(await noPrereqs(subject, ask, data));
    const easy = wantsEasy(text);
    if (easy) return keep(await byGrades(easy, subject, ask, data));
    if (general && FIXED[general] && !(intent && memory.course && pointsBack(text))) return keep(FIXED[general]);
    if (general === 'alert') return keep(await alert(memory.course ? rows.get(memory.course) : null));

    // Still about the last professor or course.
    if (memory.prof && !rest && (pointsAtPerson(text) || (memory.intent === 'prof' && pointsBack(text)))) return keep(await professor(memory.prof, data) ?? lost(typed));
    if (intent === 'compare' && rest) { const both = await twoProfessors(text, data).catch(() => null); if (both) return keep(both); }
    if (memory.intent === 'prof' && continues(text) && rest) { const other = await professor(rest, data).catch(() => null); if (other) return keep(other); }
    const back = pointsBack(text) || continues(text) || !rest;
    if (memory.course && rows.has(memory.course) && !rest) {
        if (intent) return run(rows.get(memory.course), pick(intent));
        if (ask.term && back) return run(rows.get(memory.course), ['seats', 'who', 'times'].includes(memory.intent) ? memory.intent : 'terms');
    }
    if (!rest && intent) return keep({ say: ['Which course? Give me its code, like COMP 352, or its name.'] }, { wait: pick(intent) });

    if (asksProf(text) && rest) {
        const found = await professor(rest, data);
        return keep(found ?? { say: [`I found no Concordia professor called “${rest}” on RateMyProfessors. Check the spelling, or try only the last name.`], links: [['Compare professors', '/pages/professor-comparison']] });
    }
    if (subject && (asksList(text) || !intent)) return keep(await bySubject(subject, ask, data));
    if (rest) {
        const taught = findCourses(courses, rest, 40).filter((c) => c[3] && !c[4] && rest.length > 2 && !c[0].toLowerCase().startsWith(rest));
        const title = (c) => titleWords(c[1]);
        const exact = taught.find((c) => title(c) === rest);
        const near = rest.includes(' ') ? taught.filter((c) => title(c).startsWith(rest)) : [];
        const one = exact ?? (new Set(near.map(title)).size === 1 ? near[0] : taught.length === 1 && intent ? taught[0] : null);
        const wanted = pick(intent) ?? memory.wait;
        if (one && !asksList(text)) return run(one, wanted ?? 'info');
        if (wanted && wanted !== 'info' && taught.length && !asksList(text)) return keep({ say: [`Several courses match “${rest}”. Which one?`], card: { kind: 'courses', rows: near.length ? near : taught } }, { wait: wanted });
        // Two or three words that no title has may be a name.
        const name = /^[a-z][a-z.' -]+$/.test(rest) && rest.split(' ').length <= 3 && !/\bthe\b/.test(text);
        if (name && !taught.length) { const found = await professor(rest, data).catch(() => null); if (found) return keep(found); }
        const topic = wantsTopic(text, rest) ? await byTopic(rest, ask, data) : null;
        if (topic) return keep({ ask: topic.card.rows.slice(0, 2).map((c) => `What is ${c[0]} about?`), ...topic });
    }
    return keep(lost(typed));
}
