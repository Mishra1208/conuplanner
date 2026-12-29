'use client';
import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { PROGRAMS, getProgram } from '@/lib/pathfinder/programs.mjs';
import { Button, Choice, muted } from './ui';

const SECTIONS = [
  ['Computer science and software', ['cs', 'software', 'cs-data', 'cs-health', 'cs-arts', 'cs-minor']],
  ['Cybersecurity', ['cyber-eng', 'cyber-bsc']],
  ['Computer and electrical', ['computer', 'electrical']],
  ['Mechanical, industrial and aerospace', ['mechanical', 'industrial', 'aero']],
  ['Building, civil and chemical', ['building', 'civil', 'chemical']],
  ['Certificate', ['cert']],
];
const AERO = PROGRAMS.filter((p) => p.id.startsWith('aero-'));

export default function ProgramStep({ current, onPick }) {
  const [aero, setAero] = useState(current.startsWith('aero-') ? current : '');
  const [open, setOpen] = useState(!!aero);
  return (
    <section>
      <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">Plan your Gina Cody degree</h1>
      <p className={`mt-3 max-w-xl text-base leading-relaxed ${muted}`}>Pick the program on your offer letter. You get every semester laid out, checked against Concordia’s own rules.</p>
      <div className="mt-12 columns-1 gap-14 md:columns-2">
        {SECTIONS.map(([title, ids]) => (
          <div key={title} className="mb-12 break-inside-avoid">
            <h2 className="border-b-[3px] border-burgundy pb-3 text-[1.625rem] font-extrabold leading-tight tracking-tight">{title}</h2>
            <ul className="divide-y divide-slate-200 dark:divide-white/10">
              {ids.map((id) => {
                const p = id === 'aero' ? AERO[0] : getProgram(id);
                const active = id === 'aero' ? current.startsWith('aero-') : current === id;
                return (
                  <li key={id}>
                    <button type="button" onClick={() => (id === 'aero' ? setOpen(!open) : onPick(id))} aria-expanded={id === 'aero' ? open : undefined}
                      className={`group flex min-h-14 w-full items-center gap-3 px-2 py-3.5 text-left transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy dark:hover:bg-white/5 ${active ? 'bg-burgundy/5 dark:bg-burgundy/20' : ''}`}>
                      <span className="min-w-0 flex-1 text-[1.0625rem] font-semibold group-hover:text-burgundy dark:group-hover:text-rose-300">{p.name.replace('Computer Science: ', '')}</span>
                      <span className={`shrink-0 text-sm ${muted}`}>{p.degree}, {p.credits} credits</span>
                      <ChevronRight size={16} className={`shrink-0 text-slate-400 transition-transform group-hover:text-burgundy dark:group-hover:text-rose-300 ${id === 'aero' && open ? 'rotate-90' : ''}`} />
                    </button>
                    {id === 'aero' && open && (
                      <div className="px-3 pb-3 pt-1">
                        <p className="mb-2 text-sm font-semibold">Which option?</p>
                        <div className="grid gap-2">{AERO.map((o) => <Choice key={o.id} name="aero" checked={aero === o.id} onChange={() => setAero(o.id)} title={o.option} />)}</div>
                        <Button look="primary" className="mt-3" disabled={!aero} onClick={() => onPick(aero)}>Continue</Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
