'use client';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X } from 'lucide-react';
import { loadCourses, useRecent } from '@/lib/courseList';
import { about, findAbout, topicWords, wordsOf } from '@/lib/courseWords.mjs';
import { usePlanner } from '@/lib/usePlanner';
import { Button, muted } from '../../degree-tracker/pathfinder/ui';
import Cabinet from './Cabinet';
import Entry from './Entry';

const SEASONS = [['', 'Any term'], ['F', 'Fall'], ['W', 'Winter'], ['S', 'Summer']];
const FEW = 40;
const number = (n) => n.toLocaleString('en-CA');
const plural = (n) => `${number(n)} ${n === 1 ? 'course' : 'courses'}`;
const subjectOf = (c) => c[0].split(' ')[0];
const byCode = (a, b) => a[0].localeCompare(b[0], 'en', { numeric: true });
const loadTexts = () => fetch('/course-words.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error('no file'))));

/** Every course with its description. The search, a drawer and the subject all narrow the same list. */
export default function TopicSearch({ sets, names, total }) {
    const topics = useMemo(() => sets.flatMap((s) => s.topics), [sets]);
    const [set, setSet] = useState(sets[0].name);
    const [topic, setTopic] = useState('');
    const [text, setText] = useState('');
    const [subject, setSubject] = useState('');
    const [season, setSeason] = useState('');
    const [level, setLevel] = useState('');
    const [opened, setOpened] = useState(null);
    const [shown, setShown] = useState(FEW);
    const [data, setData] = useState(null); // { courses, texts, topics } or 'failed'
    const list = useRef(null);
    const planner = usePlanner();
    const [, remember] = useRecent();

    /** Changes what is listed, and keeps the address in step so that a list can be shared. */
    const show = (next, keep) => {
        const home = sets.find((s) => s.topics.some((t) => t.id === next.topic));
        if (home) setSet(home.name);
        setTopic(next.topic ?? '');
        setText(next.q ?? '');
        setSubject(next.subject ?? '');
        setOpened(next.course ?? null);
        setShown(FEW);
        if (keep) return;
        const params = new URLSearchParams(Object.entries({ q: next.q?.trim(), topic: next.topic, subject: next.subject }).filter(([, v]) => v));
        window.history.replaceState(null, '', `${window.location.pathname}${params.size ? `?${params}` : ''}${next.course ? `#${next.course.replace(' ', '-')}` : ''}`);
    };

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        let place = '';
        try { place = decodeURIComponent(window.location.hash.slice(1)).toUpperCase().replace('-', ' '); } catch { /* not a course */ }
        const course = /^[A-Z]{3,4} \d{3,4}[A-Z]*$/.test(place) ? place : null;
        const q = params.get('q')?.trim();
        const wanted = topics.some((t) => t.id === params.get('topic')) ? params.get('topic') : '';
        const own = /^[A-Z]{3,4}$/i.test(params.get('subject') ?? '') ? params.get('subject').toUpperCase() : '';
        show(q || wanted || own ? { q, topic: q ? '' : wanted, subject: own, course } : course ? { q: course, course } : {}, true);
        let live = true;
        Promise.all([loadCourses(), loadTexts()]).then(([courses, texts]) => {
            if (!live) return;
            if (!courses.length) return setData('failed');
            const covers = Object.fromEntries(Object.entries(texts).map(([code, own]) => [code, about(own)]));
            setData({ courses: [...courses].sort(byCode), texts, covers });
        }).catch(() => live && setData('failed'));
        return () => { live = false; };
        // Only when the page first opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const query = useDeferredValue(text).trim();
    const words = useMemo(() => (query ? wordsOf(query) : topicWords(topic)), [query, topic]);
    const ready = data && data !== 'failed';
    const known = useMemo(() => new Set(ready ? data.courses.map(([code]) => code) : []), [ready, data]);
    const base = useMemo(() => {
        if (!ready) return [];
        if (!query && !topic) return data.courses;
        const { now, rest } = findAbout(data.courses, data.covers, words, query);
        return [...now, ...rest]; // courses in recent schedules first
    }, [ready, data, query, topic, words]);
    const fitting = useMemo(() => base.filter((c) => (!season || c[3].includes(season)) && (!level || (level === 'graduate') === !!c[4])), [base, season, level]);
    const subjects = useMemo(() => {
        const found = new Map();
        for (const c of fitting) found.set(subjectOf(c), (found.get(subjectOf(c)) ?? 0) + 1);
        return [...found].sort(([a], [b]) => a.localeCompare(b));
    }, [fitting]);
    const items = subject ? fitting.filter((c) => subjectOf(c) === subject) : fitting;

    const state = { q: text, topic, subject };
    const toTop = () => { const top = list.current.getBoundingClientRect().top; if (top < 0) list.current.scrollIntoView({ block: 'start' }); };
    const chooseSubject = (code) => { show({ ...state, subject: code }); toTop(); };
    const toggle = (code) => { const closing = opened === code; setOpened(closing ? null : code); if (!closing) remember(code); };
    const openCourse = (code) => { setSeason(''); setLevel(''); remember(code); show({ q: code, course: code }); list.current.scrollIntoView({ block: 'start' }); };
    const heading = query ? `“${query}”` : topics.find((t) => t.id === topic)?.name ?? (subject ? names[subject] ?? subject : 'Every course');
    const pill = (on) => `min-h-10 rounded-lg px-3 text-sm font-semibold transition-colors ${on ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'}`;
    const chooser = 'min-h-10 w-full cursor-pointer appearance-none rounded-lg border border-slate-300 bg-transparent pl-3 pr-9 text-sm font-semibold hover:border-slate-500 dark:border-white/20 dark:hover:border-white/40';
    const subjectRow = (code, label, count) => (
        <li key={code || 'all'}>
            <button type="button" aria-pressed={subject === code} onClick={() => chooseSubject(code)} className={`flex min-h-10 w-full items-baseline gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${subject === code ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'hover:bg-slate-100 dark:hover:bg-white/10'}`}>
                {code && <span className="w-11 shrink-0 font-bold">{code}</span>}
                <span className={`min-w-0 flex-1 truncate ${code ? '' : 'font-bold'}`}>{label}</span>
                <span className="shrink-0 tabular-nums opacity-70">{number(count)}</span>
            </button>
        </li>
    );

    return (
        <div className="topics min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{`
                .topics, .topics :is(h1, h2, h3, h4) { font-family: var(--font-jakarta), sans-serif; }
                .subject-list { scrollbar-width: thin; scrollbar-color: #94a3b8 transparent; }
                @media (prefers-reduced-motion: no-preference) { .course-open { animation: course-open 240ms ease-out; } }
                @keyframes course-open { from { opacity: 0; transform: translateY(-6px); } }
            `}</style>
            <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:pt-14">
                <header className="text-center">
                    <h1 className="text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-8xl">What do you want to <span className="text-burgundy dark:text-[#e0687f]">learn?</span></h1>
                    <p className={`mx-auto mt-5 max-w-xl text-balance text-lg leading-relaxed sm:text-xl ${muted}`}>All {number(total)} Concordia courses and what they cover. Type a topic or open a drawer.</p>
                </header>
                <label className="mx-auto mt-8 flex max-w-3xl cursor-text items-center gap-4 rounded-3xl border border-slate-300 bg-white px-5 transition-colors focus-within:border-burgundy hover:border-slate-500 dark:border-white/20 dark:bg-neutral-900 dark:hover:border-white/40 sm:px-7">
                    <Search size={22} aria-hidden className="shrink-0 text-slate-400" />
                    <span className="sr-only">A topic, or a course code</span>
                    <input value={text} onChange={(e) => show({ q: e.target.value })} onKeyDown={(e) => e.key === 'Escape' && show({})} placeholder="Machine learning, jazz" autoComplete="off" spellCheck={false} enterKeyHint="search" className="h-16 w-full min-w-0 bg-transparent text-xl font-bold tracking-tight outline-none placeholder:font-medium placeholder:text-slate-500 dark:placeholder:text-slate-400 sm:h-[4.5rem] sm:text-2xl" />
                    {text && <button type="button" aria-label="Clear" onClick={() => show({})} className="-mr-2 grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-slate-100 dark:hover:bg-white/10"><X size={19} aria-hidden /></button>}
                </label>

                <div role="group" aria-label="Area" className="mt-10 flex flex-wrap justify-center gap-1">
                    {sets.map((s) => <button key={s.name} type="button" aria-pressed={s.name === set} onClick={() => setSet(s.name)} className={`min-h-11 rounded-xl px-4 font-bold transition-colors sm:px-5 ${s.name === set ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10'}`}>{s.name}</button>)}
                </div>
                <Cabinet key={set} topics={sets.find((s) => s.name === set).topics} chosen={query ? '' : topic} onChoose={(id) => show(id === topic ? {} : { topic: id })} />

                <section ref={list} aria-label="Courses" className="mt-14 scroll-mt-24">
                    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b-[3px] border-burgundy pb-4">
                        <div className="min-w-0">
                            <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.03em] [overflow-wrap:anywhere] sm:text-4xl">{heading}</h2>
                            <p role="status" className={`mt-1 ${muted}`}>{data === null ? 'Opening the catalogue…' : ready ? `${plural(items.length)}${subject && (query || topic) ? ` in ${names[subject] ?? subject}` : ''}` : ''}</p>
                        </div>
                        <div className="flex w-full flex-wrap items-center gap-2 lg:w-auto">
                            <div role="group" aria-label="Usually offered in" className="flex flex-wrap gap-1">
                                {SEASONS.map(([key, label]) => <button key={key} type="button" aria-pressed={season === key} onClick={() => { setSeason(key); setShown(FEW); }} className={pill(season === key)}>{label}</button>)}
                            </div>
                            <span className="relative min-w-40 flex-1 lg:flex-none">
                                <select aria-label="Level" value={level} onChange={(e) => { setLevel(e.target.value); setShown(FEW); }} className={chooser}>
                                    <option value="" className="text-slate-900">All levels</option><option value="undergraduate" className="text-slate-900">Undergraduate</option><option value="graduate" className="text-slate-900">Graduate and other</option>
                                </select>
                                <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                            </span>
                            <span className="relative min-w-40 flex-1 lg:hidden">
                                <select aria-label="Subject" value={subject} onChange={(e) => chooseSubject(e.target.value)} className={chooser}>
                                    <option value="" className="text-slate-900">All subjects</option>
                                    {subject && !subjects.some(([code]) => code === subject) && <option value={subject} className="text-slate-900">{subject}</option>}
                                    {subjects.map(([code, n]) => <option key={code} value={code} className="text-slate-900">{code}{names[code] ? `, ${names[code]}` : ''} ({n})</option>)}
                                </select>
                                <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
                            </span>
                        </div>
                    </div>

                    {data === null && <div aria-hidden className="mt-6 space-y-4">{[0, 1, 2, 3].map((n) => <div key={n} className="h-28 animate-pulse rounded-xl bg-slate-100 dark:bg-white/5" />)}</div>}
                    {data === 'failed' && <p role="alert" className="py-10 text-center">The catalogue did not load. Refresh the page to try again.</p>}
                    {ready && (
                        <div className="gap-10 lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
                            <nav aria-label="Subjects" className="max-lg:hidden">
                                <ul className="subject-list sticky top-24 mt-5 max-h-[calc(100vh-8rem)] overflow-y-auto pb-6 pr-2">
                                    {subjectRow('', 'All subjects', fitting.length)}
                                    {subjects.map(([code, n]) => subjectRow(code, names[code] ?? '', n))}
                                </ul>
                            </nav>
                            <div className="min-w-0">
                                {items.length > 0 && <ul className="divide-y divide-slate-200 dark:divide-white/10">{items.slice(0, shown).map((c) => <Entry key={c[0]} course={c} text={data.texts[c[0]] ?? ''} words={words} open={opened === c[0]} onToggle={() => toggle(c[0])} onOpen={openCourse} known={known} planner={planner} />)}</ul>}
                                {items.length > shown && (
                                    <div className="mt-8 text-center">
                                        <Button onClick={() => setShown(shown + FEW)}>Show {Math.min(FEW, items.length - shown)} more</Button>
                                        <p className={`mt-2 text-sm ${muted}`}>{number(shown)} of {number(items.length)}</p>
                                    </div>
                                )}
                                {!items.length && (
                                    <div className={`py-14 text-center ${muted}`}>
                                        <p>{base.length ? 'No course here fits those filters.' : `No course mentions “${query}”. Try one simpler word.`}</p>
                                        <Button className="mt-4" onClick={() => { setSeason(''); setLevel(''); show(base.length ? { ...state, subject: '' } : {}); }}>{base.length ? 'Clear filters' : 'Show every course'}</Button>
                                    </div>
                                )}
                                <p className={`mt-10 max-w-[68ch] text-sm leading-relaxed ${muted}`}>Descriptions are Concordia’s own, and terms come from past schedules. Both can change, so check Seat Finder and your Student Hub before you register.</p>
                            </div>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
