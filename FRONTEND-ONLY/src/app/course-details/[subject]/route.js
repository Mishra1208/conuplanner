import { allCourses } from '@/lib/courseFile.mjs';
import { tidy } from '@/lib/courseSearch.mjs';
import { described } from '@/lib/courseWords.mjs';

// One small file for each subject, made when the site is built: { "352": [description, prerequisites, equivalents] }.
export const dynamic = 'force-static';
export const dynamicParams = false;

export async function generateStaticParams() {
    return [...new Set((await allCourses()).map((c) => c.subject))].map((subject) => ({ subject }));
}

export async function GET(_, { params }) {
    const { subject } = await params;
    const own = (await allCourses()).filter((c) => c.subject === subject);
    return Response.json(Object.fromEntries(own.map((c) => [c.catalogue, [described(tidy(c.description)), tidy(c.prereq), tidy(c.equivalent)]])));
}
