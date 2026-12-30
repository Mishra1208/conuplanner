'use client';
import { useState } from 'react';
import { GRADES } from '@/lib/grades.mjs';
import { POINTS } from '@/lib/gpa.mjs';

const muted = 'text-slate-600 dark:text-slate-400';
const box = 'overflow-hidden rounded-2xl border border-slate-200 dark:border-white/15';
const red = 'font-bold text-burgundy dark:text-[#e0687f]';
const creditText = (n) => (n > 0 && n <= 12 ? `${n} ${n === 1 ? 'credit' : 'credits'}` : null);
const TERMS = { F: 'Fall', W: 'Winter', S: 'Summer' };

function More({ rows, first = 5, children }) {
    const [shown, setShown] = useState(first);
    return (
        <>
            <ul className="divide-y divide-slate-200 dark:divide-white/10">{rows.slice(0, shown).map(children)}</ul>
            {rows.length > shown && <button type="button" onClick={() => setShown((n) => n + 10)} className="min-h-11 w-full border-t border-slate-200 text-sm font-semibold hover:bg-slate-50 dark:border-white/10 dark:hover:bg-white/5">Show {Math.min(10, rows.length - shown)} more of {rows.length}</button>}
        </>
    );
}

const Course = ({ card: c, say }) => (
    <div className={`${box} p-4`}>
        <p className="text-lg font-bold leading-snug"><span className="text-burgundy dark:text-[#e0687f]">{c.code}</span> {c.title}</p>
        <p className={`mt-0.5 text-sm ${muted}`}>{[creditText(c.credits), c.terms ?? 'Not in recent schedules'].filter(Boolean).join(', ')}</p>
        {c.text && <p className="mt-3 text-[15px] leading-relaxed">{c.text}</p>}
        {c.rule && <p className={`mt-3 border-t border-slate-200 pt-3 text-sm leading-relaxed dark:border-white/10 ${muted}`}>{say(c.rule)}</p>}
    </div>
);

const Rule = ({ card: c, say }) => (
    <div className={`${box} p-4`}>
        <p className="text-sm font-bold">Concordia’s rule for {c.code}</p>
        <p className={`mt-1 text-sm leading-relaxed ${muted}`}>{say(c.text)}</p>
    </div>
);

const DOT = { good: 'bg-emerald-500', care: 'bg-amber-500', wait: 'bg-sky-500', full: 'bg-slate-400 dark:bg-slate-500', unknown: 'bg-slate-300 dark:bg-slate-600' };
const Seats = ({ card: c }) => (
    <div className={box}>
        <More rows={c.rows}>{(r) => (
            <li key={r.name} className="p-4">
                <p className="flex items-baseline justify-between gap-3"><span className="font-bold">{r.name}</span><span className="flex shrink-0 items-center gap-2 text-sm font-semibold"><i className={`size-2.5 rounded-full ${DOT[r.tone]}`} />{r.title}</span></p>
                <p className={`mt-0.5 text-sm ${muted}`}>{[r.time, r.who].filter(Boolean).join(', ')}</p>
                {r.numbers && (
                    <div className="mt-2 flex items-center gap-3">
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/15"><span className={`clara-bar block h-full rounded-full ${DOT[r.tone]}`} style={{ width: `${Math.min(100, (r.numbers.enrolled / Math.max(1, r.numbers.cap)) * 100)}%` }} /></span>
                        <span className={`text-sm tabular-nums ${muted}`}>{r.numbers.enrolled} of {r.numbers.cap} taken</span>
                    </div>
                )}
                {r.quote && <p className={`mt-2 text-sm leading-relaxed ${muted}`}>{r.quote}</p>}
            </li>
        )}</More>
    </div>
);

function Grades({ card: c }) {
    const letters = ['A', 'B', 'C', 'D', 'F'].map((l) => [l, c.grades.reduce((n, g, i) => n + (GRADES[i][0] === l ? g : 0), 0)]);
    const top = Math.max(...letters.map(([, n]) => n));
    return (
        <div className={`${box} p-4`}>
            <ul className="flex h-32 items-end gap-3">
                {letters.map(([l, n]) => (
                    <li key={l} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                        <span className={`text-xs tabular-nums ${muted}`}>{Math.round((n / c.total) * 100)}%</span>
                        <span className={`clara-rise w-full rounded-t-md ${l === 'F' ? 'bg-burgundy' : 'bg-slate-300 dark:bg-white/25'}`} style={{ height: `${Math.max(2, (n / top) * 68)}%` }} />
                        <span className="text-sm font-bold">{l}</span>
                    </li>
                ))}
            </ul>
            <p className={`mt-3 border-t border-slate-200 pt-3 text-sm dark:border-white/10 ${muted}`}>{c.total.toLocaleString('en-CA')} grades from {c.classes} {c.classes === 1 ? 'class' : 'classes'}, shared by students.</p>
        </div>
    );
}

const Profs = ({ card: c, onAsk }) => (
    <div className={box}>
        <ul className="divide-y divide-slate-200 dark:divide-white/10">{c.rows.map((p) => (
            <li key={p.name} className="p-4">
                <p className="font-bold">{c.big ? p.name : <button type="button" onClick={() => onAsk(`How is Prof ${p.name}?`)} className="text-left hover:underline">{p.name}</button>}</p>
                {p.count ? (
                    <>
                        <p className={`text-sm ${muted}`}>{p.department}, {p.count.toLocaleString('en-CA')} {p.count === 1 ? 'rating' : 'ratings'}</p>
                        <dl className="mt-3 grid grid-cols-3 gap-3">
                            {[['Quality', p.quality.toFixed(1), 'of 5'], ['Difficulty', p.difficulty.toFixed(1), 'of 5'], ['Again', p.again === null || p.again < 0 ? '?' : `${Math.round(p.again)}%`, 'would retake']].map(([name, value, of]) => (
                                <div key={name}><dt className={`text-xs ${muted}`}>{name}</dt><dd className="text-2xl font-extrabold tracking-tight tabular-nums">{value}</dd><dd className={`text-xs ${muted}`}>{of}</dd></div>
                            ))}
                        </dl>
                    </>
                ) : <p className={`text-sm ${muted}`}>No ratings found</p>}
            </li>
        ))}</ul>
    </div>
);

const Courses = ({ card: c, onAsk }) => (
    <div className={box}>
        <More rows={c.rows}>{([code, title, credits, terms, , note]) => (
            <li key={code}>
                <button type="button" onClick={() => onAsk(code)} className="flex min-h-12 w-full items-baseline gap-3 px-4 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-white/5">
                    <span className="min-w-0 flex-1"><span className={red}>{code}</span> <span className="font-semibold">{title}</span><span className={`block text-sm ${muted}`}>{[creditText(credits), terms ? [...terms].map((t) => TERMS[t]).join(', ') : null].filter(Boolean).join(', ')}</span></span>
                    {note && <span className="shrink-0 text-sm font-bold tabular-nums">{note}</span>}
                </button>
            </li>
        )}</More>
    </div>
);

const Compare = ({ card: c, onAsk }) => (
    <div className={`${box} divide-y divide-slate-200 dark:divide-white/10`}>
        {c.rows.map((r) => (
            <div key={r.code} className="p-4">
                <p className="font-semibold leading-snug"><button type="button" onClick={() => onAsk(r.code)} className={`${red} hover:underline`}>{r.code}</button> {r.title}</p>
                <p className={`mt-1 text-sm ${muted}`}>{[creditText(r.credits), r.terms].filter(Boolean).join(', ')}</p>
                <p className="mt-1 text-sm">{r.average ? <>Past average <b>{r.average}</b>, from {r.total.toLocaleString('en-CA')} grades</> : 'No past grades shared yet'}</p>
            </div>
        ))}
    </div>
);

const Dates = ({ card: c }) => (
    <div className={box}>
        {c.term && <p className="border-b border-slate-200 px-4 py-2.5 text-sm font-bold dark:border-white/10">{c.term}</p>}
        <More rows={c.rows} first={6}>{([date, what, days]) => {
            const [, month, day] = date.split('-').map(Number);
            return (
                <li key={date + what} className="flex items-center gap-4 px-4 py-2.5">
                    <span className="w-11 shrink-0 overflow-hidden rounded-lg border border-slate-200 text-center dark:border-white/20"><span className="block bg-burgundy text-[11px] font-bold leading-4 text-white">{['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][month - 1]}</span><span className="block text-lg font-extrabold leading-7 tabular-nums">{day}</span></span>
                    <span className="min-w-0 flex-1 text-[15px] leading-snug">{what}</span>
                    <span className={`shrink-0 text-sm tabular-nums ${muted}`}>{days < 0 ? 'now' : days === 0 ? 'today' : days === 1 ? '1 day' : `${days} days`}</span>
                </li>
            );
        }}</More>
    </div>
);

const Scale = ({ card: c }) => (
    <ul className="grid grid-cols-6 gap-1.5">
        {GRADES.slice(0, 12).map((g) => <li key={g} className={`rounded-lg border py-1.5 text-center ${c.on === g ? 'border-burgundy bg-burgundy text-white' : 'border-slate-200 dark:border-white/15'}`}><b className="block text-sm">{g}</b><span className={`text-xs tabular-nums ${c.on === g ? '' : muted}`}>{POINTS[g].toFixed(1)}</span></li>)}
    </ul>
);

const Gpa = ({ card: c }) => (
    <div className={box}><ul className="divide-y divide-slate-200 dark:divide-white/10">{c.rows.map((r, i) => <li key={i} className="flex items-baseline justify-between gap-3 px-4 py-2.5"><span className="font-semibold">{r.code ?? `Course ${i + 1}`}</span><span className={`text-sm ${muted}`}>{creditText(r.credits)}</span><b>{r.grade}</b></li>)}</ul></div>
);

const KINDS = { course: Course, rule: Rule, seats: Seats, grades: Grades, profs: Profs, courses: Courses, compare: Compare, dates: Dates, scale: Scale, gpa: Gpa };
/** The facts under an answer. `say` turns course codes in a text into buttons. */
export default function Card({ card, onAsk, say }) {
    const Kind = KINDS[card?.kind];
    return Kind ? <Kind card={card} onAsk={onAsk} say={say} /> : null;
}
