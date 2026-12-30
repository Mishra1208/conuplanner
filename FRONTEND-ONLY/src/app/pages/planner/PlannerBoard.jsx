'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Armchair, ArrowRight, Check, ChevronDown, FileSpreadsheet, GripVertical, Trash2, X } from 'lucide-react';
import { loadCourses } from '@/lib/courseList';
import { clean, codeOf, keyOf, move, SEASONS } from '@/lib/plannerList.mjs';
import { usePlanner } from '@/lib/usePlanner';
import { number } from '../courses/Bookshelf';
import { Button, Note, muted } from '../degree-tracker/pathfinder/ui';
import AddCourse from './AddCourse';
import Season from './Season';

const FULL_TIME = 12; // credits in a fall or winter term
const SHEET_ROWS = 6; // courses that fit in each term of the Excel sheet
// Stronger than the colours of the Courses shelf, to stand out from the view.
const CLOTHS = ['bg-[#3f6c9c]', 'bg-[#a63d53]', 'bg-[#3d7a57]', 'bg-[#8f6418]', 'bg-[#566378]'];
const NAMES = { F: 'Fall', W: 'Winter', S: 'Summer' };
const SEATS = /^[A-Z]{3,4} \d{3,4}[A-Z]?$/;
const sum = (items) => items.reduce((n, c) => n + c.credits, 0);
const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

function MoveTo({ course, onMove }) {
    return (
        <span className="relative inline-flex">
            <select aria-label={`Move ${codeOf(course)} to`} value={course.term} onChange={(e) => onMove(e.target.value)} className="min-h-9 cursor-pointer appearance-none rounded-lg border border-slate-300 bg-white pl-3 pr-8 text-sm font-semibold hover:border-burgundy focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy dark:border-white/20 dark:bg-neutral-900">
                {!course.term && <option value="" className="text-slate-900">Choose a term</option>}
                {SEASONS.map((s) => <option key={s} value={s} className="text-slate-900">{s}</option>)}
            </select>
            <ChevronDown size={15} aria-hidden className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
        </span>
    );
}

function Row({ course, terms, dragged, onDrag, onMove, onRemove }) {
    const code = codeOf(course);
    const usual = [...(terms ?? '')].map((t) => NAMES[t]);
    const unusual = course.term && usual.length > 0 && !usual.includes(course.term);
    return (
        <motion.li layout="position" transition={{ duration: 0.25 }}>
            <div draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', code); onDrag(keyOf(course)); }} onDragEnd={() => onDrag(null)} className={`group/row relative py-4 transition-opacity lg:cursor-grab ${dragged ? 'opacity-40' : ''}`}>
                <GripVertical size={16} aria-hidden className="absolute -left-5 top-[1.15rem] hidden text-slate-400 opacity-0 transition-opacity group-hover/row:opacity-100 lg:block" />
                <div className="flex items-start gap-3">
                    <Link href={`/pages/courses?course=${code.replace(' ', '-')}`} draggable={false} className="group/name min-w-0 flex-1">
                        <span className="block font-bold text-burgundy dark:text-[#e0687f]">{code}</span>
                        <span className="block text-[1.0625rem] font-semibold leading-snug underline-offset-4 group-hover/name:underline">{course.title}</span>
                    </Link>
                    <span className={`whitespace-nowrap pt-0.5 text-sm ${muted}`}>{course.credits} cr.</span>
                    <button type="button" aria-label={`Remove ${code}`} onClick={onRemove} className="-mr-2 -mt-1.5 grid h-9 w-9 shrink-0 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-burgundy dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-rose-300"><X size={17} /></button>
                </div>
                {unusual && <p className="mt-1.5 text-sm font-medium text-amber-800 dark:text-amber-300">Not usually offered in {course.term}. Usually {usual.join(' or ')}.</p>}
                <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <MoveTo course={course} onMove={onMove} />
                    {SEATS.test(code) && <Link href={`/pages/seat-finder?course=${code.replace(' ', '-')}`} draggable={false} className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold hover:text-burgundy dark:hover:text-rose-300"><Armchair size={16} aria-hidden className="text-burgundy dark:text-[#e0687f]" />See seats</Link>}
                </div>
            </div>
        </motion.li>
    );
}

export default function PlannerBoard() {
    const { list, save, status, retry } = usePlanner();
    const [courses, setCourses] = useState([]);
    const [dragged, setDragged] = useState(null); // key of the course being dragged
    const [over, setOver] = useState(null); // the term it is over
    const [undo, setUndo] = useState(null); // { text, list }
    const [sheet, setSheet] = useState(''); // '', making, done or failed
    const timer = useRef(null);
    useEffect(() => { loadCourses().then(setCourses); return () => clearTimeout(timer.current); }, []);
    const facts = useMemo(() => new Map(courses.map((c) => [c[0], c])), [courses]);

    // Older versions saved some 6-credit courses as 3, so the credits come from the course list.
    const items = useMemo(() => (list ?? []).map((c) => ({ ...c, credits: facts.get(codeOf(c))?.[2] || c.credits })), [list, facts]);
    const loose = items.filter((c) => !c.term);

    const change = (next) => { setSheet(''); save(clean(next)); };
    const withUndo = (text, next) => {
        setUndo({ text, list: items });
        clearTimeout(timer.current);
        timer.current = setTimeout(() => setUndo(null), 8000);
        change(next);
    };
    const place = (key, term) => { if (term && !key.endsWith(` ${term}`)) change(move(items, key, term)); };
    const remove = (course) => withUndo(`${codeOf(course)} removed.`, items.filter((c) => keyOf(c) !== keyOf(course)));
    const add = ([code, title, credits], term) => { const [subject, catalogue] = code.split(' '); change([...items, { subject, catalogue, title, credits, term }]); };
    const drop = (term) => ({
        onDragOver: (e) => { if (!dragged) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; if (over !== term) setOver(term); },
        onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(null); },
        onDrop: (e) => { if (!dragged) return; e.preventDefault(); place(dragged, term); setDragged(null); setOver(null); },
    });
    const drag = (key) => { setDragged(key); if (!key) setOver(null); };
    const download = async () => {
        setSheet('making');
        try {
            const { exportPlannerToExcel } = await import('@/lib/exportPlannerExcel');
            await exportPlannerToExcel(items);
            setSheet('done');
        } catch (err) { console.error(err); setSheet('failed'); }
    };
    const row = (c) => <Row key={keyOf(c)} course={c} terms={facts.get(codeOf(c))?.[3]} dragged={dragged === keyOf(c)} onDrag={drag} onMove={(term) => place(keyOf(c), term)} onRemove={() => remove(c)} />;
    const crowded = SEASONS.filter((s) => items.filter((c) => c.term === s).length > SHEET_ROWS);

    return (
        <div className="planner min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{`
                .planner, .planner :is(h1, h2, h3) { font-family: var(--font-jakarta), sans-serif; }
                .season-snow { transform: translateY(var(--y)); }
                .season-fall { opacity: 0; }
                @media (prefers-reduced-motion: no-preference) {
                    .season-snow { animation: season-snow 11s linear infinite; animation-delay: var(--d); }
                    .season-fall { animation: season-fall 9s ease-in infinite; animation-delay: var(--d); }
                    .season-sun { transform-origin: 288px 46px; animation: season-sun 40s linear infinite; }
                    .season-tree { transform-box: fill-box; transform-origin: 50% 100%; animation: season-sway 6s ease-in-out infinite alternate; }
                    .planned-book { animation: planned-book 420ms cubic-bezier(.2,.9,.3,1.2); }
                }
                @keyframes season-snow { from { transform: translate(0, 0); } 50% { transform: translate(9px, 105px); } to { transform: translate(-4px, 212px); } }
                @keyframes season-fall { 0% { opacity: 0; transform: none; } 12% { opacity: 1; } 80% { opacity: 1; } 100% { opacity: 0; transform: translate(-22px, var(--y)) rotate(140deg); } }
                @keyframes season-sun { to { transform: rotate(360deg); } }
                @keyframes season-sway { from { transform: rotate(-1.5deg); } to { transform: rotate(1.5deg); } }
                @keyframes planned-book { from { opacity: 0; transform: translateY(-34px); } }
            `}</style>
            <div className="mx-auto max-w-6xl px-4 pb-32 pt-8 sm:px-6 sm:pt-14">
                <header className="text-center">
                    <h1 className="text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-8xl">Plan your <span className="text-burgundy dark:text-[#e0687f]">year.</span></h1>
                    <p className={`mx-auto mt-5 max-w-xl text-balance text-lg leading-relaxed sm:text-xl ${muted}`}>Put each course in a term, move it when plans change, and watch the credits add up.</p>
                </header>

                <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
                    <div>
                        <p className="text-xl font-bold tracking-tight">{list === null ? 'Loading your planner…' : items.length ? `${count(items.length, 'course')}, ${count(sum(items), 'credit')}` : 'No courses yet'}</p>
                        <p role="status" className={`text-sm ${muted}`}>
                            {status === 'device' && <>Saved on this device. <Link href="/login" className="font-semibold text-burgundy underline underline-offset-4 dark:text-rose-300">Log in</Link> to keep it on all of them.</>}
                            {status === 'yes' && <span className="inline-flex items-center gap-1.5"><Check size={15} aria-hidden />Saved to your account</span>}
                            {status === 'saving' && 'Saving to your account…'}
                            {status === 'failed' && <>Saved on this device, but not to your account. <button type="button" onClick={retry} className="font-semibold text-burgundy underline underline-offset-4 dark:text-rose-300">Try again</button></>}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button look="quiet" disabled={!items.length} onClick={() => withUndo('Planner cleared.', [])}><Trash2 size={16} aria-hidden />Clear</Button>
                        <Button disabled={!items.some((c) => c.term) || sheet === 'making'} onClick={download}><FileSpreadsheet size={17} aria-hidden />{sheet === 'making' ? 'Making the file…' : sheet === 'done' ? 'Downloaded' : 'Download for Excel'}</Button>
                    </div>
                </div>
                {sheet === 'failed' && <div role="alert" className="mt-4"><Note tone="warn">The Excel file could not be made. Try again in a moment.</Note></div>}
                {sheet === 'done' && (crowded.length > 0 || loose.length > 0) && <div role="status" className="mt-4"><Note tone="warn">{crowded.length > 0 && `The Excel sheet has room for ${SHEET_ROWS} courses a term, so some of ${crowded.join(' and ')} is missing from it. `}{loose.length > 0 && 'Courses without a term are not in it.'}</Note></div>}

                {loose.length > 0 && (
                    <section aria-label="Without a term" className="mt-8 rounded-2xl border border-slate-200 px-5 pt-4 dark:border-white/10 lg:px-8">
                        <h2 className="text-xl font-extrabold tracking-tight">Without a term</h2>
                        <ul className="grid gap-x-10 divide-y divide-slate-200 dark:divide-white/10 md:grid-cols-2 md:divide-y-0">{loose.map(row)}</ul>
                    </section>
                )}

                <div className="mt-8 grid gap-x-10 gap-y-14 lg:grid-cols-3">
                    {SEASONS.map((season) => {
                        const own = items.filter((c) => c.term === season);
                        const credits = sum(own);
                        const target = over === season;
                        return (
                            <section key={season} aria-label={season} {...drop(season)} className="min-w-0">
                                {/* The books of the term stand on its windowsill. */}
                                <div className={`relative h-52 overflow-hidden rounded-t-2xl border-2 border-b-0 transition-colors ${target ? 'border-burgundy dark:border-[#e0687f]' : 'border-slate-300 dark:border-neutral-700'}`}>
                                    <Season season={season} />
                                    <span aria-hidden className="absolute inset-y-0 left-1/2 w-[2px] bg-slate-300 dark:bg-neutral-700" />
                                    <ul aria-hidden className="absolute inset-x-3 bottom-0 flex items-end gap-[2px]">
                                        {own.map((c) => (
                                            <li key={keyOf(c)} draggable onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', codeOf(c)); drag(keyOf(c)); }} onDragEnd={() => drag(null)} title={`${codeOf(c)} ${c.title}`}
                                                style={{ width: 26 + Math.min(c.credits, 9) * 4, height: 98 + (number(c.catalogue) % 4) * 7 }}
                                                className={`planned-book flex min-w-0 cursor-grab items-center justify-center overflow-hidden rounded-t-[4px] transition-transform hover:-translate-y-1.5 text-white ${CLOTHS[number(c.subject) % CLOTHS.length]} ${dragged === keyOf(c) ? 'opacity-40' : ''}`}>
                                                <span className="whitespace-nowrap text-[0.8125rem] font-extrabold tracking-tight [writing-mode:vertical-rl]">{codeOf(c)}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                                <div aria-hidden className={`-mx-1.5 h-2.5 rounded-sm transition-colors ${target ? 'bg-burgundy dark:bg-[#e0687f]' : 'bg-slate-300 dark:bg-neutral-700'}`} />

                                <div className="mt-5 flex items-baseline justify-between gap-3 border-b-[3px] border-burgundy pb-3">
                                    <h2 className="text-3xl font-extrabold leading-none tracking-[-0.03em]">{season}</h2>
                                    <p className={`text-right text-sm ${muted}`}>{own.length > 0 && <><span className="font-bold text-slate-900 dark:text-white">{count(credits, 'credit')}</span>{season !== 'Summer' && credits >= FULL_TIME && ', full-time'}</>}</p>
                                </div>
                                <ul className="divide-y divide-slate-200 dark:divide-white/10">{own.map(row)}</ul>
                                <div className="mt-4"><AddCourse season={season} courses={courses} onAdd={(course) => add(course, season)} /></div>
                            </section>
                        );
                    })}
                </div>

                <div className="mt-14 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-slate-200 pt-6 dark:border-white/10">
                    <p className={`max-w-[60ch] text-sm leading-relaxed ${muted}`}>The usual terms come from past schedules and can change. This planner does not check prerequisites. Degree Pathfinder does, for your whole degree.</p>
                    <div className="flex flex-wrap gap-x-7">
                        {[['Browse courses', '/pages/courses'], ['Degree Pathfinder', '/pages/degree-tracker']].map(([name, href]) => <Link key={href} href={href} className="group inline-flex min-h-11 items-center gap-2 font-semibold hover:text-burgundy dark:hover:text-rose-300">{name}<ArrowRight size={17} aria-hidden className="transition-transform group-hover:translate-x-1" /></Link>)}
                    </div>
                </div>
            </div>
            {undo && (
                <div role="status" className="fixed inset-x-0 bottom-6 z-[900] mx-auto flex w-max max-w-[calc(100%-7rem)] items-center gap-4 rounded-xl bg-slate-900 py-2 pl-5 pr-2 font-semibold text-white dark:bg-white dark:text-slate-900 max-sm:ml-4">
                    <span>{undo.text}</span>
                    <button type="button" onClick={() => { change(undo.list); setUndo(null); }} className="min-h-10 rounded-lg px-4 underline underline-offset-4 hover:bg-white/10 dark:hover:bg-black/10">Undo</button>
                </div>
            )}
        </div>
    );
}
