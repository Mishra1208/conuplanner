// Swaps courses in every program and checks each new plan with the independent checker.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROGRAMS } from '../../src/lib/pathfinder/programs.mjs';
import { buildPlan, termIndex } from '../../src/lib/pathfinder/planner.mjs';
import { newProfile, setEntry, setProgram } from '../../src/lib/pathfinder/profile.mjs';
import { swapOptions } from '../../src/lib/pathfinder/swap.mjs';
import { check, sum } from './check.mjs';

export const at = (plan, key) => plan.terms.find((t) => t.items.some((x) => x.item.key === key && x.part !== 2))?.key;

export function verify(profile, plan, code, row, label) {
  assert.deepEqual(check(row.profile, row.plan), [], label);
  assert.deepEqual(buildPlan(row.profile, row.profile.info).terms, row.plan.terms, `${label} is stable`);
  assert.ok(sum(row.plan.terms.map((t) => t.cr)) >= sum(plan.terms.map((t) => t.cr)) - 0.01 || row.replace, `${label} loses credits`);
  if (!row.code.startsWith('box:')) assert.equal(at(row.plan, row.code), row.term, label);
  if (!row.replace) assert.ok(termIndex(at(row.plan, code)) > termIndex(row.term), `${label} moves later`);
  for (const t of plan.terms) if (termIndex(t.key) < termIndex(row.term)) assert.deepEqual(
    row.plan.terms.find((x) => x.key === t.key).items.map((x) => x.item.slot ?? x.item.key).sort(), t.items.map((x) => x.item.slot ?? x.item.key).sort(), `${label} changes an earlier term`);
}

// One third of the programs per test file, so the files run side by side.
export function everySwap(part) {
  let offered = 0;
  PROGRAMS.forEach((p, n) => n % 3 === part && test(`${p.id}: every offered swap gives a valid plan`, () => {
  for (const [start, entry] of [['2027F', 'regular'], [n % 2 ? '2028W' : '2027F', p.entry ? 'ecp' : 'regular']]) {
    let profile = setProgram(newProfile(start), p.id);
    if (entry !== 'regular') profile = setEntry(profile, entry);
    const plan = buildPlan(profile);
    const codes = plan.items.filter((i) => i.code && i.status === 'plan' && at(plan, i.key)).map((i) => i.code);
    for (const code of codes.filter((_, i) => (i + n) % 3 === 0)) for (const row of swapOptions(profile, plan, code).good) { offered += 1; verify(profile, plan, code, row, `${p.id} ${entry} ${start}: ${code} to ${row.code}`); }
  }
}));
  test('enough swaps were offered to mean something', () => assert.ok(offered > 300, `${offered}`));
}
