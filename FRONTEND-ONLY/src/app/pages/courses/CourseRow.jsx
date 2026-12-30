'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Armchair, ArrowRight, Check, ChevronDown, Network, Plus } from 'lucide-react';
import { muted } from '../degree-tracker/pathfinder/ui';

const TERMS = { F: 'Fall', W: 'Winter', S: 'Summer' };
const SEATS = /^[A-Z]{3,4} \d{3,4}[A-Z]?$/;
export const termsText = (terms) => [...terms].map((t) => TERMS[t]).join(', ');

const files = {}; // descriptions, one file for each subject, asked for once
export const loadDetails = (subject) => (files[subject] ??= fetch(`/course-details/${subject}`).then((r) => (r.ok ? r.json() : Promise.reject(new Error('no file')))).catch((err) => { delete files[subject]; throw err; }));

/** Concordia's own words, with every course code we know turned into a link to that course. */
export function Codes({ text, known, own, onOpen }) {
    return text.split(/\b([A-Z]{3,4} \d{3,4}[A-Z]?)\b/).map((part, i) => (i % 2 && part !== own && known.has(part)
        ? <button key={i} type="button" onClick={() => onOpen(part)} className="font-semibold text-burgundy underline decoration-burgundy/30 underline-offset-4 hover:decoration-burgundy dark:text-rose-300 dark:decoration-rose-300/40">{part}</button>
        : part));
}

/** Said when Concordia's data has no description. */
export const NoDescription = ({ graduate }) => <>Concordia’s data has no description for this course. <a href={`https://www.concordia.ca/academics/${graduate ? '' : 'under'}graduate/calendar/current.html`} target="_blank" rel="noreferrer" className="font-semibold text-burgundy underline underline-offset-4 dark:text-rose-300">Look it up in the official calendar</a>.</>;

/** What an open course shows: the description (unless it is `described` already), what is needed first, and where to go next. */
export function CourseDetails({ course, described, onOpen, known, planner }) {
    const [code, title, credits, terms, graduate] = course;
    const [subject, catalogue] = code.split(' ');
    const [details, setDetails] = useState(null);
    useEffect(() => {
        let live = true;
        loadDetails(subject).then((all) => live && setDetails(all[catalogue] ?? ['', '', ''])).catch(() => live && setDetails('failed'));
        return () => { live = false; };
    }, [subject, catalogue]);

    const entry = { subject, catalogue, title, credits };
    const choices = terms ? [...terms].map((t) => TERMS[t]) : [''];
    const planned = [...Object.values(TERMS), ''].filter((t) => planner.has(entry, t));
    const link = 'group/link inline-flex min-h-10 items-center gap-2 font-semibold hover:text-burgundy dark:hover:text-rose-300';
    return (
        <>
            {details === null && <p role="status" className={muted}>Loading…</p>}
            {details === 'failed' && <p role="alert">The details did not load. Close the course and open it again.</p>}
            {Array.isArray(details) && (
                <>
                    {!described && <p className="max-w-[68ch] leading-relaxed">{details[0] ? <Codes text={details[0]} known={known} own={code} onOpen={onOpen} /> : <NoDescription graduate={graduate} />}</p>}
                    <dl className="mt-4 grid max-w-[68ch] gap-x-5 gap-y-2 leading-relaxed sm:grid-cols-[9.5rem_1fr]">
                        {details[1] && <><dt className="font-bold">Concordia’s rule</dt><dd><Codes text={details[1]} known={known} own={code} onOpen={onOpen} /></dd></>}
                        {details[2] && <><dt className="font-bold">Equivalents</dt><dd><Codes text={details[2]} known={known} own={code} onOpen={onOpen} /></dd></>}
                        <dt className="font-bold">Usually offered</dt><dd>{terms ? termsText(terms) : 'Not in recent schedules'}</dd>
                    </dl>
                </>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-2">
                {choices.map((term) => {
                    const on = planner.has(entry, term);
                    const Icon = on ? Check : Plus;
                    return <button key={term} type="button" aria-pressed={on} onClick={() => planner.toggle(entry, term)} className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${on ? 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100' : 'border-slate-300 bg-white hover:border-burgundy hover:text-burgundy dark:border-white/20 dark:bg-transparent dark:hover:text-rose-300'}`}><Icon size={16} aria-hidden />{on ? (term ? `Added to ${term}` : 'Added') : `Add to ${term || 'planner'}`}</button>;
                })}
                {planned.length > 0 && <Link href="/pages/planner" className={`${link} px-2 text-sm`}>Open planner<ArrowRight size={16} aria-hidden className="transition-transform group-hover/link:translate-x-1" /></Link>}
            </div>
            <div className="mt-3 flex flex-wrap gap-x-7">
                {SEATS.test(code) && terms && <Link href={`/pages/seat-finder?course=${code.replace(' ', '-')}`} className={link}><Armchair size={19} aria-hidden className="text-burgundy dark:text-[#e0687f]" />See seats</Link>}
                <Link href={`/pages/tree?code=${code.replace(' ', '-')}`} className={link}><Network size={19} aria-hidden className="text-burgundy dark:text-[#e0687f]" />What it unlocks</Link>
            </div>
        </>
    );
}

/** One course. It opens to show what the course covers, what is needed first, and where to go next. */
export default function CourseRow({ course, open, onToggle, onOpen, known, planner }) {
    const [code, title, credits, terms] = course;
    const [subject, catalogue] = code.split(' ');
    const entry = { subject, catalogue, title, credits };
    const planned = [...Object.values(TERMS), ''].filter((t) => planner.has(entry, t));
    return (
        <li id={code.replace(' ', '-')} className="scroll-mt-24">
            <h4>
                <button type="button" aria-expanded={open} onClick={onToggle} className={`group grid w-full grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-x-3 px-2 py-3.5 text-left outline-none transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy dark:hover:bg-white/5 sm:grid-cols-[6.5rem_minmax(0,1fr)_auto_auto] ${open ? 'bg-slate-50 dark:bg-white/5' : ''}`}>
                    <span className="self-start font-bold leading-snug text-burgundy dark:text-[#e0687f]">{code}</span>
                    <span className="min-w-0">
                        <span className="block text-[1.0625rem] font-semibold leading-snug">{title}</span>
                        <span className={`mt-0.5 block text-sm font-normal sm:hidden ${muted}`}>{[credits > 0 && `${credits} cr.`, termsText(terms)].filter(Boolean).join(', ')}</span>
                        {planned.length > 0 && <span className="mt-1 flex items-center gap-1 text-sm font-semibold text-emerald-800 dark:text-emerald-300"><Check size={15} aria-hidden />In your planner</span>}
                    </span>
                    <span className={`hidden text-right text-sm font-normal sm:block ${muted}`}>{[termsText(terms), credits > 0 && `${credits} cr.`].filter(Boolean).join(', ')}</span>
                    <ChevronDown size={18} aria-hidden className={`text-slate-400 transition-transform duration-200 group-hover:text-burgundy dark:group-hover:text-rose-300 ${open ? 'rotate-180' : ''}`} />
                </button>
            </h4>
            {open && (
                <div className="course-open bg-slate-50 px-2 pb-6 pt-1 dark:bg-white/5 sm:pl-[7.75rem] sm:pr-10">
                    <CourseDetails course={course} onOpen={onOpen} known={known} planner={planner} />
                </div>
            )}
        </li>
    );
}
