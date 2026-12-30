// Marking courses as finished: the term keeps them, and nothing else moves.
import test from 'node:test';
import assert from 'node:assert/strict';
import { FACULTIES } from '../../src/lib/pathfinder/faculties.mjs';
import { PROGRAMS, getProgram } from '../../src/lib/pathfinder/programs.mjs';
import { buildPlan } from '../../src/lib/pathfinder/planner.mjs';
import { newProfile, setProgram, setStatus } from '../../src/lib/pathfinder/profile.mjs';
import { finish } from '../../src/lib/pathfinder/move.mjs';
import { check } from './check.mjs';

const where = (plan) => Object.fromEntries(plan.terms.flatMap((t) => t.items.filter((x) => x.part !== 2).map((x) => [x.item.key, t.key])));
const total = (plan) => Math.round(plan.terms.reduce((a, t) => a + t.cr, 0) * 100) / 100;

const ids = [...new Set([...PROGRAMS.map((p) => p.id), ...FACULTIES.jmsb.sections.flatMap(([, list]) => list)])];
for (const p of ids.map(getProgram)) test(`${p.id}: finishing the plan course by course never moves anything`, () => {
  let profile = setProgram(newProfile('2027F'), p.id), plan = buildPlan(profile);
  const before = where(plan), credits = total(plan), all = plan.terms.filter((t) => t.items.length).length;
  // Boxes without a course cannot be finished, so only named courses are, in the first four terms and then all at once.
  const terms = plan.terms.filter((t) => t.items.length).map((t) => t.items.filter((x) => x.item.code && x.part !== 2).map((x) => x.item.code));
  for (const codes of [...terms.slice(0, 4).flatMap((t) => t.map((c) => [c])), ...terms.slice(4)]) {
    if (!codes.length) continue;
    const had = plan.done;
    profile = finish(profile, plan, codes); plan = buildPlan(profile);
    assert.deepEqual(where(plan), before, codes.join());
    assert.equal(total(plan), credits);
    assert.ok(plan.done >= had);
    assert.equal(plan.terms.filter((t) => t.items.length).length, all);
    assert.deepEqual(check(profile, plan).filter((b) => !/before|without|needs/.test(b)), []);
  }
  // Taking one back returns it to its own term.
  const code = terms.flat()[0];
  profile = setStatus(profile, code, 'plan'); plan = buildPlan(profile);
  assert.equal(where(plan)[code], before[code]);
});

test('a finished term stays closed when the plan changes later', () => {
  let profile = { ...setProgram(newProfile('2027F'), 'software'), cap: 12 }, plan = buildPlan(profile);
  const first = plan.terms[0];
  profile = finish(profile, plan, first.items.map((x) => x.item.code));
  assert.ok(profile.past.includes('2027F'));
  for (const change of [{ cap: 18 }, { at: {}, notBefore: {} }, { cap: 18, at: {} }]) {
    const now = buildPlan({ ...profile, ...change });
    assert.deepEqual(now.terms[0].items.map((x) => (x.done ? x.item.code : 'new')).sort(), first.items.map((x) => x.item.code).sort());
    assert.equal(now.stuck.length, 0);
  }
});

test('an older plan without terms for its finished courses still opens', () => {
  const { when, past, ...old } = { ...setProgram(newProfile('2027F'), 'software'), done: ['COMP 248'] };
  const plan = buildPlan(old);
  assert.ok(!plan.terms.some((t) => t.items.some((x) => x.item.code === 'COMP 248')));
  assert.ok(finish(old, plan, ['COMP 232']).when['COMP 232']);
});
