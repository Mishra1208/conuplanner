'use client';
import { useMemo } from 'react';
import { ArrowLeftRight, CalendarDays } from 'lucide-react';
import { earnText, termName } from '@/lib/pathfinder/planner.mjs';
import { finish } from '@/lib/pathfinder/move.mjs';
import { removeCourse, setStatus } from '@/lib/pathfinder/profile.mjs';
import { offered } from './ElectivePicker';
import { Button, Dialog, Note, muted } from './ui';

const Row = ({ label, children }) => <div className="py-2"><dt className={`text-sm ${muted}`}>{label}</dt><dd className="mt-0.5 font-medium">{children}</dd></div>;
const rule = (list) => list.map((o) => o.join(' or ')).join(', ');

export default function CourseDialog({ profile, plan, code, onChange, onMove, onSwap, onClose }) {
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

  const act = (next, text) => { onChange(next, code, text); onClose(); };
  const transfer = code.startsWith('XFER');

  return (
    <Dialog title={transfer ? item.title : code} subtitle={transfer ? `${item.cr} credits` : `${item.title}, ${item.cr} credits`} onClose={onClose}
      footer={<>
        {(item.chosen || item.group === 'letter') && <Button look="quiet" onClick={() => act(removeCourse(profile, code), `${transfer ? 'Transfer credits' : code} removed.`)}>Remove</Button>}
        {item.status === 'plan' ? <>
          <Button onClick={() => act(setStatus(profile, code, 'exempt'), `${code} marked exempt. Its credits must be replaced.`)}>Exempt, no credit</Button>
          <Button look="primary" onClick={() => act(finish(profile, plan, [code]), `${code} marked as done.`)}>I have this course</Button>
        </> : !transfer && <Button onClick={() => act(setStatus(profile, code, 'plan'), `${code} is back in your plan.`)}>I still have to take it</Button>}
      </>}>
      {!transfer && (
        <dl className="divide-y divide-slate-200 dark:divide-white/10">
          <Row label="In your plan">{item.status === 'done' ? (term ? `Done in ${termName(term.key)}` : 'Already done') : item.status === 'exempt' ? 'Exempt, credits replaced' : term ? termName(term.key) + (item.two ? ' and the next term' : '') : 'Not placed yet'}</Row>
          <Row label="Take first">{item.pre.length ? rule(item.pre) : 'Nothing listed'}</Row>
          {item.co.length > 0 && <Row label="Take before or at the same time">{rule(item.co)}</Row>}
          {item.min > 0 && <Row label="Credits needed first">{item.min} program credits</Row>}
          {item.earn.length > 0 && <Row label="Also needed first">{item.earn.map(earnText).join(', ')}{item.earn.some((r) => r.by) && ', counting the same term'}</Row>}
          <Row label="Usually offered">{offered(item.terms)}</Row>
          {unlocks.length > 0 && <Row label={`Opens ${unlocks.length} more ${unlocks.length === 1 ? 'course' : 'courses'}`}><span className="font-normal">{unlocks.join(', ')}</span></Row>}
        </dl>
      )}
      {item.note && <Note tone="warn" className="mt-3">{item.note}</Note>}
      {plan.strict && item.level === 200 && unlocks.length > 0 && item.status === 'plan' && <Note className="mt-3">You need C- or higher here before you can take the courses it opens.</Note>}
      {item.unknown && <Note className="mt-3">Check the prerequisites of this course on Concordia’s site.</Note>}
      {term && item.status === 'plan' && (
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <Button onClick={() => onMove(code)}><CalendarDays size={16} />Move to a term</Button>
          {!item.fixed && <Button onClick={() => onSwap(code)}><ArrowLeftRight size={16} />Swap course</Button>}
        </div>
      )}
    </Dialog>
  );
}
