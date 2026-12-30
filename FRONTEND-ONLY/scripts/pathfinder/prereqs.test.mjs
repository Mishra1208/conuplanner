import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import CHECKED from '../../src/lib/pathfinder/courses.mjs';
import { allPassed, CLEAR, MORE, opens, prereqTable, readRule, UNCLEAR, wayTo } from '../../src/lib/prereqs.mjs';
import { rowsOf } from '../../src/lib/metro.mjs';

const { list } = JSON.parse(readFileSync(new URL('../../public/course_index.json', import.meta.url)));
const table = prereqTable(list, CHECKED);
const codesOf = (groups) => groups.flat();

test('rules are read, and unclear ones are never guessed', () => {
    for (const [text, need, also, state] of [
        ['Prerequisite: COEN 243 or MECH 215 or MIAE 215', [['COEN 243', 'MECH 215', 'MIAE 215']], [], CLEAR],
        ['Prerequisite: ELEC 273 or 275; ENGR 290.', [['ELEC 273', 'ELEC 275'], ['ENGR 290']], [], CLEAR],
        ['Prerequisite: BLDG 6611 previously or concurrently.', [], [['BLDG 6611']], CLEAR],
        ['Never Taken: COMP451, SOEN 363Prerequisite: COMP 232 or COEN 231; COMP 352 or COEN 352.', [['COMP 232', 'COEN 231'], ['COMP 352', 'COEN 352']], [], CLEAR],
        ['Never Taken: BLDG492 You must complete 1 of the following rules   Course Prerequisite: BLDG341, CIVI341', [['BLDG 341', 'CIVI 341']], [], CLEAR],
        ['Prerequisite: SOCI203 or equivalent, plus a minimum 3 credits of 200-level SOCI courses.', [['SOCI 203']], [], MORE],
        ['The following course must be completed previously: ENCS 282. The following courses must be completed previously or concurrently: CIVI 361; BCEE 344', [['ENCS 282']], [['CIVI 361'], ['BCEE 344']], CLEAR],
        ['Prerequisite: permission of the Department.', [], [], MORE],
        ['Prerequisite: FMST 201, 202 or 203 and FMST 211', [['FMST 201'], ['FMST 202'], ['FMST 203'], ['FMST 211']], [], UNCLEAR],
        ['', [], [], CLEAR],
    ]) assert.deepEqual(readRule(text, 'XXXX 999'), [need, also, state], text);
});

test('most rules are read, and they agree with the ones checked by hand', () => {
    let same = 0;
    let differ = 0;
    const shape = (g) => JSON.stringify(g.map((x) => [...x].sort().join()).sort());
    for (const c of list) {
        const code = `${c.subject} ${c.catalogue}`;
        const known = CHECKED[code];
        if (!known || !c.prereq?.trim()) continue;
        const read = readRule(c.prereq, code);
        if (read[2] === UNCLEAR) continue;
        if (shape(read[0]) === shape(known.p ?? []) && shape(read[1]) === shape(known.q ?? [])) same += 1; else differ += 1;
    }
    assert.ok(same / (same + differ) > 0.8, `${same} same, ${differ} differ`); // the rest: Concordia's file is older than the calendar
});

test('the way to COMP 352', () => {
    const way = wayTo(table, 'COMP 352');
    assert.deepEqual(way.stops.map((s) => s.key).sort(), ['COMP 232', 'COMP 248', 'COMP 249', 'COMP 352', 'MATH 203', 'MATH 204', 'MATH 205']);
    assert.ok(way.lines.find((l) => l.from === 'COMP 232' && l.to === 'COMP 352').same);
    assert.deepEqual([...allPassed(way, new Set(['COMP 249']))].sort(), ['COMP 248', 'COMP 249', 'MATH 203', 'MATH 204', 'MATH 205']);
    const found = new Map(opens(table, 'COMP 352').map((o) => [o[0], o]));
    assert.equal(found.get('COMP 346')[1], 'needs');
    assert.deepEqual(found.get('COMP 346')[2], [['COMP 228', 'SOEN 228']]);
});

test('every map can be drawn: no loops, and each line goes down', () => {
    for (const code of Object.keys(table)) {
        const way = wayTo(table, code);
        for (const perRow of [2, 5]) {
            const { slots, rowOf } = rowsOf(way, perRow);
            assert.equal(slots.at(-1).filter((s) => s.stop).length, 1, code);
            assert.ok(slots.every((row) => row.filter((s) => s.stop).length <= perRow), code);
            for (const l of way.lines) assert.ok(rowOf.get(l.from) < rowOf.get(l.to), `${code}: ${l.from} > ${l.to}`);
        }
        const direct = codesOf([...(table[code][0] ?? []), ...table[code][1]]);
        if (table[code][2] !== UNCLEAR) for (const c of direct) if (c !== code) assert.ok(way.stops.some((s) => s.group.includes(c)), `${code} needs ${c}`);
    }
});
