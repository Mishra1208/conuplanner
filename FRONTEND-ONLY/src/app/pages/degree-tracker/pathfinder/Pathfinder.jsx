'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useUser } from '@clerk/nextjs';
import { ArrowLeft, Check } from 'lucide-react';
import { deleteDegreePlan, getDegreePlan, saveDegreePlan } from '@/lib/firebase/firestore';
import { FACULTIES } from '@/lib/pathfinder/faculties.mjs';
import { secondLabel, secondOf } from '@/lib/pathfinder/jmsb.mjs';
import { getProgram, programLabel } from '@/lib/pathfinder/programs.mjs';
import { buildPlan, termName } from '@/lib/pathfinder/planner.mjs';
import { isValid, newProfile, openSaved, setProgram } from '@/lib/pathfinder/profile.mjs';
import AddCourse from './AddCourse';
import BugReport from './BugReport';
import CourseDialog from './CourseDialog';
import ElectivePicker from './ElectivePicker';
import MoveDialog, { moveMessage } from './MoveDialog';
import PapersDialog from './PapersDialog';
import PlanView from './PlanView';
import ProfileStep from './ProfileStep';
import ProgramStep from './ProgramStep';
import SwapDialog from './SwapDialog';
import { Button, Dialog, Note, card, muted } from './ui';

const STEPS = [['program', 'Program'], ['profile', 'About you'], ['plan', 'Your plan']];
const THIS_YEAR = new Date().getFullYear();
const NEXT_FALL = `${THIS_YEAR + (new Date().getMonth() > 8 ? 1 : 0)}F`;
const YEARS = Array.from({ length: 5 }, (_, i) => String(THIS_YEAR - 1 + i));

export default function Pathfinder({ faculty }) {
  const { store, draft: DRAFT } = FACULTIES[faculty]; // the draft stays on this device, so a refresh does not lose the plan
  const { user, isLoaded } = useUser();
  const [step, setStep] = useState('program');
  const [profile, setProfile] = useState(() => newProfile(NEXT_FALL));
  const [history, setHistory] = useState([]); // earlier profiles, for Undo
  const [message, setMessage] = useState('');
  const [dialog, setDialog] = useState(null);
  const [saved, setSaved] = useState(null);
  const [saveStatus, setSaveStatus] = useState('idle');
  const [draft, setDraft] = useState(null);

  const fromAccount = useRef(false); // asked for the plan saved to the account: it opens once it is here
  const [aero, setAero] = useState(false); // asked for aerospace on the start page: its options open right away
  useEffect(() => {
    let kept = null;
    try { kept = JSON.parse(localStorage.getItem(DRAFT)); } catch { /* no usable draft */ }
    setDraft(kept);
    // The start page can ask for a program, or for the plan kept on this device. The address is cleaned, so that a refresh does not start over.
    const asked = new URLSearchParams(window.location.search);
    const id = asked.get('program');
    if (asked.get('saved')) { fromAccount.current = true; window.history.replaceState(null, '', window.location.pathname); return; }
    if (!id && !asked.get('continue')) return;
    window.history.replaceState(null, '', window.location.pathname);
    if (id === 'aero' && !kept?.programId?.startsWith('aero-')) return setAero(true);
    const own = kept && (!id || kept.programId === id || (id === 'aero' && kept.programId?.startsWith('aero-'))) && openSaved(kept, NEXT_FALL);
    if (own) { setProfile(own.profile); setStep(own.old ? 'profile' : 'plan'); }
    else if (id && FACULTIES[faculty].sections.some(([, ids]) => ids.includes(id))) { setProfile((now) => setProgram(now, id)); setStep('profile'); }
  }, [DRAFT, faculty]);
  useEffect(() => {
    if (!profile.programId) return;
    try { localStorage.setItem(DRAFT, JSON.stringify(profile)); } catch { /* storage is off */ }
  }, [profile, DRAFT]);

  const userId = isLoaded ? user?.id : null;
  useEffect(() => {
    if (!userId) return;
    let live = true;
    getDegreePlan(userId, store).then((d) => {
      if (!live) return;
      setSaved(d ?? null);
      const mine = fromAccount.current && d && openSaved(d, NEXT_FALL);
      fromAccount.current = false;
      if (mine) { setProfile(mine.profile); setHistory([]); setStep(mine.old ? 'profile' : 'plan'); setSaveStatus(mine.old ? 'idle' : 'saved'); }
    });
    return () => { live = false; };
  }, [userId, store]);

  const plan = useMemo(() => (isValid(profile) ? buildPlan(profile, profile.info) : null), [profile]);

  const change = useCallback((next, _code, text = '') => {
    setHistory((h) => [...h.slice(-19), profile]);
    setProfile(next);
    setMessage(text);
    setSaveStatus('idle');
  }, [profile]);
  const undo = () => { setProfile(history[history.length - 1]); setHistory(history.slice(0, -1)); setMessage(''); setSaveStatus('idle'); };
  const go = (to) => { setStep(to); setMessage(''); window.scrollTo({ top: 0 }); };

  const resume = saved && openSaved(saved, NEXT_FALL);
  const local = !profile.programId && draft && openSaved(draft, NEXT_FALL);
  const open = (plan) => { setProfile(plan.profile); setHistory([]); go(plan.old ? 'profile' : 'plan'); };
  const clearDraft = () => { try { localStorage.removeItem(DRAFT); } catch { /* storage is off */ } setDraft(null); };
  const save = async () => {
    setSaveStatus('saving');
    const data = JSON.parse(JSON.stringify({ ...profile, timestamp: new Date().toISOString() }));
    const { success } = await saveDegreePlan(user.id, store, data);
    if (success) setSaved(data);
    setSaveStatus(success ? 'saved' : 'failed');
  };
  const forget = async () => {
    const { success } = await deleteDegreePlan(user.id, store);
    if (success) { setSaved(null); setDialog(null); setSaveStatus('idle'); } else setDialog({ type: 'forget', failed: true });
  };

  const at = STEPS.findIndex(([id]) => id === step);
  const program = getProgram(profile.programId);
  const second = program && secondOf(profile, program);
  const close = () => setDialog(null);
  const swap = (code) => setDialog({ type: 'swap', code });
  const move = (key) => setDialog({ type: 'move', key });
  const drop = (key, result) => change(result.profile, key, moveMessage(plan.items.find((i) => i.key === key)?.code ?? 'Your elective', result));

  return (
    <div className="pathfinder min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white print:bg-white">
      <style>{'.pathfinder, .pathfinder :is(h1, h2, h3) { font-family: var(--font-jakarta), sans-serif; } @media print { header, footer, nav { display: none !important; } body * { visibility: hidden; } .pathfinder, .pathfinder * { visibility: visible; } @page { margin: 12mm; } }'}</style>
      <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 print:p-0">
        <div className="mb-10 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-b border-slate-200 pb-4 dark:border-white/10 print:hidden">
          <Link href="/pages/degree-tracker" className={`inline-flex min-h-10 items-center gap-1.5 text-sm font-medium hover:text-burgundy dark:hover:text-rose-300 ${muted}`}><ArrowLeft size={15} />All faculties</Link>
          <ol className="flex items-center gap-1 text-sm sm:gap-2" aria-label="Steps">
            {STEPS.map(([id, label], n) => (
              <li key={id} className="flex items-center gap-1 sm:gap-2">
                {n > 0 && <span aria-hidden className={`h-px w-3 sm:w-8 ${n <= at ? 'bg-burgundy' : 'bg-slate-300 dark:bg-white/20'}`} />}
                <button type="button" disabled={n > 0 && !program} aria-current={step === id ? 'step' : undefined} onClick={() => go(id)} className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-1.5 font-medium disabled:cursor-not-allowed ${step === id ? 'text-slate-900 dark:text-white' : `${muted} enabled:hover:text-slate-900 dark:enabled:hover:text-white`}`}>
                  <span aria-hidden className={`grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${step === id ? 'bg-burgundy text-white' : n < at ? 'bg-burgundy/10 text-burgundy dark:bg-burgundy/40 dark:text-rose-100' : 'bg-slate-200 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}>{n < at ? <Check size={13} /> : n + 1}</span>
                  <span className={step === id ? '' : 'sr-only sm:not-sr-only'}>{label}</span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        {step === 'program' && local && (
          <div className={`${card} mb-10 flex flex-wrap items-center justify-between gap-4 px-5 py-4`}>
            <div><p className="font-semibold">Continue where you left off</p><p className={`text-sm ${muted}`}>{programLabel(getProgram(local.profile.programId))}, kept on this device</p></div>
            <div className="flex gap-2"><Button look="primary" onClick={() => open(local)}>Continue</Button><Button look="quiet" onClick={clearDraft}>Clear</Button></div>
          </div>
        )}
        {step === 'program' && saved && (
          <div className={`${card} mb-10 flex flex-wrap items-center justify-between gap-4 px-5 py-4`}>
            {resume ? (
              <div><p className="font-semibold">Plan saved to your account</p><p className={`text-sm ${muted}`}>{programLabel(getProgram(resume.profile.programId))}{resume.old && '. It comes from the older Pathfinder, so check your answers when it opens.'}</p></div>
            ) : <div><p className="font-semibold">Your saved plan needs a fresh start</p><p className={`text-sm ${muted}`}>The older Pathfinder did not save your program option. Pick your program below.</p></div>}
            <div className="flex gap-2">
              {resume && <Button look="primary" onClick={() => open(resume)}>Open it</Button>}
              <Button look="quiet" onClick={() => setDialog({ type: 'forget' })}>Delete</Button>
            </div>
          </div>
        )}

        {step === 'program' && <ProgramStep key={String(aero)} faculty={faculty} openAero={aero} current={profile.programId} onPick={(id) => { setProfile(setProgram(profile, id)); setHistory([]); go('profile'); }} />}
        {step === 'profile' && program && <ProfileStep faculty={faculty} profile={profile} years={YEARS} onChange={change} onChoose={(group, done) => setDialog({ type: 'choose', group, done })} onBack={() => go('program')} onDone={() => go('plan')} />}
        {step === 'plan' && plan && (
          <PlanView faculty={faculty} profile={profile} plan={plan} message={message} signedIn={!!user} save={{ status: saveStatus, run: save }} onChange={change}
            onOpen={(code) => setDialog({ type: 'course', code })} onSwap={swap} onMove={move} onDrop={drop} onChoose={(group, box) => setDialog({ type: 'choose', group, box })} onAdd={(term) => setDialog({ type: 'add', term })}
            onEdit={() => go('profile')} onReport={() => setDialog({ type: 'report' })} onPapers={() => setDialog({ type: 'papers' })} />
        )}
      </div>

      {step === 'plan' && message && (
        <div className="fixed inset-x-4 bottom-24 z-40 sm:bottom-5 mx-auto flex max-w-lg items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 text-sm text-white shadow-lg dark:bg-white dark:text-slate-900 print:hidden">
          <span>{message}</span>
          <span className="flex shrink-0 gap-3 font-semibold">{history.length > 0 && <button type="button" className="underline underline-offset-2" onClick={undo}>Undo</button>}<button type="button" onClick={() => setMessage('')}>Close</button></span>
        </div>
      )}

      {dialog?.type === 'choose' && <ElectivePicker profile={profile} plan={plan} box={dialog.box} groupId={dialog.group} done={dialog.done} onClose={close} onChange={(next, code, term) => change(next, code, dialog.done || code.startsWith('XFER') ? '' : `${code} is in ${term ? termName(term) : 'your plan'}.${dialog.box && term && term !== dialog.box.term ? ` It does not fit ${termName(dialog.box.term)}.` : ''}`)} />}
      {dialog?.type === 'course' && plan && <CourseDialog key={dialog.code} profile={profile} plan={plan} code={dialog.code} onChange={change} onSwap={swap} onMove={move} onClose={close} />}
      {dialog?.type === 'move' && plan && <MoveDialog key={dialog.key} profile={profile} plan={plan} itemKey={dialog.key} onChange={change} onSwap={swap} onClose={close} />}
      {dialog?.type === 'swap' && plan && <SwapDialog key={dialog.code} profile={profile} plan={plan} code={dialog.code} onChange={change} onMove={move} onClose={close} />}
      {dialog?.type === 'add' && plan && <AddCourse profile={profile} plan={plan} term={dialog.term} onChange={change} onClose={close} />}
      {dialog?.type === 'papers' && <PapersDialog program={program} entry={profile.entry} second={second} onClose={close} />}
      {dialog?.type === 'report' && <BugReport program={[programLabel(program), secondLabel(second)].filter(Boolean).join(', ')} entry={profile.entry} onClose={close} />}
      {dialog?.type === 'forget' && (
        <Dialog title="Delete your saved plan?" onClose={close} footer={<><Button look="quiet" onClick={close}>Keep it</Button><Button look="primary" onClick={forget}>Delete plan</Button></>}>
          <p>The plan saved to your account will be removed. This cannot be undone.</p>
          {dialog.failed && <Note tone="warn" className="mt-3">It could not be deleted. Try again.</Note>}
        </Dialog>
      )}
    </div>
  );
}
