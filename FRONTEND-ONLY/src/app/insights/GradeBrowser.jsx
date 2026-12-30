'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Armchair, ArrowRight, BookOpen, ChevronDown, ChevronRight, ClipboardList, Upload } from 'lucide-react';
import CoursePicker from '@/components/CoursePicker';
import { loadCourses } from '@/lib/courseList';
import { add, describe, FEW } from '@/lib/grades.mjs';
import { codeOf } from '@/lib/plannerList.mjs';
import { usePlanner } from '@/lib/usePlanner';
import { Button, Note, muted } from '../pages/degree-tracker/pathfinder/ui';
import Crowd from './Crowd';

const B = 4; // the goal shown first
const LETTERS = [['A', 0, 3, 'bg-burgundy'], ['B', 3, 6, 'bg-[#c4687b]'], ['C', 6, 9, 'bg-[#e6b9c2]'], ['D', 9, 12, 'bg-slate-300 dark:bg-slate-500'], ['F', 12, 13, 'bg-slate-500 dark:bg-slate-300']];
const SORTS = { average: 'Highest average', passed: 'Most passed', code: 'Course code' };
const plural = (n, word, more = `${word}s`) => `${n.toLocaleString('en-CA')} ${n === 1 ? word : more}`;
const pct = (n) => (n > 99 && n < 100 ? '99%+' : `${Math.round(n)}%`);

/** How the grades split between A, B, C, D and F. */
function Split({ grades, className = '' }) {
    const total = grades.reduce((a, b) => a + b, 0);
    const parts = LETTERS.map(([letter, from, to, colour]) => [letter, (grades.slice(from, to).reduce((a, b) => a + b, 0) / total) * 100, colour]);
    return <span role="img" aria-label={parts.map(([letter, share]) => `${letter} ${Math.round(share)}%`).join(', ')} title={parts.map(([letter, share]) => `${letter} ${Math.round(share)}%`).join(', ')} className={`flex h-3 gap-[2px] overflow-hidden rounded-full ${className}`}>{parts.map(([letter, share, colour]) => share > 0 && <span key={letter} style={{ width: `${share}%` }} className={colour} />)}</span>;
}

export default function GradeBrowser({ data }) {
    const courses = useMemo(() => data.map(([code, terms]) => { const grades = terms.map((t) => t[2]).reduce(add); return { code, terms, grades, classes: terms.reduce((n, t) => n + t[1], 0), ...describe(grades) }; }), [data]);
    const byCode = useMemo(() => new Map(courses.map((c) => [c.code, c])), [courses]);
    const [chosen, setChosen] = useState(byCode.has('COMP 248') ? 'COMP 248' : courses[0]?.code);
    const [missing, setMissing] = useState(null); // asked for in the address, but without grades
    const [goal, setGoal] = useState(B);
    const [names, setNames] = useState([]);
    const [sort, setSort] = useState('average');
    const [level, setLevel] = useState('');
    const [mine, setMine] = useState(false);
    const [shown, setShown] = useState(12);
    const panel = useRef(null);
    const planner = usePlanner();
    const titles = useMemo(() => new Map(names.map(([code, title]) => [code, title])), [names]);

    const show = (code, scroll) => {
        setChosen(code);
        window.history.replaceState(null, '', `/insights?course=${code.replace(' ', '-')}`);
        if (scroll) panel.current.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    useEffect(() => {
        loadCourses().then(setNames);
        const wanted = new URLSearchParams(window.location.search).get('course')?.toUpperCase().replace('-', ' ');
        if (byCode.has(wanted)) setChosen(wanted);
        else if (/^[A-Z]{3,4} \d{3,4}[A-Z]?$/.test(wanted)) setMissing(wanted);
        // Only when the page first opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const course = byCode.get(chosen);
    const planned = new Set((planner.list ?? []).map(codeOf));
    const plannedWithGrades = courses.filter((c) => planned.has(c.code));
    const listed = courses.filter((c) => (!level || c.code.split(' ')[1][0] === level) && (!mine || planned.has(c.code)));
    const enough = listed.filter((c) => c.total >= FEW);
    const few = listed.filter((c) => c.total < FEW);
    const ranked = sort === 'code' ? listed : [...enough.sort((a, b) => b[sort] - a[sort]), ...few];
    const grades = courses.reduce((n, c) => n + c.total, 0);
    const link = 'inline-flex min-h-10 items-center gap-2 font-semibold hover:text-burgundy dark:hover:text-rose-300';
    const icon = 'text-burgundy dark:text-[#e0687f]';

    return (
        <div className="insights min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{'.insights, .insights :is(h1, h2, h3) { font-family: var(--font-jakarta), sans-serif; }'}</style>
            <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:pt-14">
                <header className="text-center">
                    <h1 className="text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-8xl">See the real <span className="text-burgundy dark:text-[#e0687f]">grades.</span></h1>
                    <p className={`mx-auto mt-5 max-w-xl text-balance text-lg leading-relaxed sm:text-xl ${muted}`}>{courses.length ? `${plural(grades, 'grade')} from past classes in ${plural(courses.length, 'course')}, shared by Concordia students.` : 'What students got in past classes.'}</p>
                </header>
                {!course ? <div role="alert" className="mx-auto mt-10 max-w-xl"><Note tone="warn">The grades did not load. Refresh the page in a minute.</Note></div> : (
                    <>
                        <CoursePicker label="Find the grades of a course" courses={names} only={byCode} onPick={(code) => { setMissing(null); show(code, false); }}
                            none={(code) => <>No grades yet for {code}. If you took it, <Link href="/insights/help" className="font-semibold text-burgundy underline underline-offset-4 dark:text-rose-300">you can add them</Link>.</>} />
                        {missing && <Note tone="warn" className="mx-auto mt-5 max-w-3xl">No grades yet for {missing}. Here is {chosen} instead.</Note>}

                        <section ref={panel} aria-label={`Grades of ${course.code}`} className="mt-12 scroll-mt-24">
                            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-5 border-b-[3px] border-burgundy pb-5">
                                <div className="min-w-0 max-w-2xl">
                                    <h2 className="text-balance text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">{course.code} <span className="text-burgundy dark:text-[#e0687f]">{titles.get(course.code)}</span></h2>
                                    <p className={`mt-1 ${muted}`}>{plural(course.total, 'grade')} from {plural(course.classes, 'class', 'classes')}, {course.terms.length > 1 ? `${course.terms.at(-1)[0]} to ${course.terms[0][0]}` : course.terms[0][0]}</p>
                                </div>
                                <dl className="flex gap-10">
                                    <div><dt className={`text-sm ${muted}`}>Average</dt><dd className="text-3xl font-extrabold leading-tight tracking-tight tabular-nums">{course.average.toFixed(2)} <span className="text-lg font-bold">{course.letter}</span></dd></div>
                                    <div><dt className={`text-sm ${muted}`}>Passed</dt><dd className="text-3xl font-extrabold leading-tight tracking-tight tabular-nums">{pct(course.passed)}</dd></div>
                                </dl>
                            </div>
                            {course.total < FEW && <Note tone="warn" className="mt-5">Only {course.total} grades so far. That is too few to say much about this course.</Note>}
                            <div className="mt-7"><Crowd key={course.code} grades={course.grades} total={course.total} goal={goal} onGoal={setGoal} /></div>
                            <p className={`mt-4 text-sm ${muted}`}>{course.total > 100 ? 'Each figure is 1 of every 100 students.' : 'Each figure is one student.'} Pick a grade to see how many got it or better, or F to see how many failed.</p>

                            <div className="mt-10 grid gap-x-14 gap-y-8 md:grid-cols-[minmax(0,1fr)_15rem]">
                                <div>
                                    <h3 className="text-xl font-bold tracking-tight">Term by term</h3>
                                    <ul className="mt-2 divide-y divide-slate-200 border-t border-slate-200 dark:divide-white/10 dark:border-white/10">
                                        {course.terms.map(([term, classes, own]) => {
                                            const d = describe(own);
                                            return (
                                                <li key={term} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 px-2 py-3 sm:grid-cols-[11rem_minmax(0,1fr)_9.5rem]">
                                                    <span><span className="block font-semibold">{term}</span><span className={`block text-sm ${muted}`}>{plural(d.total, 'grade')}{classes > 1 && `, ${classes} classes`}</span></span>
                                                    <Split grades={own} className="max-sm:order-3 max-sm:col-span-2" />
                                                    <span className="text-right text-sm"><span className="block text-base font-bold tabular-nums">{d.average.toFixed(2)} {d.letter}</span><span className={muted}>{pct(d.passed)} passed</span></span>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                    <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1 px-2 text-sm">{LETTERS.map(([letter, , , colour]) => <span key={letter} className="inline-flex items-center gap-2"><span aria-hidden className={`h-3 w-3 rounded-full ${colour}`} />{letter}</span>)}</p>
                                </div>
                                <div className="flex flex-col items-start md:border-l md:border-slate-200 md:pl-8 md:dark:border-white/10">
                                    <Link href={`/pages/courses?course=${course.code.replace(' ', '-')}`} className={link}><BookOpen size={19} aria-hidden className={icon} />Course details</Link>
                                    <Link href={`/pages/seat-finder?course=${course.code.replace(' ', '-')}`} className={link}><Armchair size={19} aria-hidden className={icon} />See seats</Link>
                                    <Link href="/pages/gpa" className={link}><ClipboardList size={19} aria-hidden className={icon} />GPA calculator</Link>
                                </div>
                            </div>
                        </section>

                        <section aria-label="Compare courses" className="mt-20">
                            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b-[3px] border-burgundy pb-4">
                                <div><h2 className="text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">Compare courses</h2><p role="status" className={`mt-1 ${muted}`}>{plural(listed.length, 'course')}</p></div>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {plannedWithGrades.length > 0 && <button type="button" aria-pressed={mine} onClick={() => setMine(!mine)} className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition-colors ${mine ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'}`}>In my planner</button>}
                                    {[['Level', level, setLevel, [['', 'Any level'], ['2', '200 level'], ['3', '300 level'], ['4', '400 level']]], ['Order', sort, setSort, Object.entries(SORTS)]].map(([label, value, set, options]) => (
                                        <span key={label} className="relative">
                                            <select aria-label={label} value={value} onChange={(e) => { set(e.target.value); setShown(12); }} className="min-h-10 cursor-pointer appearance-none rounded-lg bg-transparent pl-3 pr-8 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10">{options.map(([key, name]) => <option key={key} value={key} className="text-slate-900">{name}</option>)}</select>
                                            <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                                        </span>
                                    ))}
                                </div>
                            </div>
                            <ul className="divide-y divide-slate-200 dark:divide-white/10">
                                {ranked.slice(0, shown).map((c) => (
                                    <li key={c.code}>
                                        <button type="button" onClick={() => show(c.code, true)} className="group grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-5 gap-y-2 px-2 py-3.5 text-left outline-none transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy dark:hover:bg-white/5 md:grid-cols-[minmax(0,1fr)_16rem_8.5rem_auto]">
                                            <span className="min-w-0"><span className="font-bold text-burgundy dark:text-[#e0687f]">{c.code}</span><span className="block truncate font-semibold">{titles.get(c.code)}</span></span>
                                            <Split grades={c.grades} className="max-md:order-4 max-md:col-span-3" />
                                            <span className="text-right text-sm"><span className="block text-base font-bold tabular-nums">{c.average.toFixed(2)} {c.letter}</span><span className={muted}>{c.total < FEW ? `Only ${c.total} grades` : `${pct(c.passed)} passed`}</span></span>
                                            <ChevronRight size={18} aria-hidden className="text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-burgundy dark:group-hover:text-rose-300" />
                                        </button>
                                    </li>
                                ))}
                            </ul>
                            {listed.length === 0 && <p className={`py-10 text-center ${muted}`}>No course fits those filters.</p>}
                            {ranked.length > shown && <div className="mt-6 text-center"><Button onClick={() => setShown(shown + 40)}>Show more</Button></div>}
                            <p className={`mt-6 max-w-[68ch] px-2 text-sm leading-relaxed ${muted}`}>Past grades depend on the professor, the exams and who took the class. They do not predict yours. Courses with fewer than {FEW} grades come last.</p>
                        </section>
                    </>
                )}
                <Link href="/insights/help" className="group mt-20 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-3xl bg-burgundy px-6 py-8 text-white transition-colors hover:bg-[#7a1d2f] sm:px-10">
                    <span className="max-w-xl"><span className="block text-2xl font-extrabold tracking-tight sm:text-3xl">Is your course missing?</span><span className="mt-1.5 block leading-relaxed">Share the grade table of a class you took. Your name, student ID and own grade are never sent.</span></span>
                    <span className="inline-flex min-h-12 items-center gap-2.5 rounded-xl bg-white px-5 font-bold text-burgundy"><Upload size={18} aria-hidden />Add grades<ArrowRight size={18} aria-hidden className="transition-transform group-hover:translate-x-1" /></span>
                </Link>
            </div>
        </div>
    );
}
