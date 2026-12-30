/** A page of rules in the site's list look: a heading, an opening scene, and numbered sections: [title, content]. */
export default function Policy({ heading, intro, updated, sections, children }) {
    return (
        <div className="policy min-h-screen bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{`
                .policy, .policy :is(h1, h2, h3) { font-family: var(--font-jakarta), sans-serif; }
                .policy-text > * + * { margin-top: .85rem; }
                .policy-text ul { list-style: disc; padding-left: 1.25rem; }
                .policy-text li + li { margin-top: .4rem; }
                .policy-text a { font-weight: 600; text-decoration: underline; text-underline-offset: 4px; overflow-wrap: anywhere; }
                .policy-text a:hover { color: #912338; }
                [data-theme="dark"] .policy-text a:hover { color: #fda4af; }
                .policy-text h3 { font-weight: 800; padding-top: .5rem; }
            `}</style>
            <div className="mx-auto max-w-6xl px-4 pb-28 pt-8 sm:px-6 sm:pt-14">
                <header className="text-center">
                    <h1 className="text-balance text-5xl font-extrabold leading-[1.02] tracking-[-0.045em] sm:text-8xl">{heading}</h1>
                    <p className="mx-auto mt-5 max-w-xl text-balance text-lg leading-relaxed text-slate-600 dark:text-slate-400 sm:text-xl">{intro}</p>
                </header>
                {children}
                <section className="mt-20">
                    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1 border-b-[3px] border-burgundy pb-4">
                        <h2 className="text-3xl font-extrabold leading-tight tracking-[-0.03em] sm:text-4xl">In full</h2>
                        <p className="text-slate-600 dark:text-slate-400">Last updated {updated}</p>
                    </div>
                    <ol className="divide-y divide-slate-200 dark:divide-white/10">
                        {sections.map(([title, content], i) => (
                            <li key={title} className="grid gap-x-10 gap-y-3 px-2 py-8 md:grid-cols-[17rem_minmax(0,1fr)]">
                                <h2 className="flex gap-3 text-xl font-extrabold leading-snug tracking-tight"><span className="min-w-[1.2ch] tabular-nums text-burgundy dark:text-[#e0687f]">{i + 1}</span>{title}</h2>
                                <div className="policy-text max-w-[68ch] leading-relaxed text-slate-700 dark:text-slate-300">{content}</div>
                            </li>
                        ))}
                    </ol>
                </section>
            </div>
        </div>
    );
}
