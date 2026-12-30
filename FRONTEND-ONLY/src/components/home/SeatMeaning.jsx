'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { scatter } from '@/lib/scatter.mjs';

const CARE = 'bg-[#f5eed9] text-[#624a10] dark:bg-[#3d3216] dark:text-[#eddca9]';
const GOOD = 'bg-[#e6f0e9] text-[#285a3b] dark:bg-[#1c3a28] dark:text-[#bde0c9]';
// Examples of the wording, not live classes. Every one is the same room of 60 seats.
const EXAMPLES = [
    { means: 'Open, but reserved', detail: 'The 12 seats left are kept for SOEN students.', tag: CARE, reserved: 12, free: 0, waiting: 0 },
    { means: 'Open, 20 on waitlist', detail: 'Only 3 seats are free, so getting in may be hard.', tag: CARE, reserved: 0, free: 3, waiting: 20 },
    { means: 'Open', detail: '24 seats free, and nobody on the waitlist.', tag: GOOD, reserved: 0, free: 24, waiting: 0 },
];
const COLUMNS = 12;
const SEATS = 60;
// Each seat's place in line to be opened up, so free seats are spread around the room.
const ORDER = Array.from({ length: SEATS }, (_, i) => i).sort((a, b) => scatter(a) - scatter(b)).reduce((order, seat, at) => { order[seat] = at; return order; }, []);
const FILL = { taken: 'fill-slate-300 dark:fill-neutral-700', reserved: 'fill-[#d9ab3f]', free: 'fill-[#3f9463]' };
const NAMES = { taken: 'Taken', reserved: 'Reserved', free: 'Free' };

/** The room, seat by seat, with the people waiting below it. */
function Room({ reserved, free, waiting }) {
    const stateOf = (i) => {
        const order = ORDER[i];
        return order < free ? 'free' : order < free + reserved ? 'reserved' : 'taken';
    };
    return (
        <figure className="mt-10 max-w-md">
            <svg viewBox="0 0 360 206" role="img" aria-label={`A room of ${SEATS} seats: ${SEATS - free - reserved} taken, ${reserved} reserved, ${free} free, and ${waiting} people waiting`} className="w-full">
                <path d="M70 5Q180 -3 290 5" fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-slate-300 dark:stroke-neutral-700" />
                {Array.from({ length: SEATS }, (_, i) => {
                    const column = i % COLUMNS;
                    const row = Math.floor(i / COLUMNS);
                    const x = 5 + column * 29 + (column >= COLUMNS / 2 ? 11 : 0);
                    const y = 20 + row * 29 + ((column - 5.5) ** 2) * -0.22 + 6;
                    return <path key={i} d={`M${x + 3} ${y}h14a3 3 0 0 1 3 3v9h1.500a2 2 0 0 1 2 2v4a3 3 0 0 1-3 3h-21a3 3 0 0 1-3-3v-4a2 2 0 0 1 2-2h1.500v-9a3 3 0 0 1 3-3Z`} style={{ transitionDelay: `${(column + row * 2) * 22}ms` }} className={`transition-[fill] duration-300 ${FILL[stateOf(i)]}`} />;
                })}
                {Array.from({ length: 20 }, (_, i) => (
                    <g key={i} style={{ transitionDelay: `${i * 25}ms`, opacity: i < waiting ? 1 : 0, transform: i < waiting ? 'none' : 'translateX(14px)' }} className="fill-slate-600 transition-[opacity,transform] duration-300 dark:fill-slate-300">
                        <circle cx={12 + i * 17.700} cy="184" r="4" /><path d={`M${5.5 + i * 17.700} 202a6.500 8 0 0 1 13 0Z`} />
                    </g>
                ))}
            </svg>
            <figcaption className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                {Object.keys(NAMES).map((state) => <span key={state} className="inline-flex items-center gap-2"><svg width="11" height="11" aria-hidden><rect width="11" height="11" rx="3" className={FILL[state]} /></svg>{NAMES[state]}</span>)}
                <span>{waiting ? `${waiting} people waiting` : 'Nobody waiting'}</span>
            </figcaption>
        </figure>
    );
}

/** What Seat Finder adds to Concordia's own class search. */
export default function SeatMeaning() {
    const [at, setAt] = useState(0);
    const section = useRef(null);
    const touched = useRef(false);
    // Shows each example once when the section comes into view, unless the visitor picks one first.
    useEffect(() => {
        if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
        let timers = [];
        const watcher = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            watcher.disconnect();
            timers = [1, 2, 0].map((next, i) => setTimeout(() => !touched.current && setAt(next), 2400 * (i + 1)));
        }, { threshold: 0.5 });
        watcher.observe(section.current);
        return () => { watcher.disconnect(); timers.forEach(clearTimeout); };
    }, []);
    const pick = (i) => { touched.current = true; setAt(i); };

    return (
        <section ref={section} aria-labelledby="seat-beta" className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 sm:py-32 md:grid-cols-[1fr_1.1fr] md:items-center md:gap-20">
            <div>
                <h2 id="seat-beta" className="text-balance text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-5xl">Know what “Open” really means</h2>
                <p className="mt-5 max-w-md text-lg leading-relaxed text-slate-600 dark:text-slate-400">Concordia tells you a class is open. Seat Finder also tells you who is waiting and which seats are reserved, before you try to register.</p>
                <Room {...EXAMPLES[at]} />
            </div>
            <div>
                <div className="grid grid-cols-[5.5rem_1fr] gap-4 border-b-[3px] border-burgundy px-3 pb-3 text-lg font-bold tracking-tight sm:grid-cols-[8rem_1fr]"><span>Concordia</span><span>Seat Finder</span></div>
                <ul className="divide-y divide-slate-200 dark:divide-white/10">
                    {EXAMPLES.map(({ means, detail, tag }, i) => (
                        <li key={means}>
                            <button type="button" aria-pressed={at === i} onClick={() => pick(i)} onMouseEnter={() => pick(i)} onFocus={() => pick(i)} className={`grid w-full grid-cols-[5.5rem_1fr] gap-4 px-3 py-5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy sm:grid-cols-[8rem_1fr] ${at === i ? 'bg-slate-50 dark:bg-white/5' : ''}`}>
                                <span className="pt-0.5 text-lg text-slate-600 dark:text-slate-400">Open</span>
                                <span><span className={`inline-block rounded-md px-3 py-1 font-semibold ${tag}`}>{means}</span><span className="mt-2 block text-slate-600 dark:text-slate-400">{detail}</span></span>
                            </button>
                        </li>
                    ))}
                </ul>
                <div className="mt-8 flex flex-wrap items-center gap-4 px-3">
                    <Link href="/pages/seat-finder" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-burgundy px-6 font-semibold text-white transition-colors hover:bg-[#7a1d2f]">Check a course<ArrowRight size={17} /></Link>
                    <span className="inline-flex flex-wrap items-center gap-2 text-sm text-slate-600 dark:text-slate-400"><span className="rounded-full bg-[#f3c14b] px-3 py-1 font-extrabold leading-none tracking-wide text-[#3b2702]">BETA 1</span>Beta 2 is coming soon</span>
                </div>
            </div>
        </section>
    );
}
