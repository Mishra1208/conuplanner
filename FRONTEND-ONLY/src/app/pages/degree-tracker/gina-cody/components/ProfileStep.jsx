'use client';
import { ChevronDown } from 'lucide-react';
import { ENTRY, getProgram, programLabel } from '@/lib/pathfinder/programs.mjs';
import { assumedCourses } from '@/lib/pathfinder/planner.mjs';
import { applyLetter, setEntry } from '@/lib/pathfinder/profile.mjs';
import DoneCourses from './DoneCourses';
import LetterBox from './LetterBox';
import { Button, Choice, Note, card, field, muted } from './ui';

const Section = ({ title, hint, children }) => (
  <section className={`${card} p-5 sm:p-6`}>
    <h3 className="text-lg font-bold">{title}</h3>
    {hint && <p className={`mt-1 text-sm ${muted}`}>{hint}</p>}
    <div className="mt-4">{children}</div>
  </section>
);
const Fold = ({ title, hint, open, children }) => (
  <details open={open} className={`${card} group`}>
    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 sm:p-6 [&::-webkit-details-marker]:hidden">
      <span><span className="block text-lg font-bold">{title}</span><span className={`mt-1 block text-sm ${muted}`}>{hint}</span></span>
      <ChevronDown size={20} className="shrink-0 transition-transform group-open:rotate-180" />
    </summary>
    <div className="border-t border-slate-200 p-5 dark:border-white/10 sm:p-6">{children}</div>
  </details>
);

export default function ProfileStep({ profile, years, onChange, onChoose, onBack, onDone }) {
  const program = getProgram(profile.programId);
  const assumed = assumedCourses(profile);
  const extra = (kind) => ENTRY[kind][program.entry].reduce((a, g) => a + g.cr, 0);
  const set = (part) => onChange({ ...profile, ...part });
  const year = profile.start.slice(0, 4), season = profile.start[4];
  const move = (start) => set({ start, skip: [], notBefore: {}, added: {} });
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Tell us how you are starting</h2>
        <p className={`mt-1 ${muted}`}>{programLabel(program)}</p>
      </div>

      {program.entry && (
        <Section title="What does your offer letter say?" hint="This decides whether you need the extra first-year courses.">
          <div className="grid gap-3" role="radiogroup" aria-label="Type of admission">
            <Choice name="entry" checked={profile.entry === 'regular'} onChange={() => onChange(setEntry(profile, 'regular'))} title={`Regular program, ${program.credits} credits`}>You finished CEGEP with the right maths and science courses.</Choice>
            <Choice name="entry" checked={profile.entry === 'ecp'} onChange={() => onChange(setEntry(profile, 'ecp'))} title={`Extended Credit Program (ECP), ${program.credits + extra('ecp')} credits`}>Common if you come from another province or country, or straight from high school.</Choice>
            <Choice name="entry" checked={profile.entry === 'mature'} onChange={() => onChange(setEntry(profile, 'mature'))} title="Mature Entry">You were admitted based on your age and experience, without a finished CEGEP diploma.</Choice>
          </div>
          {profile.entry === 'mature' && program.entry === 'health' && <Note tone="warn" className="mt-4">Some of these extra courses may fit inside your 90 credits, so your total can be lower than shown. The minimum is 108 credits. Confirm with your advisor.</Note>}
          {profile.entry === 'mature' && program.entry === 'eng' && <Note className="mt-4">You take the courses you are missing on top of the 120 credits. If your letter gives you credit for some of them, add that below.</Note>}
        </Section>
      )}
      {assumed.length > 0 && <Note tone="warn"><b>We assume you already have</b> {assumed.join(', ')}. {program.entry ? 'If your letter says you still have to take any of them, add your letter below.' : 'These usually come from your main degree.'}</Note>}

      <Section title={profile.done.length ? 'First term to plan' : 'When do you start?'} hint="Already studying? Pick your next term, then mark what you passed below.">
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-medium">Term
            <select value={season} onChange={(e) => move(year + e.target.value)} className={`${field} mt-1`}><option value="F">Fall (September)</option><option value="W">Winter (January)</option><option value="S">Summer (May)</option></select>
          </label>
          <label className="text-sm font-medium">Year
            <select value={year} onChange={(e) => move(e.target.value + season)} className={`${field} mt-1`}>{[...new Set([...years, year])].sort().map((y) => <option key={y}>{y}</option>)}</select>
          </label>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium">Credits per term, at most
            <select value={profile.cap} onChange={(e) => set({ cap: Number(e.target.value) })} className={`${field} mt-1`}>
              <option value={9}>9, about 3 courses</option><option value={12}>12, about 4 courses</option><option value={15}>15, about 5 courses</option><option value={16.5}>16.5, usual engineering pace</option><option value={18}>18, heavy</option>
            </select>
          </label>
          <label className="text-sm font-medium">Summers
            <select value={profile.summer} onChange={(e) => set({ summer: e.target.value })} className={`${field} mt-1`}>
              <option value="needed">Off, unless a course is only in summer</option><option value="light">Up to 6 credits</option><option value="full">Up to 12 credits</option>
            </select>
          </label>
        </div>
      </Section>

      <Fold title="Use your offer letter" hint="Optional. Finds exemptions, transfer credits and courses you must take.">
        <LetterBox entry={profile.entry} onEntry={(e) => onChange(setEntry(profile, e))} onApply={(rows) => { const r = applyLetter(profile, rows); onChange(r.profile); return r.unused; }} />
      </Fold>
      <Fold title="Courses you already have" hint={profile.done.length || profile.exempt.length ? `${profile.done.length} passed, ${profile.exempt.length} exempt` : 'Optional. Skip this if you are new.'}>
        <DoneCourses profile={profile} onChange={onChange} onChoose={onChoose} />
      </Fold>

      <div className="flex justify-between gap-3 pt-2">
        <Button look="quiet" onClick={onBack}>Back</Button>
        <Button look="primary" onClick={onDone}>Show my plan</Button>
      </div>
    </div>
  );
}
