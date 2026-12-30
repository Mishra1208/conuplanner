import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';

const title = 'Add grades | ConU Planner';
const description = 'How to share the grade table of a class you took, so other Concordia students can see it.';
export const metadata = { title, description, alternates: { canonical: 'https://conuplanner.com/insights/help' } };

const EXTENSION = 'https://chromewebstore.google.com/detail/conuplanner-ultimate/klkkheopnkioincbkkkoanbgaffenoic';
const HUB = 'https://hub.concordia.ca/students/account.html';
const STEPS = [
    ['Get our extension', 'Add the ConU Planner extension to Chrome on a computer.', null, ['Open the Chrome Web Store', EXTENSION]],
    ['Log in to My Account', 'Open your Concordia Student Hub and log in.', 'STEP 0', ['Open My Account', HUB]],
    ['Open your grades', 'In the panel on the left, open Academics and choose View My Grades.', 'STEP 2'],
    ['Choose a term', 'Press Change Term, pick a term and press Continue.', 'STEP 3'],
    ['Open the grade distribution', 'Next to your official grade, open the list and choose Grade Distribution.', 'STEP 4'],
    ['Press Sync Grades', 'The button floats at the top of the page. Press OK in the message that appears.', 'STEP 5'],
    ['Check that it worked', 'A message says Upload Successful. The grades reach this site in about 10 minutes.', 'STEP 6'],
    ['Do your other terms', 'Repeat it for each term you like. After an upload the button says DONE.', 'STEP 7'],
];

export default function HelpPage() {
    const muted = 'text-slate-600 dark:text-slate-400';
    return (
        <div className="add-grades min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{'.add-grades, .add-grades :is(h1, h2) { font-family: var(--font-jakarta), sans-serif; }'}</style>
            <div className="mx-auto max-w-5xl px-4 pb-28 pt-8 sm:px-6 sm:pt-12">
                <Link href="/insights" className="group inline-flex min-h-10 items-center gap-2 font-semibold hover:text-burgundy dark:hover:text-rose-300"><ArrowLeft size={18} aria-hidden className="transition-transform group-hover:-translate-x-1" />Past grades</Link>
                <h1 className="mt-6 text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-7xl">Add your <span className="text-burgundy dark:text-[#e0687f]">classes.</span></h1>
                <p className={`mt-5 max-w-2xl text-lg leading-relaxed sm:text-xl ${muted}`}>You share only the grade table of the class: how many students got each grade. Your name, student ID and own grade are never sent.</p>
                <ol className="mt-12 divide-y divide-slate-200 border-t-[3px] border-burgundy dark:divide-white/10">
                    {STEPS.map(([name, does, picture, link], i) => (
                        <li key={name} className="grid items-start gap-x-12 gap-y-5 py-9 md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
                            <div className="flex gap-5">
                                <span aria-hidden className="w-9 shrink-0 text-4xl font-extrabold leading-none tracking-tight text-burgundy dark:text-[#e0687f]">{i + 1}</span>
                                <div>
                                    <h2 className="text-2xl font-extrabold leading-tight tracking-tight">{name}</h2>
                                    <p className={`mt-2 leading-relaxed ${muted}`}>{does}</p>
                                    {link && <a href={link[1]} target="_blank" rel="noreferrer" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-burgundy px-5 font-semibold text-white transition-colors hover:bg-[#7a1d2f]">{link[0]}<ArrowUpRight size={17} aria-hidden /></a>}
                                </div>
                            </div>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            {picture && <img src={`/STEPS/${encodeURIComponent(picture)}.jpg`} alt="" loading="lazy" className="mx-auto max-h-80 w-auto max-w-full rounded-2xl border border-slate-200 dark:border-white/15" />}
                        </li>
                    ))}
                </ol>
            </div>
        </div>
    );
}
