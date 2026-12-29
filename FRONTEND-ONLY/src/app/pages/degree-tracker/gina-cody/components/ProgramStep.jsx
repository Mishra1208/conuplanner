'use client';
import { useState } from 'react';
import { Award, Building2, ChevronRight, Code2, Cpu, Plane, ShieldCheck } from 'lucide-react';
import { PROGRAMS, getProgram } from '@/lib/pathfinder/programs.mjs';
import { Button, Choice, card, muted } from './ui';

// Each field of study has its own colour, so the list can be scanned by eye.
const SECTIONS = [
  ['Computer science and software', Code2, ['cs', 'software', 'cs-data', 'cs-health', 'cs-arts', 'cs-minor'], 'bg-burgundy'],
  ['Cybersecurity', ShieldCheck, ['cyber-eng', 'cyber-bsc'], 'bg-slate-900 dark:bg-slate-700'],
  ['Computer and electrical', Cpu, ['computer', 'electrical'], 'bg-indigo-700'],
  ['Mechanical, industrial and aerospace', Plane, ['mechanical', 'industrial', 'aero'], 'bg-orange-700'],
  ['Building, civil and chemical', Building2, ['building', 'civil', 'chemical'], 'bg-teal-700'],
  ['Certificate', Award, ['cert'], 'bg-sky-700'],
];
const AERO = PROGRAMS.filter((p) => p.id.startsWith('aero-'));

export default function ProgramStep({ current, onPick }) {
  const [aero, setAero] = useState(current.startsWith('aero-') ? current : '');
  const [open, setOpen] = useState(!!aero);
  return (
    <section>
      <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">Plan your Gina Cody degree</h1>
      <p className={`mt-3 max-w-xl text-base leading-relaxed ${muted}`}>Pick the program on your offer letter. You get every semester laid out, checked against Concordia’s own rules.</p>
      <div className="mt-10 columns-1 gap-6 md:columns-2">
        {SECTIONS.map(([title, Icon, ids, colour]) => (
          <div key={title} className={`${card} mb-6 break-inside-avoid overflow-hidden`}>
            <h2 className={`flex items-center gap-4 px-5 py-5 text-2xl font-extrabold leading-tight tracking-tight !text-white ${colour}`}><Icon size={30} strokeWidth={2} className="shrink-0" />{title}</h2>
            <ul className="p-2">
              {ids.map((id) => {
                const p = id === 'aero' ? AERO[0] : getProgram(id);
                const active = id === 'aero' ? current.startsWith('aero-') : current === id;
                return (
                  <li key={id}>
                    <button type="button" onClick={() => (id === 'aero' ? setOpen(!open) : onPick(id))} aria-expanded={id === 'aero' ? open : undefined}
                      className={`group flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy dark:hover:bg-white/5 ${active ? 'bg-burgundy/5 dark:bg-burgundy/20' : ''}`}>
                      <span className="min-w-0 flex-1 text-base font-semibold sm:text-lg">{p.name.replace('Computer Science: ', '')}</span>
                      <span className="shrink-0 text-right text-sm leading-tight"><span className="block font-semibold">{p.degree}</span><span className={`block ${muted}`}>{p.credits} credits</span></span>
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
