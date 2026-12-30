// Moves a course or an open elective to another term, earlier or later, and refuses anything that breaks a rule.
import { buildPlan, nextTerm, termIndex, termName } from './planner.mjs';
import { addCourse, choose, setStatus } from './profile.mjs';
import { blocker, starts } from './swap.mjs';

const SEASON = { F: 'Fall', W: 'Winter', S: 'Summer' };
const no = (why) => ({ ok: false, why });
const round = (n) => Math.round(n * 100) / 100;
export const isMoved = (profile) => Object.keys(profile.at ?? {}).length > 0 || Object.keys(profile.notBefore ?? {}).length > 0;
export const resetMoves = (profile) => ({ ...profile, at: {}, hold: null, notBefore: {} });

// Everything stays where the student sees it now. A pin is "not before this term", so a course whose
// prerequisite moves later can still follow it.
const pins = (plan) => Object.fromEntries([...starts(plan)].filter(([key]) => !plan.items.find((i) => i.key === key)?.fixed));

// Marks courses as finished in the term they stand in. They stay there, and nothing else in the plan moves.
export function finish(profile, plan, codes) {
  const first = starts(plan);
  let next = profile;
  for (const code of codes) {
    const term = first.get(code);
    next = setStatus(next, code, 'done');
    const { [code]: _, ...at } = next.at ?? {};
    if (term) next = { ...next, at, when: { ...next.when, [code]: term } };
  }
  const over = plan.terms.filter((t) => t.items.length && t.items.every((x) => x.done || codes.includes(x.item.code))).map((t) => t.key);
  next = { ...next, past: [...new Set([...(profile.past ?? []), ...over])] };
  const same = (a) => { const now = starts(a); return [...first].every(([key, term]) => codes.includes(key) || now.get(key) === term); };
  if (same(buildPlan(next, next.info))) return next;
  const at = pins(plan);
  for (const code of codes) delete at[code];
  const held = { ...next, at, hold: null };
  return buildPlan(held, held.info).stuck.length > plan.stuck.length ? next : held;
}

// Everything that has to wait for this course, directly or through another one.
function waitingFor(plan, item) {
  const out = new Set([item.key]);
  for (let grew = true; grew;) {
    grew = false;
    for (const i of plan.items) {
      if (out.has(i.key) || i.status !== 'plan') continue;
      const linked = [...i.pre, ...i.co].some((o) => o.some((c) => out.has(c)));
      if (linked || (plan.strict && i.level >= 400 && item.level === 200) || i.min > 0 || i.earn.length) { out.add(i.key); grew = true; }
    }
  }
  return out;
}

// What an open elective needs before it can stand in a term.
function boxBlocker(plan, item, term) {
  const season = term[4], first = starts(plan);
  if (item.terms && !item.terms.includes(season)) return `These electives are not usually offered in ${SEASON[season]}.`;
  const wait = item.pre.filter((o) => !o.some((c) => plan.assumed.includes(c) || !plan.items.some((i) => i.code === c && i.status === 'plan') || termIndex(first.get(c) ?? '9999F') < termIndex(term)));
  if (wait.length) return `These electives come after ${wait.flat().join(' and ')}.`;
  if (plan.strict && item.level >= 400 && plan.items.some((i) => i.code && !i.chosen && i.counts && i.level === 200 && i.status === 'plan' && !(termIndex(first.get(i.key) ?? '9999F') < termIndex(term)))) return 'These electives come after all required 200-level courses.';
  if (item.min) {
    const earned = plan.items.filter((i) => i.counts && !i.ecp && (i.status === 'done' || (i.key !== item.key && first.has(i.key) && termIndex(first.get(i.key)) + (i.two ? 1 : 0) < termIndex(term)))).reduce((a, i) => a + i.cr, 0);
    if (earned < item.min) return `You need about ${item.min} program credits first. You would have ${round(earned)}.`;
  }
  return null;
}

// Returns { ok, profile, plan, credits, over, also, delay } or { ok: false, why }.
// `trade` is the key of something in that term that takes this course's old place.
export function tryMove(profile, plan, key, term, trade = null) {
  const item = plan.items.find((i) => i.key === key);
  const first = starts(plan), from = first.get(key);
  if (!item || !from || item.status !== 'plan') return no('This course has no place in your plan yet.');
  if (from === term) return no('It is already in this term.');
  if (termIndex(term) < termIndex(profile.start)) return no('This is before your first term.');
  if (profile.skip.includes(term)) return no('You took this term off.');
  if (item.two && profile.skip.includes(nextTerm(term))) return no('It runs over two terms, and you took the next one off.');
  const why = item.code ? blocker(profile, plan, item.code, term, item.code, { facts: profile.info?.[item.code] ?? { t: item.title, c: item.cr, o: item.terms } }) : boxBlocker(plan, item, term);
  if (why) return no(why);

  const { [key]: _, ...notBefore } = profile.notBefore;
  let next;
  if (item.fixed) {
    const added = Object.fromEntries(Object.entries(profile.added).map(([k, v]) => [k, v.filter((c) => c !== key)]).filter(([, v]) => v.length));
    next = { ...profile, at: pins(plan), hold: null, added: { ...added, [term]: [...(added[term] ?? []), key] } };
  } else next = { ...profile, notBefore, hold: null, at: { ...pins(plan), [key]: term, ...(trade ? { [trade]: from } : {}) } };
  if (trade) { const { [trade]: __, ...rest } = next.notBefore; next.notBefore = rest; }

  let after = buildPlan(next, next.info), now = starts(after);
  const full = `${termName(term)} would go over the credits Concordia allows in one term.`;
  if (now.get(key) !== term) return { ...no(full), full: true };
  if (trade && now.get(trade) !== from) return no('They cannot trade places.');
  // The plan would run longer: see whether the later terms can absorb the change.
  if (!item.fixed && after.graduation && plan.graduation && termIndex(after.graduation) > termIndex(plan.graduation)) {
    const edge = termIndex(from) < termIndex(term) ? from : term;
    const at = Object.fromEntries(Object.entries(next.at).filter(([k, t]) => k === key || termIndex(t) <= termIndex(edge)));
    const looser = { ...next, at, hold: { after: edge, keys: plan.items.filter((i) => i.code && !at[i.key] && first.has(i.key)).map((i) => i.key) } };
    const b = buildPlan(looser, looser.info);
    if (!b.stuck.length && starts(b).get(key) === term && termIndex(b.graduation) < termIndex(after.graduation)) { next = looser; after = b; now = starts(b); }
  }
  if (after.stuck.length > plan.stuck.length) return no(`Then there is no place left for ${after.stuck.map((i) => i.code ?? i.title).join(', ')}.`);

  const waits = waitingFor(plan, item);
  const also = plan.items.filter((i) => i.key !== key && i.key !== trade && first.has(i.key) && now.get(i.key) !== first.get(i.key)).map((i) => ({ key: i.key, code: i.code, title: i.title, from: first.get(i.key), to: now.get(i.key) }));
  // Nothing may be pushed out just because the term became too full.
  const earlier = termIndex(term) < termIndex(from);
  if (also.some((x) => x.from === term && (earlier || !waits.has(x.key)))) return { ...no(full), full: true };
  if (also.some((x) => termIndex(x.from) < termIndex(earlier ? term : from))) return no('It would change an earlier term.');
  const here = after.terms.find((t) => t.key === term);
  return {
    ok: true, profile: next, plan: after, term, from, credits: here.cr, over: term[4] !== 'S' && here.cr > profile.cap + 0.001, also,
    warn: item.group === 'ecp-core' && termIndex(term) > termIndex(profile.start) + 3 ? 'Concordia expects this course in your first year.' : null,
    delay: after.graduation && plan.graduation ? termIndex(after.graduation) - termIndex(plan.graduation) : 0,
  };
}

// Every term the student could mean, with the result or the reason for each.
export function moveOptions(profile, plan, key) {
  const last = plan.graduation ?? plan.terms.at(-1)?.key ?? profile.start;
  const out = [];
  for (let t = profile.start, extra = 0; extra < 3; t = nextTerm(t)) {
    if (termIndex(t) > termIndex(last)) extra += 1;
    const now = plan.terms.find((x) => x.key === t);
    out.push({ term: t, current: starts(plan).get(key) === t, now: now?.cr ?? 0, ...tryMove(profile, plan, key, t) });
  }
  return out;
}

// What could trade places with this course without touching anything else.
export function tradesFor(profile, plan, key, term) {
  const here = plan.terms.find((t) => t.key === term)?.items.filter((x) => x.part !== 2 && !x.done && !x.item.fixed) ?? [];
  const seen = new Set();
  return here.map((x) => x.item).filter((i) => { const id = i.slot ?? i.key; if (seen.has(id)) return false; seen.add(id); return true; })
    .map((i) => ({ item: i, ...tryMove(profile, plan, key, term, i.key) })).filter((r) => r.ok && !r.also.length && r.delay <= 0);
}

// Puts a newly chosen course in the term where the student opened the box. Falls back to the planner's own choice.
export function chooseAt(profile, plan, groupId, code, facts, box) {
  const plain = choose(profile, groupId, code, facts);
  if (!box) return { profile: plain, term: null };
  const at = pins(plan), old = Object.keys(at).filter((k) => k.startsWith(`${groupId}#`));
  const terms = old.filter((k) => k !== box.key).sort((a, b) => a.split('#')[1] - b.split('#')[1]).map((k) => at[k]);
  for (const k of old) delete at[k];
  terms.forEach((t, n) => { at[`${groupId}#${n + 1}`] = t; });
  const next = { ...plain, at: { ...at, [code]: box.term }, hold: null };
  const a = buildPlan(next, next.info), b = buildPlan(plain, plain.info);
  const good = !a.stuck.length && !(a.graduation && b.graduation && termIndex(a.graduation) > termIndex(b.graduation));
  return { profile: good ? next : plain, term: starts(good ? a : b).get(code) ?? null };
}

// Adds a course to a term, or moves it there when it is already in the plan.
export function addAt(profile, plan, code, facts, text, term) {
  const known = plan.items.find((i) => i.code === code);
  if (known) return known.status !== 'plan' ? no(`You already have ${code}.`) : { ...tryMove(profile, plan, code, term), moved: true };
  if (profile.skip.includes(term)) return no('You took this term off.');
  const why = blocker(profile, plan, code, term, null, { facts, text });
  if (why) return no(why);
  const plain = addCourse(profile, code, facts);
  if (plain.where === 'extra') {
    const next = addCourse(profile, code, facts, term).profile;
    return { ok: true, profile: { ...next, at: pins(plan), hold: null }, where: 'extra', term };
  }
  const next = { ...plain.profile, at: { ...pins(plan), [code]: term }, hold: null };
  const after = buildPlan(next, next.info);
  if (after.stuck.length > plan.stuck.length || starts(after).get(code) !== term) return no(`${termName(term)} would go over the credits Concordia allows in one term.`);
  return { ok: true, profile: next, plan: after, where: plain.where, term };
}
