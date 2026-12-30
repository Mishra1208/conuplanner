'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ExternalLink, Search, X } from 'lucide-react';
import { loadCourses } from '@/lib/courseList';
import { best, courseReader, coursesOf, ENOUGH, view } from '@/lib/professors.mjs';
import { Button, Note, muted, Select } from '../degree-tracker/pathfinder/ui';
import Classroom from './Classroom';

const MOST = 3;
const get = async (query) => {
    const res = await fetch(`/api/professors?${query}`);
    if (!res.ok) throw new Error(`${res.status}`);
    return res.json();
};
const people = (n) => `${n.toLocaleString('en-CA')} ${n === 1 ? 'rating' : 'ratings'}`;

/** Search by name. Several people can share a name, so the visitor always picks. */
function Finder({ taken, full, onPick, input }) {
    const id = useId();
    const box = useRef(null);
    const [text, setText] = useState('');
    const [result, setResult] = useState(null); // { text, list } or { text, failed }
    const [open, setOpen] = useState(false);
    const [at, setAt] = useState(0);
    const asked = text.trim();
    useEffect(() => {
        if (asked.length < 2) return;
        let live = true;
        const timer = setTimeout(() => get(`q=${encodeURIComponent(asked)}`).then((d) => live && setResult({ text: asked, list: d.professors }), () => live && setResult({ text: asked, failed: true })), 280);
        return () => { live = false; clearTimeout(timer); };
    }, [asked]);
    useEffect(() => {
        if (!open) return;
        const outside = (e) => { if (!box.current.contains(e.target)) setOpen(false); };
        document.addEventListener('pointerdown', outside);
        document.addEventListener('focusin', outside);
        return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('focusin', outside); };
    }, [open]);
    const ready = result?.text === asked;
    const list = ready && result.list ? result.list.filter((p) => !taken.includes(p.id)) : [];
    const showing = open && asked.length >= 2;
    const pick = (p) => { setText(''); setAt(0); setOpen(false); onPick(p.id); };
    const keys = (e) => {
        if (e.key === 'Escape') return setOpen(false);
        if (e.key === 'Enter') { e.preventDefault(); if (showing && list[at]) pick(list[at]); return; }
        if (!list.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
        e.preventDefault();
        setAt((at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length);
    };
    return (
        <div ref={box} className="relative z-20 mx-auto mt-8 max-w-3xl">
            <label className={`flex cursor-text items-center gap-4 border bg-white px-5 transition-colors dark:bg-neutral-900 sm:px-7 ${showing ? 'rounded-t-3xl border-burgundy' : 'rounded-3xl border-slate-300 focus-within:border-burgundy hover:border-slate-500 dark:border-white/20 dark:hover:border-white/40'}`}>
                <Search size={22} aria-hidden className="shrink-0 text-slate-400" />
                <span className="sr-only">Professor’s name</span>
                <input ref={input} value={text} disabled={full} onChange={(e) => { setText(e.target.value); setAt(0); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={keys} placeholder={full ? 'Remove one to add another' : 'Professor’s name'} autoComplete="off" spellCheck={false} enterKeyHint="done"
                    role="combobox" aria-autocomplete="list" aria-expanded={showing} aria-controls={`${id}list`} aria-activedescendant={showing && list[at] ? `${id}${at}` : undefined}
                    className="h-16 w-full min-w-0 bg-transparent text-xl font-bold tracking-tight outline-none placeholder:font-medium placeholder:text-slate-500 dark:placeholder:text-slate-400 sm:h-[4.5rem] sm:text-2xl" />
            </label>
            {showing && (
                <div className="absolute inset-x-0 top-full overflow-hidden rounded-b-3xl border border-t-0 border-burgundy bg-white p-2 text-left dark:bg-neutral-900">
                    {list.length > 0 ? (
                        <ul id={`${id}list`} role="listbox" aria-label="Professors">
                            {list.map((p, i) => (
                                <li key={p.id} id={`${id}${i}`} role="option" aria-selected={i === at} onPointerMove={(e) => e.pointerType === 'mouse' && i !== at && setAt(i)} onClick={() => pick(p)} className={`flex cursor-pointer items-center justify-between gap-4 rounded-2xl px-3 py-2.5 sm:px-5 ${i === at ? 'bg-slate-100 dark:bg-white/10' : ''}`}>
                                    <span className="min-w-0"><span className="block truncate text-lg font-bold">{p.name}</span><span className={`block truncate text-sm ${muted}`}>{p.department}</span></span>
                                    <span className={`shrink-0 text-sm ${muted}`}>{people(p.count)}</span>
                                </li>
                            ))}
                        </ul>
                    ) : <p role="status" className={`px-3 py-2.5 sm:px-5 ${muted}`}>{!ready ? 'Searching…' : result.failed ? 'RateMyProfessors is not answering. Try again in a minute.' : result.list.length ? 'Already added.' : `No Concordia professor matches “${asked}”.`}</p>}
                </div>
            )}
        </div>
    );
}

const Bar = ({ value, of }) => <span aria-hidden className="mt-2 block h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-neutral-800"><span style={{ width: `${(value / of) * 100}%` }} className="prof-bar block h-full rounded-full bg-burgundy dark:bg-[#e0687f]" /></span>;

export default function Compare({ ids, startCourse }) {
    const [profs, setProfs] = useState([]);
    const [course, setCourse] = useState(startCourse);
    const [recent, setRecent] = useState(false);
    const [waiting, setWaiting] = useState(ids.length);
    const [problem, setProblem] = useState('');
    const known = useRef(null);
    const input = useRef(null);

    const fetchOne = async (id) => {
        known.current ??= loadCourses().then((list) => new Set(list.map(([code]) => code)));
        const [{ professor }, codes] = await Promise.all([get(`id=${id}`), known.current]);
        const read = courseReader(professor.ratings.map((r) => r[0]), codes);
        return { ...professor, ratings: professor.ratings.map((r) => [...r, read(r[0])]) };
    };
    const load = async (list) => {
        setProblem('');
        setWaiting(list.length);
        const found = (await Promise.allSettled(list.map(fetchOne))).filter((r) => r.status === 'fulfilled').map((r) => r.value);
        if (found.length < list.length) setProblem('Some ratings did not load. RateMyProfessors may be busy, so try again in a minute.');
        setProfs((now) => [...now, ...found.filter((p) => !now.some((x) => x.id === p.id))].slice(0, MOST));
        setWaiting(0);
    };
    // Once, for a shared link.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    useEffect(() => { if (ids.length) load(ids); }, []);

    const courses = useMemo(() => coursesOf(profs), [profs]);
    const picked = courses.some((c) => c.code === course) ? course : '';
    useEffect(() => {
        if (waiting) return;
        const query = profs.length ? `?ids=${profs.map((p) => p.id).join(',')}${picked ? `&course=${picked.replace(' ', '-')}` : ''}` : '';
        window.history.replaceState(null, '', window.location.pathname + query);
    }, [profs, picked, waiting]);

    const [since] = useState(() => { const d = new Date(); d.setFullYear(d.getFullYear() - 3); return d.toISOString().slice(0, 10); });
    const seen = profs.map((p) => view(p, { course: picked, since: recent ? since : '' }));
    const counts = seen.map((v) => v.count);
    const slots = Math.max(2, profs.length + (waiting ? 1 : 0));
    const grid = { gridTemplateColumns: `repeat(${Math.min(MOST, slots)}, minmax(0, 1fr))` };
    const big = 'text-2xl font-extrabold tabular-nums tracking-[-0.03em] sm:text-4xl';
    const none = <span className={`text-sm sm:text-base ${muted}`}>No answers yet</span>;
    const better = 'text-burgundy dark:text-[#e0687f]';
    const tops = { quality: best(seen.map((v) => v.quality), counts, false, 0.3), difficulty: best(seen.map((v) => v.difficulty), counts, true, 0.3), again: best(seen.map((v) => v.again), seen.map((v) => v.answers), false, 10) };
    const rows = [
        ['Rating', 'Out of 5. Higher is better.', (v, i) => (v.quality === null ? none : <><span className={`${big} ${tops.quality === i ? better : ''}`}>{v.quality.toFixed(1)}</span><Bar value={v.quality} of={5} /></>)],
        ['Difficulty', 'Out of 5. Higher is harder.', (v, i) => (v.difficulty === null ? none : <><span className={`${big} ${tops.difficulty === i ? better : ''}`}>{v.difficulty.toFixed(1)}</span><Bar value={v.difficulty} of={5} /></>)],
        ['Would take again', 'Among the students who answered this.', (v, i) => (v.again === null ? none : <><span className={`${big} ${tops.again === i ? better : ''}`}>{Math.round(v.again)}%</span><Bar value={v.again} of={100} /></>)],
        ['All the ratings', 'How many gave 5, 4, 3, 2 and 1.', (v) => (v.count ? (
            <ul className="space-y-1">{[5, 4, 3, 2, 1].map((n) => <li key={n} className="grid grid-cols-[.7rem_minmax(0,1fr)_auto] items-center gap-2 text-sm font-semibold tabular-nums"><span>{n}</span><span aria-hidden className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-neutral-800"><span style={{ width: `${(v.spread[n - 1] / Math.max(...v.spread)) * 100}%` }} className="prof-bar block h-full rounded-full bg-[#e0a422]" /></span><span className={`min-w-[1.6rem] text-right font-normal ${muted}`}>{v.spread[n - 1]}</span></li>)}</ul>
        ) : none)],
    ];
    const chip = (on) => `min-h-11 rounded-xl border px-4 text-sm font-semibold transition-colors ${on ? 'border-burgundy bg-burgundy text-white' : 'border-slate-300 hover:border-slate-500 dark:border-white/20 dark:hover:border-white/50'}`;

    return (
        <>
            <Finder taken={profs.map((p) => p.id)} full={profs.length + waiting >= MOST} onPick={(id) => load([id])} input={input} />
            {problem && <div role="alert" className="mx-auto mt-5 max-w-3xl"><Note tone="warn">{problem}</Note></div>}
            <section aria-label="Professors" className="mt-10">
                <ul style={grid} className={`mx-auto grid gap-3 sm:gap-6 ${slots === 2 ? 'max-w-4xl' : ''}`}>
                    {Array.from({ length: slots }, (_, i) => {
                        const p = profs[i];
                        if (!p) return (
                            <li key={`empty${i}`}>
                                <button type="button" onClick={() => input.current?.focus()} className="group block w-full rounded-2xl text-left">
                                    <span className={`block overflow-hidden rounded-2xl sm:rounded-3xl ${waiting ? 'animate-pulse' : ''}`}><Classroom i={i} empty /></span>
                                    <span className="mt-3 block font-bold group-hover:text-burgundy dark:group-hover:text-rose-300 sm:text-lg">{waiting ? 'Loading the ratings…' : i ? 'Add another professor' : 'Add a professor'}</span>
                                </button>
                            </li>
                        );
                        return (
                            <li key={p.id} className="classroom-in min-w-0">
                                <div className="relative">
                                    <div className="overflow-hidden rounded-2xl sm:rounded-3xl"><Classroom i={i} view={seen[i]} /></div>
                                    <button type="button" aria-label={`Remove ${p.name}`} onClick={() => setProfs(profs.filter((x) => x.id !== p.id))} className="group absolute -right-2 -top-3 grid h-11 w-11 place-items-center sm:right-1 sm:top-1"><span className="grid h-7 w-7 place-items-center rounded-full border border-slate-300 bg-white text-slate-700 transition-colors group-hover:border-burgundy group-hover:bg-burgundy group-hover:text-white dark:border-white/25 dark:bg-neutral-900 dark:text-white sm:h-8 sm:w-8"><X size={16} aria-hidden /></span></button>
                                </div>
                                <h2 className={`mt-3 font-extrabold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-2xl ${slots > 2 ? 'text-[.8rem]' : 'text-base'}`}>{p.name}</h2>
                                <p className={`mt-0.5 text-sm leading-snug sm:text-base ${muted}`}>{p.department}</p>
                                <p className="mt-1.5 text-sm font-semibold sm:text-base">{people(seen[i].count)}</p>
                                {seen[i].count > 0 && seen[i].count < ENOUGH && <p className="text-sm font-semibold text-amber-800 dark:text-amber-300">Too few to say much</p>}
                            </li>
                        );
                    })}
                </ul>
                <p className={`mx-auto mt-5 max-w-2xl text-balance text-center text-sm ${muted}`}>The board shows the rating, the raised hands are the students who would take the professor again, and more books mean a harder class.</p>
            </section>

            {profs.length > 0 && (
                <section className="mt-16">
                    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b-[3px] border-burgundy pb-4">
                        <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">{profs.length > 1 ? 'Side by side' : 'The numbers'}</h2>
                        <div className="flex flex-wrap items-center gap-2">
                            <Select aria-label="Course" value={picked} onChange={(e) => setCourse(e.target.value)} className="!mt-0 w-52 font-semibold">
                                <option value="">Every course</option>
                                {courses.some((c) => c.shared) && <optgroup label={profs.length > 2 ? 'All of them have ratings in' : 'Both have ratings in'}>{courses.filter((c) => c.shared).map((c) => <option key={c.code} value={c.code}>{c.code} ({c.counts.join(' and ')})</option>)}</optgroup>}
                                {courses.some((c) => !c.shared) && <optgroup label={profs.length > 1 ? 'Other courses' : 'Courses'}>{courses.filter((c) => !c.shared).map((c) => <option key={c.code} value={c.code}>{c.code} ({c.counts.reduce((a, b) => a + b, 0)})</option>)}</optgroup>}
                            </Select>
                            <button type="button" aria-pressed={!recent} onClick={() => setRecent(false)} className={chip(!recent)}>All years</button>
                            <button type="button" aria-pressed={recent} onClick={() => setRecent(true)} className={chip(recent)}>Last 3 years</button>
                        </div>
                    </div>
                    <div aria-live="polite" className="divide-y divide-slate-200 dark:divide-white/10">
                        {rows.map(([name, hint, cell]) => (
                            <div key={name} className="grid gap-x-8 gap-y-3 px-2 py-6 md:grid-cols-[13rem_minmax(0,1fr)]">
                                <div><h3 className="text-lg font-bold">{name}</h3><p className={`text-sm leading-snug ${muted}`}>{hint}</p></div>
                                <ul style={{ gridTemplateColumns: `repeat(${profs.length}, minmax(0, 1fr))` }} className="grid gap-4 sm:gap-8">{profs.map((p, i) => <li key={p.id} className="min-w-0">{profs.length > 1 && <span className={`mb-0.5 block truncate text-sm font-semibold ${muted}`}>{p.name.split(' ').at(-1)}</span>}{cell(seen[i], i)}</li>)}</ul>
                            </div>
                        ))}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2">{profs.map((p) => <a key={p.id} href={`https://www.ratemyprofessors.com/professor/${p.id}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-burgundy hover:bg-slate-100 dark:text-rose-300 dark:hover:bg-white/10">Read what students wrote about {p.name}<ExternalLink size={15} aria-hidden /></a>)}</div>
                    <p className={`mt-6 max-w-[70ch] px-2 text-sm leading-relaxed ${muted}`}>These are opinions from RateMyProfessors, and mostly students with strong feelings write there. A number turns red only when it is clearly ahead and every professor has at least {ENOUGH} ratings. Students type the course themselves, so ratings with an unclear course are counted only under “Every course”.</p>
                    {profs.length === 1 && <Button className="mt-5" onClick={() => input.current?.focus()}>Add someone to compare</Button>}
                </section>
            )}
            <style>{`
                @media (prefers-reduced-motion: no-preference) {
                    .classroom .hand { transition: transform 480ms cubic-bezier(.2,.9,.3,1.4); }
                    .classroom-in { animation: classroom-in 520ms cubic-bezier(.2,.8,.2,1); }
                    .classroom .chalk-line { animation: chalk-line 700ms ease-out 250ms backwards; }
                    .classroom .chalk text { animation: chalk 600ms steps(9); }
                    .classroom .book { animation: book 380ms cubic-bezier(.3,0,.3,1.3) backwards; }
                    .classroom .teacher { transform-origin: 280px 176px; animation: teacher 4.5s ease-in-out infinite; }
                    .classroom .owl-eyes { animation: owl-eyes 5s ease-in-out infinite; }
                    .prof-bar { transition: width 600ms cubic-bezier(.2,.8,.2,1); }
                }
                @keyframes classroom-in { from { opacity: 0; transform: translateY(24px); } }
                @keyframes chalk { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
                @keyframes chalk-line { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
                @keyframes book { from { opacity: 0; transform: translateY(-40px); } }
                @keyframes owl-eyes { 0%, 40%, 100% { transform: none; } 50%, 85% { transform: translateX(4px); } }
                @keyframes teacher { 0%, 100% { transform: rotate(-1.5deg); } 50% { transform: rotate(2deg); } }
            `}</style>
        </>
    );
}
