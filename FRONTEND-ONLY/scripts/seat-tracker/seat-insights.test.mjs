import assert from 'node:assert/strict';
import test from 'node:test';
import { courseFacts } from '../../src/lib/seatFacts.mjs';
import { courseInsights, pairTutorials, readHistory, roughTime } from '../../src/lib/seatInsights.mjs';

const since = '2026-12-27T01:07:42.566Z';
const change = (day, status) => [`2026-12-${day}:30:00.000Z`, status];

test('waitlist spots are counted only when the waitlist was seen full before', () => {
    // ENGR 245, lecture 1930, as recorded.
    const seen = readHistory({ since, changes: [change('27T04', 'Closed'), change('27T10', 'Waitlist'), change('27T19', 'Closed'), change('27T22', 'Waitlist'), change('28T17', 'Closed'), change('28T20', 'Waitlist'), change('29T21', 'Closed')] });
    assert.deepEqual([seen.spots, seen.spotAt, seen.opened], [3, '2026-12-28T20:30:00.000Z', 0]);
    assert.equal(readHistory({ since, changes: [change('27T04', 'Waitlist')] }).spots, 0);
    assert.equal(readHistory(undefined), null);
});

test('times are rounded to the hour, in Montreal', () => {
    assert.equal(roughTime('2026-12-28T20:20:00Z'), 'Dec 28 around 3 PM');
    assert.equal(roughTime('2026-12-28T04:45:00Z'), 'Dec 28 around 12 AM');
});

test('a course says what happened, and never what usually happens', () => {
    const sections = [
        { classNbr: '1', section: 'S-LEC 12 Wk', status: 'Closed' },
        { classNbr: '2', section: 'S SA-TUT 12 Wk', status: 'Open' },
        { classNbr: '3', section: 'S SB-TUT 12 Wk', status: 'Open' },
    ];
    const documents = [{
        courses: { 245: { sections: { 1: { since, status: 'Closed', changes: [] }, 2: { since, status: 'Open', changes: [change('28T20', 'Open')] }, 3: { since, status: 'Open', changes: [] } } } },
        info: { 1: { at: 1, note: '', shared: [], numbers: [[Date.parse('2026-12-27T15:00Z'), '50', '50', '9', '10'], [Date.parse('2026-12-29T15:00Z'), '50', '50', '4', '10']] } },
    }];
    const facts = courseFacts({ subject: 'ENGR', number: '245', termLabel: 'Winter 2027', documents });
    const { lines } = courseInsights(sections, facts);
    assert.deepEqual(lines.map((l) => `${l.name} ${l.text}`), [
        'Tutorial S SA went from full to open once. We saw it on Dec 28 around 4 PM.',
        'Lecture S had 9 people waiting on Dec 27 and 4 people on Dec 29.',
    ]);
    assert.doesNotMatch(lines.map((l) => l.text).join(' '), /usual|likely|chance/i);
    assert.deepEqual(courseInsights([sections[0]], facts).lines.map((l) => l.kind), ['moved', 'none']);
    assert.equal(courseInsights(sections, {}), null);
});

test('tutorials are tied to a lecture only when their code says so', () => {
    const list = ['D-LEC 12 Wk', 'D DA-TUT 12 Wk', 'WW-LEC 12 Wk', 'WWWB-TUT 12 Wk', 'WI-X-LAB 12 Wk', 'T10S-TUT 12 Wk', 'T6 L-TUT 12 Wk', 'S SA-TUT 12 Wk', '51-LEC 12 Wk'];
    assert.deepEqual(pairTutorials(list.map((section, i) => ({ section, classNbr: String(i) }))), { 1: 'D', 3: 'WW' });
});
