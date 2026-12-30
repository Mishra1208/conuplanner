// The planner's list. Each item: { subject, catalogue, title, credits, term }, where term is a season or '' when it has no place yet.
export const SEASONS = ['Fall', 'Winter', 'Summer'];

const text = (v) => String(v ?? '').trim();
export const seasonOf = (term) => SEASONS.find((s) => text(term).toLowerCase().includes(s.toLowerCase())) ?? '';
export const codeOf = (c) => `${text(c.subject)} ${text(c.catalogue)}`.toUpperCase();
export const keyOf = (c) => `${codeOf(c)} ${seasonOf(c.term)}`.trim();

/** Keeps real courses, once for each term, and only the fields the planner needs: an account has little room. */
export function clean(list) {
    const kept = new Map();
    for (const c of Array.isArray(list) ? list : []) {
        if (!text(c?.subject) || !text(c?.catalogue) || kept.has(keyOf(c))) continue;
        const [subject, catalogue] = codeOf(c).split(' ');
        kept.set(keyOf(c), { subject, catalogue, title: text(c.title), credits: Number.parseFloat(c.credits) || 0, term: seasonOf(c.term) });
    }
    return [...kept.values()];
}

/** What to show when an account is opened on a device. `mine`: the list on the device is the last one that this account saved. */
export function open({ device, account, mine, others }) {
    if (others) return clean(account); // it belongs to someone else who used this device
    return clean(mine ? account : [...account, ...device]);
}

/** Moves a course to a term. If it is already there, the two become one. */
export const move = (list, key, term) => clean(list.map((c) => (keyOf(c) === key ? { ...c, term } : c)));
