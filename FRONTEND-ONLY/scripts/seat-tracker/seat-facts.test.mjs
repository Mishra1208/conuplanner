import test from 'node:test';
import assert from 'node:assert/strict';
import { classFacts, courseFacts, groupByKind, meetingTimes, nextMove, readReservation, searchesFor, sectionName, verdict, waitingAdvice } from '../../src/lib/seatFacts.mjs';

const now = Date.parse('2026-12-29T19:00:00Z');
const read = (note, at = now) => readReservation(note, 'Winter 2027', at);
const facts = (enrolled, cap, waitlisted, waitCap, note = '', at = now) => classFacts({ classNbr: '1', counts: [], info: { at, note, shared: [], numbers: [[at, enrolled, cap, waitlisted, waitCap].map(String).map((v, i) => (i ? v : at))] } }, 'Winter 2027', now);

test('a reservation is quoted in Concordia’s words, without the rest of the note', () => {
    assert.deepEqual(read('Students who have received credit for COMP 228 may not take this course for credit. This section is reserved for SOEN students only.'),
        { quote: 'This section is reserved for SOEN students only.', some: false, until: null, passed: false, oldTerm: null });
    assert.equal(read('Most seats are reserved for students in B.Sc. programs. Limited space available for other program students.').some, true);
    for (const note of ['', undefined, 'Laboratories start the week of January 9th', 'A person who preserves archives.']) assert.equal(read(note), null);
});

test('a stray dot at the end of a note is left out', () => {
    assert.equal(read('This section is reserved for SOEN students only. .').quote, 'This section is reserved for SOEN students only.');
});

test('a release date is compared with today', () => {
    const miae = 'Some seats are currently reserved for MIAE students, and this reserved block will be removed on January 9th.';
    assert.deepEqual([read(miae).until, read(miae).passed], ['January 9th', false]);
    assert.equal(read(miae, Date.parse('2027-01-10T03:00:00Z')).passed, false); // still January 9 in Montreal
    assert.equal(read(miae, Date.parse('2027-01-10T06:00:00Z')).passed, true);
    assert.equal(read('This section is reserved for SOEN students. These reserved seats will be released on September 10.').passed, true);
    assert.equal(read('Some seats are reserved. If you would like to take this course in Winter 2025, join the waitlist.').oldTerm, 'Winter 2025');
    assert.equal(read('Some seats are reserved in Winter 2027.').oldTerm, null);
});

test('the live status wins over older numbers', () => {
    assert.equal(verdict('Open', facts(100, 100, 5, 10)).title, 'Open');
    assert.equal(verdict('Open', facts(100, 100, 5, 10)).numbers, null);
    assert.equal(verdict('Closed', facts(50, 100, 0, 10)).numbers, null);
    assert.equal(verdict('Open', undefined).title, 'Open');
    assert.equal(facts(50, 100, 0, 10, '', now - 40 * 3600 * 1000).numbers, null);
});

test('each kind of class gets the right words', () => {
    const only = 'Reserved for students in Psychology.';
    const some = 'Some seats are reserved for MIAE students.';
    assert.equal(verdict('Open', facts(50, 100, 0, 10)).tone, 'good');
    assert.equal(verdict('Open', facts(50, 100, 7, 10)).title, 'Open, 7 on waitlist');
    assert.equal(verdict('Open', facts(50, 100, 7, 10, only)).title, 'Open, but reserved');
    assert.equal(verdict('Open', facts(50, 100, 7, 10, some)).title, 'Open, 7 on waitlist');
    assert.equal(verdict('Open', facts(50, 100, 0, 10, some)).title, 'Open, some seats reserved');
    assert.equal(verdict('Open', facts(50, 100, 0, 10, 'Reserved for SOEN until September 10.')).title, 'Open');
    assert.equal(verdict('Waitlist', facts(100, 100, 7, 10)).title, 'Full, 7 on waitlist');
    assert.equal(verdict('Closed', facts(100, 100, 10, 10)).title, 'Full, waitlist full');
    assert.equal(verdict('Closed', facts(100, 100, 0, 0)).title, 'Full');
    assert.equal(verdict('Unknown', facts(50, 100, 7, 10)).title, 'Status unknown');
});

test('a waitlist on an open class is explained without a promise', () => {
    const advice = (...args) => waitingAdvice('Open', facts(...args));
    assert.match(advice(101, 120, 5, 9), /^19 seats were free at the last count, but 5 people are still on the waitlist\. You can try to register, but it may not go through\./);
    assert.match(advice(119, 120, 1, 9), /^1 seat was free at the last count, but 1 person is still on the waitlist\. You can try/);
    assert.match(advice(118, 120, 47, 80), /more people than free seats, so getting in may be hard\.$/);
    assert.equal(advice(47, 120, 7, 9, 'This section is reserved for SOEN students only.'), '7 people are also on the waitlist.');
    assert.equal(advice(50, 100, 0, 10), null);
    assert.equal(waitingAdvice('Waitlist', facts(100, 100, 7, 10)), null);
    assert.equal(waitingAdvice('Open', facts(100, 100, 7, 10)), null); // older numbers that disagree
    assert.equal(waitingAdvice('Open', undefined), null);
});

test('a course is found in every search that can hold it', () => {
    const searches = { 'COMP UGRD': { split: true }, 'COMP UGRD 200': { classes: 9 }, 'COMP UGRD 300': { classes: 9 }, 'COMP GRAD': { classes: 5 }, 'COMPX UGRD': { classes: 5 }, 'POLI UGRD': { classes: 0 } };
    assert.deepEqual(searchesFor('COMP', '352', searches), ['COMP UGRD 300', 'COMP GRAD']);
    assert.deepEqual(searchesFor('COMP', '6841', searches), ['COMP UGRD 200', 'COMP UGRD 300', 'COMP GRAD']);
    assert.deepEqual(searchesFor('POLI', '208', searches), []);
});

test('the newest count is used, and shared classes leave out the class itself', () => {
    const documents = [{ courses: { 208: { sections: { 5340: {} } } }, counts: { 5340: { at: now - 5e6, enrolled: '499', cap: '500', waitlisted: '3', waitCap: '200' } }, info: { 5340: { at: now - 9e6, note: '', numbers: [[1, '490', '500', '0', '200']], shared: [{ course: 'POLI 208', classNbr: '5340' }, { course: 'LOYC 240', classNbr: '4696' }] } } }];
    const detail = { countsAt: now, sections: { 'POLI 208|5340': { enrolled: '500', cap: '500', waitlisted: '204', waitCap: '200' } } };
    const { 5340: found } = courseFacts({ subject: 'POLI', number: '208', termLabel: 'Winter 2027', documents, detail, now });
    assert.deepEqual([found.numbers.waitlisted, found.shared], [204, ['LOYC 240']]);
});

test('classes are named and grouped, and full labs behind an open lecture are flagged', () => {
    assert.deepEqual(sectionName('GI-X-LAB 12 Wk'), { kind: 'Labs', name: 'Lab GI-X' });
    assert.deepEqual(sectionName('strange'), { kind: 'Other classes', name: 'strange' });
    const list = (lab) => [{ section: 'A-X-LAB 12 Wk', status: lab }, { section: 'T-LEC 12 Wk', status: 'Open' }];
    assert.deepEqual(groupByKind(list('Closed')).scarce.map((g) => g.kind), ['Labs']);
    assert.deepEqual(groupByKind(list('Open')).scarce, []);
    assert.equal(groupByKind(list('Open')).groups[0].kind, 'Lectures');
});

test('repeated meeting times are shown once, and nothing else is dropped', () => {
    assert.equal(meetingTimes('Mo 9:00AM - 11:20AM Mo 9:00AM - 11:20AM'), 'Mon, 9:00 to 11:20 AM');
    assert.equal(meetingTimes('TuTh 11:45AM - 1:00PM'), 'Tue and Thu, 11:45 AM to 1:00 PM');
    assert.equal(meetingTimes('MoWe 1:15PM - 2:30PM Fr 9:00AM - 9:50AM'), 'Mon and Wed, 1:15 to 2:30 PM; Fri, 9:00 to 9:50 AM');
    assert.equal(meetingTimes('TBA'), 'No meeting time listed');
    assert.equal(meetingTimes('Mo 9:00AM - 11:20AM TBA'), 'Mo 9:00AM - 11:20AM TBA');
    assert.equal(meetingTimes(''), 'No meeting time listed');
});

test('waitlist times follow Montreal, in winter and summer', () => {
    assert.equal(nextMove(Date.parse('2026-12-29T21:29:00Z')), '4:30 PM');
    assert.equal(nextMove(Date.parse('2026-12-29T21:30:00Z')), '8:30 PM');
    assert.equal(nextMove(Date.parse('2026-12-30T04:00:00Z')), '12:30 AM');
    assert.equal(nextMove(Date.parse('2027-07-01T12:00:00Z')), '8:30 AM');
});
