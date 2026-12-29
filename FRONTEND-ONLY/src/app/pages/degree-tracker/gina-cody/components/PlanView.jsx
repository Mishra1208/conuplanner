'use client';
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeftRight, CalendarOff, Check, ChevronDown, MoreHorizontal, Plus, Printer, Save, Settings2 } from 'lucide-react';
import { getProgram } from '@/lib/pathfinder/programs.mjs';
import { termName } from '@/lib/pathfinder/planner.mjs';
import { addCourse } from '@/lib/pathfinder/profile.mjs';
import { course } from '@/lib/pathfinder/rules.mjs';
import { Button, Note, card, muted } from './ui';

const slotName = (title) => title.replace(/(elective)s\b/i, '$1').replace('Credits to replace exempted courses', 'Replaces an exempted course');
const line = 'border-slate-200 dark:border-white/10';
const ring = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy';

function CourseRow({ entry, onOpen, onChoose, onSwap }) {
  const { item, cr, part } = entry;
  if (!item.code) return (
    <li>
      <button type="button" onClick={() => onChoose(item.slot)} className={`group flex min-h-[3.25rem] w-full print:min-h-0 print:py-0.5 items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50 dark:hover:bg-white/5 ${ring}`}>
        <span className="min-w-0 flex-1">
          <span className={`block text-sm ${muted}`}>{slotName(item.title)}</span>
          <span className="block text-xs font-semibold text-burgundy group-hover:underline dark:text-rose-300 print:hidden">Choose a course</span>
        </span>
        <span className={`w-8 shrink-0 text-right text-xs tabular-nums ${muted}`}>{cr}</span>
      </button>
    </li>
  );
  return (
    <li className="group flex min-h-[3.25rem] items-center rounded-lg print:min-h-0 hover:bg-slate-50 dark:hover:bg-white/5">
      <button type="button" onClick={() => onOpen(item.code)} className={`min-w-0 flex-1 rounded-lg px-2 py-2 print:py-0.5 text-left ${ring}`}>
        <span className="block text-sm font-semibold">{item.code.startsWith('XFER') ? item.title : item.code}{part > 0 && <span className={`ml-1.5 text-xs font-normal ${muted}`}>part {part} of 2</span>}</span>
        <span className={`block truncate text-xs ${muted}`} title={item.title}>{item.fixed ? 'Extra, does not count here' : item.title}</span>
      </button>
      {part !== 2 && !item.fixed && (
        <button type="button" onClick={() => onSwap(item.code)} aria-label={`Swap ${item.code}`} title={`Swap ${item.code}`} className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-slate-400 hover:bg-burgundy/10 hover:text-burgundy dark:hover:bg-white/10 dark:hover:text-rose-300 print:hidden ${ring}`}><ArrowLeftRight size={15} /></button>
      )}
      <span className={`w-8 shrink-0 pr-2 text-right text-xs tabular-nums ${muted}`}>{cr}</span>
    </li>
  );
}

function TermMenu({ name, onAdd, onSkip }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !ref.current?.contains(e.target))) setOpen(false); };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', away);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', away); };
  }, [open]);
  const run = (f) => () => { setOpen(false); f(); };
  const row = `flex min-h-10 w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm hover:bg-slate-100 dark:hover:bg-white/10 ${ring}`;
  return (
    <div ref={ref} className="relative print:hidden">
      <button type="button" aria-label={`Options for ${name}`} aria-expanded={open} onClick={() => setOpen(!open)} className={`grid h-9 w-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10 ${ring}`}><MoreHorizontal size={18} /></button>
      {open && (
        <div className={`absolute right-0 top-full z-20 mt-1 w-52 rounded-xl border bg-white p-1 shadow-lg dark:bg-neutral-900 ${line}`}>
          <button type="button" className={row} onClick={run(onAdd)}><Plus size={16} />Add a course</button>
          <button type="button" className={row} onClick={run(onSkip)}><CalendarOff size={16} />Take this term off</button>
        </div>
      )}
    </div>
  );
}

// Terms grouped by academic year, September to August.
function byYear(terms) {
  const years = [];
  for (const t of terms) {
    const y = Number(t.key.slice(0, 4)) - (t.key[4] === 'F' ? 0 : 1);
    if (years[years.length - 1]?.y !== y) years.push({ y, terms: [] });
    years[years.length - 1].terms.push(t);
  }
  return years;
}

export default function PlanView({ profile, plan, message, save, signedIn, onChange, onOpen, onChoose, onSwap, onAdd, onEdit, onReport }) {
  const program = getProgram(profile.programId);
  const terms = plan.terms.filter((t) => t.items.length || t.skipped);
  const percent = Math.min(100, Math.round((plan.done / plan.total) * 100));
  const taken = plan.items.filter((i) => i.status !== 'plan');
  const skip = (key) => {
    const { [key]: moved, ...added } = profile.added;
    onChange({ ...profile, added, skip: [...profile.skip, key] }, null, `${termName(key)} is off.${moved ? ` ${moved.join(', ')} removed.` : ''}`);
  };
  const minimum = plan.groups.filter((g) => g.min && g.need - g.have < 0.25 && (profile.choices[g.id] ?? []).filter((c) => g.min.of.includes(c)).length < g.min.n);
  const requisites = plan.missing.filter((m) => m.kind === 'pre' || m.kind === 'co');
  const add = (code) => { const r = addCourse(profile, code); onChange(r.profile, code, `${code} added to your plan.`); };
  const official = plan.official && plan.official.same >= plan.official.of / 2 ? plan.official : null;
  const entry = profile.entry === 'ecp' ? 'Extended Credit Program' : profile.entry === 'mature' ? 'Mature Entry' : '';

  return (
    <div>
      <section className="rounded-2xl bg-burgundy p-6 text-white sm:p-8 print:border print:border-slate-300 print:bg-white print:p-4 print:text-slate-900">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight !text-inherit sm:text-3xl">{program.name}</h1>
            <p className="mt-1 text-sm text-white/80 print:text-slate-600">{[program.degree, program.option, entry].filter(Boolean).join(', ')}</p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            {[['Edit answers', Settings2, onEdit], ['Print', Printer, () => window.print()]].map(([label, Icon, run]) => (
              <button key={label} type="button" onClick={run} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-white/10 px-3.5 text-sm font-semibold hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"><Icon size={16} />{label}</button>
            ))}
            {signedIn && <button type="button" disabled={save.status === 'saving'} onClick={save.run} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-white px-3.5 text-sm font-semibold text-burgundy hover:bg-white/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-60"><Save size={16} />{{ saving: 'Saving…', saved: 'Saved', failed: 'Try again' }[save.status] ?? 'Save'}</button>}
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-end print:mt-3 justify-between gap-x-12 gap-y-6">
          <div>
            <p className="text-sm text-white/80 print:text-slate-600">You finish in</p>
            <p className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{plan.graduation ? termName(plan.graduation) : plan.stuck.length ? 'Not possible yet' : 'All done'}</p>
          </div>
          <div className="w-full sm:w-80">
            <p className="flex justify-between text-sm"><span className="text-white/80 print:text-slate-600">{terms.filter((t) => t.items.length).length} terms to go</span><span className="font-semibold tabular-nums">{plan.done} of {plan.total} credits</span></p>
            <div role="progressbar" aria-label="Credits earned" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/25 print:bg-slate-200"><div className="h-full rounded-full bg-white print:bg-slate-700" style={{ width: `${percent}%` }} /></div>
          </div>
        </div>
      </section>

      <p className={`mt-4 text-sm leading-relaxed ${muted}`}>A planning helper, not an official Concordia document. It follows the 2026–27 calendar, so confirm with your advisor before you register.{' '}<button type="button" onClick={onReport} className="font-medium underline underline-offset-2 hover:text-slate-900 dark:hover:text-white print:hidden">Report a mistake</button></p>

      <div className="mt-4 space-y-3 empty:hidden">
        {plan.stuck.length > 0 && <Note tone="warn"><AlertTriangle size={16} className="mr-1 inline" /><b>These do not fit in the plan:</b> {plan.stuck.map((i) => i.code ?? i.title).join(', ')}. Undo a move, turn a term back on, or allow more credits per term.</Note>}
        {requisites.map((m) => (
          <Note tone="warn" key={m.code + m.needs.join()}>
            <b>{m.code}</b> needs {m.needs.join(' or ')}, which is not in your plan.
            {course(m.needs[0]) && <button type="button" onClick={() => add(m.needs[0])} className="ml-2 font-semibold underline underline-offset-2 print:hidden">Add {m.needs[0]}</button>}
          </Note>
        ))}
        {minimum.map((g) => <Note tone="warn" key={g.id}>At least {g.min.n} of your {g.name.toLowerCase()} must be INDU courses.</Note>)}
      </div>

      <p aria-live="polite" className="sr-only">{message}</p>

      <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_17rem] print:block">
        <ol className="space-y-8 print:space-y-4">
          {byYear(terms).map(({ y, terms: list }, n) => (
            <li key={y} className="break-inside-avoid">
              <h2 className="mb-3 flex items-baseline gap-2 text-lg font-bold">Year {n + 1}<span className={`text-sm font-normal ${muted}`}>{y}–{String(y + 1).slice(2)}</span></h2>
              <ol className={`${card} grid grid-cols-1 divide-y divide-slate-200 dark:divide-white/10 sm:divide-y-0 ${list.length > 2 ? 'sm:grid-cols-2 xl:grid-cols-3 print:grid-cols-2' : list.length > 1 ? 'sm:grid-cols-2 print:grid-cols-2' : ''}`}>
                {list.map((t) => (
                  <li key={t.key} className="p-4 print:p-2 sm:[&:not(:first-child)]:border-l sm:[&:not(:first-child)]:border-slate-200 dark:sm:[&:not(:first-child)]:border-white/10">
                    <div className="flex min-h-9 items-center justify-between pl-2">
                      <h3 className="text-sm font-semibold">{termName(t.key)}<span className={`ml-2 font-normal ${muted}`}>{t.skipped ? 'Off' : `${t.cr} credits`}</span></h3>
                      {!t.skipped && <TermMenu name={termName(t.key)} onAdd={() => onAdd(t.key)} onSkip={() => skip(t.key)} />}
                    </div>
                    {t.skipped
                      ? <div className="px-2 pt-2"><p className={`text-sm ${muted}`}>Term off or work term.</p><Button className="mt-3 print:hidden" onClick={() => onChange({ ...profile, skip: profile.skip.filter((k) => k !== t.key) }, null, `${termName(t.key)} is back on.`)}>Turn back on</Button></div>
                      : <ul className="mt-1">{t.items.map((x) => <CourseRow key={x.item.key + x.part} entry={x} onOpen={onOpen} onChoose={onChoose} onSwap={onSwap} />)}</ul>}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ol>

        <aside className="space-y-8 text-sm lg:sticky lg:top-24 print:mt-6">
          <section>
            <h2 className="text-lg font-bold">Requirements</h2>
            <ul className={`mt-3 divide-y divide-slate-200 border-y dark:divide-white/10 ${line}`}>
              {plan.groups.map((g) => (
                <li key={g.id} className="flex items-start justify-between gap-4 py-2.5">
                  <span>{g.name}{g.extra >= 0.25 && !g.spill && <span className={`block text-xs ${muted}`}>{Math.round(g.extra * 100) / 100} extra</span>}</span>
                  {g.done >= g.need - 0.01 && g.need > 0 ? <Check size={16} className="mt-0.5 shrink-0 text-emerald-600" aria-label="Complete" /> : <span className={`shrink-0 tabular-nums ${muted}`}>{g.done ? `${g.done} of ` : ''}{g.need} cr</span>}
                </li>
              ))}
            </ul>
          </section>
          {official && (
            <section>
              <h2 className="text-lg font-bold">Concordia’s sequence</h2>
              <p className={`mt-2 leading-relaxed ${muted}`}>{official.moved.length ? `${official.same} of ${official.of} required courses are` : `All ${official.of} required courses are`} in the term Concordia recommends{profile.entry !== 'regular' && ', after your extra first year'}.</p>
              {official.moved.length > 0 && (
                <details className="group mt-2">
                  <summary className="flex cursor-pointer list-none items-center gap-1 font-medium [&::-webkit-details-marker]:hidden">See what differs<ChevronDown size={15} className="transition-transform group-open:rotate-180" /></summary>
                  <ul className={`mt-2 space-y-1.5 ${muted}`}>{official.moved.map((m) => <li key={m.code}><b className="font-semibold">{m.code}</b> {m.planned ? termName(m.planned) : 'not placed'}, usually {termName(m.official)}</li>)}</ul>
                </details>
              )}
            </section>
          )}
          {taken.length > 0 && (
            <section>
              <h2 className="text-lg font-bold">Already covered</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {taken.map((i) => <li key={i.key}><button type="button" onClick={() => onOpen(i.code)} className={`min-h-8 rounded-lg border bg-white px-2.5 text-xs font-medium hover:border-slate-400 dark:bg-neutral-900 ${line}`}>{i.code.startsWith('XFER') ? `${i.cr} transfer credits` : i.code}{i.status === 'exempt' && ' (exempt)'}</button></li>)}
              </ul>
            </section>
          )}
          <details className="group print:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-bold [&::-webkit-details-marker]:hidden">Good to know<ChevronDown size={18} className="transition-transform group-open:rotate-180" /></summary>
            <ul className={`mt-3 space-y-2.5 leading-relaxed ${muted}`}>
              {plan.assumed.length > 0 && <li>We assume you already have {plan.assumed.join(', ')}. If you still need any of them, use Edit answers.</li>}
              <li>A 200-level course needs C- or higher before you take what it opens.</li>
              <li>Finish all required 200-level courses before any 400-level course.</li>
              {program.degree === 'BEng' && <li>The final-year project runs over Fall and Winter.</li>}
              <li>Terms offered come from program guides and past schedules.</li>
              <li>In co-op? Take your work terms off, and follow your co-op sequence.</li>
            </ul>
          </details>
        </aside>
      </div>
    </div>
  );
}
