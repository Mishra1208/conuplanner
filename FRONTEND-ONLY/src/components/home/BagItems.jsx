import Face from '@/components/clara/Face';

// The things in the bag, one for each tool. Parts with a class starting with "do-" move when you point at the item.
const line = { stroke: 'currentColor', strokeWidth: 2.4, strokeLinecap: 'round', strokeLinejoin: 'round' };
const RED = '#912338';
const GOLD = '#e8b13c';
const PAPER = '#fffaf0';
const PINK = '#f3d3d8';
const BLUE = '#bcd3e6';
const GREEN = '#4d9a6c';
const star = 'm0-5 1.500 3.200 3.500.4-2.600 2.400.7 3.500L0 2.800l-3.100 1.700.7-3.500L-5-1.400l3.500-.4z';

const ART = {
    '/pages/seat-finder': <>
        <path d="M30 60v24M66 60v24M30 74h36" {...line} fill="none" />
        <path d="M30 20q0-8 8-8h20q8 0 8 8v30H30z" fill={RED} /><rect x="24" y="50" width="48" height="12" rx="5" fill="#7a1d2f" />
        <g className="do-pop"><circle cx="70" cy="22" r="13" fill={GREEN} /><path d="m64 22 4.500 4.500L77 18" fill="none" stroke="#fff" strokeWidth="3.200" strokeLinecap="round" strokeLinejoin="round" /></g>
    </>,
    '/pages/courses': <>
        <rect x="14" y="66" width="66" height="17" rx="3" fill={BLUE} /><path d="M24 66v17" stroke="#8fb0cb" strokeWidth="4" />
        <rect x="20" y="48" width="62" height="17" rx="3" fill={GOLD} /><path d="M72 48v17" stroke="#c98f1b" strokeWidth="4" />
        <g className="do-slide"><rect x="16" y="30" width="60" height="17" rx="3" fill={RED} /><path d="M26 30v17" stroke="#7a1d2f" strokeWidth="4" /><path d="M38 38.500h26" stroke="#fff" strokeWidth="3" strokeLinecap="round" /></g>
    </>,
    '/pages/tree': <>
        <path className="do-draw" pathLength="1" d="M48 26v14M48 40C48 54 22 48 22 64M48 40C48 54 74 48 74 64M48 40v24" {...line} fill="none" />
        <circle cx="48" cy="20" r="11" fill={RED} /><g className="do-pop"><circle cx="22" cy="72" r="9.500" fill={GOLD} /><circle cx="48" cy="72" r="9.500" fill={GREEN} /><circle cx="74" cy="72" r="9.500" fill="#7ba3c4" /></g>
    </>,
    '/pages/professor-comparison': [[0, RED, 8], [1, '#3f6f95', 48]].map(([i, colour, x]) => (
        <g key={i} className={i ? 'do-down' : 'do-up'}>
            <path d={`M${x + 5} 30l2-13 9 6h8l9-6 2 13v22a15 17 0 0 1-30 0z`} fill={i ? '#c9a57b' : '#a9794d'} />
            <path d={`M${x + 5} 62q15 9 30 0v14q0 6-6 6h-18q-6 0-6-6z`} fill={colour} />
            <circle cx={x + 13} cy="35" r="7.500" fill="#fff" /><circle cx={x + 27} cy="35" r="7.500" fill="#fff" /><circle cx={x + 13.500} cy="36" r="3.200" fill="#2a1a14" /><circle cx={x + 26.500} cy="36" r="3.200" fill="#2a1a14" />
            <path d={`M${x + 17} 44h6l-3 6z`} fill={GOLD} />
        </g>
    )),
    '/pages/degree-tracker': <>
        <path d="m12 26 24-8 24 8 24-8v52l-24 8-24-8-24 8z" fill={PAPER} stroke="currentColor" strokeWidth="2.400" strokeLinejoin="round" /><path d="M36 18v52M60 26v52" stroke={BLUE} strokeWidth="2.400" />
        <path className="do-draw" pathLength="1" d="M20 66c10-2 8-18 18-18s8 14 18 12 8-14 14-18" fill="none" stroke={RED} strokeWidth="3.200" strokeLinecap="round" />
        <g className="do-hop"><path d="M71 44c-7-9-11-13-11-19a11 11 0 0 1 22 0c0 6-4 10-11 19z" fill={RED} /><circle cx="71" cy="25" r="4.200" fill="#fff" /></g>
    </>,
    '/pages/planner': <>
        <rect x="20" y="14" width="58" height="70" rx="6" fill={PAPER} stroke="currentColor" strokeWidth="2.400" /><path d="M20 20q0-6 6-6h46q6 0 6 6v10H20z" fill={RED} />
        <path d="M32 9v11M49 9v11M66 9v11" {...line} />
        {[42, 56, 70].map((y, i) => <g key={y}><path d={`M46 ${y}h${22 - i * 5}`} stroke="#b9ad97" strokeWidth="3.600" strokeLinecap="round" /><path className="do-draw" pathLength="1" style={{ animationDelay: `${i * 0.13}s` }} d={`m29 ${y} 3.500 3.500 6-7`} fill="none" stroke={GREEN} strokeWidth="3.200" strokeLinecap="round" strokeLinejoin="round" /></g>)}
    </>,
    '/pages/gpa': <>
        <rect x="22" y="11" width="52" height="74" rx="8" fill="#334155" /><rect x="29" y="19" width="38" height="17" rx="3" fill="#cfe6d6" />
        <text x="63" y="32.500" textAnchor="end" fontSize="13" fontWeight="800" fill="#1f4a31">4.3</text>
        {Array.from({ length: 9 }, (_, i) => <rect key={i} className="do-press" style={{ animationDelay: `${(i * 4) % 9 * 0.06}s` }} x={29 + (i % 3) * 13.500} y={43 + Math.floor(i / 3) * 12.500} width="11" height="9.500" rx="2.500" fill={i === 8 ? RED : i % 3 === 2 ? GOLD : '#e2e8f0'} />)}
    </>,
    '/insights': <>
        <rect x="14" y="13" width="68" height="70" rx="6" fill={PAPER} stroke="currentColor" strokeWidth="2.400" /><path d="M23 73h50" stroke="#b9ad97" strokeWidth="2.400" strokeLinecap="round" />
        {[[25, 34, RED], [37, 45, GOLD], [49, 27, '#7ba3c4'], [61, 15, '#b9ad97']].map(([x, h, c], i) => <rect key={x} className="do-grow" style={{ animationDelay: `${i * 0.08}s` }} x={x} y={71 - h} width="9" height={h} rx="2" fill={c} />)}
    </>,
    '/pages/courses/descriptions': <>
        <rect x="12" y="40" width="72" height="42" rx="4" fill="#a8703f" /><rect x="22" y="22" width="52" height="30" rx="3" fill={PAPER} stroke="currentColor" strokeWidth="2" /><path d="M30 31h34M30 39h22" stroke="#b9ad97" strokeWidth="3" strokeLinecap="round" />
        <rect x="12" y="46" width="72" height="36" rx="4" fill="#c7935c" /><rect x="33" y="54" width="30" height="11" rx="2" fill={PAPER} /><rect x="42" y="70" width="12" height="4.500" rx="2.200" fill={GOLD} />
        <g className="do-look"><circle cx="68" cy="29" r="12" fill="#dcebf6" fillOpacity=".75" stroke="currentColor" strokeWidth="3.200" /><path d="m77 38 9 9" stroke={RED} strokeWidth="5.500" strokeLinecap="round" /></g>
    </>,
    clara: <foreignObject x="6" y="4" width="84" height="84"><Face className="do-tilt size-full" /></foreignObject>,
    extension: <>
        <rect x="9" y="17" width="78" height="62" rx="7" fill={PAPER} stroke="currentColor" strokeWidth="2.400" /><path d="M9 24q0-7 7-7h64q7 0 7 7v7H9z" fill="#94a3b8" />{[18, 26, 34].map((x, i) => <circle key={x} cx={x} cy="24" r="2.600" fill={[RED, GOLD, GREEN][i]} />)}
        <path d="M20 42h22M20 51h16M20 60h20" stroke="#d5cab6" strokeWidth="3.600" strokeLinecap="round" />
        <path className="do-drop" d="M50 45h8.500a5.500 5.500 0 1 1 9 0H76v8.500a5.500 5.500 0 1 0 0 9V71H50z" fill={RED} />
    </>,
    '/reviews': <>
        <path d="M18 16h60q8 0 8 8v32q0 8-8 8H46L30 80V64H18q-8 0-8-8V24q0-8 8-8z" fill={PINK} /><path d="M24 50h32" stroke={RED} strokeWidth="3.600" strokeLinecap="round" />
        {[24, 36, 48, 60, 72].map((x, i) => <g key={x} transform={`translate(${x} 34)`}><path className="do-pop" style={{ animationDelay: `${i * 0.09}s` }} d={star} fill={GOLD} stroke="#c98f1b" strokeWidth=".8" /></g>)}
    </>,
};

export default function BagItem({ id }) {
    const art = ART[id] ?? (id.startsWith('http') ? ART.extension : <><rect x="20" y="14" width="56" height="68" rx="6" fill={GOLD} /><path d="M32 34h32M32 46h22" stroke="#fff" strokeWidth="4" strokeLinecap="round" /></>);
    return <svg viewBox="0 0 96 92" aria-hidden className="h-24 w-[6.25rem] overflow-visible text-slate-500 sm:h-28 sm:w-[7.3rem]">{art}</svg>;
}
