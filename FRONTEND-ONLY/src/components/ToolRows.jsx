import Link from 'next/link';
import NavTag from '@/components/NavTag';
import { ArrowLeftRight, Armchair, BookOpen, Calculator, ChevronRight, ClipboardList, Network, Route, TrendingUp } from 'lucide-react';

const ICONS = {
    '/pages/seat-finder': Armchair, '/pages/courses': BookOpen, '/pages/tree': Network, '/pages/professor-comparison': ArrowLeftRight,
    '/pages/degree-tracker': Route, '/pages/planner': ClipboardList, '/pages/gpa': Calculator, '/insights': TrendingUp,
};

/** Rows of links: an icon if asked for, the name, what it is for, and an arrow. */
export default function ToolRows({ tools, onPick, icons = false }) {
    return (
        <ul className="divide-y divide-slate-200 dark:divide-white/10">
            {tools.map(([name, does, href]) => {
                const Icon = ICONS[href];
                return (
                <li key={name}>
                    <Link href={href} onClick={onPick} className="group flex min-h-14 items-center gap-3 px-2 py-3.5 transition-colors hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy dark:hover:bg-white/5">
                        {icons && <Icon size={21} aria-hidden className="shrink-0 text-burgundy transition-transform group-hover:scale-110 dark:text-[#e0687f]" />}
                        <span className="flex min-w-0 flex-1 flex-col gap-x-4 sm:flex-row sm:items-baseline sm:justify-between">
                            <span className="text-lg font-semibold group-hover:text-burgundy dark:group-hover:text-rose-300">{name}<NavTag href={href} className="ml-2 inline-block align-middle" /></span>
                            <span className="text-sm text-slate-600 dark:text-slate-400">{does}</span>
                        </span>
                        <ChevronRight size={17} aria-hidden className="shrink-0 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-burgundy dark:group-hover:text-rose-300" />
                    </Link>
                </li>
                );
            })}
        </ul>
    );
}
