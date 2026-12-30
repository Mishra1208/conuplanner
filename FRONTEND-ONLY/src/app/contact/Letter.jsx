'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, Mail, Send } from 'lucide-react';
import { Note, muted } from '../pages/degree-tracker/pathfinder/ui';

const TO = 'contact.conuplanner@gmail.com';
// The value is what our sheet already uses for each kind of letter.
const KINDS = [['other', 'A question or an idea'], ['developer', 'I can code'], ['designer', 'I can design'], ['content', 'I can write or research'], ['tester', 'I can test']];
const EMPTY = { fullName: '', email: '', contact: '', helpType: 'other', suggestion: '' };
const load = () => import('@/lib/contact');
const PROBLEMS = { 'auth/invalid-email': 'That email address does not look right.', 'auth/too-many-requests': 'Too many tries. Wait a few minutes, or write to us by email.', 'auth/network-request-failed': 'You seem to be offline. Your letter is still here, so try again.' };

/** A stamp with the Hall Building on it. */
const Stamp = ({ className = '' }) => (
    <svg aria-hidden viewBox="0 0 74 88" className={className}>
        <rect x="2" y="2" width="70" height="84" rx="3" strokeDasharray="5 4" strokeWidth="3" className="fill-white stroke-white dark:fill-neutral-200 dark:stroke-black" />
        <rect x="8" y="8" width="58" height="72" className="fill-burgundy" />
        <path d="M15 62V30h44v32M21 30v-7h32v7" fill="#fff" />
        {Array.from({ length: 24 }, (_, i) => <rect key={i} x={19 + (i % 6) * 6.300} y={34 + Math.floor(i / 6) * 6.500} width="4" height="4" fill={[2, 9, 16, 19].includes(i) ? '#e0a422' : '#c9899a'} />)}
        <path d="M8 62h58" stroke="#fff" strokeWidth="2" />
        <text x="37" y="75" textAnchor="middle" fill="#fff" fontSize="9" fontWeight="800">MONTRÉAL</text>
    </svg>
);

function Envelope({ sent }) {
    return (
        <div aria-hidden className={`envelope mx-auto w-64 ${sent ? 'envelope-sent' : ''}`}>
            <svg viewBox="0 0 256 168" strokeWidth="2.500" strokeLinejoin="round" className="w-full overflow-visible stroke-slate-400 dark:stroke-neutral-500">
                <path d="M4 10h248v154H4Z" className="fill-white dark:fill-neutral-900" />
                <path d="M4 164l92-78M252 164l-92-78" fill="none" />
                <path d="M4 10l124 92L252 10Z" className="fill-slate-100 dark:fill-neutral-800" />
                <circle cx="128" cy="96" r="21" stroke="none" className="fill-burgundy" />
                <path d="M118 96l7 7 13-14" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
            </svg>
        </div>
    );
}

/** The contact form, as a letter. It is sealed until the address is confirmed, and then it goes. */
export default function Letter() {
    const [letter, setLetter] = useState(EMPTY);
    const [state, setState] = useState('write'); // write, checking, wait, sending, sent, known
    const [problem, setProblem] = useState('');
    const [copied, setCopied] = useState(false);
    const top = useRef(null);
    const busy = useRef(false);
    const change = (e) => setLetter({ ...letter, [e.target.name]: e.target.value });

    const send = async () => {
        setState('sending');
        try {
            const { sendLetter } = await load();
            await sendLetter(letter);
            setState('sent');
        } catch {
            setProblem('The letter did not go. Check your connection and try again.');
            setState('write');
        }
    };
    const submit = async (e) => {
        e.preventDefault();
        setProblem('');
        setState('checking');
        try {
            const { confirmAddress } = await load();
            const answer = await confirmAddress(letter.email.trim());
            if (answer === 'ready') await send();
            else setState(answer);
        } catch (err) {
            setProblem(PROBLEMS[err.code] ?? 'We could not check your address. Try again, or write to us by email.');
            setState('write');
        }
    };
    const look = async (asked) => {
        if (busy.current) return;
        busy.current = true;
        try {
            const { isConfirmed } = await load();
            if (await isConfirmed()) await send();
            else if (asked) setProblem('The link has not been opened yet. Look in your spam folder too.');
        } catch {
            if (asked) setProblem('We could not check. Try again in a moment.');
        } finally { busy.current = false; }
    };
    const latest = useRef(look);
    useEffect(() => { latest.current = look; });
    // The letter goes by itself once the link is opened and this page is in front again.
    useEffect(() => {
        if (state !== 'wait') return;
        const check = () => document.visibilityState === 'visible' && latest.current(false);
        const every = setInterval(check, 6000);
        document.addEventListener('visibilitychange', check);
        return () => { clearInterval(every); document.removeEventListener('visibilitychange', check); };
    }, [state]);
    useEffect(() => { if (state === 'wait' || state === 'known' || state === 'sent') top.current?.focus(); }, [state]);

    const copy = async () => { try { await navigator.clipboard.writeText(TO); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { window.location.href = `mailto:${TO}`; } };
    const mail = `mailto:${TO}?subject=${encodeURIComponent(`${KINDS.find(([k]) => k === letter.helpType)[1]} (ConU Planner)`)}&body=${encodeURIComponent(`${letter.suggestion}\n\n${letter.fullName}`)}`;
    const line = 'w-full border-0 border-b-2 border-slate-300 bg-transparent px-0.5 py-2 text-lg font-semibold outline-none transition-colors placeholder:font-normal placeholder:text-slate-500 focus:border-burgundy dark:border-white/20 dark:focus:border-rose-300';
    const button = 'inline-flex min-h-12 items-center justify-center gap-2.5 rounded-xl bg-burgundy px-6 font-semibold text-white transition-colors hover:bg-[#7a1d2f] disabled:cursor-wait disabled:opacity-70';
    const plain = 'min-h-11 font-semibold underline underline-offset-4 hover:text-burgundy dark:hover:text-rose-300';
    const writing = state === 'write' || state === 'checking';

    return (
        <div className="mx-auto mt-12 max-w-3xl">
            {writing ? (
                <form onSubmit={submit} className="relative rounded-3xl border border-slate-300 bg-white px-5 pb-7 pt-7 dark:border-white/15 dark:bg-neutral-950 sm:px-10 sm:pb-10 sm:pt-9">
                    <Stamp className="absolute right-5 top-5 w-14 rotate-[5deg] sm:right-9 sm:top-7 sm:w-20" />
                    <p className="pr-20 text-2xl font-extrabold tracking-tight sm:text-3xl">Dear ConU Planner,</p>
                    <fieldset className="mt-10 sm:mt-9">
                        <legend className={`text-sm font-semibold ${muted}`}>What is it about?</legend>
                        <div className="mt-2.5 flex flex-wrap gap-2 sm:pr-24">
                            {KINDS.map(([key, name]) => (
                                <label key={key} className="cursor-pointer rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold transition-colors hover:border-slate-500 has-[:checked]:border-burgundy has-[:checked]:bg-burgundy has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-burgundy dark:border-white/20">
                                    <input type="radio" name="helpType" value={key} checked={letter.helpType === key} onChange={change} className="sr-only" />{name}
                                </label>
                            ))}
                        </div>
                    </fieldset>
                    <label className="mt-7 block">
                        <span className={`text-sm font-semibold ${muted}`}>Your message</span>
                        <textarea name="suggestion" required maxLength={3000} rows={5} value={letter.suggestion} onChange={change} className="letter-lines mt-1 block w-full resize-y border-0 bg-transparent px-0.5 text-lg outline-none" />
                    </label>
                    <div className="mt-7 grid gap-x-8 gap-y-5 sm:grid-cols-2">
                        <label className="block"><span className={`text-sm font-semibold ${muted}`}>Your name</span><input name="fullName" required maxLength={100} autoComplete="name" value={letter.fullName} onChange={change} className={line} /></label>
                        <label className="block"><span className={`text-sm font-semibold ${muted}`}>Your email</span><input type="email" name="email" required maxLength={200} autoComplete="email" value={letter.email} onChange={change} className={line} /></label>
                        <label className="block"><span className={`text-sm font-semibold ${muted}`}>Phone (optional)</span><input type="tel" name="contact" maxLength={40} autoComplete="tel" value={letter.contact} onChange={change} className={line} /></label>
                    </div>
                    {problem && <div role="alert" className="mt-6"><Note tone="warn">{problem}</Note></div>}
                    <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
                        <button type="submit" disabled={state === 'checking'} className={button}><Send size={18} aria-hidden />{state === 'checking' ? 'Sealing…' : 'Send letter'}</button>
                        <p className={`max-w-xs text-sm leading-relaxed ${muted}`}>We first email you a link, to be sure we can answer you.</p>
                    </div>
                </form>
            ) : (
                <div ref={top} tabIndex={-1} role="status" className="flex flex-col items-center rounded-3xl border border-slate-300 px-5 py-14 text-center outline-none dark:border-white/15">
                    <Envelope sent={state === 'sent'} />
                    <h2 className="mt-8 text-3xl font-extrabold tracking-[-0.03em] sm:text-4xl">{{ wait: 'One click left', sending: 'Sending…', sent: 'It’s on its way!', known: 'We know you already' }[state]}</h2>
                    <div className={`mt-3 max-w-md text-balance text-lg leading-relaxed ${muted}`}>
                        {state === 'wait' && <p>We sent a link to <strong className="break-all text-slate-900 dark:text-white">{letter.email}</strong>. Open it, come back here, and your letter goes by itself.</p>}
                        {state === 'sent' && <p>Thank you, {letter.fullName.trim().split(' ')[0]}. If it needs an answer, we will write to {letter.email}.</p>}
                        {state === 'known' && <p>This address wrote to us before, so we cannot send it a new link. Send your letter from your own email instead: it is already filled in.</p>}
                    </div>
                    {problem && state === 'wait' && <div role="alert" className="mt-5"><Note tone="warn">{problem}</Note></div>}
                    <div className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
                        {state === 'wait' && <><button type="button" onClick={() => { setProblem(''); look(true); }} className={button}><Check size={18} aria-hidden />I opened the link</button><button type="button" onClick={() => { setProblem(''); setState('write'); }} className={plain}>Change my letter</button></>}
                        {state === 'known' && <><a href={mail} className={button}><Mail size={18} aria-hidden />Open my email</a><button type="button" onClick={() => setState('write')} className={plain}>Use another address</button></>}
                        {state === 'sent' && <button type="button" onClick={() => { setLetter({ ...letter, suggestion: '' }); setState('write'); }} className={plain}>Write another</button>}
                    </div>
                </div>
            )}
            <p className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center">
                <span className={muted}>Or write to</span>
                <a href={`mailto:${TO}`} className="break-all font-bold underline decoration-burgundy/40 underline-offset-4 hover:text-burgundy dark:hover:text-rose-300">{TO}</a>
                <button type="button" onClick={copy} className="min-h-10 rounded-lg px-3 text-sm font-semibold text-burgundy hover:bg-slate-100 dark:text-rose-300 dark:hover:bg-white/10">{copied ? 'Copied' : 'Copy'}</button>
            </p>
            <style>{`
                .letter-lines { line-height: 2.4rem; background-image: repeating-linear-gradient(transparent 0 calc(2.4rem - 2px), rgb(203 213 225) calc(2.4rem - 2px) 2.4rem); background-attachment: local; }
                [data-theme="dark"] .letter-lines { background-image: repeating-linear-gradient(transparent 0 calc(2.4rem - 2px), rgb(255 255 255 / .18) calc(2.4rem - 2px) 2.4rem); }
                .letter-lines:focus-visible { outline: 2px solid #912338; outline-offset: 6px; border-radius: 4px; }
                @media (prefers-reduced-motion: no-preference) {
                    .envelope { animation: envelope-in 600ms cubic-bezier(.2,.9,.3,1.3) backwards; }
                    .envelope-sent { animation: envelope-go 1.5s cubic-bezier(.5,0,.3,1); }
                }
                @keyframes envelope-in { from { opacity: 0; transform: translateY(-30px) rotate(-6deg); } }
                @keyframes envelope-go { 25% { transform: translateX(-26px) rotate(-7deg); } 60% { transform: translate(130%, -60px) rotate(9deg); opacity: 0; } 61% { transform: translate(-130%, 20px) rotate(-6deg); opacity: 0; } 100% { transform: none; opacity: 1; } }
            `}</style>
        </div>
    );
}
