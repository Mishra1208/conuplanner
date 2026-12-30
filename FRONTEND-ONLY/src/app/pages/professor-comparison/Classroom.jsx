const SHIRTS = ['#2f6fa8', '#b87a12', '#2f8a5b', '#7a5aa6', '#4f6b7c'];
const HAIR = ['#1f1a17', '#5b3a22', '#2b2b33', '#a8672a', '#111111'];
const SUITS = ['#912338', '#2f4f7c', '#3c6b52'];

/** A classroom seen from the back row. The rating is on the board, the books are the difficulty, and the raised hands are the students who would come again. */
export default function Classroom({ i, view, empty }) {
    const hands = view?.again == null ? 0 : Math.round(view.again / 10);
    const books = view?.difficulty ? Math.round(view.difficulty) : 0;
    return (
        <svg aria-hidden viewBox="0 0 320 250" strokeLinecap="round" strokeLinejoin="round" className="classroom block w-full">
            <path d="M0 0h320v190H0Z" className="fill-slate-100 dark:fill-neutral-900" />
            <path d="M0 190h320v60H0Z" className="fill-slate-200 dark:fill-neutral-800" />
            {/* The board */}
            <rect x="24" y="18" width="200" height="118" rx="5" fill="#24463a" stroke="#a8763e" strokeWidth="7" />
            <path d="M52 143h26M160 143h18" stroke="#fff" strokeWidth="4" className="opacity-90" />
            {empty ? <text x="124" y="99" textAnchor="middle" fontSize="64" fontWeight="800" fill="#fff" fillOpacity=".45">?</text> : (
                <g key={view.quality} className="chalk">
                    <text x="124" y="92" textAnchor="middle" fontSize="60" fontWeight="800" letterSpacing="-2" fill="#fff">{view.quality === null ? '–' : view.quality.toFixed(1)}</text>
                    {view.quality && <path d={`M74 109q${view.quality * 10} 7 ${view.quality * 20} 0`} pathLength="1" strokeDasharray="1" fill="none" stroke="#f0c14b" strokeWidth="5" className="chalk-line" />}
                </g>
            )}
            {/* The professor is an owl, so that nobody gets a made-up face */}
            {!empty && (
                <g className="teacher">
                    <path d="M256 122l-24-22" stroke={SUITS[i]} strokeWidth="11" /><path d="M232 100l-8-9" stroke="#f0c14b" strokeWidth="3.500" />
                    <path d="M250 176v-52q0-32 30-32t30 32v52Z" fill={SUITS[i]} />
                    <path d="M251 88l5 20h48l5-20q-10 8-18 7-11-3-22 0-8 1-18-7Z" fill={SUITS[i]} />
                    <path d="M264 176v-24q0-16 16-16t16 16v24Z" fill="#fff" fillOpacity=".92" />
                    <path d="M271 152l4 4 4-4M281 152l4 4 4-4M276 163l4 4 4-4" fill="none" stroke={SUITS[i]} strokeWidth="2.200" />
                    <circle cx="268" cy="114" r="12" fill="#fff" stroke="#1f1a17" strokeWidth="2.500" /><circle cx="292" cy="114" r="12" fill="#fff" stroke="#1f1a17" strokeWidth="2.500" />
                    <g className="owl-eyes"><circle cx="266" cy="114" r="5" fill="#1f1a17" /><circle cx="290" cy="114" r="5" fill="#1f1a17" /></g>
                    <path d="M276 122h8l-4 8Z" fill="#e0a422" />
                </g>
            )}
            <path d="M232 170h84v20h-84Z" fill="#a8763e" />
            {Array.from({ length: books }, (_, n) => <rect key={n} x={236 + (n % 2) * 3} y={162 - n * 8} width="30" height="8" rx="1.500" fill={['#912338', '#e0a422', '#2f6fa8', '#2f8a5b', '#7a5aa6'][n]} className="book" style={{ animationDelay: `${300 + n * 90}ms` }} />)}
            {/* The back row */}
            {Array.from({ length: 10 }, (_, n) => {
                const x = 19 + n * 31.300;
                const up = !empty && [4, 6, 2, 8, 0, 5, 9, 1, 7, 3].indexOf(n) < hands;
                return (
                    <g key={n} opacity={empty ? 0.35 : 1}>
                        <path d={`M${x + 8} 226L${x + 12} 186`} stroke={SHIRTS[n % 5]} strokeWidth="7" className="hand" style={{ transform: up ? 'none' : 'translateY(80px)', transitionDelay: `${n * 45}ms` }} />
                        <circle cx={x + 12} cy="183" r="4.500" fill={['#8d5a3b', '#f0c9a4', '#c68c5f'][n % 3]} className="hand" style={{ transform: up ? 'none' : 'translateY(80px)', transitionDelay: `${n * 45}ms` }} />
                        <path d={`M${x - 13} 250v-12q0-14 13-14t13 14v12Z`} fill={SHIRTS[n % 5]} />
                        <circle cx={x} cy="214" r="11" fill={HAIR[(n * 3) % 5]} />
                    </g>
                );
            })}
        </svg>
    );
}
