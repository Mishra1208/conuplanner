'use client';
import { Check, ChevronDown } from 'lucide-react';
import { ENTRY, getProgram, programLabel } from '@/lib/pathfinder/programs.mjs';
import { assumedCourses, officialPace } from '@/lib/pathfinder/planner.mjs';
import { SEQUENCES } from '@/lib/pathfinder/sequences.mjs';
import { applyLetter, setEntry } from '@/lib/pathfinder/profile.mjs';
import DoneCourses from './DoneCourses';
import LetterBox from './LetterBox';
import { Button, Choice, Note, SEASONS, Select, card, muted } from './ui';

const Section = ({ title, hint, children }) => (
  <section className="p-5 sm:p-7">
    <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
    {hint && <p className={`mt-1 text-sm ${muted}`}>{hint}</p>}
    <div className="mt-5">{children}</div>
  </section>
);
const Fold = ({ title, hint, open, children }) => (
  <details open={open} className="group">
    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 hover:bg-slate-50 dark:hover:bg-white/5 sm:px-7 [&::-webkit-details-marker]:hidden">
      <span><span className="block text-lg font-bold">{title}</span><span className={`mt-0.5 block text-sm ${muted}`}>{hint}</span></span>
      <ChevronDown size={20} className="shrink-0 text-slate-500 transition-transform group-open:rotate-180" />
    </summary>
    <div className="px-5 pb-6 pt-1 sm:px-7">{children}</div>
  </details>
);

export default function ProfileStep({ profile, years, onChange, onChoose, onBack, onDone }) {
  const program = getProgram(profile.programId);
  const assumed = assumedCourses(profile);
  const extra = (kind) => ENTRY[kind][program.entry].reduce((a, g) => a + g.cr, 0);
  const set = (part) => onChange({ ...profile, at: {}, ...part }); // a new pace or start re-plans every term
  const year = profile.start.slice(0, 4), season = profile.start[4];
  const move = (start) => set({ start, skip: [], notBefore: {}, added: {} });
  const summerStart = Object.keys(SEQUENCES[program.id]?.W ?? {}).some((k) => k[1] === 'S');
  const pace = officialPace(program.id);
  const paces = [...new Map([[9, 'about 3 courses'], [12, 'about 4 courses'], [15, 'about 5 courses'], [18, 'heavy'], [pace, 'usual pace'], ...([9, 12, 15, 18, pace].includes(profile.cap) ? [] : [[profile.cap, 'your choice']])])].sort((a, b) => a[0] - b[0]);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-4xl font-extrabold tracking-tight">How are you starting?</h1>
      <p className={`mt-2 ${muted}`}>{programLabel(program)}</p>

      <div className={`${card} mt-8 divide-y divide-slate-200 overflow-hidden dark:divide-white/10`}>
        {program.entry && (
          <Section title="Your admission" hint="It is written on your offer letter.">
            <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Type of admission">
              <Choice name="entry" checked={profile.entry === 'regular'} onChange={() => onChange(setEntry(profile, 'regular'))} title="Regular">{program.credits} credits. You finished CEGEP with the right maths and science.</Choice>
              <Choice name="entry" checked={profile.entry === 'ecp'} onChange={() => onChange(setEntry(profile, 'ecp'))} title="Extended Credit (ECP)">{program.credits + extra('ecp')} credits. Common from outside Quebec or straight from high school.</Choice>
              <Choice name="entry" checked={profile.entry === 'mature'} onChange={() => onChange(setEntry(profile, 'mature'))} title="Mature Entry">Admitted on age and experience, without a finished CEGEP diploma.</Choice>
            </div>
            {profile.entry === 'mature' && program.entry === 'health' && <Note tone="warn" className="mt-4">Some of these extra courses may fit inside your 90 credits, so your total can be lower than shown. The minimum is 108 credits. Confirm with your advisor.</Note>}
            {profile.entry === 'mature' && program.entry === 'eng' && <Note className="mt-4">You take the courses you are missing on top of the 120 credits. If your letter gives you credit for some of them, add that below.</Note>}
            {assumed.length > 0 && <Note tone="warn" className="mt-4"><b>We assume you already have</b> {assumed.join(', ')}. If your letter says you still have to take any of them, add your letter below.</Note>}
          </Section>
        )}
        {!program.entry && assumed.length > 0 && <Section title="Before you start"><p className={`text-sm ${muted}`}>We assume you already have {assumed.join(', ')}. These usually come from your main degree.</p></Section>}

        <Section title={profile.done.length ? 'First term to plan' : 'Your start and pace'} hint="Already studying? Pick your next term, then mark what you passed below.">
          <fieldset>
            <legend className="text-base font-semibold">First term</legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {Object.entries(SEASONS).map(([key, { name, month, Icon, tile, on }]) => (
                <label key={key} className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-3 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-burgundy sm:flex-col sm:items-start sm:p-4 ${season === key ? on : 'border-slate-200 hover:border-slate-400 dark:border-white/10 dark:hover:border-white/40'}`}>
                  <input type="radio" name="season" className="sr-only" checked={season === key} onChange={() => move(year + key)} />
                  <span className="flex items-center justify-between sm:w-full"><span className={`grid h-11 w-11 place-items-center rounded-xl ${season === key ? 'bg-white/25' : tile}`}><Icon size={24} /></span>{season === key && <Check size={22} strokeWidth={3} className="hidden sm:block" />}</span>
                  <span className="flex-1"><span className="block text-xl font-extrabold leading-tight tracking-tight">{name}</span><span className={`block text-sm ${season === key ? '' : muted}`}>Starts in {month}</span></span>
                  {season === key && <Check size={22} strokeWidth={3} className="sm:hidden" />}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="mt-6 grid gap-5 sm:grid-cols-3">
            <label className="text-sm font-medium">Year
              <Select value={year} onChange={(e) => move(e.target.value + season)}>{[...new Set([...years, year])].sort().map((y) => <option key={y}>{y}</option>)}</Select>
            </label>
            <label className="text-sm font-medium">Credits per term, at most
              <Select value={profile.cap} onChange={(e) => set({ cap: Number(e.target.value) })}>{paces.map(([n, text]) => <option key={n} value={n}>{n}, {text}</option>)}</Select>
            </label>
            <label className="text-sm font-medium">Summers
              <Select value={profile.summer} onChange={(e) => set({ summer: e.target.value })}>
                <option value="needed">Only if a course needs it</option><option value="light">Up to 6 credits</option><option value="full">Up to 14 credits</option>
              </Select>
            </label>
          </div>
          {season === 'W' && profile.summer === 'needed' && summerStart && <p className={`mt-3 text-sm ${muted}`}>Concordia’s January sequence uses summer courses. Choose “Up to 14 credits” to follow it.</p>}
        </Section>

        <Fold title="Use your offer letter" hint="Optional. Finds exemptions, transfer credits and courses you must take.">
          <LetterBox entry={profile.entry} onEntry={(e) => onChange(setEntry(profile, e))} onApply={(rows) => { const r = applyLetter(profile, rows); onChange(r.profile); return r.unused; }} />
        </Fold>
        <Fold title="Courses you already have" hint={profile.done.length || profile.exempt.length ? `${profile.done.length} passed, ${profile.exempt.length} exempt` : 'Optional. Skip this if you are new.'}>
          <DoneCourses profile={profile} onChange={onChange} onChoose={onChoose} />
        </Fold>
      </div>

      <div className="mt-6 flex justify-between gap-3">
        <Button look="quiet" onClick={onBack}>Back</Button>
        <Button look="primary" className="px-6" onClick={onDone}>Show my plan</Button>
      </div>
    </div>
  );
}
