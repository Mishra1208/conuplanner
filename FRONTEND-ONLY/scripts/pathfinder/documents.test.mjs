import test from 'node:test';
import assert from 'node:assert/strict';
import { PROGRAMS, getProgram } from '../../src/lib/pathfinder/programs.mjs';
import { documentsFor } from '../../src/lib/pathfinder/documents.mjs';
import { canChoose, course } from '../../src/lib/pathfinder/rules.mjs';
import { SEQUENCES } from '../../src/lib/pathfinder/sequences.mjs';

test('every program links to its own official documents', () => {
  for (const p of PROGRAMS) for (const entry of ['regular', 'ecp', 'mature']) {
    const d = documentsFor(p.id, entry);
    for (const url of [d.page, d.rules, ...d.files.map((f) => f.url)].filter(Boolean)) assert.match(url, /^https:\/\/www\.concordia\.ca\/\S+\.(pdf|html)$/, p.id);
    assert.equal(new Set(d.files.map((f) => f.url)).size, d.files.length, p.id);
    if (!['cs-minor', 'cert'].includes(p.id)) assert.ok(d.files.length, `${p.id} has a PDF`);
  }
});

test('course rules match the calendar corrections of December 2026', () => {
  assert.deepEqual(course('COEN 330').p, [['COEN 244'], ['ENGR 371']]);
  assert.deepEqual(course('CART 212').p, [['CART 211']]);
  assert.equal(course('CHME 200').p, undefined);
  assert.deepEqual(course('CHME 460').p, [['CHME 301']]);
});

// Credits in each term of the Chemical PDFs of November 2026.
test('the Chemical sequences add up to the credits Concordia prints', () => {
  const sum = (list) => list.reduce((a, c) => a + (course(c)?.c ?? 3), 0);
  const { F, W } = SEQUENCES.chemical;
  assert.deepEqual(Object.values(F).slice(0, 6).map(sum), [15.5, 15.5, 15, 16.5, 15, 16.5]);
  assert.deepEqual(Object.values(W).slice(0, 6).map(sum), [16.5, 13.5, 15.5, 17, 15, 16.5]);
});

test('the remaining courses follow the calendar', () => {
  assert.deepEqual(course('INSE 321').p, [['INSE 221']]);
  assert.deepEqual(course('COEN 449').p, [['COEN 390', 'ELEC 390'], ['ENGR 371']]);
  assert.deepEqual(course('MATH 392').p, [['MAST 219'], ['MATH 252']]);
  assert.equal(course('INSE 490').m, 75);
});

test('CART courses that left the calendar count but are not offered', () => {
  const cart4 = getProgram('cs-arts').groups.find((g) => g.id === 'cart4');
  assert.ok(!cart4.from.includes('CART 433') && cart4.from.includes('CART 434'));
  assert.ok(canChoose(cart4, 'CART 433').ok);
  for (const c of cart4.from) assert.ok(course(c), c);
});
