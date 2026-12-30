'use client';
import { useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { KINDS } from '@/app/pages/degree-tracker/pathfinder/ui';

const list = (codes) => new Intl.ListFormat('en', { type: 'conjunction' }).format(codes);

/** Which of the courses shown come before and after each one. */
function linksOf(plan) {
    const courses = plan.terms.flatMap((t) => t.courses).filter((c) => c.code);
    return new Map(courses.map((c) => [c.code, { before: c.after, after: courses.filter((other) => other.after.includes(c.code)).map((other) => other.code) }]));
}

function describe(code, { before, after }) {
    if (!before.length && !after.length) return `No other course shown here has to come before or after ${code}.`;
    return `${code} comes ${[before.length && `after ${list(before)}`, after.length && `before ${list(after)}`].filter(Boolean).join(' and ')}.`;
}

/** The first two years of a real plan. Students can switch between a few programs. */
export default function PlanPreview({ programs }) {
    const [id, setId] = useState(programs[0].id);
    const plan = programs.find((p) => p.id === id);
    const links = linksOf(plan);
    const [picked, setPicked] = useState(null);
    // Until the visitor points at a course, the best connected one shows its lines.
    const size = ([, { before, after }]) => (before.length ? 100 : 0) + before.length + after.length;
    const code = picked ?? [...links].sort((a, b) => size(b) - size(a))[0][0];
    const { before, after } = links.get(code);
    const board = useRef(null);
    const cards = useRef(new Map());
    const [lines, setLines] = useState([]);
    useLayoutEffect(() => {
        const draw = () => {
            const near = links.get(code);
            const pairs = [...near.before.map((c) => [c, code]), ...near.after.map((c) => [code, c])];
            setLines(pairs.map(([from, to]) => {
                const [a, b] = [cards.current.get(from), cards.current.get(to)];
                const [x1, y1, x2, y2] = [a.offsetLeft + a.offsetWidth, a.offsetTop + a.offsetHeight / 2, b.offsetLeft, b.offsetTop + b.offsetHeight / 2];
                const bend = Math.max(12, (x2 - x1) / 2);
                return { key: `${from} ${to}`, d: `M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}`, x: x2, y: y2 };
            }));
        };
        draw();
        const watcher = new ResizeObserver(draw);
        watcher.observe(board.current);
        return () => watcher.disconnect();
        // eslint-disable-next-line react-hooks/exhaustive-deps -- the links only change with the program
    }, [id, code]);
    const look = (course) => {
        if (course.code === code) return 'ring-2 ring-burgundy dark:ring-[#e0687f]';
        if (!picked || before.includes(course.code) || after.includes(course.code)) return '';
        return 'opacity-40';
    };

    return (
        <section aria-labelledby="plan-preview" className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="grid gap-5 md:grid-cols-2 md:items-end">
                <h2 id="plan-preview" className="text-balance text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-5xl">Your whole degree, term by term</h2>
                <p className="max-w-lg text-xl font-semibold leading-[1.65] tracking-[-0.01em] md:justify-self-end">Degree Pathfinder puts every course in <mark className="sweep">an order that works</mark>, with <mark className="sweep">prerequisites checked</mark>. Point at a course, or tap it, to see how it connects.</p>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-burgundy pb-3">
                <div role="group" aria-label="Example program" className="flex flex-wrap gap-1">
                    {programs.map((p) => <button key={p.id} type="button" aria-pressed={p.id === id} onClick={() => { setId(p.id); setPicked(null); }} className={`min-h-9 rounded-lg px-3 text-sm font-semibold transition-colors ${p.id === id ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'}`}>{p.name}</button>)}
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400">{plan.degree}, {plan.credits} credits</p>
            </div>

            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <div ref={board} className="relative mt-6 min-w-[56rem] pb-1 lg:min-w-0" onMouseLeave={() => setPicked(null)}>
                <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" fill="none">
                    {lines.map(({ key, d, x, y }) => <g key={`${id} ${key}`}><path d={d} pathLength="1" strokeWidth="2.5" className="plan-line stroke-burgundy dark:stroke-[#e0687f]" /><circle cx={x} cy={y} r="4" className="fill-burgundy dark:fill-[#e0687f]" /></g>)}
                </svg>
                <ol className="grid grid-cols-4 gap-8">
                    {plan.terms.map((term, column) => (
                        <li key={`${id} ${term.name}`}>
                            <h3 className="flex items-baseline justify-between gap-2 text-lg font-bold tracking-tight">{term.name}<span className="text-sm font-medium tabular-nums text-slate-600 dark:text-slate-400">{term.credits} credits</span></h3>
                            <ul className="mt-3 space-y-2">
                                {term.courses.map((course, row) => (
                                    <li key={course.key}>
                                        {course.code ? (
                                            <button type="button" ref={(el) => { if (el) cards.current.set(course.code, el); else cards.current.delete(course.code); }} onMouseEnter={() => setPicked(course.code)} onFocus={() => setPicked(course.code)} onClick={() => setPicked(course.code)} style={{ animationDelay: `${column * 60 + row * 35}ms` }}
                                                className={`plan-course relative block w-full rounded-xl px-3.5 py-2.5 text-left outline-none transition-[opacity,box-shadow] duration-200 ${KINDS.core.tag} ${look(course)}`}>
                                                <span className="block font-bold leading-snug">{course.code}</span>
                                                <span className="block truncate text-sm leading-snug" title={course.title}>{course.title}</span>
                                            </button>
                                        ) : (
                                            <div style={{ animationDelay: `${column * 60 + row * 35}ms` }} className={`plan-course relative rounded-xl px-3.5 py-2.5 transition-opacity duration-200 ${KINDS.open.tag} ${look(course)}`}>
                                                <p className="font-bold leading-snug">Your choice</p>
                                                <p className="truncate text-sm leading-snug" title={course.title}>{course.title}</p>
                                            </div>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </li>
                    ))}
                </ol>
                </div>
            </div>
            <style>{`
                @media (prefers-reduced-motion: no-preference) { .plan-course { animation: plan-course 380ms cubic-bezier(.2,.7,.2,1) backwards; } .plan-line { stroke-dasharray: 1; animation: plan-line 450ms ease-out backwards; } }
                @keyframes plan-line { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
                .sweep { color: inherit; padding: .1em .25em; margin: 0 -.1em; border-radius: .3em; box-decoration-break: clone; -webkit-box-decoration-break: clone; background: linear-gradient(#f6dfa0, #f6dfa0) no-repeat 0 / 100% 100%; }
                [data-theme="dark"] .sweep { background-image: linear-gradient(#6b5215, #6b5215); }
                @supports (animation-timeline: view()) { @media (prefers-reduced-motion: no-preference) { .sweep { animation: sweep linear both; animation-timeline: view(); animation-range: entry 100% cover 35%; } } }
                @keyframes sweep { from { background-size: 0 100%; } to { background-size: 100% 100%; } }
                @keyframes plan-course { from { opacity: 0; transform: translateY(10px); } }
            `}</style>

            <p aria-live="polite" className="mt-5 text-lg font-semibold">{describe(code, links.get(code))}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
                <p className="max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">The first two of {plan.termCount / 2} years, for a student with no transfer credits or missing math. Yours depends on your credits and start term.</p>
                <Link href={plan.href} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-burgundy px-6 font-semibold text-white transition-colors hover:bg-[#7a1d2f]">Plan my degree<ArrowRight size={17} /></Link>
            </div>
        </section>
    );
}
