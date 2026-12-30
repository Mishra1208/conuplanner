import test from 'node:test';
import assert from 'node:assert/strict';
import { clean, keyOf, move, open } from '../../src/lib/plannerList.mjs';

const course = (code, term, more = {}) => ({ subject: code.split(' ')[0], catalogue: code.split(' ')[1], title: code, credits: 3, term, ...more });
const keys = (list) => list.map(keyOf);

test('old planner lists are kept and made small', () => {
    const old = [course('comp 352', 'WINTER 2025', { prereqdescription: 'long', isSplit: true, credits: '3.00' }), course('COMP 352', 'Winter'), course('COMP 352', 'Fall'), course('SOEN 287', 'Others'), null, {}, { subject: 'COMP' }];
    assert.deepEqual(clean(old), [
        { subject: 'COMP', catalogue: '352', title: 'comp 352', credits: 3, term: 'Winter' },
        { subject: 'COMP', catalogue: '352', title: 'COMP 352', credits: 3, term: 'Fall' },
        { subject: 'SOEN', catalogue: '287', title: 'SOEN 287', credits: 3, term: '' },
    ]);
    for (const wrong of [null, undefined, 'x', {}]) assert.deepEqual(clean(wrong), []);
});

test('moving a course keeps its credits and never makes two of it', () => {
    const list = clean([course('GERM 200', 'Fall', { credits: 6 }), course('COMP 352', 'Fall'), course('COMP 352', 'Winter')]);
    assert.equal(move(list, 'GERM 200 Fall', 'Winter')[0].credits, 6);
    assert.deepEqual(keys(move(list, 'COMP 352 Fall', 'Winter')), ['GERM 200 Fall', 'COMP 352 Winter']);
});

test('logging in never loses courses', () => {
    const device = [course('COMP 352', 'Winter')];
    const account = [course('SOEN 287', 'Fall'), course('COMP 249', 'Fall')];
    // Added before logging in: both are kept.
    assert.deepEqual(keys(open({ device, account, mine: false, others: false })), ['SOEN 287 Fall', 'COMP 249 Fall', 'COMP 352 Winter']);
    // The device has an old copy: the account is newer, also for what was removed.
    assert.deepEqual(keys(open({ device: [...account, ...device], account, mine: true, others: false })), ['SOEN 287 Fall', 'COMP 249 Fall']);
    // A shared computer: someone else's courses stay out.
    assert.deepEqual(keys(open({ device, account, mine: false, others: true })), ['SOEN 287 Fall', 'COMP 249 Fall']);
    assert.deepEqual(keys(open({ device, account: [], mine: false, others: false })), ['COMP 352 Winter']);
});
