import { FACULTIES } from '@/data/subjects.mjs';
// Counted from public/course_index.json. The tests say when it is out of date.
import counts from '@/data/courseCounts.json';
import CourseBrowser from './CourseBrowser';

const { total, subjects } = counts;
const title = 'Concordia courses | ConU Planner';
const description = 'Every Concordia course by subject: what it covers, what you need first, when it is usually offered and what it unlocks.';
const url = 'https://conuplanner.com/pages/courses';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

// A subject with no course in recent schedules has no book.
const faculties = FACULTIES.map((f) => ({ ...f, subjects: f.subjects.filter(([code]) => subjects[code]).map(([code, name, short = name]) => ({ code, name, short, count: subjects[code] })) }));

export default function CoursesPage() {
    return <CourseBrowser faculties={faculties} total={Math.floor(total / 100) * 100} />;
}
