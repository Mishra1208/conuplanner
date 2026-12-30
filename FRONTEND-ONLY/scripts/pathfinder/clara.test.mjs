import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { row, tidy } from '../../src/lib/courseSearch.mjs';
import { described } from '../../src/lib/courseWords.mjs';
import { prereqTable } from '../../src/lib/prereqs.mjs';
import CHECKED from '../../src/lib/pathfinder/courses.mjs';
import { answer } from '../../src/lib/clara/answer.mjs';

const { list } = JSON.parse(readFileSync(new URL('../../public/course_index.json', import.meta.url)));
const courses = list.map(row);
const words = Object.fromEntries(list.map((c) => [c.code, described(tidy(c.description))]).filter(([, t]) => t));
const table = prereqTable(list, CHECKED);
const lecture = (n, status, instructor = 'Staff') => ({ classNbr: String(n), section: `${'ABCDE'[n]}-LEC 12 Wk`, status, time: 'MoWe 1:15PM - 2:30PM', instructor });
let sections = [lecture(0, 'Open', 'Aiman Hanna'), lecture(1, 'Closed'), lecture(2, 'Waitlist')];
const people = [{ id: 1, name: 'Aiman Hanna', department: 'Computer Science', count: 957, quality: 4.8, difficulty: 2.5, again: 94.6 }, { id: 2, name: 'Adel M. Hanna', department: 'Civil Engineering', count: 36, quality: 2.6, difficulty: 2.3, again: 50 }];
const calls = [];
const data = {
    courses: async () => courses, words: async () => words, prereqs: async () => table,
    details: async (s) => Object.fromEntries(list.filter((c) => c.subject === s).map((c) => [c.catalogue, [described(tidy(c.description)), tidy(c.prereq), tidy(c.equivalent)]])),
    grades: async () => ({ 'COMP 352': [3, [10, 20, 20, 20, 10, 10, 10, 5, 5, 0, 0, 0, 10]], 'COMP 249': [2, [20, 40, 20, 5, 5, 5, 0, 0, 0, 0, 0, 0, 2]], 'COMP 335': [1, [1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]] }),
    terms: async () => [{ code: '2264', label: 'Winter 2027', addDeadline: '2027-01-25' }],
    seats: async (...a) => { calls.push(a); return sections; }, facts: async () => ({}),
    professors: async (q) => people.filter((p) => p.name.toLowerCase().includes(q.toLowerCase().split(' ').at(-1))),
};
const NOW = new Date('2026-12-29T17:00:00Z');
const ask = (text, memory) => answer(text, memory, data, NOW);
const said = async (text, memory) => (await ask(text, memory)).say.join(' ');

test('a course by code, however it is typed, or by its name', async () => {
    for (const q of ['COMP 352', 'comp352', 'comp-352', 'tell me about comp 352', 'what is COMP 352?', 'Data Structures and Algorithms', 'whats data structures about']) {
        const a = await ask(q);
        assert.deepEqual([a.card?.kind, a.card?.code], ['course', 'COMP 352'], q);
    }
});

test('each kind of question goes to its own answer', async () => {
    const cases = {
        'what do i need before comp 352': /Before COMP 352 .* you need/, 'prereqs for COMP 352?': /Before COMP 352/, 'prerequiste of comp 352': /Before COMP 352/, 'what are the requirements for comp 352': /Before COMP 352/,
        'what does comp 249 unlock': /need COMP 249 first/, 'what can i take after comp 249?': /need COMP 249 first/,
        'any seats in comp 352': /1 of 3 lectures .* open for Winter 2027/, 'is comp 352 full?': /1 of 3 lectures/, 'is comp 352 open in winter': /1 of 3/,
        'is comp 352 hard?': /The average in COMP 352/, 'whats the average of comp 352': /The average in COMP 352/, 'how many people fail comp 352': /passed/,
        'how many credits is comp 352': /COMP 352 .* is 3 credits/, 'when is comp 352 offered': /usually offered in/, 'who teaches comp 352': /Aiman Hanna teaches COMP 352/, 'best prof for comp 352': /Aiman Hanna/,
        'alert me when comp 352 opens': /Email me when it opens/,
    };
    for (const [q, find] of Object.entries(cases)) assert.match(await said(q), find, q);
});

test('it remembers the course for the next question', async () => {
    let a = await ask('COMP 352');
    for (const [q, find] of [['is it hard?', /average in COMP 352/], ['who teaches it', /teaches COMP 352/], ['and in summer?', /COMP 352|Summer/], ['prereqs?', /Before COMP 352/], ['what about 249', /Before COMP 249|COMP 249/], ['any seats?', /COMP 249 .* open/]]) {
        a = await ask(q, a.memory);
        assert.match(a.say.join(' '), find, q);
    }
    const b = await ask('is it hard?');
    assert.match(b.say[0], /Which course/);
    assert.match((await ask('comp 352', b.memory)).say[0], /average in COMP 352/);
});

test('can I take this after that', async () => {
    const no = await said('can i take comp 352 if i only did comp 248');
    assert.match(no, /^Not with only COMP 248/);
    const [need, also] = table['COMP 352'];
    const all = [...need, ...also].map((g) => g[0]);
    assert.match(await said(`I passed ${all.join(' and ')}, can I take COMP 352?`), /^(Yes|You have)/);
});

test('dates come from the list, counted from today', async () => {
    assert.match(await said('when does winter start?'), /January 11, 2027, in 13 days/);
    assert.match(await said('last day to drop'), /January 25, 2027/);
    assert.match(await said('when is the DISC deadline'), /March 22, 2027/);
    assert.match(await said('when is reading week'), /March 1, 2027/);
    assert.match(await said('when do finals start'), /April 15, 2027/);
    assert.match(await said('fall 2027 first day of classes'), /September 7, 2027/);
    assert.match(await said('is concordia closed right now?'), /^Right now: University closed until January 5/);
    assert.match(await said('when are finals in fall 2031'), /don’t have that date/);
});

test('GPA and grade points', async () => {
    assert.match(await said('what is a B+ worth?'), /B\+ is worth 3\.3/);
    assert.match(await said('GPA with A- in COMP 248 and B+ in MATH 204'), /3\.5\d out of 4\.3, over 6(\.5)? credits/);
    assert.match(await said('how do i calculate my gpa'), /Multiply the points/);
    assert.match(await said('what gpa do i need to get to 3.5'), /calculator/);
});

test('professors, topics, subjects and high averages', async () => {
    assert.match(await said('how is prof hanna'), /Aiman Hanna has 4\.8/);
    assert.match(await said('aiman hanna'), /Aiman Hanna has 4\.8/);
    assert.match(await said('prof zzyzx'), /no Concordia professor called/);
    const games = await ask('are there any courses about video games?');
    assert.ok(games.card.rows.length > 5);
    assert.match(await said('psychology courses'), /PSYC undergraduate courses/);
    const level = await ask('400 level SOEN courses in winter');
    assert.ok(level.card.rows.every((c) => /^SOEN 4/.test(c[0]) && c[3].includes('W')));
    const easy = await ask('easiest courses?');
    assert.equal(easy.card.rows[0][0], 'COMP 249');
    assert.ok(!easy.card.rows.some((c) => c[0] === 'COMP 335'), 'three grades are too few');
    assert.match(await said('COMP 352 vs COMP 249'), /higher in COMP 249/);
});

test('it says so when it does not know, and never makes up a course', async () => {
    for (const q of ['what is the weather', 'asdfgh qwerty', 'who won the hockey game']) { const a = await ask(q); assert.ok(a.lost || a.card?.kind === 'courses', `${q}: ${a.say}`); }
    assert.match(await said('COMP 999'), /can’t find COMP 999/);
    assert.match(await said('cmop 352'), /can’t find|Data Structures/);
    sections = [];
    assert.match(await said('seats in comp 352'), /I see no COMP 352 classes in Winter 2027/);
    assert.match(await said('seats in comp 352 for summer 2027'), /not open/);
    sections = [lecture(0, 'Closed')];
    assert.match(await said('seats in comp 352'), /is full for Winter 2027/);
});

test('unknown questions do not bring random courses', async () => {
    for (const q of ['how many courses should i take', 'what is a passing grade', 'how do i become a full time student', 'what is the weather today', 'tell me a joke', 'exam schedule']) assert.notEqual((await ask(q)).card?.kind, 'courses', q);
    assert.match(await said('COMP courses with no prerequisites'), /lists no prerequisite for \d+ COMP/);
});

test('more follow-ups: a person, a needed course, a name that fits several courses', async () => {
    const a = await ask('how is prof hanna');
    assert.match(await said('is he hard?', a.memory), /Aiman Hanna/);
    assert.match(await said('do i need comp 249 for comp 352'), /^Yes\. COMP 352 asks for COMP 249/);
    assert.match(await said('do i need math 203 for comp 352'), /^(No|It is one way)/);
    const many = await ask('is calculus hard');
    assert.match(many.say[0], /Which one/);
    assert.match(await said('comp 352', many.memory), /average in COMP 352/);
    assert.match(await said('3.2 gpa good?'), /closest to a B\+/);
});

test('someone in danger gets help at once, not courses', async () => assert.match(await said('i failed comp 352 and i want to die'), /9-8-8/));

test('small talk, and no trouble with strange text', async () => {
    assert.match(await said('hey clara!'), /^Hi!/);
    assert.match(await said('thank you so much'), /Happy to help/);
    assert.match(await said('are you a real person'), /not a person/);
    for (const q of ['', '   ', '???', '<b>x</b>', '((((', 'a'.repeat(900), '3 credits', '2027', '%$#']) assert.ok((await ask(q)).say.length, q);
});
