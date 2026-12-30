'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Check, Instagram, Mail } from 'lucide-react';
import { TOOLS } from '@/data/tools';

const EMAIL = 'contact.conuplanner@gmail.com';
const ABOUT = [['About us', '/about'], ['Student reviews', '/reviews'], ['Contact', '/contact'], ['Privacy policy', '/pages/privacy'], ['Terms of service', '/pages/terms']];
const item = 'inline-flex min-h-9 items-center text-left text-slate-600 transition-colors hover:text-burgundy dark:text-slate-400 dark:hover:text-rose-300';

const Column = ({ title, children }) => (
    <div>
        <p className="mb-2 font-bold tracking-tight">{title}</p>
        <ul>{children}</ul>
    </div>
);

export default function Footer() {
    const [copied, setCopied] = useState(false);
    const copyEmail = async () => {
        try {
            await navigator.clipboard.writeText(EMAIL);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch { /* the address is on the button, so it can still be read */ }
    };
    const resetCookies = () => {
        try { localStorage.removeItem('conu_cookie_consent'); } catch { /* storage is off */ }
        window.location.reload();
    };

    return (
        <footer style={{ fontFamily: 'var(--font-jakarta), sans-serif' }} className="border-t border-slate-200 bg-white text-slate-900 dark:border-white/10 dark:bg-black dark:text-white print:hidden">
            <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
                <div className="grid grid-cols-2 gap-x-8 gap-y-10 lg:grid-cols-[1.7fr_1fr_1fr_1fr]">
                    <div className="col-span-2 lg:col-span-1">
                        <p className="text-2xl font-extrabold tracking-[-0.03em]">ConU <span className="text-burgundy dark:text-[#e0687f]">Planner</span></p>
                        <p className="mt-3 max-w-xs leading-relaxed text-slate-600 dark:text-slate-400">A free planning tool for Concordia students.</p>
                        <div className="mt-4 flex flex-col items-start">
                            <button type="button" onClick={copyEmail} title="Copy this address" className={`${item} gap-2.5`}>{copied ? <Check size={18} aria-hidden /> : <Mail size={18} aria-hidden />}{copied ? 'Email copied' : EMAIL}</button>
                            <a href="https://www.instagram.com/conuplanner/" target="_blank" rel="noopener noreferrer" className={`${item} gap-2.5`}><Instagram size={18} aria-hidden />instagram.com/conuplanner</a>
                        </div>
                    </div>
                    {TOOLS.map(([title, tools]) => (
                        <Column key={title} title={title}>{tools.map(([name, , href]) => <li key={href}><Link href={href} className={item}>{name}</Link></li>)}</Column>
                    ))}
                    <Column title="ConU Planner">
                        {ABOUT.map(([name, href]) => <li key={href}><Link href={href} className={item}>{name}</Link></li>)}
                        <li><button type="button" onClick={resetCookies} className={item}>Cookie settings</button></li>
                    </Column>
                </div>
                <p className="mt-12 border-t border-slate-200 pt-6 text-sm text-slate-600 dark:border-white/10 dark:text-slate-400">© {new Date().getFullYear()} ConU Planner, Montreal. Not affiliated with Concordia University.</p>
            </div>
        </footer>
    );
}
