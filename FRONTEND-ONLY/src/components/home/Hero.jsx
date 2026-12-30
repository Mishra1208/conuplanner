'use client';
import { useEffect, useState } from 'react';
import CourseSearch from '@/components/CourseSearch';
import HallScene from './HallScene';

const IDLE = ['SEATS', '', 'PLAN', '', 'GPA 4.3', '']; // an empty one shows an ordinary evening
const WORDS = [['Your', 'HELLO'], ['academic', 'A+ A+ A+'], ['weapon.', 'GO']];

/** The heading stands on Hall's roof like a sign, and the windows answer it: they spell what is typed or pointed at. */
export default function Hero() {
    const [idle, setIdle] = useState(0);
    const [pointed, setPointed] = useState('');
    const [typed, setTyped] = useState('');
    useEffect(() => {
        if (!matchMedia('(prefers-reduced-motion: no-preference)').matches) return;
        const timer = setInterval(() => setIdle((i) => (i + 1) % IDLE.length), 2800);
        return () => clearInterval(timer);
    }, []);

    return (
        <section className="pt-7 text-center sm:pt-12 text-[clamp(2.4rem,12vw,7.5rem)]">
            <h1 className="relative z-10 px-2 text-[1em] font-extrabold leading-[0.98] tracking-[-0.035em]">
                {WORDS.map(([word, answer], i) => (
                    <span key={word}>
                        <span onPointerEnter={() => setPointed(answer)} onPointerLeave={() => setPointed('')} style={{ animationDelay: `${i * 260}ms` }} className={`hero-word inline-block cursor-default transition-transform duration-300 ease-out hover:-translate-y-[0.05em] ${i === 2 ? 'text-burgundy dark:text-[#e0687f]' : ''}`}>{word}</span>
                        {i === 0 && ' '}{i === 1 && <br />}
                    </span>
                ))}
            </h1>
            <div className="mt-[0.13em]"><HallScene message={typed.trim() || pointed || IDLE[idle]} /></div>
            <div className="mx-auto mb-20 mt-5 max-w-4xl px-4 text-base sm:mb-28 sm:px-6">
                <p className="mx-auto max-w-xl text-balance text-lg leading-relaxed text-slate-600 dark:text-slate-400">Find an open seat, plan every term and work out your GPA. Free, and used by 700+ Concordia students.</p>
                <div className="mt-6"><CourseSearch onShow={setTyped} /></div>
            </div>
        </section>
    );
}
