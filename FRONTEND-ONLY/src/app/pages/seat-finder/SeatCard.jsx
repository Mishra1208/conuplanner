'use client';
import { useState } from 'react';
import { ArrowDown, Bell, ChevronDown, Layers, Link2, Lock, Share2, Users } from 'lucide-react';
import { ago, meetingTimes, sectionName, verdict, waitingAdvice } from '@/lib/seatFacts.mjs';
import { describeSummary } from '@/lib/seatHistory.mjs';
import { Button, muted } from '../degree-tracker/pathfinder/ui';

const TONES = {
    good: { tag: 'bg-[#e6f0e9] text-[#285a3b] dark:bg-[#1c3a28] dark:text-[#bde0c9]', bar: 'bg-[#3f8159]' },
    care: { tag: 'bg-[#f5eed9] text-[#624a10] dark:bg-[#3d3216] dark:text-[#eddca9]', bar: 'bg-[#b08d3a]' },
    wait: { tag: 'bg-[#e5edf6] text-[#234a75] dark:bg-[#1b324c] dark:text-[#bfd6f0]', bar: 'bg-[#4a76a8]' },
    full: { tag: 'bg-[#f7e8eb] text-[#7d1c2f] dark:bg-[#4a1a26] dark:text-[#f6c9d2]', bar: 'bg-burgundy' },
    unknown: { tag: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-300', bar: 'bg-slate-400' },
};

const Fact = ({ Icon, children }) => (
    <li className="flex gap-2.5"><Icon size={16} aria-hidden className="mt-[3px] shrink-0 text-slate-500 dark:text-slate-400" /><div className="min-w-0">{children}</div></li>
);

function Reserved({ reserved }) {
    const { quote, some, until, passed, oldTerm } = reserved;
    return (
        <Fact Icon={Lock}>
            <p className="font-semibold">{passed ? 'Seats were reserved' : some ? 'Some seats are reserved' : 'These seats are reserved'}</p>
            <blockquote className={`mt-1 border-l-2 border-slate-300 pl-3 dark:border-white/20 ${muted}`}>{quote}</blockquote>
            {passed && <p className="mt-1.5">{until} has passed, so the remaining seats may be open to everyone now. Check with the department.</p>}
            {oldTerm && <p className="mt-1.5">This note mentions {oldTerm}, so part of it may be out of date.</p>}
        </Fact>
    );
}

function Numbers({ numbers, tone, status }) {
    const { enrolled, cap, waitlisted, waitCap, at } = numbers;
    const free = Math.max(0, cap - enrolled);
    const spots = Math.max(0, waitCap - waitlisted);
    return (
        <div className="mt-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
                <p><span className="font-semibold tabular-nums">{enrolled}</span> of <span className="tabular-nums">{cap}</span> seats taken{free > 0 && <span className={muted}>, {free} free</span>}</p>
                {waitCap > 0 && <p className={muted}><span className="tabular-nums">{waitlisted}</span> of <span className="tabular-nums">{waitCap}</span> on the waitlist{status !== 'Open' && spots === 0 && ', no spots left'}</p>}
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10" aria-hidden><div className={`h-full rounded-full ${TONES[tone].bar}`} style={{ width: `${cap ? Math.min(100, (enrolled / cap) * 100) : 0}%` }} /></div>
            <p className={`mt-1.5 text-xs ${muted}`}>Counted {ago(at)}</p>
        </div>
    );
}

/** The tutorials of one lecture: students need a seat in both. */
function Tutorials({ tutorials, onView }) {
    const open = tutorials.filter((t) => t.status === 'Open');
    const codes = open.map((t) => sectionName(t.section).name.replace('Tutorial ', ''));
    const one = tutorials.length === 1;
    return (
        <Fact Icon={Layers}>
            {open.length === 0
                ? <p><span className="font-semibold">{one ? 'Its only tutorial is not open.' : `None of its ${tutorials.length} tutorials is open.`}</span> You may need one to register, so check that first.</p>
                : <p>{one ? 'Its tutorial is open' : open.length === tutorials.length ? `${open.length === 2 ? 'Both' : `All ${open.length}`} of its tutorials are open` : `${open.length} of its ${tutorials.length} tutorials ${open.length === 1 ? 'is' : 'are'} open`}: {codes.join(', ')}.</p>}
            <Button look="primary" onClick={onView} className="mt-3 min-h-10 px-4 text-sm">{one ? 'View its tutorial' : 'View its tutorials'}<ArrowDown size={15} aria-hidden /></Button>
        </Fact>
    );
}

export default function SeatCard({ section, facts, tutorials, onTutorials, summary, highlighted, canAlert, onAlert, onShare, copied }) {
    const [open, setOpen] = useState(false);
    const { name } = sectionName(section.section);
    const { tone, title, numbers } = verdict(section.status, facts);
    const waiting = waitingAdvice(section.status, facts);
    // The reservation is already quoted, so the button is only for a note with more in it.
    const moreNote = facts?.note && facts.note !== facts.reserved?.quote;
    const history = summary && !(section.status === 'Open' && summary.openings === 0);
    const lines = [
        facts?.reserved && <Reserved key="reserved" reserved={facts.reserved} />,
        waiting && <Fact key="waiting" Icon={Users}><p>{waiting}</p></Fact>,
        tutorials?.length > 0 && <Tutorials key="tutorials" tutorials={tutorials} onView={onTutorials} />,
        facts?.shared.length > 0 && (
            <Fact key="shared" Icon={Link2}><p>Shares its seats with {facts.shared.join(', ')}. The numbers are for all of them together.</p></Fact>
        ),
    ].filter(Boolean);

    return (
        <li id={`class-${section.classNbr}`} className={`rounded-2xl border bg-white p-4 dark:bg-neutral-900 sm:p-5 ${highlighted ? 'border-burgundy ring-1 ring-burgundy' : 'border-slate-200 dark:border-white/10'}`}>
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                        <h3 className="text-lg font-bold leading-tight tracking-tight">{name}</h3>
                        <span className={`rounded-md px-2.5 py-1 text-[13px] font-semibold ${TONES[tone].tag}`}>{title}</span>
                    </div>
                    <p className={`mt-1.5 text-sm ${muted}`}>{meetingTimes(section.time)}</p>
                    <p className={`mt-0.5 text-sm ${muted}`}>Class number <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{section.classNbr}</span></p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {onShare && <Button look="quiet" onClick={onShare}><Share2 size={15} />{copied ? 'Link copied' : 'Share'}</Button>}
                    {canAlert && <Button onClick={onAlert}><Bell size={15} />Email me when it opens</Button>}
                </div>
            </div>
            {numbers && <Numbers numbers={numbers} tone={tone} status={section.status} />}
            {lines.length > 0 && <ul className="mt-4 space-y-3 border-t border-slate-200 pt-4 text-sm leading-relaxed dark:border-white/10">{lines}</ul>}
            {history && <p className={`mt-3 text-sm ${muted}`}>{describeSummary(summary)}</p>}
            {moreNote && (
                <div className="mt-3 text-sm">
                    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-burgundy hover:underline dark:text-rose-300">Concordia’s full note<ChevronDown size={15} className={`transition-transform ${open ? 'rotate-180' : ''}`} /></button>
                    {open && <p className={`mt-1 break-words leading-relaxed ${muted}`}>{facts.note}</p>}
                </div>
            )}
        </li>
    );
}

/** A tutorial or lab in one short row. Its reservation, if any, is still quoted. */
export function SeatRow({ section, facts, highlighted, canAlert, onAlert }) {
    const { name } = sectionName(section.section);
    const { tone, title, numbers } = verdict(section.status, facts);
    return (
        <li id={`class-${section.classNbr}`} className={`px-4 py-3.5 sm:px-5 ${highlighted ? 'bg-burgundy/5 dark:bg-burgundy/20' : ''}`}>
            <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <h4 className="font-bold tracking-tight">{name}</h4>
                        <span className={`rounded-md px-2 py-0.5 text-[13px] font-semibold ${TONES[tone].tag}`}>{title}</span>
                    </div>
                    <p className={`mt-1 text-sm ${muted}`}>{meetingTimes(section.time)}</p>
                    <p className={`text-sm ${muted}`}>Class <span className="font-semibold tabular-nums text-slate-900 dark:text-white">{section.classNbr}</span>{numbers && <>, <span className="tabular-nums">{numbers.enrolled} of {numbers.cap}</span> seats taken, counted {ago(numbers.at)}</>}</p>
                </div>
                {canAlert && <Button onClick={onAlert} aria-label={`Email me when ${name} opens`} className="shrink-0 px-3"><Bell size={15} /><span className="hidden sm:inline">Email me</span></Button>}
            </div>
            {facts?.reserved && <ul className="mt-3 text-sm leading-relaxed"><Reserved reserved={facts.reserved} /></ul>}
        </li>
    );
}
