import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLetter } from '../../src/lib/pathfinder/letter.mjs';
import { addCourse, applyLetter, newProfile, openSaved, removeCourse, setEntry, setProgram } from '../../src/lib/pathfinder/profile.mjs';
import { assumedCourses, buildPlan } from '../../src/lib/pathfinder/planner.mjs';

const start = (id, entry = 'regular') => setEntry(setProgram(newProfile('2027F'), id), entry);
const total = (p) => Math.round(buildPlan(p, p.info).terms.reduce((a, t) => a + t.cr, 0) * 100) / 100;

test('reads the sections of a letter', () => {
  const r = parseLetter('You are admitted to the Extended Credit Program.\nExemptions:\nMATH\n203\nCHEM 205\nTransfer Credits:\nHIST 202 (3 credits)\nDeficiencies:\nPHYS-204, PHYS 205\nCall 514 848 2424 or room GM 910');
  assert.equal(r.entry, 'ecp');
  const kinds = Object.fromEntries(r.courses.map((c) => [c.code, c.kind]));
  assert.equal(kinds['MATH 203'], 'exempt');
  assert.equal(kinds['CHEM 205'], 'exempt');
  assert.equal(kinds['HIST 202'], 'credit');
  assert.equal(kinds['PHYS 204'], 'must');
  assert.equal(kinds['PHYS 205'], 'must');
});

test('leaves unclear courses for the student to decide', () => {
  assert.equal(parseLetter('Welcome. COMP 248 is popular.').courses[0].kind, null);
  assert.equal(parseLetter('Exemptions: MATH 203\nDeficiencies: MATH 203').courses[0].kind, null);
});

test('letter choices change the plan correctly', () => {
  const p = start('software');
  assert.ok(assumedCourses(p).includes('MATH 204'));
  const must = applyLetter(p, [{ code: 'MATH 204', kind: 'must' }]).profile;
  assert.equal(total(must), 123, 'an extra course is added on top of the degree');
  const plan = buildPlan(must);
  const at = (c) => plan.terms.findIndex((t) => t.items.some((x) => x.item.key === c));
  assert.ok(at('MATH 204') < at('COMP 232'));
  assert.equal(total(applyLetter(p, [{ code: 'COMP 248', kind: 'credit' }]).profile), 116.5);
  assert.equal(total(applyLetter(p, [{ code: 'COMP 248', kind: 'exempt' }]).profile), 120);
  const gened = applyLetter(p, [{ code: 'HIST 202', kind: 'credit', facts: { t: 'History', c: 3, o: '' } }]);
  assert.deepEqual(gened.profile.choices.gened, ['HIST 202']);
  assert.equal(total(gened.profile), 117);
  const early = applyLetter(p, [{ code: 'MATH 203', kind: 'exempt' }]);
  assert.deepEqual(early.unused, []);
  assert.equal(total(early.profile), 120);
  assert.ok(!buildPlan(setEntry(early.profile, 'ecp')).terms.some((t) => t.items.some((x) => x.item.code === 'MATH 203')), 'still exempt after switching to ECP');
});

test('chemical engineering ECP includes CHEM 206', () => {
  const p = start('chemical', 'ecp');
  assert.deepEqual(p.choices['ecp-science'], ['CHEM 206']);
  assert.equal(total(p), 150);
});

test('adding and removing courses', () => {
  const p = start('cs');
  const a = addCourse(p, 'COMP 442', undefined, '2029W');
  assert.equal(a.where, 'cselec');
  assert.equal(total(a.profile), 90);
  assert.deepEqual(removeCourse(a.profile, 'COMP 442'), p);
  assert.equal(addCourse(p, 'COMP 248').where, 'already');
  assert.equal(addCourse(p, 'BIOL 322', undefined, '2028W').where, 'extra');
});

test('extra computer science credits count as general electives', () => {
  let p = start('cs');
  for (const c of ['COMP 353', 'COMP 371', 'COMP 333', 'COMP 345']) p = { ...p, choices: { ...p.choices, cselec: [...(p.choices.cselec ?? []), c] } };
  assert.equal(total(p), 90);
});

test('old saved plans still open', () => {
  const r = openSaved({ selectedProgramId: 'soen', completedCourses: ['COMP 248', 'MATH 203'], electiveChoices: { 'General Education Elective 1': 'HIST 202', x: 'COMP 333' }, includeMathProfile: true, startTerm: 'Winter', startYear: 2027 }, '2027F');
  assert.equal(r.old, true);
  assert.equal(r.profile.start, '2027W');
  assert.equal(r.profile.entry, 'ecp');
  assert.deepEqual(r.profile.done.sort(), ['COMP 248', 'MATH 203']);
  assert.deepEqual(r.profile.choices.tech, ['COMP 333']);
  assert.equal(openSaved({ selectedProgramId: 'aerospace' }, '2027F'), null);
  assert.deepEqual(openSaved(JSON.parse(JSON.stringify(r.profile)), '2027F').profile, r.profile);
});
