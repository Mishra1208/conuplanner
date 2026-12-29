'use client';
import { useMemo, useState } from 'react';
import { RULE_TEXT, canChoose, course } from '@/lib/pathfinder/rules.mjs';
import { chooseAt } from '@/lib/pathfinder/move.mjs';
import { choose, setStatus } from '@/lib/pathfinder/profile.mjs';
import { requirements } from '@/lib/pathfinder/planner.mjs';
import { Button, Dialog, factsFrom, field, muted, useCatalogue } from './ui';

export const offered = (o) => (o ? [...'FWS'].filter((x) => o.includes(x)).map((x) => ({ F: 'Fall', W: 'Winter', S: 'Summer' })[x]).join(', ') : 'terms not known');
const norm = (s) => s.toUpperCase().replace(/[\s-]+/g, '');

export default function ElectivePicker({ profile, plan, box, groupId, done, onChange, onClose }) {
  const all = useCatalogue();
  const [q, setQ] = useState('');
  const { groups, items } = useMemo(() => requirements(profile, profile.info), [profile]);
  const group = groups.find((g) => g.id === groupId);
  const rows = useMemo(() => {
    if (!group) return [];
    const codes = items.filter((i) => i.code).map((i) => i.code);
    const inGroup = profile.choices[groupId] ?? [];
    const plan = new Set([...codes, ...profile.done]);
    const find = norm(q);
    const list = group.from ?? (all ? Object.keys(all) : []);
    // Codes that match come before names that match.
    const source = find ? [...list.filter((c) => norm(c).startsWith(find)), ...list.filter((c) => !norm(c).startsWith(find))] : list;
    const out = [];
    for (const code of source) {
      const f = course(code) ?? factsFrom(all?.[code]);
      if (!f || (find && !norm(code).startsWith(find) && !f.t.toUpperCase().includes(q.trim().toUpperCase()))) continue;
      const check = canChoose(group, code, codes, inGroup);
      // In a long open list, only show a course that cannot count when it was searched for by code.
      if (!check.ok && !group.from && norm(code) !== find) continue;
      const missing = (f.p ?? []).filter((o) => !o.some((c) => plan.has(c))).map((o) => o.join(' or '));
      out.push({ code, f, check, missing });
      if (out.length >= 60) break;
    }
    return out;
  }, [all, group, groupId, items, profile, q]);

  if (!group) return null;
  const left = Math.max(0, Math.round((group.need - group.have) * 100) / 100);
  const pick = (code, f) => { if (done) onChange(setStatus(choose(profile, groupId, code, f), code, 'done'), code); else { const r = chooseAt(profile, plan, groupId, code, f, box); onChange(r.profile, code, r.term); } onClose(); };
  const transfer = () => { const n = (profile.choices[groupId] ?? []).length + 1; pickDone(`XFER ${groupId}${n}`, { t: 'Transfer credits', c: left, o: '' }); };
  const pickDone = (code, f) => { onChange(setStatus(choose(profile, groupId, code, f), code, 'done'), code); onClose(); };

  return (
    <Dialog title={group.name} subtitle={left > 0 ? `${left} credits left to choose` : 'These credits are already filled'} onClose={onClose}
      footer={left > 0 && <Button look="quiet" onClick={transfer}>I already have credit for all {left}</Button>}>
      {group.rule && <p className={`mb-3 text-sm ${muted}`}>{RULE_TEXT[group.rule]}</p>}
      {group.note && <p className={`mb-3 text-sm ${muted}`}>{group.note}</p>}
      {group.min && <p className={`mb-3 text-sm ${muted}`}>At least {group.min.n} must be INDU courses, and at most one can come from the other list.</p>}
      <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by code or name" aria-label="Search courses" className={field} />
      <ul className="mt-3 divide-y divide-slate-200 dark:divide-white/10">
        {rows.map(({ code, f, check, missing }) => (
          <li key={code}>
            <button type="button" disabled={!check.ok} onClick={() => pick(code, course(code) ? undefined : f)} className="w-full rounded-lg px-2 py-3 text-left hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy disabled:cursor-not-allowed disabled:opacity-60 dark:hover:bg-white/5">
              <span className="flex justify-between gap-3"><b>{code}</b><span className={`shrink-0 text-sm ${muted}`}>{f.c} cr</span></span>
              <span className="block text-sm">{f.t}</span>
              <span className={`block text-xs ${muted}`}>Usually offered: {offered(f.o)}</span>
              {!check.ok && <span className="block text-xs font-medium text-red-700 dark:text-red-400">{check.why}</span>}
              {check.ok && check.warn && <span className="block text-xs font-medium text-amber-700 dark:text-amber-400">{check.warn}</span>}
              {check.ok && missing.length > 0 && <span className="block text-xs font-medium text-amber-700 dark:text-amber-400">Needs {missing.join(', ')}, not in your plan</span>}
            </button>
          </li>
        ))}
      </ul>
      {!rows.length && <p className={`py-6 text-center text-sm ${muted}`}>{!group.from && !all ? 'Loading courses…' : 'No course matches that search.'}</p>}
      {rows.length >= 60 && <p className={`py-3 text-center text-sm ${muted}`}>Showing the first 60. Search to see more.</p>}
    </Dialog>
  );
}
