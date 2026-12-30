// Concordia's grade points: Undergraduate Calendar 2026-2027, section 16.1.11.
export const POINTS = { 'A+': 4.3, A: 4, 'A-': 3.7, 'B+': 3.3, B: 3, 'B-': 2.7, 'C+': 2.3, C: 2, 'C-': 1.7, 'D+': 1.3, D: 1, 'D-': 0.7, F: 0, FNS: 0, R: 0, NR: 0 };
export const BEST = 4.3;

export const amount = (v, max) => { const n = Number.parseFloat(v); return Number.isFinite(n) && n >= 0 && n <= max ? n : null; };

/** Credits times points, over credits. Only courses that have both a grade and credits count. `cap` limits what an A+ is worth. */
export function termGpa(rows, cap = BEST) {
    let credits = 0;
    let points = 0;
    for (const r of rows) {
        const c = amount(r.credits, 30);
        if (!c || !(r.grade in POINTS)) continue;
        credits += c;
        points += c * Math.min(cap, POINTS[r.grade]);
    }
    return { credits, points, gpa: credits ? points / credits : null };
}

/** The GPA so far and one term, together. */
export function together(before, term) {
    if (!before || !term.credits) return null;
    return (before.gpa * before.credits + term.points) / (before.credits + term.credits);
}

/** The term average that brings the total to `goal`: { need } or, when one term is not enough, { need: null, best }. */
export function toReach(goal, before, credits) {
    if (!credits) return null;
    const had = before ? before.gpa * before.credits : 0;
    const all = (before?.credits ?? 0) + credits;
    const need = (goal * all - had) / credits;
    if (need > BEST + 1e-9) return { need: null, best: (had + BEST * credits) / all };
    return { need: Math.max(0, Math.ceil(need * 100 - 1e-6) / 100) };
}

/** The lowest letter that is worth at least this much. */
export const letterFor = (gpa) => Object.keys(POINTS).slice(0, 13).reverse().find((g) => POINTS[g] >= gpa - 1e-9) ?? 'A+';
/** The letter nearest to an average. */
export const nearest = (gpa) => Object.keys(POINTS).slice(0, 13).reduce((best, g) => (Math.abs(POINTS[g] - gpa) < Math.abs(POINTS[best] - gpa) - 1e-9 ? g : best));
