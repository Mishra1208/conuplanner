import ReviewWall from './ReviewWall';

const title = 'Student reviews | ConU Planner';
const description = 'What Concordia students say about ConU Planner. Read their reviews or add your own.';
const url = 'https://conuplanner.com/reviews';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

export default function ReviewsPage() {
    return (
        <div className="reviews min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{'.reviews, .reviews :is(h1, h2) { font-family: var(--font-jakarta), sans-serif; }'}</style>
            <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:pt-14">
                <header className="text-center"><h1 className="text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-8xl">Hear it from <span className="text-burgundy dark:text-[#e0687f]">students.</span></h1></header>
                <ReviewWall />
            </div>
        </div>
    );
}
