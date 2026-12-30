import test from 'node:test';
import assert from 'node:assert/strict';
import { best, courseReader, coursesOf, sum, view } from '../../src/lib/professors.mjs';

const KNOWN = new Set(['COMP 352', 'COMP 248', 'COMP 346', 'COEN 346', 'COMP 6461']);

test('reads the class a student typed, and never guesses', () => {
    const read = courseReader(['COMP352', 'comp 346', 'COEN-346', 'COMP248Q'], KNOWN);
    assert.deepEqual(['COMP352', 'comp 346', 'COMP248Q', '352'].map(read), ['COMP 352', 'COMP 346', 'COMP 248', 'COMP 352']);
    // 346 is two courses of this professor; the others are not courses at all, or not courses they were rated in
    assert.deepEqual(['346', 'COM6461', '6461', 'COMP999', 'ALL', '', null].map(read), Array(7).fill(null));
});

const r = (quality, difficulty, again, code = null, date = '2025-01-01') => ['', date, quality, difficulty, again, code];

test('averages, with nothing made up when there are no answers', () => {
    const s = sum([r(5, 2, 1), r(4, 3, 0), r(1.5, 4, null)]);
    assert.equal(s.quality, 3.5);
    assert.equal(s.difficulty, 3);
    assert.equal(s.again, 50);
    assert.equal(s.answers, 2);
    assert.deepEqual(s.spread, [0, 1, 0, 1, 1]);
    assert.deepEqual(sum([]), { count: 0, quality: null, difficulty: null, again: null, answers: 0, spread: [0, 0, 0, 0, 0] });
});

test('a filter counts only its own ratings; without one the numbers match RateMyProfessors', () => {
    const prof = { count: 3, quality: 4.4, difficulty: 2.1, again: null, ratings: [r(5, 1, 1, 'COMP 352', '2026-01-01'), r(1, 5, 0, 'COMP 352', '2010-01-01'), r(3, 3, null, 'COMP 248')] };
    assert.deepEqual([view(prof).quality, view(prof).again, view(prof).count], [4.4, null, 3]);
    assert.deepEqual([view(prof, { course: 'COMP 352' }).quality, view(prof, { course: 'COMP 352', since: '2024-01-01' }).quality], [3, 5]);
    assert.equal(view({ ...prof, count: 0, quality: 0, difficulty: 0, ratings: [] }).quality, null);
    const other = { ratings: [r(5, 1, 1, 'COMP 248'), r(5, 1, 1, 'COMP 346'), r(5, 1, 1, 'COMP 346'), r(5, 1, 1, 'COMP 346'), r(5, 1, 1, 'COMP 346')] };
    assert.deepEqual(coursesOf([prof, other]).map((c) => [c.code, c.shared]), [['COMP 248', true], ['COMP 346', false], ['COMP 352', false]]);
});

test('marks the best only when it is clear', () => {
    assert.equal(best([4.5, 4.0], [20, 20], false, 0.3), 0);
    assert.equal(best([2.5, 2.0], [20, 20], true, 0.3), 1);
    assert.equal(best([4.5, 4.3], [20, 20], false, 0.3), -1);
    assert.equal(best([4.5, 2.0], [20, 9], false, 0.3), -1);
    assert.equal(best([4.5, null], [20, 0], false, 0.3), -1);
    assert.equal(best([4.5], [20], false, 0.3), -1);
});
