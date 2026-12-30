/** Clara: a small robot with a graduation cap. `mood`: idle, thinking, happy or lost. The eyes blink, and look up while she thinks. */
export default function Face({ mood = 'idle', className = '' }) {
    return (
        <svg viewBox="0 0 64 64" aria-hidden className={`clara-face ${mood} ${className}`}>
            <rect x="8" y="33" width="6" height="12" rx="3" fill="#c98f1b" />
            <rect x="50" y="33" width="6" height="12" rx="3" fill="#c98f1b" />
            <rect x="12" y="22" width="40" height="34" rx="11" fill="#f3b73b" />
            <rect x="17" y="29" width="30" height="20" rx="8" fill="#3a1019" />
            <g className="clara-eyes" fill="#fff">
                {mood === 'happy'
                    ? <path d="M22.5 39.5q3-4.5 6 0M35.5 39.5q3-4.5 6 0" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
                    : <><rect x="23" y="34.5" width="5" height="7" rx="2.5" /><rect x="36" y="34.5" width="5" height="7" rx="2.5" /></>}
            </g>
            <path d={mood === 'lost' ? 'M29 45.4h6' : 'M28.5 44q3.5 2.6 7 0'} fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M21 17v6.5c0 2.4 22 2.4 22 0V17z" fill="#5e1524" />
            <path d="M32 6 58 15.500 32 25 6 15.500z" fill="#7a1d2f" stroke="#fff" strokeOpacity=".55" strokeWidth="1" strokeLinejoin="round" />
            <g className="clara-tassel"><path d="M32 15.500 52 18v8" fill="none" stroke="#f3b73b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><circle cx="52" cy="27.500" r="2.300" fill="#f3b73b" /></g>
        </svg>
    );
}
