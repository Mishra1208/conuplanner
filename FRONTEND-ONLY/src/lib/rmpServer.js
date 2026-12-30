// Reads RateMyProfessors, for Concordia only. Answers are kept for a day, so that we ask as little as possible.
const SCHOOLS = ['School-1422', 'School-18443'].map((s) => btoa(s));
const DAY = 86400;

const ask = async (query, variables) => {
    const res = await fetch('https://www.ratemyprofessors.com/graphql', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Basic dGVzdDp0ZXN0' }, body: JSON.stringify({ query, variables }), next: { revalidate: DAY }, signal: AbortSignal.timeout(12000) });
    if (!res.ok) throw new Error(`RateMyProfessors answered ${res.status}`);
    return (await res.json()).data;
};
const BASE = 'legacyId firstName lastName department avgRating avgDifficulty numRatings wouldTakeAgainPercent school { id }';
const short = (t) => ({ id: t.legacyId, name: `${t.firstName} ${t.lastName}`.replace(/\s+/g, ' ').trim(), department: t.department ?? '', count: t.numRatings, quality: t.avgRating, difficulty: t.avgDifficulty, again: t.wouldTakeAgainPercent >= 0 ? t.wouldTakeAgainPercent : null });

const simple = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

export async function searchProfessors(text) {
    const found = await Promise.all(SCHOOLS.map((school) => ask(`query($text: String!, $school: ID!) { newSearch { teachers(query: { text: $text, schoolID: $school }, first: 20) { edges { node { ${BASE} } } } } }`, { text, school })));
    const all = found.flatMap((d) => d?.newSearch?.teachers?.edges ?? []).map((e) => e.node).filter((t) => SCHOOLS.includes(t.school?.id)).map(short);
    const words = simple(text).split(/\s+/).filter(Boolean);
    const fits = (p) => words.every((w) => simple(p.name).split(/[\s-]+/).some((n) => n.startsWith(w)));
    return all.map((p) => [fits(p), p]).sort((a, b) => b[0] - a[0] || b[1].count - a[1].count).map(([, p]) => p).slice(0, 8);
}

export async function getProfessor(id) {
    const t = (await ask(`query($id: ID!) { node(id: $id) { ... on Teacher { ${BASE} ratings(first: 1000) { edges { node { class date helpfulRating clarityRating difficultyRating wouldTakeAgain } } } } } }`, { id: btoa(`Teacher-${id}`) }))?.node;
    if (!t || !SCHOOLS.includes(t.school?.id)) return null;
    return { ...short(t), ratings: t.ratings.edges.map(({ node: r }) => [r.class ?? '', String(r.date).slice(0, 10), (r.helpfulRating + r.clarityRating) / 2, r.difficultyRating, r.wouldTakeAgain ?? null]) };
}
