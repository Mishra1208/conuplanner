import { notFound, redirect } from 'next/navigation';
import { getVisitor } from '@/lib/owner.mjs';
import TestingDashboard from './TestingDashboard';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Seat test', robots: { index: false, follow: false } };

/** Private results of the seat test. Not linked anywhere; the data is protected in /api/testing too. */
export default async function TestingPage() {
    const visitor = await getVisitor();
    if (visitor === 'signed-out') redirect('/sign-in?redirect_url=/testing');
    if (visitor !== 'owner') notFound();
    return <TestingDashboard />;
}
