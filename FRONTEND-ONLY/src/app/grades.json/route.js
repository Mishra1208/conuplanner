import { getGradeData } from '@/lib/data-source';
import { byCourse } from '@/lib/grades.mjs';

// Past grades, for Clara: { "COMP 352": [number of classes, [students with each grade]] }. Read again at most every 10 minutes.
export const revalidate = 600;

export async function GET() {
    const rows = await getGradeData();
    if (!rows) return Response.json({ error: 'The grades did not answer' }, { status: 503 });
    return Response.json(Object.fromEntries(byCourse(rows).map(([code, terms]) => [code, [terms.reduce((n, t) => n + t[1], 0), terms.map((t) => t[2]).reduce((a, b) => a.map((n, i) => n + b[i]))]])));
}
