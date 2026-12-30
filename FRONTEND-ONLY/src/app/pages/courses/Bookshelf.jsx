'use client';
import { useEffect, useRef } from 'react';

// Soft cloth colours, light and dark.
const CLOTHS = [
    'bg-[#dbe6f2] text-[#234a75] dark:bg-[#1b324c] dark:text-[#bfd6f0]',
    'bg-[#f5e3e6] text-[#7d1c2f] dark:bg-[#4a1a26] dark:text-[#f6c9d2]',
    'bg-[#dcebe1] text-[#285a3b] dark:bg-[#1c3a28] dark:text-[#bde0c9]',
    'bg-[#f6ebcd] text-[#624a10] dark:bg-[#3d3216] dark:text-[#eddca9]',
    'bg-[#e3e6ec] text-[#334155] dark:bg-[#2b2f38] dark:text-[#d5dae3]',
];
export const number = (code) => [...code].reduce((n, letter) => (n * 31 + letter.charCodeAt(0)) % 997, 7);

/** Each subject is a book: the more courses it has, the thicker it is. `matches` holds the subjects a search found, or null. */
export default function Bookshelf({ subjects, chosen, matches, onChoose }) {
    const shelf = useRef(null);
    // On a phone the shelf slides sideways, so the chosen book is brought into view.
    useEffect(() => {
        const book = shelf.current.querySelector('[aria-pressed="true"]');
        if (book && shelf.current.scrollWidth > shelf.current.clientWidth) shelf.current.scrollTo({ left: book.offsetLeft - shelf.current.clientWidth / 2 + book.offsetWidth / 2, behavior: 'smooth' });
    }, [chosen, subjects]);
    return (
        <div className="relative">
            <ul ref={shelf} aria-label="Subjects" className="bookshelf relative flex overflow-x-auto overscroll-x-contain sm:flex-wrap sm:overflow-visible">
                {subjects.map(({ code, name, short, count }, i) => {
                    const on = chosen === code;
                    const found = !matches || matches.has(code);
                    return (
                        <li key={code} className="flex h-[232px] shrink-0 items-end pb-1.5 pr-[3px]" style={{ '--i': Math.min(i, 30) }}>
                            <button type="button" aria-pressed={on} aria-label={`${name}, ${code}, ${count} ${count === 1 ? 'course' : 'courses'}`} title={`${name}, ${count} ${count === 1 ? 'course' : 'courses'}`} onClick={() => onChoose(code)}
                                style={{ width: 44 + Math.min(count, 120) / 5, height: Math.min(212, Math.max(170 + (number(code) % 5) * 9, short.length * 7.4 + 54)) }}
                                className={`book group relative flex flex-col items-center justify-between rounded-t-[5px] pb-2 pt-4 outline-none transition-[transform,opacity,background-color] duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy ${on ? '-translate-y-3 bg-burgundy text-white' : `${CLOTHS[(i * 2 + (number(code) % 2)) % CLOTHS.length]} hover:-translate-y-2.5`} ${found || on ? '' : 'opacity-25'}`}>
                                <span aria-hidden className="absolute inset-x-0 top-[7px] h-[2px] bg-current opacity-25" />
                                <span aria-hidden className="min-h-0 flex-1 overflow-hidden whitespace-nowrap text-[0.875rem] font-bold tracking-tight [writing-mode:vertical-rl]">{short}</span>
                                <span aria-hidden className="mt-1.5 text-[0.6875rem] font-extrabold tracking-tight">{code}</span>
                                <span aria-hidden className="absolute inset-x-0 bottom-[25px] h-[2px] bg-current opacity-25" />
                            </button>
                        </li>
                    );
                })}
                <li aria-hidden className="shelf-rest hidden h-[232px] min-w-0 flex-1 items-end justify-end overflow-hidden pb-1.5 sm:flex">
                    <svg viewBox="0 0 210 170" width="210" height="170" className="shrink-0" fill="none" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M120 74 88 170h108l-32-96Z" className="fill-[#f6d27a] opacity-25 dark:opacity-15" />
                        <g className="stroke-slate-400 dark:stroke-neutral-500">
                            <path d="M142 74v92M118 168h48" />
                            <path d="M124 34h36l14 40h-64Z" className="fill-[#f5e3e6] dark:fill-[#4a1a26]" />
                            <rect x="10" y="150" width="82" height="19" rx="3" className="fill-[#dbe6f2] dark:fill-[#1b324c]" />
                            <rect x="18" y="131" width="70" height="19" rx="3" className="fill-[#f6ebcd] dark:fill-[#3d3216]" />
                            <rect x="14" y="112" width="62" height="19" rx="3" className="fill-[#dcebe1] dark:fill-[#1c3a28]" />
                            <path d="M22 150v19M78 131v19M24 112v19" />
                            <path d="M32 90h25v14a8 8 0 0 1-8 8h-9a8 8 0 0 1-8-8Zm25 3h4a5 5 0 0 1 0 11h-4" className="fill-white dark:fill-neutral-900" />
                        </g>
                        <g className="steam stroke-slate-300 dark:stroke-neutral-600"><path d="M40 82c-4-5 4-7 0-13M49 82c-4-5 4-7 0-13" /></g>
                        <circle cx="142" cy="76" r="5" className="fill-[#f5c451]" />
                    </svg>
                </li>
            </ul>
            <style>{`
                .bookshelf { --board: #cbd5e1; background: repeating-linear-gradient(to bottom, transparent 0 226px, var(--board) 226px 232px); }
                [data-theme="dark"] .bookshelf { --board: #3f3f46; }
                @media (max-width: 639px) { .bookshelf { background: none; scrollbar-width: none; } .bookshelf > li { border-bottom: 6px solid var(--board); padding-bottom: 0; } }
                .shelf-rest { container-type: inline-size; }
                .shelf-rest svg { display: none; }
                @container (min-width: 230px) { .shelf-rest svg { display: block; } }
                @media (prefers-reduced-motion: no-preference) {
                    .bookshelf li { animation: book-in 420ms cubic-bezier(.2,.9,.3,1.15) backwards; animation-delay: calc(var(--i, 20) * 16ms); }
                    .steam { animation: steam 3.5s ease-in-out infinite; }
                }
                @media (prefers-reduced-motion: reduce) { .book { transition: none; } }
                @keyframes book-in { from { opacity: 0; transform: translateY(-26px); } }
                @keyframes steam { 0%, 100% { opacity: .3; transform: translateY(3px); } 50% { opacity: 1; transform: translateY(-2px); } }
            `}</style>
        </div>
    );
}
