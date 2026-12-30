'use client';
import { Trophy } from 'lucide-react';
import { muted } from '../degree-tracker/pathfinder/ui';

const PAPER = ['#912338', '#2f6fa8', '#2f8a5b', '#e0a422', '#7a5aa6'];
// Where each piece of confetti flies: always the same, so the page looks alike on the server and in the browser.
const PIECES = Array.from({ length: 34 }, (_, i) => {
    const angle = (i / 34) * Math.PI * 2 + (i % 3) * 0.2;
    const far = 62 + ((i * 37) % 80);
    return { x: Math.round(Math.cos(angle) * far * 1.5), y: Math.round(Math.sin(angle) * far * 0.7 - 34), turn: 200 + ((i * 83) % 400), colour: PAPER[i % PAPER.length], round: i % 4 === 0 };
});

/** A chequered flag. Each column of the cloth moves a little after the one before it, which makes the wave. */
function Flag({ flip }) {
    return (
        <svg aria-hidden viewBox="0 0 62 66" className={`finish-flag h-[3.6rem] w-auto shrink-0 overflow-visible sm:h-[4.2rem] ${flip ? 'finish-left' : ''}`}>
            <path d="M5 4v60" strokeWidth="3.500" strokeLinecap="round" className="stroke-slate-900 dark:stroke-white" />
            <circle cx="5" cy="4" r="3.500" fill="#e0a422" />
            {Array.from({ length: 7 }, (_, col) => (
                <g key={col} className="finish-cloth" style={{ animationDelay: `${col * 110 - 1600}ms`, '--rise': `${(col + 1) * -0.55}px` }}>
                    {Array.from({ length: 4 }, (_, row) => <rect key={row} x={7 + col * 7} y={8 + row * 7} width="7.200" height="7.200" className={(col + row) % 2 ? 'fill-slate-200 dark:fill-neutral-600' : 'fill-slate-900 dark:fill-white'} />)}
                </g>
            ))}
        </svg>
    );
}

/** The end of the line. `won` = every course that comes first is passed. `ride` = a train is on its way, so the party waits for it. */
export default function Finish({ code, title, facts, won, wonText, ride }) {
    return (
        <div className="finish flex flex-col items-center text-center" style={{ '--wait': won || !ride ? '0ms' : '2700ms' }}>
            <span key={`${won}`} className="relative">
                <span className={`finish-cup relative z-10 grid h-14 w-14 place-items-center rounded-full border-4 text-white ${won ? 'border-[#f4cf6a] bg-[#b87a12]' : 'border-burgundy bg-burgundy'}`}><Trophy size={26} strokeWidth={2.2} aria-hidden /></span>
                {(won || ride) && PIECES.map((p, i) => <span key={i} aria-hidden className={`finish-paper absolute left-1/2 top-1/2 ${p.round ? 'h-2 w-2 rounded-full' : 'h-2.5 w-1.5 rounded-[1px]'} ${won || i % 2 ? '' : 'hidden'}`} style={{ backgroundColor: p.colour, '--x': `${p.x}px`, '--y': `${p.y}px`, '--turn': `${p.turn}deg` }} />)}
            </span>
            <div className="mt-2 flex items-end justify-center gap-3 sm:gap-5">
                <Flag flip />
                <p className="pb-1 text-3xl font-extrabold leading-none tracking-[-0.03em] sm:text-4xl">{code}</p>
                <Flag />
            </div>
            <p className="mt-2.5 max-w-xs text-balance font-bold leading-snug text-burgundy dark:text-[#e0687f]">{title}</p>
            <p className={`mt-0.5 text-sm ${muted}`}>{facts}</p>
            {won && <p role="status" className="finish-won mt-3 rounded-full bg-[#f8e3a6] px-4 py-1.5 text-sm font-extrabold text-[#4d3203]">{wonText}</p>}
            <style>{`
                .finish-left { transform: scaleX(-1); }
                .finish-paper { opacity: 0; }
                @media (prefers-reduced-motion: no-preference) {
                    .finish-cloth { animation: finish-wave 1.6s ease-in-out infinite alternate; }
                    .finish-cup { animation: finish-cup 620ms cubic-bezier(.2,.9,.3,1.5) var(--wait); }
                    .finish-paper { animation: finish-paper 1.7s cubic-bezier(.12,.7,.3,1) var(--wait) 1; }
                    .finish-won { animation: finish-won 420ms cubic-bezier(.2,.9,.3,1.4) 180ms backwards; }
                }
                @keyframes finish-wave { from { transform: translateY(calc(var(--rise) * -1)); } to { transform: translateY(var(--rise)); } }
                @keyframes finish-cup { 40% { transform: scale(1.28) rotate(-9deg); } 70% { transform: scale(.96) rotate(5deg); } }
                @keyframes finish-paper { 0% { opacity: 1; transform: translate(-50%, -50%); } 60% { opacity: 1; } 100% { opacity: 0; transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y) + 56px)) rotate(var(--turn)); } }
                @keyframes finish-won { from { opacity: 0; transform: translateY(8px) scale(.8); } }
            `}</style>
        </div>
    );
}
