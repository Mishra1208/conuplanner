'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { OFFERS } from '@/data/offers';
import BagItem from './BagItems';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The bag. Its flap folds back when it is open. */
const Bag = () => (
    <svg viewBox="0 0 240 236" aria-hidden className="w-44 overflow-visible sm:w-56">
        <ellipse cx="120" cy="228" rx="86" ry="6" className="fill-slate-200 dark:fill-white/10" />
        <path d="M98 36V22a22 18 0 0 1 44 0v14" fill="none" stroke="#5e1524" strokeWidth="9" strokeLinecap="round" />
        <path d="M44 104q-22 8-22 44v36q0 14 14 14h14zM196 104q22 8 22 44v36q0 14-14 14h-14z" fill="#7a1d2f" />
        <path d="M42 96a78 66 0 0 1 156 0v108q0 22-22 22H64q-22 0-22-22z" fill="#912338" />
        <path className="bag-mouth" d="M56 96a64 50 0 0 1 128 0q-64 20-128 0z" fill="#3a1019" />
        <path className="bag-flap" d="M42 96a78 66 0 0 1 156 0v10q-78 26-156 0z" fill="#a62c45" />
        <path d="M66 146h108q8 0 8 8v42q0 16-16 16H74q-16 0-16-16v-42q0-8 8-8z" fill="#7a1d2f" />
        <path d="M60 160h120" stroke="#e8b13c" strokeWidth="4" strokeLinecap="round" /><path d="M164 160v13" stroke="#e8b13c" strokeWidth="5" strokeLinecap="round" />
        <path d="m120 170 15 5v11c0 9-6 15-15 19-9-4-15-10-15-19v-11z" fill="#fffaf0" /><path d="M120 179a6.500 6.500 0 0 1 3.500 12v3h-7v-3a6.500 6.500 0 0 1 3.500-12z" fill="#e8b13c" />
    </svg>
);

/** Everything the site offers: a school bag that opens and throws out one thing for each tool. Every thing is a link. */
export default function Backpack() {
    const [packed, setPacked] = useState(false); // the page arrives unpacked, so nothing is lost without JavaScript
    const section = useRef(null);
    const bag = useRef(null);
    const list = useRef(null);
    const busy = useRef(false);

    /** Moves every item between the bag and its place. `out` true: from the bag. */
    const fly = (out) => {
        const from = bag.current.getBoundingClientRect();
        const x = from.left + from.width / 2;
        const y = from.top + from.height * 0.38;
        return Promise.all([...list.current.children].map((item, i) => {
            const art = item.querySelector('svg').getBoundingClientRect();
            const dx = x - (art.left + art.width / 2);
            const dy = y - (art.top + art.height / 2);
            const turn = (i % 2 ? -1 : 1) * (50 + (i * 37) % 90);
            const frames = [
                { transform: `translate(${dx}px, ${dy}px) scale(.12) rotate(${turn}deg)`, opacity: 0 },
                { transform: `translate(${dx * 0.86}px, ${dy - 90}px) scale(.55) rotate(${turn * 0.6}deg)`, opacity: 1, offset: 0.3 },
                { transform: 'translate(0, 10px) scale(1.06) rotate(0deg)', opacity: 1, offset: 0.82 },
                { transform: 'none', opacity: 1 },
            ];
            const delay = i * (out ? 75 : 25);
            const fill = out ? 'backwards' : 'both';
            const direction = out ? 'normal' : 'reverse';
            const [thing, words] = item.querySelectorAll('.bag-thing, .bag-words');
            // The words stay where they are: they come in once their thing has landed.
            words.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: out ? 300 : 150, delay: out ? delay + 720 : 0, direction, fill });
            return thing.animate(frames, { duration: out ? 950 : 480, delay, direction, easing: 'cubic-bezier(.3,.7,.35,1)', fill }).finished.catch(() => {});
        }));
    };
    const clear = () => { for (const part of list.current?.querySelectorAll('.bag-thing, .bag-words') ?? []) for (const a of part.getAnimations()) if (!(a instanceof CSSAnimation)) a.cancel(); };

    const unpack = async () => { busy.current = true; const done = fly(true); setPacked(false); await done; clear(); busy.current = false; };
    const again = async () => {
        if (busy.current || calm()) return;
        busy.current = true;
        if (!packed) { await fly(false); setPacked(true); await new Promise((r) => { setTimeout(r, 420); }); clear(); }
        if (section.current) unpack();
    };

    useEffect(() => {
        const top = section.current.getBoundingClientRect().top;
        if (calm() || top < window.innerHeight * 0.75) return; // already on screen: leave it be
        setPacked(true);
        const watch = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { watch.disconnect(); setTimeout(() => section.current && !busy.current && unpack(), 350); } }, { threshold: 0.6 });
        watch.observe(bag.current);
        return () => watch.disconnect();
        // Only when the page first opens.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const inside = ([name, does, href]) => (
        <>
            <span className="bag-thing block"><BagItem id={href} /></span>
            <span className="bag-words mt-4 block">
            <span className="block text-lg font-bold leading-tight tracking-tight transition-colors group-hover:text-burgundy dark:group-hover:text-[#e0687f]">{name}</span>
            <span className="mx-auto mt-1.5 block max-w-[15rem] text-pretty text-[15px] leading-snug text-slate-600 dark:text-slate-400">{does}</span>
            </span>
        </>
    );
    const look = 'bag-item group flex w-full flex-col items-center rounded-2xl py-3 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy';

    return (
        <section ref={section} aria-labelledby="offers" className="overflow-x-clip px-4 pb-20 pt-2 sm:px-6 sm:pb-28 sm:pt-6">
            <style>{`
                .bag-flap { transform-box: fill-box; transform-origin: 50% 0; transform: scaleY(.24); transition: transform .35s cubic-bezier(.3,1.500,.5,1); }
                .bag-shut .bag-flap { transform: none; }
                .bag-item [class^="do-"] { transform-box: fill-box; transform-origin: center; }
                .do-draw { stroke-dasharray: 1; }
                .bag-item .do-grow { transform-origin: bottom; }
                @media (prefers-reduced-motion: no-preference) {
                    .bag-shut { animation: bag-shake 1.600s ease-in-out infinite; }
                    .bag-button:hover svg { transform: translateY(-4px) rotate(-2deg); }
                    .bag-button svg { transition: transform .25s; }
                    .bag-thing > svg { transition: transform .3s cubic-bezier(.3,1.600,.5,1); }
                    .bag-item:is(:hover, :focus-visible) .bag-thing > svg { transform: translateY(-8px) scale(1.06); }
                    .bag-item:is(:hover, :focus-visible) :is(.do-pop) { animation: do-pop .5s both; }
                    .bag-item:is(:hover, :focus-visible) .do-draw { animation: do-draw .7s both; }
                    .bag-item:is(:hover, :focus-visible) .do-slide { animation: do-slide .7s; }
                    .bag-item:is(:hover, :focus-visible) .do-up { animation: do-hop .5s; }
                    .bag-item:is(:hover, :focus-visible) .do-down { animation: do-hop .5s .18s; }
                    .bag-item:is(:hover, :focus-visible) .do-hop { animation: do-hop .5s .35s; }
                    .bag-item:is(:hover, :focus-visible) .do-press { animation: do-press .35s; }
                    .bag-item:is(:hover, :focus-visible) .do-grow { animation: do-grow .5s both; }
                    .bag-item:is(:hover, :focus-visible) .do-look { animation: do-look .9s; }
                    .bag-item:is(:hover, :focus-visible) .do-drop { animation: do-drop .5s; }
                    .bag-item:is(:hover, :focus-visible) .do-tilt { animation: do-tilt .7s; }
                }
                @keyframes bag-shake { 0%, 60%, 100% { transform: none; } 68%, 84% { transform: rotate(-3deg); } 76%, 92% { transform: rotate(3deg); } }
                @keyframes do-pop { from { transform: scale(0); } 65% { transform: scale(1.200); } }
                @keyframes do-draw { from { stroke-dashoffset: 1; } to { stroke-dashoffset: 0; } }
                @keyframes do-slide { 40% { transform: translate(12px, -5px) rotate(4deg); } }
                @keyframes do-hop { 45% { transform: translateY(-9px); } }
                @keyframes do-press { 50% { transform: scale(.7); } }
                @keyframes do-grow { from { transform: scaleY(0); } }
                @keyframes do-look { 35% { transform: translate(-26px, 4px); } 70% { transform: translate(-8px, 8px); } }
                @keyframes do-drop { from { transform: translateY(-24px) rotate(14deg); } 70% { transform: translateY(2px); } }
                @keyframes do-tilt { 30% { transform: rotate(-9deg); } 70% { transform: rotate(9deg); } }
            `}</style>
            <div className="mx-auto max-w-6xl">
                <h2 id="offers" className="mx-auto max-w-3xl text-balance text-center text-4xl font-extrabold leading-[1.05] tracking-[-0.035em] sm:text-6xl">Everything you need, in one <span className="text-burgundy dark:text-[#e0687f]">bag</span></h2>
                <button ref={bag} type="button" onClick={again} aria-label="Pack the bag and open it again" className="bag-button mx-auto mt-10 block rounded-3xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-burgundy">
                    <span className={`block ${packed ? 'bag-shut' : ''}`}><Bag /></span>
                </button>
                <ul ref={list} onFocus={() => { if (packed && !busy.current) unpack(); }} className="mt-10 grid grid-cols-2 gap-x-4 gap-y-9 sm:mt-14 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-12">
                    {OFFERS.map((offer) => {
                        const [name, , href] = offer;
                        return (
                            <li key={name}>
                                <div className={packed ? 'opacity-0' : ''}>
                                    {href === 'clara' ? <button type="button" onClick={() => window.dispatchEvent(new Event('clara:open'))} className={look}>{inside(offer)}</button>
                                        : href.startsWith('http') ? <a href={href} target="_blank" rel="noreferrer" className={look}>{inside(offer)}</a>
                                            : <Link href={href} className={look}>{inside(offer)}</Link>}
                                </div>
                            </li>
                        );
                    })}
                </ul>
            </div>
        </section>
    );
}
