'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { ArrowRight, ChevronDown, Clock, Search } from 'lucide-react';
import Link from 'next/link';
import { flushSync } from 'react-dom';
import { groupByKind, nextMove, sectionName, verdict } from '@/lib/seatFacts.mjs';
import { courseInsights, pairTutorials } from '@/lib/seatInsights.mjs';
import { currentTerm, isTermOpen, termLabel } from '@/lib/terms.mjs';
import { loadCourses, useRecent } from '@/lib/courseList';
import { useTerms } from '@/lib/useTerms';
import { buildWatchLink, parseWatchLink } from '@/lib/watchLink.mjs';
import BugReport from '../degree-tracker/pathfinder/BugReport';
import { Button, Note, card, muted } from '../degree-tracker/pathfinder/ui';
import AlertDialog from './AlertDialog';
import BetaPlan from './BetaPlan';
import CourseField, { COURSE } from './CourseField';
import Insights from './Insights';
import NoClasses from './NoClasses';
import SeatCard, { SeatRow } from './SeatCard';

// Hidden until the seat test (/testing) has enough data. Set to true to show
// "Will it open?" and the Share button. Links already shared keep working.
const SHOW_SEAT_EXTRAS = false;
// Waitlist times wait for Beta 2: seen only over the holidays so far.
// Set to true once they still hold after Concordia reopens in January 2027.
const SHOW_WAITLIST_TIMES = false;

const FILTERS = [['all', 'All'], ['open', 'Open'], ['clear', 'No waitlist or reserve'], ['full', 'Full']];
const canAlert = (term, section) => isTermOpen(term) && ['Closed', 'Waitlist'].includes(section.status);
const EXAMPLES = ['POLI 208', 'COMP 352', 'ENGR 245'];

const getJson = async (path, query) => {
    const res = await fetch(`${path}?${new URLSearchParams(query)}`);
    return res.ok ? res.json() : null;
};

/** Tutorials under the lecture they go with, [['S', [...]], ['X', [...]]]. Anything else is one list without a name. */
function byLecture(sections, pairs) {
    const lectures = [...new Set(sections.map((s) => pairs[s.classNbr] ?? 'other'))].sort((a, b) => (a === 'other') - (b === 'other'));
    return lectures.length === 1 && lectures[0] === 'other' ? [['', sections]] : lectures.map((lecture) => [lecture, sections.filter((s) => (pairs[s.classNbr] ?? 'other') === lecture)]);
}

export default function SeatFinderPage() {
    const { user } = useUser();
    const [term, setTerm] = useState(() => currentTerm().code);
    const [course, setCourse] = useState('');
    const [results, setResults] = useState(null);
    const [facts, setFacts] = useState({}); // by class number
    const [history, setHistory] = useState({});
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [searched, setSearched] = useState(null); // the course the results belong to
    const [filter, setFilter] = useState('all');
    const [linkedClass, setLinkedClass] = useState(null); // class number from a watch link
    const [copiedClass, setCopiedClass] = useState(null);
    const [alertFor, setAlertFor] = useState(null);
    const [viewed, setViewed] = useState(null); // the lecture whose tutorials were asked for
    const [reporting, setReporting] = useState(false);
    const latestSearch = useRef(0);
    const [recent, remember] = useRecent();
    const [courses, setCourses] = useState(null); // for the name of the course

    const search = async (query, classToOpen = null) => {
        const id = ++latestSearch.current;
        const isLatest = () => id === latestSearch.current;
        setLoading(true);
        setError('');
        setResults(null);
        setFacts({});
        setHistory({});
        setFilter('all');
        setSearched(query);
        setLinkedClass(classToOpen);
        setViewed(null);
        loadCourses().then(setCourses);
        // Extra information only: if it fails, the live statuses still show.
        const extra = isTermOpen(query.term)
            ? getJson('/api/seat-facts', query).then((data) => data?.classes ?? {}).catch(() => ({}))
            : Promise.resolve({});
        if (SHOW_SEAT_EXTRAS && isTermOpen(query.term)) getJson('/api/seat-history', query).then((data) => data && isLatest() && setHistory(data.sections)).catch(() => {});
        try {
            const res = await fetch('/api/check-seats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(query) });
            const data = await res.json();
            if (!data.success) throw new Error('failed');
            // Shown together, so a class never says plain "Open" and then changes.
            const known = await Promise.race([extra, new Promise((resolve) => setTimeout(() => resolve(null), 4000))]);
            if (!isLatest()) return;
            setFacts(known ?? {});
            if (!known) extra.then((late) => isLatest() && setFacts(late));
            setResults(data.data);
            // From a watch link: offer the alert straight away if the class is full.
            const linked = data.data.find((s) => s.classNbr === classToOpen);
            if (linked && canAlert(query.term, linked)) setAlertFor(linked);
        } catch {
            if (isLatest()) setError('Concordia’s class search did not answer. Wait a moment and try again.');
        } finally {
            if (isLatest()) setLoading(false);
        }
    };

    const submit = (text) => {
        const match = COURSE.exec(text.trim().toUpperCase());
        if (!match) return setError('Type a course code like COMP 352, or pick a course from the list.');
        setCourse(`${match[1]} ${match[2]}`);
        remember(`${match[1]} ${match[2]}`);
        search({ term, subject: match[1], number: match[2] });
        return true;
    };

    const openWatchLink = () => {
        const params = new URLSearchParams(window.location.search);
        const link = parseWatchLink(window.location.search);
        // The home page's search sends just the course.
        if (!link && params.has('course') && !params.has('class')) return submit(params.get('course')) === true;
        if (!link) return false;
        setTerm(link.query.term);
        setCourse(`${link.query.subject} ${link.query.number}`);
        search(link.query, link.classNbr);
        return true;
    };
    const linkOpened = useRef(false);
    useEffect(() => {
        linkOpened.current = openWatchLink();
        // Only when the page first opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // A term from a link stays in the list even after it closes.
    const terms = useTerms((t) => t.code === term, () => {
        if (linkOpened.current || openWatchLink()) return; // the link may be for a term we had not heard of
        setTerm((chosen) => (isTermOpen(chosen) ? chosen : currentTerm().code));
    });

    const viewTutorials = (lecture) => {
        flushSync(() => { setFilter('all'); setViewed(null); }); // a filter may be hiding them
        const heading = document.getElementById(`tutorials-${lecture}`);
        heading.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        heading.focus({ preventScroll: true });
        setViewed(lecture);
    };

    const share = async (section) => {
        const url = buildWatchLink(window.location.origin, searched, section.classNbr);
        const text = `Watch ${searched.subject} ${searched.number} ${section.section} and get an email when a seat opens:`;
        try {
            // Phones get their share menu; computers copy the link.
            if (navigator.share && window.matchMedia('(pointer: coarse)').matches) return await navigator.share({ text, url });
            await navigator.clipboard.writeText(url);
            setCopiedClass(section.classNbr);
            setTimeout(() => setCopiedClass(null), 2000);
        } catch (err) {
            // Closing the share menu is not an error.
            if (err.name !== 'AbortError') window.prompt('Copy this link:', url);
        }
    };

    const { counts, groups, totals, scarce, pairs, insights } = useMemo(() => {
        const matches = {
            all: () => true,
            open: (s) => s.status === 'Open',
            clear: (s) => verdict(s.status, facts[s.classNbr]).tone === 'good',
            full: (s) => ['Closed', 'Waitlist'].includes(s.status),
        };
        const list = results ?? [];
        const all = groupByKind(list);
        return {
            counts: Object.fromEntries(FILTERS.map(([key]) => [key, list.filter(matches[key]).length])),
            groups: groupByKind(list.filter(matches[filter])).groups,
            totals: Object.fromEntries(all.groups.map((g) => [g.kind, `${g.open} of ${g.sections.length} open`])),
            scarce: all.scarce,
            pairs: pairTutorials(list),
            insights: courseInsights(list, facts),
        };
    }, [results, facts, filter]);

    const title = courses?.find(([code]) => code === `${searched?.subject} ${searched?.number}`)?.[1];
    const courseName = searched && `${searched.subject} ${searched.number}`;
    return (
        <div className="seat-finder min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{'.seat-finder, .seat-finder :is(h1, h2, h3, h4) { font-family: var(--font-jakarta), sans-serif; } @keyframes seat-found { 25%, 70% { box-shadow: 0 0 0 3px #f3c14b; } } .seat-found { animation: seat-found 2.4s ease-out .35s; }'}</style>
            <div className="mx-auto max-w-4xl px-4 pb-28 pt-12 sm:px-6 sm:pt-20">
                <header className="text-center">
                    <span className="inline-flex items-center gap-2.5 rounded-full border border-burgundy/20 bg-burgundy/5 py-1.5 pl-1.5 pr-4 text-sm font-semibold text-burgundy dark:border-white/15 dark:bg-white/5 dark:text-rose-200"><span className="rounded-full bg-[#f3c14b] px-3 py-1 text-sm font-extrabold leading-none tracking-wide text-[#3b2702]">BETA 1</span>Concordia, {termLabel(term)}</span>
                    <h1 className="mt-6 text-6xl font-extrabold leading-none tracking-[-0.045em] sm:text-8xl">Seat <span className="text-burgundy dark:text-[#e0687f]">Finder</span></h1>
                    <p className={`mx-auto mt-6 max-w-xl text-balance text-lg leading-relaxed sm:text-xl ${muted}`}>Know what “Open” really means. See who is waiting and which seats are reserved, before you try to register.</p>
                </header>

                <form onSubmit={(e) => { e.preventDefault(); submit(course); }} className="mt-10 grid rounded-3xl border border-slate-300 bg-white p-2 transition-colors focus-within:border-burgundy dark:border-white/15 dark:bg-neutral-900 sm:grid-cols-[13rem_1fr_auto] sm:items-stretch">
                    <label className="relative block border-b border-slate-200 px-4 py-3 dark:border-white/10 sm:border-b-0 sm:border-r">
                        <span className={`block text-xs font-semibold ${muted}`}>Term</span>
                        <select value={term} onChange={(e) => { setTerm(e.target.value); latestSearch.current++; setLoading(false); setResults(null); }} className="mt-0.5 w-full cursor-pointer appearance-none rounded-md bg-transparent pr-7 text-lg font-bold tracking-tight outline-none focus-visible:underline focus-visible:decoration-burgundy focus-visible:decoration-2 focus-visible:underline-offset-4">
                            {terms.map((t) => <option key={t.code} value={t.code} className="text-slate-900">{t.label}</option>)}
                        </select>
                        <ChevronDown size={18} aria-hidden className="pointer-events-none absolute bottom-4 right-4 text-slate-500" />
                    </label>
                    <CourseField value={course} onChange={setCourse} onPick={submit} />
                    <Button type="submit" look="primary" disabled={loading} className="min-h-14 rounded-2xl px-8 text-base"><Search size={18} />{loading ? 'Checking…' : 'Find seats'}</Button>
                </form>

                {!results && !loading && !error && (
                    <div className={`mt-6 flex flex-wrap items-center justify-center gap-2 text-sm ${muted}`}>{recent.length ? <span className="inline-flex items-center gap-1.5"><Clock size={15} aria-hidden />Recent</span> : 'Try'}
                        {(recent.length ? recent : EXAMPLES).map((example) => <Button key={example} className="min-h-9 px-4 py-1" onClick={() => submit(example)}>{example}</Button>)}
                    </div>
                )}
                {error && <div role="alert" className="mt-6"><Note tone="warn">{error}</Note></div>}
                {loading && (
                    <div role="status" className="mt-10 space-y-3"><span className="sr-only">Checking seats</span>
                        {[0, 1, 2].map((n) => <div key={n} className="h-32 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />)}
                    </div>
                )}

                {results && (
                    <section className="mt-10" aria-label={`${courseName} classes`}>
                        <div className="flex flex-wrap items-end justify-between gap-4 border-b-[3px] border-burgundy pb-4">
                            <div>
                                <h2 className="text-balance text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">{courseName} {title && <span className="text-burgundy dark:text-[#e0687f]">{title}</span>}</h2>
                                <p className={`mt-1 text-sm ${muted}`}>{termLabel(searched.term)}{results.length > 0 && ', open or full checked just now'}</p>
                                {title && (
                                    <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-burgundy dark:text-rose-300">
                                        {[['Prerequisites', `/pages/tree?code=${encodeURIComponent(courseName)}`], ['Past grades', `/insights?course=${encodeURIComponent(courseName)}`]].map(([label, href]) => <Link key={label} href={href} className="inline-flex min-h-9 items-center gap-1.5 hover:underline">{label}<ArrowRight size={15} aria-hidden /></Link>)}
                                    </p>
                                )}
                            </div>
                            {results.length > 0 && (
                                <div role="group" aria-label="Show" className="flex flex-wrap gap-1.5">
                                    {FILTERS.map(([key, label]) => (
                                        <button key={key} type="button" aria-pressed={filter === key} disabled={counts[key] === 0} onClick={() => setFilter(key)} className={`min-h-9 rounded-lg px-3 text-sm font-semibold transition-colors disabled:opacity-40 ${filter === key ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'text-slate-700 enabled:hover:bg-slate-100 dark:text-slate-300 dark:enabled:hover:bg-white/10'}`}>{label} <span className="font-medium tabular-nums opacity-70">{counts[key]}</span></button>
                                    ))}
                                </div>
                            )}
                        </div>
                        {results.length === 0 && <NoClasses course={courseName} term={termLabel(searched.term)} courses={courses} onPick={submit} />}
                        {results.length > 0 && isTermOpen(searched.term) && <Insights key={courseName} insights={insights} sections={results} facts={facts} term={termLabel(searched.term)} />}
                        {scarce.length > 0 && <Note tone="warn" className="mt-5">A lecture is open, but only {scarce.map((g) => `${g.open} of ${g.sections.length} ${g.kind.toLowerCase()}`).join(' and ')} {scarce.length === 1 && scarce[0].open === 1 ? 'is' : 'are'} open. If you need one to register, check it first.</Note>}
                        {SHOW_WAITLIST_TIMES && isTermOpen(searched.term) && results.some((s) => facts[s.classNbr]?.numbers?.waitlisted > 0) && (
                            <p className="mt-5 flex items-start gap-2.5 text-sm leading-relaxed"><Clock size={16} aria-hidden className="mt-[3px] shrink-0 text-slate-500 dark:text-slate-400" /><span>Waitlists usually move every 4 hours. <span className="font-semibold">Next: around {nextMove()}.</span></span></p>
                        )}
                        {groups.map(({ kind, sections, sections: { length: total } }) => (
                            <div key={kind} className="mt-8">
                                <h3 className="flex flex-wrap items-baseline gap-x-3 text-xl font-bold tracking-tight">{kind}<span className={`text-sm font-medium ${muted}`}>{totals[kind]}</span></h3>
                                {byLecture(sections, pairs).map(([lecture, sections]) => (
                                <div key={lecture}>
                                {lecture && (
                                    <h4 id={`tutorials-${lecture}`} tabIndex={-1} className="mt-6 flex scroll-mt-24 flex-wrap items-center gap-x-3 gap-y-1 outline-none">
                                        <span className={`rounded-lg px-3 py-1.5 text-base font-bold leading-none tracking-tight ${lecture === 'other' ? 'bg-slate-200 text-slate-900 dark:bg-white/15 dark:text-white' : 'bg-burgundy text-white'}`}>{lecture === 'other' ? 'Other tutorials' : `With Lecture ${lecture}`}</span>
                                        {filter === 'all' && <span className={`text-sm font-medium ${muted}`}>{sections.filter((s) => s.status === 'Open').length} of {sections.length} open</span>}
                                    </h4>
                                )}
                                <ul className={kind === 'Lectures' || total === 1 ? 'mt-3 space-y-3' : `${card} mt-3 divide-y divide-slate-200 overflow-hidden dark:divide-white/10 ${lecture && viewed === lecture ? 'seat-found' : ''}`}>
                                    {sections.map((section) => (kind !== 'Lectures' && total > 1 ? (
                                        <SeatRow key={section.classNbr} section={section} facts={facts[section.classNbr]} highlighted={section.classNbr === linkedClass} canAlert={canAlert(searched.term, section)} onAlert={() => setAlertFor(section)} />
                                    ) : (
                                        <SeatCard key={section.classNbr} section={section} facts={facts[section.classNbr]} tutorials={kind === 'Lectures' ? results.filter((t) => pairs[t.classNbr] && `Lecture ${pairs[t.classNbr]}` === sectionName(section.section).name) : null} onTutorials={() => viewTutorials(sectionName(section.section).name.replace('Lecture ', ''))} summary={history[section.classNbr]} highlighted={section.classNbr === linkedClass} canAlert={canAlert(searched.term, section)} onAlert={() => setAlertFor(section)} onShare={SHOW_SEAT_EXTRAS && isTermOpen(searched.term) ? () => share(section) : null} copied={copiedClass === section.classNbr} />
                                    )))}
                                </ul>
                                </div>
                                ))}
                            </div>
                        ))}
                        {results.length > 0 && (
                            <p className={`mt-8 text-sm leading-relaxed ${muted}`}>Seat numbers and notes come from Concordia’s class pages and can be up to a day old. We can’t see your program or prerequisites, so “Open” is not a promise that you can register. <button type="button" onClick={() => setReporting(true)} className="font-semibold text-slate-900 underline underline-offset-2 dark:text-white">Something wrong?</button></p>
                        )}
                    </section>
                )}
                {!results && !loading && !error && <BetaPlan />}
            </div>
            {alertFor && <AlertDialog course={searched} section={alertFor} reserved={!!facts[alertFor.classNbr]?.reserved && !facts[alertFor.classNbr].reserved.passed} email={user?.primaryEmailAddress?.emailAddress ?? ''} onClose={() => setAlertFor(null)} />}
            {reporting && <BugReport program={`Seat Finder, ${courseName}, ${termLabel(searched.term)}`} entry="regular" onClose={() => setReporting(false)} />}
        </div>
    );
}
