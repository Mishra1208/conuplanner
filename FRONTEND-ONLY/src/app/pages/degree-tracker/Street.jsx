import { scatter } from '@/lib/scatter.mjs';

const GROUND = 340;
const line = 'stroke-slate-400 dark:stroke-neutral-600';

function Windows({ x, y, columns, rows, dx, dy, w, h, on, seed }) {
    return Array.from({ length: columns * rows }, (_, i) => (
        <rect key={i} x={x + (i % columns) * dx} y={y + Math.floor(i / columns) * dy} width={w} height={h} rx="1.500" style={{ transitionDelay: on ? `${(rows - Math.floor(i / columns)) * 45 + (i % columns) * 12}ms` : '0ms' }}
            className={`street-window ${on && scatter(i + seed) % 5 > 0 ? 'fill-[#f0c14b]' : 'fill-[#dbe6f1] dark:fill-[#1b2a3a]'}`} />
    ));
}
const Door = ({ x, on }) => <g><path d={`M${x} ${GROUND}v-34h36v34Z`} className={`street-window ${on ? 'fill-[#f0c14b]' : 'fill-slate-300 dark:fill-neutral-700'}`} /><path d={`M${x + 18} ${GROUND}v-34`} strokeWidth="2" className={line} /></g>;
const Tree = ({ x, size = 1 }) => <g transform={`translate(${x} ${GROUND}) scale(${size})`}><path d="M0 0V-36M0-16l9-9" fill="none" strokeWidth="3" className={line} /><circle cy="-48" r="22" className="fill-[#d5e6db] dark:fill-[#1c3a28]" /></g>;
const Sign = ({ x, y, on, children }) => <g><rect x={x - 27} y={y - 17} width="54" height="34" rx="6" className={`street-window ${on ? 'fill-burgundy' : 'fill-slate-500 dark:fill-neutral-600'}`} /><text x={x} y={y + 7.500} textAnchor="middle" fontSize="21" fontWeight="800" fill="#fff">{children}</text></g>;

/** Guy Street, with the homes of the two schools. The picked one lights up and the student walks there. Only for show: the buttons around it do the work. */
export default function Street({ at }) {
    const gina = at === 'gina';
    const jmsb = at === 'jmsb';
    return (
        <svg aria-hidden viewBox="0 0 1000 380" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" className="block w-full">
            <g className={line}>
                <path d="M0 340V236h64v104M936 340V214h64v126M452 340V250h34v-22h44v112" className="fill-slate-50 dark:fill-neutral-900" />
                {/* EV: two glass towers with an atrium between them */}
                <path d="M98 340V104h132v236Z" className="fill-white dark:fill-neutral-950" />
                <path d="M230 340V64h142v276Z" className="fill-white dark:fill-neutral-950" />
                <path d="M372 340V196h50v144Z" className="fill-slate-50 dark:fill-neutral-900" />
                <path d="M118 104V88h46v16M262 64V44h62v20" className="fill-slate-100 dark:fill-neutral-900" fill="none" />
            </g>
            <Windows x={108} y={116} columns={7} rows={10} dx={16.600} dy={18.500} w={12} h={13} on={gina} seed={3} />
            <Windows x={240} y={104} columns={7} rows={11} dx={18} dy={17.800} w={13.500} h={12.500} on={gina} seed={40} />
            <Windows x={381} y={208} columns={2} rows={5} dx={18} dy={18.500} w={13} h={13} on={gina} seed={9} />
            <Sign x={301} y={84} on={gina}>EV</Sign>
            <Door x={212} on={gina} />
            {/* MB: one tall block with its glass corner */}
            <g className={line}>
                <path d="M578 340V74l40-26h196v292Z" className="fill-white dark:fill-neutral-950" />
                <path d="M814 340V120h92v220Z" className="fill-slate-50 dark:fill-neutral-900" />
                <path d="M578 74l40-26v292h-40Z" className="fill-[#e5edf6] dark:fill-[#12202f]" />
                {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M578 ${94 + i * 19}l40-14`} strokeWidth="1.500" />)}
            </g>
            <Windows x={630} y={102} columns={9} rows={11} dx={20} dy={17.800} w={14.500} h={12.500} on={jmsb} seed={71} />
            <Windows x={825} y={134} columns={4} rows={9} dx={19} dy={18.500} w={14} h={13} on={jmsb} seed={17} />
            <Sign x={716} y={75} on={jmsb}>MB</Sign>
            <Door x={698} on={jmsb} />
            <Tree x={76} size={0.9} /><Tree x={440} /><Tree x={556} size={0.85} /><Tree x={926} size={1.05} />
            <path d="M0 340h1000" strokeWidth="4" className={line} />
            <path d="M20 366h960" strokeWidth="4" strokeDasharray="34 26" className="stroke-slate-300 dark:stroke-neutral-700" />
            {/* The student, already in a graduation cap */}
            <g key={at} style={{ '--from': gina ? '300px' : '-280px', transform: `translateX(${gina ? 270 : jmsb ? 756 : 498}px)` }} className="street-student">
                <g className="street-bob">
                    <path d="M-5 318v20M5 318v20" strokeWidth="6" className="stroke-slate-700 dark:stroke-slate-300" />
                    <path d="M-12 321v-15q0-12 12-12t12 12v15Z" className="fill-burgundy dark:fill-[#e0687f]" />
                    <circle cy="284" r="10" fill="#c68c5f" /><path d="M-18 276l18-8 18 8-18 8Z" className="fill-slate-900 dark:fill-white" /><path d="M14 277v11" strokeWidth="2" stroke="#e0a422" /><circle cx="14" cy="290" r="2.500" fill="#e0a422" />
                </g>
            </g>
            <style>{`
                @media (prefers-reduced-motion: no-preference) {
                    .street-window { transition: fill 260ms; }
                    .street-student { animation: street-walk 1.3s cubic-bezier(.4,.1,.3,1); }
                    .street-bob { animation: street-bob 220ms ease-in-out 6 alternate; }
                }
                @keyframes street-walk { from { translate: var(--from) 0; } }
                @keyframes street-bob { to { transform: translateY(-5px); } }
            `}</style>
        </svg>
    );
}
