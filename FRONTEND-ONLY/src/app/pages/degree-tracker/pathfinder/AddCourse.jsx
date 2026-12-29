'use client';
import { useState } from 'react';
import { termName } from '@/lib/pathfinder/planner.mjs';
import { addAt } from '@/lib/pathfinder/move.mjs';
import { course } from '@/lib/pathfinder/rules.mjs';
import { moveMessage } from './MoveDialog';
import { Dialog, factsFrom, field, muted, textOf, useCatalogue, usePrerequisiteText } from './ui';

const norm = (s) => s.toUpperCase().replace(/[\s-]+/g, '');

export default function AddCourse({ profile, plan, term, onChange, onClose }) {
  const all = useCatalogue();
  const texts = usePrerequisiteText();
  const [q, setQ] = useState('');
  const [error, setError] = useState('');
  const find = norm(q);
  const rows = find.length < 2 || !all || !texts ? [] : [...Object.keys(all).filter((c) => norm(c).startsWith(find)), ...Object.keys(all).filter((c) => !norm(c).startsWith(find) && all[c][0].toUpperCase().includes(q.trim().toUpperCase()))].slice(0, 30);
  const where = (code) => plan.terms.find((t) => t.items.some((x) => x.item.code === code && x.part !== 2))?.key;
  const add = (code) => {
    const facts = course(code) ? undefined : factsFrom(all[code]);
    const r = addAt(profile, plan, code, facts, textOf(texts?.[code]), term);
    if (r.ok && r.moved) onChange(r.profile, code, moveMessage(code, r));
    else if (r.ok) {
      const name = plan.groups.find((g) => g.id === r.where)?.name;
      onChange(r.profile, code, name ? `${code} is in ${termName(term)}. It counts as: ${name}.` : `${code} is in ${termName(term)} as an extra course. It does not count toward your degree here.`);
    } else return setError(`${code}: ${r.why}`);
    onClose();
  };
  return (
    <Dialog title={`Add a course to ${termName(term)}`} subtitle="Search a new course, or one from another term to move it here." onClose={onClose}>
      <input autoFocus value={q} onChange={(e) => { setQ(e.target.value); setError(''); }} placeholder="Search by code or name" aria-label="Search courses" className={field} />
      {error && <p role="alert" className="mt-2 text-sm font-medium text-red-700 dark:text-red-400">{error}</p>}
      <ul className="mt-3 divide-y divide-slate-200 dark:divide-white/10">
        {rows.map((c) => <li key={c}><button type="button" onClick={() => add(c)} className="w-full rounded-lg px-2 py-2.5 text-left hover:bg-slate-100 dark:hover:bg-white/5"><b>{c}</b> <span className={`text-sm ${muted}`}>{all[c][0]}, {all[c][1]} cr</span>{where(c) && <span className="mt-0.5 block text-sm font-medium text-burgundy dark:text-rose-300">{where(c) === term ? 'Already in this term' : `Move it here from ${termName(where(c))}`}</span>}</button></li>)}
      </ul>
      {find.length >= 2 && !rows.length && <p className={`py-6 text-center text-sm ${muted}`}>{all && texts ? 'No course matches that search.' : 'Loading courses…'}</p>}
    </Dialog>
  );
}
