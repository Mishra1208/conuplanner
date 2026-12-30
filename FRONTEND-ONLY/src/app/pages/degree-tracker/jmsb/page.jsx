import Pathfinder from '../pathfinder/Pathfinder';

const title = 'Plan your John Molson degree | ConU Planner';
const description = 'Every term of your John Molson program at Concordia, checked against the 2026-2027 calendar.';
const url = 'https://conuplanner.com/pages/degree-tracker/jmsb';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

export default function JmsbPathfinder() {
    return <Pathfinder faculty="jmsb" />;
}
