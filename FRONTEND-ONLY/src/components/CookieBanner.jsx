'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

/** Asks once whether visits may be counted. Nothing is counted before a yes. */
export default function CookieBanner() {
    const [open, setOpen] = useState(false);
    useEffect(() => {
        let answer;
        try { answer = localStorage.getItem('conu_cookie_consent'); } catch { return; }
        if (answer) return;
        const timer = setTimeout(() => setOpen(true), 1500);
        return () => clearTimeout(timer);
    }, []);
    if (!open) return null;
    const choose = (answer) => {
        try { localStorage.setItem('conu_cookie_consent', answer); } catch { /* storage is off */ }
        window.dispatchEvent(new Event('conu_cookie_update'));
        setOpen(false);
    };
    const button = 'min-h-11 flex-1 rounded-xl px-4 font-semibold transition-colors';
    return (
        <section aria-label="Cookies" className="cookie-in fixed inset-x-4 bottom-4 z-[2147483647] rounded-2xl border border-slate-300 bg-white p-5 text-slate-900 shadow-lg shadow-black/10 dark:border-white/20 dark:bg-neutral-900 dark:text-white sm:left-auto sm:right-6 sm:w-96" style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}>
            <p className="text-lg font-extrabold tracking-tight">May we count your visit?</p>
            <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">It shows us which pages students use. Everything works without it. <Link href="/pages/privacy" className="font-semibold text-burgundy underline underline-offset-4 dark:text-rose-300">Privacy</Link></p>
            <div className="mt-4 flex gap-3">
                <button type="button" onClick={() => choose('declined')} className={`${button} border border-slate-300 hover:bg-slate-100 dark:border-white/20 dark:hover:bg-white/10`}>No thanks</button>
                <button type="button" onClick={() => choose('accepted')} className={`${button} bg-burgundy text-white hover:bg-[#7a1d2f]`}>Yes, count it</button>
            </div>
            <style>{'@media (prefers-reduced-motion: no-preference) { .cookie-in { animation: cookie-in 420ms cubic-bezier(.2,.9,.3,1.1); } } @keyframes cookie-in { from { opacity: 0; transform: translateY(40px); } }'}</style>
        </section>
    );
}
