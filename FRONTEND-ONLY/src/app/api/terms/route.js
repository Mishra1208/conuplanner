import { NextResponse } from 'next/server';
import { TERMS } from '@/lib/terms.mjs';
import { loadTerms } from '../../../../scraper/concordiaTerms.mjs';

export const dynamic = 'force-dynamic';

/** GET /api/terms: Concordia's current terms. Shared by all visitors for 6 hours, or 5 minutes if Concordia did not answer. */
export async function GET() {
    const fresh = await loadTerms();
    return NextResponse.json({ terms: TERMS }, { headers: { 'Cache-Control': `public, s-maxage=${fresh ? 21600 : 300}, stale-while-revalidate=86400` } });
}
