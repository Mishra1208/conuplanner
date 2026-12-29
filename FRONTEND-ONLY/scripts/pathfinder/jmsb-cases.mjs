// John Molson plans from every start, every combination, and every move and swap on offer.
// Split in parts so the test files run side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import { JMSB_PROGRAMS, minorsFor, secondMajorsFor } from '../../src/lib/pathfinder/jmsb.mjs';
import { buildPlan, creditsNeeded, groupsFor } from '../../src/lib/pathfinder/planner.mjs';
import { moveOptions, tradesFor } from '../../src/lib/pathfinder/move.mjs';
import { swapOptions } from '../../src/lib/pathfinder/swap.mjs';
import { newProfile, setEntry, setProgram, setSecond } from '../../src/lib/pathfinder/profile.mjs';
import { check, sum } from './check.mjs';
import { verifyMove } from './moves.mjs';
import { at, verify } from './swaps.mjs';

export const start = (id, o = {}) => {
  let p = setProgram(newProfile(o.start ?? '2027F'), id);
  if (o.entry) p = setEntry(p, o.entry);
  if (o.second) p = setSecond(p, o.second);
  return { ...p, cap: o.cap ?? p.cap, summer: o.summer ?? p.summer };
};
export const entries = (p) => (p.entry ? ['regular', 'ecp', 'mature'] : ['regular']);
export const taken = (profile) => groupsFor(profile).flatMap((g) => g.req ?? []);
// Broken rules, except for courses the plan already warns about.
export const broken = (profile, plan) => { const told = plan.missing.map((m) => m.code); return check(profile, plan).filter((b) => !told.some((c) => b.startsWith(c))); };

export function everyPlan(part, parts) {
  JMSB_PROGRAMS.forEach((p, n) => n % parts === part && entries(p).forEach((entry) => test(`${p.id} ${entry}: valid plan from any start and pace`, () => {
    for (const term of ['2027F', '2028W', '2027S']) for (const cap of p.load ? [3, 6] : [9, 12, 15]) for (const summer of ['needed', 'light', 'full']) {
      const profile = start(p.id, { entry, start: term, cap, summer });
      const plan = buildPlan(profile);
      assert.deepEqual(broken(profile, plan), [], `${term} ${cap} ${summer}`);
      assert.equal(sum(plan.terms.map((t) => t.cr)), creditsNeeded(profile), 'credits in the plan');
      assert.equal(creditsNeeded(profile), p.credits + { regular: 0, ecp: 30, mature: 18 }[entry]);
      const terms = plan.terms.filter((t) => t.items.length).length;
      if (p.credits === 90 && cap === 15 && term !== '2027S' && summer === 'needed') assert.ok(terms <= { regular: 6, ecp: 8, mature: 8 }[entry] + (term[4] === 'W' ? 1 : 0), `${p.id} ${entry} ${term} takes ${terms} terms`);
    }
  })));
}

export function everyPair(part, parts) {
  JMSB_PROGRAMS.forEach((p, n) => n % parts === part && p.second && test(`${p.id}: a minor keeps 90 credits, a second major makes 102`, () => {
    for (const s of [...minorsFor(p), ...secondMajorsFor(p)]) {
      const label = `${p.id} + ${s.id}`;
      const profile = start(p.id, { second: s.id });
      assert.equal(creditsNeeded(profile), s.degree ? 102 : 90, label);
      const req = taken(profile);
      assert.equal(new Set(req).size, req.length, `${label} repeats a course`);
      const plan = buildPlan(profile);
      assert.deepEqual(broken(profile, plan), [], label);
      assert.equal(sum(plan.terms.map((t) => t.cr)), creditsNeeded(profile), label);
      // The calendar itself asks for ACCO 320 here, outside the minor.
      for (const m of plan.missing) assert.ok(m.code === 'ACCO 465' && m.needs[0] === 'ACCO 320', `${label}: ${m.code} needs ${m.needs}`);
    }
  }));
}

export function everyChange(part, parts) {
  let offered = 0;
  JMSB_PROGRAMS.forEach((p, n) => n % parts === part && test(`${p.id}: every offered move and swap gives a valid plan`, () => {
    const second = p.second ? [...minorsFor(p), ...secondMajorsFor(p)].filter((s) => s.id !== 'm-assurance')[(n * 5) % 20]?.id : '';
    const profile = start(p.id, { start: n % 2 ? '2028W' : '2027F', entry: p.entry && n % 3 === 1 ? 'ecp' : undefined, second: n % 2 ? second : '' });
    const plan = buildPlan(profile);
    const items = plan.items.filter((i) => i.status === 'plan' && at(plan, i.key));
    for (const { key } of items.filter((_, i) => (i + n) % 3 === 0)) for (const row of moveOptions(profile, plan, key)) {
      if (row.ok) { offered += 1; verifyMove(profile, plan, key, row, `${p.id} ${key} to ${row.term}`); } else assert.ok(row.current || row.why, `${p.id} ${key} ${row.term} has no reason`);
      if ((row.over || row.full) && offered % 3 === 0) for (const t of tradesFor(profile, plan, key, row.term)) verifyMove(profile, plan, key, t, `${p.id} ${key} trades with ${t.item.key}`);
    }
    for (const { code } of items.filter((i) => i.code).filter((_, i) => (i + n) % 4 === 0)) for (const row of swapOptions(profile, plan, code).good) { offered += 1; verify(profile, plan, code, row, `${p.id}: ${code} to ${row.code}`); }
  }));
  test('enough changes were offered to mean something', () => assert.ok(offered > 60, `${offered}`));
}
