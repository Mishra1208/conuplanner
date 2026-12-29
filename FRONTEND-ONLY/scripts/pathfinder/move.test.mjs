// The moves a student is most likely to make.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROGRAMS } from '../../src/lib/pathfinder/programs.mjs';
import { buildPlan } from '../../src/lib/pathfinder/planner.mjs';
import { newProfile, setEntry, setProgram } from '../../src/lib/pathfinder/profile.mjs';
import { addAt, chooseAt, isMoved, moveOptions, resetMoves, tradesFor, tryMove } from '../../src/lib/pathfinder/move.mjs';
import { swapOptions } from '../../src/lib/pathfinder/swap.mjs';
import { check } from './check.mjs';
import { verifyMove } from './moves.mjs';
import { at } from './swaps.mjs';

const cs = (more) => ({ ...setEntry(setProgram(newProfile('2027F'), 'cs'), 'ecp'), cap: 12, ...more });
const exempt = { exempt: ['MATH 203', 'MATH 204'] };

test('COMP 232 can come forward once its maths is covered', () => {
  const profile = cs(exempt), plan = buildPlan(profile);
  const row = tryMove(profile, plan, 'COMP 232', '2027F');
  assert.ok(row.ok && row.over);
  verifyMove(profile, plan, 'COMP 232', row, 'COMP 232 to the first term');
  assert.ok(tradesFor(profile, plan, 'COMP 232', '2027F').some((t) => t.credits <= 12));
});

test('a course never moves ahead of its prerequisite', () => {
  const profile = cs(), plan = buildPlan(profile);
  assert.match(tryMove(profile, plan, 'MATH 205', '2027F').why, /MATH 203/);
});

test('a course only moves to a term it is offered in', () => {
  for (const p of PROGRAMS) {
    const profile = setProgram(newProfile('2027F'), p.id), plan = buildPlan(profile);
    for (const i of plan.items.filter((x) => x.code && x.terms && x.terms.length === 1).slice(0, 4))
      for (const row of moveOptions(profile, plan, i.key)) if (row.term[4] !== i.terms) assert.equal(row.ok, false, `${p.id} ${i.code} ${row.term}`);
  }
});

test('later courses follow when their prerequisite moves back', () => {
  const profile = setProgram(newProfile('2027F'), 'cs'), plan = buildPlan(profile);
  const row = tryMove(profile, plan, 'COMP 248', '2028W');
  assert.ok(row.ok && row.also.some((x) => x.code === 'COMP 249'));
  verifyMove(profile, plan, 'COMP 248', row, 'COMP 248 to Winter');
});

test('adding a course that is already planned moves it', () => {
  const profile = cs(exempt), plan = buildPlan(profile);
  const good = addAt(profile, plan, 'COMP 232', undefined, '', '2027F');
  assert.ok(good.ok && good.moved && at(good.plan, 'COMP 232') === '2027F');
  assert.equal(addAt(cs(), buildPlan(cs()), 'MATH 205', undefined, '', '2027F').ok, false);
});

test('adding a new course respects prerequisites and terms', () => {
  const profile = cs(), plan = buildPlan(profile), facts = { t: 'Test', c: 3 };
  assert.equal(addAt(profile, plan, 'COMP 352', undefined, '', '2027F').ok, false);
  assert.equal(addAt(profile, plan, 'HIST 299', { ...facts, o: 'W' }, '', '2027F').ok, false);
  assert.equal(addAt(profile, plan, 'HIST 299', facts, 'HIST 201', '2027F').ok, false);
  const ok = addAt(profile, plan, 'HIST 299', { ...facts, o: 'FW' }, '', '2028W');
  assert.ok(ok.ok);
  assert.equal(at(buildPlan(ok.profile, ok.profile.info), 'HIST 299'), '2028W');
});

test('a chosen elective lands in the box that was opened', () => {
  const profile = setProgram(newProfile('2027F'), 'cs'), plan = buildPlan(profile);
  const term = at(plan, 'general#5');
  const r = chooseAt(profile, plan, 'general', 'HIST 299', { t: 'Test', c: 3, o: 'FW' }, { key: 'general#5', term });
  assert.equal(r.term, term);
  const after = buildPlan(r.profile, r.profile.info);
  assert.deepEqual(check(r.profile, after), []);
  assert.deepEqual(after.terms.map((t) => t.cr), plan.terms.map((t) => t.cr));
});

test('moves and swaps can be mixed, and reset', () => {
  for (const p of PROGRAMS.filter((x) => x.credits >= 90)) {
    let profile = setProgram(newProfile('2027F'), p.id), plan = buildPlan(profile);
    const start = JSON.stringify(plan.terms);
    for (let n = 0; n < 4; n += 1) {
      const keys = plan.items.filter((i) => i.status === 'plan' && at(plan, i.key)).map((i) => i.key);
      const key = keys[(n * 11 + 3) % keys.length];
      const code = plan.items.find((i) => i.key === key).code;
      const rows = (n % 2 && code ? swapOptions(profile, plan, code).good : moveOptions(profile, plan, key).filter((r) => r.ok));
      if (!rows.length) continue;
      const row = rows[(n * 3 + 1) % rows.length];
      assert.deepEqual(check(row.profile, row.plan), [], `${p.id} step ${n} ${key}`);
      ({ profile, plan } = row);
      profile = JSON.parse(JSON.stringify(profile));
    }
    if (isMoved(profile) && !Object.values(profile.choices).flat().length && !profile.alt?.length) assert.equal(JSON.stringify(buildPlan(resetMoves(profile)).terms), start, p.id);
  }
});
