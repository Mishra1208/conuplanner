'use client';
import { useState } from 'react';
import { Bell, CalendarDays, ChartColumn, Footprints, KeyRound, Mail, Map, MessageSquare } from 'lucide-react';

// Everything the site can keep about a visitor: [name, icon, what it is, where it is, until when].
const LOCKERS = [
    ['Planner and GPA', CalendarDays, 'Your course list, the grades you type in the GPA calculator, the courses you passed and your last searches.', 'On your own device. If you log in, the course list is also kept in your account.', 'You remove them, or clear your browser.'],
    ['Degree plan', Map, 'The program and the courses you pick in the Degree Pathfinder.', 'On your own device. It goes to our database only if you log in and save it.', 'You delete the plan.'],
    ['Your account', KeyRound, 'The email address and the login you sign up with.', 'With Clerk, the service that runs our logins.', 'You delete your account.'],
    ['Seat alerts', Bell, 'Your email address and the class you wait for.', 'In our database. Resend delivers the email.', 'The alert is sent. After that we remove it.'],
    ['Your letters', Mail, 'What you write in the contact form, or your email address if you join the newsletter.', 'In our team’s Google Sheets. Firebase checks that your address is real.', 'You ask us to delete it.'],
    ['Reviews', MessageSquare, 'Your review, your stars, and your name if you give one.', 'On our reviews page, where everyone can read it.', 'You ask us to delete it.'],
    ['Class grades', ChartColumn, 'How many students got each grade in a class. No names and no student IDs.', 'In our grade table, which everyone can see in Insights.', 'We keep it: it does not say anything about you.'],
    ['Your visits', Footprints, 'Which pages are opened, and from what kind of device.', 'With Vercel and Google Analytics, and only if you accept cookies.', 'You change your mind under “Cookie settings”.'],
];

/** The visitor's data as a row of lockers. Open one to see what is inside. */
export default function Lockers() {
    const [at, setAt] = useState(0);
    const [name, , what, where, until] = LOCKERS[at];
    return (
        <section aria-label="What we keep" className="mt-12">
            <div role="group" aria-label="Lockers" className="grid grid-cols-4 gap-1.5 rounded-t-2xl bg-slate-300 p-1.5 dark:bg-neutral-700 md:grid-cols-8">
                {LOCKERS.map(([title, Icon], i) => {
                    const open = i === at;
                    return (
                        <button key={title} type="button" aria-pressed={open} onClick={() => setAt(i)} className="locker group relative h-36 min-w-0 rounded-lg bg-slate-800 text-white outline-none focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-slate-900 dark:bg-black dark:focus-visible:outline-white sm:h-56">
                            <span className="absolute inset-0 grid place-items-center"><Icon aria-hidden strokeWidth={1.800} className={`locker-item h-8 w-8 text-[#f0c14b] sm:h-10 sm:w-10 ${open ? 'locker-item-out' : ''}`} /></span>
                            <span className={`locker-door absolute inset-0 flex flex-col items-center rounded-lg px-1 pt-3 sm:pt-5 ${i % 2 ? 'bg-[#7a1d2f]' : 'bg-burgundy'} ${open ? 'locker-open' : ''}`}>
                                {[0, 1, 2].map((n) => <span key={n} aria-hidden className="mb-1 h-[3px] w-8 rounded-full bg-black/30 sm:w-12" />)}
                                <span className="mt-2 grid flex-1 place-items-center pb-6 text-center text-[.8rem] font-bold leading-tight sm:text-base">{title}</span>
                                <span aria-hidden className="absolute bottom-3 right-2 h-5 w-1.5 rounded-full bg-white/85 sm:bottom-6 sm:h-8" />
                            </span>
                        </button>
                    );
                })}
            </div>
            <div aria-live="polite" className="rounded-b-2xl border border-t-0 border-slate-300 px-5 py-7 dark:border-white/15 sm:px-8">
                <div key={at} className="locker-note">
                    <h2 className="text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">{name}</h2>
                    <dl className="mt-4 grid gap-x-10 gap-y-4 md:grid-cols-3">
                        {[['What it is', what], ['Where it is', where], ['It stays until', until]].map(([k, v]) => <div key={k}><dt className="font-bold text-burgundy dark:text-[#e0687f]">{k}</dt><dd className="mt-1 leading-relaxed text-slate-700 dark:text-slate-300">{v}</dd></div>)}
                    </dl>
                </div>
            </div>
            <style>{`
                .locker { perspective: 700px; }
                .locker-door { transform-origin: 0 50%; backface-visibility: visible; }
                .locker-open { transform: rotateY(-78deg); }
                .locker-open > * { opacity: 0; }
                @media (prefers-reduced-motion: no-preference) {
                    .locker-door { transition: transform 620ms cubic-bezier(.3,.9,.3,1.1); }
                    .locker-door > * { transition: opacity 200ms; }
                    .locker:hover .locker-door:not(.locker-open) { transform: rotateY(-16deg); }
                    .locker-item-out { animation: locker-item 700ms cubic-bezier(.2,.9,.3,1.5) 180ms backwards; }
                    .locker-note { animation: locker-note 380ms ease-out; }
                }
                @keyframes locker-item { from { transform: scale(.4) translateY(20px); } }
                @keyframes locker-note { from { opacity: 0; transform: translateY(10px); } }
            `}</style>
        </section>
    );
}
