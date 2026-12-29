'use client';
import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { PROGRAMS, getProgram } from '@/lib/pathfinder/programs.mjs';
import { Button, Choice, card, muted } from './ui';

const SECTIONS = [
  ['Computer science and software', ['cs', 'software', 'cs-data', 'cs-health', 'cs-arts', 'cs-minor']],
  ['Cybersecurity', ['cyber-eng', 'cyber-bsc']],
  ['Computer and electrical', ['computer', 'electrical']],
  ['Mechanical, industrial and aerospace', ['mechanical', 'industrial', 'aero']],
  ['Building, civil and chemical', ['building', 'civil', 'chemical']],
  ['Other', ['cert']],
];
const AERO = PROGRAMS.filter((p) => p.id.startsWith('aero-'));

export default function ProgramStep({ current, onPick }) {
  const [aero, setAero] = useState(current.startsWith('aero-') ? current : '');
  const [open, setOpen] = useState(!!aero);
  return (
    <section>
      <h2 className="text-2xl font-bold tracking-tight">What are you studying?</h2>
      <p className={`mt-1 ${muted}`}>Pick the program written on your offer letter.</p>
      <div className="mt-8 space-y-8">
        {SECTIONS.map(([title, ids]) => (
          <div key={title}>
            <h3 className="mb-3 text-sm font-semibold text-slate-700 dark:text-slate-300">{title}</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {ids.map((id) => {
                const p = id === 'aero' ? AERO[0] : getProgram(id);
                const active = id === 'aero' ? current.startsWith('aero-') : current === id;
                return (
                  <button key={id} type="button" onClick={() => (id === 'aero' ? setOpen(true) : onPick(id))} aria-expanded={id === 'aero' ? open : undefined}
                    className={`${card} group flex items-center justify-between gap-3 p-4 text-left transition-colors hover:border-burgundy focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy dark:hover:border-burgundy ${active ? '!border-burgundy' : ''}`}>
                    <span>
                      <span className="block font-semibold">{p.name}</span>
                      <span className={`mt-0.5 block text-sm ${muted}`}>{p.degree}, {p.credits} credits{id === 'aero' ? ', 3 options' : ''}</span>
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-slate-400 group-hover:text-burgundy" />
                  </button>
                );
              })}
            </div>
            {ids.includes('aero') && open && (
              <div className={`${card} mt-3 p-4`}>
                <p className="mb-3 font-semibold">Which aerospace option?</p>
                <div className="grid gap-2">
                  {AERO.map((p) => <Choice key={p.id} name="aero" checked={aero === p.id} onChange={() => setAero(p.id)} title={p.option} />)}
                </div>
                <Button look="primary" className="mt-4" disabled={!aero} onClick={() => onPick(aero)}>Continue</Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
