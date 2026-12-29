'use client';
import { Check, ChevronDown } from 'lucide-react';
import { FACULTIES } from '@/lib/pathfinder/faculties.mjs';
import { minorsFor, secondMajorsFor, secondOf } from '@/lib/pathfinder/jmsb.mjs';
import { ENTRY, getProgram, programLabel } from '@/lib/pathfinder/programs.mjs';
import { assumedCourses, groupsFor, loadFor, officialPace } from '@/lib/pathfinder/planner.mjs';
import { SEQUENCES } from '@/lib/pathfinder/sequences.mjs';
import { applyLetter, setEntry, setSecond } from '@/lib/pathfinder/profile.mjs';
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

export default function ProfileStep({ faculty, profile, years, onChange, onChoose, onBack, onDone }) {
  const program = getProgram(profile.programId);
  const assumed = assumedCourses(profile);
  const extra = (kind) => ENTRY[kind][program.entry].reduce((a, g) => a + g.cr, 0);
  const set = (part) => onChange({ ...profile, at: {}, ...part }); // a new pace or start re-plans every term
  const year = profile.start.slice(0, 4), season = profile.start[4];
  const move = (start) => set({ start, skip: [], notBefore: {}, added: {} });
  const summerStart = Object.keys(SEQUENCES[program.id]?.W ?? {}).some((k) => k[1] === 'S');
  const pace = officialPace(program.id);
  const load = loadFor(program);
  const second = secondOf(profile, program);
  const shared = groupsFor(profile).find((g) => g.id === 'shared');
  const paces = [...new Map([[3, '1 course'], [6, '2 courses'], [9, 'about 3 courses'], [12, 'about 4 courses'], [15, 'about 5 courses'], [18, 'heavy'], [pace, 'usual pace'], ...([9, 12, 15, 18, pace].includes(profile.cap) ? [] : [[profile.cap, 'your choice']])])].filter(([n]) => n <= load.F && (load.F === 6 || n > 6)).sort((a, b) => a[0] - b[0]);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-4xl font-extrabold tracking-tight">How are you starting?</h1>
      <p className={`mt-2 ${muted}`}>{programLabel(program)}</p>

      <div className={`${card} mt-8 divide-y divide-slate-200 overflow-hidden dark:divide-white/10`}>
        {program.entry && (
          <Section title="Your admission" hint="It is written on your offer letter.">
            <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Type of admission">
              <Choice name="entry" checked={profile.entry === 'regular'} onChange={() => onChange(setEntry(profile, 'regular'))} title="Regular">{program.credits} credits. {FACULTIES[faculty].regular}</Choice>
              <Choice name="entry" checked={profile.entry === 'ecp'} onChange={() => onChange(setEntry(profile, 'ecp'))} title="Extended Credit (ECP)">{program.credits + extra('ecp')} credits. Common from outside Quebec or straight from high school.</Choice>
              <Choice name="entry" checked={profile.entry === 'mature'} onChange={() => onChange(setEntry(profile, 'mature'))} title="Mature Entry">{faculty === 'jmsb' && `${program.credits + extra('mature')} credits. `}Admitted on age and experience, without a finished CEGEP diploma.</Choice>
            </div>
            {profile.entry === 'mature' && program.entry === 'health' && <Note tone="warn" className="mt-4">Some of these extra courses may fit inside your 90 credits, so your total can be lower than shown. The minimum is 108 credits. Confirm with your advisor.</Note>}
            {profile.entry === 'mature' && program.entry === 'eng' && <Note className="mt-4">You take the courses you are missing on top of the 120 credits. If your letter gives you credit for some of them, add that below.</Note>}
            {assumed.length > 0 && <Note tone="warn" className="mt-4"><b>We assume you already have</b> {assumed.join(', ')}. If your letter says you still have to take any of them, add your letter below.{faculty === 'jmsb' && ' They can take the place of electives, so your degree can stay at 90 credits.'}</Note>}
          </Section>
        )}
        {!program.entry && assumed.length > 0 && <Section title="Before you start"><p className={`text-sm ${muted}`}>We assume you already have {assumed.join(', ')}. {faculty === 'jmsb' ? 'You need them to be admitted.' : 'These usually come from your main degree.'}</p></Section>}

        {program.about && <Section title="Good to know first"><p className={`text-sm leading-relaxed ${muted}`}>{program.about}</p></Section>}

        {program.second && (
          <Section title="Minor or second major" hint="Optional. You can change it later.">
            <label className="text-sm font-medium">Add to your {program.name} major
              <Select value={second?.id ?? ''} onChange={(e) => onChange(setSecond(profile, e.target.value))}>
                <option value="">Nothing, keep 12 open elective credits</option>
                <optgroup label="Minors, 12 credits">{minorsFor(program).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</optgroup>
                <optgroup label="Second majors, 24 credits">{secondMajorsFor(program).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</optgroup>
              </Select>
            </label>
            {second && <p className={`mt-3 text-sm leading-relaxed ${muted}`}>{second.degree ? 'A second major replaces your open electives and brings the degree to 102 credits before any extra first-year courses. You cannot add a business minor as well.' : 'The minor uses your 12 open elective credits, so your degree does not get longer.'}</p>}
            {shared && <Note tone="warn" className="mt-4">{shared.note}</Note>}
          </Section>
        )}

        <Section title={profile.done.length ? 'First term to plan' : 'Your start and pace'} hint="Already studying? Pick your next term, then mark what you passed below.">
          <fieldset>
            <legend className="text-base font-semibold">First term</legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-3">
              {Object.entries(SEASONS).map(([key, { name, month }]) => (
                <label key={key} className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-4 py-3.5 transition-colors has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-burgundy ${season === key ? 'border-burgundy bg-burgundy text-white' : 'border-slate-300 hover:border-slate-500 dark:border-white/15 dark:hover:border-white/40'}`}>
                  <input type="radio" name="season" className="sr-only" checked={season === key} onChange={() => move(year + key)} />
                  <span><span className="block text-xl font-bold leading-tight tracking-tight">{name}</span><span className={`mt-0.5 block text-sm ${season === key ? 'text-white/85' : muted}`}>Starts in {month}</span></span>
                  {season === key && <Check size={20} strokeWidth={2.5} className="shrink-0" />}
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
                <option value="needed">Only if a course needs it</option><option value="light">Up to 6 credits</option>{load.S > 6 && <option value="full">Up to {load.S} credits</option>}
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
