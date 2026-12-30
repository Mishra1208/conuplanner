'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { findCourses } from '@/lib/courseSearch.mjs';
import { muted } from '../degree-tracker/pathfinder/ui';

/** Adds courses to one term: type a code or a name and pick. */
export default function AddCourse({ season, courses, onAdd }) {
    const id = useId();
    const box = useRef(null);
    const [text, setText] = useState('');
    const [open, setOpen] = useState(false);
    const [at, setAt] = useState(0);
    const found = useMemo(() => (open ? findCourses(courses, text, 5) : []), [open, courses, text]);
    const showing = open && text.trim() !== '';
    useEffect(() => {
        if (!open) return;
        const outside = (e) => { if (!box.current.contains(e.target)) setOpen(false); };
        document.addEventListener('pointerdown', outside);
        document.addEventListener('focusin', outside);
        return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('focusin', outside); };
    }, [open]);
    const pick = (course) => { onAdd(course); setText(''); setAt(0); };
    const keys = (e) => {
        if (e.key === 'Escape') return setOpen(false);
        if (e.key === 'Enter' && found[at]) { e.preventDefault(); return pick(found[at]); }
        if (!found.length || !['ArrowDown', 'ArrowUp'].includes(e.key)) return;
        e.preventDefault();
        setAt((at + (e.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length);
    };
    return (
        <div ref={box} className="relative">
            <label className="flex cursor-text items-center gap-2.5 rounded-xl border border-dashed border-slate-300 px-3.5 transition-colors focus-within:border-solid focus-within:border-burgundy hover:border-slate-500 dark:border-white/20 dark:hover:border-white/40">
                <Plus size={18} aria-hidden className="shrink-0 text-burgundy dark:text-[#e0687f]" />
                <span className="sr-only">Add a course to {season}</span>
                <input value={text} onChange={(e) => { setText(e.target.value); setAt(0); setOpen(true); }} onFocus={() => setOpen(true)} onKeyDown={keys} placeholder="Add a course" autoComplete="off" spellCheck={false} enterKeyHint="done"
                    role="combobox" aria-autocomplete="list" aria-expanded={showing} aria-controls={`${id}list`} aria-activedescendant={found[at] ? `${id}${at}` : undefined}
                    className="h-12 w-full min-w-0 bg-transparent font-semibold outline-none placeholder:text-slate-600 dark:placeholder:text-slate-400" />
            </label>
            {showing && (
                <div className="absolute inset-x-0 top-full z-20 mt-1.5 overflow-hidden rounded-2xl border border-burgundy bg-white p-1.5 dark:bg-neutral-900">
                    {found.length > 0 ? (
                        <ul id={`${id}list`} role="listbox" aria-label="Courses">
                            {found.map((course, i) => (
                                <li key={course[0]} id={`${id}${i}`} role="option" aria-selected={i === at} onPointerMove={(e) => e.pointerType === 'mouse' && i !== at && setAt(i)} onClick={() => pick(course)} className={`cursor-pointer rounded-xl px-3 py-2 ${i === at ? 'bg-slate-100 dark:bg-white/10' : ''}`}>
                                    <span className="font-bold">{course[0]}</span>
                                    <span className={`block truncate text-sm ${muted}`}>{course[1]}</span>
                                </li>
                            ))}
                        </ul>
                    ) : <p role="status" className={`px-3 py-2 text-sm ${muted}`}>{courses.length ? `No course matches “${text.trim()}”.` : 'Loading courses…'}</p>}
                </div>
            )}
        </div>
    );
}
