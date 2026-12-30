'use client';
import { useState } from 'react';
import { crowd, GRADES } from '@/lib/grades.mjs';

/** The class as a crowd: each figure is a student standing above their grade. Picking a grade lights everyone who got it or better; picking F lights those who failed. */
export default function Crowd({ grades, total, goal, onGoal }) {
    const [pointed, setPointed] = useState(null);
    const people = crowd(grades);
    const count = people.reduce((a, b) => a + b, 0);
    const at = pointed ?? goal;
    const failed = at === 12;
    const isLit = (i) => (failed ? i === 12 : i <= at);
    const lit = people.reduce((n, own, i) => n + (isLit(i) ? own : 0), 0);
    const tallest = Math.max(...people);
    const size = tallest > 48 ? 'small' : tallest > 28 ? 'middle' : 'large';
    let order = 0;
    return (
        <div>
            <p aria-live="polite" className="text-balance text-2xl font-extrabold leading-snug tracking-[-0.02em] sm:text-3xl">
                <span className="text-burgundy dark:text-[#e0687f]">{lit} of {total > 100 ? 'every 100' : count}</span> {total > 100 || count > 1 ? 'students' : 'student'} {failed ? 'failed' : at === 0 ? 'got an A+' : `got ${GRADES[at][0] === 'A' ? 'an' : 'a'} ${GRADES[at]} or better`}.</p>
            <div className={`crowd crowd-${size} mt-6 grid grid-cols-[repeat(13,minmax(0,1fr))]`} onPointerLeave={() => setPointed(null)}>
                {GRADES.map((grade, i) => (
                    <button key={grade} type="button" aria-pressed={goal === i} aria-label={`${grade}: ${people[i]} of ${count}. ${i === 12 ? 'Show who failed' : `Show ${grade} or better`}`} onClick={() => { setPointed(null); onGoal(i); }} onPointerEnter={(e) => e.pointerType === 'mouse' && setPointed(i)}
                        className="group flex flex-col justify-end rounded-t-xl outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy">
                        <span className={`mb-1 text-center text-xs font-bold tabular-nums sm:text-sm ${people[i] ? '' : 'text-slate-400 dark:text-slate-500'}`}>{people[i]}</span>
                        <span aria-hidden className="mx-auto flex w-full flex-wrap-reverse content-start justify-center border-b-2 border-slate-300 pb-1 dark:border-neutral-700">
                            {Array.from({ length: people[i] }, (_, n) => (
                                <svg key={n} viewBox="0 0 20 24" style={{ animationDelay: `${(order++ % 100) * 6}ms` }} className={`person transition-colors duration-200 ${isLit(i) ? 'fill-burgundy dark:fill-[#e0687f]' : 'fill-slate-300 dark:fill-neutral-700'}`}><circle cx="10" cy="6.500" r="5" /><path d="M2 23.500v-3a8 8 0 0 1 16 0v3Z" /></svg>
                            ))}
                        </span>
                        <span className={`mt-2 grid h-9 place-items-center rounded-lg text-xs font-bold transition-colors sm:mx-1.5 sm:text-base ${goal === i ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-700 group-hover:bg-slate-100 dark:text-slate-300 dark:group-hover:bg-white/10'}`}>{grade}</span>
                    </button>
                ))}
            </div>
            <style>{`
                .crowd { --w: 24px; } .crowd-middle { --w: 19px; } .crowd-small { --w: 14px; }
                @media (max-width: 767px) { .crowd { --w: 12.5px; } .crowd-middle { --w: 8.5px; } .crowd-small { --w: 6.2px; } }
                .person { width: var(--w); height: calc(var(--w) * 1.2); }
                @media (prefers-reduced-motion: no-preference) { .person { animation: person 420ms cubic-bezier(.2,.9,.3,1.2) backwards; } }
                @keyframes person { from { opacity: 0; transform: translateY(-22px); } }
            `}</style>
        </div>
    );
}
