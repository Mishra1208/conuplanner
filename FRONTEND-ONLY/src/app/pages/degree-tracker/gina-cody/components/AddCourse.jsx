'use client';
import { useState } from 'react';
import { termName } from '@/lib/pathfinder/planner.mjs';
import { addCourse } from '@/lib/pathfinder/profile.mjs';
import { course } from '@/lib/pathfinder/rules.mjs';
import { Dialog, factsFrom, field, muted, useCatalogue } from './ui';

const norm = (s) => s.toUpperCase().replace(/[\s-]+/g, '');

export default function AddCourse({ profile, term, groups, onChange, onClose }) {
  const all = useCatalogue();
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const find = norm(q);
  const rows = find.length < 2 || !all ? [] : [...Object.keys(all).filter((c) => norm(c).startsWith(find)), ...Object.keys(all).filter((c) => !norm(c).startsWith(find) && all[c][0].toUpperCase().includes(q.trim().toUpperCase()))].slice(0, 30);
  const add = (code) => {
    const facts = course(code) ? undefined : factsFrom(all[code]);
    const o = (course(code) ?? facts).o;
    if (o && !o.includes(term[4])) return setError(`${code} is not usually offered in ${termName(term).split(' ')[0]}.`);
    const r = addCourse(profile, code, facts, term);
    if (r.where === 'already') return setError(`${code} is already in your plan.`);
    const name = groups.find((g) => g.id === r.where)?.name;
    onChange(r.profile, code, name ? `${code} added. It counts as: ${name}.` : `${code} added as an extra course. It does not count toward your degree here.`);
    onClose();
  };
  return (
    <Dialog title={`Add a course to ${termName(term)}`} subtitle="It counts toward an open requirement when it can." onClose={onClose}>
      <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setError(''); }} placeholder="Search by code or name" aria-label="Search courses" className={field} />
      {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700 dark:text-red-400">{error}</p>}
      <ul className="mt-3 divide-y divide-slate-200 dark:divide-white/10">
        {rows.map((c) => <li key={c}><button type="button" onClick={() => add(c)} className="w-full rounded-lg px-2 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-white/5"><b>{c}</b> <span className={`text-sm ${muted}`}>{all[c][0]}, {all[c][1]} cr</span></button></li>)}
      </ul>
      {find.length >= 2 && !rows.length && <p className={`py-6 text-center text-sm ${muted}`}>{all ? 'No course matches that search.' : 'Loading courses…'}</p>}
    </Dialog>
  );
}
