'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { loadCourses, useRecent } from '@/lib/courseList';
import { findCourses } from '@/lib/courseSearch.mjs';
import { Button, muted } from '../degree-tracker/pathfinder/ui';
import Bookshelf from './Bookshelf';
import CourseRow from './CourseRow';
import { usePlanner } from '@/lib/usePlanner';

const SEASONS = [['', 'Any term'], ['F', 'Fall'], ['W', 'Winter'], ['S', 'Summer']];
const subjectOf = (code) => code.split(' ')[0];
const byNumber = (a, b) => a[0].localeCompare(b[0], 'en', { numeric: true });
const plural = (n) => `${n} ${n === 1 ? 'course' : 'courses'}`;

export default function CourseBrowser({ faculties, total }) {
    const [faculty, setFaculty] = useState(faculties[0].id);
    const [subject, setSubject] = useState('COMP');
    const [text, setText] = useState('');
    const [season, setSeason] = useState('');
    const [credits, setCredits] = useState('');
    const [opened, setOpened] = useState(null); // code of the open course
    const [shown, setShown] = useState(40); // results shown for a search
    const [courses, setCourses] = useState(null);
    const [failed, setFailed] = useState(false);
    const list = useRef(null);
    const planner = usePlanner();
    const [, remember] = useRecent();

    const query = text.trim();
    const names = useMemo(() => new Map(faculties.flatMap((f) => f.subjects.map((s) => [s.code, { ...s, faculty: f.id }]))), [faculties]);
    const known = useMemo(() => new Set((courses ?? []).map(([code]) => code)), [courses]);

    const go = (code) => { // to one subject
        setSubject(code);
        if (names.has(code)) setFaculty(names.get(code).faculty);
        setText('');
        setCredits('');
    };
    const address = (params) => window.history.replaceState(null, '', `/pages/courses${params ? `?${new URLSearchParams(params)}` : ''}`);
    const openCourse = (code) => {
        go(subjectOf(code));
        setSeason('');
        setOpened(code);
        remember(code);
        address({ course: code.replace(' ', '-') });
        // Once the row is drawn.
        setTimeout(() => document.getElementById(code.replace(' ', '-'))?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }), 80);
    };

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const [course, wanted, search] = ['course', 'subject', 'search'].map((k) => params.get(k)?.trim());
        const place = course?.toUpperCase().replace('-', ' ');
        if (search) setText(search);
        else if (wanted && /^[A-Z]{3,4}$/i.test(wanted)) go(wanted.toUpperCase());
        loadCourses().then((all) => {
            setCourses(all);
            setFailed(all.length === 0);
            if (place && all.some(([code]) => code === place)) openCourse(place);
            else if (place) setText(place);
        });
        // Only when the page first opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const fits = useMemo(() => (c) => (!season || c[3].includes(season)) && (!credits || String(c[2]) === credits), [season, credits]);
    const results = useMemo(() => (courses && query ? findCourses(courses, query, 500) : null), [courses, query]);
    const matches = useMemo(() => results && new Set(results.map(([code]) => subjectOf(code))), [results]);
    // The shelf follows the search to the faculty of the best match.
    const best = results?.map(([code]) => names.get(subjectOf(code))).find(Boolean);
    useEffect(() => { if (best) setFaculty(best.faculty); }, [best]);

    const own = useMemo(() => (results ?? (courses ?? []).filter(([code]) => subjectOf(code) === subject).sort(byNumber)), [results, courses, subject]);
    const amounts = useMemo(() => [...new Set(own.map((c) => c[2]).filter((n) => n > 0))].sort((a, b) => a - b), [own]);
    const fitting = own.filter(fits);
    const groups = useMemo(() => {
        const levels = new Map();
        const put = (name, c) => levels.set(name, [...(levels.get(name) ?? []), c]);
        for (const c of own.filter(fits)) put(c[4] ? 'Graduate and other courses' : c[3] ? `${/\d/.exec(c[0].split(' ')[1])?.[0] ?? ''}00 level` : 'Not in recent schedules', c);
        const last = ['Not in recent schedules', 'Graduate and other courses'];
        return [...levels].sort(([a], [b]) => last.indexOf(a) - last.indexOf(b) || a.localeCompare(b)).map(([name, items]) => ({ name, items, folded: last.includes(name) }));
    }, [own, fits]);

    const chooseSubject = (code) => {
        go(code);
        setOpened(null);
        address({ subject: code });
        const top = list.current.getBoundingClientRect().top;
        if (top > window.innerHeight * 0.75) list.current.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    };
    const type = (value) => { setText(value); setShown(40); setOpened(null); setCredits(''); address(value.trim() ? { search: value.trim() } : { subject }); };
    const toggle = (code) => {
        const closing = opened === code;
        setOpened(closing ? null : code);
        if (!closing) remember(code);
        address(closing ? (query ? { search: query } : { subject }) : { course: code.replace(' ', '-') });
    };
    const rows = (items) => (
        <ul className="divide-y divide-slate-200 dark:divide-white/10">
            {items.map((c) => <CourseRow key={c[0]} course={c} open={opened === c[0]} onToggle={() => toggle(c[0])} onOpen={openCourse} known={known} planner={planner} />)}
        </ul>
    );
    const shelf = faculties.find((f) => f.id === faculty);
    const name = names.get(subject)?.name ?? subject;

    return (
        <div className="courses min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{`
                .courses, .courses :is(h1, h2, h3, h4) { font-family: var(--font-jakarta), sans-serif; }
                @media (prefers-reduced-motion: no-preference) { .course-open { animation: course-open 240ms ease-out; } }
                @keyframes course-open { from { opacity: 0; transform: translateY(-6px); } }
            `}</style>
            <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:pt-14">
                <header className="text-center">
                    <h1 className="text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-8xl">Find your next <span className="text-burgundy dark:text-[#e0687f]">course.</span></h1>
                    <p className={`mx-auto mt-5 max-w-xl text-balance text-lg leading-relaxed sm:text-xl ${muted}`}>{total.toLocaleString('en-CA')}+ Concordia courses. Pull a book off the shelf, or search by code or name.</p>
                </header>

                <label className="mx-auto mt-8 flex max-w-3xl cursor-text items-center gap-4 rounded-3xl border border-slate-300 bg-white px-5 transition-colors focus-within:border-burgundy dark:border-white/15 dark:bg-neutral-900 sm:px-7">
                    <Search size={22} aria-hidden className="shrink-0 text-slate-400" />
                    <span className="sr-only">Search courses by code or name</span>
                    <input value={text} onChange={(e) => type(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && type('')} placeholder="COMP 352, psychology, film" autoComplete="off" spellCheck={false} enterKeyHint="search" className="h-16 w-full min-w-0 bg-transparent text-xl font-bold tracking-tight outline-none placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 sm:h-[4.5rem]" />
                    {text && <button type="button" aria-label="Clear the search" onClick={() => type('')} className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-slate-100 dark:hover:bg-white/10"><X size={19} /></button>}
                </label>

                <div role="group" aria-label="Faculty" className="mt-10 grid grid-cols-2 gap-1 sm:flex sm:flex-wrap sm:justify-center">
                    {faculties.map((f) => <button key={f.id} type="button" aria-pressed={f.id === faculty} onClick={() => { setFaculty(f.id); if (query) type(''); if (!f.subjects.some((s) => s.code === subject)) { go(f.subjects[0].code); setOpened(null); address({ subject: f.subjects[0].code }); } }} className={`min-h-11 rounded-xl px-4 font-bold transition-colors sm:px-5 ${f.id === faculty ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'}`}>{f.name}</button>)}
                </div>
                <div className="mt-1"><Bookshelf key={faculty} subjects={shelf.subjects} chosen={query ? null : subject} matches={matches} onChoose={chooseSubject} /></div>

                <section ref={list} aria-label={query ? 'Search results' : name} className="mt-12 scroll-mt-24">
                    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b-[3px] border-burgundy pb-4">
                        <div className="min-w-0">
                            <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">{query ? `“${query}”` : name}</h2>
                            <p role="status" className={`mt-1 ${muted}`}>{courses === null ? 'Loading courses…' : query ? `${plural(fitting.length)}${results.length === 500 ? ' or more' : ''} found` : `${name === subject ? '' : `${subject}, `}${plural((names.has(subject) ? fitting.filter((c) => c[3] && !c[4]) : fitting).length)}`}</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                            <div role="group" aria-label="Usually offered in" className="flex flex-wrap gap-1">
                                {SEASONS.map(([key, label]) => <button key={key} type="button" aria-pressed={season === key} onClick={() => setSeason(key)} className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition-colors ${season === key ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'}`}>{label}</button>)}
                            </div>
                            {amounts.length > 1 && (
                                <span className="relative">
                                    <select aria-label="Credits" value={credits} onChange={(e) => setCredits(e.target.value)} className="min-h-10 cursor-pointer appearance-none rounded-lg bg-transparent pl-3 pr-8 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10">
                                        <option value="" className="text-slate-900">Any credits</option>
                                        {amounts.map((n) => <option key={n} value={n} className="text-slate-900">{n} {n === 1 ? 'credit' : 'credits'}</option>)}
                                    </select>
                                    <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                                </span>
                            )}
                        </div>
                    </div>

                    {courses === null && <div aria-hidden className="mt-4 space-y-3">{[0, 1, 2, 3, 4].map((n) => <div key={n} className="h-12 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" />)}</div>}
                    {failed && <p role="alert" className="py-10 text-center">The course list did not load. Refresh the page to try again.</p>}
                    {courses !== null && !failed && fitting.length === 0 && (
                        <div className={`py-12 text-center ${muted}`}>
                            <p>{own.length ? 'No course here fits those filters.' : `No course matches “${query || subject}”. Try part of the code or the name.`}</p>
                            {own.length > 0 && <Button className="mt-4" onClick={() => { setSeason(''); setCredits(''); }}>Clear filters</Button>}
                        </div>
                    )}
                    {query ? (
                        <>
                            {rows(fitting.slice(0, shown))}
                            {fitting.length > shown && <div className="mt-6 text-center"><Button onClick={() => setShown(shown + 60)}>Show more</Button></div>}
                        </>
                    ) : groups.map(({ name: level, items, folded }) => {
                        const holdsOpen = items.some((c) => c[0] === opened);
                        return folded ? (
                            <details key={`${subject}${level}${holdsOpen}`} open={holdsOpen} className="group/fold mt-8">
                                <summary className="flex cursor-pointer list-none items-center gap-3 border-b border-slate-200 px-2 py-3 text-xl font-bold tracking-tight hover:text-burgundy dark:border-white/10 dark:hover:text-rose-300 [&::-webkit-details-marker]:hidden"><h3>{level}</h3><span className={`text-sm font-medium ${muted}`}>{items.length}</span><ChevronDown size={18} aria-hidden className="ml-auto text-slate-400 transition-transform group-open/fold:rotate-180" /></summary>
                                {rows(items)}
                            </details>
                        ) : (
                            <div key={level} className="mt-8">
                                <h3 className="px-2 text-xl font-bold tracking-tight">{level} <span className={`ml-1 text-sm font-medium ${muted}`}>{items.length}</span></h3>
                                <div className="mt-1.5 border-t border-slate-200 dark:border-white/10">{rows(items)}</div>
                            </div>
                        );
                    })}
                    {courses?.length > 0 && <p className={`mt-10 max-w-[68ch] px-2 text-sm leading-relaxed ${muted}`}>Descriptions and rules come from Concordia’s course data, and terms from past schedules. Both can change, so check Seat Finder and your Student Hub before you register.</p>}
                </section>
            </div>
        </div>
    );
}
