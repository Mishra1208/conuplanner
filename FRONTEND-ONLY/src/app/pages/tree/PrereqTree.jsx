'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Armchair, BookOpen, ChartColumn, RotateCcw } from 'lucide-react';
import CoursePicker from '@/components/CoursePicker';
import { subjectName } from '@/data/subjects.mjs';
import { loadCourses } from '@/lib/courseList';
import { allPassed, CLEAR, MORE, opens, UNCLEAR, wayTo } from '@/lib/prereqs.mjs';
import { Button, Note, muted } from '../degree-tracker/pathfinder/ui';
import { Codes, loadDetails, termsText } from '../courses/CourseRow';
import Finish from './Finish';
import MetroMap from './MetroMap';

const PASSED = 'conu-planner:passed';
const FIRST = 'COMP 352';
const SHOWN = 6;
const COLOURS = ['#912338', '#2f6fa8', '#2f8a5b', '#b87a12', '#7a5aa6', '#4f6b7c'];
const readPassed = () => { try { return JSON.parse(localStorage.getItem(PASSED) ?? '[]').filter((c) => typeof c === 'string'); } catch { return []; } };
const either = (group) => (group.length > 3 ? `one of ${group.length} courses` : group.join(' or '));

/** One line of the network after this course: every course of one subject that asks for it. */
function NextLine({ subject, courses, colour, title, onOpen }) {
    const [all, setAll] = useState(false);
    const shown = all ? courses : courses.slice(0, SHOWN);
    return (
        <section aria-label={subject} className="min-w-0">
            <h3 className="text-lg font-extrabold leading-tight tracking-tight">{subject}</h3>
            <ul className="mt-3">
                {shown.map(([code, kind, others, more], i) => (
                    <li key={code} className="relative flex gap-3 pb-5">
                        {(i < shown.length - 1 || courses.length > shown.length) && <span aria-hidden className="absolute bottom-[-4px] left-[9px] top-2 w-[4px]" style={{ backgroundColor: colour }} />}
                        <span aria-hidden className="relative mt-0.5 h-[22px] w-[22px] shrink-0 rounded-full border-[5px] bg-white dark:bg-black" style={{ borderColor: colour }} />
                        <button type="button" onClick={() => onOpen(code)} className="group min-w-0 text-left leading-snug">
                            <span className="font-bold group-hover:text-burgundy dark:group-hover:text-rose-300">{code}</span> <span className={muted}>{title(code)}</span>
                            <span className="block text-sm font-semibold">{kind === 'named' ? 'Named in its rule' : others.length ? `Also needs ${others.slice(0, 2).map(either).join(' and ')}${others.length > 2 ? ` and ${others.length - 2} more` : ''}` : more ? 'Has another condition' : ''}</span>
                        </button>
                    </li>
                ))}
            </ul>
            {courses.length > SHOWN && <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="min-h-9 pl-[2.1rem] text-sm font-semibold text-burgundy underline underline-offset-4 dark:text-rose-300">{all ? 'Show fewer' : `Show ${courses.length - SHOWN} more`}</button>}
        </section>
    );
}

export default function PrereqTree() {
    const asked = (useSearchParams().get('code') ?? '').toUpperCase().replace(/[-+]/, ' ');
    const [courses, setCourses] = useState(null);
    const [table, setTable] = useState(null);
    const [picks, setPicks] = useState({});
    const [passed, setPassed] = useState(() => new Set());
    const [rule, setRule] = useState({ code: null, text: '' });
    const map = useRef(null);

    const load = useCallback(() => {
        setTable(null);
        Promise.all([loadCourses(), fetch('/prereqs.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error('no file'))))])
            .then(([list, rules]) => { if (!list.length) throw new Error('no list'); setCourses(list); setTable(rules); })
            .catch(() => setTable('failed'));
    }, []);
    useEffect(() => { load(); setPassed(new Set(readPassed())); }, [load]);

    const byCode = useMemo(() => new Map((courses ?? []).map((c) => [c[0], c])), [courses]);
    const missing = courses !== null && asked !== '' && !byCode.has(asked);
    const code = asked && !missing ? asked : FIRST;
    const ready = table !== null && table !== 'failed';

    useEffect(() => {
        const [subject, catalogue] = code.split(' ');
        let live = true;
        loadDetails(subject).then((all) => live && setRule({ code, text: all[catalogue]?.[1] ?? '' })).catch(() => live && setRule({ code, text: null }));
        return () => { live = false; };
    }, [code]);

    const way = useMemo(() => (ready ? wayTo(table, code, picks) : null), [ready, table, code, picks]);
    const done = useMemo(() => (way ? allPassed(way, passed) : new Set()), [way, passed]);
    const next = useMemo(() => {
        if (!way) return [];
        const had = new Set(way.stops.flatMap((s) => (s.course ? [s.course] : [])));
        const graduate = byCode.get(code)?.[4] === 1;
        const lines = new Map();
        for (const found of opens(table, code, had)) {
            const course = byCode.get(found[0]);
            if (!course || (course[4] === 1 && !graduate)) continue;
            const subject = found[0].split(' ')[0];
            (lines.get(subject) ?? lines.set(subject, []).get(subject)).push(found);
        }
        const own = code.split(' ')[0];
        return [...lines].sort((a, b) => (b[0] === own) - (a[0] === own) || b[1].length - a[1].length);
    }, [way, table, code, byCode]);

    const open = (to) => {
        window.history.pushState(null, '', `/pages/tree?code=${to.replace(' ', '-')}`);
        map.current?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    const savePassed = (set) => { setPassed(set); try { localStorage.setItem(PASSED, JSON.stringify([...set])); } catch { /* storage is off */ } };
    // Taking a mark away also takes it from the courses after it, or it would come straight back.
    const pass = (course, was) => {
        const set = new Set(passed);
        if (!was) set.add(course);
        else {
            const off = new Set([way.stops.find((s) => s.course === course).key]);
            for (let grew = true; grew;) { grew = false; for (const l of way.lines) if (off.has(l.from) && !off.has(l.to)) { off.add(l.to); grew = true; } }
            for (const s of way.stops) if (off.has(s.key)) s.group.forEach((c) => set.delete(c));
        }
        savePassed(set);
    };

    const title = (c) => byCode.get(c)?.[1] ?? '';
    const course = byCode.get(code);
    const state = way ? table[code]?.[2] ?? CLEAR : CLEAR;
    const before = way ? way.stops.length - 1 : 0;
    const left = before - done.size;
    const total = next.reduce((n, [, list]) => n + list.length, 0);
    const named = state === UNCLEAR ? table[code][0].map((g) => g[0]) : [];
    const link = 'inline-flex min-h-10 items-center gap-2 font-semibold hover:text-burgundy dark:hover:text-rose-300';
    const icon = 'text-burgundy dark:text-[#e0687f]';
    const more = state === MORE && 'The rule also asks for something that is not a course, so read it below.';

    return (
        <div className="tree min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{'.tree, .tree :is(h1, h2, h3) { font-family: var(--font-jakarta), sans-serif; }'}</style>
            <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:pt-14">
                <header className="text-center">
                    <h1 className="text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-8xl">Know what comes <span className="text-burgundy dark:text-[#e0687f]">first.</span></h1>
                    <p className={`mx-auto mt-5 max-w-xl text-balance text-lg leading-relaxed sm:text-xl ${muted}`}>Follow the line to any course, then see where it can take you next.</p>
                </header>
                <CoursePicker label="Find a course" courses={courses ?? []} onPick={open} />
                {missing && <Note tone="warn" className="mx-auto mt-5 max-w-3xl">We do not know the course {asked}. Here is {FIRST} instead.</Note>}
                {table === 'failed' && <div role="alert" className="mx-auto mt-8 max-w-3xl"><Note tone="warn">The courses did not load.</Note><Button onClick={load} className="mt-3">Try again</Button></div>}
                {table === null && <p role="status" className={`mt-14 text-center ${muted}`}>Loading the map…</p>}
                {ready && (
                    <>
                        <section ref={map} aria-label={`What comes before ${code}`} className="mt-12 scroll-mt-24">
                            <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 border-b-[3px] border-burgundy pb-4">
                                <div className="min-w-0 max-w-3xl">
                                    <h2 className="text-balance text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">{code} <span className="text-burgundy dark:text-[#e0687f]">{title(code)}</span></h2>
                                    <p role="status" className={`mt-1 ${muted}`}>
                                        {state === UNCLEAR ? 'Concordia’s rule for this course can be read in more than one way.' : before === 0 ? 'No course has to come first.' : left === 0 ? 'You have passed every course that comes first.' : done.size ? `${left} of ${before} courses still to pass.` : `${before} ${before === 1 ? 'course comes' : 'courses come'} first.`} {more}
                                    </p>
                                </div>
                                {done.size > 0 && <button type="button" onClick={() => savePassed(new Set([...passed].filter((c) => !way.stops.some((s) => s.group.includes(c)))))} className={`${link} text-sm`}><RotateCcw size={16} aria-hidden className={icon} />Clear my marks</button>}
                            </div>
                            {before > 0 && (
                                <div className={`mt-4 flex flex-wrap gap-x-7 gap-y-1 text-sm ${muted}`}>
                                    <span>Mark a circle when you have passed the course.</span>
                                    {way.lines.some((l) => l.same) && <span className="inline-flex items-center gap-2"><svg width="42" height="6" aria-hidden><path d="M3 3h38" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 11" /></svg>Can be taken in the same term</span>}
                                </div>
                            )}
                            <div className="mt-10">
                                <MetroMap key={code} way={way} done={done} title={title} known={(c) => byCode.has(c)} onOpen={open} onPass={pass} onPick={(key, c) => setPicks({ ...picks, [key]: c })}>
                                    <Finish code={code} title={title(code)} ride={before > 0} won={before > 0 && left === 0} wonText={state === CLEAR ? 'You unlocked it!' : 'Every course passed!'}
                                        facts={[course?.[2] > 0 && `${course[2]} credits`, course?.[3] ? termsText(course[3]) : 'Not in recent schedules'].filter(Boolean).join(', ')} />
                                </MetroMap>
                            </div>
                            <div className="mx-auto mt-8 grid max-w-4xl gap-x-12 gap-y-4 md:grid-cols-[minmax(0,1fr)_auto]">
                                <div>
                                    <h3 className="font-bold">Concordia’s rule</h3>
                                    <p className="mt-1 max-w-[68ch] leading-relaxed">{rule.code !== code ? 'Loading…' : rule.text === null ? 'The rule did not load. Open Course details to read it.' : rule.text ? <Codes text={rule.text} known={byCode} own={code} onOpen={open} /> : 'Concordia lists no rule for this course.'}</p>
                                    {named.length > 0 && <p className={`mt-2 ${muted}`}>It names {named.length === 1 ? named[0] : `${named.length} courses`}, but not in a way we can draw without guessing.</p>}
                                    <p className={`mt-2 max-w-[68ch] text-sm leading-relaxed ${muted}`}>You may already have some of these from CEGEP. Your own record in the Student Centre has the last word.</p>
                                </div>
                                <div className="flex flex-col items-start">
                                    <Link href={`/pages/courses?course=${code.replace(' ', '-')}`} className={link}><BookOpen size={19} aria-hidden className={icon} />Course details</Link>
                                    {course?.[3] && <Link href={`/pages/seat-finder?course=${code.replace(' ', '-')}`} className={link}><Armchair size={19} aria-hidden className={icon} />See seats</Link>}
                                    <Link href={`/insights?course=${code.replace(' ', '-')}`} className={link}><ChartColumn size={19} aria-hidden className={icon} />Past grades</Link>
                                </div>
                            </div>
                        </section>
                        <section aria-label={`What ${code} opens`} className="mt-20">
                            <div className="border-b-[3px] border-burgundy pb-4">
                                <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">Where it takes you</h2>
                                <p className={`mt-1 ${muted}`}>{total ? `${total} ${total === 1 ? 'course asks' : 'courses ask'} for ${code}.` : `No other course asks for ${code}.`}</p>
                            </div>
                            <div className="mt-8 grid items-start gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                                {next.map(([subject, list], i) => <NextLine key={`${code}${subject}`} subject={subjectName(subject) ?? subject} courses={list} colour={COLOURS[i % COLOURS.length]} title={title} onOpen={open} />)}
                            </div>
                        </section>
                    </>
                )}
            </div>
        </div>
    );
}
