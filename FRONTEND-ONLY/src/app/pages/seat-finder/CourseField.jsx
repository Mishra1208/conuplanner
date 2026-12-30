'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { findCourses } from '@/lib/courseSearch.mjs';
import { loadCourses } from '@/lib/courseList';
import { muted } from '../degree-tracker/pathfinder/ui';

export const COURSE = /^([A-Z]{3,4})[\s-]*(\d{3,4}[A-Z]?)$/;

/** The Course box: type a code or a name, and pick from the list. `onPick` hears the code of the course. */
export default function CourseField({ value, onChange, onPick }) {
    const id = useId();
    const box = useRef(null);
    const [courses, setCourses] = useState(null);
    const [open, setOpen] = useState(false);
    const [at, setAt] = useState(-1); // nothing is picked until an arrow key or the mouse picks it
    const found = useMemo(() => (courses && open ? findCourses(courses, value, 12).filter(([code]) => COURSE.test(code)).slice(0, 6) : []), [courses, open, value]);
    const showing = open && found.length > 0;

    useEffect(() => {
        if (!open) return;
        const outside = (e) => { if (!box.current.contains(e.target)) setOpen(false); };
        document.addEventListener('pointerdown', outside);
        document.addEventListener('focusin', outside);
        return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('focusin', outside); };
    }, [open]);

    const start = () => { setOpen(true); loadCourses().then(setCourses); };
    const pick = (code) => { setOpen(false); setAt(-1); onPick(code); };
    const keys = (e) => {
        if (e.key === 'Escape') return setOpen(false);
        if (e.key === 'Enter') {
            // A full code is used as typed. Anything else takes the best match.
            const code = found[at]?.[0] ?? (COURSE.test(value.trim().toUpperCase()) ? null : found[0]?.[0]);
            setOpen(false);
            if (code) { e.preventDefault(); pick(code); }
            return;
        }
        if (!showing || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
        e.preventDefault();
        setAt(e.key === 'ArrowDown' ? (at + 1) % found.length : (at <= 0 ? found.length : at) - 1);
    };
    return (
        <div ref={box} className="relative">
            <label className="block cursor-text px-4 py-3 sm:px-6">
                <span className={`block text-xs font-semibold ${muted}`}>Course</span>
                <input value={value} onChange={(e) => { onChange(e.target.value); setAt(-1); start(); }} onFocus={() => loadCourses()} onKeyDown={keys} placeholder="Code or name" autoComplete="off" spellCheck={false} enterKeyHint="search"
                    role="combobox" aria-autocomplete="list" aria-expanded={showing} aria-controls={`${id}list`} aria-activedescendant={showing && at >= 0 ? `${id}${at}` : undefined}
                    className="mt-0.5 w-full bg-transparent text-lg font-bold tracking-tight outline-none placeholder:font-medium placeholder:text-slate-400 dark:placeholder:text-slate-500" />
            </label>
            {showing && (
                <ul id={`${id}list`} role="listbox" aria-label="Courses" className="absolute -inset-x-2 top-full z-20 mt-0 overflow-hidden rounded-2xl border border-burgundy bg-white p-2 dark:bg-neutral-900 sm:inset-x-0 sm:mt-3">
                    {found.map(([code, title], i) => (
                        <li key={code} id={`${id}${i}`} role="option" aria-selected={i === at} onPointerMove={(e) => e.pointerType === 'mouse' && i !== at && setAt(i)} onClick={() => pick(code)}
                            className={`flex cursor-pointer items-baseline gap-3 rounded-xl px-3 py-2.5 ${i === at ? 'bg-slate-100 dark:bg-white/10' : ''}`}>
                            <span className={`w-[5.75rem] shrink-0 font-bold ${i === at ? 'text-burgundy dark:text-[#e0687f]' : ''}`}>{code}</span>
                            <span className={`truncate ${muted}`}>{title}</span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
