'use client';
import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowUp, ArrowUpRight, RotateCcw, Volume2, VolumeX, X } from 'lucide-react';
import Card from './clara/Cards';
import Face from './clara/Face';

const CHAT = 'clara:chat'; // this tab only
const QUIET = 'clara:quiet';
const EXAMPLES = [
    ['Courses', 'What do I need before COMP 352?'],
    ['Seats', 'Any seats in COMP 249?'],
    ['Grades', 'Is ENGR 213 hard?'],
    ['Professors', 'How is Prof Aiman Hanna?'],
    ['Dates', 'When is the last day to drop?'],
    ['Ideas', 'Courses about video games'],
];
const button = 'grid size-11 place-items-center rounded-full hover:bg-slate-100 dark:hover:bg-white/10';

let audio;
/** A short soft tone: higher when you send, lower when Clara answers. */
function tone(pitch, length) {
    try {
        audio ??= new (window.AudioContext || window.webkitAudioContext)();
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.connect(gain).connect(audio.destination);
        osc.frequency.value = pitch;
        gain.gain.setValueAtTime(0.08, audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + length);
        osc.start();
        osc.stop(audio.currentTime + length);
    } catch { /* no sound here */ }
}

const read = (store, key) => { try { return JSON.parse(window[store].getItem(key) ?? 'null'); } catch { return null; } };
const write = (store, key, value) => { try { window[store].setItem(key, JSON.stringify(value)); } catch { /* storage is off */ } };

export default function ChatWidget() {
    const path = usePathname();
    return path?.startsWith('/dev-docs') ? null : <Clara path={path} />;
}

function Clara({ path }) {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [text, setText] = useState('');
    const [chat, setChat] = useState([]); // { from: 'you', text } or { from: 'clara', say, card, links, ask }
    const [busy, setBusy] = useState(false);
    const [quiet, setQuiet] = useState(false);
    const memory = useRef({});
    const turn = useRef(0); // an answer to a chat that was cleared is dropped
    const input = useRef(null);
    const opener = useRef(null);
    const latest = useRef(null);

    useEffect(() => {
        const saved = read('sessionStorage', CHAT);
        if (Array.isArray(saved?.chat)) { setChat(saved.chat); memory.current = saved.memory ?? {}; }
        setQuiet(read('localStorage', QUIET) === true);
    }, []);

    useEffect(() => {
        if (!open) return;
        // On a phone the keyboard would hide the examples, so it waits for a tap.
        if (window.matchMedia('(min-width: 640px)').matches) input.current?.focus();
        const small = window.matchMedia('(max-width: 639px)').matches;
        const before = document.body.style.overflow;
        if (small) document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = before; };
    }, [open]);

    // The home page has its own button for Clara.
    useEffect(() => {
        const show = () => setOpen(true);
        window.addEventListener('clara:open', show);
        return () => window.removeEventListener('clara:open', show);
    }, []);

    // The new question goes to the top, so that a long answer is read from its start.
    useEffect(() => {
        if (open) latest.current?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }, [chat, busy, open]);

    const close = () => { flushSync(() => setOpen(false)); opener.current?.focus(); }; // the round button is back first
    const clear = () => { turn.current += 1; memory.current = {}; setChat([]); setBusy(false); write('sessionStorage', CHAT, null); input.current?.focus(); };

    async function ask(question) {
        const typed = question.trim();
        if (!typed || busy) return;
        const mine = ++turn.current;
        const asked = [...chat, { from: 'you', text: typed }].slice(-40);
        setChat(asked);
        setText('');
        setBusy(true);
        if (!quiet) tone(880, 0.06);
        let result;
        try {
            // Clara's answers are loaded with the first question, so that the page itself stays light.
            const [{ answer }, { data }] = await Promise.all([import('@/lib/clara/answer.mjs'), import('@/lib/clara/data')]);
            [result] = await Promise.all([answer(typed, memory.current, data), new Promise((done) => { setTimeout(done, 350); })]);
        } catch (err) {
            console.error('Clara could not answer:', err);
            result = { say: ['I couldn’t reach the data for that. Please try again in a moment.'], card: null, links: [], ask: [typed], memory: memory.current, lost: true };
        }
        if (mine !== turn.current) return;
        const { memory: next, ...message } = result;
        memory.current = next;
        const now = [...asked, { from: 'clara', ...message }];
        setChat(now);
        setBusy(false);
        write('sessionStorage', CHAT, { chat: now, memory: next });
        if (!quiet) tone(560, 0.14);
    }

    const go = (address) => {
        if (window.matchMedia('(max-width: 639px)').matches) setOpen(false);
        // A page that is already open reads its address only when it loads.
        if (address.split(/[?#]/)[0] === path) { window.location.assign(address); if (address.includes('#')) window.location.reload(); } else router.push(address);
    };

    // Course codes in an answer can be clicked.
    const say = (line) => line.split(/\b([A-Z]{3,4} \d{3,4}[A-Z]?)\b/).map((part, i) => (i % 2 ? <button key={i} type="button" onClick={() => ask(part)} className="font-bold text-burgundy hover:underline dark:text-[#e0687f]">{part}</button> : part));

    const last = chat.at(-1);
    const mood = busy ? 'thinking' : last?.lost ? 'lost' : last?.from === 'clara' ? 'happy' : 'idle';
    const start = chat.findLastIndex((m) => m.from === 'you');

    return (
        <div className="clara print:hidden" style={{ fontFamily: 'var(--font-jakarta), sans-serif' }}>
            <style>{`
                body.staggered-menu-open .clara { visibility: hidden; }
                @media (prefers-reduced-motion: no-preference) {
                    .clara-eyes { transform-box: fill-box; transform-origin: center; animation: clara-blink 5s infinite; }
                    .thinking .clara-eyes { animation: clara-look 1.6s ease-in-out infinite; }
                    .clara-tassel { transform-origin: 52px 18px; }
                    .clara-open:hover .clara-tassel { animation: clara-swing .7s ease-in-out; }
                    .clara-open:hover .clara-face { transform: rotate(-5deg); }
                    .clara-face { transition: transform .25s; }
                    .clara-panel { animation: clara-in .28s cubic-bezier(.2,.9,.3,1); }
                    .clara-new { animation: clara-new .3s ease-out; }
                    .clara-bar { transform-origin: left; animation: clara-grow .6s ease-out; }
                    .clara-rise { transform-origin: bottom; animation: clara-rise .6s ease-out; }
                    .clara-dot { animation: clara-dot 1s ease-in-out infinite; }
                }
                @keyframes clara-blink { 0%, 95%, 100% { transform: scaleY(1); } 97.500% { transform: scaleY(.1); } }
                @keyframes clara-look { 0%, 100% { transform: translate(-1.500px, -2px); } 50% { transform: translate(1.500px, -2px); } }
                @keyframes clara-swing { 30% { transform: rotate(16deg); } 65% { transform: rotate(-10deg); } }
                @keyframes clara-in { from { opacity: 0; transform: translateY(24px); } }
                @keyframes clara-new { from { opacity: 0; transform: translateY(8px); } }
                @keyframes clara-grow { from { transform: scaleX(0); } }
                @keyframes clara-rise { from { transform: scaleY(0); } }
                @keyframes clara-dot { 0%, 100% { opacity: .3; } 50% { opacity: 1; } }
            `}</style>

            {!open && (
                <button ref={opener} type="button" onClick={() => setOpen(true)} aria-label="Ask Clara" className="clara-open group fixed bottom-4 right-4 z-[9999] flex items-center rounded-full border border-slate-200 bg-white p-1.5 text-slate-900 shadow-lg shadow-black/10 dark:border-white/20 dark:bg-neutral-900 dark:text-white sm:bottom-6 sm:right-6">
                    <Face className="size-11 sm:size-12" />
                    <span className="hidden max-w-0 overflow-hidden whitespace-nowrap font-bold transition-[max-width,padding] duration-300 group-hover:max-w-32 group-hover:px-3 group-focus-visible:max-w-32 group-focus-visible:px-3 sm:block">Ask Clara</span>
                </button>
            )}

            {open && (
                <section role="dialog" aria-label="Clara, student guide" onKeyDown={(e) => { if (e.key === 'Escape') close(); }} className="clara-panel fixed inset-0 z-[10002] flex flex-col bg-white text-slate-900 dark:bg-black dark:text-white sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(700px,calc(100dvh-7rem))] sm:w-[430px] sm:rounded-3xl sm:border sm:border-slate-200 sm:shadow-2xl sm:shadow-black/15 sm:dark:border-white/20">
                    <header className="flex items-center gap-3 border-b-[3px] border-burgundy py-2.5 pl-4 pr-2">
                        <Face mood={mood} className="size-11 shrink-0" />
                        <div className="min-w-0 flex-1"><h2 className="text-xl font-extrabold leading-tight tracking-tight">Clara</h2><p className="whitespace-nowrap text-sm text-slate-600 dark:text-slate-400">Free course guide</p></div>
                        {chat.length > 0 && <button type="button" onClick={clear} aria-label="Start a new chat" title="Start a new chat" className={button}><RotateCcw size={18} /></button>}
                        <button type="button" onClick={() => { setQuiet(!quiet); write('localStorage', QUIET, !quiet); }} aria-label={quiet ? 'Turn sounds on' : 'Turn sounds off'} title={quiet ? 'Turn sounds on' : 'Turn sounds off'} className={button}>{quiet ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
                        <button type="button" onClick={close} aria-label="Close" className={button}><X size={20} /></button>
                    </header>

                    <div role="log" aria-live="polite" className="flex-1 overflow-y-auto overscroll-contain px-4 py-5">
                        {!chat.length && (
                            <div>
                                <p className="text-balance text-3xl font-extrabold leading-tight tracking-tight">What do you need to <span className="text-burgundy dark:text-[#e0687f]">know?</span></p>
                                <ul className="mt-5 divide-y divide-slate-200 border-t border-slate-200 dark:divide-white/10 dark:border-white/10">
                                    {EXAMPLES.map(([kind, question]) => (
                                        <li key={kind}><button type="button" onClick={() => ask(question)} className="group/row flex min-h-14 w-full items-center gap-3 py-2 text-left"><span className="w-24 shrink-0 text-sm text-slate-600 dark:text-slate-400">{kind}</span><span className="flex-1 font-semibold leading-snug group-hover/row:text-burgundy dark:group-hover/row:text-[#e0687f]">{question}</span></button></li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {chat.map((m, i) => (m.from === 'you' ? (
                            <p key={i} ref={i === start ? latest : null} className={`ml-auto w-fit max-w-[85%] scroll-mt-3 break-words rounded-2xl rounded-br-md bg-burgundy px-4 py-2.5 font-medium text-white ${i ? 'mt-7' : ''}`}>{m.text}</p>
                        ) : (
                            <div key={i} className="clara-new mt-4 space-y-3">
                                {m.say.map((line, n) => <p key={n} className="break-words leading-relaxed">{say(line)}</p>)}
                                <Card card={m.card} onAsk={ask} say={say} />
                                {m.links.length > 0 && (
                                    <p className="flex flex-wrap gap-x-5 gap-y-1">
                                        {m.links.map(([name, address]) => (address.startsWith('/')
                                            ? <a key={name} href={address} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(address); }} className="inline-flex min-h-9 items-center font-semibold text-burgundy underline decoration-burgundy/30 underline-offset-4 hover:decoration-burgundy dark:text-[#e0687f] dark:decoration-[#e0687f]/40">{name}</a>
                                            : <a key={name} href={address} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 font-semibold text-burgundy underline decoration-burgundy/30 underline-offset-4 hover:decoration-burgundy dark:text-[#e0687f] dark:decoration-[#e0687f]/40">{name}<ArrowUpRight size={15} aria-hidden /></a>))}
                                    </p>
                                )}
                                {i === chat.length - 1 && m.ask.length > 0 && (
                                    <ul className="flex flex-wrap gap-2 pt-1">{m.ask.map((q) => <li key={q}><button type="button" onClick={() => ask(q)} className="min-h-10 rounded-xl border border-slate-300 px-3.5 py-2 text-left text-sm font-semibold leading-snug hover:border-burgundy hover:text-burgundy dark:border-white/25 dark:hover:border-[#e0687f] dark:hover:text-[#e0687f]">{q}</button></li>)}</ul>
                                )}
                            </div>
                        )))}
                        {busy && <p className="mt-4 flex items-center gap-2 text-slate-600 dark:text-slate-400">Looking it up{[0, 1, 2].map((n) => <i key={n} className="clara-dot size-1.5 rounded-full bg-current" style={{ animationDelay: `${n * 0.15}s` }} />)}</p>}
                        {/* Room under a short answer, so that the question can sit at the top. */}
                        {chat.length > 2 && <div aria-hidden className="h-24" />}
                    </div>

                    <form onSubmit={(e) => { e.preventDefault(); ask(text); }} className="border-t border-slate-200 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 dark:border-white/15">
                        <div className="flex items-center gap-2 rounded-2xl border border-slate-300 py-1.5 pl-4 pr-1.5 focus-within:border-burgundy focus-within:ring-2 focus-within:ring-burgundy/20 dark:border-white/25 dark:focus-within:border-[#e0687f]">
                            <input ref={input} value={text} onChange={(e) => setText(e.target.value)} maxLength={300} enterKeyHint="send" autoComplete="off" aria-label="Your question" placeholder="Course, professor or date" className="min-w-0 flex-1 border-0 bg-transparent py-2 text-base text-slate-900 outline-none placeholder:text-slate-500 focus:ring-0 dark:text-white dark:placeholder:text-slate-400" />
                            <button type="submit" disabled={!text.trim() || busy} aria-label="Send" className="grid size-10 shrink-0 place-items-center rounded-xl bg-burgundy text-white hover:bg-[#7a1d2f] disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-white/10 dark:disabled:text-slate-400"><ArrowUp size={20} /></button>
                        </div>
                        <p className="mt-2 text-center text-xs text-slate-600 dark:text-slate-400">Clara can miss things. Check big decisions with an advisor.</p>
                    </form>
                </section>
            )}
        </div>
    );
}
