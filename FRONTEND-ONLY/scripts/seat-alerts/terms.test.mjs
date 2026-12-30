import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAddDeadlines, parseTerms } from '../../scraper/concordiaTerms.mjs';
import { TERMS, currentTerm, isTermOpen, termChoices, updateTerms } from '../../src/lib/terms.mjs';

const labels = (day, keep) => termChoices(keep, new Date(`${day}T17:00:00Z`)).map((t) => t.label);

const menu = (options) => `<select size="1" name="CLASS_SRCH_WRK2_STRM$35$" id="x"><option value="" selected='selected'>\t</option>${options}</select>`;
const row = (date, text) => `<li><div class="row important-date"><div class="date col-12 col-md-2"> ${date} </div> <div class="text col-12"> ${text} <br> </div></div></li>`;

test('terms are read from Concordia’s menu', () => {
    const html = menu(`<option value="226">\t\tALL TERMS (2026-2027)</option>
        <option value="2263">\t\t&nbsp;&nbsp;&nbsp;&nbsp; Fall/Winter 2026-27</option><option value="2264">\t&nbsp;&nbsp; Winter 2027</option>`);
    assert.deepEqual(parseTerms(html), [{ code: '2263', label: 'Fall/Winter 2026-27' }, { code: '2264', label: 'Winter 2027' }]);
    assert.throws(() => parseTerms('<html>Down for maintenance</html>'));
    assert.throws(() => parseTerms(menu('')));
});

test('deadlines are read from the academic dates page', () => {
    const html = `<h2>Winter term 2027</h2><h3 class="m">January 2027</h3>${row('Mon, Jan. 11', 'Classes begin, winter term 2027')}${row('Mon, Jan. 25', 'Last day to add winter-term courses')}
        <h2>Summer term 2027</h2><h3>May 2027</h3>${row('Mon, May 17', 'Last day to add first‑term and two‑term summer session courses')}
        <h3>July 2027</h3>${row('Tue, July 6', 'Last day to add second-term summer session courses')}
        <h2>Fall term 2027</h2><h3>September 2027</h3>${row('Mon, Sep. 20', 'Last day to add fall-term and two-term courses')}<h2>Follow us</h2>`;
    assert.deepEqual(parseAddDeadlines(html), { 'Winter 2027': '2027-01-25', 'Summer 2027': '2027-07-06', 'Fall 2027': '2027-09-20', 'Fall/Winter 2027-28': '2027-09-20' });
    assert.deepEqual(parseAddDeadlines('<html></html>'), {});
});

test('only terms students can still register in are offered', () => {
    assert.deepEqual(labels('2026-08-01'), ['Fall 2026', 'Fall/Winter 2026-27', 'Winter 2027']);
    assert.deepEqual(labels('2026-12-29'), ['Winter 2027']);
    assert.deepEqual(labels('2027-02-10'), ['Winter 2027']); // nothing newer yet, so the list is never empty
    assert.deepEqual(labels('2026-12-29', (t) => t.code === '2262'), ['Fall 2026', 'Winter 2027']);
});

test('new terms join by themselves, and old ones keep their names', () => {
    updateTerms([{ code: '2274', label: 'Winter 2028' }, { code: '2271', label: 'Summer 2027' }, { code: '2281', label: 'Summer 2028' }]);
    assert.deepEqual(labels('2027-02-10'), ['Summer 2027', 'Winter 2028', 'Summer 2028']);
    assert.equal(currentTerm(new Date('2027-02-10T17:00:00Z')).code, '2271');
    assert.ok(!isTermOpen('2271', new Date('2027-07-08T17:00:00Z')));
    assert.equal(TERMS.find((t) => t.code === '2281').addDeadline, '2028-07-31'); // not published yet
    assert.equal(TERMS[0].label, 'Summer 2026');
    updateTerms([{ code: '2264', label: 'Winter 2027', addDeadline: '2027-01-27' }]); // Concordia moved the date
    assert.ok(isTermOpen('2264', new Date('2027-01-27T17:00:00Z')));
});
