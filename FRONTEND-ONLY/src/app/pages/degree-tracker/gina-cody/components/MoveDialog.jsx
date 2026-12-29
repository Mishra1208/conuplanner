'use client';
import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowLeftRight, ArrowRight, ChevronDown } from 'lucide-react';
import { termIndex, termName } from '@/lib/pathfinder/planner.mjs';
import { moveOptions, tradesFor } from '@/lib/pathfinder/move.mjs';
import { Button, Dialog, SEASONS, muted } from './ui';

export const moveMessage = (name, r, traded) => {
  const codes = r.also.filter((x) => x.code);
  const rest = codes.length ? ` ${codes.slice(0, 3).map((x) => x.code).join(', ')}${codes.length > 3 ? ` and ${codes.length - 3} more` : ''} moved with it.` : '';
  const end = r.plan.graduation ? ` You ${r.delay ? 'now' : 'still'} finish in ${termName(r.plan.graduation)}.` : '';
  return `${name} is now in ${termName(r.term)}${traded ? `, and ${traded} took its place` : ''}.${rest}${end}`;
};
const warn = 'mt-0.5 block text-sm font-medium text-amber-800 dark:text-amber-300';
const row = 'group flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left transition-colors hover:border-burgundy focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy dark:border-white/10 dark:hover:border-rose-300';
const Tile = ({ term }) => { const { Icon, tile } = SEASONS[term[4]]; return <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${tile}`}><Icon size={19} /></span>; };

export default function MoveDialog({ profile, plan, itemKey, onChange, onSwap, onClose }) {
  const [options, setOptions] = useState(null);
  const [full, setFull] = useState(null); // a term over the student's pace, with what could trade places
  // Every option is a full re-plan, so let the window open first.
  useEffect(() => { const t = setTimeout(() => setOptions(moveOptions(profile, plan, itemKey)), 30); return () => clearTimeout(t); }, [profile, plan, itemKey]);
  const item = plan.items.find((i) => i.key === itemKey);
  if (!item) return null;
  const name = item.code ?? 'This elective';
  const from = plan.terms.find((t) => t.items.some((x) => x.item.key === itemKey && x.part !== 2))?.key;
  const apply = (r, traded) => { onChange(r.profile, itemKey, moveMessage(name, r, traded)); onClose(); };
  const pick = (r) => {
    if (r.ok && !r.over && r.delay <= 0) return apply(r);
    const trades = tradesFor(profile, plan, itemKey, r.term);
    if (r.ok && !trades.length) return apply(r);
    setFull({ ...r, trades });
  };
  const label = (i) => i.code ?? i.title.replace(/(elective)s\b/i, '$1');
  const open = (options ?? []).filter((r) => r.ok || r.full);
  const closed = (options ?? []).filter((r) => !r.ok && !r.full && !r.current);
  const effects = (r) => {
    const codes = r.also.filter((x) => x.code).length, others = r.also.length;
    return others ? `${codes ? `${codes} later ${codes === 1 ? 'course shifts' : 'courses shift'} with it` : 'Some electives shift with it'}` : null;
  };

  if (full) return (
    <Dialog key="full" title={full.ok && !full.over ? `Move to ${termName(full.term)}` : `${termName(full.term)} is full`} subtitle={full.ok && !full.over ? `On its own this move delays you to ${termName(full.plan.graduation)}. A trade keeps ${termName(plan.graduation)}.` : full.ok ? `It would have ${full.credits} credits, above the ${profile.cap} you chose.` : 'It is at the most credits Concordia allows in one term.'} onClose={onClose}
      footer={<Button look="quiet" onClick={() => setFull(null)}><ArrowLeft size={16} />Back to terms</Button>}>
      {full.trades.length > 0 ? <>
        <h3 className="text-base font-bold">Trade places with</h3>
        <p className={`mb-3 text-sm ${muted}`}>It goes to {termName(from)}, where {item.code ?? 'your elective'} is now.</p>
        <ul className="space-y-2">{full.trades.map((r) => <li key={r.item.key}><button type="button" className={row} onClick={() => apply(r, label(r.item))}><span className="min-w-0 flex-1"><span className="block font-semibold">{label(r.item)}</span><span className={`block text-sm ${muted}`}>{r.item.code ? `${r.item.title}. ` : ''}{termName(full.term)} stays at {r.credits} credits.</span></span><ArrowLeftRight size={17} className="shrink-0 text-slate-400 group-hover:text-burgundy dark:group-hover:text-rose-300" /></button></li>)}</ul>
      </> : <p className={`text-sm ${muted}`}>Nothing in {termName(full.term)} can trade places without breaking a rule. Move something else out of it first.</p>}
      {full.ok && <Button className="mt-4 w-full" onClick={() => apply(full)}>{full.over ? `Keep everything, take ${full.credits} credits` : 'Move it anyway'}{full.delay > 0 && `, finish ${termName(full.plan.graduation)}`}</Button>}
    </Dialog>
  );

  return (
    <Dialog title={`Move ${item.code ?? label(item).toLowerCase()}`} subtitle={`Now in ${termName(from)}. Only terms that keep every rule are open.`} onClose={onClose}
      footer={item.code && !item.fixed && <Button onClick={() => onSwap(item.code)}><ArrowLeftRight size={16} />Swap with another course instead</Button>}>
      {!options ? <p className={`py-6 text-sm ${muted}`}>Checking every term…</p> : <>
        {!open.length && <p className={`text-sm ${muted}`}>No other term works for this course. The reasons are below.</p>}
        <ul className="space-y-2">
          {open.map((r) => (
            <li key={r.term}><button type="button" className={row} onClick={() => pick(r)}>
              <Tile term={r.term} />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline gap-x-2"><span className="text-base font-bold">{termName(r.term)}</span><span className={`text-sm ${muted}`}>{r.ok ? `${r.now} to ${r.credits} credits` : `${r.now} credits`}</span></span>
                {r.full && <span className={warn}>Full. See what can trade places.</span>}
                {r.ok && r.over && <span className={warn}>Above your {profile.cap} credits, or trade places</span>}
                {r.ok && effects(r) && <span className={`mt-0.5 block text-sm ${muted}`}>{effects(r)}</span>}
                {r.warn && <span className={warn}>{r.warn}</span>}
                {r.ok && r.delay > 0 && <span className={warn}>You would finish later, in {termName(r.plan.graduation)}</span>}
                {r.ok && r.delay < 0 && <span className="mt-0.5 block text-sm font-medium text-emerald-700 dark:text-emerald-400">You would finish earlier, in {termName(r.plan.graduation)}</span>}
              </span>
              {termIndex(r.term) < termIndex(from) ? <ArrowLeft size={17} className="shrink-0 text-slate-400 group-hover:text-burgundy dark:group-hover:text-rose-300" /> : <ArrowRight size={17} className="shrink-0 text-slate-400 group-hover:text-burgundy dark:group-hover:text-rose-300" />}
            </button></li>
          ))}
        </ul>
        {closed.length > 0 && (
          <details className="group mt-5" open={!open.length}>
            <summary className="flex cursor-pointer list-none items-center gap-1.5 text-sm font-semibold [&::-webkit-details-marker]:hidden"><ChevronDown size={16} className="transition-transform group-open:rotate-180" />Why {closed.length} other {closed.length === 1 ? 'term does' : 'terms do'} not work</summary>
            <ul className="mt-3 space-y-2 text-sm">{closed.map((r) => <li key={r.term}><b>{termName(r.term)}</b> <span className={muted}>{r.why}</span></li>)}</ul>
          </details>
        )}
      </>}
    </Dialog>
  );
}
