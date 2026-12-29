'use client';
import { AlertTriangle, CalendarOff, Check, Plus, Printer, Save, Settings2 } from 'lucide-react';
import { getProgram } from '@/lib/pathfinder/programs.mjs';
import { termName } from '@/lib/pathfinder/planner.mjs';
import { addCourse } from '@/lib/pathfinder/profile.mjs';
import { course } from '@/lib/pathfinder/rules.mjs';
import { Button, Note, card, muted } from './ui';

const DOT = { core: 'bg-sky-500', aero: 'bg-orange-500', option: 'bg-rose-500', major: 'bg-burgundy', cs: 'bg-violet-500', tech: 'bg-emerald-500', cselec: 'bg-emerald-500', ai: 'bg-fuchsia-500', math: 'bg-blue-600', mathcore: 'bg-blue-600', gened: 'bg-amber-500', general: 'bg-amber-500', science: 'bg-teal-500', data: 'bg-rose-500', health: 'bg-rose-500', joint: 'bg-violet-500', arts: 'bg-pink-500', cart3: 'bg-pink-400', cart4: 'bg-pink-600', fine: 'bg-amber-500', comp: 'bg-slate-500', replace: 'bg-slate-500', letter: 'bg-red-500', added: 'bg-slate-400' };
const Dot = ({ group }) => <span aria-hidden className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${group.startsWith('ecp') ? 'bg-indigo-500' : DOT[group] ?? 'bg-slate-500'}`} />;

function CourseRow({ entry, onOpen, onChoose }) {
  const { item, cr, part } = entry;
  const slot = !item.code;
  return (
    <li>
      <button type="button" onClick={() => (slot ? onChoose(item.slot) : onOpen(item.code))}
        className={`flex w-full gap-3 rounded-lg px-2 py-2 text-left transition-colors hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy dark:hover:bg-white/5 ${slot ? 'border border-dashed border-slate-300 dark:border-white/20' : 'border border-transparent'}`}>
        <Dot group={item.group} />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold">{slot ? item.title.replace(/electives\b/, 'elective').replace('Credits to replace exempted courses', 'Replaces an exempted course') : item.code}</span>
          <span className={`block text-xs ${muted}`}>{slot ? <span className="print:hidden">Tap to choose a course</span> : item.title}{part > 0 && ` (part ${part} of 2)`}</span>
          {item.fixed && <span className={`block text-xs ${muted}`}>Extra, does not count here</span>}
        </span>
        <span className={`shrink-0 text-xs ${muted}`}>{cr} cr</span>
      </button>
    </li>
  );
}

export default function PlanView({ profile, plan, message, save, signedIn, onChange, onOpen, onChoose, onAdd, onEdit, onReport }) {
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

  return (
    <div>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{program.name}</h2>
          <p className={`mt-1 ${muted}`}>{program.degree}{program.option && `, ${program.option}`}{profile.entry === 'ecp' ? ', Extended Credit Program' : profile.entry === 'mature' ? ', Mature Entry' : ''}</p>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button onClick={onEdit}><Settings2 size={16} />Edit answers</Button>
          <Button onClick={() => window.print()}><Printer size={16} />Print</Button>
          {signedIn && <Button look="primary" disabled={save.status === 'saving'} onClick={save.run}><Save size={16} />{{ saving: 'Saving…', saved: 'Saved', failed: 'Try again' }[save.status] ?? 'Save'}</Button>}
        </div>
      </div>

      <div className={`${card} mt-6 grid gap-5 p-5 sm:grid-cols-3`}>
        <div><p className={`text-sm ${muted}`}>If all goes to plan, you finish in</p><p className="mt-1 text-xl font-bold">{plan.graduation ? termName(plan.graduation) : plan.stuck.length ? 'Not possible yet' : 'All done'}</p></div>
        <div><p className={`text-sm ${muted}`}>Terms with courses</p><p className="mt-1 text-xl font-bold">{terms.filter((t) => t.items.length).length}</p></div>
        <div>
          <p className={`text-sm ${muted}`}>Credits earned</p><p className="mt-1 text-xl font-bold">{plan.done} of {plan.total}</p>
          <div role="progressbar" aria-label="Credits earned" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10"><div className="h-full bg-burgundy" style={{ width: `${percent}%` }} /></div>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        <Note><b>This is a planning helper, not an official Concordia document.</b> It follows the 2026–27 calendar. Seats, terms offered and rules can change, so check with your academic advisor before you register.{' '}<button type="button" onClick={onReport} className="font-semibold underline underline-offset-2 print:hidden">Report a mistake</button></Note>
        {plan.stuck.length > 0 && <Note tone="warn"><AlertTriangle size={16} className="mr-1 inline" /><b>These do not fit in the plan:</b> {plan.stuck.map((i) => i.code ?? i.title).join(', ')}. Undo a move, turn a term back on, or allow more credits per term.</Note>}
        {requisites.map((m) => (
          <Note tone="warn" key={m.code + m.needs.join()}>
            <b>{m.code}</b> needs {m.needs.join(' or ')}, which is not in your plan.
            {course(m.needs[0]) && <button type="button" onClick={() => add(m.needs[0])} className="ml-2 font-semibold underline underline-offset-2 print:hidden">Add {m.needs[0]}</button>}
          </Note>
        ))}
        {minimum.map((g) => <Note tone="warn" key={g.id}>At least {g.min.n} of your {g.name.toLowerCase()} must be INDU courses.</Note>)}
        {plan.assumed.length > 0 && <Note><b>Assumed from before:</b> {plan.assumed.join(', ')}. If you still need any of them, use Edit answers.</Note>}
      </div>

      <p aria-live="polite" className="sr-only">{message}</p>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_300px] print:block">
        <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 print:grid-cols-2">
          {terms.map((t) => (
            <li key={t.key} className={`${card} break-inside-avoid p-4`}>
              <div className="flex items-baseline justify-between gap-2 px-2">
                <h3 className="font-bold">{termName(t.key)}</h3>
                <span className={`text-sm ${muted}`}>{t.skipped ? 'Off' : `${t.cr} credits`}</span>
              </div>
              {t.skipped ? (
                <div className="px-2 pt-3"><p className={`text-sm ${muted}`}>Term off or work term.</p><Button className="mt-3 print:hidden" onClick={() => onChange({ ...profile, skip: profile.skip.filter((k) => k !== t.key) }, null, `${termName(t.key)} is back on.`)}>Turn back on</Button></div>
              ) : (
                <>
                  <ul className="mt-2 space-y-1">{t.items.map((x) => <CourseRow key={x.item.key + x.part} entry={x} onOpen={onOpen} onChoose={onChoose} />)}</ul>
                  <div className="mt-2 flex gap-1 border-t border-slate-200 pt-2 dark:border-white/10 print:hidden">
                    <Button look="quiet" className="!px-2" onClick={() => onAdd(t.key)}><Plus size={15} />Add course</Button>
                    <Button look="quiet" className="!px-2" onClick={() => skip(t.key)}><CalendarOff size={15} />Take off</Button>
                  </div>
                </>
              )}
            </li>
          ))}
        </ol>

        <aside className="space-y-4 lg:sticky lg:top-24 print:mt-6">
          <section className={`${card} p-5`}>
            <h3 className="font-bold">What you need</h3>
            <ul className="mt-3 space-y-3">
              {plan.groups.map((g) => (
                <li key={g.id} className="flex gap-3 text-sm">
                  <Dot group={g.id} />
                  <span className="flex-1">{g.name}<span className={`block text-xs ${muted}`}>{g.done ? `${g.done} of ` : ''}{g.need} credits{g.extra >= 0.25 && !g.spill ? `, ${Math.round(g.extra * 100) / 100} extra` : ''}</span></span>
                  {g.done >= g.need - 0.01 && g.need > 0 && <Check size={16} className="text-emerald-600" aria-label="Complete" />}
                </li>
              ))}
            </ul>
          </section>
          {taken.length > 0 && (
            <section className={`${card} p-5`}>
              <h3 className="font-bold">Already covered</h3>
              <ul className="mt-3 flex flex-wrap gap-2">
                {taken.map((i) => <li key={i.key}><button type="button" onClick={() => onOpen(i.code)} className={`min-h-8 rounded-lg px-2.5 text-xs font-semibold ${i.status === 'done' ? 'bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-100' : 'bg-amber-100 text-amber-950 dark:bg-amber-500/20 dark:text-amber-100'}`}>{i.code.startsWith('XFER') ? `${i.cr} transfer credits` : i.code}{i.status === 'exempt' && ' (exempt)'}</button></li>)}
              </ul>
            </section>
          )}
          <section className={`${card} p-5 text-sm`}>
            <h3 className="font-bold">Good to know</h3>
            <ul className={`mt-3 list-disc space-y-2 pl-4 ${muted}`}>
              <li>A 200-level course needs C- or higher before you take what it opens.</li>
              <li>Finish all required 200-level courses before any 400-level course.</li>
              {program.degree === 'BEng' && <li>The final-year project runs over Fall and Winter.</li>}
              <li>Terms offered come from program guides and past schedules.</li>
              <li>In co-op? Use “Take off” for work terms, and follow your co-op sequence.</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
