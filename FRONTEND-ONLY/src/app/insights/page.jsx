import { getGradeData } from '@/lib/data-source';
import { byCourse } from '@/lib/grades.mjs';
import GradeBrowser from './GradeBrowser';

const title = 'Past grades by course | ConU Planner';
const description = 'See the grades Concordia students got in past classes: the average, how many passed, and how many got the grade you want.';
const url = 'https://conuplanner.com/insights';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

export default async function InsightsPage() {
    return <GradeBrowser data={byCourse((await getGradeData()) ?? [])} />;
}
