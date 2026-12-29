// Checks our copy of Concordia's official term-by-term sequences, and that new plans follow them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROGRAMS } from '../../src/lib/pathfinder/programs.mjs';
import { SEQUENCES } from '../../src/lib/pathfinder/sequences.mjs';
import { buildPlan } from '../../src/lib/pathfinder/planner.mjs';
import { newProfile, setEntry, setProgram } from '../../src/lib/pathfinder/profile.mjs';
import { COURSES, check } from './check.mjs';

const start = (id, term, entry) => { const p = setProgram(newProfile(term), id); return entry ? setEntry(p, entry) : p; };

test('every required course has its official term', () => {
  for (const p of PROGRAMS) for (const [season, terms] of Object.entries(SEQUENCES[p.id] ?? {})) {
    const all = Object.values(terms).flat();
    const codes = all.filter((c) => c.includes(' '));
    assert.equal(new Set(codes).size, codes.length, `${p.id} ${season} repeats a course`);
    for (const c of p.groups.flatMap((g) => g.req ?? [])) assert.ok(codes.includes(c), `${p.id} ${season} is missing ${c}`);
    for (const c of all) assert.ok(c.includes(' ') ? COURSES[c] : p.groups.some((g) => g.id === c), `${p.id} ${season}: ${c}`);
    for (const [key, list] of Object.entries(terms)) for (const c of list) if (COURSES[c]?.o) assert.ok(COURSES[c].o.includes(key[1]), `${p.id} ${season}: ${c} in ${key}`);
  }
});

test('a September start follows the official sequence', () => {
  // Concordia's grid puts AERO 455 beside ENGR 391, which the calendar lists as a prerequisite.
  const allowed = { 'aero-a': ['AERO 455'] };
  for (const p of PROGRAMS.filter((x) => SEQUENCES[x.id])) for (const entry of [null, ...(p.entry ? ['ecp'] : [])]) {
    const profile = start(p.id, '2027F', entry);
    const plan = buildPlan(profile);
    assert.deepEqual(plan.official.moved.map((m) => m.code), allowed[p.id] ?? [], `${p.id} ${entry ?? 'regular'}`);
    assert.ok(plan.official.of >= 12, p.id);
    assert.deepEqual(check(profile, plan), [], p.id);
  }
});

test('Data Science accepts MAST 334 in place of COMP 361', () => {
  const profile = { ...start('cs-data', '2027F'), done: ['MAST 334'] };
  const plan = buildPlan(profile);
  assert.ok(!plan.items.some((i) => i.code === 'COMP 361'));
  assert.deepEqual(check(profile, plan), []);
});
