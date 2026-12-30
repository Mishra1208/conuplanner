'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Github, Instagram, Linkedin } from 'lucide-react';
import { TEAM } from '@/data/team';

const ICONS = { GitHub: Github, LinkedIn: Linkedin, Instagram };
const BOXES = ['Lead', 'Code', 'Data', 'Design'];

const Clip = () => <svg aria-hidden viewBox="0 0 24 60" fill="none" strokeWidth="3" strokeLinecap="round" className="absolute -top-5 left-3 z-10 h-14 rotate-[8deg] stroke-slate-500 dark:stroke-slate-300"><path d="M7 18v26a5 5 0 0 0 10 0V12a8 8 0 0 0-16 0" transform="translate(3 2)" /></svg>;

/** The team, as four student registration forms. Each one fills itself in, and then gets its stamp. */
export default function Team() {
    const list = useRef(null);
    const [seen, setSeen] = useState(null); // null: no animation (yet), otherwise the forms already on screen
    useEffect(() => {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches || list.current.getBoundingClientRect().top < innerHeight * 0.6) return;
        setSeen([]);
        const watch = new IntersectionObserver((forms) => {
            for (const { isIntersecting, target } of forms) {
                if (!isIntersecting) continue;
                watch.unobserve(target);
                setSeen((now) => [...now, Number(target.dataset.form)]);
            }
        }, { threshold: 0.35 });
        for (const form of list.current.querySelectorAll('[data-form]')) watch.observe(form);
        return () => watch.disconnect();
    }, []);

    const label = 'text-xs font-semibold text-slate-600 dark:text-slate-400';
    return (
        <ul ref={list} className="mt-8 grid gap-6 lg:grid-cols-2">
            {TEAM.map(({ name, role, ticks, photo, at, zoom, links }, i) => (
                <li key={name} data-form={i} style={{ '--i': i % 2 }} className={`form overflow-hidden rounded-3xl border border-slate-300 bg-white dark:border-white/20 dark:bg-neutral-950 ${seen && (seen.includes(i) ? 'form-in' : 'form-before')}`}>
                    <p className="flex items-center justify-between gap-3 bg-burgundy px-5 py-2.5 font-bold text-white"><span>Team registration</span><span className="text-sm font-semibold">Form {i + 1} of {TEAM.length}</span></p>
                    <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-x-5 px-5 pt-8 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-x-7">
                        <div className="form-photo relative self-start">
                            <Clip />
                            <div className="relative aspect-[4/5] overflow-hidden rounded-lg border-4 border-white bg-burgundy outline outline-1 outline-slate-300 dark:border-neutral-200 dark:outline-neutral-600">
                                {photo
                                    ? <Image src={photo} alt={name} fill sizes="200px" style={{ objectPosition: at, transformOrigin: at, transform: `scale(${zoom ?? 1})` }} className="object-cover" />
                                    : <span aria-hidden className="grid h-full place-items-center text-4xl font-extrabold tracking-tight text-white sm:text-5xl">{name.split(' ').map((w) => w[0]).join('')}</span>}
                            </div>
                        </div>
                        <div className="min-w-0">
                            <p className={label}>Name</p>
                            <div className="border-b-2 border-dotted border-slate-400 pb-1 dark:border-slate-600"><h3 className="form-ink text-xl font-extrabold leading-tight tracking-tight sm:text-2xl">{name}</h3></div>
                            <p className={`mt-4 ${label}`}>Role</p>
                            <div className="border-b-2 border-dotted border-slate-400 pb-1 dark:border-slate-600"><p style={{ '--n': 1 }} className="form-ink font-semibold leading-snug sm:text-lg">{role}</p></div>
                            <p className={`mt-4 ${label}`}>Works on</p>
                            <ul className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1.5 sm:flex sm:justify-between sm:gap-x-2">
                                {BOXES.map((box) => {
                                    const on = ticks.includes(box);
                                    return (
                                        <li key={box} className={`flex items-center gap-2 text-sm font-semibold ${on ? '' : 'text-slate-600 dark:text-slate-400'}`}>
                                            <svg aria-hidden viewBox="0 0 20 20" fill="none" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5 shrink-0 overflow-visible"><rect x="1.500" y="1.500" width="17" height="17" rx="4" strokeWidth="1.800" className="stroke-slate-500 dark:stroke-slate-400" />{on && <path d="M5 10l4 5L19 1" pathLength="1" strokeDasharray="1" strokeWidth="3.200" className="form-tick stroke-burgundy dark:stroke-[#e0687f]" />}</svg>
                                            {box}<span className="sr-only">{on ? ': yes' : ': no'}</span>
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-4 px-5 pb-5">
                        <p className="-ml-2.5 flex">
                            {Object.entries(links).map(([site, to]) => { const Icon = ICONS[site]; return <a key={site} href={to} target="_blank" rel="noreferrer" aria-label={`${name} on ${site}`} className="form-link grid h-11 w-11 place-items-center rounded-xl text-slate-600 transition-colors hover:text-burgundy dark:text-slate-400 dark:hover:text-rose-300"><Icon size={21} aria-hidden /></a>; })}
                        </p>
                        <span aria-hidden className="form-stamp rounded-lg border-[3px] border-double border-emerald-700 px-3 py-1 text-lg font-extrabold tracking-wide text-emerald-700 dark:border-emerald-400 dark:text-emerald-400 sm:text-xl">Admitted</span>
                    </div>
                </li>
            ))}
            <style>{`
                .form-stamp { transform: rotate(-7deg); }
                @media (prefers-reduced-motion: no-preference) {
                    .form-before { opacity: 0; }
                    .form-in { animation: form-up 600ms cubic-bezier(.2,.8,.2,1) calc(var(--i) * 140ms) backwards; }
                    .form-in .form-photo { animation: form-photo 600ms cubic-bezier(.2,.9,.3,1.4) calc(var(--i) * 140ms + 300ms) backwards; }
                    .form-in .form-ink { animation: form-ink 700ms steps(16) calc(var(--i) * 140ms + var(--n, 0) * 450ms + 650ms) backwards; }
                    .form-in .form-tick { animation: form-tick 300ms ease-out calc(var(--i) * 140ms + 1750ms) backwards; }
                    .form-in .form-stamp { animation: form-stamp 420ms cubic-bezier(.3,0,.2,1) calc(var(--i) * 140ms + 2150ms) backwards; }
                    .form-photo { transition: transform 320ms cubic-bezier(.2,.9,.3,1.4); }
                    .form:hover .form-photo { transform: rotate(-3deg) scale(1.03); }
                    .form-stamp { transition: transform 320ms cubic-bezier(.2,.9,.3,1.6); }
                    .form:hover .form-stamp { transform: rotate(3deg) scale(1.1); }
                    .form-link svg { transition: transform 240ms cubic-bezier(.2,.9,.3,1.6); }
                    .form-link:hover svg { transform: translateY(-4px) scale(1.12); }
                }
                @keyframes form-up { from { opacity: 0; transform: translateY(40px); } }
                @keyframes form-photo { from { opacity: 0; transform: translateY(-30px) rotate(-9deg); } }
                @keyframes form-ink { from { clip-path: inset(0 100% 0 0); } to { clip-path: inset(0 0 0 0); } }
                @keyframes form-tick { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
                @keyframes form-stamp { from { opacity: 0; transform: rotate(-22deg) scale(2.6); } 70% { opacity: 1; transform: rotate(-7deg) scale(.92); } }
            `}</style>
        </ul>
    );
}
