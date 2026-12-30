'use client';
import { useEffect, useRef, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import Logo from '@/components/Logo';

const TABS = [['Class search', '#912338'], ['Student Centre', '#2f6fa8'], ['r/Concordia', '#d9532c'], ['Rate my prof', '#2f8a5b'], ['Calendar', '#7a5aa6'], ['Requirements.pdf', '#c23b3b'], ['r/Concordia (2)', '#d9532c'], ['GPA formula', '#b87a12'], ['Old syllabus', '#4f6b7c'], ['Prereqs.xlsx', '#2f8a5b'], ['Is it hard?', '#d9532c'], ['Schedule', '#912338'], ['Discord', '#5a63c4'], ['Advisor email', '#b87a12'], ['Seats???', '#c23b3b']];
const ALL = TABS.length;

/** How it started: fifteen tabs for one schedule. They pile up, can be closed one by one or all at once, and one stays. */
export default function Tabs() {
    const box = useRef(null);
    const [opened, setOpened] = useState(1); // how many have popped open so far
    const [gone, setGone] = useState([]); // the ones that were closed by hand
    const [swept, setSwept] = useState(false); // closed all at once
    const [round, setRound] = useState(0);
    const [active, setActive] = useState(0);
    const isOpen = (i) => !swept && i < opened && !gone.includes(i);
    const left = TABS.filter((_, i) => isOpen(i)).length;
    const closed = opened === ALL && left === 0;

    // They open one after the other as soon as the window is on screen.
    useEffect(() => {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setOpened(ALL); return; }
        let timer;
        const seen = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) return;
            seen.disconnect();
            let n = 1;
            timer = setInterval(() => {
                n += 1;
                setOpened(n);
                setActive(n - 1);
                if (n === ALL) clearInterval(timer);
            }, 150);
        }, { threshold: 0.3 });
        seen.observe(box.current);
        return () => { seen.disconnect(); clearInterval(timer); };
    }, [round]);

    const close = (i) => {
        const rest = TABS.map((_, n) => n).filter((n) => n !== i && isOpen(n));
        setGone([...gone, i]);
        if (i === active && rest.length) setActive(rest.findLast((n) => n < i) ?? rest[0]);
    };
    const sweep = () => { setOpened(ALL); setSwept(true); };
    const again = () => { setOpened(1); setGone([]); setSwept(false); setActive(0); setRound(round + 1); };

    return (
        <div ref={box} className="tabs overflow-hidden rounded-3xl border border-slate-300 bg-white dark:border-white/15 dark:bg-neutral-950">
            <div className="flex h-[3.4rem] items-end gap-3 bg-slate-200 pl-4 dark:bg-neutral-800">
                <span aria-hidden className="mb-4 flex gap-1.5">{['bg-[#e0687f]', 'bg-[#e0a422]', 'bg-[#4d9a6a]'].map((c) => <span key={c} className={`h-3 w-3 rounded-full ${c}`} />)}</span>
                <div aria-hidden className="flex min-w-0 flex-1 items-end pr-3">
                    {TABS.map(([name, colour], i) => {
                        const open = isOpen(i);
                        return (
                            <span key={name} onClick={() => open && opened === ALL && close(i)} style={{ transitionDelay: swept ? `${(ALL - i) * 45}ms` : '0ms', flexGrow: open ? 1 : 0, maxWidth: open ? '9rem' : 0, opacity: open ? 1 : 0, transform: open ? 'none' : 'translateY(100%)' }}
                                className={`tab group flex h-9 min-w-0 basis-0 cursor-pointer items-center overflow-hidden whitespace-nowrap rounded-t-lg text-xs font-semibold ${i === active ? 'bg-white dark:bg-neutral-950' : 'bg-slate-100 text-slate-600 hover:bg-white dark:bg-neutral-900 dark:text-slate-400 dark:hover:bg-neutral-950'}`}>
                                <span className="relative ml-1.5 h-3 w-3 shrink-0 sm:ml-2"><span style={{ background: colour }} className="absolute inset-0 rounded-[3px] group-hover:opacity-0" /><X size={14} strokeWidth={3} className="absolute -inset-px opacity-0 group-hover:opacity-100" /></span>
                                <span className="ml-1.5 max-sm:hidden">{name}</span>
                            </span>
                        );
                    })}
                    <span style={{ maxWidth: closed ? '11rem' : 0, opacity: closed ? 1 : 0, transitionDelay: swept ? '750ms' : closed ? '250ms' : '0ms' }} className="tab h-9 overflow-hidden whitespace-nowrap rounded-t-lg bg-white text-sm font-bold leading-9 dark:bg-neutral-950"><span className="px-4">ConU Planner</span></span>
                </div>
            </div>
            <div aria-live="polite" className="grid min-h-[17rem] place-items-center px-5 py-10 text-center">
                {closed ? (
                    <div key="one" className="tabs-in flex flex-col items-center">
                        <Logo className="tabs-logo h-16 w-auto" />
                        <p className="mt-4 text-3xl font-extrabold leading-[1.15] tracking-[-0.03em] sm:text-5xl">
                            So we made it one. <br className="sm:hidden" />For <span className="sr-only">everyone</span>
                            <span aria-hidden className="tabs-everyone inline-block whitespace-nowrap text-burgundy dark:text-[#e0687f]">{[...'EVERYONE'].map((letter, i) => <span key={i} style={{ '--i': i }} className="inline-block">{letter}</span>)}</span>
                        </p>
                        <button type="button" onClick={again} className="mt-5 inline-flex min-h-11 items-center gap-2 px-3 font-semibold hover:text-burgundy dark:hover:text-rose-300"><RotateCcw size={17} aria-hidden />Open them again</button>
                    </div>
                ) : (
                    <div key="many" className="flex flex-col items-center">
                        <p className="sr-only">We were tired of having 15 tabs open just to pick a schedule.</p>
                        <p aria-hidden className="max-w-xl text-balance text-2xl font-extrabold leading-snug tracking-[-0.02em] sm:text-3xl">We were tired of having <span className="whitespace-nowrap text-burgundy dark:text-[#e0687f]"><span key={left} className="tabs-count inline-block min-w-[2ch] text-right tabular-nums">{left}</span> {left === 1 ? 'tab' : 'tabs'} open</span> just to pick a schedule.</p>
                        <button type="button" onClick={sweep} className="group mt-6 inline-flex min-h-12 items-center gap-2.5 rounded-xl bg-burgundy px-6 font-semibold text-white transition-colors hover:bg-[#7a1d2f]"><X size={19} aria-hidden className="tabs-x" />Close them all</button>
                    </div>
                )}
            </div>
            <style>{`
                @media (prefers-reduced-motion: no-preference) {
                    .tab { transition: max-width 320ms ease, flex-grow 320ms ease, opacity 200ms ease, transform 320ms cubic-bezier(.2,.9,.3,1.3); }
                    .tabs-in { animation: tabs-in 500ms cubic-bezier(.2,.8,.2,1) 650ms backwards; }
                    .tabs-logo { animation: tabs-logo 700ms cubic-bezier(.2,.9,.3,1.5) 750ms backwards; }
                    .tabs-everyone > span { animation: tabs-pop 620ms cubic-bezier(.2,.9,.3,1.5) calc(1150ms + var(--i) * 75ms) backwards, tabs-wave 700ms ease-in-out calc(2300ms + var(--i) * 75ms) 2; }
                    .tabs-count { animation: tabs-count 240ms cubic-bezier(.2,.9,.3,1.4); }
                    .tabs-x { transition: transform 300ms ease; }
                    .group:hover > .tabs-x { transform: rotate(90deg); }
                }
                @keyframes tabs-in { from { opacity: 0; transform: translateY(14px); } }
                @keyframes tabs-logo { from { opacity: 0; transform: scale(.3) rotate(-25deg); } }
                @keyframes tabs-pop { from { opacity: 0; transform: translateY(-.9em) rotate(-18deg) scale(1.5); } }
                @keyframes tabs-wave { 40% { transform: translateY(-.22em); } }
                @keyframes tabs-count { from { transform: translateY(-.35em) scale(1.15); } }
            `}</style>
        </div>
    );
}
