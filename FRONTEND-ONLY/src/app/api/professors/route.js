import { NextResponse } from 'next/server';
import { getProfessor, searchProfessors } from '@/lib/rmpServer';

const answer = (body) => NextResponse.json(body, { headers: { 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' } });

/** ?q=name lists Concordia professors. ?id=103439 gives one of them with every rating. */
export async function GET(req) {
    const params = new URL(req.url).searchParams;
    const q = (params.get('q') ?? '').trim().slice(0, 60);
    const id = params.get('id') ?? '';
    try {
        if (/^\d{1,9}$/.test(id)) {
            const professor = await getProfessor(id);
            return professor ? answer({ professor }) : NextResponse.json({ error: 'Not found' }, { status: 404 });
        }
        if (q.length < 2) return NextResponse.json({ error: 'Type at least two letters' }, { status: 400 });
        return answer({ professors: await searchProfessors(q) });
    } catch (err) {
        console.error('RateMyProfessors did not answer:', err.message);
        return NextResponse.json({ error: 'RateMyProfessors did not answer' }, { status: 502 });
    }
}
