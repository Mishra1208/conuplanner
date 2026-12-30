import Letter from './Letter';

const title = 'Contact us | ConU Planner';
const description = 'Ask a question, report a mistake, share an idea or join the ConU Planner team.';
const url = 'https://conuplanner.com/contact';

export const metadata = {
    title,
    description,
    openGraph: { title, description, url, siteName: 'ConU Planner', type: 'website' },
    twitter: { card: 'summary', title, description },
    alternates: { canonical: url },
};

export default function ContactPage() {
    return (
        <div className="contact min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{'.contact, .contact :is(h1, h2) { font-family: var(--font-jakarta), sans-serif; }'}</style>
            <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:pt-14">
                <header className="text-center">
                    <h1 className="text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-8xl">Write us a <span className="text-burgundy dark:text-[#e0687f]">letter.</span></h1>
                    <p className="mx-auto mt-5 max-w-xl text-balance text-lg leading-relaxed text-slate-600 dark:text-slate-400 sm:text-xl">Found a mistake, have an idea, or want to join us? Tell us here.</p>
                </header>
                <Letter />
            </div>
        </div>
    );
}
