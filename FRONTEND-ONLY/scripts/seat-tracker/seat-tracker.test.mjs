// Run with: npm test
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { test } from 'node:test';
import { fetchSubject, parseCourses, parseInfo } from '../../scraper/concordiaHttp.mjs';
import { connect } from '../seat-alerts/firestore.mjs';
import { isOwner } from '../../src/lib/isOwner.mjs';
import { RESERVED_COURSES, TEST_COURSES, applyInfo, applyValues, countsDue, daysSince, dueFollowed, dueSearches, findDrops, infoDue, summarise, toChange } from '../../src/lib/seatTracking.mjs';
import { compareOfficial, readOfficial } from './official.mjs';

const MINUTE = 60 * 1000;
const heading = (code) => `<a aria-label="${code} - Some Title">${code}</a>`;
const row = (i, nbr) => `<div id="win0divDERIVED_CLSRCH_SSR_STATUS_LONG$${i}"><span data-gh-replace="OPEN_ICN"></span></div>
<a id="MTG_CLASSNAME$${i}" href="#">A-LEC</a><a id="MTG_CLASS_NBR$${i}" href="#">${nbr}</a>`;

test('files each section under its own course', () => {
    const courses = parseCourses(heading('COMP 232') + row(0, 1450) + row(1, 1452) + heading('COMP 6481') + row(2, 9001));
    assert.deepEqual(Object.entries(courses).map(([n, s]) => [n, s.map((x) => x.classNbr)]), [['232', ['1450', '1452']], ['6481', ['9001']]]);
    assert.throws(() => parseCourses(row(0, 1) + heading('COMP 232') + row(1, 2)), /Only 1 of 2/);
    assert.deepEqual(parseCourses('The search returns no results'), {});
});

test('checks each subject about every 3 hours, and empty ones daily', () => {
    const now = Date.now();
    const ago = (minutes) => now - minutes * MINUTE;
    const due = (searches) => dueSearches(['ACCO UGRD', 'COMP UGRD'], searches, now);
    assert.deepEqual(due({}), ['ACCO UGRD', 'COMP UGRD']);
    assert.deepEqual(due({ 'ACCO UGRD': { at: ago(60), classes: 5 }, 'COMP UGRD': { at: ago(200), classes: 5 } }), ['COMP UGRD']);
    assert.deepEqual(due({ 'ACCO UGRD': { at: ago(200), classes: 0 }, 'COMP UGRD': { failedAt: ago(5) } }), []);
    assert.deepEqual(due({ 'ACCO UGRD': { at: ago(1), classes: 5 }, 'COMP UGRD': { split: true }, 'COMP UGRD 200': { at: ago(1), classes: 5 } }), ['COMP UGRD 300', 'COMP UGRD 400']);
});

test('the first sighting is a baseline, later differences are changes', () => {
    const sections = {};
    assert.deepEqual(applyValues(sections, 'A', { name: 'X', cap: '60' }), []);
    assert.deepEqual(applyValues(sections, 'A', { name: 'Y', cap: '72', enrolled: '60' }), [['cap', '60', '72']]);
});

test('sums up openings and what a slower check would have caught', () => {
    const change = (time, scope, before, after, classNbr = '1') => toChange([`2027-01-04T${time}:00.000Z`, scope, 'COMP 232', classNbr, 'A', 'status', before, after]);
    const summary = summarise([
        change('15:00', 'test', 'Closed', 'Open'), change('15:10', 'test', 'Closed', 'Open', '2'),
        change('16:30', 'test', 'Open', 'Waitlist'), change('17:00', 'all', 'Closed', 'Open', '3'),
    ]);
    assert.equal(summary.allOpenings, 3);
    assert.deepEqual(summary.testOpenings.map((o) => o.minutes), [90, null]);
    assert.equal(summary.caughtBySweep, 0.5);
    assert.equal(summary.byHour[10], 2); // 15:00 UTC is 10:00 in Montreal
});

test('lists every Montreal day, including today just after midnight', () => {
    assert.deepEqual(daysSince(Date.parse('2026-12-27T04:00:00Z'), Date.parse('2026-12-27T06:00:00Z')), ['2026-12-26', '2026-12-27']);
});

test('only a verified email on the list is an owner', () => {
    const user = (emailAddress, status) => ({ emailAddresses: [{ emailAddress, verification: { status } }] });
    assert.equal(isOwner(user('Me@x.com', 'verified'), ' me@x.com, b@x.com'), true);
    assert.equal(isOwner(user('me@x.com', 'unverified'), 'me@x.com'), false);
    assert.equal(isOwner(user('other@x.com', 'verified'), 'me@x.com'), false);
    assert.equal(isOwner(user('', 'verified'), ''), false);
    assert.equal(isOwner(null, 'me@x.com'), false);
});

test('reads and compares the official file', () => {
    const header = 'Term Code,Subject,Catalog Nbr,Class Nbr,Enrollment Capacity,Current Enrollment,Waitlist Capacity,Current Waitlist Total';
    const read = (cap) => readOfficial(`${header}\n2264,COMP,232,1450,${cap},90,12,0\n2254,COMP,232,1,1,1,1,1`, '2264', ['COMP 232']);
    assert.deepEqual(Object.keys(read(140)), ['COMP 232|1450']);
    assert.match(compareOfficial(read(150), read(140), {})[1], /cap: 140 -> 150/);
});

test('asks to split a subject that is over either of Concordia\'s limits', async (t) => {
    let page = '';
    t.mock.method(globalThis, 'fetch', async () => new Response(page));
    for (page of ['Your search will return over 100 classes, would you like to continue?', 'Your search will exceed the maximum limit of 300 sections.']) {
        assert.equal(await fetchSubject('2264', 'MPER', 'UGRD'), null);
    }
    await assert.rejects(fetchSubject('2264', 'MPER', 'UGRD', '200'), /over 300 classes/);
});

test('retries when the database is briefly unavailable, but not on real errors', async (t) => {
    const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } });
    const answers = [200, 503, 200, 403];
    const fetchMock = t.mock.method(globalThis, 'fetch', async () => new Response('{"access_token":"x"}', { status: answers.shift() }));
    const db = await connect('robot@example.com', privateKey);
    await db.saveTracking('a', {});
    assert.equal(fetchMock.mock.callCount(), 3);
    await assert.rejects(db.saveTracking('a', {}), /HTTP 403/);
    assert.equal(fetchMock.mock.callCount(), 4);
});

test('counts full classes twice a day, and any class right after its status changes', () => {
    const now = Date.now();
    const known = (hours, status) => ({ at: now - hours * 60 * MINUTE, status });
    assert.equal(countsDue('Closed', undefined, now), true);
    assert.equal(countsDue('Closed', known(3, 'Closed'), now), false);
    assert.equal(countsDue('Waitlist', known(12, 'Waitlist'), now), true);
    assert.equal(countsDue('Open', known(1, 'Closed'), now), true);
    assert.equal(countsDue('Open', known(48, 'Open'), now), false);
    assert.equal(countsDue('Open', undefined, now), false);
    assert.equal(countsDue('Unknown', known(48, 'Closed'), now), false);
    assert.equal(countsDue('Closed', known(0, 'Closed'), now, 0), true); // alerted courses decide per course
});

test('counts alerted courses about every 30 minutes, longest-waiting first', () => {
    const now = Date.now();
    const at = { 'ENGR 391': now - 30 * MINUTE, 'MECH 371': now - 10 * MINUTE, 'CHEM 206': now - 50 * MINUTE };
    assert.deepEqual(dueFollowed(['ENGR 391', 'MECH 371', 'CHEM 206', 'INST 250', 'AERO 290'], at, now), ['AERO 290', 'CHEM 206', 'ENGR 391']);
});

test('counts every reserved course about every 30 minutes', () => {
    assert.deepEqual(RESERVED_COURSES.filter((course) => TEST_COURSES.includes(course) || !/^[A-Z]{4} \d{3}$/.test(course)), []);
    const now = Date.now();
    assert.deepEqual(dueFollowed(RESERVED_COURSES, { 'ENGR 245': now - 10 * MINUTE }, now), RESERVED_COURSES.filter((course) => course !== 'ENGR 245'));
});

test('finds students leaving full classes, and when the class was full again', () => {
    const change = (time, classNbr, before, after, cap) => toChange([time, 'all', 'BIOL 203', classNbr, 'EC', 'enrolled', before, after, cap]);
    const drops = findDrops([
        change('t1', '1', '1000', '999', '1000'), change('t2', '2', '50', '49', '60'), // the second was never full
        change('t3', '1', '999', '1000', '1000'), change('t4', '3', '501', '500'), change('t5', '1', '1000', '997', '1000'),
    ], () => '500');
    assert.deepEqual(drops.map((d) => [d.time, d.spots, d.refilledAt]), [['t1', 1, 't3'], ['t4', 1, null], ['t5', 3, null]]);
});

test('reads a class note and the courses that share the class', () => {
    const page = `<span id='DERIVED_CLSRCH_SSR_CLASSNOTE_LONG' >This section is reserved for SOEN students only.</span>
<span id='CLASS_NAME$0' >LOYC 240-EC
LEC (4696)</span><span id='DERIVED_CLS_CMB_ENRL_TOT$0' >200</span><span id='DERIVED_CLS_CMB_WAIT_TOT$0' >60</span>
<span id='CLASS_NAME$1' >something new</span>`;
    assert.deepEqual(parseInfo(page), {
        note: 'This section is reserved for SOEN students only.',
        shared: [{ course: 'LOYC 240', classNbr: '4696', enrolled: '200', waitlisted: '60' }],
    });
    assert.deepEqual(parseInfo('<p>No notes</p>'), { note: '', shared: [] });
});

test('notices when a class note changes, and keeps the old one', () => {
    const now = Date.now();
    const infos = {};
    const counts = { enrolled: '47', cap: '120', waitlisted: '7', waitCap: '9' };
    const reserved = { note: 'Reserved for SOEN students only.', shared: [] };
    assert.equal(applyInfo(infos, '1478', reserved, counts, now), null); // first sighting
    assert.equal(applyInfo(infos, '1478', reserved, counts, now + 1), null);
    assert.deepEqual(applyInfo(infos, '1478', { note: '', shared: [] }, counts, now + 2), ['Reserved for SOEN students only.', '']);
    assert.equal(applyInfo(infos, '1478', { note: '', shared: [] }, { ...counts, enrolled: '54', waitlisted: '0' }, now + 3), null);
    assert.deepEqual(infos['1478'].was, [{ note: 'Reserved for SOEN students only.', until: now + 2 }]);
    assert.deepEqual(infos['1478'].numbers, [[now, '47', '120', '7', '9'], [now + 3, '54', '120', '0', '9']]); // only when they change
    assert.equal(infoDue(undefined, now), true);
    assert.equal(infoDue({ at: now - 23 * 60 * MINUTE }, now), false);
    assert.equal(infoDue({ at: now - 24 * 60 * MINUTE }, now), true);
});
