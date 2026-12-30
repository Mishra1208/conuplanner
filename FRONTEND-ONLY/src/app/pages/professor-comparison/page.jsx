import Compare from './Compare';

const title = 'Compare professors | ConU Planner';
const description = 'Compare Concordia professors side by side, in the same course, with ratings from RateMyProfessors.';
const url = 'https://conuplanner.com/pages/professor-comparison';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

export default async function ComparePage({ searchParams }) {
    const { ids, course } = await searchParams;
    const list = [...new Set(String(ids ?? '').split(',').filter((id) => /^\d{1,9}$/.test(id)))].slice(0, 3).map(Number);
    return (
        <div className="professors min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{'.professors, .professors :is(h1, h2, h3) { font-family: var(--font-jakarta), sans-serif; }'}</style>
            <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:pt-14">
                <header className="text-center"><h1 className="text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-8xl">Whose class will you <span className="text-burgundy dark:text-[#e0687f]">pick?</span></h1></header>
                <Compare ids={list} startCourse={String(course ?? '').replace('-', ' ').toUpperCase()} />
            </div>
        </div>
    );
}
