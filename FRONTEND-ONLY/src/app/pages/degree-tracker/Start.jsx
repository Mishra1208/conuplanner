'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useUser } from '@clerk/nextjs';
import { ArrowRight, ChevronRight, Search, Trash2, X } from 'lucide-react';
import { Button, Dialog, Note, muted } from './pathfinder/ui';
import Street from './Street';

const simple = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

// The same answers and courses, whatever was added when the plan was saved.
const sameplan = (a, b) => ['programId', 'second', 'entry', 'start', 'cap', 'summer', 'done', 'exempt', 'letter', 'choices', 'notBefore', 'at', 'alt', 'skip', 'added', 'when'].every((k) => sorted(a[k]) === sorted(b[k]));
const sorted = (v) => JSON.stringify(v ?? null, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([p], [q]) => (p < q ? -1 : 1))) : x));

// What students call their program
const SHORT = {
    cs: 'cs comp sci', software: 'soen', 'cs-data': 'cs comp sci', 'cs-health': 'cs comp sci', 'cs-arts': 'cs comp sci cart', 'cs-minor': 'cs comp sci',
    computer: 'coen', electrical: 'elec', mechanical: 'mech', industrial: 'indu', aero: 'aero', building: 'bldg', civil: 'civi', chemical: 'chem',
    accountancy: 'accounting', 'accountancy-honours': 'accounting', 'accountancy-cert': 'accounting', btm: 'btm', supply: 'scom', hrm: 'hr hrm',
};

/** The first step: pick a building or type a program. `faculties`: [{ id, name, about, href, draft, sections: [[title, programs]] }]. */
export default function Start({ faculties }) {
    const [at, setAt] = useState('gina');
    const [text, setText] = useState('');
    const [device, setDevice] = useState({}); // plans in progress on this device, by faculty
    const [account, setAccount] = useState({}); // plans saved to the account
    const [failed, setFailed] = useState(false);
    const [going, setGoing] = useState(null); // the plan someone wants to delete
    const { user, isLoaded } = useUser();
    const userId = isLoaded ? user?.id : null;

    useEffect(() => {
        const read = () => setDevice(Object.fromEntries(faculties.map((f) => {
            try { return [f.id, JSON.parse(localStorage.getItem(f.draft))]; } catch { return [f.id, null]; }
        })));
        read();
        window.addEventListener('storage', read);
        return () => window.removeEventListener('storage', read);
    }, [faculties]);
    useEffect(() => {
        setAccount({}); setFailed(false);
        if (!userId) return;
        let live = true;
        Promise.all([import('@/lib/firebase/firestore'), import('@/lib/pathfinder/profile.mjs')]).then(async ([{ getDegreePlan }, { openSaved }]) => {
            const found = await Promise.all(faculties.map(async (f) => [f.id, await getDegreePlan(userId, f.store)]));
            if (!live) return;
            setFailed(found.some(([, plan]) => plan === undefined));
            // Plans from the older Pathfinder kept their program under another name.
            setAccount(Object.fromEntries(found.map(([id, plan]) => [id, plan && { ...plan, programId: openSaved(plan, '2027F')?.profile.programId ?? '' }])));
        }).catch(() => live && setFailed(true));
        return () => { live = false; };
    }, [userId, faculties]);

    const kept = faculties.flatMap((f) => {
        const nameOf = (id) => id && f.sections.flatMap(([, list]) => list).find((p) => p.id === id || (p.id === 'aero' && id.startsWith('aero-')))?.name;
        const here = nameOf(device[f.id]?.programId) ? device[f.id] : null, there = account[f.id];
        const same = here && there && sameplan(here, there);
        return [
            here && { name: nameOf(here.programId), where: same ? 'Saved to your account' : there ? 'On this device, not the same as your saved plan' : 'Kept on this device', href: `${f.href}?continue=1`, faculty: f, on: 'device', same },
            there && !same && { name: nameOf(there.programId), where: 'Saved to your account', href: there.programId ? `${f.href}?saved=1` : f.href, faculty: f, on: 'account' },
        ].filter(Boolean);
    });
    const remove = async (everywhere) => {
        const { faculty: f, on } = going;
        if (on === 'account' || everywhere) {
            const { deleteDegreePlan } = await import('@/lib/firebase/firestore');
            const { success } = await deleteDegreePlan(userId, f.store);
            if (!success) return setGoing({ ...going, failed: true });
            setAccount((now) => ({ ...now, [f.id]: null }));
        }
        if (on === 'device') {
            try { localStorage.removeItem(f.draft); } catch { /* storage is off */ }
            setDevice((now) => ({ ...now, [f.id]: null }));
        }
        setGoing(null);
    };

    const words = simple(text).split(/\s+/).filter(Boolean);
    const matches = useMemo(() => {
        if (!words.length) return null;
        const has = (words, text) => { const all = simple(text).split(/[^a-z0-9]+/); return words.every((w) => all.some((a) => a.startsWith(w))); };
        const found = faculties.flatMap((f) => f.sections.flatMap(([title, list]) => list.map((p) => {
            const own = `${p.name} ${p.degree} ${SHORT[p.id] ?? ''}`;
            return { ...p, from: f, near: has(words, own) ? 0 : has(words, `${own} ${title} ${f.name} ${f.id}`) ? 1 : 2 };
        })));
        return found.filter((p) => p.near < 2).sort((a, b) => a.near - b.near); // a match in the name comes before one in the heading
    }, [text, faculties]); // eslint-disable-line react-hooks/exhaustive-deps
    const homes = matches && [...new Set(matches.map((m) => m.from.id))];
    const lit = homes?.length === 1 ? homes[0] : at;
    const faculty = faculties.find((f) => f.id === at);

    const row = (p, f, school) => (
        <li key={p.id}>
            <Link href={`${f.href}?program=${p.id}`} className="group flex min-h-14 items-center gap-3 px-2 py-3.5 transition-colors hover:bg-slate-50 dark:hover:bg-white/5">
                <span className="min-w-0 flex-1"><span className="block text-[1.0625rem] font-semibold leading-snug group-hover:text-burgundy dark:group-hover:text-rose-300">{p.name}</span>{school && <span className={`block text-sm ${muted}`}>{f.name}</span>}</span>
                <span className={`shrink-0 text-right text-sm ${muted}`}>{p.degree}, {p.credits} credits</span>
                <ChevronRight size={17} aria-hidden className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-burgundy dark:group-hover:text-rose-300" />
            </Link>
        </li>
    );

    return (
        <>
            {kept.length > 0 && (
                <ul className="mx-auto mt-8 max-w-3xl divide-y divide-slate-200 rounded-2xl border border-slate-300 dark:divide-white/10 dark:border-white/20">
                    {kept.map((k) => (
                        <li key={k.href} className="flex items-center gap-1 pr-2 sm:pr-3">
                            <Link href={k.href} className="group flex min-w-0 flex-1 items-center gap-4 rounded-2xl py-3.5 pl-4 pr-2 sm:pl-5">
                                <svg viewBox="0 0 44 44" aria-hidden className="w-11 shrink-0"><path d="m4 11 12-5 12 5 12-5v28l-12 5-12-5-12 5z" fill="#fffaf0" stroke="#64748b" strokeWidth="2" strokeLinejoin="round" /><path d="M16 6v28M28 11v28" stroke="#bcd3e6" strokeWidth="2" /><path d="M9 31c6-1 5-10 11-10s5 7 10 6 4-7 6-10" fill="none" stroke="#912338" strokeWidth="2.600" strokeLinecap="round" /></svg>
                                <span className="min-w-0 flex-1"><span className="block text-lg font-extrabold leading-tight tracking-tight group-hover:text-burgundy dark:group-hover:text-rose-300">{k.name ? `Continue your ${k.name} plan` : 'Your plan from the older Pathfinder'}</span><span className={`mt-0.5 block text-sm ${muted}`}>{k.where}</span></span>
                                <ArrowRight size={20} aria-hidden className="shrink-0 text-burgundy transition-transform group-hover:translate-x-1 dark:text-rose-300" />
                            </Link>
                            <button type="button" onClick={() => setGoing(k)} aria-label={`Delete your ${k.name || 'older'} plan${k.on === 'account' ? ' from your account' : ''}`} title="Delete this plan" className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-burgundy dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-rose-300"><Trash2 size={18} aria-hidden /></button>
                        </li>
                    ))}
                </ul>
            )}
            {failed && <p role="status" className={`mx-auto mt-4 max-w-3xl px-2 text-sm ${muted}`}>The plans in your account could not be loaded. Refresh the page to try again.</p>}
            {going && (
                <Dialog title={`Delete your ${going.name || 'older'} plan?`} onClose={() => setGoing(null)} footer={<><Button onClick={() => setGoing(null)}>Keep it</Button>{going.same && <Button onClick={() => remove(true)}>Delete everywhere</Button>}<Button look="primary" onClick={() => remove(false)}>{going.same ? 'Remove from this device' : 'Delete plan'}</Button></>}>
                    <p className="leading-relaxed">{going.same ? 'It is saved to your account. If you remove it from this device only, you can open it again from your account.' : <>{going.on === 'account' ? 'This removes the plan from your account' : 'This removes the plan from this device'}, and it can’t be undone.{going.on === 'device' && (account[going.faculty.id] ? ' The plan saved to your account stays there.' : userId ? '' : ' If you saved a plan to your account, that one stays there.')}</>}</p>
                    {going.failed && <Note tone="warn" className="mt-3">It could not be deleted. Try again.</Note>}
                </Dialog>
            )}
            <label className="mx-auto mt-8 flex max-w-3xl cursor-text items-center gap-4 rounded-3xl border border-slate-300 bg-white px-5 transition-colors focus-within:border-burgundy hover:border-slate-500 dark:border-white/20 dark:bg-neutral-900 dark:hover:border-white/40 sm:px-7">
                <Search size={22} aria-hidden className="shrink-0 text-slate-400" />
                <span className="sr-only">Your program</span>
                <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setText('')} placeholder="Your program" autoComplete="off" spellCheck={false} className="h-16 w-full min-w-0 bg-transparent text-xl font-bold tracking-tight outline-none placeholder:font-medium placeholder:text-slate-500 dark:placeholder:text-slate-400 sm:h-[4.5rem] sm:text-2xl" />
                {text && <button type="button" aria-label="Clear" onClick={() => setText('')} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"><X size={20} aria-hidden /></button>}
            </label>

            <section aria-label="Your school" className="relative mt-10">
                <Street at={lit} />
                <div className="grid grid-cols-2 gap-3 sm:gap-8">
                    {faculties.map((f, i) => (
                        <button key={f.id} type="button" aria-pressed={!matches && at === f.id} onClick={() => { setText(''); setAt(f.id); }} className={`group flex flex-col justify-start rounded-b-2xl border-t-[5px] px-1 pb-2 pt-4 text-left outline-none transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy sm:px-3 ${lit === f.id ? 'border-burgundy' : 'border-slate-200 hover:border-slate-400 dark:border-neutral-800 dark:hover:border-neutral-500'}`}>
                            {/* The building above belongs to the button too */}
                            <span aria-hidden className={`absolute top-0 aspect-[500/380] w-1/2 ${i ? 'right-0' : 'left-0'}`} />
                            <span className={`block text-xl font-extrabold leading-tight tracking-[-0.02em] sm:text-3xl ${lit === f.id ? 'text-burgundy dark:text-[#e0687f]' : ''}`}>{f.name}</span>
                            <span className={`mt-1 block text-sm leading-snug sm:text-base ${muted}`}>{f.about}</span>
                        </button>
                    ))}
                </div>
            </section>

            <section aria-live="polite" aria-label="Programs" className="mt-14">
                {matches ? (
                    <>
                        <h2 className="border-b-[3px] border-burgundy pb-4 text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">{matches.length ? `${matches.length} ${matches.length === 1 ? 'program' : 'programs'}` : 'Not here yet'}</h2>
                        {matches.length ? <ul className="divide-y divide-slate-200 dark:divide-white/10">{matches.map((p) => row(p, p.from, true))}</ul>
                            : <p className={`max-w-[62ch] px-2 py-6 text-lg leading-relaxed ${muted}`}>We cover the undergraduate programs of Gina Cody and John Molson. For any other program, use the <Link href="/pages/planner" className="font-semibold text-burgundy underline underline-offset-4 dark:text-rose-300">course planner</Link> to make your own list.</p>}
                    </>
                ) : (
                    <div key={at} className="programs-in columns-1 gap-14 md:columns-2">
                        {faculty.sections.map(([title, list]) => (
                            <div key={title} className="mb-12 break-inside-avoid">
                                <h2 className="border-b-[3px] border-burgundy pb-3 text-[1.625rem] font-extrabold leading-tight tracking-tight">{title}</h2>
                                <ul className="divide-y divide-slate-200 dark:divide-white/10">{list.map((p) => row(p, faculty))}</ul>
                            </div>
                        ))}
                    </div>
                )}
            </section>
            <style>{'@media (prefers-reduced-motion: no-preference) { .programs-in { animation: programs-in 420ms cubic-bezier(.2,.8,.2,1); } } @keyframes programs-in { from { opacity: 0; transform: translateY(16px); } }'}</style>
        </>
    );
}
