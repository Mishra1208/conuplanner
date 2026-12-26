// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseSections } from '../../scraper/concordiaHttp.mjs';
import { describeSummary, recordStatuses, summariseSection } from '../../src/lib/seatHistory.mjs';
import { currentTerm, isTermOpen } from '../../src/lib/terms.mjs';
import { buildWatchLink, parseWatchLink } from '../../src/lib/watchLink.mjs';
import { buildEmail, decide, groupByCourse, isValidAlert } from './rules.mjs';

const row = (i, nbr, icon, hiddenText) => `
<div id="win0divDERIVED_CLSRCH_SSR_STATUS_LONG$${i}"><span data-gh-replace="${icon}"></span><span class="sr-only">${hiddenText}</span></div>
<a name="MTG_CLASSNAME$${i}" id="MTG_CLASSNAME$${i}" href="#">S SA-TUT<br />12 Wk</a>
<span class='PSLONGEDITBOX' id='MTG_DAYTIME$${i}' >MoWe 1:15PM - 2:30PM</span>
<a name="MTG_CLASS_NBR$${i}" id="MTG_CLASS_NBR$${i}" href="#">${nbr}</a>`;

test('reads the status from the icon, not the hidden text', () => {
    const html = row(0, 4359, 'OPEN_ICN', 'Open') + row(1, 4360, 'WAITLIST_ICN', 'Closed') + row(10, 4361, 'CLOSED_ICN', 'Closed');
    const sections = parseSections(html);
    assert.deepEqual(sections.map((s) => [s.classNbr, s.status]), [['4359', 'Open'], ['4360', 'Waitlist'], ['4361', 'Closed']]);
    assert.equal(sections[0].section, 'S SA-TUT 12 Wk');
    assert.equal(sections[0].type, 'TUT');
    assert.deepEqual([sections[0].days, sections[0].startTime, sections[0].endTime], ['MoWe', '1:15PM', '2:30PM']);
});

test('no results is an empty list, but an unknown page is an error', () => {
    assert.deepEqual(parseSections('<p>The search returns no results that match the criteria specified.</p>'), []);
    assert.throws(() => parseSections('<h1>Down for maintenance</h1>'));
});

test('alert rules', () => {
    assert.deepEqual(decide({ lastStatus: 'closed' }, 'Open'), { notify: 'open' });
    assert.deepEqual(decide({ lastStatus: 'waitlist' }, 'Open'), { notify: 'open' });
    assert.deepEqual(decide({ lastStatus: 'closed' }, 'Waitlist'), { notify: 'waitlist' });
    assert.deepEqual(decide({ lastStatus: 'waitlist' }, 'Waitlist'), {});
    assert.deepEqual(decide({ lastStatus: 'waitlist' }, 'Closed'), { remember: 'closed' });
    assert.deepEqual(decide({ lastStatus: 'closed' }, 'Closed'), {});
    assert.deepEqual(decide({ lastStatus: 'closed' }, 'Unknown'), {});
});

test('old alerts with an unreliable status get a baseline, not a false waitlist email', () => {
    assert.deepEqual(decide({ initialStatus: 'closed' }, 'Waitlist'), { remember: 'waitlist' });
    assert.deepEqual(decide({ initialStatus: 'closed' }, 'Open'), { notify: 'open' });
});

const alert = { email: 'student@example.com', subject: 'COMP', courseNumber: '352', classNumber: '4360', term: '2264' };

test('rejects malformed alerts', () => {
    assert.ok(isValidAlert(alert));
    assert.ok(!isValidAlert({ ...alert, subject: '<b>' }));
    assert.ok(!isValidAlert({ ...alert, classNumber: '' }));
    assert.ok(!isValidAlert({ ...alert, email: 'nope' }));
});

test('looks up each course once', () => {
    assert.equal(groupByCourse([alert, { ...alert, classNumber: '1' }, { ...alert, courseNumber: '249' }]).size, 2);
});

test('emails name the right term', () => {
    assert.match(buildEmail(alert, 'open').html, /Winter 2027/);
    assert.match(buildEmail(alert, 'waitlist').subject, /WAITLIST/);
});

test('terms close after the add deadline, Montreal time', () => {
    assert.ok(isTermOpen('2264', new Date('2027-01-26T04:30:00Z'))); // 11:30 PM on Jan 25
    assert.ok(!isTermOpen('2264', new Date('2027-01-26T05:30:00Z')));
    assert.equal(currentTerm(new Date('2026-12-26T12:00:00Z')).code, '2264');
    assert.equal(currentTerm(new Date('2030-01-01T12:00:00Z')).code, '2264');
});

test('history records only real changes', () => {
    const t = (min) => new Date(Date.UTC(2027, 0, 11, 12, min));
    const seen = (status) => [{ classNbr: '1833', status }];
    let history = recordStatuses(undefined, seen('Closed'), t(0));
    assert.deepEqual(history.sections['1833'], { since: t(0).toISOString(), status: 'Closed', changes: [] });
    assert.equal(recordStatuses(history, seen('Closed'), t(10)), null);
    assert.equal(recordStatuses(history, seen('Unknown'), t(10)), null);
    const before = structuredClone(history);
    const opened = recordStatuses(history, seen('Open'), t(20));
    assert.deepEqual(history, before, 'does not modify its input');
    history = recordStatuses(opened, seen('Closed'), t(50));
    assert.deepEqual(history.sections['1833'].changes, [[t(20).toISOString(), 'Open'], [t(50).toISOString(), 'Closed']]);
});

test('history sentences state only what was seen', () => {
    const now = new Date('2027-01-20T17:00:00Z');
    const say = (section) => describeSummary(summariseSection(section, now), now);
    const since = '2027-01-05T17:00:00Z';
    assert.equal(say({ since, changes: [] }), "Hasn't reopened since we started tracking it on Jan 5");
    // A section that was open from the start, then closed, never "opened" while tracked.
    assert.equal(say({ since, changes: [['2027-01-06T17:00:00Z', 'Closed']] }), "Hasn't reopened since we started tracking it on Jan 5");
    const changes = [
        ['2027-01-06T17:00:00Z', 'Open'], ['2027-01-06T17:20:00Z', 'Closed'],
        ['2027-01-15T17:00:00Z', 'Open'], ['2027-01-15T17:10:00Z', 'Waitlist'],
        ['2027-01-18T17:00:00Z', 'Open'], ['2027-01-18T20:00:00Z', 'Closed'],
    ];
    assert.equal(say({ since, changes }), 'Opened 2 times in the last 7 days. Last opened Jan 18, for about 3 h');
    assert.equal(say({ since, changes: changes.slice(0, 2) }), 'Opened once since Jan 5. Last opened Jan 6, for about 20 min');
    // Tracked for less than a week: never claims a full week.
    assert.equal(say({ since: '2027-01-17T17:00:00Z', changes: changes.slice(4, 5) }), 'Opened once since Jan 17. Last opened Jan 18');
});

test('watch links survive a round trip and reject bad input', () => {
    const query = { term: '2264', subject: 'ENGR', number: '213' };
    const link = new URL(buildWatchLink('https://www.conuplanner.com', query, '1833'));
    assert.equal(link.href, 'https://www.conuplanner.com/pages/seat-finder?term=2264&course=ENGR-213&class=1833');
    assert.deepEqual(parseWatchLink(link.search), { query, classNbr: '1833' });
    for (const bad of ['', '?term=2264', '?term=9999&course=ENGR-213&class=1', '?term=2264&course=<b>-213&class=1', '?term=2264&course=ENGR-213&class=x']) {
        assert.equal(parseWatchLink(bad), null, bad);
    }
});
