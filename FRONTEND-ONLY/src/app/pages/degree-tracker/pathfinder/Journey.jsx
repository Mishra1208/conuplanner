import { Check } from 'lucide-react';
import { termName } from '@/lib/pathfinder/planner.mjs';
import { muted } from './ui';

const visit = (key) => {
  const term = document.getElementById(`term-${key}`);
  term?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  term?.focus({ preventScroll: true });
};

/** The way to graduation as a metro line with a stop for every term. The train moves with each finished course, and passes a stop when its whole term is done. `stops`: [{ key, share }], share is how much of the term is finished. */
export default function Journey({ done, total, stops }) {
  const n = stops.length;
  const next = stops.findIndex((s) => s.share < 0.999);
  const gap = 100 / (n || 1);
  const passed = next < 0 ? n : next;
  // Up to just before the next stop while its term is not over, then clearly past it.
  const here = next < 0 ? 100 : (passed ? passed + 0.4 + stops[next].share * 0.4 : stops[next].share * 0.8) * gap;
  const at = (i) => (i + 1) * gap;
  const crowded = n > 12; // then only some years are written, as on phones
  const yearOf = (key) => Number(key.slice(0, 4));
  const every = Math.ceil(n / 9);
  return (
    <div className="journey mt-6 pl-[4.25rem] pr-12 print:hidden sm:pl-[6.25rem] sm:pr-16">
      <div className="relative h-[7.25rem]">
        <div aria-hidden className="absolute -left-[4.25rem] right-0 top-[3.375rem] sm:-left-[6.25rem] h-1.5 rounded-full bg-slate-300 dark:bg-neutral-700" />
        <div role="progressbar" aria-label="Credits earned" aria-valuenow={Math.round(Math.min(100, (done / total) * 100))} aria-valuemin={0} aria-valuemax={100} aria-valuetext={`${done} of ${total}`} className="journey-done absolute -left-[4.25rem] top-[3.375rem] sm:-left-[6.25rem] h-1.5 rounded-full bg-burgundy dark:bg-[#e0687f]" style={{ '--here': `${here}%` }} />
        <ol aria-label="Your terms">
          {stops.map(({ key }, i) => {
            const over = i < passed;
            const [season, year] = termName(key).split(' ');
            const newYear = i !== 1 && (i === 0 || yearOf(stops[i - 1].key) !== yearOf(key)) && (yearOf(key) - yearOf(stops[0].key)) % every === 0;
            return (
              <li key={key} className="absolute top-8 -translate-x-1/2" style={{ left: `${at(i)}%`, width: `${Math.min(12, gap)}%` }}>
                <button type="button" aria-label={`Go to ${termName(key)}${over ? ', finished' : ''}`} title={termName(key)} onClick={() => visit(key)} className="group flex h-20 w-full flex-col items-center rounded-lg pt-[0.9375rem] outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy">
                  <span className={`grid shrink-0 place-items-center rounded-full transition-[transform,border-color,background-color] group-hover:scale-125 ${crowded ? 'my-1 h-3 w-3 border-[3px]' : 'h-5 w-5 border-4'} ${over ? 'border-burgundy bg-burgundy text-white dark:border-[#e0687f] dark:bg-[#e0687f] dark:text-black' : 'border-slate-500 bg-white group-hover:border-burgundy dark:border-neutral-400 dark:bg-black dark:group-hover:border-[#e0687f]'}`}>{over && !crowded && <Check size={13} strokeWidth={4} aria-hidden />}</span>
                  <span className={`mt-2 hidden whitespace-nowrap text-center text-sm leading-tight group-hover:text-burgundy dark:group-hover:text-rose-300 ${crowded ? '' : 'lg:block'}`}><span className="block font-bold">{season}</span><span className="tabular-nums">{year}</span></span>
                  {newYear && <span className={`mt-2 text-xs font-semibold tabular-nums ${muted} ${crowded ? '' : 'lg:hidden'}`}>{year}</span>}
                </button>
              </li>
            );
          })}
        </ol>
        {/* The metro */}
        <svg viewBox="0 0 92 40" aria-hidden className="journey-train pointer-events-none absolute top-[1.875rem] w-[3.875rem] -translate-x-full sm:top-[1.125rem] sm:w-[5.75rem]" style={{ left: `${here}%` }}>
          <path d="M3 9q0-5 5-5h60q13 0 18 14l3 9q1 6-5 6H8q-5 0-5-5z" className="fill-burgundy dark:fill-[#e0687f]" />
          <path d="M3 25h85l1 3q0 5-5 5H8q-5 0-5-5z" fill="#5e1524" />
          <path d="M68 9h1q8 0 11 9l1 3H68z" fill="#d6e6f2" />
          {[9, 25, 53].map((x) => <rect key={x} x={x} y="9" width="11" height="11" rx="2" fill="#fff3d1" />)}
          <path d="M40 8h9v21h-9zM44.500 8v21" fill="#a62c45" stroke="#5e1524" strokeWidth="1.500" />
          <circle cx="84" cy="27" r="2.200" fill="#ffd766" />
          {[17, 29, 60, 72].map((x) => <circle key={x} cx={x} cy="34" r="4" className="fill-slate-700 dark:fill-neutral-500" />)}
        </svg>
        {/* The last station */}
        <svg viewBox="0 0 56 48" aria-hidden className="absolute left-full top-6 w-12 translate-x-[0.35rem] sm:w-14">
          <path d="M14 22v13q14 9 28 0V22" className="fill-[#7a1d2f]" /><path d="M28 6 54 18 28 30 2 18Z" className="fill-burgundy dark:fill-[#c2405a]" /><path d="M28 18 47 22v14" fill="none" stroke="#e8b13c" strokeWidth="2.500" strokeLinecap="round" /><circle cx="47" cy="38" r="3.500" fill="#e8b13c" />
        </svg>
      </div>
      <style>{`
        .journey-done { width: calc(var(--here) + 4.25rem); }
        @media (min-width: 640px) { .journey-done { width: calc(var(--here) + 6.25rem); } }
        @media (prefers-reduced-motion: no-preference) {
          .journey-done { transition: width 900ms cubic-bezier(.3,.7,.2,1); animation: journey-done 1.400s cubic-bezier(.2,.7,.2,1); }
          .journey-train { transition: left 900ms cubic-bezier(.3,.7,.2,1); animation: journey-train 1.400s cubic-bezier(.2,.7,.2,1); }
        }
        @keyframes journey-done { from { width: 0; } }
        @keyframes journey-train { from { left: 0; opacity: 0; } 30% { opacity: 1; } }
      `}</style>
    </div>
  );
}
