'use client';
import { useEffect, useMemo, useState } from 'react';
import { PenLine, Star } from 'lucide-react';
import { TEAM } from '@/data/team';
import { Button, Dialog, field, Note, muted, Select } from '../pages/degree-tracker/pathfinder/ui';

const ROLES = ['Student', 'Alumni', 'Prospective Student'];
const SHIRTS = ['#912338', '#2f6fa8', '#2f8a5b', '#b87a12', '#7a5aa6', '#4f6b7c'];
const SKIN = ['#8d5a3b', '#f0c9a4', '#c68c5f', '#5c3a26', '#e3b38a'];
const HAIR = ['#1f1a17', '#5b3a22', '#2b2b33', '#a8672a', '#111111'];
const STAGE = 12; // how many people stand in line

const when = (date) => { const d = new Date(date); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-CA', { month: 'long', year: 'numeric', timeZone: 'America/Montreal' }); };
const nameOf = (r) => (r.isAnonymous || !r.name || r.name === 'Anonymous User' ? 'Anonymous' : r.name);

const Stars = ({ rating, size = 20 }) => <span role="img" aria-label={`${rating} out of 5 stars`} className="inline-flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} aria-hidden className={n <= rating ? 'fill-[#e0a422] text-[#e0a422]' : 'text-slate-300 dark:text-neutral-700'} />)}</span>;

/** One student in line. Everyone looks a little different, but always the same from visit to visit. */
function Person({ i, active }) {
    const long = i % 3 === 1;
    const hair = HAIR[(i * 3) % HAIR.length];
    return (
        <svg aria-hidden viewBox="0 0 60 112" className={`person-in-line w-full overflow-visible ${active ? 'person-talks' : ''}`}>
            {long && <path d="M14 22q0-19 16-19t16 19v19H14Z" fill={hair} />}
            <path d="M22 82v26M38 82v26" stroke="#334155" strokeWidth="9" strokeLinecap="round" className="dark:stroke-[#64748b]" />
            <path d="M12 60q0-19 18-19t18 19v26H12Z" fill={SHIRTS[i % SHIRTS.length]} />
            {i % 2 === 0 && <path d="M19 43v24M41 43v24" stroke="#fff" strokeOpacity=".55" strokeWidth="4" />}
            <path d={active ? 'M47 57L58 34' : 'M48 58v20'} stroke={SHIRTS[i % SHIRTS.length]} strokeWidth="8" strokeLinecap="round" />
            <path d="M12 58v20" stroke={SHIRTS[i % SHIRTS.length]} strokeWidth="8" strokeLinecap="round" />
            <circle cx="30" cy="24" r="14" fill={SKIN[(i * 2) % SKIN.length]} />
            <path d={long ? 'M15 23q1-19 15-19t15 19q-9-3-15-10-5 8-15 10Z' : 'M15 20q2-17 15-17t15 17q-8-1-13-6-6 6-17 6Z'} fill={hair} />
            <circle cx="25" cy="25" r="1.700" fill="#1f1a17" /><circle cx="35" cy="25" r="1.700" fill="#1f1a17" />
            <path d={active ? 'M25 30q5 6 10 0Z' : 'M26 31q4 3 8 0'} fill={active ? '#fff' : 'none'} stroke="#1f1a17" strokeWidth="1.500" strokeLinecap="round" />
        </svg>
    );
}

function WriteReview({ onClose, onDone }) {
    const [rating, setRating] = useState(0);
    const [text, setText] = useState('');
    const [name, setName] = useState('');
    const [role, setRole] = useState(ROLES[0]);
    const [state, setState] = useState('');
    const send = async (e) => {
        e.preventDefault();
        if (!rating) return setState('Pick a number of stars first.');
        if (!text.trim()) return setState('Write a few words first.');
        setState('sending');
        try {
            const res = await fetch('/api/reviews', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), role, text: text.trim(), rating, isAnonymous: name.trim() === '' }) });
            if (!res.ok) throw new Error(`${res.status}`);
            onDone();
        } catch { setState('Your review was not posted. It is still here, so try again in a minute.'); }
    };
    return (
        <Dialog title="Write a review" onClose={onClose} footer={<div className="flex w-full items-center justify-end gap-2"><Button look="quiet" onClick={onClose}>Cancel</Button><Button look="primary" type="submit" form="review" disabled={state === 'sending'}>{state === 'sending' ? 'Posting…' : 'Post review'}</Button></div>}>
            <form id="review" onSubmit={send} className="space-y-5">
                <fieldset>
                    <legend className="text-sm font-semibold">Your rating</legend>
                    <div className="-ml-1 mt-1 flex">
                        {[1, 2, 3, 4, 5].map((n) => (
                            <label key={n} className="cursor-pointer rounded-lg p-1 transition-transform hover:scale-110 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-burgundy">
                                <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="sr-only" aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} />
                                <Star size={36} aria-hidden className={n <= rating ? 'fill-[#e0a422] text-[#e0a422]' : 'text-slate-300 dark:text-neutral-600'} />
                            </label>
                        ))}
                    </div>
                </fieldset>
                <label className="block text-sm font-semibold">What do you think of it?<textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={1000} className={`${field} mt-1.5 resize-y font-normal`} /></label>
                <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-sm font-semibold">Name<input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="given-name" placeholder="Empty means anonymous" className={`${field} mt-1.5 font-normal`} /></label>
                    <label className="block text-sm font-semibold">You are a<Select value={role} onChange={(e) => setRole(e.target.value)} className="font-normal">{ROLES.map((r) => <option key={r}>{r}</option>)}</Select></label>
                </div>
                <p className={`text-sm ${muted}`}>Everyone can read your review.</p>
                {state && state !== 'sending' && <div role="alert"><Note tone="warn">{state}</Note></div>}
            </form>
        </Dialog>
    );
}

export default function ReviewWall() {
    const [all, setAll] = useState(null);
    const [failed, setFailed] = useState(false);
    const [at, setAt] = useState(null);
    const [writing, setWriting] = useState(false);
    const [thanks, setThanks] = useState(false);
    const load = async () => {
        setFailed(false);
        try {
            const res = await fetch('/api/reviews', { cache: 'no-store' });
            if (!res.ok) throw new Error(`${res.status}`);
            setAll((await res.json()).reviews);
        } catch { setFailed(true); }
    };
    useEffect(() => { load(); }, []);

    // The very first entry is our own welcome. It is shown as such, and not counted as a review.
    const [reviews, welcome] = useMemo(() => {
        const list = all ?? [];
        const first = list.at(-1);
        return first && TEAM.some((m) => m.name === first.name) ? [list.slice(0, -1), first] : [list, null];
    }, [all]);
    const line = reviews.slice(0, STAGE);
    const start = Math.max(0, line.findIndex((r) => r.text.length > 40));
    const now = at ?? start;
    const speaker = line[now];
    const average = reviews.length ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length : 0;
    const write = <button type="button" onClick={() => setWriting(true)} className="inline-flex min-h-12 items-center gap-2.5 rounded-xl bg-burgundy px-6 font-semibold text-white transition-colors hover:bg-[#7a1d2f]"><PenLine size={18} aria-hidden />Write a review</button>;

    return (
        <>
            {failed && <div role="alert" className="mx-auto mt-10 max-w-xl"><Note tone="warn">The reviews did not load.</Note><Button onClick={load} className="mt-3">Try again</Button></div>}
            {all === null && !failed && <p role="status" className={`mt-16 text-center ${muted}`}>Loading the reviews…</p>}
            {thanks && <div role="status" className="mx-auto mt-8 max-w-xl"><Note tone="good">Thank you. Your review is up, and you are in the line.</Note></div>}
            {speaker && (
                <section aria-label="Students in line" className="mt-12">
                    <div className="relative mx-auto max-w-4xl">
                        <figure key={now} aria-live="polite" className="speech rounded-3xl bg-slate-100 px-6 py-7 dark:bg-neutral-900 sm:px-10 sm:py-9">
                            <Stars rating={speaker.rating} size={24} />
                            <blockquote className="mt-3 whitespace-pre-line text-balance text-2xl font-extrabold leading-snug tracking-[-0.02em] [overflow-wrap:anywhere] sm:text-4xl sm:leading-[1.2]">{speaker.text.trim()}</blockquote>
                            <figcaption className={`mt-4 font-semibold ${muted}`}><span className="text-slate-900 dark:text-white">{nameOf(speaker)}</span>, {[speaker.role, when(speaker.date)].filter(Boolean).join(', ')}</figcaption>
                        </figure>
                        <ul className="mx-auto flex max-w-3xl justify-center border-b-[3px] border-slate-300 dark:border-neutral-700">
                            {line.map((r, i) => (
                                <li key={i} className="relative w-20 min-w-0 pt-9 sm:w-24">
                                    {i === now && <span aria-hidden className="absolute left-1/2 top-0 h-0 w-0 -translate-x-1/2 border-x-[14px] border-t-[20px] border-x-transparent border-t-slate-100 dark:border-t-neutral-900" />}
                                    <button type="button" aria-pressed={i === now} aria-label={`Review by ${nameOf(r)}, ${r.rating} stars`} onClick={() => setAt(i)} className="block w-full rounded-t-2xl px-[12%] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy"><Person i={reviews.length - 1 - i} active={i === now} /></button>
                                </li>
                            ))}
                        </ul>
                    </div>
                    <p className={`mt-4 text-center text-sm ${muted}`}>Pick a student to hear what they said.</p>
                </section>
            )}
            {all !== null && (
                <section className="mt-16">
                    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 border-b-[3px] border-burgundy pb-4">
                        <div>
                            <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">All reviews</h2>
                            <p className={`mt-1 ${muted}`}>{reviews.length ? `${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'}, ${average.toFixed(1)} stars on average` : 'No reviews yet. Yours can be the first.'}</p>
                        </div>
                        {write}
                    </div>
                    <ul className="divide-y divide-slate-200 dark:divide-white/10">
                        {reviews.map((r, i) => (
                            <li key={i} className="grid gap-x-8 gap-y-1.5 px-2 py-5 sm:grid-cols-[12rem_minmax(0,1fr)]">
                                <div><p className="font-bold">{nameOf(r)}</p><p className={`text-sm ${muted}`}>{[r.role, when(r.date)].filter(Boolean).join(', ')}</p><p className="mt-1"><Stars rating={r.rating} size={16} /></p></div>
                                <p className="whitespace-pre-line text-lg leading-relaxed [overflow-wrap:anywhere]">{r.text.trim()}</p>
                            </li>
                        ))}
                        {welcome && <li className="grid gap-x-8 gap-y-1.5 px-2 py-5 sm:grid-cols-[12rem_minmax(0,1fr)]"><div><p className="font-bold">{welcome.name}</p><p className="text-sm font-semibold text-burgundy dark:text-[#e0687f]">ConU Planner team</p></div><p className={`whitespace-pre-line leading-relaxed ${muted}`}>{welcome.text.trim()}</p></li>}
                    </ul>
                </section>
            )}
            {writing && <WriteReview onClose={() => setWriting(false)} onDone={() => { setWriting(false); setThanks(true); setAt(0); load(); }} />}
            <style>{`
                .person-in-line { transform-origin: 50% 100%; }
                @media (prefers-reduced-motion: no-preference) {
                    .person-in-line { transition: transform 260ms cubic-bezier(.2,.9,.3,1.4); }
                    button:hover > .person-in-line { transform: translateY(-5px); }
                    .person-talks { animation: person-talks 520ms cubic-bezier(.2,.9,.3,1.3); }
                    .speech { animation: speech 420ms cubic-bezier(.2,.9,.3,1.15); }
                }
                @keyframes person-talks { 45% { transform: translateY(-14px); } }
                @keyframes speech { from { opacity: 0; transform: translateY(12px) scale(.98); } }
            `}</style>
        </>
    );
}
