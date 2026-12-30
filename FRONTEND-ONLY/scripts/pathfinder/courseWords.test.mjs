import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { row, tidy } from '../../src/lib/courseSearch.mjs';
import { TOPICS, about, described, findAbout, marks, topicWords, wordsOf } from '../../src/lib/courseWords.mjs';

const { list } = JSON.parse(readFileSync(new URL('../../public/course_index.json', import.meta.url)));
const courses = list.map(row);
const texts = Object.fromEntries(list.map((c) => [c.code, about(described(tidy(c.description)))]));
const search = (q) => findAbout(courses, texts, wordsOf(q), q);
const has = (word, text) => wordsOf(word)[0].test(text);

test('rules and prerequisites are not what a course is about, wherever they stand', () => {
    assert.equal(about('Covers trees. Prerequisite: COMP 249. NOTE: Jazz.'), 'Covers trees.');
    assert.equal(about('Prerequisite: COMP 371. This course covers virtual worlds.'), 'This course covers virtual worlds.');
    assert.equal(about('Covers trees. Students who have received credit for JAZZ 200 may not take it.'), 'Covers trees.');
    assert.equal(described('Please see UGRD Calendar'), '');
    assert.equal(described('See how films are made.'), 'See how films are made.');
});

test('no course that has a description is left out of the search', () => {
    const lost = list.filter((c) => described(tidy(c.description)).length > 200 && texts[c.code].length < 40);
    assert.deepEqual(lost.map((c) => c.code), []);
});

test('short words are whole words, long words also find longer forms', () => {
    assert.ok(!has('art', 'an article'));
    assert.ok(has('art', 'modern art'));
    assert.ok(has('robots', 'Robotics for artists'));
    assert.ok(!has('physics', 'physical'));
    assert.ok(has('ai', 'artificial intelligence'));
    assert.ok(!has('ai', 'the aim'));
    assert.ok(has('quebec', 'in Québec'));
});

test('finds courses by topic, code and a mix of words', () => {
    assert.ok(search('jazz').now.some(([c]) => c.startsWith('JAZZ')));
    assert.equal(search('comp 352').now[0][0], 'COMP 352');
    assert.equal(search('machine learning').now[0][1], 'Machine Learning');
    assert.deepEqual(search('the of'), { now: [], rest: [] });
    assert.deepEqual(search('zzqqx'), { now: [], rest: [] });
    for (const c of search('jazz').now) assert.ok(c[3] && !c[4]);
});

test('every drawer has courses, and every one can show why it is there', () => {
    for (const [id] of TOPICS) {
        const words = topicWords(id);
        const { now } = findAbout(courses, texts, words);
        assert.ok(now.length >= 4, `${id} ${now.length}`);
        for (const [code, title] of now) assert.ok(title.search(words[0]) >= 0 || marks(texts[code], words).some(([, hit]) => hit), `${id} ${code}`);
    }
});

test('marking words never changes the text', () => {
    for (const c of list) { const text = described(tidy(c.description)); assert.equal(marks(text, wordsOf('music design')).map(([p]) => p).join(''), text, c.code); }
});
