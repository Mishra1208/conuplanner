import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/database.mjs';
import { courseFacts, documentsFor, searchesFor } from '@/lib/seatFacts.mjs';
import { isTermOpen, termLabel } from '@/lib/terms.mjs';
import { ensureTerm } from '../../../../scraper/concordiaTerms.mjs';

// The recorder saves at most every 10 minutes, so reuse documents and save database reads.
const CACHE_MS = 5 * 60 * 1000;
const CACHE_LIMIT = 60;
const cache = new Map();

async function readAll(ids) {
    const wanted = ids.filter((id) => !(Date.now() - cache.get(id)?.at < CACHE_MS));
    if (wanted.length > 0) {
        const found = await (await getDatabase()).getManyTracking(wanted);
        if (cache.size + wanted.length > CACHE_LIMIT) cache.clear();
        for (const id of wanted) cache.set(id, { at: Date.now(), data: found[id] ?? null });
    }
    return ids.map((id) => cache.get(id)?.data ?? null);
}

/** GET /api/seat-facts?term=2264&subject=POLI&number=208. Holds no student data. */
export async function GET(req) {
    const params = req.nextUrl.searchParams;
    const [term, subject, number] = ['term', 'subject', 'number'].map((name) => params.get(name) ?? '');
    if (!/^\d{4}$/.test(term) || !/^[A-Z]{3,4}$/.test(subject) || !/^\d{3,4}[A-Z]?$/.test(number)) {
        return NextResponse.json({ error: 'Invalid input format' }, { status: 400 });
    }
    await ensureTerm(term);
    if (!isTermOpen(term)) return NextResponse.json({ classes: {} });
    try {
        const [state, detail] = await readAll(['state', `detail_${term}`]);
        if (state?.term !== term) return NextResponse.json({ classes: {} });
        const documents = (await readAll(documentsFor(term, searchesFor(subject, number, state.searches)))).filter(Boolean);
        const classes = courseFacts({ subject, number, termLabel: termLabel(term), documents, detail });
        return NextResponse.json({ classes }, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' } });
    } catch (error) {
        console.error('Seat facts error:', error);
        return NextResponse.json({ error: 'Seat details are unavailable' }, { status: 500 });
    }
}
