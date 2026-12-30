import { Check, ChevronDown } from 'lucide-react';
import { marks } from '@/lib/courseWords.mjs';
import { muted } from '../../degree-tracker/pathfinder/ui';
import { CourseDetails, NoDescription, termsText } from '../CourseRow';

/** One course of the catalogue, with its whole description in view. */
export default function Entry({ course, text, words, open, onToggle, onOpen, known, planner }) {
    const [code, title, credits, terms, graduate] = course;
    const [subject, catalogue] = code.split(' ');
    const planned = ['Fall', 'Winter', 'Summer', ''].some((t) => planner.has({ subject, catalogue, title, credits }, t));
    const facts = [credits > 0 && `${credits} ${credits === 1 ? 'credit' : 'credits'}`, terms ? termsText(terms) : 'Not in recent schedules', graduate && 'Graduate or other'].filter(Boolean).join(', ');
    return (
        <li id={code.replace(' ', '-')} className="scroll-mt-24 py-7">
            <h3 className="text-xl font-extrabold leading-snug tracking-tight sm:text-2xl"><span className="mr-2.5 whitespace-nowrap text-burgundy dark:text-[#e0687f]">{code}</span>{title}</h3>
            <p className={`mt-1 text-sm font-medium ${muted}`}>{facts}</p>
            <p className="mt-3 max-w-[72ch] whitespace-pre-line leading-[1.7] [overflow-wrap:anywhere]">{text ? marks(text, words).map(([piece, hit], i) => (hit ? <mark key={i} className="rounded-[3px] bg-[#fbe3a1] px-0.5 text-slate-900 dark:bg-[#f0c14b]">{piece}</mark> : piece)) : <NoDescription graduate={graduate} />}</p>
            <button type="button" aria-expanded={open} aria-label={`Rules, seats and planner for ${code}`} onClick={onToggle} className="group mt-2 inline-flex min-h-10 items-center gap-1.5 font-semibold text-burgundy underline decoration-burgundy/30 underline-offset-4 hover:decoration-burgundy dark:text-rose-300 dark:decoration-rose-300/40">
                {open ? 'Close' : 'Rules, seats and planner'}<ChevronDown size={17} aria-hidden className={`transition-transform ${open ? 'rotate-180' : ''}`} />
            </button>
            {planned && <span className="ml-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-800 dark:text-emerald-300"><Check size={15} aria-hidden />In your planner</span>}
            {open && <div className="course-open mt-2 rounded-2xl bg-slate-50 px-4 pb-5 pt-1 dark:bg-white/5 sm:px-6"><CourseDetails course={course} described onOpen={onOpen} known={known} planner={planner} /></div>}
        </li>
    );
}
