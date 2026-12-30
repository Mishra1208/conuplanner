import test from 'node:test';
import assert from 'node:assert/strict';
import { byCourse, crowd, describe, GRADES } from '../../src/lib/grades.mjs';

const row = (Course, Term, counts) => ({ Course, Term, ...Object.fromEntries(GRADES.map((g, i) => [g, String(counts[i])])), FNS: '0', R: '0', NR: '0' });
const big = [248, 167, 131, 43, 52, 28, 24, 20, 9, 11, 9, 6, 0];

test('a class uploaded twice counts once, and two sections both count', () => {
    const late = [...big.slice(0, 12), 1];
    const one = [10, 12, 20, 27, 31, 25, 12, 5, 2, 0, 2, 0, 7];
    const two = [13, 15, 21, 27, 25, 31, 27, 14, 13, 0, 3, 0, 4];
    const data = byCourse([row('ENGR 201', 'Fall 2025', big), row('ENGR 201', 'Fall 2025', big), row('ENGR 201', 'Fall 2025', late), row('COMP 348', 'Fall 2024', one), row('COMP 348', 'Fall 2024', two), row('COMP 348', 'Winter 2025', one), row('COMP 348', 'Fall 2026', GRADES.map(() => 0)), row('x', 'Fall 2024', one), {}]);
    assert.deepEqual(data.map((c) => c[0]), ['COMP 348', 'ENGR 201']);
    assert.deepEqual(data[1][1], [['Fall 2025', 1, late]]);
    assert.deepEqual(data[0][1].map(([term, classes]) => [term, classes]), [['Winter 2025', 1], ['Fall 2024', 2]]);
    assert.equal(describe(data[0][1][1][2]).total, one.reduce((a, b) => a + b) + two.reduce((a, b) => a + b));
});

test('FNS and R count as a failed course, and NR as nothing', () => {
    const [[, [[, , grades]]]] = byCourse([{ ...row('COMP 248', 'Fall/Winter 2024', [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]), FNS: '1', R: '1', NR: '5' }]);
    const d = describe(grades);
    assert.deepEqual([d.total, d.average, d.passed], [4, 1, 25]);
    assert.equal(d.letter, 'D');
});

test('the crowd is 100 people and agrees with the percentages', () => {
    const people = crowd(big);
    assert.equal(people.reduce((a, b) => a + b), 100);
    const total = big.reduce((a, b) => a + b);
    for (let i = 0; i < 13; i++) {
        const share = (list) => list.slice(0, i + 1).reduce((a, b) => a + b, 0);
        assert.equal(share(people), Math.round((share(big) / total) * 100));
        assert.ok(people[i] >= 0);
    }
    assert.deepEqual(crowd([3, 0, 1]), [3, 0, 1]);
});
