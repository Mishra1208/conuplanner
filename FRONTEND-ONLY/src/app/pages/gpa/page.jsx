import Calculator from './Calculator';

const title = 'GPA calculator | ConU Planner';
const description = 'Work out your Concordia GPA on the 4.3 scale, for one term or for your whole degree, and see the grades you need for your goal.';
const url = 'https://conuplanner.com/pages/gpa';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

export default function GpaPage() {
    return (
        <div className="gpa min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{'.gpa, .gpa :is(h1, h2) { font-family: var(--font-jakarta), sans-serif; }'}</style>
            <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:pt-14">
                <header className="text-center"><h1 className="text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-8xl">Ride your GPA <span className="text-burgundy dark:text-[#e0687f]">up.</span></h1></header>
                <Calculator />
            </div>
        </div>
    );
}
