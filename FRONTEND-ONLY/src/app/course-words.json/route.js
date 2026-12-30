import { allCourses } from '@/lib/courseFile.mjs';
import { tidy } from '@/lib/courseSearch.mjs';
import { described } from '@/lib/courseWords.mjs';

// Made once, when the site is built: every description, for the page that lists them all.
export const dynamic = 'force-static';

export async function GET() {
    return Response.json(Object.fromEntries((await allCourses()).map((c) => [c.code, described(tidy(c.description))]).filter(([, text]) => text)));
}
