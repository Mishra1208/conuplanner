import Pathfinder from '../pathfinder/Pathfinder';

const title = 'Plan your Gina Cody degree | ConU Planner';
const description = 'Every term of your Gina Cody program at Concordia, checked against the 2026-2027 calendar.';
const url = 'https://conuplanner.com/pages/degree-tracker/gina-cody';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

export default function GinaCodyPathfinder() {
    return <Pathfinder faculty="gina" />;
}
