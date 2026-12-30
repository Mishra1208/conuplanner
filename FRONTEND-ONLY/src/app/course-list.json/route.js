import { allCourses } from '@/lib/courseFile.mjs';
import { row } from '@/lib/courseSearch.mjs';

// Made once, when the site is built, from the full course file: the small list behind every course search.
export const dynamic = 'force-static';

export async function GET() {
    return Response.json((await allCourses()).map(row));
}
