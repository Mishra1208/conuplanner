'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Plus, RotateCcw, X } from 'lucide-react';
import { loadCourses } from '@/lib/courseList';
import { amount, BEST, letterFor, nearest, POINTS, termGpa, together, toReach } from '@/lib/gpa.mjs';
import { codeOf, SEASONS, seasonOf } from '@/lib/plannerList.mjs';
import { usePlanner } from '@/lib/usePlanner';
import { muted } from '../degree-tracker/pathfinder/ui';
import AddCourse from '../planner/AddCourse';
import Escalator from './Escalator';

const KEY = 'conu-planner:gpa';
const EMPTY = { rows: [], gpa: '', credits: '', goal: '' };
const GOALS = ['2', '2.5', '3', '3.4', '3.7', '4'];
const read = () => {
    try {
        const s = JSON.parse(localStorage.getItem(KEY)) ?? {};
        const text = (v) => (typeof v === 'string' ? v.slice(0, 12) : '');
        return { rows: (Array.isArray(s.rows) ? s.rows : []).slice(0, 20).map((r, id) => ({ id, code: String(r.code ?? ''), title: String(r.title ?? ''), credits: String(r.credits ?? ''), grade: r.grade in POINTS ? r.grade : '' })), gpa: text(s.gpa), credits: text(s.credits), goal: GOALS.includes(s.goal) ? s.goal : '' };
    } catch { return EMPTY; }
};

export default function Calculator() {
    const [data, setData] = useState(EMPTY);
    const [courses, setCourses] = useState([]);
    const [old, setOld] = useState(null);
    const planner = usePlanner();
    useEffect(() => { setData(read()); loadCourses().then(setCourses); }, []);

    const save = (next) => { setData(next); setOld(null); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage is off */ } };
    const { rows, goal } = data;
    const add = (...more) => { const from = Math.max(-1, ...rows.map((r) => r.id)) + 1; save({ ...data, rows: [...rows, ...more.filter((c) => !c.code || !rows.some((r) => r.code === c.code)).map((c, i) => ({ grade: '', ...c, id: from + i }))] }); };
    const change = (id, part) => save({ ...data, rows: rows.map((r) => (r.id === id ? { ...r, ...part } : r)) });

    const planned = useMemo(() => SEASONS.map((s) => [s, (planner.list ?? []).filter((c) => seasonOf(c.term) === s)]).filter(([, list]) => list.length), [planner.list]);
    const term = termGpa(rows);
    const capped = termGpa(rows, 4);
    const pastGpa = amount(data.gpa, BEST);
    const pastCredits = amount(data.credits, 400);
    const before = pastGpa !== null && pastCredits ? { gpa: pastGpa, credits: pastCredits } : null;
    const total = together(before, term);
    const shown = total ?? term.gpa;
    const load = rows.reduce((n, r) => n + (amount(r.credits, 30) ?? 0), 0);
    const way = goal ? toReach(Number(goal), before, load) : null;
    const waiting = rows.filter((r) => !r.grade).length;
    const wrongGpa = data.gpa !== '' && pastGpa === null;
    const wrongCredits = data.credits !== '' && pastCredits === null;

    const number = 'h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-lg font-bold tabular-nums outline-none focus:border-burgundy focus:ring-2 focus:ring-burgundy/20 dark:border-white/15 dark:bg-neutral-950';
    const quiet = 'inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-white/10';
    const h2 = 'text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl';
    return (
        <>
            <section aria-label="Your average" className="mt-8 grid items-center gap-x-10 gap-y-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
                <Escalator gpa={shown} goal={goal ? Number(goal) : null} />
                <div aria-live="polite" className="max-lg:text-center">
                    <p className={`font-semibold ${muted}`}>{total !== null ? 'Your GPA after this term' : 'Your GPA this term'}</p>
                    <p className="text-7xl font-extrabold leading-none tracking-[-0.05em] tabular-nums sm:text-8xl">{shown === null ? <span className="text-slate-300 dark:text-neutral-700">0.00</span> : shown.toFixed(2)}</p>
                    <p className="mt-2 text-lg font-bold">{shown === null ? 'Add a course and pick a grade.' : <>Around {'AF'.includes(nearest(shown)[0]) ? 'an' : 'a'} <span className="text-burgundy dark:text-[#e0687f]">{nearest(shown)}</span>, out of 4.30</>}</p>
                    {term.gpa !== null && (
                        <dl className={`mt-4 space-y-1 ${muted}`}>
                            {total !== null && <div><dt className="inline">This term alone: </dt><dd className="inline font-bold tabular-nums text-slate-900 dark:text-white">{term.gpa.toFixed(2)}</dd></div>}
                            {before && <div><dt className="inline">Change: </dt><dd className="inline font-bold tabular-nums text-slate-900 dark:text-white">{total >= before.gpa ? '+' : '−'}{Math.abs(total - before.gpa).toFixed(2)}</dd></div>}
                            {capped.gpa < term.gpa - 1e-9 && <div><dt className="inline">This term if an A+ is worth 4.0: </dt><dd className="inline font-bold tabular-nums text-slate-900 dark:text-white">{capped.gpa.toFixed(2)}</dd></div>}
                        </dl>
                    )}
                </div>
            </section>

            <section className="mt-14">
                <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b-[3px] border-burgundy pb-4">
                    <div><h2 className={h2}>This term</h2><p className={`mt-1 ${muted}`}>{rows.length ? `${rows.length} ${rows.length === 1 ? 'course' : 'courses'}, ${load} credits${waiting ? `. ${waiting} without a grade ${waiting === 1 ? 'does' : 'do'} not count yet.` : ''}` : 'Real grades, or the ones you hope for.'}</p></div>
                    <div className="flex flex-wrap gap-1">
                        {planned.map(([season, list]) => <button key={season} type="button" onClick={() => add(...list.map((c) => ({ code: codeOf(c), title: c.title, credits: String(c.credits || '') })))} className={quiet}><Plus size={16} aria-hidden className="text-burgundy dark:text-[#e0687f]" />My {season} courses</button>)}
                        {old ? <button type="button" onClick={() => save(old)} className={quiet}><RotateCcw size={16} aria-hidden />Undo</button> : rows.length > 0 && <button type="button" onClick={() => { const was = data; save({ ...data, rows: [] }); setOld(was); }} className={quiet}>Clear</button>}
                    </div>
                </div>
                <ul className="divide-y divide-slate-200 dark:divide-white/10">
                    {rows.map((r, i) => {
                        const name = r.code || `Course ${i + 1}`;
                        return (
                            <li key={r.id} className="grid grid-cols-[minmax(0,1fr)_2.5rem] items-center gap-x-3 gap-y-2.5 px-2 py-3.5 sm:grid-cols-[minmax(0,1fr)_6rem_8rem_2.5rem] sm:gap-x-5">
                                <div className="min-w-0"><p className="font-bold text-burgundy dark:text-[#e0687f]">{name}</p>{r.title && <p className="truncate font-semibold">{r.title}</p>}</div>
                                <div className="flex gap-3 max-sm:order-4 max-sm:col-span-2 sm:contents">
                                    <label className="relative block max-sm:flex-1"><span className="sr-only">Credits of {name}</span><input inputMode="decimal" value={r.credits} onChange={(e) => change(r.id, { credits: e.target.value.replace(',', '.') })} aria-invalid={amount(r.credits, 30) === null} className={`${number} pr-9 aria-[invalid=true]:border-amber-500`} /><span aria-hidden className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm ${muted}`}>cr.</span></label>
                                    <label className="relative block max-sm:flex-1"><span className="sr-only">Grade in {name}</span><select value={r.grade} onChange={(e) => change(r.id, { grade: e.target.value })} className={`${number} cursor-pointer appearance-none ${r.grade ? '' : 'font-semibold text-slate-600 dark:text-slate-400'}`}><option value="">Grade</option>{Object.entries(POINTS).map(([g, p]) => <option key={g} value={g}>{g}{'  '}({p.toFixed(1)})</option>)}</select><ChevronDown size={17} aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" /></label>
                                </div>
                                <button type="button" aria-label={`Remove ${name}`} onClick={() => { const was = data; save({ ...data, rows: rows.filter((x) => x.id !== r.id) }); setOld(was); }} className="grid h-10 w-10 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white"><X size={18} aria-hidden /></button>
                            </li>
                        );
                    })}
                </ul>
                {rows.length < 20 && (
                    <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <div className="min-w-0 flex-1 basis-64 sm:max-w-md"><AddCourse season="this term" courses={courses} onAdd={([code, title, credits]) => add({ code, title, credits: credits ? String(credits) : '' })} /></div>
                        <button type="button" onClick={() => add({ code: '', title: '', credits: '3' })} className={quiet}>Add one without a name</button>
                    </div>
                )}
            </section>

            <div className="mt-20 grid gap-x-14 gap-y-16 md:grid-cols-2">
                <section>
                    <div className="border-b-[3px] border-burgundy pb-4"><h2 className={h2}>Before this term</h2><p className={`mt-1 ${muted}`}>Your cumulative GPA is on your student record.</p></div>
                    <div className="mt-6 grid grid-cols-2 gap-5">
                        <label className="block font-semibold">Cumulative GPA<input inputMode="decimal" placeholder="0.00" value={data.gpa} onChange={(e) => save({ ...data, gpa: e.target.value.replace(',', '.').slice(0, 12) })} aria-invalid={wrongGpa} className={`${number} mt-2 placeholder:text-slate-400 aria-[invalid=true]:border-amber-500 dark:placeholder:text-slate-600`} /></label>
                        <label className="block font-semibold">Credits it counts<input inputMode="decimal" placeholder="0" value={data.credits} onChange={(e) => save({ ...data, credits: e.target.value.replace(',', '.').slice(0, 12) })} aria-invalid={wrongCredits} className={`${number} mt-2 placeholder:text-slate-400 aria-[invalid=true]:border-amber-500 dark:placeholder:text-slate-600`} /></label>
                    </div>
                    {(wrongGpa || wrongCredits) && <p role="alert" className="mt-3 text-sm font-semibold text-amber-800 dark:text-amber-300">{wrongGpa ? 'A GPA is a number from 0 to 4.30.' : 'Credits are a number from 0 to 400.'}</p>}
                    <p className={`mt-4 text-sm leading-relaxed ${muted}`}>Leave out credits without a grade, such as exemptions. If you repeat a course this term, Concordia keeps only the latest grade, so this total will be a little off.</p>
                </section>
                <section>
                    <div className="border-b-[3px] border-burgundy pb-4"><h2 className={h2}>Set a goal</h2><p className={`mt-1 ${muted}`}>The GPA you want {before ? 'after this term' : 'this term'}.</p></div>
                    <div role="group" aria-label="Goal" className="mt-6 flex flex-wrap gap-2">
                        {GOALS.map((g) => <button key={g} type="button" aria-pressed={goal === g} onClick={() => save({ ...data, goal: goal === g ? '' : g })} className={`min-h-12 min-w-[3.75rem] rounded-xl border px-3 text-lg font-bold tabular-nums transition-colors ${goal === g ? 'border-burgundy bg-burgundy text-white' : 'border-slate-300 hover:border-slate-500 dark:border-white/20 dark:hover:border-white/50'}`}>{Number(g).toFixed(1)}</button>)}
                    </div>
                    <p aria-live="polite" className="mt-6 text-balance text-2xl font-extrabold leading-snug tracking-[-0.02em]">
                        {!goal ? <span className={`text-lg font-semibold ${muted}`}>Pick one to see the average you need.</span>
                            : !load ? <span className={`text-lg font-semibold ${muted}`}>Add this term’s courses first.</span>
                                : way.need === null ? <>One term is not enough. All A+ would bring you to <span className="text-burgundy dark:text-[#e0687f]">{(Math.floor(way.best * 100 + 1e-6) / 100).toFixed(2)}</span>.</>
                                    : way.need === 0 ? 'You are there, whatever this term brings.'
                                        : <>You need an average of <span className="text-burgundy dark:text-[#e0687f]">{way.need.toFixed(2)}</span> this term. {way.need > 4 ? 'That is nearly all A+.' : `Mostly ${letterFor(way.need)} or better gets you there.`}</>}
                    </p>
                </section>
            </div>
            <p className={`mt-16 max-w-[70ch] text-sm leading-relaxed ${muted}`}>Grade points come from section 16.1 of Concordia’s 2026-2027 undergraduate calendar. F, FNS, R and NR are worth 0. DISC, MED and pass or fail grades do not count, so leave them out. Concordia has no official 4.0 version of its GPA. Your grades stay on this device. Want to see what others got? Look at <Link href="/insights" className="font-semibold text-burgundy underline underline-offset-4 dark:text-rose-300">past grades</Link>.</p>
        </>
    );
}
