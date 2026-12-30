import { allCourses } from '@/lib/courseFile.mjs';
import CHECKED from '@/lib/pathfinder/courses.mjs';
import { prereqTable } from '@/lib/prereqs.mjs';

// Made once, when the site is built: what every course needs first.
export const dynamic = 'force-static';

export async function GET() {
    return Response.json(prereqTable(await allCourses(), CHECKED));
}
