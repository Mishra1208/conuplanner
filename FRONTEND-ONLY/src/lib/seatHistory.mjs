// Pure rules for seat history: how status changes are recorded and summed up.
// Used by the checker (scripts/seat-alerts) and by /api/seat-history.
//
// One course looks like this:
//   { since, sections: { [classNbr]: { since, status, changes: [[isoTime, status], ...] } } }

const MAX_CHANGES = 200;
const DAY_MS = 24 * 60 * 60 * 1000;
const STATUSES = ['Open', 'Waitlist', 'Closed'];

export const historyId = (term, subject, number) => `${term}_${subject}_${number}`;

/**
 * Adds the live statuses to a course's history.
 * Returns the new history, or null when nothing changed (so nothing needs saving).
 */
export function recordStatuses(history, sections, now = new Date()) {
    const at = now.toISOString();
    const next = history ?? { since: at, sections: {} };
    const updated = {};
    for (const { classNbr, status } of sections) {
        if (!STATUSES.includes(status)) continue;
        const known = next.sections[classNbr];
        if (!known) {
            updated[classNbr] = { since: at, status, changes: [] };
        } else if (known.status !== status) {
            updated[classNbr] = { ...known, status, changes: [...known.changes, [at, status]].slice(-MAX_CHANGES) };
        }
    }
    if (Object.keys(updated).length === 0) return null;
    return { ...next, sections: { ...next.sections, ...updated } };
}

/** Sums up one section: how often it opened, and how long it last stayed open. */
export function summariseSection({ since, changes }, now = new Date()) {
    const openings = changes
        .map(([at, status], i) => ({ at, status, endedAt: changes[i + 1]?.[0] ?? null }))
        .filter((change) => change.status === 'Open');
    const last = openings.at(-1);
    return {
        since,
        openings: openings.length,
        openingsLastWeek: openings.filter(({ at }) => now - new Date(at) <= 7 * DAY_MS).length,
        lastOpenedAt: last?.at ?? null,
        // null while it is still open
        lastOpenMinutes: last?.endedAt ? Math.round((new Date(last.endedAt) - new Date(last.at)) / 60000) : null,
    };
}

const formatDay = (iso) => new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto', month: 'short', day: 'numeric',
}).format(new Date(iso));

function formatDuration(minutes) {
    if (minutes < 60) return `${Math.max(minutes, 10)} min`; // seats are checked every 10 minutes
    if (minutes < 48 * 60) return `${Math.round(minutes / 60)} h`;
    return `${Math.round(minutes / (24 * 60))} days`;
}

/** One plain sentence for students. States only what was seen, never a prediction. */
export function describeSummary({ since, openings, openingsLastWeek, lastOpenedAt, lastOpenMinutes }, now = new Date()) {
    if (openings === 0) return `Hasn't reopened since we started tracking it on ${formatDay(since)}`;
    const times = (n) => (n === 1 ? 'once' : `${n} times`);
    const trackedAWeek = now - new Date(since) >= 7 * DAY_MS;
    const count = trackedAWeek && openingsLastWeek > 0
        ? `Opened ${times(openingsLastWeek)} in the last 7 days`
        : `Opened ${times(openings)} since ${formatDay(since)}`;
    const length = lastOpenMinutes === null ? '' : `, for about ${formatDuration(lastOpenMinutes)}`;
    return `${count}. Last opened ${formatDay(lastOpenedAt)}${length}`;
}
