'use client';
import { Check, Plus } from 'lucide-react';
import { removeCourse, setStatus } from '@/lib/pathfinder/profile.mjs';
import { requirements } from '@/lib/pathfinder/planner.mjs';
import { muted } from './ui';

const NEXT = { plan: 'done', done: 'exempt', exempt: 'plan' };
const LOOK = {
  plan: 'border-slate-300 hover:border-slate-500 dark:border-white/15 dark:hover:border-white/40',
  done: 'border-emerald-600 bg-emerald-600 text-white',
  exempt: 'border-amber-500 bg-amber-100 text-amber-950 dark:bg-amber-500/20 dark:text-amber-100',
};

export default function DoneCourses({ profile, onChange, onChoose }) {
  const { groups, items } = requirements(profile, profile.info);
  return (
    <div className="space-y-6">
      <p className={`text-sm ${muted}`}>Tap once if you passed it or got transfer credit. Tap twice if you are exempt without credit. Tap again to undo.</p>
      {groups.map((g) => {
        const codes = items.filter((i) => i.group === g.id && i.code);
        const open = !g.req && g.id !== 'letter' && g.need - g.have > 0.24;
        if (!codes.length && !open) return null;
        return (
          <div key={g.id}>
            <h4 className="mb-2 text-sm font-semibold">{g.name}</h4>
            <div className="flex flex-wrap gap-2">
              {codes.map((i) => (
                <button key={i.key} type="button" title={i.title} aria-label={`${i.code} ${i.title}: ${{ plan: 'not taken', done: 'passed', exempt: 'exempt' }[i.status]}`}
                  onClick={() => onChange(i.chosen && i.status === 'exempt' ? removeCourse(profile, i.code) : setStatus(profile, i.code, NEXT[i.status]))}
                  className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors ${LOOK[i.status]}`}>
                  {i.status === 'done' && <Check size={14} />}{i.code.startsWith('XFER') ? i.title : i.code}{i.status === 'exempt' && ' (exempt)'}
                </button>
              ))}
              {open && <button type="button" onClick={() => onChoose(g.id, true)} className={`inline-flex min-h-9 items-center gap-1 rounded-lg border border-dashed border-slate-400 px-3 text-sm font-medium hover:border-burgundy dark:border-white/30 ${muted}`}><Plus size={14} />Add a course you took</button>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
