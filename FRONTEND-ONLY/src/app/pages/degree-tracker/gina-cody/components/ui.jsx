'use client';
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Leaf, Snowflake, Sun, X } from 'lucide-react';

export const card = 'rounded-2xl border border-slate-200 bg-white dark:border-white/10 dark:bg-neutral-900';
export const muted = 'text-slate-600 dark:text-slate-400';
export const field = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 outline-none focus:border-burgundy focus:ring-2 focus:ring-burgundy/20 dark:border-white/15 dark:bg-neutral-950 dark:text-white sm:text-sm';

export const Select = ({ className = '', ...props }) => (
  <span className={`relative mt-1.5 block ${className}`}>
    <select className={`${field} cursor-pointer appearance-none pr-9`} {...props} />
    <ChevronDown size={16} aria-hidden className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500" />
  </span>
);

// One look per season and per kind of course, used on every step.
export const SEASONS = {
  F: { name: 'Fall', month: 'September', Icon: Leaf, tile: 'bg-orange-700 text-white', on: 'border-orange-700 bg-orange-700 text-white' },
  W: { name: 'Winter', month: 'January', Icon: Snowflake, tile: 'bg-sky-700 text-white', on: 'border-sky-700 bg-sky-700 text-white' },
  S: { name: 'Summer', month: 'May', Icon: Sun, tile: 'bg-yellow-400 text-slate-900', on: 'border-yellow-400 bg-yellow-400 text-slate-900' },
};
export const KINDS = {
  core: { name: 'Required', plate: 'bg-burgundy text-white', dot: 'bg-burgundy dark:bg-rose-500' },
  first: { name: 'Extra first year', plate: 'bg-amber-200 text-amber-950', dot: 'bg-amber-400' },
  list: { name: 'Program elective', plate: 'bg-indigo-600 text-white', dot: 'bg-indigo-600 dark:bg-indigo-400' },
  open: { name: 'Free elective', plate: 'bg-teal-700 text-white', dot: 'bg-teal-700 dark:bg-teal-400' },
};
export const kindOf = (group) => (!group ? 'open' : group.id === 'letter' || group.ecp ? 'first' : group.req ? 'core' : group.from ? 'list' : 'open');

const STYLES = {
  primary: 'bg-burgundy text-white hover:bg-[#7a1d2f]',
  plain: 'border border-slate-300 text-slate-800 hover:bg-slate-100 dark:border-white/15 dark:text-slate-100 dark:hover:bg-white/5',
  quiet: 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5',
};

export function Button({ look = 'plain', className = '', ...props }) {
  return <button type="button" className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy disabled:cursor-not-allowed disabled:opacity-50 ${STYLES[look]} ${className}`} {...props} />;
}

const TONES = {
  info: 'border-slate-200 bg-slate-50 text-slate-700 dark:border-white/10 dark:bg-white/5 dark:text-slate-300',
  warn: 'border-amber-300 bg-amber-50 text-amber-950 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100',
  good: 'border-emerald-300 bg-emerald-50 text-emerald-950 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-100',
};
export const Note = ({ tone = 'info', className = '', children }) => <div className={`rounded-xl border px-4 py-3 text-sm leading-relaxed ${TONES[tone]} ${className}`}>{children}</div>;

export function Dialog({ title, subtitle, onClose, children, footer }) {
  const ref = useRef(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });
  useEffect(() => {
    const dialog = ref.current;
    const before = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = 'hidden';
    const cancel = (e) => { e.preventDefault(); close.current(); };
    dialog.addEventListener('cancel', cancel);
    return () => { dialog.removeEventListener('cancel', cancel); document.body.style.overflow = before; dialog.close(); };
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onClick={(e) => e.target === ref.current && onClose()} className="m-auto w-[calc(100%-1.5rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-black/50 dark:border-white/10 dark:bg-neutral-900 dark:text-white">
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-white/10">
          <div>
            <h2 className="text-lg font-bold">{title}</h2>
            {subtitle && <p className={`mt-0.5 text-sm ${muted}`}>{subtitle}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="-mr-2 -mt-1 grid h-10 w-10 shrink-0 place-items-center rounded-full hover:bg-slate-100 dark:hover:bg-white/10"><X size={18} /></button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-3 dark:border-white/10">{footer}</div>}
      </div>
    </dialog>
  );
}

export function Choice({ name, checked, onChange, title, children }) {
  return (
    <label className={`flex cursor-pointer gap-3 rounded-xl border p-4 text-sm transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-burgundy ${checked ? 'border-burgundy bg-burgundy/5 ring-1 ring-burgundy dark:bg-burgundy/20' : 'border-slate-200 hover:border-slate-400 dark:border-white/10 dark:hover:border-white/30'}`}>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="mt-0.5 h-4 w-4 shrink-0 accent-[#912338]" />
      <span><span className="block font-semibold text-slate-900 dark:text-white">{title}</span>{children && <span className={`mt-1 block leading-relaxed ${muted}`}>{children}</span>}</span>
    </label>
  );
}

// The full course list is large, so it loads only when a search needs it.
let catalogue = null;
export const loadCatalogue = async () => (catalogue ??= (await import('@/lib/pathfinder/catalogue.json')).default);
export function useCatalogue() {
  const [data, setData] = useState(catalogue);
  useEffect(() => { let live = true; loadCatalogue().then((d) => live && setData(d)).catch(() => {}); return () => { live = false; }; }, []);
  return data;
}
export const factsFrom = (row) => (row ? { t: row[0], c: row[1], o: row[2] } : undefined);

// Concordia's prerequisite sentences for courses outside our own list. Large, so it loads on demand.
export const textOf = (entry) => (typeof entry === 'string' ? entry : (entry?.prerequisites ?? []).flat().join(', '));
export function usePrerequisiteText() {
  const [data, setData] = useState(null);
  useEffect(() => { let live = true; import('@/utils/degreeEngine/data/coursePrereqs.json').then((m) => live && setData(m.default)).catch(() => {}); return () => { live = false; }; }, []);
  return data;
}
