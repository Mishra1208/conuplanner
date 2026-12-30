import { allCourses } from '@/lib/courseFile.mjs';
import { row, tidy } from '@/lib/courseSearch.mjs';
import { SETS, about, described, findAbout, topicWords } from '@/lib/courseWords.mjs';
import { FACULTIES } from '@/data/subjects.mjs';
import TopicSearch from './TopicSearch';

const title = 'Concordia course descriptions | ConU Planner';
const description = 'Every Concordia course with its description. Type what you want to learn, like machine learning, bridges or jazz, and see the courses that cover it.';
const url = 'https://conuplanner.com/pages/courses/descriptions';

export const dynamic = 'force-static'; // the course file is read once, when the site is built
export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

const names = Object.fromEntries(FACULTIES.flatMap((f) => f.subjects.map(([code, name]) => [code, name])));

export default async function CourseTopicsPage() {
    const all = await allCourses();
    const courses = all.map(row);
    const texts = Object.fromEntries(all.map((c) => [c.code, about(described(tidy(c.description)))]));
    const sets = SETS.map(([name, drawers]) => ({ name, topics: drawers.map(([id, label]) => ({ id, name: label, count: Object.values(findAbout(courses, texts, topicWords(id))).flat().length })) }));
    return <TopicSearch sets={sets} names={names} total={all.length} />;
}
