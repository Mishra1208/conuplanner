// Builds a term-by-term plan. Pure functions: no React, no network, no dates read from the clock.
import COURSES from './courses.json' with { type: 'json' };
import { ENTRY, getProgram } from './programs.mjs';

const SEASONS = ['W', 'S', 'F'];
const SEASON_NAME = { W: 'Winter', S: 'Summer', F: 'Fall' };
const FULL_LOAD = { F: 19, W: 19, S: 14 }; // calendar 71.10.4
const CAPSTONE_LOAD = 14; // other credits allowed beside a capstone
const EPS = 0.001;

export const DEFAULT_PROFILE = {
  v: 2, programId: '', entry: 'regular', start: '', cap: 15, summer: 'needed',
  done: [], exempt: [], letter: [], choices: {}, notBefore: {}, skip: [], added: {},
};

export const termName = (key) => `${SEASON_NAME[key[4]]} ${key.slice(0, 4)}`;
export const nextTerm = (key) => {
  const i = SEASONS.indexOf(key[4]);
  return i === 2 ? `${Number(key.slice(0, 4)) + 1}W` : key.slice(0, 4) + SEASONS[i + 1];
};
export const termIndex = (key) => Number(key.slice(0, 4)) * 3 + SEASONS.indexOf(key[4]);
const level = (code) => Number(code.split(' ')[1][0]) * 100;
const round = (n) => Math.round(n * 100) / 100;

export function groupsFor(profile) {
  const program = getProgram(profile.programId);
  if (!program) return [];
  const extra = program.entry && profile.entry !== 'regular' ? ENTRY[profile.entry]?.[program.entry] ?? [] : [];
  return [...extra.map((g) => ({ ...g, ecp: true })), ...program.groups];
}

// Courses Concordia expects a regular student to arrive with.
export function assumedCourses(profile) {
  const program = getProgram(profile.programId);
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
    items.push({ key: code, code, title: f.t, cr: f.c, group: g.id, ecp: !!g.ecp, chosen, status, terms: f.o, pre: f.p ?? [], co: f.q ?? [], min: partOfDegree ? 0 : f.m ?? 0, two: !!f.two, note: f.n, level: level(code), counts: g.counts !== false });
    return { cr: f.c, status };
  };
  const ordered = [...groupsFor(profile)].sort((a, b) => (a.id === 'general') - (b.id === 'general'));
  for (const g of ordered) {
    const need = Math.max(0, round(g.cr - (spilled[g.id] ?? 0)));
    let have = 0, finished = 0, freed = 0;
    for (const code of g.req ?? profile.choices[g.id] ?? []) {
      const x = push(g, code, !g.req);
      if (x.status === 'exempt') { freed += x.cr; if (g.req) have += x.cr; continue; }
      have += x.cr;
      if (x.status === 'done') finished += x.cr;
    }
    if (g.req) replace += freed;
    const left = round(need - have);
    splitCredits(left, g.from).forEach((cr, i) => items.push({ key: `${g.id}#${i + 1}`, slot: g.id, title: g.name, cr, group: g.id, ecp: !!g.ecp, status: 'plan', terms: g.from && !g.ecp ? 'FW' : '', pre: [], co: [], min: slotMin(profile, g), level: g.from && !g.ecp ? slotLevel(profile, g) : 200, counts: true }));
    if (g.spill && left < -EPS) spilled[g.spill] = round((spilled[g.spill] ?? 0) - left);
    const off = g.req ? freed : 0;
    groups.push({ ...g, need: round(need - off), have: round(have - off), done: round(finished), extra: Math.max(0, -left) });
  }
  if (replace > EPS) {
    const g = { id: 'replace', name: 'Credits to replace exempted courses', cr: round(replace), rule: 'advisor' };
    let have = 0, finished = 0;
    for (const code of profile.choices.replace ?? []) { const x = push(g, code, true); if (x.status !== 'exempt') { have += x.cr; if (x.status === 'done') finished += x.cr; } }
    splitCredits(round(replace - have)).forEach((cr, i) => items.push({ key: `replace#${i + 1}`, slot: 'replace', title: g.name, cr, group: 'replace', status: 'plan', terms: '', pre: [], co: [], min: 0, level: 200, counts: true }));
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

const slotLevel = (profile, g) => (['tech', 'cart4', 'ai'].includes(g.id) && !['cert'].includes(profile.programId) ? 400 : 300);
function slotMin(profile, g) {
  if (g.ecp || ['cert', 'cs-minor'].includes(profile.programId)) return 0;
  if (g.id === 'tech') return getProgram(profile.programId).credits === 120 ? 60 : 40;
  return { ai: 30, cselec: 30, cart3: 24, cart4: 48 }[g.id] ?? 0;
}

function random(seed) {
  let a = seed;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export function buildPlan(profile, info = {}) {
  const { items, groups } = requirements(profile, info);
  const assumed = assumedCourses(profile);
  const have = new Set([...assumed, ...profile.done, ...profile.exempt]);
  const todo = items.filter((i) => i.status === 'plan');
  const byCode = new Map(todo.filter((i) => i.code).map((i) => [i.code, i]));

  // Split each rule into "already met", "met by a course in the plan" and "nothing in the plan meets it".
  const missing = [];
  const link = (item, rule, kind) => rule.flatMap((options) => {
    if (options.some((c) => have.has(c))) return [];
    const inPlan = options.filter((c) => byCode.has(c) && c !== item.code);
    if (!inPlan.length) { missing.push({ code: item.code, needs: options, kind }); return []; }
    return [inPlan];
  });
  const pre = new Map(todo.map((i) => [i, link(i, i.pre, 'pre')]));
  const co = new Map(todo.map((i) => [i, link(i, i.co, 'co')]));
  // Every required 200-level course comes before any 400-level course (calendar 71.10.4).
  const early = todo.filter((i) => i.code && !i.chosen && i.level === 200 && i.counts);

  const height = new Map();
  const users = new Map(todo.map((i) => [i, []]));
  for (const i of todo) {
    for (const o of pre.get(i)) for (const c of o.slice(0, 1)) users.get(byCode.get(c)).push([i, 1]);
    for (const o of co.get(i)) for (const c of o.slice(0, 1)) users.get(byCode.get(c)).push([i, 0.3]);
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
    if (i.group === 'letter') height.set(i, height.get(i) + 70);
    if (i.code) height.set(i, height.get(i) + (1 - Number(i.code.split(' ')[1].slice(0, 3)) / 1000) / 2);
  });

  const cap = Math.min(profile.cap, 19);
  const needed = todo.reduce((a, i) => a + i.cr, 0);
  const already = items.filter((i) => i.status === 'done' && i.counts && !i.ecp).reduce((a, i) => a + i.cr, 0);
  const run = (soft, seed) => {
    const rnd = random(seed);
    const order = todo.map((i) => [i, height.get(i) * (seed ? 0.85 + rnd() * 0.3 : 1) + (i.slot ? 0 : 0.2)]).sort((a, b) => b[1] - a[1]).map((x) => x[0]);
    const placed = new Map(); // item -> index of the term in which it is finished
    const terms = [];
    let key = profile.start, left = todo.length, credits = already, idle = 0;
    const carry = {};
    for (let t = 0; t < 60 && left > 0 && idle < 5; t++, key = nextTerm(key)) {
      const season = key[4];
      const skipped = profile.skip.includes(key);
      const term = { key, items: [], cr: 0, skipped };
      for (const [i, cr] of carry[key] ?? []) { term.items.push({ item: i, cr, part: 2 }); term.cr += cr; }
      const capstone = () => term.items.some((x) => x.item.two);
      const limit = () => {
        let l = season === 'S' ? (profile.summer === 'full' ? Math.min(cap, 12) : profile.summer === 'light' || t === 0 ? Math.min(cap, 6) : 8) : Math.min(soft, cap);
        const c = term.items.filter((x) => x.item.two).reduce((a, x) => a + x.cr, 0);
        if (c) l = Math.min(l, CAPSTONE_LOAD + c);
        return Math.min(l, FULL_LOAD[season]);
      };
      const before = (c) => { const i = byCode.get(c); return placed.has(i) && placed.get(i) < t; };
      const start = credits;
      const ready = (i) => {
        if (placed.has(i)) return false;
        if (i.fixed) return i.fixed === key;
        const nb = profile.notBefore[i.key];
        if (nb && termIndex(key) < termIndex(nb)) return false;
        if (season === 'S') {
          if (i.two || (i.slot && !/F?W?S/.test(i.terms) && i.terms)) return false;
          if (profile.summer === 'needed' && t > 0 && i.terms !== 'S') return false;
        }
        if (i.terms && !i.terms.includes(season)) return false;
        if (!i.terms && season === 'S' && i.code) return false;
        if (i.two && (season !== 'F' || profile.skip.includes(nextTerm(key)))) return false;
        if (i.min && start < i.min) return false;
        if (i.level >= 400 && early.some((e) => !(placed.has(e) && placed.get(e) < t))) return false;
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
        if (!i.fixed && term.cr > limit() + EPS) return undo();
        return true;
      };
      if (!skipped) {
        for (const i of order) if (i.fixed === key && !placed.has(i)) add(i);
        for (let again = true; again;) { again = false; for (const i of order) if (!placed.has(i) && !i.fixed && add(i)) again = true; }
      }
      const now = term.items.filter((x) => x.part !== 2);
      for (const x of now) if (x.item.two) { (carry[nextTerm(key)] ??= []).push([x.item, x.item.cr / 2]); }
      credits += term.items.filter((x) => x.part !== 1 && x.item.counts && !x.item.ecp).reduce((a, x) => a + (x.part === 2 ? x.item.cr : x.cr), 0);
      left -= now.length;
      idle = now.length || skipped || season === 'S' ? 0 : idle + 1;
      term.cr = round(term.cr);
      term.capstone = capstone();
      terms.push(term);
    }
    for (const k in carry) if (!terms.some((x) => x.key === k)) terms.push({ key: k, items: carry[k].map(([item, cr]) => ({ item, cr, part: 2 })), cr: round(carry[k].reduce((a, x) => a + x[1], 0)), capstone: true });
    while (terms.length && !terms[terms.length - 1].items.length) terms.pop();
    const loads = terms.filter((x) => x.key[4] !== 'S' && x.items.length).map((x) => x.cr);
    const mean = loads.reduce((a, b) => a + b, 0) / (loads.length || 1);
    const spread = loads.reduce((a, b) => a + (b - mean) ** 2, 0);
    return { terms, stuck: todo.filter((i) => !placed.has(i)), score: todo.filter((i) => !placed.has(i)).length * 1e6 + terms.length * 1e3 + spread };
  };

  let best = null;
  const softs = [cap, cap - 1, cap - 2, cap - 3].filter((s) => s >= 6 || s === cap);
  for (const soft of softs) for (let seed = 0; seed < 14; seed++) { const r = run(soft, seed ? seed * 7919 : 0); if (!best || r.score < best.score - EPS) best = r; }

  const unique = missing.filter((m, n) => missing.findIndex((x) => x.code === m.code && x.needs.join() === m.needs.join()) === n);
  const doneCr = groups.filter((g) => g.counts !== false).reduce((a, g) => a + g.done, 0);
  return {
    terms: best.terms, stuck: best.stuck, missing: unique, assumed, groups, items,
    needed: round(needed), total: round(creditsNeeded(profile)), done: round(doneCr),
    graduation: best.stuck.length || !best.terms.length ? null : best.terms[best.terms.length - 1].key,
  };
}
