'use client';
import { useState } from 'react';
import Link from 'next/link';
import { SignInButton, useUser } from '@clerk/nextjs';

const button = 'inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-burgundy px-5 font-semibold text-white transition-colors hover:bg-[#7a1d2f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy disabled:opacity-60';
const MESSAGES = {
    done: 'You’re on the list.',
    known: 'You’re already on the list.',
    failed: 'That didn’t go through. Check the address and try again.',
};
const art = 'w-20 shrink-0 overflow-visible sm:w-28';
const metal = 'stroke-slate-500 dark:stroke-neutral-500';

/** A school locker. Its door opens when you point at this side, and stays open once you are signed in. */
const Locker = ({ open }) => (
    <svg viewBox="0 0 112 150" aria-hidden className={`${art} ${open ? 'locker-open' : ''}`}>
        <path d="M24 142v8M88 142v8" strokeWidth="5" className={metal} />
        <rect x="16" y="4" width="80" height="140" rx="5" className="fill-slate-300 dark:fill-neutral-700" />
        <rect x="22" y="10" width="68" height="128" rx="2" fill="#3a1019" />
        <path d="M22 54h68M22 112h68" stroke="#7a1d2f" strokeWidth="4" />
        {/* The plan on the shelf, and what else a student keeps */}
        <rect x="38" y="66" width="36" height="44" rx="3" fill="#fffaf0" /><path d="M38 69q0-3 3-3h30q3 0 3 3v6H38z" fill="#e8b13c" />
        {[83, 92, 101].map((y) => <path key={y} d={`m43 ${y} 2.500 2.500 4-5M54 ${y}h14`} fill="none" stroke="#4d9a6c" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" />)}
        <path d="M30 24h8v28h-8zM39 20h9v32h-9z" fill="#bcd3e6" /><path d="M49 27h7v25h-7z" fill="#e8b13c" /><circle cx="74" cy="44" r="8" fill="#4d9a6c" />
        <path d="M34 122h20q6 0 8 8v6H34z" fill="#e2e8f0" />
        <g className="locker-door"><rect x="19" y="7" width="74" height="134" rx="4" fill="#912338" /><path d="M40 24h32M40 32h32M40 40h32" stroke="#5e1524" strokeWidth="3.500" strokeLinecap="round" /><path d="M82 70v16" stroke="#e8b13c" strokeWidth="5" strokeLinecap="round" /></g>
    </svg>
);

/** A mailbox. A letter waits over the slot while you type, and drops in when you are on the list. */
const Mailbox = ({ letter }) => (
    <svg viewBox="0 0 112 150" aria-hidden className={`${art} mail-${letter}`}>
        <defs><clipPath id="mail-slot"><path d="M-10-40h132v107H-10z" /></clipPath></defs>
        <path d="M32 134v16M80 134v16" strokeWidth="6" className={metal} />
        <path d="M18 70q0-30 38-30t38 30v64q0 5-5 5H23q-5 0-5-5z" fill="#912338" />
        <path d="M18 70q0-30 38-30t38 30z" fill="#a62c45" />
        <rect x="28" y="62" width="56" height="8" rx="4" fill="#3a1019" />
        <g clipPath="url(#mail-slot)"><g className="mail-letter"><rect x="34" y="18" width="44" height="30" rx="3" fill="#fffaf0" stroke="#94a3b8" strokeWidth="1.800" /><path d="m35 20 21 15 21-15" fill="none" stroke="#94a3b8" strokeWidth="1.800" strokeLinejoin="round" /><circle cx="56" cy="35" r="4.500" fill="#912338" /></g></g>
        <rect x="36" y="86" width="40" height="26" rx="3" fill="#fffaf0" /><path d="M43 95h26M43 103h16" stroke="#b9ad97" strokeWidth="3" strokeLinecap="round" />
        <g className="mail-flag"><path d="M97 94V68" stroke="#e8b13c" strokeWidth="5" strokeLinecap="round" /><path d="M95 66h14v11H95z" fill="#e8b13c" /></g>
    </svg>
);

const Side = ({ picture, title, text, children }) => (
    <div className="closing-side flex items-end gap-5 border-b-2 border-slate-400 dark:border-neutral-600 sm:gap-7 md:first:pr-10">
        {picture}
        <div className="min-w-0 flex-1 pb-6">
            <h2 className="text-2xl font-extrabold leading-tight tracking-[-0.03em]">{title}</h2>
            <p className="mt-1.5 text-pretty leading-relaxed text-slate-600 dark:text-slate-400">{text}</p>
            {children}
        </div>
    </div>
);

/** The end of the home page: save your work, and hear about updates. */
export default function Closing() {
    const { isLoaded, isSignedIn } = useUser();
    const [email, setEmail] = useState('');
    const [status, setStatus] = useState('idle'); // idle, sending, done, known, failed
    const submit = async (e) => {
        e.preventDefault();
        setStatus('sending');
        try {
            const res = await fetch('/api/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });
            setStatus(res.ok ? 'done' : res.status === 409 ? 'known' : 'failed');
        } catch {
            setStatus('failed');
        }
    };
    const finished = status === 'done' || status === 'known';
    const signedIn = isLoaded && isSignedIn;
    return (
        <section aria-label="Stay with us" className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
            <style>{`
                .locker-door { transform-origin: 19px 0; }
                .locker-open .locker-door, .closing-side:is(:hover, :focus-within) .locker-door { transform: scaleX(.16) skewY(-7deg); }
                .mail-letter { transform: translateY(26px); }
                .closing-side:is(:hover, :focus-within) .mail-letter, .mail-ready .mail-letter { transform: translateY(6px) rotate(-3deg); }
                .closing-side .mail-sent .mail-letter { transform: translateY(60px); }
                .mail-flag { transform-origin: 97px 94px; transform: rotate(90deg); }
                .mail-sent .mail-flag { transform: none; }
                @media (prefers-reduced-motion: no-preference) {
                    .locker-door { transition: transform .5s cubic-bezier(.3,.9,.3,1); }
                    .mail-letter { transition: transform .45s cubic-bezier(.3,1.300,.5,1); }
                    .mail-flag { transition: transform .4s .35s cubic-bezier(.3,1.800,.5,1); }
                }
            `}</style>
            <div className="grid gap-12 md:grid-cols-2 md:gap-0">
                <Side picture={<Locker open={signedIn} />} title="Keep your plan" text="Save your degree plan and courses, for free.">
                    <div className="mt-4">{signedIn ? <Link href="/dashboard" className={button}>Open my dashboard</Link> : <SignInButton mode="modal"><button type="button" className={button}>Sign in</button></SignInButton>}</div>
                </Side>
                <Side picture={<Mailbox letter={finished ? 'sent' : email ? 'ready' : 'idle'} />} title="Hear about big updates" text="New features and registration dates. No spam.">
                    {!finished && (
                        <form onSubmit={submit} className="mt-4 flex flex-wrap gap-2.5">
                            <input type="email" required aria-label="Your email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-11 min-w-0 flex-[1_1_10rem] rounded-xl border border-slate-300 bg-transparent px-4 text-base outline-none placeholder:text-slate-500 focus:border-burgundy focus:ring-2 focus:ring-burgundy/20 dark:border-white/25 dark:placeholder:text-slate-400" />
                            <button type="submit" disabled={status === 'sending'} className={button}>{status === 'sending' ? 'Sending…' : 'Subscribe'}</button>
                        </form>
                    )}
                    <p role="status" className={`font-semibold ${finished ? 'mt-4 text-lg' : status === 'failed' ? 'mt-3' : ''}`}>{MESSAGES[status]}</p>
                </Side>
            </div>
        </section>
    );
}
