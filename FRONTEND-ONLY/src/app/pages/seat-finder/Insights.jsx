'use client';
import { useState } from 'react';
import { CalendarDays, ChevronDown, DoorOpen, Eye, ListPlus, Lock, Users } from 'lucide-react';
import { DATES } from '@/data/concordiaDates.mjs';
import { shortDay } from '@/lib/seatInsights.mjs';
import { sectionName } from '@/lib/seatFacts.mjs';
import { muted } from '../degree-tracker/pathfinder/ui';

const ICONS = { opened: DoorOpen, spot: ListPlus, moved: Users, none: Eye, reserved: Lock };
const SHOWN = 3;

/** The days that matter for a course: its reserved seats, from a note that is not out of date, and the last day to add. */
function days(sections, facts, term) {
    const reserved = new Map();
    for (const s of sections) {
        const { until, passed, oldTerm } = facts[s.classNbr]?.reserved ?? {};
        if (until && !passed && !oldTerm) reserved.set(until, [...(reserved.get(until) ?? []), sectionName(s.section).name]);
    }
    const add = DATES.find(([, text, of, kind]) => of === term && kind === 'add' && text === 'Last day to add a course');
    const left = add && Math.ceil((Date.parse(`${add[0]}T23:59:00-05:00`) - Date.now()) / 864e5) - 1;
    return [
        ...[...reserved].map(([until, names]) => ({ kind: 'reserved', name: until, text: `is the day Concordia’s note gives for the reserved seats in ${names.length > 3 ? `${names.length} classes` : names.join(' and ')}.` })),
        ...(left >= 0 ? [{ kind: 'date', name: new Date(`${add[0]}T12:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric' }), text: `is the last day to add a course${left === 0 ? ', and that is today' : `, ${left} ${left === 1 ? 'day' : 'days'} from now`}.` }] : []),
    ];
}

const DRAW = '@keyframes doodle { from { stroke-dashoffset: 1; } } @media (prefers-reduced-motion: no-preference) { .doodle { animation: doodle .9s ease-in-out .5s backwards; } }';

/** A date circled by hand in red pen, like on a wall calendar. */
const Circled = ({ children }) => (
    <span className="relative mx-2 inline-block whitespace-nowrap px-1 text-lg font-extrabold tracking-tight text-burgundy dark:text-[#ff8ba0]">
        {children}
        <svg viewBox="0 0 120 44" preserveAspectRatio="none" fill="none" aria-hidden className="pointer-events-none absolute -inset-x-2.5 -inset-y-1.5 h-[calc(100%+0.75rem)] w-[calc(100%+1.25rem)] overflow-visible">
            <path className="doodle" pathLength="1" strokeDasharray="1" d="M88 5C58-1 14 3 6 19c-7 15 24 22 56 21 31-1 55-9 53-22C113 5 74 1 36 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
    </span>
);

/** What our recorder has seen in this course's classes, and the days to remember. */
export default function Insights({ insights, sections, facts, term }) {
    const [all, setAll] = useState(false);
    const seen = insights?.lines ?? [];
    const dates = days(sections, facts, term);
    if (!seen.length && !dates.length) return null;
    const lines = [...(all ? seen : seen.slice(0, SHOWN)), ...dates.filter((d) => d.kind !== 'date')];
    const deadline = dates.find((d) => d.kind === 'date');
    return (
        <section aria-labelledby="seen" className="mt-6">
            <h3 id="seen" className="text-xl font-bold tracking-tight">What we’ve seen{insights && <span className={`ml-3 text-sm font-medium ${muted}`}>since {shortDay(insights.since)}</span>}</h3>
            <ul className="mt-2 divide-y divide-slate-200 text-sm leading-relaxed dark:divide-white/10">
                {lines.map(({ kind, classNbr, name, text }) => {
                    const Icon = ICONS[kind];
                    return (
                        <li key={`${kind}${classNbr ?? name}`} className="flex gap-3 py-3">
                            <Icon size={18} aria-hidden className="mt-0.5 shrink-0 text-burgundy dark:text-[#e0687f]" />
                            <p>{name && <span className="font-semibold">{name} </span>}{text}</p>
                        </li>
                    );
                })}
            </ul>
            {seen.length > SHOWN && <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-burgundy hover:underline dark:text-rose-300">{all ? 'Show less' : `Show ${seen.length - SHOWN} more`}<ChevronDown size={15} aria-hidden className={`transition-transform ${all ? 'rotate-180' : ''}`} /></button>}
            {seen.some((l) => l.kind !== 'none') && <p className={`mt-1 text-xs ${muted}`}>We check most classes every 3 hours, so short openings can be missed.</p>}
            {deadline && (
                <p className="mt-3 flex items-center gap-3 rounded-2xl bg-[#fdf3d3] px-4 py-4 leading-relaxed text-slate-900 dark:bg-[#33290f] dark:text-white">
                    <style>{DRAW}</style>
                    <CalendarDays size={22} aria-hidden className="shrink-0 text-burgundy dark:text-[#ff8ba0]" />
                    <span className="font-medium"><Circled>{deadline.name}</Circled> {deadline.text}</span>
                </p>
            )}
        </section>
    );
}
