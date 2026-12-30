import PlannerBoard from './PlannerBoard';

const title = 'Course planner | ConU Planner';
const description = 'Put your Concordia courses in fall, winter and summer, see the credits for each term, and download the plan for Excel.';
const url = 'https://conuplanner.com/pages/planner';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

export default function PlannerPage() {
    return <PlannerBoard />;
}
