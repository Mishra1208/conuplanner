/** The ConU Planner shield, drawn in the page so it is always sharp and never missing. Its light turns on when you point at a `group` around it. */
export default function Logo({ className = '' }) {
    return (
        <svg viewBox="0 0 174 200" aria-hidden fill="none" strokeLinecap="round" strokeLinejoin="round" className={className}>
            <path d="M87 7C66 18 38 24 8 25V95c0 45 30 77 79 98 49-21 79-53 79-98V25C136 24 108 18 87 7Z" className="stroke-burgundy dark:stroke-[#e0687f]" strokeWidth="11" />
            <g className="stroke-[#d6a058]" strokeWidth="7">
                <path d="M72 134v-10c0-13-18-20-18-41a33 33 0 0 1 66 0c0 21-18 28-18 41v10Z" className="transition-[fill] duration-300 group-hover:fill-[#d6a058]/30" />
                <path d="M87 132v-26c0-8-4-12-11-12m11 12c0-8 4-12 11-12M71 147h32M75 159h24" />
                <path d="M87 38V26M64 44l-6-11M110 44l6-11M46 60l-9-8M128 60l9-8M41 83H29M133 83h12" className="origin-[87px_83px] transition-transform duration-300 motion-safe:group-hover:scale-110" />
            </g>
        </svg>
    );
}
