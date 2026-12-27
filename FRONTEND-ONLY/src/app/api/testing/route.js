import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/database.mjs';
import { getVisitor } from '@/lib/owner.mjs';
import { summariseSection } from '@/lib/seatHistory.mjs';
import { daysSince, trackingId } from '@/lib/seatTracking.mjs';

const PRIVATE = { headers: { 'Cache-Control': 'private, no-store' } };

async function overview(db) {
    const state = await db.getTracking('state');
    if (!state) return { started: false };
    const detail = await db.getTracking(`detail_${state.term}`);
    const searches = Object.values(state.searches).filter((s) => s.classes > 0);
    return {
        started: true,
        days: daysSince(state.startedAt),
        lastRun: state.lastRun,
        coverage: {
            classes: searches.reduce((sum, s) => sum + s.classes, 0),
            courses: searches.reduce((sum, s) => sum + s.courses, 0),
            oldest: searches.length ? Math.min(...searches.map((s) => s.at)) : null,
        },
        official: { tries: state.official?.tries ?? 0, answers: state.official?.answers ?? 0, version: state.official?.version ?? null },
        sections: Object.entries(detail?.sections ?? {}).map(([key, values]) => {
            const [course, classNbr] = key.split('|');
            return { course, classNbr, ...values };
        }),
    };
}

/** The numbers from the daily look at a class. */
function daily(info) {
    if (!info) return undefined;
    const [, enrolled, cap, waitlisted, waitCap] = info.numbers.at(-1);
    return { at: info.at, enrolled, cap, waitlisted, waitCap };
}

/** One line per class, for every course. */
async function everyClass(db) {
    const state = await db.getTracking('state');
    const keys = Object.keys(state?.searches ?? {}).filter((key) => state.searches[key].classes > 0);
    const detail = await db.getTracking(`detail_${state?.term}`);
    const saved = await db.getManyTracking(keys.map((key) => trackingId(state.term, key)));
    return keys.flatMap((key) => Object.entries(saved[trackingId(state.term, key)]?.courses ?? {})
        .flatMap(([number, history]) => Object.entries(history.sections).map(([classNbr, section]) => {
            const { since, openings, lastOpenedAt } = summariseSection(section);
            const course = `${key.split(' ')[0]} ${number}`;
            const test = detail?.sections[`${course}|${classNbr}`];
            const info = saved[trackingId(state.term, key)].info?.[classNbr];
            const [counts] = [
                test && { ...test, at: detail.countsAt },
                detail?.followed?.counts[`${course}|${classNbr}`],
                saved[trackingId(state.term, key)].counts?.[classNbr],
                daily(info),
            ].filter(Boolean).sort((x, y) => y.at - x.at); // the newest
            return {
                course, classNbr, status: section.status, since, openings, lastOpenedAt: lastOpenedAt ?? '',
                enrolled: counts?.enrolled ?? '', totalSeats: counts?.cap ?? '', waitlisted: counts?.waitlisted ?? '', waitlistSeats: counts?.waitCap ?? '',
                numbersFrom: counts ? new Date(counts.at).toISOString() : '',
                // The numbers above are for all courses that share the class.
                sharedWith: info?.shared.filter((s) => s.classNbr !== classNbr).map((s) => s.course).join(', ') ?? '',
                classNote: info?.note ?? '',
                noteFrom: info ? new Date(info.at).toISOString() : '',
            };
        })));
}

/** Private. ?day=2026-12-26 one day's log, ?part=classes every class, nothing for the overview. */
export async function GET(req) {
    const params = req.nextUrl.searchParams;
    const day = params.get('day');
    try {
        if (await getVisitor() !== 'owner') return NextResponse.json({ error: 'Not found' }, { status: 404 });
        if (day && !/^\d{4}-\d{2}-\d{2}$/.test(day)) return NextResponse.json({ error: 'Invalid day' }, { status: 400 });
        const db = await getDatabase();
        if (day) return NextResponse.json((await db.getTracking(`log_${day}`)) ?? { changes: [], messages: [] }, PRIVATE);
        if (params.get('part') === 'classes') return NextResponse.json(await everyClass(db), PRIVATE);
        return NextResponse.json(await overview(db), PRIVATE);
    } catch (error) {
        console.error('Testing page error:', error);
        return NextResponse.json({ error: 'The test data is unavailable' }, { status: 500 });
    }
}
