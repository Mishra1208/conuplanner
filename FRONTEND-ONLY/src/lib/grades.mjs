// Past grades that students shared. One upload is one class: how many students got each grade.

export const GRADES = ['A+', 'A', 'A-', 'B+', 'B', 'B-', 'C+', 'C', 'C-', 'D+', 'D', 'D-', 'F'];
const POINTS = [4.3, 4, 3.7, 3.3, 3, 2.7, 2.3, 2, 1.7, 1.3, 1, 0.7, 0];
const FAILS = ['F', 'FNS', 'R']; // all shown as F
export const FEW = 30; // below this, a course is not compared with others

const sum = (list) => list.reduce((a, b) => a + b, 0);
export const add = (a, b) => a.map((n, i) => n + b[i]);
const read = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.round(n) : 0; };

/** The same class is often uploaded again after a few late grades. Two sections of a course differ far more than that. */
function sameClass(a, b) {
    const apart = sum(a.map((n, i) => Math.abs(n - b[i])));
    return apart <= Math.max(sum(a), sum(b)) * 0.1;
}

const when = (term) => { const [, season, year] = /(Winter|Summer|Fall).*?(\d{4})/.exec(term) ?? []; return Number(year ?? 0) * 3 + ['Winter', 'Summer', 'Fall'].indexOf(season); };

/** Rows of the sheet, oldest first, into [code, [[term, number of classes, grades], ...newest first]]. Each class counts once, with its latest grades. */
export function byCourse(rows) {
    const courses = new Map();
    for (const row of rows) {
        const code = String(row?.Course ?? '').trim().toUpperCase();
        const term = String(row?.Term ?? '').trim();
        const grades = GRADES.map((g) => (g === 'F' ? sum(FAILS.map((f) => read(row[f]))) : read(row[g])));
        if (!/^[A-Z]{3,4} \d{3,4}[A-Z]?$/.test(code) || !when(term) || sum(grades) === 0) continue; // no grades yet
        const terms = courses.get(code) ?? courses.set(code, new Map()).get(code);
        const classes = terms.get(term) ?? terms.set(term, []).get(term);
        const at = classes.findIndex((known) => sameClass(known, grades));
        if (at < 0) classes.push(grades);
        else classes[at] = grades;
    }
    return [...courses].map(([code, terms]) => [code, [...terms].map(([term, classes]) => [term, classes.length, classes.reduce(add)]).sort((a, b) => when(b[0]) - when(a[0]))])
        .sort((a, b) => a[0].localeCompare(b[0], 'en', { numeric: true }));
}

/** Numbers for one set of grades. `average` is on Concordia's 4.3 scale. */
export function describe(grades) {
    const total = sum(grades);
    const average = total ? sum(grades.map((n, i) => n * POINTS[i])) / total : 0;
    return { total, average, passed: total ? ((total - grades[12]) / total) * 100 : 0, letter: GRADES[POINTS.reduce((best, p, i) => (Math.abs(p - average) < Math.abs(POINTS[best] - average) ? i : best), 0)] };
}

/** A crowd of at most 100 students with the same grades. Counting from the A+ end, it always agrees with the rounded percentage. */
export function crowd(grades) {
    const total = sum(grades);
    if (total <= 100) return grades;
    let seen = 0;
    let placed = 0;
    return grades.map((n) => {
        seen += n;
        const upTo = Math.round((seen / total) * 100);
        const here = upTo - placed;
        placed = upTo;
        return here;
    });
}
