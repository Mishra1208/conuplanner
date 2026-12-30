'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Check, ChevronDown } from 'lucide-react';
import { AREAS, CHANGELOG } from '@/data/changelog';

const RECENT = 5; // shown before "Show older updates"
const keyOf = (item) => `${item.version} ${item.title}`;
const TAGS = {
    Seats: 'bg-[#f7e8eb] text-[#7d1c2f] dark:bg-[#4a1a26] dark:text-[#f6c9d2]',
    Degree: 'bg-[#e5edf6] text-[#234a75] dark:bg-[#1b324c] dark:text-[#bfd6f0]',
    Planning: 'bg-[#e6f0e9] text-[#285a3b] dark:bg-[#1c3a28] dark:text-[#bde0c9]',
    Professors: 'bg-[#f5eed9] text-[#624a10] dark:bg-[#3d3216] dark:text-[#eddca9]',
    Extension: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300',
};
const muted = 'text-slate-600 dark:text-slate-400';

function Update({ item, open, isLatest, isLast, onToggle }) {
    const id = `update-${item.version.replace(/\W/g, '-')}`;
    const outside = item.link.startsWith('http');
    return (
        <li className="grid grid-cols-[1.25rem_1fr] gap-x-4 sm:grid-cols-[9.5rem_1.25rem_1fr] sm:gap-x-6">
            <p className={`hidden pt-6 text-right text-sm sm:block ${muted}`}>{item.date}</p>
            <div className="relative flex justify-center" aria-hidden>
                {!isLast && <span className="absolute bottom-[-1.75rem] top-7 w-px bg-slate-300 dark:bg-white/15" />}
                <span className={`relative mt-7 h-3 w-3 rounded-full border-2 border-burgundy transition-colors ${open ? 'bg-burgundy' : 'bg-white dark:bg-black'}`} />
            </div>
            <div className={`mb-3 rounded-2xl border bg-white transition-colors dark:bg-neutral-900 ${open ? 'border-slate-300 dark:border-white/20' : 'border-slate-200 hover:border-slate-400 dark:border-white/10 dark:hover:border-white/30'}`}>
                <h3>
                    <button type="button" aria-expanded={open} aria-controls={id} onClick={onToggle} className="flex w-full items-start justify-between gap-4 rounded-2xl p-5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy">
                        <span className="min-w-0">
                            <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                                <span className="text-lg font-bold leading-tight tracking-tight">{item.title}</span>
                                {item.badge && <span className="rounded-full bg-[#f3c14b] px-3 py-1 text-sm font-extrabold leading-none tracking-wide text-[#3b2702]">{item.badge}</span>}
                                {isLatest && <span className="rounded-md bg-burgundy px-2 py-0.5 text-xs font-bold text-white">Latest</span>}
                                <span className={`rounded-md px-2 py-0.5 text-xs font-semibold ${TAGS[item.area]}`}>{item.area}</span>
                            </span>
                            <span className={`mt-1.5 block text-sm font-normal leading-relaxed ${muted}`}>{item.summary}</span>
                            <span className={`mt-1.5 block text-xs font-medium sm:hidden ${muted}`}>{item.date}</span>
                        </span>
                        <ChevronDown size={18} aria-hidden className={`mt-1 shrink-0 text-slate-500 transition-transform duration-300 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
                    </button>
                </h3>
                {/* Animates to the height of whatever is inside. `inert` keeps closed links out of keyboard reach. */}
                <div id={id} inert={!open} className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                    <div className="overflow-hidden">
                        <div className="mx-5 border-t border-slate-200 pb-5 pt-4 dark:border-white/10">
                            <ul className="grid gap-2.5 text-sm leading-relaxed md:grid-cols-2 md:gap-x-8">
                                {item.features.map((feature) => <li key={feature} className="flex gap-2.5"><Check size={15} aria-hidden className="mt-1 shrink-0 text-burgundy dark:text-rose-300" />{feature}</li>)}
                            </ul>
                            {item.next && <p className="mt-4 text-sm leading-relaxed"><span className="mr-2 rounded-full border border-dashed border-slate-400 px-2.5 py-0.5 text-xs font-extrabold tracking-wide dark:border-white/40">{item.next.name}</span>{item.next.text}</p>}
                            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                                <Link href={item.link} {...(outside && { target: '_blank', rel: 'noreferrer' })} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-burgundy hover:underline dark:text-rose-300">{item.linkLabel}<ArrowRight size={15} /></Link>
                                <span className={`text-xs font-medium ${muted}`}>{/^\d/.test(item.version) ? `Version ${item.version}` : item.version}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </li>
    );
}

export default function ChangelogTimeline() {
    const [area, setArea] = useState('All');
    const [showAll, setShowAll] = useState(false);
    const [opened, setOpened] = useState(() => new Set([keyOf(CHANGELOG[0])]));

    const matching = CHANGELOG.filter((item) => area === 'All' || item.area === area);
    const shown = showAll || area !== 'All' ? matching : matching.slice(0, RECENT);
    const allOpen = shown.every((item) => opened.has(keyOf(item)));
    const toggle = (key) => setOpened((before) => {
        const next = new Set(before);
        if (!next.delete(key)) next.add(key);
        return next;
    });
    const chip = (on) => `min-h-9 rounded-lg px-3 text-sm font-semibold transition-colors ${on ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'}`;

    return (
        <div className="evolution relative mx-auto w-full max-w-6xl px-4 text-left sm:px-6 text-slate-900 dark:text-white">
            <style>{'.evolution, .evolution :is(h2, h3) { font-family: var(--font-jakarta), sans-serif; }'}</style>
            <h2 className="text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-5xl">The Evolution of ConU Planner</h2>
            <p className={`mt-3 max-w-xl leading-relaxed ${muted}`}>{CHANGELOG.length} updates since November 2025. Open one to see what changed.</p>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-burgundy pb-3">
                <div role="group" aria-label="Filter updates" className="flex flex-wrap gap-1">
                    {['All', ...AREAS].map((name) => <button key={name} type="button" aria-pressed={area === name} onClick={() => setArea(name)} className={chip(area === name)}>{name}</button>)}
                </div>
                <button type="button" onClick={() => setOpened(allOpen ? new Set() : new Set([...opened, ...shown.map(keyOf)]))} className="min-h-9 text-sm font-semibold underline-offset-2 hover:underline">{allOpen ? 'Collapse all' : 'Expand all'}</button>
            </div>

            <ol className="mt-6">
                {shown.map((item, i) => <Update key={keyOf(item)} item={item} open={opened.has(keyOf(item))} isLatest={item === CHANGELOG[0]} isLast={i === shown.length - 1} onToggle={() => toggle(keyOf(item))} />)}
            </ol>
            {area === 'All' && matching.length > RECENT && (
                <div className="mt-2 sm:pl-[13.75rem]">
                    <button type="button" aria-expanded={showAll} onClick={() => setShowAll(!showAll)} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold transition-colors hover:bg-slate-100 dark:border-white/15 dark:hover:bg-white/5">{showAll ? 'Show fewer updates' : `Show ${matching.length - RECENT} older updates`}<ChevronDown size={16} aria-hidden className={`transition-transform ${showAll ? 'rotate-180' : ''}`} /></button>
                </div>
            )}
        </div>
    );
}
