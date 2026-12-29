'use client';
import { useMemo } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { buildPlan, nextTerm, termIndex, termName } from '@/lib/pathfinder/planner.mjs';
import { removeCourse, setStatus } from '@/lib/pathfinder/profile.mjs';
import { offered } from './ElectivePicker';
import { Button, Dialog, Note, Select, muted } from './ui';

const Row = ({ label, children }) => <div className="py-2"><dt className={`text-sm ${muted}`}>{label}</dt><dd className="mt-0.5 font-medium">{children}</dd></div>;
const rule = (list) => list.map((o) => o.join(' or ')).join(', ');

export default function CourseDialog({ profile, plan, code, onChange, onSwap, onClose }) {
  const item = plan.items.find((i) => i.code === code);
  const term = plan.terms.find((t) => t.items.some((x) => x.item.key === code));
  // Everything that waits for this course, directly or through another course.
  const unlocks = useMemo(() => {
    const out = new Set([code]);
    for (let grew = true; grew;) { grew = false; for (const i of plan.items) if (i.code && i.status === 'plan' && !out.has(i.code) && i.pre.some((o) => o.length && o.some((c) => out.has(c)) && !o.some((c) => !out.has(c) && plan.items.some((x) => x.code === c)))) { out.add(i.code); grew = true; } }
    out.delete(code);
    return [...out];
  }, [code, plan]);
  if (!item) return null;

  const later = [];
  if (term) for (let k = nextTerm(term.key); later.length < 9; k = nextTerm(k)) if (!item.terms || item.terms.includes(k[4])) later.push(k);
  const act = (next, text) => { onChange(next, code, text); onClose(); };
  const delay = (key) => {
    const { [code]: _, ...at } = profile.at ?? {};
    const next = { ...profile, at, notBefore: { ...profile.notBefore, [code]: key } };
    const after = buildPlan(next, next.info);
    const same = after.graduation === plan.graduation;
    act(next, same ? `${code} moved. You still finish in ${termName(plan.graduation)}.` : after.graduation ? `${code} moved. You now finish in ${termName(after.graduation)}${termIndex(after.graduation) > termIndex(plan.graduation ?? after.graduation) ? ` instead of ${termName(plan.graduation)}` : ''}.` : `${code} moved, but some courses no longer fit.`);
  };
  const transfer = code.startsWith('XFER');

  return (
    <Dialog title={transfer ? item.title : code} subtitle={transfer ? `${item.cr} credits` : `${item.title}, ${item.cr} credits`} onClose={onClose}
      footer={<>
        {(item.chosen || item.group === 'letter') && <Button look="quiet" onClick={() => act(removeCourse(profile, code), `${transfer ? 'Transfer credits' : code} removed.`)}>Remove</Button>}
        {profile.notBefore[code] && <Button look="quiet" onClick={() => { const { [code]: _, ...rest } = profile.notBefore; act({ ...profile, at: {}, notBefore: rest }, `${code} is back to the earliest term.`); }}>Undo the move</Button>}
        {item.status === 'plan' ? <>
          <Button onClick={() => act(setStatus(profile, code, 'exempt'), `${code} marked exempt. Its credits must be replaced.`)}>Exempt, no credit</Button>
          <Button look="primary" onClick={() => act(setStatus(profile, code, 'done'), `${code} marked as done.`)}>I have this course</Button>
        </> : !transfer && <Button onClick={() => act(setStatus(profile, code, 'plan'), `${code} is back in your plan.`)}>I still have to take it</Button>}
      </>}>
      {!transfer && (
        <dl className="divide-y divide-slate-200 dark:divide-white/10">
          <Row label="In your plan">{item.status === 'done' ? 'Already done' : item.status === 'exempt' ? 'Exempt, credits replaced' : term ? termName(term.key) + (item.two ? ' and the next term' : '') : 'Not placed yet'}</Row>
          <Row label="Take first">{item.pre.length ? rule(item.pre) : 'Nothing listed'}</Row>
          {item.co.length > 0 && <Row label="Take before or at the same time">{rule(item.co)}</Row>}
          {item.min > 0 && <Row label="Credits needed first">{item.min} program credits</Row>}
          <Row label="Usually offered">{offered(item.terms)}</Row>
          {unlocks.length > 0 && <Row label={`Opens ${unlocks.length} more ${unlocks.length === 1 ? 'course' : 'courses'}`}><span className="font-normal">{unlocks.join(', ')}</span></Row>}
        </dl>
      )}
      {item.note && <Note tone="warn" className="mt-3">{item.note}</Note>}
      {item.level === 200 && unlocks.length > 0 && item.status === 'plan' && <Note className="mt-3">You need C- or higher here before you can take the courses it opens.</Note>}
      {item.unknown && <Note className="mt-3">Check the prerequisites of this course on Concordia’s site.</Note>}
      {term && item.status === 'plan' && !item.fixed && <Button className="mt-4 w-full" onClick={() => onSwap(code)}><ArrowLeftRight size={16} />Swap with another course</Button>}
      {term && item.status === 'plan' && !item.fixed && (
        <label className="mt-4 block text-sm font-medium">Or take it later
          <Select value="" onChange={(e) => delay(e.target.value)}><option value="" disabled>Choose a term</option>{later.map((k) => <option key={k} value={k}>{termName(k)}</option>)}</Select>
        </label>
      )}
    </Dialog>
  );
}
