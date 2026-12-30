import Link from 'next/link';
import { Check, X } from 'lucide-react';
import Policy from '@/components/Policy';

const title = 'Terms of service | ConU Planner';
const description = 'The rules for using ConU Planner, a free and unofficial planning tool for Concordia students.';
const url = 'https://conuplanner.com/pages/terms';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

const SHORT = [
    ['Go ahead', ['Plan your own courses and degree', 'Share a page with a friend', 'Tell us when something is wrong', 'Check with Concordia before you register'], true],
    ['Please don’t', ['Copy our data with bots', 'Sell or share course notes or exams', 'Use it to cheat', 'Pass a plan off as official advice'], false],
];

const SECTIONS = [
    ['Agreeing to these terms', <p>By using ConU Planner, you agree to these terms. They are a binding agreement between you and the ConU Planner team. If you do not agree, please stop using the site.</p>],
    ['This is not Concordia', <>
        <p><strong>ConU Planner is an independent project made by students. It is not affiliated with, funded by or run by Concordia University.</strong></p>
        <p>For degree audits, registration and academic advice, rely on the official student portal and your advisor. We are not liable for missed deadlines, a later graduation or schedule mistakes that come from relying on this tool.</p>
    </>],
    ['What you may do', <>
        <p>You may use the site for your own academic planning. This permission is limited and not exclusive. You agree not to:</p>
        <ul>
            <li>use bots or scrapers to collect our data;</li>
            <li>try to reverse-engineer our code, apart from the parts that are open source;</li>
            <li>sell or hand out course notes, exams or other copyrighted course material;</li>
            <li>use the site for cheating, or present an unofficial plan as advice from the university.</li>
        </ul>
        <p>Concordia’s Academic Code of Conduct applies to you here too. If someone uses the site to break it, we will cooperate with the university.</p>
    </>],
    ['Who owns what', <>
        <p>The ConU Planner name, logo and design belong to its creators.</p>
        <p>Course descriptions, credits and prerequisites belong to Concordia University. We show them for information.</p>
    </>],
    ['The browser extension', <p>ConU Planner Ultimate is provided “as is” and “as available”. You are responsible for using it within the university’s policies. We are not liable for lost data, schedule mistakes or malfunctions that happen while you use it.</p>],
    ['Blocking', <p>We may block an account or an IP address, without notice, if it abuses our services, floods our server or tries to get at other people’s data.</p>],
    ['Questions', <p>Write to us on the <Link href="/contact">contact page</Link>. How we handle your data is on the <Link href="/pages/privacy">privacy page</Link>.</p>],
];

/** A campus signpost, with one arm for each side of the short version. */
const Signpost = () => (
    <svg aria-hidden viewBox="0 0 220 260" strokeLinejoin="round" strokeLinecap="round" className="signpost mx-auto hidden h-64 lg:block">
        <path d="M20 250h180" strokeWidth="4" className="stroke-slate-300 dark:stroke-neutral-700" />
        <path d="M110 250V18" strokeWidth="9" className="stroke-slate-600 dark:stroke-neutral-500" />
        <circle cx="110" cy="14" r="9" fill="#e0a422" />
        <g className="sign"><path d="M126 42H34L10 66l24 24h92Z" fill="#2f8a5b" /><path d="M56 66l10 10 20-22" fill="none" stroke="#fff" strokeWidth="7" /></g>
        <g className="sign sign-2"><path d="M94 112h92l24 24-24 24H94Z" fill="#912338" /><path d="M136 126l20 20M156 126l-20 20" stroke="#fff" strokeWidth="7" /></g>
        <style>{`.sign { transform-origin: 110px 66px; } .sign-2 { transform-origin: 110px 136px; } @media (prefers-reduced-motion: no-preference) { .sign { animation: sign 1.6s cubic-bezier(.3,.8,.3,1) 300ms backwards; } .sign-2 { animation-delay: 480ms; } } @keyframes sign { 0% { transform: rotate(-16deg); } 35% { transform: rotate(10deg); } 60% { transform: rotate(-5deg); } 82% { transform: rotate(2deg); } }`}</style>
    </svg>
);

export default function TermsPage() {
    const [yes, no] = SHORT.map(([name, items, good]) => (
        <div key={name}>
            <h2 className="border-b-[3px] border-burgundy pb-3 text-2xl font-extrabold tracking-[-0.02em] sm:text-3xl">{name}</h2>
            <ul className="divide-y divide-slate-200 dark:divide-white/10">{items.map((t) => <li key={t} className="flex items-start gap-3 py-3.5 font-semibold">{good ? <Check size={22} strokeWidth={3} aria-hidden className="mt-px shrink-0 text-emerald-700 dark:text-emerald-400" /> : <X size={22} strokeWidth={3} aria-hidden className="mt-px shrink-0 text-burgundy dark:text-[#e0687f]" />}{t}</li>)}</ul>
        </div>
    ));
    return (
        <Policy heading={<>The house <span className="text-burgundy dark:text-[#e0687f]">rules.</span></>} intro="ConU Planner is free and unofficial. Use it to plan, and let Concordia have the last word." updated="January 2027" sections={SECTIONS}>
            <section aria-label="The short version" className="mt-14 grid items-start gap-x-10 gap-y-12 md:grid-cols-2 lg:grid-cols-[1fr_13rem_1fr]">{yes}<Signpost />{no}</section>
        </Policy>
    );
}
