'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Armchair, ArrowRight, BookOpen, Clock, Network, Search } from 'lucide-react';
import { Button } from '@/app/pages/degree-tracker/pathfinder/ui';
import { loadCourses, useRecent } from '@/lib/courseList';
import { findCourses } from '@/lib/courseSearch.mjs';

const COURSE = /^([A-Z]{3,4})[\s-]*(\d{3,4}[A-Z]?)$/;
const EXAMPLES = ['COMP 352', 'POLI 208', 'ENGR 245'];
const HINTS = ['COMP 352', 'data structures', 'finance', 'ENGR 245', 'psychology']; // typed out in the empty box
const seatsOf = (code) => `/pages/seat-finder?course=${code.replace(' ', '-')}`;
const catalogOf = (search) => `/pages/courses?${new URLSearchParams({ search })}`;
const actionsFor = (code) => [
    ...(COURSE.test(code) ? [[Armchair, 'See seats', 'Open, waiting and reserved', seatsOf(code)]] : []),
    [BookOpen, 'Course details', 'Description and prerequisites', `/pages/courses?course=${code.replace(' ', '-')}`],
    [Network, 'What it unlocks', 'Its prerequisite tree', `/pages/tree?code=${code.replace(' ', '-')}`],
];

/** Types the examples out in the empty box, one letter at a time, until someone uses it. */
function useHint(quiet) {
    const [hint, setHint] = useState(HINTS[0]);
    useEffect(() => {
        if (quiet || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return setHint(HINTS[0]);
        let word = 0;
        let letters = HINTS[0].length;
        let step = -1;
        let timer = setTimeout(tick, 2400);
        function tick() {
            letters += step;
            setHint(HINTS[word].slice(0, letters));
            let wait = step > 0 ? 85 : 35;
            if (letters === 0) { word = (word + 1) % HINTS.length; step = 1; wait = 250; }
            else if (step > 0 && letters === HINTS[word].length) { step = -1; wait = 2400; }
            timer = setTimeout(tick, wait);
        }
        return () => clearTimeout(timer);
    }, [quiet]);
    return hint;
}

const nothing = () => {};

/**
 * One box for every course: suggestions while typing, and three ways to go from the one that is picked.
 * `onShow` hears the text or course on show. `overlay` is for the menu's pop-up: it takes the focus, hides the shortcuts and calls `onLeave` when a page is picked.
 */
export default function CourseSearch({ onShow = nothing, onLeave = nothing, overlay = false }) {
    const router = useRouter();
    const pathname = usePathname();
    const id = useId();
    const box = useRef(null);
    const input = useRef(null);
    const panel = useRef(null);
    const [text, setText] = useState('');
    const [courses, setCourses] = useState(null);
    const [open, setOpen] = useState(false);
    const [at, setAt] = useState(0);
    const [recent, remember] = useRecent();
    const hint = useHint(open || text !== '');

    const found = useMemo(() => (courses ? findCourses(courses, text) : []), [courses, text]);
    const course = found[at];
    const showing = open && text.trim() !== '' && courses !== null;

    useEffect(() => { if (overlay) input.current.focus(); }, [overlay]);
    useEffect(() => {
        if (!open) return;
        const outside = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
        document.addEventListener('pointerdown', outside);
        document.addEventListener('focusin', outside);
        return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('focusin', outside); };
    }, [open]);
    // Slides the page up when the suggestions would be below the screen.
    useEffect(() => {
        if (showing) panel.current.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }, [showing]);
    // The windows of Hall spell the course that is picked, or what is typed so far.
    useEffect(() => { onShow(showing && course ? course[0] : text); }, [onShow, showing, course, text]);

    const start = () => { setOpen(true); loadCourses().then(setCourses); };
    const type = (value) => { setText(value); setAt(0); start(); };
    const go = (href, code) => {
        if (code) remember(code);
        onLeave();
        setOpen(false);
        const to = new URL(href, window.location.href);
        if (to.pathname !== pathname) return router.push(href);
        // These pages read the address only when they load, so the same page is loaded again.
        const reload = to.search === window.location.search;
        window.location.href = href;
        if (reload) window.location.reload();
    };
    const follow = (href, code) => (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return; // a new tab
        e.preventDefault();
        go(href, code);
    };
    const pick = (i) => { setAt(i); input.current.focus(); };

    const submit = (e) => {
        e.preventDefault();
        const typed = COURSE.exec(text.trim().toUpperCase());
        const code = (showing && course?.[0]) || (typed && `${typed[1]} ${typed[2]}`);
        if (code) go(actionsFor(code)[0][3], code);
        else if (text.trim()) go(catalogOf(text.trim()));
        else input.current.focus();
    };
    const keys = (e) => {
        if (e.key === 'Escape') return setOpen(false);
        if (!found.length || !showing || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
        e.preventDefault();
        setAt((at + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length);
    };
    const chips = recent.length ? recent : EXAMPLES;

    return (
        <>
            <div ref={box} className="relative z-20 mx-auto max-w-3xl text-left">
                <form onSubmit={submit} role="search" className={`flex items-stretch border bg-white p-2 transition-colors dark:bg-neutral-900 ${showing ? 'rounded-t-3xl border-burgundy' : 'rounded-3xl border-slate-300 focus-within:border-burgundy dark:border-white/15'}`}>
                    <label className="flex min-w-0 flex-1 cursor-text items-center gap-3 px-3 sm:gap-4 sm:px-5">
                        <Search size={22} aria-hidden className="shrink-0 text-slate-400" />
                        <span className="sr-only">Find a course by code or name</span>
                        <input ref={input} value={text} onChange={(e) => type(e.target.value)} onFocus={start} onClick={start} onKeyDown={keys} placeholder={open ? 'Course code or name' : hint}
                            role="combobox" aria-autocomplete="list" aria-expanded={showing} aria-controls={`${id}list`} aria-activedescendant={showing && course ? `${id}${at}` : undefined} autoComplete="off" spellCheck={false} enterKeyHint="search"
                            className="h-14 w-full min-w-0 bg-transparent text-xl font-bold tracking-tight outline-none placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 sm:h-16" />
                    </label>
                    <Button type="submit" look="primary" className="rounded-2xl px-5 text-base sm:px-9"><span className="max-sm:sr-only">Search</span><ArrowRight size={20} aria-hidden className="sm:hidden" /></Button>
                </form>

                {showing && (
                    <div ref={panel} className={`search-panel absolute inset-x-0 top-full scroll-mb-4 overflow-hidden ${overlay ? 'max-h-[calc(100dvh-11rem)] !overflow-y-auto' : ''} rounded-b-3xl border border-t-0 border-burgundy bg-white dark:bg-neutral-900`}>
                        {course ? (
                            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
                                <ul id={`${id}list`} role="listbox" aria-label="Courses" className="min-w-0 p-2 max-md:order-2 max-md:border-t max-md:border-slate-200 max-md:dark:border-white/10">
                                    {found.map(([code, title], i) => (
                                        <li key={code} id={`${id}${i}`} role="option" aria-selected={i === at} onPointerMove={(e) => e.pointerType === 'mouse' && i !== at && setAt(i)} onClick={() => pick(i)}
                                            className={`flex cursor-pointer items-baseline gap-3 rounded-xl px-3 py-2.5 ${i === at ? 'bg-slate-100 dark:bg-white/10' : ''}`}>
                                            <span className={`w-[5.75rem] shrink-0 font-bold ${i === at ? 'text-burgundy dark:text-[#e0687f]' : ''}`}>{code}</span>
                                            <span className="truncate text-slate-600 dark:text-slate-400">{title}</span>
                                        </li>
                                    ))}
                                </ul>
                                <div className="min-w-0 p-5 md:border-l md:border-slate-200 md:dark:border-white/10">
                                    <div key={course[0]} className="search-card">
                                        <p className="text-2xl font-extrabold tracking-[-0.03em]">{course[0]}</p>
                                        <p className="mt-0.5 leading-snug text-slate-600 dark:text-slate-400">{course[1]}{course[2] > 0 && `, ${course[2]} ${course[2] === 1 ? 'credit' : 'credits'}`}</p>
                                    </div>
                                    <ul className="mt-3 divide-y divide-slate-200 border-t-[3px] border-burgundy dark:divide-white/10">
                                        {actionsFor(course[0]).map(([Icon, name, does, href]) => (
                                            <li key={name}>
                                                <Link href={href} onClick={follow(href, course[0])} className="group flex items-center gap-3 px-1 py-2.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy">
                                                    <Icon size={20} aria-hidden className="shrink-0 text-burgundy dark:text-[#e0687f]" />
                                                    <span className="min-w-0 flex-1"><span className="block font-semibold leading-tight group-hover:text-burgundy dark:group-hover:text-rose-300">{name}</span><span className="block text-sm text-slate-600 dark:text-slate-400">{does}</span></span>
                                                    <ArrowRight size={17} aria-hidden className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-burgundy dark:group-hover:text-rose-300" />
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            </div>
                        ) : <p role="status" className="px-6 py-5 text-slate-600 dark:text-slate-400">No course matches “{text.trim()}”. Try part of the code or the name.</p>}
                        {course && <Link href={catalogOf(text.trim())} onClick={follow(catalogOf(text.trim()))} className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 text-sm font-semibold hover:text-burgundy dark:border-white/10 dark:hover:text-rose-300"><span className="truncate">All matches for “{text.trim()}” in Courses</span><ArrowRight size={16} aria-hidden className="shrink-0" /></Link>}
                    </div>
                )}
            </div>
            {!overlay && <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                {recent.length ? <span className="inline-flex items-center gap-1.5"><Clock size={15} aria-hidden />Recent</span> : 'Try'}
                {chips.map((code) => <Button key={code} className="min-h-9 px-4 py-1" onClick={() => { type(code); input.current.focus(); }} onPointerEnter={() => onShow(code)} onPointerLeave={() => onShow(text)}>{code}</Button>)}
            </div>}
            <style>{`
                @media (prefers-reduced-motion: no-preference) {
                    .search-panel { animation: search-panel 220ms cubic-bezier(.2,.8,.2,1); }
                    .search-card { animation: search-card 220ms cubic-bezier(.2,.8,.2,1); }
                }
                @keyframes search-panel { from { opacity: 0; clip-path: inset(0 0 60% 0); } to { clip-path: inset(0); } }
                @keyframes search-card { from { opacity: 0; transform: translateX(8px); } }
            `}</style>
        </>
    );
}
