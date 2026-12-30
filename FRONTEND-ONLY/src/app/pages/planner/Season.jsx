import { scatter } from '@/lib/scatter.mjs';

const line = 'stroke-slate-400 dark:stroke-neutral-600';
const SKY = { Fall: 'fill-[#fbf3e2] dark:fill-[#17140d]', Winter: 'fill-[#eaf1f9] dark:fill-[#0f1622]', Summer: 'fill-[#e4f1fb] dark:fill-[#0d1720]' };
const GROUND = { Fall: 'fill-[#efe2c4] dark:fill-[#2a2415]', Winter: 'fill-white dark:fill-[#273142]', Summer: 'fill-[#d5e6db] dark:fill-[#16291d]' };
const CROWN = { Fall: 'fill-[#eebf6a] dark:fill-[#7a5a1e]', Summer: 'fill-[#b9dac5] dark:fill-[#1f4a30]' };

function Tree({ x, y, size, season }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${size})`}>
            <path d={season === 'Winter' ? 'M0 0V-58M0-20l13-14M0-28l-13-14M0-42l9-10M0-46l-8-9' : 'M0 0V-36M0-16l9-9M0-22l-8-8'} fill="none" strokeWidth="2.5" className={line} />
            {season !== 'Winter' && <circle cy="-48" r="22" className={`season-tree ${CROWN[season]}`} />}
        </g>
    );
}

/** The view from the window of a term. It is only for show. */
export default function Season({ season }) {
    return (
        <svg aria-hidden viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5">
            <rect width="360" height="200" className={SKY[season]} />
            {season === 'Summer' && <g><circle cx="288" cy="46" r="19" className="fill-[#f5c451] dark:fill-[#e8e3cf]" /><g className="season-sun stroke-[#f5c451] dark:opacity-0" strokeWidth="3">{Array.from({ length: 8 }, (_, i) => <path key={i} d="M288 18v-7" transform={`rotate(${i * 45} 288 46)`} />)}</g></g>}
            {season !== 'Summer' && <circle cx="292" cy="44" r="15" className={season === 'Fall' ? 'fill-[#f0cf8e] dark:fill-[#e8e3cf]' : 'fill-white dark:fill-[#dfe6ef]'} />}
            {/* The Hall Building, far off */}
            <g className={line}>
                <path d="M128 112V66h104v46" className="fill-white dark:fill-neutral-900" /><path d="M140 66V55h80v11" className="fill-slate-100 dark:fill-neutral-800" />
            </g>
            {Array.from({ length: 36 }, (_, i) => <rect key={i} x={135 + (i % 9) * 10.300} y={73 + Math.floor(i / 9) * 9.500} width="6.500" height="5.500" className={scatter(i) % 4 === 0 ? 'fill-[#f5c451]' : 'fill-slate-200 dark:fill-neutral-700'} />)}
            <path d="M0 116q90-14 180-6t180-2v92H0Z" className={GROUND[season]} />
            <Tree x={52} y={124} size={1.1} season={season} /><Tree x={98} y={116} size={0.75} season={season} /><Tree x={268} y={118} size={0.85} season={season} /><Tree x={320} y={126} size={1.15} season={season} />
            {season === 'Winter' && Array.from({ length: 26 }, (_, i) => <circle key={i} cx={(scatter(i) * 37) % 360} cy="-6" r={1.5 + (i % 3) * 0.7} className="season-snow fill-white stroke-slate-300 dark:stroke-none" strokeWidth=".8" style={{ '--d': `${-((i * 1.9) % 11)}s`, '--y': `${20 + ((i * 47) % 150)}px` }} />)}
            {season === 'Fall' && Array.from({ length: 9 }, (_, i) => <ellipse key={i} cx={[42, 62, 96, 262, 274, 312, 330, 104, 48][i]} cy="78" rx="3.600" ry="2.200" className={`season-fall ${i % 2 ? 'fill-[#d99a3d]' : 'fill-[#c9713a]'}`} style={{ '--d': `${-((i * 2.3) % 9)}s`, '--y': `${36 + (i % 4) * 5}px` }} />)}
        </svg>
    );
}
