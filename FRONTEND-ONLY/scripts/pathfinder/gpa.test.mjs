import test from 'node:test';
import assert from 'node:assert/strict';
import { letterFor, nearest, termGpa, together, toReach } from '../../src/lib/gpa.mjs';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test('a term: credits times points, over credits', () => {
    near(termGpa([{ credits: '3', grade: 'A' }, { credits: '6', grade: 'B' }]).gpa, (12 + 18) / 9);
    near(termGpa([{ credits: '3', grade: 'A+' }, { credits: '3', grade: 'FNS' }]).gpa, 2.15);
    near(termGpa([{ credits: '3', grade: 'A+' }], 4).gpa, 4);
    // no grade yet, no credits or nonsense: the course does not count
    assert.deepEqual(termGpa([{ credits: '3', grade: '' }, { credits: '', grade: 'A' }, { credits: 'x', grade: 'A' }]), { credits: 0, points: 0, gpa: null });
});

test('the total and the way to a goal agree', () => {
    const before = { gpa: 2.8, credits: 60 };
    near(together(before, termGpa([{ credits: '15', grade: 'A' }])), (2.8 * 60 + 60) / 75);
    assert.equal(together(null, termGpa([{ credits: '3', grade: 'A' }])), null);
    for (const goal of [2.5, 2.9, 3, 3.05]) {
        const { need } = toReach(goal, before, 15);
        assert.ok(together(before, { credits: 15, points: need * 15 }) >= goal - 1e-9);
        assert.ok(need < 0.011 || together(before, { credits: 15, points: (need - 0.011) * 15 }) < goal);
    }
    const far = toReach(3.7, before, 15);
    assert.equal(far.need, null);
    near(far.best, (168 + 64.5) / 75);
    assert.equal(toReach(3, before, 0), null);
    assert.equal(toReach(2, { gpa: 4, credits: 90 }, 3).need, 0);
});

test('letters', () => {
    assert.deepEqual([4.3, 4.01, 4, 3.71, 3, 0].map(letterFor), ['A+', 'A+', 'A', 'A', 'B', 'F']);
    assert.deepEqual([4.3, 3.9, 2.81, 0.1].map(nearest), ['A+', 'A', 'B-', 'F']);
});
