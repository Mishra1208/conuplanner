import { Suspense } from 'react';
import PrereqTree from './PrereqTree';

const title = 'Prerequisite tree | ConU Planner';
const description = 'Pick a Concordia course to see every course that comes first, and every course it opens.';
const url = 'https://conuplanner.com/pages/tree';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

export default function TreePage() {
    return <Suspense fallback={<div className="min-h-screen bg-white dark:bg-black" />}><PrereqTree /></Suspense>;
}
