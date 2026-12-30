'use client';
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, ArrowLeftRight, CalendarDays, CalendarOff, Check, ChevronDown, FileDown, MoreHorizontal, Plus, Printer, RotateCcw, Save, Settings2 } from 'lucide-react';
import { FACULTIES } from '@/lib/pathfinder/faculties.mjs';
import { secondLabel, secondOf } from '@/lib/pathfinder/jmsb.mjs';
import { getProgram } from '@/lib/pathfinder/programs.mjs';
import { termName } from '@/lib/pathfinder/planner.mjs';
import { finish, isMoved, moveOptions, resetMoves } from '@/lib/pathfinder/move.mjs';
import { addCourse } from '@/lib/pathfinder/profile.mjs';
import { course } from '@/lib/pathfinder/rules.mjs';
import Journey from './Journey';
import { Button, KINDS, Note, kindOf, muted } from './ui';

const slotName = (title) => title.replace(/(elective)s\b/i, '$1').replace('Credits to replace exempted courses', 'Replaces an exempted course');
const line = 'border-slate-200 dark:border-white/10';
const ring = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy';

const icon = `grid h-9 w-8 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-burgundy/10 hover:text-burgundy dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-rose-300 ${ring}`;

// One course in a term: a soft tag with the code, then the title and credits.
function CourseCard({ entry, kind, onOpen, onChoose, onSwap, onMove, onDrag }) {
  const { item, cr, part, done } = entry;
  const look = KINDS[kind];
  const name = item.code ?? slotName(item.title);
  const transfer = item.code?.startsWith('XFER');
  const drag = part === 2 || done ? {} : {
    draggable: true, onDragEnd: () => onDrag(null),
    onDragStart: (e) => { e.dataTransfer.setData('text/plain', item.key); e.dataTransfer.effectAllowed = 'move'; onDrag(item.key); },
  };
  return (
    <li {...drag} className={`flex items-center transition-colors hover:bg-slate-50 dark:hover:bg-white/5 ${part === 2 || done ? '' : 'sm:cursor-grab sm:active:cursor-grabbing'}`}>
      <button type="button" onClick={() => (item.code ? onOpen(item.code) : onChoose(item.slot, { key: item.key, term: entry.term }))} className={`flex min-w-0 flex-1 items-center gap-3.5 py-3 pl-4 pr-1 text-left print:py-1.5 print:pl-2 ${ring}`}>
        <span className={`w-[5.25rem] shrink-0 rounded-md py-1.5 text-center text-[0.8125rem] font-bold tabular-nums print:border print:border-slate-300 print:bg-white print:py-0.5 print:text-slate-900 ${look.tag} ${item.code ? '' : 'border border-dashed border-current'}`}>{item.code ? (transfer ? 'Transfer' : item.code) : 'Choose'}</span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-[0.9375rem] font-semibold leading-snug">{item.code ? item.title : name}</span>
          <span className={`mt-0.5 block text-[0.8125rem] ${muted}`}>{cr} credits{part > 0 && `, part ${part} of 2`}{item.fixed && ', extra'}{done && ', done'}</span>
        </span>
      </button>
      {done && <span className="mr-4 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-emerald-600 text-white print:hidden"><Check size={14} strokeWidth={3} aria-hidden /></span>}
      {part !== 2 && !done && (
        <span className="flex shrink-0 items-center pr-1.5 print:hidden">
          <button type="button" onClick={() => onMove(item.key)} aria-label={`Move ${name}`} title="Move to another term" className={icon}><CalendarDays size={17} /></button>
          {item.code && !item.fixed && <button type="button" onClick={() => onSwap(item.code)} aria-label={`Swap ${item.code}`} title="Swap with another course" className={icon}><ArrowLeftRight size={16} /></button>}
        </span>
      )}
    </li>
  );
}

function TermMenu({ name, unpicked, onFinish, onAdd, onSkip }) {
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
      <button type="button" aria-label={`Options for ${name}`} aria-expanded={open} onClick={() => setOpen(!open)} className={`grid h-9 w-9 place-items-center rounded-lg text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-white/10 ${ring}`}><MoreHorizontal size={18} /></button>
      {open && (
        <div className={`absolute right-0 top-full z-20 mt-1 w-52 rounded-xl border bg-white p-1 shadow-lg dark:bg-neutral-900 ${line}`}>
          {onFinish && <button type="button" className={row} onClick={run(onFinish)}><Check size={16} />I finished this term</button>}
          {unpicked > 0 && <p className={`border-b px-3 pb-2.5 pt-2 text-sm leading-snug ${muted} ${line}`}>Choose the {unpicked === 1 ? 'open course' : `${unpicked} open courses`} here to finish this term.</p>}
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

export default function PlanView({ faculty, profile, plan, message, save, signedIn, onChange, onOpen, onChoose, onSwap, onMove, onDrop, onAdd, onEdit, onReport, onPapers }) {
  const program = getProgram(profile.programId);
  const second = secondOf(profile, program);
  const { papers, tips } = FACULTIES[faculty];
  const terms = plan.terms.filter((t) => t.items.length || t.skipped);
  const stops = terms.filter((t) => t.items.length).map((t) => ({ key: t.key, share: t.items.reduce((a, x) => a + (x.done ? x.cr : 0), 0) / t.cr }));
  const togo = stops.filter((s) => s.share < 0.999).length;
  const shown = new Set(plan.terms.flatMap((t) => t.items.filter((x) => x.done).map((x) => x.item.key)));
  const taken = plan.items.filter((i) => i.status !== 'plan' && !shown.has(i.key));
  const skip = (key) => {
    const { [key]: moved, ...added } = profile.added;
    onChange({ ...profile, added, skip: [...profile.skip, key] }, null, `${termName(key)} is off.${moved ? ` ${moved.join(', ')} removed.` : ''}`);
  };
  const minimum = plan.groups.filter((g) => g.min && g.need - g.have < 0.25 && (profile.choices[g.id] ?? []).filter((c) => g.min.of.includes(c)).length < g.min.n);
  const requisites = plan.missing.filter((m) => m.kind === 'pre' || m.kind === 'co' || m.kind === 'earn');
  const add = (code) => { const r = addCourse(profile, code); onChange(r.profile, code, `${code} added to your plan.`); };
  const official = plan.official && plan.official.same >= plan.official.of / 2 ? plan.official : null;
  const kinds = new Map(plan.groups.map((g) => [g.id, kindOf(g)]));
  const [drag, setDrag] = useState(null); // the card being dragged, with the terms it can go to
  const startDrag = (key) => setDrag(key ? { key, options: new Map(moveOptions(profile, plan, key).map((r) => [r.term, r])) } : null);
  const entry = profile.entry === 'ecp' ? 'Extended Credit Program' : profile.entry === 'mature' ? 'Mature Entry' : '';

  return (
    <div>
      <section>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="text-balance text-4xl font-extrabold leading-[1.05] tracking-[-0.04em] sm:text-6xl print:text-3xl">{program.name}</h1>
            <p className={`mt-2 text-base sm:text-lg ${muted}`}>{[program.degree, program.option, secondLabel(second), entry].filter(Boolean).join(', ')}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2 print:hidden lg:pt-2">
            <Button onClick={onEdit}><Settings2 size={16} aria-hidden />Edit answers</Button>
            <Button onClick={() => window.print()}><Printer size={16} aria-hidden />Print</Button>
            {signedIn && <Button look="primary" disabled={save.status === 'saving'} onClick={save.run}><Save size={16} aria-hidden />{{ saving: 'Saving…', saved: 'Saved', failed: 'Try again' }[save.status] ?? 'Save'}</Button>}
          </div>
        </div>
        <div className="mt-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-5 print:mt-3">
          <div>
            <p className={`text-sm font-medium ${muted}`}>{togo ? `${togo} ${togo === 1 ? 'term' : 'terms'} to go` : 'Credits earned'}</p>
            <p className="mt-1 text-2xl font-extrabold leading-tight tracking-tight tabular-nums sm:text-3xl">{plan.done}<span className={`text-lg font-semibold tracking-normal ${muted}`}> of {plan.total} credits</span></p>
          </div>
          <div className="sm:text-right">
            <p className={`text-sm font-medium ${muted}`}>{plan.graduation ? 'You finish in' : 'Your degree'}</p>
            <p className="mt-1 text-3xl font-extrabold leading-tight tracking-[-0.03em] text-burgundy dark:text-[#e0687f] sm:text-4xl">{plan.graduation ? termName(plan.graduation) : plan.stuck.length ? 'Not possible yet' : 'All done'}</p>
          </div>
        </div>
        <Journey done={plan.done} total={plan.total} stops={stops} />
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

      <div className="mt-8 flex flex-col gap-x-8 gap-y-5 print:hidden lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium">{Object.entries(KINDS).filter(([k]) => plan.items.some((i) => (kinds.get(i.group) ?? 'open') === k)).map(([k, v]) => <li key={k} className="flex items-center gap-2"><span className={`rounded-md px-2 py-1 text-[0.8125rem] font-semibold ${v.tag}`}>{v.name}</span></li>)}</ul>
            {isMoved(profile) && <Button look="quiet" onClick={() => onChange(resetMoves(profile), null, 'Your plan is back to the suggested order.')}><RotateCcw size={16} />Reset my moves</Button>}
          </div>
          <p className={`mt-2 text-sm ${muted}`}>Use the calendar button on a course to take it earlier or later<span className="hidden lg:inline">, or drag it to another term</span>.</p>
        </div>
        <button type="button" onClick={onPapers} className="flex w-full shrink-0 items-center gap-3 rounded-xl bg-burgundy px-4 py-3 text-left text-white shadow-sm hover:bg-[#7a1d2f] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-burgundy dark:focus-visible:outline-white sm:w-[17rem]">
          <FileDown size={24} className="shrink-0" />
          <span><span className="block font-bold leading-tight">Official PDFs</span><span className="mt-0.5 block text-[0.8125rem] text-white/85">{papers}</span></span>
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_17rem] print:block">
        <ol className="space-y-10 print:space-y-4">
          {byYear(terms).map(({ y, terms: list }, n) => (
            <li key={y} className="break-inside-avoid">
              <h2 className="mb-4 flex items-center gap-3 text-2xl font-extrabold tracking-tight print:mb-2 print:text-lg">Year {n + 1}<span className={`text-base font-medium tracking-normal ${muted}`}>{y}–{String(y + 1).slice(2)}</span><span aria-hidden className="h-px flex-1 bg-slate-300 dark:bg-white/15" /></h2>
              <ol className={`grid grid-cols-1 gap-4 ${list.length > 1 ? 'md:grid-cols-2 print:grid-cols-2' : ''} print:gap-2`}>
                {list.map((t) => {
                  const to = drag?.options.get(t.key);
                  const total = to?.ok ? to.credits : t.cr;
                  const open = t.items.filter((x) => !x.item.code);
                  const left = t.items.filter((x) => !x.done && x.part !== 2);
                  const isOver = t.items.length > 0 && t.items.every((x) => x.done);
                  const canFinish = left.length > 0 && !open.length;
                  const chosen = Math.round(t.items.reduce((sum, x) => sum + (x.item.code ? x.cr : 0), 0) * 100) / 100;
                  const partial = open.length > 0 && !to?.ok;
                  const over = t.key[4] !== 'S' && total > profile.cap + 0.001 && !t.items.every((x) => x.done);
                  return (
                    <li key={t.key} id={`term-${t.key}`} tabIndex={-1} onDragOver={(e) => { if (to?.ok) e.preventDefault(); }} onDrop={(e) => { e.preventDefault(); if (to?.ok) onDrop(drag.key, to); setDrag(null); }}
                      className={`scroll-mt-24 rounded-xl border outline-none transition-[opacity,box-shadow] focus-visible:ring-2 focus-visible:ring-burgundy print:border-slate-300 ${line} ${to && !to.ok && !to.current ? 'opacity-40' : ''} ${to?.ok ? 'bg-emerald-100 ring-2 ring-emerald-600 dark:bg-emerald-500/15' : 'bg-white dark:bg-neutral-900'}`}>
                      <div className={`flex min-h-[4.25rem] items-center gap-3 rounded-t-xl border-b bg-slate-50 py-2.5 pl-4 pr-2 dark:bg-white/5 print:min-h-0 print:bg-white print:py-1 print:pl-2 ${line}`}>
                        <h3 className="min-w-0 flex-1 text-xl font-bold leading-tight tracking-tight">{termName(t.key)}{(t.skipped || to?.ok || over || partial || isOver) && <span className={`mt-0.5 block text-sm font-medium tracking-normal ${muted}`}>{t.skipped ? 'Off' : to?.ok ? 'After the move' : isOver ? 'Finished' : over ? `Planned above your ${profile.cap}` : `${open.length} to choose`}</span>}</h3>
                        {!t.skipped && <p className={`shrink-0 text-right ${over ? 'text-amber-800 dark:text-amber-300' : ''}`}><span className="block whitespace-nowrap tabular-nums leading-tight"><span className="text-xl font-bold">{partial ? chosen : total}</span>{partial && <span className="text-sm font-medium"> of {total}</span>}</span><span className="block text-xs font-medium">{partial ? 'credits chosen' : 'credits'}</span></p>}
                        {!t.skipped && <TermMenu name={termName(t.key)} unpicked={open.length} onFinish={canFinish ? () => onChange(finish(profile, plan, left.map((x) => x.item.code)), null, `${termName(t.key)} is done.`) : null} onAdd={() => onAdd(t.key)} onSkip={() => skip(t.key)} />}
                      </div>
                      {t.skipped
                        ? <div className="p-4"><p className={`text-sm ${muted}`}>Term off or work term.</p><Button className="mt-3 print:hidden" onClick={() => onChange({ ...profile, skip: profile.skip.filter((k) => k !== t.key) }, null, `${termName(t.key)} is back on.`)}>Turn back on</Button></div>
                        : <ul className="divide-y divide-slate-200 dark:divide-white/10">{t.items.map((x) => <CourseCard key={x.item.key + x.part} entry={{ ...x, term: t.key }} kind={kinds.get(x.item.group) ?? 'open'} onOpen={onOpen} onChoose={onChoose} onSwap={onSwap} onMove={onMove} onDrag={startDrag} />)}</ul>}
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ol>

        <aside className="space-y-8 text-sm lg:sticky lg:top-24 print:mt-6">
          <section>
            <h2 className="text-xl font-extrabold tracking-tight">Requirements</h2>
            <ul className="mt-4 space-y-4 print:mt-2 print:space-y-1">
              {plan.groups.map((g) => {
                const full = g.done >= g.need - 0.01 && g.need > 0;
                return (
                  <li key={g.id}>
                    <span className="flex items-start gap-3"><span className="flex-1 font-medium leading-snug">{g.name}{g.extra >= 0.25 && !g.spill && <span className={`block text-xs font-normal ${muted}`}>{Math.round(g.extra * 100) / 100} extra</span>}</span>
                      {full ? <Check size={18} className="shrink-0 text-emerald-600" aria-label="Complete" /> : <span className={`shrink-0 tabular-nums ${muted}`}>{g.done ? `${g.done} of ` : ''}{g.need} cr</span>}</span>
                    {g.done > 0 && !full && <span aria-hidden className="mt-1.5 block h-1 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10 print:hidden"><span className="block h-full bg-burgundy dark:bg-rose-400" style={{ width: `${(g.done / g.need) * 100}%` }} /></span>}
                  </li>
                );
              })}
            </ul>
          </section>
          {official && (
            <section>
              <h2 className="text-xl font-extrabold tracking-tight">{faculty === 'jmsb' ? 'Concordia’s first year' : 'Concordia’s sequence'}</h2>
              <p className={`mt-2 leading-relaxed ${muted}`}>{official.moved.length ? `${official.same} of ${official.of} ${faculty === 'jmsb' ? 'first-year' : 'required'} courses are` : `All ${official.of} ${faculty === 'jmsb' ? 'first-year' : 'required'} courses are`} in the term Concordia {faculty === 'jmsb' ? 'suggests' : 'recommends'}{profile.entry !== 'regular' && ', after your extra first year'}.</p>
              {official.moved.length > 0 && (
                <details className="group mt-2">
                  <summary className="flex cursor-pointer list-none items-center gap-1 font-medium [&::-webkit-details-marker]:hidden">See what differs<ChevronDown size={15} className="transition-transform group-open:rotate-180" /></summary>
                  <ul className={`mt-2 space-y-1.5 ${muted}`}>{official.moved.map((m) => <li key={m.code}><b className="font-semibold">{m.code}</b> {m.planned ? termName(m.planned) : 'not placed'}, usually {termName(m.official)}</li>)}</ul>
                </details>
              )}
            </section>
          )}
          {taken.length > 0 && (
            <section className="break-inside-avoid">
              <h2 className="text-xl font-extrabold tracking-tight">Already covered</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {taken.map((i) => <li key={i.key}><button type="button" onClick={() => onOpen(i.code)} className={`min-h-8 rounded-lg border bg-white px-2.5 text-xs font-medium hover:border-slate-400 dark:bg-neutral-900 ${line}`}>{i.code.startsWith('XFER') ? `${i.cr} transfer credits` : i.code}{i.status === 'exempt' && ' (exempt)'}</button></li>)}
              </ul>
            </section>
          )}
          <details className="group print:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between text-xl font-extrabold tracking-tight [&::-webkit-details-marker]:hidden">Good to know<ChevronDown size={18} className="transition-transform group-open:rotate-180" /></summary>
            <ul className={`mt-3 space-y-2.5 leading-relaxed ${muted}`}>
              {plan.assumed.length > 0 && <li>We assume you already have {plan.assumed.join(', ')}. If you still need any of them, use Edit answers.</li>}
              {program.about && <li>{program.about}</li>}
              {tips.map((t) => <li key={t}>{t}</li>)}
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
