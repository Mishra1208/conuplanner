import { NextResponse } from 'next/server';
import { currentTerm } from '@/lib/terms.mjs';
import { fetchSeats } from '../../../../scraper/concordiaHttp.mjs';

// Reuse recent results so repeat searches cost nothing.
const CACHE_MS = 60 * 1000;
const CACHE_LIMIT = 500;
const cache = new Map();

async function getSeats(term, subject, number) {
    const key = `${term} ${subject} ${number}`;
    const hit = cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_MS) return hit;
    const entry = { data: await fetchSeats(term, subject, number), at: Date.now() };
    if (cache.size >= CACHE_LIMIT) cache.clear();
    cache.set(key, entry);
    return entry;
}

export async function POST(req) {
    try {
        const body = await req.json();
        const { subject = 'COMP', number = '248', term = currentTerm().code } = body;

        // Validate inputs to prevent command injection (clean inputs)
        if (!/^[A-Z]{3,4}$/.test(subject) || !/^\d{3,4}[A-Z]?$/.test(number) || !/^\d{4}$/.test(term)) {
            return NextResponse.json({ error: 'Invalid input format' }, { status: 400 });
        }

        console.log(`Starting scraper for ${subject} ${number}...`);

        try {
            const { data, at } = await getSeats(term, subject, number);

            return NextResponse.json({
                success: true,
                data: data,
                timestamp: new Date(at).toISOString()
            });

        } catch (scraperError) {
            console.error('Scraper Execution Failed:', scraperError);
            return NextResponse.json({ error: 'Scraper failed to run', details: scraperError.message }, { status: 500 });
        }

    } catch (error) {
        console.error('API Error:', error);
        return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
    }
}
