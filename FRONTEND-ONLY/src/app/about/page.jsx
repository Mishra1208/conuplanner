import Link from 'next/link';
import { ArrowRight, ChevronRight } from 'lucide-react';
import counts from '@/data/courseCounts.json';
import Tabs from './Tabs';
import Team from './Team';

const title = 'About us | ConU Planner';
const description = 'ConU Planner is a free planning tool built by Concordia students. Meet the team and see where our facts come from.';
const url = 'https://conuplanner.com/about';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

const SOURCES = [
    ['Courses', `Concordia’s public course data, ${counts.total.toLocaleString('en-CA')} courses in all.`, '/pages/courses'],
    ['Open seats', 'Concordia’s own class schedule.', '/pages/seat-finder'],
    ['Degree plans', 'The 2026-2027 undergraduate calendar, for Gina Cody and John Molson.', '/pages/degree-tracker'],
    ['Past grades', 'Grade tables that students share. No names, no student IDs.', '/insights'],
    ['Professors', 'Ratings from RateMyProfessors.', '/pages/professor-comparison'],
];

export default function AboutPage() {
    const muted = 'text-slate-600 dark:text-slate-400';
    const h2 = 'border-b-[3px] border-burgundy pb-4 text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl';
    return (
        <div className="about min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{'.about, .about :is(h1, h2, h3) { font-family: var(--font-jakarta), sans-serif; }'}</style>
            <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:pt-14">
                <header className="text-center">
                    <h1 className="text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-8xl">Built by students, for <span className="text-burgundy dark:text-[#e0687f]">students.</span></h1>
                    <p className={`mx-auto mt-5 max-w-xl text-balance text-lg leading-relaxed sm:text-xl ${muted}`}>ConU Planner is free, and 700+ Concordia students plan with it.</p>
                </header>
                <section aria-label="How it started" className="mx-auto mt-12 max-w-4xl"><Tabs /></section>

                <section className="mt-24">
                    <h2 className={h2}>The team</h2>
                    <Team />
                </section>

                <section className="mt-24">
                    <h2 className={h2}>Where our facts come from</h2>
                    <ul className="divide-y divide-slate-200 dark:divide-white/10">
                        {SOURCES.map(([name, from, to]) => (
                            <li key={name}>
                                <Link href={to} className="group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 px-2 py-4 transition-colors hover:bg-slate-50 dark:hover:bg-white/5 sm:grid-cols-[12rem_minmax(0,1fr)_auto]">
                                    <span className="text-lg font-bold">{name}</span>
                                    <span className={`max-sm:col-start-1 max-sm:row-start-2 ${muted}`}>{from}</span>
                                    <ChevronRight size={18} aria-hidden className="text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-burgundy dark:group-hover:text-rose-300" />
                                </Link>
                            </li>
                        ))}
                    </ul>
                    <p className={`mt-5 max-w-[68ch] px-2 leading-relaxed ${muted}`}>We are not part of Concordia University. When our site and Concordia disagree, trust Concordia, and tell us.</p>
                </section>

                <section className="mt-24 grid items-center gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
                    <div>
                        <h2 className="text-4xl font-extrabold leading-tight tracking-[-0.035em] sm:text-5xl">Meet <span className="text-burgundy dark:text-[#e0687f]">Clara.</span></h2>
                        <p className={`mt-4 text-lg leading-relaxed ${muted}`}>Clara answers questions about courses and professors, and finds what students say about them on Reddit. She is the small robot in the corner of every page.</p>
                    </div>
                    {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
                    <video src="/videos/clara-demo.mp4" poster="/videos/humbnail.jpg" controls preload="none" playsInline aria-label="Clara answering a question" className="w-full rounded-3xl border border-slate-200 bg-slate-100 dark:border-white/15 dark:bg-neutral-900" />
                </section>

                <Link href="/contact" className="group mt-24 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-3xl bg-burgundy px-6 py-8 text-white transition-colors hover:bg-[#7a1d2f] sm:px-10">
                    <span className="max-w-xl"><span className="block text-2xl font-extrabold tracking-tight sm:text-3xl">Want to build this with us?</span><span className="mt-1.5 block leading-relaxed">Code, design, writing or testing: tell us what you like to do.</span></span>
                    <span className="inline-flex min-h-12 items-center gap-2.5 rounded-xl bg-white px-5 font-bold text-burgundy">Write to us<ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-1" /></span>
                </Link>
            </div>
        </div>
    );
}
