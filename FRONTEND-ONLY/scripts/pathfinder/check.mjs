// An independent rule checker for the tests. It does not reuse the planner's own placement logic.
import ALL from '../../src/lib/pathfinder/courses.mjs';
import { getProgram } from '../../src/lib/pathfinder/programs.mjs';
import { DEFAULT_PROFILE, assumedCourses, groupsFor, termIndex } from '../../src/lib/pathfinder/planner.mjs';

export const COURSES = ALL;
export const make = (o) => ({ ...structuredClone(DEFAULT_PROFILE), start: '2027F', ...o });
export const sum = (l) => Math.round(l.reduce((a, b) => a + b, 0) * 100) / 100;

export function check(profile, plan) {
  const bad = [];
  const finish = new Map(), first = new Map();
  for (const t of plan.terms) for (const x of t.items) {
    if (!first.has(x.item.key)) first.set(x.item.key, t.key);
    finish.set(x.item.key, t.key);
  }
  const owned = new Set([...assumedCourses(profile), ...(getProgram(profile.programId).waive ?? []), ...profile.done, ...profile.exempt]);
  const before = (c, key) => owned.has(c) || (finish.has(c) && termIndex(finish.get(c)) < termIndex(key));
  const by = (c, key) => before(c, key) || (first.has(c) && termIndex(first.get(c)) <= termIndex(key));
  const fixed200 = groupsFor(profile).flatMap((g) => g.req ?? []).filter((c) => c.split(' ')[1][0] === '2' && !owned.has(c));
  const seen = new Set();
  for (const t of plan.terms) {
    const season = t.key[4];
    const jmsb = getProgram(profile.programId).faculty === 'jmsb';
    const cap = t.items.filter((x) => x.item.two);
    if (t.cr > (getProgram(profile.programId).load?.[season] ?? (jmsb ? (season === 'S' ? 12 : 15) : season === 'S' ? 14 : 19))) bad.push(`${t.key} has ${t.cr} credits`);
    if (cap.length && t.cr - sum(cap.map((x) => x.cr)) > 14) bad.push(`${t.key} too heavy beside the capstone`);
    if (Math.abs(sum(t.items.map((x) => x.cr)) - t.cr) > 0.01) bad.push(`${t.key} total is wrong`);
    if (t.skipped && t.items.length) bad.push(`${t.key} was skipped but has courses`);
    for (const { item, part } of t.items) {
      if (part === 2) continue;
      if (seen.has(item.key)) bad.push(`${item.key} twice`);
      seen.add(item.key);
      const f = COURSES[item.code];
      if (!f) continue;
      for (const o of f.p ?? []) if (!o.some((c) => before(c, t.key))) bad.push(`${item.code} in ${t.key} before ${o.join('/')}`);
      for (const o of f.q ?? []) if (!o.some((c) => by(c, t.key))) bad.push(`${item.code} in ${t.key} without ${o.join('/')}`);
      if (f.o && !f.o.includes(season)) bad.push(`${item.code} is not offered in ${t.key}`);
      if (getProgram(profile.programId).credits >= 90) for (const { n, of, by: same } of f.e ?? []) {
        const inTime = (i) => i.status === 'done' || (finish.has(i.key) && termIndex(finish.get(i.key)) - (same ? 1 : 0) < termIndex(t.key));
        const business = /^(ACCO|BANA|BTM|COMM|FINA|IBUS|MANA|MARK|SCOM) /;
        // An open box counts only when every course on its list would.
        const codes = (i) => (i.code ? [i.code] : plan.groups.find((g) => g.id === i.slot)?.from ?? []);
        const fits = (i) => i.counts && i.key !== item.key && i.status !== 'exempt' && codes(i).length && codes(i).every((c) => (of === 'business' ? business.test(c) : c.startsWith(`${of} `)));
        const got = Array.isArray(of) ? of.filter((c) => before(c, t.key)).length : sum(plan.items.filter((i) => fits(i) && inTime(i)).map((i) => i.cr));
        if (got < n) bad.push(`${item.code} in ${t.key} needs ${n} of ${of}, has ${got}`);
      }
      if (!jmsb && item.code[5] === '4') for (const c of fixed200) if (!before(c, t.key)) bad.push(`${item.code} before 200-level ${c}`);
      if (f.two && season !== 'F') bad.push(`${item.code} must start in Fall`);
      if (f.m && getProgram(profile.programId).credits >= 90) {
        const ecp = new Set(groupsFor(profile).filter((g) => g.ecp).map((g) => g.id));
        const cr = sum(plan.items.filter((i) => i.counts && !ecp.has(i.group) && (i.status === 'done' || (finish.has(i.key) && termIndex(finish.get(i.key)) < termIndex(t.key)))).map((i) => i.cr));
        if (cr < f.m) bad.push(`${item.code} needs ${f.m} credits, has ${cr}`);
      }
    }
  }
  if (plan.stuck.length) bad.push(`not placed: ${plan.stuck.map((i) => i.key)}`);
  return bad;
}
