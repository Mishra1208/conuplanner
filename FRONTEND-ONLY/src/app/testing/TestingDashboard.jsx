'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { SWEEP_MINUTES, findDrops, summarise, toChange } from '@/lib/seatTracking.mjs';

const TABS = ['Results', 'Drops', 'Changes', 'Test courses', 'Live log', 'Downloads'];
const LABELS = { status: 'Status', cap: 'Total seats', enrolled: 'Enrolled', waitCap: 'Waitlist cap', waitlisted: 'On waitlist', note: 'Class note' };
const MAX_ROWS = 300;

const formatTime = (time) => new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Toronto', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
}).format(new Date(time));

function formatMinutes(minutes) {
    if (minutes < 60) return `${minutes} min`;
    return minutes < 48 * 60 ? `${(minutes / 60).toFixed(1)} h` : `${Math.round(minutes / 1440)} days`;
}

async function getJson(query = '') {
    const res = await fetch(`/api/testing${query}`);
    if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `Error ${res.status}`);
    return res.json();
}

function downloadCsv(name, rows) {
    if (rows.length === 0) return;
    const columns = Object.keys(rows[0]);
    const cell = (value) => (/[",\n]/.test(value) ? `"${String(value).replaceAll('"', '""')}"` : value);
    const csv = [columns, ...rows.map((row) => columns.map((c) => row[c] ?? ''))].map((r) => r.map(cell).join(',')).join('\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    link.download = `${name}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
}

export default function TestingDashboard() {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState(TABS[0]);

    const load = useCallback(async () => {
        setLoading(true);
        setError('');
        try {
            const overview = await getJson();
            const logs = [];
            // One day at a time keeps every answer small.
            for (const day of overview.days ?? []) logs.push(await getJson(`?day=${day}`));
            const changes = logs.flatMap((log) => log.changes.map(toChange));
            const caps = new Map((overview.sections ?? []).map((s) => [`${s.course}|${s.classNbr}`, s.cap]));
            setData({
                ...overview,
                changes,
                messages: logs.flatMap((log) => log.messages),
                dropped: logs.reduce((sum, log) => sum + (log.dropped ?? 0), 0),
                summary: summarise(changes),
                // The first day's changes were saved without the class size, so use today's.
                drops: findDrops(changes, (c) => caps.get(`${c.course}|${c.classNbr}`)),
            });
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    }, []);
    useEffect(() => { load(); }, [load]);

    return (
        <div className="max-w-6xl mx-auto px-4 pb-24 text-slate-800 dark:text-slate-200">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-3xl font-bold">Seat test</h1>
                    <p className="text-slate-500 dark:text-slate-400">Private. Only you can see this page.</p>
                </div>
                <button onClick={load} disabled={loading} className="px-4 py-2 rounded-full bg-[#912338] text-white font-bold disabled:opacity-50">
                    {loading ? 'Loading…' : 'Refresh'}
                </button>
            </div>
            {error && <p role="alert" className="mb-4 text-rose-600 dark:text-rose-400 font-medium">{error}</p>}
            {data && !data.started && <p>Nothing recorded yet. The first results appear a few minutes after the recorder starts.</p>}
            {data?.started && (
                <>
                    <Tiles data={data} />
                    <div role="tablist" className="flex gap-2 overflow-x-auto my-6">
                        {TABS.map((name) => (
                            <button key={name} role="tab" aria-selected={tab === name} onClick={() => setTab(name)}
                                className={`px-4 py-2 rounded-full whitespace-nowrap font-bold text-sm ${tab === name ? 'bg-[#912338] text-white' : 'bg-slate-100 dark:bg-white/10'}`}>
                                {name}
                            </button>
                        ))}
                    </div>
                    {tab === 'Results' && <Results data={data} />}
                    {tab === 'Drops' && <Drops drops={data.drops} />}
                    {tab === 'Changes' && <Changes changes={data.changes} />}
                    {tab === 'Test courses' && <TestCourses sections={data.sections} />}
                    {tab === 'Live log' && <LiveLog messages={data.messages} />}
                    {tab === 'Downloads' && <Downloads data={data} onError={setError} />}
                </>
            )}
        </div>
    );
}

function Tiles({ data }) {
    const { coverage, summary, lastRun, drops, changes } = data;
    const tiles = [
        ['Last check', lastRun ? formatTime(lastRun.at) : 'Not yet'],
        ['Courses covered', coverage.courses.toLocaleString('en-CA')],
        ['Classes covered', coverage.classes.toLocaleString('en-CA')],
        ['Seats that opened', summary.allOpenings.toLocaleString('en-CA')],
        ['Spots freed in full classes', drops.reduce((sum, d) => sum + d.spots, 0).toLocaleString('en-CA')],
        ['Classes given more or fewer seats', new Set(changes.filter((c) => c.what === 'cap').map((c) => c.classNbr)).size],
    ];
    return (
        <dl className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {tiles.map(([label, value]) => (
                <div key={label} className="rounded-2xl p-4 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                    <dt className="text-sm text-slate-500 dark:text-slate-400">{label}</dt>
                    <dd className="text-2xl font-bold">{value}</dd>
                </div>
            ))}
        </dl>
    );
}

function Results({ data }) {
    const { summary, official, coverage, dropped } = data;
    const busiest = Math.max(1, ...summary.byHour);
    return (
        <div className="space-y-8">
            <Section title="How long do seats stay open?">
                <p>
                    {summary.closedAgain === 0
                        ? 'No seat in the test courses has opened and closed again yet.'
                        : `In the test courses, seats opened and closed again ${summary.closedAgain === 1 ? 'once' : `${summary.closedAgain} times`}. The typical time open was ${formatMinutes(summary.medianOpenMinutes)}. Checking every ${SWEEP_MINUTES / 60} hours would have caught about ${summary.caughtBySweep.toFixed(1)} of ${summary.closedAgain}.`}
                </p>
                <Table head={['Opened', 'Course', 'Section', 'Stayed open']} rows={summary.testOpenings.toReversed().map((o) => [
                    formatTime(o.time), o.course, `${o.section} (${o.classNbr})`, o.minutes === null ? 'Still open' : formatMinutes(o.minutes)])} />
            </Section>
            <Section title="What changed in the 10 test courses">
                <Table head={['Number', 'Times changed']} rows={Object.entries(summary.counts).map(([what, n]) => [LABELS[what], n])} />
            </Section>
            <Section title="When do changes happen? (Montreal time)">
                <ol className="space-y-1">
                    {summary.byHour.map((n, hour) => (
                        <li key={hour} className="flex items-center gap-3 text-sm">
                            <span className="w-12 tabular-nums text-slate-500 dark:text-slate-400">{String(hour).padStart(2, '0')}:00</span>
                            <span className="flex-1"><span className="block h-3 rounded-r bg-[#912338] dark:bg-amber-500" style={{ width: `${(n / busiest) * 100}%` }} /></span>
                            <span className="w-10 text-right tabular-nums">{n}</span>
                        </li>
                    ))}
                </ol>
            </Section>
            <Section title="Concordia's official file">
                <p>
                    Tried {official.tries} times, answered {official.answers}.
                    {official.version ? ` Latest version: ${official.version}.` : ' Not reachable yet.'}
                </p>
            </Section>
            {coverage.oldest && <p className="text-sm text-slate-500 dark:text-slate-400">All courses were last seen between {formatTime(coverage.oldest)} and now.</p>}
            {dropped > 0 && <p className="text-sm text-rose-600 dark:text-rose-400">{dropped} changes did not fit in a day&apos;s log.</p>}
        </div>
    );
}

function Drops({ drops }) {
    return (
        <Section title="Spots freed in full classes">
            <p>
                When someone drops a full class, Concordia often still says &quot;Closed&quot; because people are on the waitlist.
                The 10 test courses and the courses students set alerts for are counted about every 30 minutes,
                other full classes about twice a day.
                A spot that was refilled between two checks is not seen.
                A student who drops a lecture and its tutorial frees a spot in each.
            </p>
            {drops.length > MAX_ROWS && <p className="text-sm mt-2">Newest {MAX_ROWS} of {drops.length}. Download the CSV for all of them.</p>}
            <Table head={['Seen', 'Course', 'Section', 'Enrolled', 'Spots freed', 'Full again']} rows={drops.toReversed().slice(0, MAX_ROWS).map((d) => [
                formatTime(d.time), d.course, `${d.section} (${d.classNbr})`, `${d.before} → ${d.after} of ${d.cap}`, d.spots,
                Number(d.after) >= d.cap ? 'Still full' : d.refilledAt ? formatTime(d.refilledAt) : 'Not yet'])} />
        </Section>
    );
}

function Changes({ changes }) {
    const [filter, setFilter] = useState('');
    const [what, setWhat] = useState('');
    const shown = useMemo(() => changes
        .filter((c) => (!what || c.what === what) && c.course.includes(filter.trim().toUpperCase()))
        .toReversed(), [changes, filter, what]);
    const field = 'px-4 py-2 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10';
    return (
        <div>
            <div className="flex flex-wrap gap-3 mb-4">
                <input aria-label="Filter by course" placeholder="Course, e.g. COMP 232" value={filter} onChange={(e) => setFilter(e.target.value)} className={field} />
                <select aria-label="Kind of change" value={what} onChange={(e) => setWhat(e.target.value)} className={field}>
                    <option value="">All changes</option>
                    {Object.entries(LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
            </div>
            <p className="text-sm mb-2 text-slate-500 dark:text-slate-400">
                {shown.length > MAX_ROWS ? `Newest ${MAX_ROWS} of ${shown.length}. Download the CSV for all of them.` : `${shown.length} changes`}
            </p>
            <Table head={['Time', 'Course', 'Section', 'What', 'Before', 'After']} rows={shown.slice(0, MAX_ROWS).map((c) => [
                formatTime(c.time), c.course, `${c.section} (${c.classNbr})`, LABELS[c.what], c.before || '(none)', c.after || '(none)'])} />
        </div>
    );
}

function TestCourses({ sections }) {
    return <Table head={['Course', 'Section', 'Status', 'Seats taken', 'Waitlist']} rows={sections.map((s) => [
        s.course, `${s.name} (${s.classNbr})`, s.status, `${s.enrolled ?? '?'} / ${s.cap ?? '?'}`, `${s.waitlisted ?? '?'} / ${s.waitCap ?? '?'}`])} />;
}

function LiveLog({ messages }) {
    return (
        <ol className="rounded-2xl p-4 max-h-[70vh] overflow-y-auto bg-slate-900 text-slate-200 text-sm font-mono space-y-1">
            {messages.slice(-1000).toReversed().map(([time, text], i) => (
                <li key={i} className="break-words"><span className="text-slate-400">{formatTime(time)}</span> {text}</li>
            ))}
        </ol>
    );
}

function Downloads({ data, onError }) {
    const [busy, setBusy] = useState(false);
    const downloadClasses = async () => {
        setBusy(true);
        try {
            downloadCsv('every-class', await getJson('?part=classes'));
        } catch (e) {
            onError(e.message);
        } finally {
            setBusy(false);
        }
    };
    const files = [
        ['All changes', `${data.changes.length} rows`, () => downloadCsv('seat-changes', data.changes), data.changes.length === 0],
        ['Spots freed in full classes', `${data.drops.length} rows`, () => downloadCsv('drops', data.drops.map(({ time, course, classNbr, section, before, after, cap, spots, refilledAt }) => ({ time, course, classNbr, section, enrolledBefore: before, enrolledAfter: after, totalSeats: cap, spots, fullAgainAt: refilledAt ?? '' }))), data.drops.length === 0],
        ['Test courses now', `${data.sections.length} rows`, () => downloadCsv('test-courses', data.sections), data.sections.length === 0],
        ['Live log', `${data.messages.length} rows`, () => downloadCsv('seat-log', data.messages.map(([time, text]) => ({ time, text }))), data.messages.length === 0],
        ['Every class at Concordia', busy ? 'Preparing…' : 'status, numbers, class notes and shared classes', downloadClasses, busy],
    ];
    return (
        <ul className="space-y-3">
            {files.map(([name, detail, onClick, disabled]) => (
                <li key={name} className="flex items-center justify-between gap-4 rounded-2xl p-4 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10">
                    <span><strong>{name}</strong><br /><span className="text-sm text-slate-500 dark:text-slate-400">{detail}</span></span>
                    <button onClick={onClick} disabled={disabled} aria-label={`Download ${name}`} className="px-4 py-2 rounded-full bg-[#912338] text-white font-bold disabled:opacity-50">CSV</button>
                </li>
            ))}
        </ul>
    );
}

function Section({ title, children }) {
    return <section><h2 className="text-xl font-bold mb-3">{title}</h2>{children}</section>;
}

function Table({ head, rows }) {
    if (rows.length === 0) return <p className="text-slate-500 dark:text-slate-400 mt-2">Nothing yet.</p>;
    return (
        <div className="overflow-x-auto mt-2">
            <table className="w-full text-left text-sm">
                <thead><tr>{head.map((h) => <th key={h} className="py-2 pr-4 whitespace-nowrap text-slate-500 dark:text-slate-400">{h}</th>)}</tr></thead>
                <tbody>
                    {rows.map((row, i) => (
                        <tr key={i} className="border-t border-slate-200 dark:border-white/10">
                            {row.map((value, j) => <td key={j} className="py-2 pr-4 whitespace-nowrap">{value}</td>)}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
