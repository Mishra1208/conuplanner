// Checks every Gina Cody program from every starting point, with its own rule checker
// (it does not reuse the planner's logic), so a wrong plan fails the build.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PROGRAMS, ENTRY, getProgram } from '../../src/lib/pathfinder/programs.mjs';
import { buildPlan, termIndex, splitCredits, creditsNeeded } from '../../src/lib/pathfinder/planner.mjs';
import { canChoose } from '../../src/lib/pathfinder/rules.mjs';
import { COURSES, check, make, sum } from './check.mjs';

const entries = (p) => (p.entry ? ['regular', 'ecp', 'mature'] : ['regular']);

test('every program adds up to its official credits', () => {
  for (const p of PROGRAMS) {
    assert.equal(sum(p.groups.map((g) => g.cr)), p.credits, p.id);
    for (const g of p.groups) if (g.req) assert.equal(sum(g.req.map((c) => COURSES[c].c)), g.cr, `${p.id} ${g.id}`);
    for (const g of p.groups) for (const c of g.from ?? []) assert.ok(COURSES[c], `${p.id} ${c}`);
    const req = p.groups.flatMap((g) => g.req ?? []);
    assert.equal(new Set(req).size, req.length, `${p.id} lists a course twice`);
  }
  for (const [kind, groups] of Object.entries(ENTRY.ecp)) assert.equal(sum(groups.map((g) => g.cr)), 30, kind);
});

test('every prerequisite can be met inside the program', () => {
  for (const p of PROGRAMS) for (const entry of entries(p)) {
    const plan = buildPlan(make({ programId: p.id, entry, choices: p.id === 'chemical' && entry !== 'regular' ? { 'ecp-science': ['CHEM 206'] } : {} }));
    assert.deepEqual(plan.missing.map((m) => `${m.code} needs ${m.needs}`), [], `${p.id} ${entry}`);
  }
});

const summary = {};
for (const p of PROGRAMS) for (const entry of entries(p)) {
  test(`${p.id} ${entry}: valid plan from any start and pace`, () => {
    for (const start of ['2027F', '2028W', '2027S']) for (const cap of [9, 12, 16, 17.5, 18]) for (const summer of ['needed', 'light', 'full']) {
      const profile = make({ programId: p.id, entry, start, cap, summer, choices: p.id === 'chemical' && entry !== 'regular' ? { 'ecp-science': ['CHEM 206'] } : {} });
      const plan = buildPlan(profile);
      assert.deepEqual(check(profile, plan), [], `${start} ${cap} ${summer}`);
      assert.equal(sum(plan.terms.map((t) => t.cr)), creditsNeeded(profile), 'credits in the plan');
      if (cap >= 16 && summer === 'needed') (summary[`${p.id}/${entry}`] ??= []).push(`${start}@${cap}:${plan.terms.filter((t) => t.items.length).length}t`);
    }
  });
}

test('elective boxes add up exactly', () => {
  for (const g of PROGRAMS.flatMap((p) => p.groups).filter((g) => !g.req)) assert.equal(sum(splitCredits(g.cr, g.from)), g.cr, g.id);
});

test('chosen electives keep valid plans and correct totals', () => {
  for (const p of PROGRAMS) for (const g of p.groups.filter((x) => x.from)) for (const code of g.from) {
    const taken = p.groups.flatMap((x) => x.req ?? []);
    if (!canChoose(g, code, taken, []).ok) continue;
    const profile = make({ programId: p.id, choices: { [g.id]: [code] }, cap: 16.5 });
    const plan = buildPlan(profile);
    const missing = new Set(plan.missing.map((m) => m.code));
    const bad = check(profile, plan).filter((b) => ![...missing].some((c) => b.startsWith(c)));
    assert.deepEqual(bad, [], `${p.id} ${code}`);
    assert.ok(sum(plan.terms.map((t) => t.cr)) >= p.credits - 0.01, `${p.id} ${code} loses credits`);
  }
});

test('exempted courses are replaced, transferred ones are not', () => {
  const a = make({ programId: 'mechanical', entry: 'ecp', exempt: ['MATH 203', 'CHEM 205'] });
  const plan = buildPlan(a);
  assert.deepEqual(check(a, plan), []);
  assert.equal(sum(plan.terms.map((t) => t.cr)), 150);
  assert.equal(plan.groups.find((g) => g.id === 'replace').cr, 6);
  const b = make({ programId: 'mechanical', entry: 'ecp', done: ['MATH 203', 'CHEM 205'] });
  assert.equal(sum(buildPlan(b).terms.map((t) => t.cr)), 144);
});

test('skipped terms, moved courses and extra courses are respected', () => {
  const profile = make({ programId: 'software', entry: 'ecp', skip: ['2028W'], notBefore: { 'SOEN 287': '2030F' }, added: { '2028F': ['HIST 202'] } });
  const plan = buildPlan(profile, { 'HIST 202': { t: 'Modern Europe', c: 3 } });
  assert.deepEqual(check(profile, plan), []);
  const at = (c) => plan.terms.find((t) => t.items.some((x) => x.item.key === c)).key;
  assert.ok(termIndex(at('SOEN 287')) >= termIndex('2030F'));
  assert.equal(at('HIST 202'), '2028F');
  assert.equal(sum(plan.terms.map((t) => t.cr)), 153);
});

test('elective limits from the calendar are enforced', () => {
  const g = (id, x) => getProgram(id).groups.find((y) => y.id === x);
  assert.equal(canChoose(g('aero-a', 'tech'), 'MECH 375', [], ['AERO 486']).ok, false);
  assert.equal(canChoose(g('aero-a', 'tech'), 'MECH 368', [], ['AERO 486']).ok, true);
  assert.equal(canChoose(g('industrial', 'tech'), 'BTM 480', [], ['MANA 300']).ok, false);
  assert.equal(canChoose(g('cs', 'cselec'), 'COMP 339', ['MATH 339']).ok, false);
  assert.equal(canChoose(g('cs', 'general'), 'PHIL 201').ok, true);
  assert.equal(canChoose(g('cs', 'general'), 'BTM 380').ok, false);
  const [, gened, out] = ENTRY.ecp.cs;
  assert.equal(canChoose(gened, 'SOCI 212').ok, false);
  assert.equal(canChoose(gened, 'HIST 202').ok, true);
  assert.equal(canChoose(out, 'BIOL 200').ok, false);
  assert.equal(canChoose(out, 'COMP 353').ok, false);
  assert.equal(canChoose(ENTRY.ecp.data[2], 'MATH 251').ok, false);
  assert.equal(canChoose(out, 'ECON 201').ok, true);
});

test.after(() => { if (process.env.SHOW) for (const [k, v] of Object.entries(summary)) console.log(k, v.join(' ')); });
