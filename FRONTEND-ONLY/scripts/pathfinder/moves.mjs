// Moves courses and electives in every program and checks each new plan with the independent checker.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROGRAMS } from '../../src/lib/pathfinder/programs.mjs';
import { buildPlan, termIndex } from '../../src/lib/pathfinder/planner.mjs';
import { newProfile, setEntry, setProgram } from '../../src/lib/pathfinder/profile.mjs';
import { moveOptions, tradesFor } from '../../src/lib/pathfinder/move.mjs';
import { check, sum } from './check.mjs';
import { at } from './swaps.mjs';

export function verifyMove(profile, plan, key, row, label) {
  assert.deepEqual(check(row.profile, row.plan), [], label);
  assert.deepEqual(buildPlan(row.profile, row.profile.info).terms, row.plan.terms, `${label} is stable`);
  assert.equal(at(row.plan, key), row.term, label);
  assert.equal(sum(row.plan.terms.map((t) => t.cr)), sum(plan.terms.map((t) => t.cr)), `${label} keeps every credit`);
  const shifted = new Set([key, ...row.also.map((x) => x.key)]);
  for (const i of plan.items) if (!shifted.has(i.key) && i.key !== row.item?.key) assert.equal(at(row.plan, i.key), at(plan, i.key), `${label} moves ${i.key} without saying so`);
  if (termIndex(row.term) < termIndex(row.from)) assert.ok(row.also.every((x) => termIndex(x.from) >= termIndex(row.term)), label);
}

// One third of the programs per test file, so the files run side by side.
export function everyMove(part) {
  let offered = 0;
  PROGRAMS.forEach((p, n) => n % 3 === part && test(`${p.id}: every offered move gives a valid plan`, () => {
    let profile = setProgram(newProfile(n % 2 ? '2028W' : '2027F'), p.id);
    if (p.entry && n % 4 < 2) profile = setEntry(profile, 'ecp');
    const plan = buildPlan(profile);
    const keys = plan.items.filter((i) => i.status === 'plan' && at(plan, i.key)).map((i) => i.key);
    for (const key of keys.filter((_, i) => (i + n) % 4 === 0)) for (const row of moveOptions(profile, plan, key)) {
      if (row.ok) { offered += 1; verifyMove(profile, plan, key, row, `${p.id} ${key} to ${row.term}`); } else assert.ok(row.current || row.why, `${p.id} ${key} ${row.term} has no reason`);
      if ((row.over || row.full) && offered % 3 === 0) for (const t of tradesFor(profile, plan, key, row.term)) verifyMove(profile, plan, key, t, `${p.id} ${key} trades with ${t.item.key}`);
    }
  }));
  test('enough moves were offered to mean something', () => assert.ok(offered > 100, `${offered}`));
}
