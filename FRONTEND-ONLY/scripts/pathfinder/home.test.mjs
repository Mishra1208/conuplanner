import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { findCourses, readable, row, tidy } from '../../src/lib/courseSearch.mjs';
import { FACULTIES, subjectName } from '../../src/data/subjects.mjs';
import { examplePlans } from '../../src/lib/examplePlans.mjs';
import { pixelText } from '../../src/lib/pixelText.mjs';

test('the example plans on the home page start next fall and keep prerequisites in order', () => {
    const plans = examplePlans(new Date('2026-12-29T12:00:00'));
    assert.equal(plans.length, 5);
    for (const plan of plans) {
        assert.equal(plan.terms[0].name, 'Fall 2027');
        assert.equal(plan.terms.length, 4);
        const at = new Map(plan.terms.flatMap((t, i) => t.courses.map((c) => [c.code, i])));
        for (const [i, term] of plan.terms.entries()) for (const c of term.courses) for (const before of c.after) assert.ok(at.get(before) < i, `${before} before ${c.code}`);
    }
});

test('a course code fits in the Hall windows', () => {
    const lit = pixelText('comp 352', 30, 9);
    assert.ok(lit.size > 50 && [...lit].every((i) => i >= 0 && i < 270));
    assert.deepEqual([...pixelText('I', 3, 5)].sort((a, b) => a - b), [0, 1, 2, 4, 7, 10, 12, 13, 14]);
    assert.equal(pixelText('COMP 3521234', 30, 9).size, pixelText('COMP 352', 30, 9).size);
    assert.equal(pixelText('', 30, 9).size, 0);
});

const FILE = JSON.parse(readFileSync(new URL('../../public/course_index.json', import.meta.url))).list;
const COURSES = FILE.map(row);
const best = (query) => findCourses(COURSES, query)[0]?.[0];

test('the search box finds courses by code or by title', () => {
    for (const query of ['COMP 352', 'comp352', 'comp-352', 'comp 352 ']) assert.equal(best(query), 'COMP 352', query);
    assert.equal(best('data structures'), 'COMP 352');
    assert.equal(best('web prog'), 'SOEN 287');
    assert.equal(best('theory of finance i'), 'FINA 385');
    assert.ok(findCourses(COURSES, 'comp 3').every((c) => c[0].startsWith('COMP 3')));
    assert.ok(findCourses(COURSES, 'finance').length === 6);
    for (const query of ['', '  ', 'zzzz', '(((', '+++']) assert.deepEqual(findCourses(COURSES, query), [], query);
});

test('titles in capitals are made readable', () => {
    assert.equal(readable('FINANCIAL REPORTING IV'), 'Financial Reporting IV');
    assert.equal(readable("MASTER'S LEVEL STUDIES"), "Master's Level Studies");
    assert.equal(readable('METHODS OF INQUIRY'), 'Methods of Inquiry');
    assert.equal(readable('Data Structures and Algorithms'), 'Data Structures and Algorithms');
});

test('every subject on the shelf is a real one, listed once', () => {
    const codes = FACULTIES.flatMap((f) => f.subjects.map(([code]) => code));
    assert.equal(new Set(codes).size, codes.length);
    for (const code of codes) assert.ok(FILE.some((c) => c.subject === code), code);
    assert.equal(subjectName('COMP'), 'Computer Science');
    const counts = JSON.parse(readFileSync(new URL('../../src/data/courseCounts.json', import.meta.url)));
    // Nothing with several courses in recent schedules is missing from the shelf.
    const listed = {};
    for (const c of FILE) if (c.career === 'UGRD' && c.terms.length) listed[c.subject] = (listed[c.subject] ?? 0) + 1;
    assert.deepEqual(counts, { total: FILE.length, subjects: listed });
    assert.deepEqual(Object.keys(listed).filter((s) => listed[s] > 3 && !codes.includes(s)), []);
});

test('the small list keeps terms, and tidying never changes the words', () => {
    assert.deepEqual(COURSES.find((c) => c[0] === 'COMP 352'), ['COMP 352', 'Data Structures and Algorithms', 3, 'FWS']);
    assert.equal(tidy('three hours per week.Prerequisite: COMP232, COMP 249.NOTE: x'), 'three hours per week. Prerequisite: COMP 232, COMP 249. NOTE: x');
    const words = (text) => text.replace(/\s/g, '');
    for (const c of FILE) for (const text of [c.description, c.prereq, c.equivalent]) assert.equal(words(tidy(text)), words(text ?? ''));
});
