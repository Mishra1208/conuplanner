const title = 'Seat Finder | ConU Planner';
const description = 'See which Concordia classes are open, how many people are waiting, and which seats are reserved. Get an email when a full class opens.';
const url = 'https://conuplanner.com/pages/seat-finder';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

export default function SeatFinderLayout({ children }) {
    return children;
}
