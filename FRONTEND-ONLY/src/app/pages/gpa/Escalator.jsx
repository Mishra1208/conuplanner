import { BEST } from '@/lib/gpa.mjs';

const FROM = [96, 292];
const TO = [676, 74];
const place = (gpa) => { const t = Math.min(1, Math.max(0, gpa / BEST)); return [FROM[0] + (TO[0] - FROM[0]) * t, FROM[1] + (TO[1] - FROM[1]) * t]; };
const FLOORS = [['D', 1], ['C', 2], ['B', 3], ['A', 4]];
const STEPS = 26;
const dx = (TO[0] - FROM[0]) / STEPS;
const dy = (TO[1] - FROM[1]) / STEPS;
const steps = `M${FROM[0] - dx} ${FROM[1] - dy}${`v${dy.toFixed(3)}h${dx.toFixed(3)}`.repeat(STEPS + 1)}`;

/** The escalators of the Hall Building. The higher the average, the higher you ride. */
export default function Escalator({ gpa, goal }) {
    const [x, y] = place(gpa ?? 0);
    const flag = goal ? place(goal) : null;
    const side = flag && x > flag[0] - 12 ? -1 : 1; // the flag flies away from the rider
    return (
        <svg role="img" aria-label={gpa === null ? 'You stand at the bottom of the escalator. Add a grade to go up.' : `You ride the escalator up to ${gpa.toFixed(2)} out of 4.30.`} viewBox="0 -28 760 388" className="escalator w-full" strokeLinecap="round" strokeLinejoin="round">
            <defs><clipPath id="ride"><path d={`M${FROM[0]} 0H${TO[0]}V360H${FROM[0]}Z`} /></clipPath></defs>
            {/* The floors */}
            {FLOORS.map(([letter, points]) => {
                const [fx, fy] = place(points);
                return <g key={letter}><path d={`M${fx + 34} ${fy + 34}H748`} strokeWidth="2" strokeDasharray="2 9" className="stroke-slate-300 dark:stroke-neutral-700" /><text x="746" y={fy + 25} textAnchor="end" fontSize="24" fontWeight="800" className={gpa !== null && gpa >= points - 1e-9 ? 'fill-burgundy dark:fill-[#e0687f]' : 'fill-slate-400 dark:fill-neutral-500'}>{letter}</text></g>;
            })}
            {/* The machine */}
            <path d={`M24 ${FROM[1] + 8}H${FROM[0]}L${TO[0]} ${TO[1] + 8}H704V${TO[1] + 40}H${TO[0] + 12}L${FROM[0] + 12} ${FROM[1] + 46}H24Z`} className="fill-slate-200 dark:fill-neutral-800" />
            <g clipPath="url(#ride)"><path d={steps} fill="none" strokeWidth="3" className="escalator-steps stroke-slate-500 dark:stroke-neutral-500" /></g>
            <path d={`M24 ${FROM[1] + 8}H${FROM[0]}M${TO[0]} ${TO[1] + 8}H704`} strokeWidth="4" className="stroke-slate-500 dark:stroke-neutral-500" />
            {/* The part you have climbed */}
            <path d={`M${FROM[0]} ${FROM[1] + 26}L${TO[0]} ${TO[1] + 26}`} pathLength="100" strokeWidth="9" strokeDasharray={`${gpa === null ? 0 : (Math.min(gpa, BEST) / BEST) * 100} 200`} className={`escalator-climb stroke-burgundy dark:stroke-[#e0687f] ${gpa ? '' : 'opacity-0'}`} />
            {flag && <g style={{ transform: `translate(${flag[0]}px, ${flag[1]}px)` }} className="escalator-go"><path d="M0 0V-66" strokeWidth="4" className="stroke-slate-900 dark:stroke-white" /><path d="M2-65h38l-9 11 9 11H2Z" transform={`scale(${side} 1)`} fill="#e0a422" /><text x={side > 0 ? 8 : -28} y="-49" fontSize="13" fontWeight="800" fill="#3b2702">{goal.toFixed(1)}</text></g>}
            {/* You */}
            <g style={{ transform: `translate(${x}px, ${y}px)` }} className="escalator-go">
                <path d="M-7-26v24M7-26v24" strokeWidth="9" className="stroke-slate-700 dark:stroke-slate-400" />
                <rect x="-26" y="-60" width="15" height="29" rx="6" fill="#e0a422" />
                <path d="M-15-44q0-18 15-18t15 18v20h-30Z" className="fill-burgundy dark:fill-[#e0687f]" />
                <path d="M12-50l14 9" strokeWidth="7" className="stroke-burgundy dark:stroke-[#e0687f]" />
                <circle cy="-76" r="13" fill="#c68c5f" /><path d="M-14-78q1-16 15-16 13 0 13 13-8 1-13-4-5 6-15 7Z" fill="#1f1a17" />
                <circle cx="5" cy="-76" r="1.600" fill="#1f1a17" /><path d="M3-70q4 3 7 0" fill="none" stroke="#1f1a17" strokeWidth="1.600" />
            </g>
            <style>{`
                @media (prefers-reduced-motion: no-preference) {
                    .escalator-go { transition: transform 900ms cubic-bezier(.4,.1,.2,1); }
                    .escalator-climb { transition: stroke-dasharray 900ms cubic-bezier(.4,.1,.2,1); }
                    .escalator-steps { animation: escalator-steps 1.1s linear infinite; }
                }
                @keyframes escalator-steps { to { transform: translate(${dx}px, ${dy}px); } }
            `}</style>
        </svg>
    );
}
