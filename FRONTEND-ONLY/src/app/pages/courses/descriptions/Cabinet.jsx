import { AppWindow, Bot, Brain, Building2, Calculator, CircuitBoard, Clapperboard, CloudSun, Code, Construction, Cpu, Database, Dna, Droplets, Drama, Factory, Feather, Fingerprint, Footprints, Gamepad2, HeartPulse, House, Lightbulb, Megaphone, Music, Orbit, PawPrint, Camera, Plane, Receipt, ScrollText, ShieldCheck, Trophy, TrendingUp, Truck, Users, Utensils, Workflow, Zap } from 'lucide-react';

const ICONS = {
    programming: Code, ai: Cpu, security: ShieldCheck, data: Database, algorithms: Workflow, web: AppWindow, games: Gamepad2, hardware: CircuitBoard,
    robots: Bot, aircraft: Plane, buildings: Building2, structures: Construction, energy: Zap, electronics: CircuitBoard, manufacturing: Factory, water: Droplets,
    startups: Lightbulb, investing: TrendingUp, marketing: Megaphone, accounting: Calculator, leadership: Users, supply: Truck, taxes: Receipt, property: House,
    space: Orbit, climate: CloudSun, animals: PawPrint, food: Utensils, brain: Brain, genetics: Dna, health: HeartPulse, sport: Trophy,
    film: Clapperboard, music: Music, photography: Camera, theatre: Drama, dance: Footprints, poetry: Feather, crime: Fingerprint, myths: ScrollText,
};

/** A library card cabinet. Each drawer is a topic: it slides open and its card comes up. */
export default function Cabinet({ topics, chosen, onChoose }) {
    return (
        <div className="cabinet mx-auto mt-6 max-w-4xl">
            <div aria-hidden className="mx-auto h-3 w-[calc(100%+12px)] -translate-x-1.5 rounded-t-lg bg-[#b98150] dark:bg-[#7a5231]" />
            <div role="group" aria-label="Topics" className="grid grid-cols-2 gap-2 bg-[#8f5f37] p-2.5 dark:bg-[#4a301b] sm:grid-cols-4 sm:gap-3 sm:p-4">
                {topics.map(({ id, name, count }, i) => {
                    const on = chosen === id;
                    const Icon = ICONS[id];
                    return (
                        <button key={id} type="button" aria-pressed={on} aria-label={`${name}, ${count} courses`} onClick={() => onChoose(id)} style={{ '--i': i }}
                            className={`drawer group relative h-[5.5rem] rounded-md bg-[#3d2614] outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-burgundy dark:bg-[#1d1108] sm:h-28 ${on ? 'z-10' : ''}`}>
                            <span aria-hidden className={`drawer-card absolute inset-x-3 top-1 grid h-12 justify-center rounded-t-md bg-[#fffaf0] pt-1.5 text-burgundy sm:inset-x-6 ${on ? '-translate-y-6' : ''}`}><Icon size={23} strokeWidth={2.2} /></span>
                            <span aria-hidden className={`drawer-card absolute inset-x-2 top-2.5 h-10 rounded-t-md bg-[#f1dfb4] sm:inset-x-4 ${on ? '-translate-y-1' : ''}`} />
                            <span className={`drawer-face absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-md border-b-4 border-[#a06c3e] bg-[#c99561] dark:border-[#5d3e24] dark:bg-[#8a5f3b] ${on ? 'translate-y-3 scale-[1.04]' : 'group-hover:translate-y-1'}`}>
                                <span className="grid w-[84%] place-items-center rounded-[4px] border-2 border-[#e6bf62] bg-[#fffaf0] px-1 py-1 leading-tight text-slate-900 dark:border-[#c79c3d]">
                                    <span className={`text-[0.9375rem] font-extrabold tracking-tight sm:text-lg ${on ? 'text-burgundy' : ''}`}>{name}</span>
                                    <span className="text-xs font-medium text-slate-600">{count} courses</span>
                                </span>
                                <span aria-hidden className="h-2.5 w-7 rounded-full bg-[#e6bf62] dark:bg-[#c79c3d]" />
                            </span>
                        </button>
                    );
                })}
            </div>
            <div aria-hidden className="flex justify-between px-6"><span className="h-4 w-5 rounded-b-md bg-[#8f5f37] dark:bg-[#4a301b]" /><span className="h-4 w-5 rounded-b-md bg-[#8f5f37] dark:bg-[#4a301b]" /></div>
            <style>{`
                @media (prefers-reduced-motion: no-preference) {
                    .drawer-face { transition: transform 380ms cubic-bezier(.2,1.2,.3,1); }
                    .drawer-card { transition: transform 420ms cubic-bezier(.2,1.4,.4,1) 60ms; }
                    .drawer .drawer-face { animation: drawer-in 420ms cubic-bezier(.2,.8,.3,1) backwards; animation-delay: calc(var(--i) * 35ms); }
                }
                @keyframes drawer-in { from { transform: translateY(12px) scale(1.04); } }
            `}</style>
        </div>
    );
}
