'use client';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { bend, rowsOf } from '@/lib/metro.mjs';
import { muted } from '../degree-tracker/pathfinder/ui';

const COLOURS = ['#2f6fa8', '#2f8a5b', '#b87a12', '#912338', '#7a5aa6', '#4f6b7c'];
const WIDE = 176;

/** The courses that come first, drawn as a metro map that ends at the course. */
export default function MetroMap({ way, done, title, known, onOpen, onPick, onPass, children }) {
    const box = useRef(null);
    const spots = useRef(new Map());
    const [width, setWidth] = useState(0);
    const [drawn, setDrawn] = useState({ lines: [], ride: null });
    const perRow = Math.max(2, Math.floor((width || 1100) / (width < 640 ? 160 : WIDE + 30)));
    const { slots, rowOf } = useMemo(() => rowsOf(way, perRow), [way, perRow]);
    const target = way.stops[0].key;
    // Every stop has its own line colour, so that you can follow where it goes.
    const colours = useMemo(() => new Map(slots.flat().filter((s) => s.stop && s.stop !== target).map((s, i) => [s.stop, COLOURS[i % COLOURS.length]])), [slots, target]);

    useLayoutEffect(() => {
        const draw = () => {
            const area = box.current.getBoundingClientRect();
            setWidth(area.width);
            const centre = (id) => {
                const r = spots.current.get(id)?.getBoundingClientRect();
                return r && [r.left + r.width / 2 - area.left, r.top + (id === target ? 0 : r.height / 2) - area.top];
            };
            const tops = slots.map((row, i) => Math.min(...row.map((s) => (s.stop ? spots.current.get(s.stop) : spots.current.get(`${s.pass}@${i}`))?.getBoundingClientRect().top - area.top)));
            const froms = [...new Set(way.lines.map((l) => l.from))];
            const lines = way.lines.map((l) => {
                const start = rowOf.get(l.from);
                const end = rowOf.get(l.to);
                const points = [centre(l.from)];
                for (let r = start + 1; r < end; r++) points.push(centre(`${l.from}@${r}`));
                points.push(centre(l.to));
                if (points.some((p) => !p)) return null;
                // Lines side by side, so that two of them never share a stretch.
                const beside = (froms.indexOf(l.from) % 4) * 6;
                const path = points.slice(1).reduce((d, p, i) => `${d} ${bend(points[i], p, tops[start + 1 + i] - 11 - beside)}`, `M ${points[0].join(' ')}`);
                return { ...l, path };
            }).filter(Boolean);
            // The train rides from the first course to this one.
            let at = [...way.stops].sort((a, b) => b.level - a.level)[0].key;
            let ride = '';
            while (at !== target) {
                const next = lines.filter((l) => l.from === at).sort((a, b) => rowOf.get(a.to) - rowOf.get(b.to))[0];
                if (!next) break;
                ride += ride ? next.path.replace('M', 'L') : next.path;
                at = next.to;
            }
            setDrawn({ lines, ride });
        };
        draw();
        const watch = new ResizeObserver(draw);
        watch.observe(box.current);
        document.fonts?.ready.then(() => box.current && draw());
        return () => watch.disconnect();
    }, [way, slots, rowOf, target]);

    const spot = (id) => (el) => { if (el) spots.current.set(id, el); else spots.current.delete(id); };
    const stops = new Map(way.stops.map((s) => [s.key, s]));
    return (
        <div ref={box} className="metro relative isolate">
            <svg aria-hidden className="pointer-events-none absolute inset-0 -z-10 h-full w-full overflow-visible" fill="none">
                {drawn.lines.map((l) => <path key={`${l.from}>${l.to}`} d={l.path} stroke={colours.get(l.from)} strokeWidth="5" strokeLinecap="round" strokeDasharray={l.same ? '1 11' : undefined} className={done.has(l.from) ? 'opacity-35' : ''} />)}
                {drawn.ride && <g key={target} className="train" style={{ offsetPath: `path("${drawn.ride}")` }}><rect x="-19" y="-7" width="38" height="14" rx="4.500" className="fill-slate-900 dark:fill-white" /><path d="M-13-2.500h5M-4-2.500h5M5-2.500h5" strokeWidth="4" className="stroke-white dark:stroke-black" /></g>}
            </svg>
            {slots.map((row, i) => (
                <div key={i} className={`flex justify-center gap-x-1 sm:gap-x-6 ${i ? 'mt-12' : ''}`}>
                    {row.map((slot) => {
                        if (slot.pass) return <span key={`${slot.pass}@${i}`} ref={spot(`${slot.pass}@${i}`)} aria-hidden className="h-7 w-3 shrink-0" />;
                        if (slot.stop === target) return <div key={target} ref={spot(target)} className="w-full max-w-md">{children}</div>;
                        const { key, group, course, unclear } = stops.get(slot.stop);
                        const passed = done.has(key);
                        const colour = colours.get(key);
                        return (
                            <div key={key} className={`flex min-w-0 items-start gap-1.5 ${group.length > 1 ? 'w-[13.5rem]' : 'w-[11rem]'}`}>
                                <button ref={spot(key)} type="button" disabled={!course} aria-pressed={passed} aria-label={course ? `I passed ${course}` : 'Pick a course first'} title={course ? `I passed ${course}` : undefined} onClick={() => onPass(course, passed)}
                                    className="grid h-7 w-7 shrink-0 place-items-center rounded-full border-[5px] bg-white transition-transform enabled:hover:scale-125 dark:bg-black" style={{ borderColor: colour, backgroundColor: passed ? colour : undefined }}>
                                    {passed && <Check size={15} strokeWidth={4} aria-hidden className="shrink-0 text-white" />}
                                </button>
                                {group.length === 1 ? (
                                    <button type="button" disabled={!known(course)} onClick={() => onOpen(course)} className="group min-w-0 bg-white text-left dark:bg-black">
                                        <span className="block whitespace-nowrap font-extrabold leading-7 tracking-tight group-enabled:group-hover:text-burgundy dark:group-enabled:group-hover:text-rose-300">{course}</span>
                                        <span className={`block text-sm leading-snug ${muted}`}>{title(course)}</span>
                                        {unclear && <span className="mt-0.5 block text-sm font-semibold leading-snug">Open it to read its own rule</span>}
                                    </button>
                                ) : (
                                    <div className="min-w-0 bg-white dark:bg-black" role="group" aria-label={`Any one of ${group.join(', ')}`}>
                                        <span className="block font-extrabold leading-7 tracking-tight">Any one of</span>
                                        <span className="mt-0.5 flex flex-wrap gap-1">
                                            {group.map((c) => <button key={c} type="button" aria-pressed={course === c} title={title(c)} onClick={() => onPick(key, course === c ? null : c)} className={`min-h-8 whitespace-nowrap rounded-lg border px-2 text-sm font-semibold transition-colors ${course === c ? 'border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900' : 'border-slate-300 hover:border-burgundy hover:text-burgundy dark:border-white/20 dark:hover:text-rose-300'}`}>{c}</button>)}
                                        </span>
                                        {course && <span className={`mt-1 block text-sm leading-snug ${muted}`}>{title(course)}{unclear && '. Its own rule needs reading.'}</span>}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            ))}
            <style>{`
                .train { opacity: 0; }
                @media (prefers-reduced-motion: no-preference) { .train { animation: ride 2.6s cubic-bezier(.5,.05,.4,1) 350ms 1; } }
                @keyframes ride { 0% { offset-distance: 0%; opacity: 0; } 8% { opacity: 1; } 92% { opacity: 1; } 100% { offset-distance: 100%; opacity: 0; } }
            `}</style>
        </div>
    );
}
