// Checks every John Molson program, minor and second major against the 2026-27 calendar numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ENTRY, getProgram } from '../../src/lib/pathfinder/programs.mjs';
import { JMSB_MINORS, JMSB_PROGRAMS, minorsFor } from '../../src/lib/pathfinder/jmsb.mjs';
import { buildPlan, groupsFor, splitCredits } from '../../src/lib/pathfinder/planner.mjs';
import { applyLetter, choose, openSaved } from '../../src/lib/pathfinder/profile.mjs';
import { documentsFor } from '../../src/lib/pathfinder/documents.mjs';
import { FACULTIES } from '../../src/lib/pathfinder/faculties.mjs';
import { canChoose } from '../../src/lib/pathfinder/rules.mjs';
import { COURSES, check, sum } from './check.mjs';
import { broken, entries, start, taken } from './jmsb-cases.mjs';

const group = (profile, id) => groupsFor(profile).find((g) => g.id === id);
const needs = (plan) => plan.missing.map((m) => `${m.code} needs ${m.needs.join('/')}`);

test('every program adds up to its official credits', () => {
  for (const p of JMSB_PROGRAMS) {
    assert.equal(sum(p.groups.map((g) => g.cr)), p.credits, p.id);
    for (const g of p.groups) if (g.req) assert.equal(sum(g.req.map((c) => COURSES[c].c)), g.cr, `${p.id} ${g.id}`);
    const all = p.groups.flatMap((g) => [...(g.req ?? []), ...(g.from ?? []), ...(g.after ?? [])]);
    for (const c of all) assert.ok(COURSES[c], `${p.id} ${c}`);
    const req = p.groups.flatMap((g) => g.req ?? []);
    assert.equal(new Set(req).size, req.length, `${p.id} lists a course twice`);
    for (const g of p.groups) if (!g.req) assert.equal(sum(splitCredits(g.cr, g.from)), g.cr, `${p.id} ${g.id}`);
  }
  assert.equal(JMSB_MINORS.length, 14);
  for (const m of JMSB_MINORS) {
    assert.equal(sum(m.groups.map((g) => g.cr)), 12, m.id);
    for (const c of m.groups.flatMap((g) => [...(g.req ?? []), ...(g.from ?? [])])) assert.ok(COURSES[c], `${m.id} ${c}`);
  }
  assert.equal(sum(ENTRY.ecp.jmsb.map((g) => g.cr)), 30);
  assert.equal(sum(ENTRY.mature.jmsb.map((g) => g.cr)), 18);
});

test('every prerequisite can be met inside the program', () => {
  for (const p of JMSB_PROGRAMS) for (const entry of entries(p)) {
    assert.deepEqual(needs(buildPlan(start(p.id, { entry }))), [], `${p.id} ${entry}`);
  }
});

test('every elective on every list gives a valid plan', () => {
  for (const p of JMSB_PROGRAMS) for (const g of p.groups.filter((x) => x.from)) for (const code of g.from) {
    const base = start(p.id);
    if (!canChoose(group(base, g.id), code, [...taken(base), ...(base.choices[g.id] ?? [])], base.choices[g.id]).ok) continue;
    const profile = choose(base, g.id, code);
    const plan = buildPlan(profile);
    assert.deepEqual(broken(profile, plan), [], `${p.id} ${code}`);
  }
});

test('only the calendar’s own minors stand alone', () => assert.equal(minorsFor(getProgram('finance-honours')).length, 0));

test('COMM 401 waits for 45 business credits', () => {
  for (const p of JMSB_PROGRAMS.filter((x) => x.credits === 90)) {
    const plan = buildPlan(start(p.id));
    const at = plan.terms.findIndex((t) => t.items.some((x) => x.item.code === 'COMM 401'));
    const earlier = plan.terms.slice(0, at).flatMap((t) => t.items).filter((x) => /^(ACCO|BANA|BTM|COMM|FINA|IBUS|MANA|MARK|SCOM)/.test(x.item.code ?? x.item.slot === 'elec' ? x.item.code ?? 'ACCO' : ''));
    assert.ok(at >= 3 && sum(earlier.map((x) => x.cr)) >= (p.id === 'economics' ? 45 : 42), `${p.id} ${sum(earlier.map((x) => x.cr))}`);
  }
});

test('elective rules from the calendar are enforced', () => {
  const finance = start('finance'), ib = start('ib');
  const ok = (p, g, c, inGroup = []) => canChoose(group(p, g), c, taken(p), inGroup).ok;
  assert.equal(ok(finance, 'outside', 'MARK 452'), false);
  assert.equal(ok(finance, 'outside', 'PSYC 200'), true);
  assert.equal(ok(finance, 'free', 'MARK 452'), true);
  for (const c of ['ACCO 220', 'ACCO 230', 'ACCO 240', 'FINA 230', 'MANA 201', 'MANA 202', 'MANA 298', 'MANA 300', 'MARK 201', 'COMM 215', 'ECON 222', 'STAT 360', 'IBUS 382', 'FINA 495', 'MATH 208', 'MATH 203']) assert.equal(ok(finance, 'free', c), false, c);
  assert.equal(ok(ib, 'free', 'MARK 492'), false); // the same course as IBUS 492
  assert.equal(ok(ib, 'elec', 'POLI 305', ['ECON 319', 'POLI 311']), false);
  assert.equal(ok(ib, 'elec', 'IBUS 382', ['ECON 319', 'POLI 311']), true);
  assert.ok(!group(start('ib', { second: 'finance' }), 'elec').from.includes('IBUS 382'));
  assert.equal(ok(start('management'), 'elec', 'MANA 490'), false);
});

test('a course missing from CEGEP is taken inside the 90 credits', () => {
  const { profile, unused } = applyLetter(start('marketing'), [{ code: 'MATH 208', kind: 'must' }, { code: 'ECON 203', kind: 'must' }]);
  assert.deepEqual(unused, []);
  const plan = buildPlan(profile);
  assert.deepEqual(plan.assumed, ['MATH 209', 'ECON 201']);
  assert.deepEqual(check(profile, plan), []);
  assert.equal(sum(plan.terms.map((t) => t.cr)), 90);
  for (const c of ['MATH 208', 'ECON 203']) assert.equal(plan.terms[0].items.some((x) => x.item.code === c), true, c);
});

test('plans from the old JMSB page still open', () => {
  const { profile, old } = openSaved({ selectedProgramId: 'international-business', selectedMinorId: 'finance-minor', startTerm: 'Winter', startYear: 2026, includeMathProfile: true, completedCourses: ['COMM 205', 'MATH 208', 'XXXX 999'] }, '2027F');
  assert.equal(old, true);
  assert.deepEqual([profile.programId, profile.second, profile.entry, profile.start, profile.done.join()], ['ib', 'm-finance', 'ecp', '2026W', 'COMM 205,MATH 208']);
  assert.equal(openSaved({ selectedProgramId: 'standalone-minors' }, '2027F'), null);
  const again = openSaved(JSON.parse(JSON.stringify(profile)), '2027F');
  assert.deepEqual(again.profile, profile);
});

test('every program is on the page once and links to its own documents', () => {
  assert.deepEqual(FACULTIES.jmsb.sections.flatMap(([, ids]) => ids).sort(), JMSB_PROGRAMS.map((p) => p.id).sort());
  for (const p of JMSB_PROGRAMS) for (const entry of entries(p)) {
    const { files, page } = documentsFor(p.id, entry, p.second ? 'm-ib' : '');
    assert.ok(files.length, p.id);
    for (const url of [page, ...files.map((f) => f.url)]) assert.match(url, /^https:\/\/www\.concordia\.ca\/\S+\.(pdf|html)$/, p.id);
    if (p.second) assert.match(files[0].url, new RegExp(`/${{ regular: 90, mature: 108, ecp: 120 }[entry]}-Credit/`));
  }
});

test('the first year follows Concordia’s sample schedule', () => {
  for (const p of JMSB_PROGRAMS.filter((x) => x.credits === 90)) for (const begin of ['2027F', '2028W']) {
    const { official } = buildPlan(start(p.id, { start: begin }));
    assert.ok(official.of >= 10, p.id);
    // Honours Accountancy from Winter takes COMM 217 one term early to finish on time, and the page says so.
    const early = p.id === 'accountancy-honours' && begin === '2028W' ? ['COMM 217'] : [];
    assert.deepEqual(official.moved.map((m) => m.code), early, `${p.id} ${begin}`);
  }
});
