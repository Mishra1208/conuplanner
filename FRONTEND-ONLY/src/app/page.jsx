import Backpack from '@/components/home/Backpack';
import Closing from '@/components/home/Closing';
import Hero from '@/components/home/Hero';
import PlanPreview from '@/components/home/PlanPreview';
import SeatMeaning from '@/components/home/SeatMeaning';
import ChangelogTimeline from '@/components/ChangelogTimeline';
import { examplePlans } from '@/lib/examplePlans.mjs';

export default function HomePage() {
    return (
        <div className="home bg-white text-slate-900 dark:bg-black dark:text-white">
            <style>{'.home, .home :is(h1, h2, h3) { font-family: var(--font-jakarta), sans-serif; }'}</style>
            <Hero />
            <Backpack />
            <PlanPreview programs={examplePlans()} />
            <SeatMeaning />
            <section className="py-20 sm:py-28"><ChangelogTimeline /></section>
            <Closing />
        </div>
    );
}
