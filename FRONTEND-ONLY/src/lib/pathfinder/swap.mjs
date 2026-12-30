// Swaps one course for another in a given term, and refuses anything that breaks a rule.
import { buildPlan, earned as earnedFor, earnText, groupsFor, nextTerm, termIndex, termName } from './planner.mjs';
import { getProgram } from './programs.mjs';
import { choose, removeCourse } from './profile.mjs';
import { canChoose, course } from './rules.mjs';

const SEASON = { F: 'Fall', W: 'Winter', S: 'Summer' };
const no = (why) => ({ ok: false, why });
export const starts = (plan) => { const m = new Map(); for (const t of plan.terms) for (const x of t.items) if (x.part !== 2 && !x.done) m.set(x.item.key, t.key); return m; };
const ends = (plan) => { const m = new Map(); for (const t of plan.terms) for (const x of t.items) if (x.part !== 1 && !x.done) m.set(x.item.key, t.key); return m; };
const sum = (plan) => plan.terms.reduce((a, t) => a + t.items.reduce((b, x) => b + (x.done ? 0 : x.cr), 0), 0);

// Reads Concordia's own prerequisite sentence for courses outside our checked list.
export function readPrerequisites(text = '') {
  const [first, ...rest] = text.split(/(?=never taken|not registered|students? (?:who|may not|cannot)|may not (?:take|be taken))/i);
  const blocked = /^(never taken|not registered|students? (who|may not|cannot)|may not)/i.test(first);
  const before = blocked ? '' : first, never = blocked ? text : rest.join(' ');
  const codes = (s) => {
    const out = []; let subject = null;
    for (const m of s.matchAll(/\b([A-Z]{3,4})?\s?(\d{3})(?!\d)(?!-?\s?level)[A-Z]?\b/g)) { subject = m[1] ?? subject; if (subject) out.push(`${subject} ${m[2]}`); }
    return [...new Set(out)];
  };
  const clean = before.replace(/or (the )?equivalent/gi, '').trim();
  return { text: before.trim(), codes: codes(clean), either: /\bor\b|one of/i.test(clean), together: /co-?requisite|concurrently/i.test(clean), never: codes(never) };
}

// The first rule that stops `code` from being taken in `term`, or null.
export function blocker(profile, plan, code, term, moved, { facts, text } = {}) {
  const f = course(code) ?? facts;
  if (!f) return 'We have no information about this course.';
  const season = term[4], first = starts(plan), last = ends(plan);
  const owned = new Set([...plan.assumed, ...(getProgram(profile.programId)?.waive ?? []), ...profile.done, ...profile.exempt]);
  const before = (c) => owned.has(c) || (c !== moved && last.has(c) && termIndex(last.get(c)) < termIndex(term));
  const by = (c) => before(c) || (c !== moved && first.has(c) && termIndex(first.get(c)) <= termIndex(term));
  const names = (o) => o.join(' or ');
  if (f.o && !f.o.includes(season)) return `Not usually offered in ${SEASON[season]}.`;
  if (!f.o && season === 'S') return 'We cannot confirm that it is offered in Summer.';
  if (f.two && season !== 'F') return 'It has to start in Fall.';
  const pre = (f.p ?? []).filter((o) => !o.some(before));
  if (pre.length) return `Finish ${pre.map(names).join(' and ')} first.`;
  const co = (f.q ?? []).filter((o) => !o.some(by));
  if (co.length) return `Take ${co.map(names).join(' and ')} before it or in the same term.`;
  if (!course(code) && text) {
    const r = readPrerequisites(text);
    const clash = r.never.find((c) => owned.has(c) || (c !== moved && first.has(c)));
    if (clash) return `It cannot be taken together with ${clash}.`;
    if (r.text && !r.codes.length) return `We cannot check this rule here: “${r.text}”`;
    const met = r.codes.filter(r.together ? by : before);
    if (r.codes.length && (r.either ? !met.length : met.length < r.codes.length)) return `Concordia’s rule is not met: “${r.text}”`;
  }
  if ((getProgram(profile.programId)?.credits ?? 90) >= 90 && f.m) {
    const ecp = new Set(groupsFor(profile).filter((g) => g.ecp).map((g) => g.id));
    const earned = plan.items.filter((i) => i.counts && !ecp.has(i.group) && (i.status === 'done' || (i.key !== moved && last.has(i.key) && termIndex(last.get(i.key)) < termIndex(term)))).reduce((a, i) => a + i.cr, 0);
    if (earned < f.m) return `You need ${f.m} program credits first. You would have ${Math.round(earned * 100) / 100}.`;
  }
  for (const rule of (getProgram(profile.programId)?.credits ?? 90) >= 90 ? f.e ?? [] : []) {
    const got = earnedFor(plan.items, rule, code, (i) => i.key !== moved && (i.status === 'done' || (last.has(i.key) && termIndex(last.get(i.key)) < termIndex(term) + (rule.by ? 1 : 0))));
    if (got < rule.n) return `You need ${earnText(rule)} first. You would have ${got}.`;
  }
  if (plan.strict && Number(code.split(' ')[1][0]) >= 4) {
    const early = plan.items.filter((i) => i.code && !i.chosen && i.level === 200 && i.counts && i.status === 'plan' && !before(i.code)).map((i) => i.code);
    if (early.length) return `400-level courses come after all required 200-level courses. Still to do: ${early.join(', ')}.`;
  }
  return null;
}

// What would happen to a new elective: replace the old one, or fill an open elective from a later term.
function placeFor(profile, plan, old, code, term) {
  const taken = plan.items.filter((i) => i.code && i.code !== code).map((i) => i.code);
  const fit = (g, ignore) => canChoose(g, code, taken.filter((c) => c !== ignore), (profile.choices[g.id] ?? []).filter((c) => c !== ignore));
  const own = old.chosen && plan.groups.find((g) => g.id === old.group);
  let why = null;
  if (own) { const c = fit(own, old.code); if (c.ok) return { group: own, replace: true, warn: c.warn }; why = c.why; }
  const first = starts(plan);
  const open = plan.groups.filter((g) => !g.req && plan.items.some((i) => i.slot === g.id && first.has(i.key) && termIndex(first.get(i.key)) > termIndex(term)));
  open.sort((a, b) => !!b.from - !!a.from || (a.rule === 'advisor') - (b.rule === 'advisor'));
  for (const group of open) { const c = fit(group); if (c.ok) return { group, warn: c.warn }; if (c.why && !group.from) why ??= c.why; }
  return { why: why ?? 'It does not fit any elective that is still open after this term.' };
}

// The course the calendar accepts in place of a required one, for example MAST 334 for COMP 361.
function twinOf(profile, code) {
  for (const g of getProgram(profile.programId)?.groups ?? []) for (const [a, b] of Object.entries(g.alt ?? {})) { if (a === code) return b; if (b === code) return a; }
  return null;
}

// Tries the swap for real and checks the whole new plan. Returns { ok, profile, plan, ... } or { ok: false, why }.
// `code` can also be `box:general`: an elective of that group that the student picks later.
export function trySwap(profile, plan, oldCode, code, extra = {}) {
  const old = plan.items.find((i) => i.code === oldCode);
  const first = starts(plan);
  const term = first.get(oldCode);
  if (!old || !term || old.fixed || old.status !== 'plan') return no('This course cannot be swapped.');
  if (code === oldCode) return no('That is the same course.');
  const box = code.startsWith('box:') ? code.slice(4) : null;
  if (box && !plan.items.some((i) => i.slot === box && first.has(i.key) && termIndex(first.get(i.key)) > termIndex(term))) return no('No elective of this kind is left after this term.');
  const twin = twinOf(profile, oldCode) === code;
  const known = plan.items.find((i) => i.code === code);
  if (known && known.status !== 'plan') return no('You already have this course.');
  if (known?.fixed) return no('This is an extra course that you placed yourself.');
  if (known && !first.has(code)) return no('This course has no place in your plan yet.');
  if (known && termIndex(first.get(code)) <= termIndex(term)) return no('It is already in this term or an earlier one.');
  const place = box || known ? {} : twin ? { replace: true, twin } : placeFor(profile, plan, old, code, term);
  if (place.why) return no(place.why);
  const why = box ? null : blocker(profile, plan, code, term, oldCode, extra);
  if (why) return no(why);

  // Keep everything up to and including this term where it is. Open boxes are renumbered in order.
  const at = {}, boxes = {};
  for (const t of plan.terms) if (termIndex(t.key) <= termIndex(term)) for (const x of t.items) {
    if (x.done || x.part === 2 || x.item.key === oldCode || x.item.fixed) continue;
    if (x.item.slot) { boxes[x.item.slot] = (boxes[x.item.slot] ?? 0) + 1; at[`${x.item.slot}#${boxes[x.item.slot]}`] = t.key; } else at[x.item.key] = t.key;
  }
  const added = box ? `${box}#${(boxes[box] ?? 0) + 1}` : code;
  let next = place.replace ? removeCourse(profile, oldCode) : profile;
  if (twin) next = { ...next, alt: [...(profile.alt ?? []).filter((c) => c !== oldCode), code] };
  else if (!known && !box) next = choose(next, place.group.id, code, course(code) ? undefined : extra.facts);
  const { [code]: _, ...notBefore } = next.notBefore;
  if (!place.replace) notBefore[oldCode] = nextTerm(term);
  const keys = plan.items.filter((i) => i.code && !at[i.key] && i.key !== code && first.has(i.key)).map((i) => i.key);
  next = { ...next, notBefore, at: { ...at, [added]: term }, hold: { after: term, keys } };

  const after = buildPlan(next, next.info);
  const now = starts(after);
  const here = after.terms.find((t) => t.key === term);
  if (now.get(added) !== term) return no(`It does not fit in ${termName(term)} with your other courses.`);
  if (after.stuck.length > plan.stuck.length) return no(`Then there is no place left for ${after.stuck.map((i) => i.code ?? i.title).join(', ')}.`);
  if (!place.replace && !(now.has(oldCode) && termIndex(now.get(oldCode)) > termIndex(term))) return no(`${oldCode} could not move to a later term.`);
  if (after.missing.some((m) => !plan.missing.some((x) => x.code === m.code && x.needs.join() === m.needs.join()))) return no(place.replace ? `Another course in your plan needs ${oldCode}.` : 'It would leave a prerequisite open.');
  const names = (list) => list.items.filter((x) => x.item.key !== oldCode && x.item.key !== code).map((x) => x.item.slot ?? x.item.key).sort();
  for (const t of plan.terms) if (termIndex(t.key) <= termIndex(term)) {
    const left = names(after.terms.find((x) => x.key === t.key) ?? { items: [] });
    if (names(t).some((n) => { const i = left.indexOf(n); if (i < 0) return true; left.splice(i, 1); return false; })) return no('It would push another course out of this term.');
  }
  if (sum(after) < sum(plan) - 0.01 && !place.replace) return no('Your plan would lose credits.');
  if (sum(after) < after.total - after.done - 0.01) return no('Your plan would lose credits.');
  return {
    ok: true, profile: next, plan: after, replace: !!place.replace, group: place.group?.name, warn: place.warn, term, movedTo: now.get(oldCode) ?? null,
    credits: here.cr, over: term[4] !== 'S' && here.cr > profile.cap + 0.001,
    delay: after.graduation && plan.graduation ? termIndex(after.graduation) - termIndex(plan.graduation) : 0,
  };
}

// Why a course is tied to its term, in words a student can act on, or null when nothing obvious holds it.
function tiedBy(plan, oldCode, term) {
  const here = plan.terms.find((t) => t.key === term)?.items.filter((x) => x.item.code && x.part !== 2 && !x.done).map((x) => x.item.code) ?? [];
  const first = starts(plan);
  const ready = (c) => plan.assumed.includes(c) || plan.items.some((i) => i.code === c && i.status !== 'plan') || (first.has(c) && termIndex(first.get(c)) <= termIndex(term));
  const needs = here.filter((c) => (course(c)?.q ?? []).some((o) => o.includes(oldCode) && !o.some((x) => x !== oldCode && ready(x))));
  if (needs.length) return `${needs.join(' and ')} in the same term ${needs.length > 1 ? 'have' : 'has'} to be taken with or after ${oldCode}. Swap ${needs.length > 1 ? 'those' : 'that'} first.`;
  const last = plan.terms.filter((t) => t.items.some((x) => !x.done)).at(-1);
  if (last?.key === term) return `${termName(term)} is the last term of your plan, so there is no later course to bring forward.`;
  return null;
}

// Every course we can offer without a search, already checked, with the reasons for the ones that fail.
export function swapOptions(profile, plan, oldCode) {
  const old = plan.items.find((i) => i.code === oldCode);
  const first = starts(plan);
  const term = first.get(oldCode);
  const taken = new Set(plan.items.filter((i) => i.code).map((i) => i.code));
  const boxes = plan.groups.filter((g) => plan.items.some((i) => i.slot === g.id && first.has(i.key) && termIndex(first.get(i.key)) > termIndex(term))).map((g) => ({ code: `box:${g.id}`, title: g.name, box: true }));
  const twin = twinOf(profile, oldCode);
  const later = plan.terms.filter((t) => termIndex(t.key) > termIndex(term)).flatMap((t) => t.items.filter((x) => x.item.code && x.part !== 2 && !x.done).map((x) => ({ code: x.item.code, from: t.key })));
  const lists = plan.groups.filter((g) => g.from && !g.req && (g.id === old?.group || plan.items.some((i) => i.slot === g.id)));
  const fresh = [...new Set(lists.flatMap((g) => g.from))].filter((c) => !taken.has(c)).map((code) => ({ code }));
  const rows = [...boxes, ...(twin ? [{ code: twin, twin: true }] : []), ...later, ...fresh.filter((r) => r.code !== twin)].filter((r) => r.code !== oldCode).map((r) => ({ ...r, title: r.title ?? course(r.code)?.t ?? profile.info?.[r.code]?.t ?? r.code, cr: course(r.code)?.c ?? profile.info?.[r.code]?.c ?? 3, ...trySwap(profile, plan, oldCode, r.code, { facts: profile.info?.[r.code] }) }));
  return { term, tied: tiedBy(plan, oldCode, term), good: rows.filter((r) => r.ok).sort((a, b) => a.delay - b.delay), bad: rows.filter((r) => !r.ok) };
}
