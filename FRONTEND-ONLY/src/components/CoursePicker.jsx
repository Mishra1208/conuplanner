'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { findCourses } from '@/lib/courseSearch.mjs';
import { muted } from '@/app/pages/degree-tracker/pathfinder/ui';

/** Search box with suggestions by code or name. `only` = the courses that can be picked; `none(code)` = what to say when the best match is not one of them. */
export default function CoursePicker({ label, courses, only, none, onPick }) {
    const id = useId();
    const box = useRef(null);
    const [text, setText] = useState('');
    const [open, setOpen] = useState(false);
    const [at, setAt] = useState(0);
    const all = useMemo(() => (open && text.trim() ? findCourses(courses, text, 500) : []), [open, text, courses]);
    const found = (only ? all.filter(([code]) => only.has(code)) : all).slice(0, 6);
    const showing = open && text.trim() !== '' && courses.length > 0;
    useEffect(() => {
        if (!open) return;
        const outside = (e) => { if (!box.current.contains(e.target)) setOpen(false); };
        document.addEventListener('pointerdown', outside);
        document.addEventListener('focusin', outside);
        return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('focusin', outside); };
    }, [open]);
    const pick = (code) => { setText(''); setAt(0); setOpen(false); onPick(code); };
    const keys = (e) => {
        if (e.key === 'Escape') return setOpen(false);
        if (e.key === 'Enter' && found[at]) { e.preventDefault(); return pick(found[at][0]); }
        if (!found.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
        e.preventDefault();
        setAt((at + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length);
    };
    return (
        <div ref={box} className="relative z-20 mx-auto mt-8 max-w-3xl">
            <label className={`flex cursor-text items-center gap-4 border bg-white px-5 transition-colors dark:bg-neutral-900 sm:px-7 ${showing ? 'rounded-t-3xl border-burgundy' : 'rounded-3xl border-slate-300 focus-within:border-burgundy dark:border-white/15'}`}>
                <Search size={22} aria-hidden className="shrink-0 text-slate-400" />
                <span className="sr-only">{label}</span>
                <input value={text} onChange={(e) => { setText(e.target.value); setAt(0); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={keys} placeholder="Course code or name" autoComplete="off" spellCheck={false} enterKeyHint="search"
                    role="combobox" aria-autocomplete="list" aria-expanded={showing} aria-controls={`${id}list`} aria-activedescendant={showing && found[at] ? `${id}${at}` : undefined}
                    className="h-16 w-full min-w-0 bg-transparent text-xl font-bold tracking-tight outline-none placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500 sm:h-[4.5rem]" />
            </label>
            {showing && (
                <div className="absolute inset-x-0 top-full overflow-hidden rounded-b-3xl border border-t-0 border-burgundy bg-white p-2 text-left dark:bg-neutral-900">
                    {found.length > 0 ? (
                        <ul id={`${id}list`} role="listbox" aria-label="Courses">
                            {found.map(([code, title], i) => (
                                <li key={code} id={`${id}${i}`} role="option" aria-selected={i === at} onPointerMove={(e) => e.pointerType === 'mouse' && i !== at && setAt(i)} onClick={() => pick(code)} className={`flex cursor-pointer items-baseline gap-3 rounded-xl px-3 py-2.5 sm:px-5 ${i === at ? 'bg-slate-100 dark:bg-white/10' : ''}`}>
                                    <span className={`w-[5.75rem] shrink-0 font-bold ${i === at ? 'text-burgundy dark:text-[#e0687f]' : ''}`}>{code}</span><span className={`truncate ${muted}`}>{title}</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p role="status" className={`px-3 py-2.5 sm:px-5 ${muted}`}>{all.length && none ? none(all[0][0]) : `No course matches “${text.trim()}”.`}</p>
                    )}
                </div>
            )}
        </div>
    );
}
