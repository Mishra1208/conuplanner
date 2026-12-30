import { pixelText } from '@/lib/pixelText.mjs';
import { scatter } from '@/lib/scatter.mjs';

const GROUND = 292;
const HALL = { x: 338, y: 78, columns: 30, rows: 9 };
const line = 'stroke-slate-400 dark:stroke-neutral-600';
const paper = 'fill-white dark:fill-neutral-950';

/** A grid of windows. Each one lights up under the pointer, and a few are on by themselves, unless `lit` says exactly which ones are. */
function Windows({ x, y, columns, rows, dx, dy, w, h, every, lit }) {
    return Array.from({ length: columns * rows }, (_, i) => {
        const pick = scatter(i) % every;
        const kind = lit ? (lit.has(i) ? 'window-on' : '') : pick === 0 ? 'window-on' : pick === 1 ? 'window-blink' : pick < 5 ? 'window-night' : '';
        return <rect key={i} x={x + (i % columns) * dx} y={y + Math.floor(i / columns) * dy} width={w} height={h} rx="1" style={kind === 'window-blink' ? { animationDelay: `${-((i * 1.7) % 9)}s` } : undefined} className={`window ${kind}`} />;
    });
}

const Tree = ({ x, size = 1, delay = 0 }) => (
    <g transform={`translate(${x} ${GROUND}) scale(${size})`}>
        <path d="M0 0V-34M0-16l9-9M0-22l-8-8" fill="none" strokeWidth="2.5" className={line} />
        <circle cy="-46" r="21" style={{ animationDelay: `${delay}s` }} className="tree fill-[#d5e6db] dark:fill-[#1c3a28]" />
    </g>
);
const Lamp = ({ x }) => <g><path d={`M${x} ${GROUND}v-62q0-8 8-8h12`} fill="none" strokeWidth="2.5" className={line} /><path d={`M${x + 14} ${GROUND - 70}h14l-3 5h-8Z`} className="lamp" /></g>;

/** Concordia's Hall Building on its street, with a message in its windows. It is only for show, so screen readers skip it. */
export default function HallScene({ message }) {
    const lit = message ? pixelText(message, HALL.columns, HALL.rows) : null;
    const width = HALL.columns * 17 + 14;
    return (
        <div aria-hidden className="mx-auto max-w-[96rem] overflow-hidden" style={{ maskImage: 'linear-gradient(90deg, transparent, #000 9%, #000 91%, transparent)' }}>
            <svg data-message={message ? '' : undefined} viewBox="0 0 1200 310" className="hall relative left-1/2 block w-full min-w-[44rem] max-w-none -translate-x-1/2" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
                <g className={line}>
                    {/* Behind */}
                    <path d="M160 292V142h84v150M880 292V104h92v188M1030 292V168h78v124" className="fill-slate-50 dark:fill-neutral-900" />
                    {/* The brick building next door */}
                    <path d="M218 292V166h112v126Z" className="fill-[#f7e8eb] dark:fill-[#32131b]" />
                    <path d="M212 166h124v-9H212Z" className="fill-[#efd3d9] dark:fill-[#4a1a26]" />
                    {/* The frame that holds the heading up, like a rooftop sign */}
                    <path d={`M404 4H796${Array.from({ length: 8 }, (_, i) => `M${411 + i * 54} 4V34${i < 7 ? `L${465 + i * 54} 4` : ''}`).join('')}`} fill="none" strokeWidth="2" />
                    {/* Hall: roof, body, open ground floor */}
                    <path d={`M${HALL.x + 34} ${HALL.y}V34h${width - 68}v${HALL.y - 34}`} className="fill-slate-100 dark:fill-neutral-900" />
                    <path d={Array.from({ length: 36 }, (_, i) => `M${HALL.x + 48 + i * 12.200} 42V${HALL.y}`).join('')} strokeWidth="1" className="stroke-slate-300 dark:stroke-neutral-700" />
                    <path d={`M${HALL.x} ${HALL.y}h${width}v184h-${width}Z`} className={paper} />
                    <path d={`${Array.from({ length: 10 }, (_, i) => `M${HALL.x + 12 + (i * (width - 24)) / 9} 262v30`).join('')}`} strokeWidth="4" />
                    {/* The glass building */}
                    <path d="M894 292V132h128v160Z" className="fill-[#e5edf6] dark:fill-[#12202f]" />
                </g>
                <Windows x={HALL.x + 10} y={HALL.y + 10} columns={HALL.columns} rows={HALL.rows} dx={17} dy={19.500} w={11} h={13} every={17} lit={lit} />
                <Windows x={230} y={178} columns={5} rows={4} dx={19} dy={26} w={12} h={16} every={13} />
                <Windows x={902} y={141} columns={7} rows={6} dx={16.500} dy={23} w={13} h={18} every={13} />
                <rect x="562" y="268" width="76" height="24" className="fill-burgundy" />
                <text x="600" y="284" textAnchor="middle" fontSize="12" fontWeight="800" className="fill-white">HALL</text>

                <Tree x={120} size={1.15} /><Tree x={188} size={0.9} delay={-2} /><Tree x={878} size={0.8} delay={-3} /><Tree x={1052} size={1.2} delay={-1} /><Tree x={1120} size={0.85} delay={-4} />
                <Lamp x={296} /><Lamp x={842} />
                <path d={`M0 ${GROUND}H1200`} strokeWidth="2" className={line} />
                {/* The shuttle bus */}
                <g className="bus">
                    <rect y="248" width="118" height="46" rx="8" strokeWidth="2" className={`${paper} ${line}`} />
                    <path d="M1 276h116v10a8 8 0 0 1-8 8H9a8 8 0 0 1-8-8Z" className="fill-burgundy" />
                    {[8, 30, 52, 74].map((x) => <rect key={x} x={x} y="254" width="18" height="15" rx="2" className="fill-[#dbe6f1] dark:fill-[#f4d58d]" />)}
                    <path d="M97 254h13a6 6 0 0 1 6 6v11H97Z" className="fill-[#dbe6f1] dark:fill-[#f4d58d]" />
                    <text x="59" y="287" textAnchor="middle" fontSize="9.5" fontWeight="800" letterSpacing="0.8" className="fill-white">SHUTTLE</text>
                    {[26, 92].map((x) => <g key={x}><circle cx={x} cy="295" r="9" className="fill-slate-800 dark:fill-neutral-500" /><circle cx={x} cy="295" r="3.500" className="fill-white dark:fill-neutral-900" /></g>)}
                </g>
            </svg>
            <style>{`
                .hall { --off: #dfe5ec; --on: #f3c55b; --lamp: #94a3b8; }
                [data-theme="dark"] .hall { --off: #262626; --on: #f4c95d; --lamp: #f4c95d; }
                .window { fill: var(--off); transition: fill 1.8s ease-out; }
                .window-on, [data-theme="dark"] .window-night, .window:hover { fill: var(--on); }
                .hall[data-message] .window { transition-duration: 350ms; }
                .hall .window:hover { transition-duration: 0s; }
                .lamp { fill: var(--lamp); transition: fill 600ms; }
                .bus { transform: translateX(1010px); }
                .tree { transform-box: fill-box; transform-origin: 50% 100%; }
                @media (prefers-reduced-motion: no-preference) {
                    .window-blink:not(:hover) { animation: window-blink 9s steps(1) infinite; }
                    .bus { animation: bus 17s linear infinite; }
                    .tree { animation: tree 5s ease-in-out infinite alternate; }
                    .hero-word { animation: hero-word 800ms linear backwards; }
                }
                @keyframes window-blink { 0% { fill: var(--on); } 45% { fill: var(--off); } }
                @keyframes bus { from { transform: translateX(-160px); } 36%, 44% { transform: translateX(400px); } to { transform: translateX(1240px); } }
                @keyframes tree { from { transform: rotate(-2deg); } to { transform: rotate(2deg); } }
                @keyframes hero-word { 0%, 25% { opacity: .08; } 32%, 48% { opacity: .75; } 54%, 70% { opacity: .25; } 78% { opacity: 1; } }
            `}</style>
        </div>
    );
}
