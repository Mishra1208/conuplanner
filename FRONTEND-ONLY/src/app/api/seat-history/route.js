import { NextResponse } from 'next/server';
import { historyId, summariseSection } from '@/lib/seatHistory.mjs';
import { getDatabase } from '@/lib/database.mjs';

// History changes at most every 10 minutes, so reuse answers and save database reads.
const CACHE_MS = 5 * 60 * 1000;
const CACHE_LIMIT = 500;
const cache = new Map();

/** GET /api/seat-history?term=2264&subject=ENGR&number=213 */
export async function GET(req) {
    const params = req.nextUrl.searchParams;
    const [term, subject, number] = ['term', 'subject', 'number'].map((name) => params.get(name) ?? '');
    if (!/^\d{4}$/.test(term) || !/^[A-Z]{3,4}$/.test(subject) || !/^\d{3,4}[A-Z]?$/.test(number)) {
        return NextResponse.json({ error: 'Invalid input format' }, { status: 400 });
    }

    try {
        const id = historyId(term, subject, number);
        let hit = cache.get(id);
        if (!hit || Date.now() - hit.at > CACHE_MS) {
            const history = await (await getDatabase()).getHistory(id);
            const sections = Object.entries(history?.sections ?? {}).map(([nbr, section]) => [nbr, summariseSection(section)]);
            hit = { at: Date.now(), sections: Object.fromEntries(sections) };
            if (cache.size >= CACHE_LIMIT) cache.clear();
            cache.set(id, hit);
        }
        return NextResponse.json({ sections: hit.sections });
    } catch (error) {
        console.error('Seat history error:', error);
        return NextResponse.json({ error: 'Seat history is unavailable' }, { status: 500 });
    }
}
