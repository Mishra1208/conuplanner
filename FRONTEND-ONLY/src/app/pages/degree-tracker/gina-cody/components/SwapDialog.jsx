'use client';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronDown, Search } from 'lucide-react';
import { termName } from '@/lib/pathfinder/planner.mjs';
import { course } from '@/lib/pathfinder/rules.mjs';
import { swapOptions, trySwap } from '@/lib/pathfinder/swap.mjs';
import { Dialog, factsFrom, field, muted, useCatalogue } from './ui';

const norm = (s) => s.toUpperCase().replace(/[\s-]+/g, '');
const textOf = (entry) => (typeof entry === 'string' ? entry : (entry?.prerequisites ?? []).flat().join(', '));

// Concordia's prerequisite sentences for courses outside our own list. Large, so it loads on demand.
function usePrerequisiteText() {
  const [data, setData] = useState(null);
  useEffect(() => { let live = true; import('@/utils/degreeEngine/data/coursePrereqs.json').then((m) => live && setData(m.default)).catch(() => {}); return () => { live = false; }; }, []);
  return data;
}

function Option({ row, cap, finish, onPick }) {
  const notes = [
    row.from && `Now in ${termName(row.from)}`,
    row.twin && 'Concordia accepts it in place of the original',
    !row.from && !row.twin && !row.box && row.group && `Counts as: ${row.group}`,
    row.box && 'Choose the exact course later',
  ].filter(Boolean).join('');
  return (
    <li>
      <button type="button" onClick={() => onPick(row)} className="group flex w-full items-center gap-4 rounded-lg px-3 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy dark:hover:bg-white/5">
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{row.box ? row.title : row.code}{!row.box && <span className={`ml-2 font-normal ${muted}`}>{row.title}</span>}</span>
          <span className={`mt-0.5 block text-xs ${muted}`}>{notes}</span>
          {row.warn && <span className="mt-0.5 block text-xs font-medium text-amber-700 dark:text-amber-400">{row.warn}</span>}
          {row.over && <span className="mt-0.5 block text-xs font-medium text-amber-700 dark:text-amber-400">The term becomes {row.credits} credits, above your {cap}.</span>}
          {row.delay > 0 && <span className="mt-0.5 block text-xs font-medium text-amber-700 dark:text-amber-400">You would finish later, in {termName(finish(row))}.</span>}
          {row.delay < 0 && <span className="mt-0.5 block text-xs font-medium text-emerald-700 dark:text-emerald-400">You would finish earlier, in {termName(finish(row))}.</span>}
        </span>
        <ArrowRight size={16} className="shrink-0 text-slate-400 group-hover:text-burgundy dark:group-hover:text-rose-300" />
      </button>
    </li>
  );
}

export default function SwapDialog({ profile, plan, code, onChange, onClose }) {
  const all = useCatalogue();
  const texts = usePrerequisiteText();
  const [q, setQ] = useState('');
  const [options, setOptions] = useState(null);
  // Every option is a full re-plan, so let the window open first.
  useEffect(() => { const t = setTimeout(() => setOptions(swapOptions(profile, plan, code)), 30); return () => clearTimeout(t); }, [profile, plan, code]);
  const item = plan.items.find((i) => i.code === code);
  const term = plan.terms.find((t) => t.items.some((x) => x.item.key === code && x.part !== 2))?.key;

  const found = useMemo(() => {
    const find = norm(q);
    if (find.length < 2 || !all || !texts) return null;
    const codes = Object.keys(all);
    const list = [...codes.filter((c) => norm(c).startsWith(find)), ...codes.filter((c) => !norm(c).startsWith(find) && all[c][0].toUpperCase().includes(q.trim().toUpperCase()))].slice(0, 12);
    return list.map((c) => {
      const facts = course(c) ?? factsFrom(all[c]);
      const from = plan.terms.find((t) => t.items.some((x) => x.item.code === c && x.part !== 2))?.key;
      return { code: c, title: facts.t, facts, from, ...trySwap(profile, plan, code, c, { facts, text: textOf(texts[c]) }) };
    });
  }, [q, all, texts, profile, plan, code]);

  if (!item || !term) return null;
  const pick = (row) => {
    const name = row.box ? `An elective (${row.title.toLowerCase()})` : row.code;
    const where = row.replace ? `${code} is out of your plan.` : `${code} is now in ${termName(row.movedTo)}.`;
    const end = !row.delay ? `You still finish in ${termName(row.plan.graduation)}.` : `You now finish in ${termName(row.plan.graduation)}.`;
    onChange(row.profile, code, `${name} is in ${termName(term)}. ${where} ${row.plan.graduation ? end : ''}`);
    onClose();
  };
  const finish = (row) => row.plan.graduation;
  const section = (title, rows) => rows.length > 0 && (
    <section className="mt-5 first:mt-0">
      <h3 className="px-3 text-sm font-semibold">{title}</h3>
      <ul className="mt-1">{rows.map((r) => <Option key={r.code} row={r} cap={profile.cap} finish={finish} onPick={pick} />)}</ul>
    </section>
  );
  const good = options?.good ?? [];
  const bad = (options?.bad ?? []).filter((r) => !r.box);
  const refused = (rows) => <ul className="space-y-2 px-3 text-sm">{rows.map((r) => <li key={r.code}><b>{r.code}</b> <span className={muted}>{r.why}</span></li>)}</ul>;

  return (
    <Dialog title={`Swap ${code}`} subtitle={item.chosen ? `Choose what to take instead in ${termName(term)}.` : `${code} is required, so it moves to a later term. Choose what to take in ${termName(term)} instead.`} onClose={onClose}>
      <label className="relative block"><Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search any Concordia course" aria-label="Search any Concordia course" className={`${field} pl-9`} />
      </label>
      <div className="-mx-3 mt-4">
        {norm(q).length >= 2 ? (
          !found ? <p className={`px-3 py-6 text-sm ${muted}`}>Loading courses…</p> : !found.length ? <p className={`px-3 py-6 text-sm ${muted}`}>No course matches that search.</p> : <>
            {section('You can take these', found.filter((r) => r.ok))}
            {found.some((r) => !r.ok) && <div className="mt-5"><h3 className="mb-2 px-3 text-sm font-semibold">You cannot take these yet</h3>{refused(found.filter((r) => !r.ok))}</div>}
          </>
        ) : !options ? <p className={`px-3 py-6 text-sm ${muted}`}>Checking every option…</p> : <>
          {!good.length && <p className={`px-3 text-sm ${muted}`}>{options.tied ?? `Nothing on your program’s list fits ${termName(term)} without breaking a rule. You can still search for another course above.`}</p>}
          {section('From later in your plan', good.filter((r) => r.from || r.twin))}
          {section('Leave room for an elective', good.filter((r) => r.box))}
          {section('Courses that fill an elective', good.filter((r) => !r.from && !r.twin && !r.box))}
          {bad.length > 0 && (
            <details className="group mt-5 px-3">
              <summary className={`flex cursor-pointer list-none items-center gap-1.5 text-sm font-medium [&::-webkit-details-marker]:hidden ${muted}`}><ChevronDown size={15} className="transition-transform group-open:rotate-180" />Why {bad.length} other courses do not fit</summary>
              <div className="-mx-3 mt-3">{refused(bad)}</div>
            </details>
          )}
        </>}
      </div>
    </Dialog>
  );
}
