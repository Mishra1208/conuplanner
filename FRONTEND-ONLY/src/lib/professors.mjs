// RateMyProfessors ratings, made comparable. One rating is [class as typed, date, quality, difficulty, would take again (1, 0 or null)].
export const ENOUGH = 10; // under this many ratings, an average says little

const tidy = (raw) => String(raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Students type classes by hand: COMP352, comp 352, COMP248Q, or just 352. Answers a function that gives the real course, or null when it is not clear. */
export function courseReader(raws, known) {
    const plain = (raw) => {
        const [, subject, number] = tidy(raw).match(/^([A-Z]{3,4})(\d{3,4})[A-Z]{0,2}$/) ?? [];
        const code = `${subject} ${number}`;
        return known.has(code) ? code : null;
    };
    const sure = [...new Set(raws.map(plain).filter(Boolean))];
    return (raw) => {
        const code = plain(raw);
        if (code) return code;
        // Only a number: it counts when this professor has exactly one course with that number.
        const number = tidy(raw).match(/^(\d{3,4})[A-Z]?$/)?.[1];
        const same = number ? sure.filter((c) => c.endsWith(` ${number}`)) : [];
        return same.length === 1 ? same[0] : null;
    };
}

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);

/** The averages of some ratings. `spread`: how many gave 1, 2, 3, 4 and 5. */
export function sum(ratings) {
    const answers = ratings.map((r) => r[4]).filter((a) => a !== null);
    const spread = [0, 0, 0, 0, 0];
    for (const r of ratings) spread[Math.min(5, Math.max(1, Math.round(r[2]))) - 1] += 1;
    return { count: ratings.length, quality: mean(ratings.map((r) => r[2])), difficulty: mean(ratings.map((r) => r[3]).filter((d) => d > 0)), again: answers.length ? (answers.filter((a) => a === 1).length / answers.length) * 100 : null, answers: answers.length, spread };
}

/** What to show for one professor. Without a filter these are RateMyProfessors' own averages, so that the numbers match their page. */
export function view(prof, { course = '', since = '' } = {}) {
    const own = sum(prof.ratings.filter((r) => (!course || r[5] === course) && (!since || r[1] >= since)));
    if (course || since) return own;
    return { ...own, count: prof.count, quality: prof.count ? prof.quality : null, difficulty: prof.count ? prof.difficulty : null, again: prof.again };
}

/** The courses that these professors were rated in: { code, counts, shared }, with the ones they have in common first, best covered on top. */
export function coursesOf(profs) {
    const all = new Map();
    profs.forEach((p, i) => { for (const r of p.ratings) if (r[5]) { if (!all.has(r[5])) all.set(r[5], profs.map(() => 0)); all.get(r[5])[i] += 1; } });
    const total = (counts) => counts.reduce((a, b) => a + b, 0);
    return [...all].map(([code, counts]) => ({ code, counts, shared: profs.length > 1 && counts.every((n) => n > 0) })).sort((a, b) => b.shared - a.shared || (a.shared && Math.min(...b.counts) - Math.min(...a.counts)) || total(b.counts) - total(a.counts));
}

/** The position of the clearly best value, or -1. It stays quiet when the numbers are close or rest on few ratings. */
export function best(values, counts, low, gap) {
    if (values.length < 2 || values.some((v, i) => v === null || counts[i] < ENOUGH)) return -1;
    const order = values.map((v, i) => [low ? v : -v, i]).sort((a, b) => a[0] - b[0]);
    return order[1][0] - order[0][0] >= gap - 1e-9 ? order[0][1] : -1;
}
