// The swap cases a student is most likely to meet.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROGRAMS } from '../../src/lib/pathfinder/programs.mjs';
import { buildPlan, termIndex } from '../../src/lib/pathfinder/planner.mjs';
import { newProfile, setEntry, setProgram } from '../../src/lib/pathfinder/profile.mjs';
import { readPrerequisites, swapOptions, trySwap } from '../../src/lib/pathfinder/swap.mjs';
import { at, verify } from './swaps.mjs';

const ecpCs = () => setEntry(setProgram(newProfile('2027F'), 'cs'), 'ecp');


test('swaps can be repeated', () => {
  for (const p of PROGRAMS.filter((x) => x.credits >= 90)) {
    let profile = setProgram(newProfile('2027F'), p.id), plan = buildPlan(profile);
    for (let n = 0; n < 5; n += 1) {
      const codes = plan.items.filter((i) => i.code && i.status === 'plan' && at(plan, i.key)).map((i) => i.code);
      const code = codes[(n * 7 + 1) % codes.length];
      const { good } = swapOptions(profile, plan, code);
      if (!good.length) continue;
      const row = good[(n * 3) % good.length];
      verify(profile, plan, code, row, `${p.id} swap ${n + 1}: ${code} to ${row.code}`);
      ({ profile, plan } = row);
    }
  }
});

test('COMP 232 can leave the first computer science term', () => {
  const profile = ecpCs(), plan = buildPlan(profile);
  const { term, good, bad } = swapOptions(profile, plan, 'COMP 232');
  const ok = good.map((r) => r.code);
  assert.ok(ok.includes('ENCS 282') && ok.includes('MATH 339'));
  assert.ok(good.every((r) => termIndex(r.movedTo) > termIndex(term)));
  assert.match(bad.find((r) => r.code === 'COMP 352').why, /COMP 249/);
  assert.equal(trySwap(profile, plan, 'COMP 232', 'COMP 335').ok, false);
  assert.equal(trySwap(profile, plan, 'COMP 232', 'COMP 445').ok, false);
});

test('the window explains why a course is tied to its term', () => {
  const profile = setProgram(newProfile('2027F'), 'mechanical');
  assert.match(swapOptions(profile, buildPlan(profile), 'ENGR 213').tied, /ENGR 242/);
});

test('courses outside our list follow the calendar sentence', () => {
  const profile = ecpCs(), plan = buildPlan(profile), facts = { t: 'Test', c: 3 };
  const go = (text, extra) => trySwap(profile, plan, 'COMP 232', 'PSYC 316', { facts: { ...facts, ...extra }, text });
  assert.equal(go('').ok, true);
  assert.equal(go('PSYC 200').ok, false);
  assert.equal(go('Permission of the Department').ok, false);
  assert.equal(go('', { o: 'W' }).ok, false);
  assert.equal(go('Students who have taken COMP 248 may not take this course for credit.').ok, false);
});

test('prerequisite sentences are read correctly', () => {
  assert.deepEqual(readPrerequisites('COMP 248, 249').codes, ['COMP 248', 'COMP 249']);
  assert.equal(readPrerequisites('COMP 248 or COEN 243').either, true);
  assert.deepEqual(readPrerequisites('Students who have received credit for COMP 218 may not take this course for credit.').codes, []);
  assert.deepEqual(readPrerequisites('Never Taken: MATH 251, 252').never, ['MATH 251', 'MATH 252']);
});
