'use client';
import { useState } from 'react';
import { BETA } from '@/data/beta';
import { muted } from '../degree-tracker/pathfinder/ui';

const MOTION = `
@keyframes beta-in { from { opacity: 0; transform: translateY(14px); } }
@keyframes beta-sit { 0% { opacity: 0; transform: translateY(-26px); } 65% { opacity: 1; transform: translateY(3px); } }
@keyframes beta-wait { 50% { opacity: .4; } }
.beta-seat { transition: transform .25s ease-out; }
.beta-seat[data-on=true] { transform: translateY(-7px); }
@media (prefers-reduced-motion: no-preference) {
  .beta-in { animation: beta-in .5s ease-out both; animation-delay: calc(var(--n) * 130ms); }
  .beta-sit { animation: beta-sit .55s ease-out both; animation-delay: calc(var(--n) * 130ms + 150ms); }
  .beta-wait { animation: beta-wait 2.6s ease-in-out infinite; animation-delay: calc(var(--n) * 260ms); }
}
@media (prefers-reduced-motion: reduce) { .beta-seat { transition: none; } }`;

/** One lecture hall seat: filled when the feature is here, an outline while it is on its way. */
const Seat = ({ ready }) => (
    <svg viewBox="0 0 48 54" aria-hidden className={`h-12 w-auto sm:h-14 ${ready ? 'text-burgundy dark:text-[#c4445e]' : 'text-slate-400 dark:text-white/50'}`} fill={ready ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeDasharray={ready ? undefined : '5 4'}>
        <rect x="10" y="3" width="28" height="28" rx="7" />
        <rect x="5" y="33" width="38" height="9" rx="4.5" />
        <path d="M13 43v8M35 43v8" strokeLinecap="round" strokeDasharray="none" />
    </svg>
);

/** What Beta 1 does and what comes in Beta 2, one seat for each. Pointing at a line lifts its seat, and the other way round. */
export default function BetaPlan() {
    const [on, setOn] = useState(null);
    return (
        <section aria-label="Beta 1 and Beta 2" className="mt-14 grid gap-12 sm:mt-16 sm:grid-cols-2 sm:gap-10">
            <style>{MOTION}</style>
            {BETA.map(({ name, when, features, ready }, part) => (
                <div key={name}>
                    <div aria-hidden className="flex gap-2 border-b-[3px] border-slate-900 px-1 dark:border-white/70">
                        {features.map((feature, i) => (
                            <span key={feature} data-on={on === feature} onPointerEnter={() => setOn(feature)} onPointerLeave={() => setOn(null)} className="beta-seat">
                                <span className={`block ${ready ? 'beta-sit' : 'beta-wait'}`} style={{ '--n': part * 4 + i }}><Seat ready={ready} /></span>
                            </span>
                        ))}
                    </div>
                    <h2 className="mt-5 flex flex-wrap items-center gap-3 text-lg"><span className={`rounded-full px-3 py-1 text-sm font-extrabold tracking-wide ${ready ? 'bg-[#f3c14b] text-[#3b2702]' : 'border border-dashed border-slate-400 dark:border-white/40'}`}>{name}</span><span className="font-bold tracking-tight">{when}</span></h2>
                    <ul className="mt-3">
                        {features.map((feature, i) => (
                            <li key={feature} onPointerEnter={() => setOn(feature)} onPointerLeave={() => setOn(null)} className={`beta-in py-1.5 leading-relaxed transition-colors ${on === feature ? 'text-burgundy dark:text-rose-300' : ready ? '' : muted}`} style={{ '--n': part * 4 + i }}>{feature}</li>
                        ))}
                    </ul>
                </div>
            ))}
        </section>
    );
}
