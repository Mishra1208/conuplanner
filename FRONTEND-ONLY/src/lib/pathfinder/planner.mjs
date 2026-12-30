// Builds a term-by-term plan. Pure functions: no React, no network, no dates read from the clock.
import COURSES from './courses.mjs';
import { combine, secondOf } from './jmsb.mjs';
import { ENTRY, getProgram, isJmsb } from './programs.mjs';
import { SEQUENCES, officialTerms } from './sequences.mjs';

const SEASONS = ['W', 'S', 'F'];
const SEASON_NAME = { W: 'Winter', S: 'Summer', F: 'Fall' };
const FULL_LOAD = { F: 19, W: 19, S: 14 }; // calendar 71.10.4
const JMSB_LOAD = { F: 15, W: 15, S: 12 }; // JMSB worksheets, and calendar 61.22.2 for summer
const CAPSTONE_LOAD = 14; // other credits allowed beside a capstone
const EPS = 0.001;

export const DEFAULT_PROFILE = {
  v: 2, programId: '', second: '', entry: 'regular', start: '', cap: 15, summer: 'needed',
  done: [], exempt: [], letter: [], choices: {}, notBefore: {}, at: {}, hold: null, alt: [], skip: [], added: {},
  when: {}, past: [], // the term each course was finished in, and the terms that are over
};

export const termName = (key) => `${SEASON_NAME[key[4]]} ${key.slice(0, 4)}`;
export const nextTerm = (key) => {
  const i = SEASONS.indexOf(key[4]);
  return i === 2 ? `${Number(key.slice(0, 4)) + 1}W` : key.slice(0, 4) + SEASONS[i + 1];
};
export const termIndex = (key) => Number(key.slice(0, 4)) * 3 + SEASONS.indexOf(key[4]);
const level = (code) => Number(code.split(' ')[1][0]) * 100;
const round = (n) => Math.round(n * 100) / 100;

export const loadFor = (program) => program?.load ?? (isJmsb(program) ? JMSB_LOAD : FULL_LOAD);

export function groupsFor(profile) {
  const program = getProgram(profile.programId);
  if (!program) return [];
  const extra = program.entry && profile.entry !== 'regular' ? ENTRY[profile.entry]?.[program.entry] ?? [] : [];
  const used = (code) => profile.alt?.includes(code) || profile.done.includes(code) || profile.exempt.includes(code);
  const base = isJmsb(program) ? jmsbGroups(profile, program) : program.groups;
  const groups = base.map((g) => (g.alt ? { ...g, req: g.req.map((c) => (g.alt[c] && used(g.alt[c]) ? g.alt[c] : c)) } : g));
  const all = [...extra.map((g) => ({ ...g, ecp: true })), ...groups];
  if (!isJmsb(program)) return all;
  // What the student arrives with cannot be chosen again, and Finance students get no credit for IBUS 382.
  const own = assumedCourses(profile);
  const ban = [program.field, profile.second].some((x) => ['finance', 'm-finance'].includes(x)) ? ['IBUS 382', 'FINA 382'] : [];
  return all.map((g) => (g.req ? g : { ...g, own, ban, ...(g.from ? { from: g.from.filter((c) => !ban.includes(c)) } : {}) }));
}

const jmsbGroups = (profile, program) => combine(program, secondOf(profile, program));

// The heaviest Fall or Winter term in Concordia's own sequence, so the default pace can follow it.
export function officialPace(programId) {
  const program = getProgram(programId);
  if (isJmsb(program)) return loadFor(program).F;
  const terms = Object.entries(SEQUENCES[programId]?.F ?? {}).filter(([k]) => k[1] !== 'S');
  let carry = 0;
  const loads = terms.map(([, codes]) => {
    const cr = carry + codes.reduce((a, c) => a + (COURSES[c] ? (COURSES[c].two ? COURSES[c].c / 2 : COURSES[c].c) : 3), 0);
    carry = codes.reduce((a, c) => a + (COURSES[c]?.two ? COURSES[c].c / 2 : 0), 0);
    return cr;
  });
  return Math.min(18, Math.max(16, Math.ceil(Math.max(0, ...loads) * 2) / 2));
}

// Courses Concordia expects a regular student to arrive with.
export function assumedCourses(profile) {
  const program = getProgram(profile.programId);
  if (program?.assume) return program.assume.filter((c) => !profile.letter.includes(c));
  if (program?.id === 'cs-minor') return ['MATH 203', 'MATH 204', 'MATH 205'];
  if (!program?.entry || profile.entry !== 'regular') return [];
  const core = ENTRY.ecp[program.entry][0].req;
  const all = program.id === 'chemical' ? [...core, 'CHEM 206'] : core;
  return all.filter((c) => !profile.letter.includes(c));
}

export const creditsNeeded = (profile) => groupsFor(profile).reduce((a, g) => a + g.cr, 0);

// Splits leftover elective credits into sensible course-sized boxes that add up exactly.
export function splitCredits(credits, list) {
  if (credits < 0.24) return [];
  const sizes = (list ?? []).map((c) => COURSES[c]?.c ?? 3).filter((c) => c >= 3);
  const typical = sizes.length ? sizes.reduce((a, b) => a + b, 0) / sizes.length : 3;
  const largest = sizes.length ? Math.max(...sizes) : 3;
  const n = Math.max(1, Math.ceil(credits / largest - EPS), list ? Math.round(credits / typical) : 0);
  const base = Math.floor((credits / n) * 2) / 2;
  const out = Array(n).fill(base);
  let left = round(credits - base * n);
  for (let i = 0; left > EPS; i = (i + 1) % n) { const add = Math.min(0.5, left); out[i] = round(out[i] + add); left = round(left - add); }
  return out;
}

// Everything the student has to do, as a flat list, plus credit progress for each group.
export function requirements(profile, info = {}) {
  const facts = (code) => COURSES[code] ?? { t: info[code]?.t ?? code, c: info[code]?.c ?? 3, o: info[code]?.o ?? '', unknown: true };
  const done = new Set(profile.done);
  const exempt = new Set(profile.exempt);
  const items = [];
  const groups = [];
  // A minor or certificate student earns most credits in another degree.
  const partOfDegree = (getProgram(profile.programId)?.credits ?? 90) < 90;
  let replace = 0;
  const spilled = {};
  const push = (g, code, chosen) => {
    const f = facts(code);
    const status = done.has(code) ? 'done' : exempt.has(code) ? 'exempt' : 'plan';
    items.push({ key: code, code, title: f.t, cr: f.c, group: g.id, ecp: !!g.ecp, chosen, status, terms: f.o, pre: f.p ?? [], co: f.q ?? [], min: partOfDegree ? 0 : f.m ?? 0, earn: partOfDegree ? [] : f.e ?? [], two: !!f.two, note: f.n, level: level(code), counts: g.counts !== false });
    return { cr: f.c, status };
  };
  const all = groupsFor(profile);
  const required = new Set(all.flatMap((g) => g.req ?? []));
  const ordered = [...all].sort((a, b) => (a.id === 'general') - (b.id === 'general'));
  for (const g of ordered) {
    const need = Math.max(0, round(g.cr - (spilled[g.id] ?? 0)));
    let have = 0, finished = 0, freed = 0;
    for (const code of g.req ?? (profile.choices[g.id] ?? []).filter((c) => !required.has(c))) {
      const x = push(g, code, !g.req);
      if (x.status === 'exempt') { freed += x.cr; if (g.req) have += x.cr; continue; }
      have += x.cr;
      if (x.status === 'done') finished += x.cr;
    }
    if (g.req) replace += freed;
    const left = round(need - have);
    splitCredits(left, g.from).forEach((cr, i) => items.push({ key: `${g.id}#${i + 1}`, slot: g.id, title: g.name, cr, group: g.id, ecp: !!g.ecp, status: 'plan', terms: g.from && !g.ecp ? 'FW' : '', pre: (g.after ?? []).map((c) => [c]), co: [], earn: [], subject: subjectOf(g), min: slotMin(profile, g), level: g.from && !g.ecp ? slotLevel(profile, g) : 200, counts: true }));
    if (g.spill && left < -EPS) spilled[g.spill] = round((spilled[g.spill] ?? 0) - left);
    const off = g.req ? freed : 0;
    groups.push({ ...g, need: round(need - off), have: round(have - off), done: round(finished), extra: Math.max(0, -left) });
  }
  if (replace > EPS) {
    const g = { id: 'replace', name: 'Credits to replace exempted courses', cr: round(replace), rule: 'advisor' };
    let have = 0, finished = 0;
    for (const code of profile.choices.replace ?? []) { const x = push(g, code, true); if (x.status !== 'exempt') { have += x.cr; if (x.status === 'done') finished += x.cr; } }
    splitCredits(round(replace - have)).forEach((cr, i) => items.push({ key: `replace#${i + 1}`, slot: 'replace', title: g.name, cr, group: 'replace', status: 'plan', terms: '', pre: [], co: [], earn: [], min: 0, level: 200, counts: true }));
    groups.push({ ...g, need: g.cr, have: round(have), done: round(finished), extra: Math.max(0, round(have - replace)) });
  }
  // Courses named in the offer letter that the program itself does not include.
  const inPlan = new Set(items.map((i) => i.code));
  const letter = profile.letter.filter((c) => !inPlan.has(c));
  if (letter.length) {
    const g = { id: 'letter', name: 'Extra courses, on top of your degree credits', counts: false };
    let have = 0, finished = 0;
    for (const code of letter) { const x = push(g, code, false); if (x.status === 'exempt') continue; have += x.cr; if (x.status === 'done') finished += x.cr; }
    groups.unshift({ ...g, cr: round(have), need: round(have), have: round(have), done: round(finished), extra: 0 });
  }
  for (const [term, codes] of Object.entries(profile.added)) {
    for (const code of codes) if (!items.some((i) => i.code === code)) { push({ id: 'added', counts: false }, code, true); items[items.length - 1].fixed = term; }
  }
  groups.sort((a, b) => (b.id === 'letter') - (a.id === 'letter') || (b.ecp ? 1 : 0) - (a.ecp ? 1 : 0));
  return { items, groups };
}

// The subject every course of an elective list shares, so an open box can count toward "12 credits of SCOM courses".
const BUSINESS = new Set(['ACCO', 'BANA', 'BTM', 'COMM', 'FINA', 'IBUS', 'MANA', 'MARK', 'SCOM']);
const subject = (code) => code.split(' ')[0];
function subjectOf(g) {
  const all = new Set((g.from ?? []).map(subject));
  return all.size === 1 ? [...all][0] : all.size && [...all].every((s) => BUSINESS.has(s)) ? 'business' : null;
}
const matches = (item, of) => { const s = item.code ? subject(item.code) : item.subject; return item.counts && (of === 'business' ? s === 'business' || BUSINESS.has(s) : s === of); };
export const earnText = ({ n, of }) => (Array.isArray(of) ? `${n} of ${of.join(', ')}` : `${n} ${of === 'business' ? 'business credits' : `credits of ${of} courses`}`);
// How much of a rule like "45 business credits" is met by the items `ok` accepts.
export const earned = (items, rule, self, ok) => (Array.isArray(rule.of)
  ? items.filter((i) => i.code && rule.of.includes(i.code) && ok(i)).length
  : round(items.filter((i) => i.key !== self && i.status !== 'exempt' && matches(i, rule.of) && ok(i)).reduce((a, i) => a + i.cr, 0)));

const slotLevel = (profile, g) => (!isJmsb(getProgram(profile.programId)) && (['tech', 'cart4', 'ai'].includes(g.id) && !['cert'].includes(profile.programId)) ? 400 : 300);
function slotMin(profile, g) {
  if (g.ecp || isJmsb(getProgram(profile.programId)) || ['cert', 'cs-minor'].includes(profile.programId)) return 0;
  if (g.id === 'tech') return getProgram(profile.programId).credits === 120 ? 60 : 40;
  return { ai: 30, cselec: 30, cart3: 24, cart4: 48 }[g.id] ?? 0;
}

function random(seed) {
  let a = seed;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function buildPlan(profile, info = {}) {
  const { items, groups } = requirements(profile, info);
  const program = getProgram(profile.programId);
  const assumed = assumedCourses(profile);
  const have = new Set([...assumed, ...profile.done, ...profile.exempt]);
  const todo = items.filter((i) => i.status === 'plan');
  // Courses finished during the plan stay in their term, so it keeps its place and nothing moves up to replace them.
  const finished = new Map();
  for (const item of items) {
    const term = profile.when?.[item.code];
    if (item.status !== 'done' || !term || termIndex(term) < termIndex(profile.start)) continue;
    const spots = item.two ? [[term, item.cr / 2, 1], [nextTerm(term), item.cr / 2, 2]] : [[term, item.cr, 0]];
    if (spots.some(([key]) => profile.skip.includes(key))) continue;
    for (const [key, cr, part] of spots) finished.set(key, [...(finished.get(key) ?? []), { item, cr, part, done: true }]);
  }
  const lastFinished = Math.max(0, ...[...finished.keys()].map(termIndex));
  const byCode = new Map(todo.filter((i) => i.code).map((i) => [i.code, i]));

  // Split each rule into "already met", "met by a course in the plan" and "nothing in the plan meets it".
  const missing = [];
  const link = (item, rule, kind) => rule.flatMap((options) => {
    if (options.some((c) => have.has(c) || program?.waive?.includes(c))) return [];
    const inPlan = options.filter((c) => byCode.has(c) && c !== item.code);
    if (!inPlan.length) { if (item.code) missing.push({ code: item.code, needs: options, kind }); return []; }
    return [inPlan];
  });
  const pre = new Map(todo.map((i) => [i, link(i, i.pre, 'pre')]));
  const co = new Map(todo.map((i) => [i, link(i, i.co, 'co')]));
  // Rules such as "45 business credits first". One that the whole plan cannot meet is reported, not waited for.
  const earn = new Map(todo.map((i) => [i, i.earn.filter((rule) => {
    if (earned(items, rule, i.key, () => true) >= rule.n) return true;
    missing.push({ code: i.code, needs: [earnText(rule)], kind: 'earn' });
    return false;
  })]));
  // Every required 200-level course comes before any 400-level course (calendar 71.10.4, Gina Cody only).
  const load = loadFor(program);
  const early = isJmsb(program) ? [] : todo.filter((i) => i.code && !i.chosen && i.level === 200 && i.counts);

  const height = new Map();
  const users = new Map(todo.map((i) => [i, []]));
  for (const i of todo) {
    for (const o of pre.get(i)) for (const c of o.slice(0, 1)) users.get(byCode.get(c)).push([i, 1]);
    for (const o of co.get(i)) for (const c of o.slice(0, 1)) users.get(byCode.get(c)).push([i, 0.3]);
    for (const rule of earn.get(i)) for (const x of todo) if (x !== i && (Array.isArray(rule.of) ? rule.of.includes(x.code) : matches(x, rule.of) && (rule.of !== 'business' || earned(items, rule, i.key, () => true) < rule.n + 9))) users.get(x).push([i, 1]);
  }
  const measure = (i, path = new Set()) => {
    if (height.has(i)) return height.get(i);
    if (path.has(i)) return 0;
    path.add(i);
    const h = Math.max(0, ...users.get(i).map(([u, w]) => w + measure(u, path))) + (i.two ? 1 : 0) + (i.terms.length === 1 ? 0.5 : 0);
    path.delete(i); height.set(i, h); return h;
  };
  todo.forEach((i) => measure(i));
  const top400 = Math.max(0, ...todo.filter((i) => i.level >= 400).map((i) => height.get(i)));
  early.forEach((i) => height.set(i, Math.max(height.get(i), top400 + 1)));
  todo.forEach((i) => {
    // The missing CEGEP-level courses come first, as the school asks ("first year of study").
    if (i.group === 'ecp-core') height.set(i, height.get(i) + 60);
    else if (i.ecp && i.group !== 'ecp-outside') height.set(i, height.get(i) + 40);
    if (i.group === 'letter' || (i.chosen && profile.letter.includes(i.code))) height.set(i, height.get(i) + 70);
    if (i.code) height.set(i, height.get(i) + (1 - Number(i.code.split(' ')[1].slice(0, 3)) / 1000) / 2);
  });

  const cap = Math.min(profile.cap, load.F);
  const needed = todo.reduce((a, i) => a + i.cr, 0);
  const already = items.filter((i) => i.status === 'done' && i.counts && !i.ecp).reduce((a, i) => a + i.cr, 0);
  // Where Concordia's own sequence puts each course. Extra first-year credits come a year earlier.
  const target = new Map();
  const shift = groupsFor(profile).some((g) => g.ecp) ? 1 : 0;
  const official = officialTerms(profile.programId, `${Number(profile.start.slice(0, 4)) + shift}${profile.start[4]}`);
  if (official) for (const [key, codes] of Object.entries(official.terms)) for (const c of codes) {
    const i = byCode.get(c) ?? todo.find((x) => x.group === c && !target.has(x) && (x.slot || x.chosen));
    if (i) target.set(i, key);
  }
  const fresh = !todo.some((i) => i.fixed) && !items.some((i) => i.status !== 'plan' && !i.ecp);
  // After a swap, what came later stays later, so the terms the student already saw do not change.
  const swapped = profile.hold && Object.keys(profile.at ?? {}).length > 0;
  const held = (i) => swapped && (i.slot || profile.hold.keys.includes(i.key));
  const run = (soft, seed, follow) => {
    const rnd = random(seed);
    const rank = (i) => (i.ecp || i.group === 'letter' ? 0 : target.has(i) ? termIndex(target.get(i)) : 1e6);
    const order = follow ? [...todo].sort((a, b) => rank(a) - rank(b) || height.get(b) - height.get(a)) : todo.map((i) => [i, height.get(i) * (seed ? 0.85 + rnd() * 0.3 : 1) + (i.slot ? 0 : 0.2)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    const placed = new Map(); // item -> index of the term in which it is finished
    const terms = [];
    let key = profile.start, left = todo.length, credits = already, idle = 0;
    const carry = {};
    for (let t = 0; t < 60 && ((left > 0 && idle < 5) || termIndex(key) <= lastFinished); t++, key = nextTerm(key)) {
      const season = key[4];
      const skipped = profile.skip.includes(key);
      const term = { key, items: [], cr: 0, skipped };
      for (const x of finished.get(key) ?? []) { term.items.push(x); term.cr += x.cr; }
      const over = finished.has(key) && profile.past?.includes(key);
      for (const [i, cr] of carry[key] ?? []) { term.items.push({ item: i, cr, part: 2 }); term.cr += cr; }
      const capstone = () => term.items.some((x) => x.item.two);
      const limit = () => {
        let l = season === 'S' ? (profile.summer === 'full' ? Math.min(cap, load.S) : profile.summer === 'light' || t === 0 ? Math.min(cap, 6) : 8) : Math.min(soft, cap);
        const c = term.items.filter((x) => x.item.two).reduce((a, x) => a + x.cr, 0);
        if (c) l = Math.min(l, CAPSTONE_LOAD + c);
        return Math.min(l, load[season]);
      };
      // A swap may go a little over the pace the student picked, never over the calendar limits.
      const pinned = (i) => profile.at?.[i.key] === key;
      const hardLimit = () => (season === 'S' ? load.S : Math.min(load[season], ...term.items.filter((x) => x.item.two).slice(0, 1).map(() => CAPSTONE_LOAD + term.items.filter((x) => x.item.two).reduce((a, x) => a + x.cr, 0))));
      const before = (c) => { const i = byCode.get(c); return placed.has(i) && placed.get(i) < t; };
      const start = credits;
      const ready = (i) => {
        if (placed.has(i)) return false;
        if (i.fixed) return i.fixed === key;
        if (over && !pinned(i)) return false;
        const nb = profile.notBefore[i.key];
        if (nb && termIndex(key) < termIndex(nb)) return false;
        const at = profile.at?.[i.key];
        if (follow === 'terms' && !at && target.has(i) && termIndex(key) < termIndex(target.get(i))) return false;
        if (at && termIndex(key) < termIndex(at)) return false;
        if (!at && held(i) && termIndex(key) <= termIndex(profile.hold.after)) return false;
        if (season === 'S') {
          if (i.two || (i.slot && !/F?W?S/.test(i.terms) && i.terms)) return false;
          if (profile.summer === 'needed' && t > 0 && i.terms !== 'S' && !pinned(i)) return false;
        }
        if (i.terms && !i.terms.includes(season)) return false;
        if (!i.terms && season === 'S' && i.code) return false;
        if (i.two && (season !== 'F' || profile.skip.includes(nextTerm(key)))) return false;
        if (i.min && start < i.min) return false;
        if (i.level >= 400 && early.some((e) => !(placed.has(e) && placed.get(e) < t))) return false;
        if (earn.get(i).some((rule) => earned(items, rule, i.key, (x) => x.status === 'done' || (placed.has(x) && placed.get(x) < t + (rule.by ? 1 : 0))) < rule.n)) return false;
        return pre.get(i).every((o) => o.some(before));
      };
      // Adds a course together with any corequisites it still needs, or nothing at all.
      const add = (i, trail = []) => {
        if (trail.includes(i)) return true;
        if (!ready(i)) return false;
        const cr = i.two ? i.cr / 2 : i.cr;
        const saved = term.items.length;
        const undo = () => { while (term.items.length > saved) { const x = term.items.pop(); term.cr -= x.cr; placed.delete(x.item); } return false; };
        placed.set(i, i.two ? t + 1 : t);
        term.items.push({ item: i, cr, part: i.two ? 1 : 0 }); term.cr += cr;
        for (const o of co.get(i)) if (!o.some((c) => placed.has(byCode.get(c))) && !o.some((c) => add(byCode.get(c), [...trail, i]))) return undo();
        if (!i.fixed && term.cr > (pinned(i) ? hardLimit() : limit()) + EPS) return undo();
        return true;
      };
      if (!skipped) {
        for (const i of order) if (i.fixed === key && !placed.has(i)) add(i);
        for (const i of order) if (pinned(i) && !placed.has(i)) add(i);
        const fill = (most) => { for (let again = true; again;) { again = false; for (const i of order) if (!placed.has(i) && !i.fixed && (!i.slot || !i.pre.length || term.items.filter((x) => x.item.slot === i.slot).length < most) && add(i)) again = true; } };
        // JMSB major electives are spread out: at most three in a term while something else fits.
        if (isJmsb(program)) fill(3);
        fill(Infinity);
        // A single 1.5-credit course can leave a gap that no other course fits. Trade it for a full course.
        if (isJmsb(program) && season !== 'S' && limit() - term.cr > 1.49 && limit() - term.cr < 1.51) for (const x of [...term.items].reverse()) {
          if (x.done || x.cr !== 1.5 || x.part || x.item.fixed || pinned(x.item)) continue;
          const others = term.items.filter((y) => y !== x);
          if (others.some((y) => y.part !== 2 && !y.done && co.get(y.item).some((o) => o.includes(x.item.code) && !o.some((c) => c !== x.item.code && placed.has(byCode.get(c)))))) continue;
          const at = term.items.indexOf(x);
          term.items.splice(at, 1); term.cr -= 1.5; placed.delete(x.item);
          const swap = order.find((i) => i !== x.item && i.cr === 3 && !i.fixed && !placed.has(i) && add(i));
          if (swap) break;
          term.items.splice(at, 0, x); term.cr += 1.5; placed.set(x.item, t);
        }
      }
      const now = term.items.filter((x) => x.part !== 2 && !x.done);
      for (const x of now) if (x.item.two) { (carry[nextTerm(key)] ??= []).push([x.item, x.item.cr / 2]); }
      credits += term.items.filter((x) => !x.done && x.part !== 1 && x.item.counts && !x.item.ecp).reduce((a, x) => a + (x.part === 2 ? x.item.cr : x.cr), 0);
      left -= now.length;
      idle = now.length || finished.has(key) || skipped || season === 'S' ? 0 : idle + 1;
      term.cr = round(term.cr);
      term.capstone = capstone();
      terms.push(term);
    }
    for (const k in carry) if (!terms.some((x) => x.key === k)) terms.push({ key: k, items: carry[k].map(([item, cr]) => ({ item, cr, part: 2 })), cr: round(carry[k].reduce((a, x) => a + x[1], 0)), capstone: true });
    while (terms.length && !terms[terms.length - 1].items.length) terms.pop();
    const loads = terms.filter((x) => x.key[4] !== 'S' && x.items.length).map((x) => x.cr);
    const mean = loads.reduce((a, b) => a + b, 0) / (loads.length || 1);
    const spread = loads.reduce((a, b) => a + (b - mean) ** 2, 0);
    let same = 0;
    for (const x of terms) for (const y of x.items) if (y.part !== 2 && target.get(y.item) === x.key) same += 1;
    return { terms, same, stuck: todo.filter((i) => !placed.has(i)), score: todo.filter((i) => !placed.has(i)).length * 1e6 + terms.length * 1e3 + spread };
  };

  let best = null;
  const softs = [cap, cap - 1, cap - 2, cap - 3].filter((s) => s >= 6 || s === cap);
  for (const soft of softs) for (let seed = 0; seed < 14; seed++) { const r = run(soft, seed ? seed * 7919 : 0); if (!best || r.score < best.score - EPS) best = r; }

  // Concordia's own order wins whenever it finishes just as early.
  if (target.size) {
    const tries = [];
    for (const follow of fresh ? ['terms', 'order'] : ['order']) for (const soft of softs) tries.push(run(soft, 0, follow));
    const good = tries.filter((r) => r.stuck.length <= best.stuck.length && r.terms.length <= best.terms.length);
    good.sort((a, b) => (fresh ? b.same - a.same : 0) || a.score - b.score);
    if (good.length) best = good[0];
  }
  const planned = new Map();
  for (const x of best.terms) for (const y of x.items) if (y.part !== 2) planned.set(y.item, x.key);
  const compared = fresh && official?.exact ? [...target].filter(([i]) => i.code && !i.chosen) : [];
  const moved = compared.filter(([i, key]) => planned.get(i) !== key).map(([i, key]) => ({ code: i.code, official: key, planned: planned.get(i) }));

  const unique = missing.filter((m, n) => missing.findIndex((x) => x.code === m.code && x.needs.join() === m.needs.join()) === n);
  const doneCr = groups.filter((g) => g.counts !== false).reduce((a, g) => a + g.done, 0);
  return {
    terms: best.terms, stuck: best.stuck, missing: unique, assumed, strict: !isJmsb(program), groups, items,
    official: compared.length ? { same: compared.length - moved.length, of: compared.length, moved } : null,
    needed: round(needed), total: round(creditsNeeded(profile)), done: round(doneCr),
    graduation: best.stuck.length || !todo.length ? null : best.terms.findLast((t) => t.items.some((x) => !x.done)).key,
  };
}
