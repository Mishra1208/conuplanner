import { FACULTIES } from '@/lib/pathfinder/faculties.mjs';
import { PROGRAMS, getProgram } from '@/lib/pathfinder/programs.mjs';
import Start from './Start';

const title = 'Degree Pathfinder | ConU Planner';
const description = 'Pick your Gina Cody or John Molson program and get every term of your Concordia degree, checked against the 2026-2027 calendar.';
const url = 'https://conuplanner.com/pages/degree-tracker';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

const SCHOOLS = [['gina', 'Gina Cody', 'Engineering and computer science', 'gina-cody'], ['jmsb', 'John Molson', 'Business', 'jmsb']];
const STEPS = [
    ['Pick your program', 'It is on your offer letter, with your number of credits.'],
    ['Say where you are', 'Add the courses you passed or were exempted from. If you open your offer letter here, it is read on your device and never uploaded.'],
    ['Get every term', 'Each course comes after the ones it needs. Move courses, choose your electives, and download the plan as a PDF.'],
];

export default function DegreePathfinderPage() {
    const faculties = SCHOOLS.map(([id, name, about, path]) => ({
        id, name, about, href: `/pages/degree-tracker/${path}`, draft: FACULTIES[id].draft, store: FACULTIES[id].store,
        sections: FACULTIES[id].sections.map(([heading, ids]) => [heading, ids.map((key) => {
            const p = key === 'aero' ? PROGRAMS.find((x) => x.id.startsWith('aero-')) : getProgram(key);
            return { id: key, name: `${p.name.replace('Computer Science: ', '')}${p.option === 'Honours' ? ', Honours' : ''}`, degree: p.degree, credits: p.credits };
        })]),
    }));
    return (
        <div className="pathfinder-start min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{'.pathfinder-start, .pathfinder-start :is(h1, h2, h3) { font-family: var(--font-jakarta), sans-serif; }'}</style>
            <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:pt-14">
                <header className="text-center"><h1 className="text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-8xl">Every term, up to your <span className="text-burgundy dark:text-[#e0687f]">degree.</span></h1></header>
                <Start faculties={faculties} />
                <section className="mt-16">
                    <h2 className="border-b-[3px] border-burgundy pb-4 text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">How it works</h2>
                    <ol className="divide-y divide-slate-200 dark:divide-white/10">
                        {STEPS.map(([name, text], i) => <li key={name} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 gap-y-1 px-2 py-5 md:grid-cols-[2.5rem_16rem_minmax(0,1fr)]"><span className="text-xl font-extrabold tabular-nums text-burgundy dark:text-[#e0687f]">{i + 1}</span><h3 className="text-xl font-extrabold tracking-tight">{name}</h3><p className="leading-relaxed text-slate-600 dark:text-slate-400 max-md:col-start-2">{text}</p></li>)}
                    </ol>
                    <p className="mt-5 max-w-[68ch] px-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">Plans follow the 2026-2027 undergraduate calendar. This is not official advice, so check with your advisor before you register.</p>
                </section>
            </div>
        </div>
    );
}
