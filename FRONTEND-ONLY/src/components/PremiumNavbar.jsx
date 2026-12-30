'use client';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton, useUser } from '@clerk/nextjs';
import { ChevronDown, Home, Menu, Search, X } from 'lucide-react';
import CourseSearch from '@/components/CourseSearch';
import Logo from '@/components/Logo';
import NavTag from '@/components/NavTag';
import ThemeToggle from '@/components/ThemeToggle';
import ToolRows from '@/components/ToolRows';
import { TOOLS } from '@/data/tools';

const LINKS = [
    ['Home', '/'],
    ['Seat Finder', '/pages/seat-finder'],
    ['Degree Pathfinder', '/pages/degree-tracker'],
    ['Courses', '/pages/courses'],
    ['Planner', '/pages/planner'],
    ['Insights', '/insights'],
];
const OTHER = [['Course descriptions', '/pages/courses/descriptions'], ['Student reviews', '/reviews'], ['About us', '/about'], ['Contact', '/contact']];
const font = { fontFamily: 'var(--font-jakarta), sans-serif' };
const inactive = 'text-slate-700 dark:text-slate-300';
const iconButton = 'grid h-10 w-10 shrink-0 place-items-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10';

/** The link of the page that is open, counting the pages under it (a program is part of Degree Pathfinder). */
const currentLink = (pathname) => LINKS.find(([, href]) => pathname === href || (href !== '/' && pathname.startsWith(`${href}/`)))?.[1];

/** The links, with one line under them that slides to the link being pointed at. */
function Links({ pathname, open, onMenu }) {
    const nav = useRef(null);
    const current = currentLink(pathname);
    const [pointed, setPointed] = useState(null);
    const [bar, setBar] = useState(null);
    const target = pointed ?? (open ? 'all' : current);
    useLayoutEffect(() => {
        const place = () => {
            const el = target && nav.current.querySelector(`[data-link="${target}"]`);
            setBar(el ? { left: el.offsetLeft + 12, width: el.offsetWidth - 24 } : null);
        };
        place();
        const watcher = new ResizeObserver(place); // the font arriving changes the widths
        for (const el of nav.current.querySelectorAll('[data-link]')) watcher.observe(el);
        document.fonts?.ready.then(() => nav.current && place());
        return () => watcher.disconnect();
    }, [target]);
    const link = (key, on) => ({
        'data-link': key,
        onPointerEnter: () => setPointed(key),
        onFocus: () => setPointed(key),
        onBlur: () => setPointed(null),
        className: `relative flex h-full items-center gap-1 px-3 text-[0.9375rem] font-semibold outline-none transition-colors hover:text-burgundy focus-visible:text-burgundy dark:hover:text-[#e0687f] dark:focus-visible:text-[#e0687f] ${on ? 'text-burgundy dark:text-[#e0687f]' : inactive}`,
    });
    return (
        <nav ref={nav} aria-label="Main" onPointerLeave={() => setPointed(null)} className="relative hidden h-full items-center xl:flex">
            {LINKS.map(([name, href]) => <Link key={href} href={href} aria-current={current === href ? 'page' : undefined} {...link(href, current === href)}>{name}<NavTag href={href} className="absolute left-1/2 top-[0.4375rem] -translate-x-1/2" /></Link>)}
            <button type="button" aria-expanded={open} aria-controls="all-tools" onClick={onMenu} {...link('all', open)}>All tools<ChevronDown size={16} aria-hidden className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} /></button>
            <span aria-hidden style={bar ?? { opacity: 0 }} className="absolute -bottom-px h-[3px] rounded-t-full bg-burgundy transition-[left,width,opacity] duration-300 ease-out motion-reduce:transition-none dark:bg-[#e0687f]" />
        </nav>
    );
}

/** Course search over any page. */
function SearchDialog({ onClose }) {
    const ref = useRef(null);
    useEffect(() => {
        const dialog = ref.current;
        const before = document.body.style.overflow;
        dialog.showModal();
        document.body.style.overflow = 'hidden';
        return () => { document.body.style.overflow = before; dialog.close(); };
    }, []);
    return (
        <dialog ref={ref} aria-label="Search courses" style={font} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}
            className="mx-auto mt-[88px] h-[calc(100dvh-88px)] max-h-none w-full max-w-[50rem] overflow-visible bg-transparent px-4 text-slate-900 backdrop:bg-black/50 dark:text-white dark:backdrop:bg-black/75">
            <CourseSearch overlay onLeave={onClose} />
        </dialog>
    );
}

export default function PremiumNavbar() {
    const pathname = usePathname();
    const { isLoaded, isSignedIn } = useUser();
    const [open, setOpen] = useState(false);
    const [searching, setSearching] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const header = useRef(null);

    useEffect(() => { setOpen(false); setSearching(false); }, [pathname]);
    useEffect(() => {
        const check = () => setScrolled(window.scrollY > 8);
        const shortcut = (e) => {
            if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k' || document.querySelector('dialog[open]')) return;
            e.preventDefault();
            setOpen(false);
            setSearching(true);
        };
        check();
        window.addEventListener('scroll', check, { passive: true });
        window.addEventListener('keydown', shortcut);
        return () => { window.removeEventListener('scroll', check); window.removeEventListener('keydown', shortcut); };
    }, []);
    useEffect(() => {
        if (!open) return;
        const outside = (e) => { if (!header.current.contains(e.target)) setOpen(false); };
        const escape = (e) => { if (e.key === 'Escape') setOpen(false); };
        document.addEventListener('pointerdown', outside);
        document.addEventListener('keydown', escape);
        return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
    }, [open]);

    const close = () => setOpen(false);
    // The chat button sits at 9999, so the open menu goes above it.
    return (
        <>
            <header ref={header} style={font} className={`fixed inset-x-0 top-0 border-b bg-white text-slate-900 transition-[border-color] duration-300 dark:bg-black dark:text-white print:hidden ${scrolled || open ? 'border-slate-200 dark:border-white/15' : 'border-transparent'} ${open ? 'z-[10001]' : 'z-[1000]'}`}>
                <div className="mx-auto flex h-[72px] max-w-[84rem] items-center justify-between gap-3 px-4 sm:px-6">
                    <Link href="/" className="group flex shrink-0 items-center gap-2.5 text-xl font-extrabold tracking-[-0.03em]">
                        <Logo className="h-10 w-auto" />
                        <span>ConU <span className="text-burgundy dark:text-[#e0687f]">Planner</span></span>
                    </Link>

                    <Links pathname={pathname} open={open} onMenu={() => setOpen(!open)} />

                    <div className="flex items-center gap-1 sm:gap-2">
                        <button type="button" aria-label="Search courses" title="Search courses (⌘K or Ctrl K)" onClick={() => { setOpen(false); setSearching(true); }} className="flex h-10 min-w-10 shrink-0 items-center justify-center gap-2 rounded-xl text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10 sm:border sm:border-slate-300 sm:px-3 sm:hover:border-burgundy sm:dark:border-white/20">
                            <Search size={18} aria-hidden /><span className="hidden sm:max-xl:inline min-[1360px]:inline">Find a course</span>
                        </button>
                        <span className="hidden sm:block"><ThemeToggle /></span>
                        {isLoaded && isSignedIn
                            ? <UserButton />
                            : <Link href="/login" className={`inline-flex min-h-10 items-center whitespace-nowrap rounded-xl bg-burgundy px-4 text-sm font-semibold text-white transition-[background-color,opacity] hover:bg-[#7a1d2f] ${isLoaded ? '' : 'opacity-0'}`}>Log in</Link>}
                        <button type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="all-tools" onClick={() => setOpen(!open)} className={`${iconButton} xl:hidden`}>{open ? <X size={22} /> : <Menu size={22} />}</button>
                    </div>
                </div>

                {open && (
                    <div id="all-tools" className="nav-panel absolute inset-x-0 top-full max-h-[calc(100dvh-73px)] overflow-y-auto border-b border-t border-slate-200 bg-white dark:border-white/10 dark:bg-black max-xl:h-[calc(100dvh-73px)]">
                        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
                            <div className="mb-5 flex items-center justify-between xl:hidden">
                                <Link href="/" onClick={close} aria-current={pathname === '/' ? 'page' : undefined} className={`flex min-h-11 items-center gap-3 px-2 text-lg font-bold ${pathname === '/' ? 'text-burgundy dark:text-[#e0687f]' : ''}`}><Home size={21} aria-hidden />Home</Link>
                                <span className="sm:hidden"><ThemeToggle /></span>
                            </div>
                            <div className="grid gap-x-14 gap-y-9 md:grid-cols-2">
                                {TOOLS.map(([title, tools]) => (
                                    <div key={title}>
                                        <p className="border-b-[3px] border-burgundy pb-2.5 text-xl font-extrabold tracking-tight">{title}</p>
                                        <ToolRows tools={tools} onPick={close} icons />
                                    </div>
                                ))}
                            </div>
                            <div className="mt-6 flex flex-wrap gap-x-7 gap-y-1 px-2">
                                {OTHER.map(([name, href]) => <Link key={href} href={href} onClick={close} className={`flex min-h-10 items-center font-semibold hover:text-burgundy dark:hover:text-rose-300 ${inactive}`}>{name}</Link>)}
                            </div>
                        </div>
                    </div>
                )}
            </header>
            {open && <div aria-hidden className="nav-shade fixed inset-0 z-[1000] hidden bg-black/30 dark:bg-black/60 xl:block" />}
            {searching && <SearchDialog onClose={() => setSearching(false)} />}
            <style>{`
                @media (prefers-reduced-motion: no-preference) {
                    .nav-panel { animation: nav-panel 240ms cubic-bezier(.2,.8,.2,1); }
                    .nav-shade { animation: nav-shade 200ms ease-out; }
                }
                @keyframes nav-panel { from { opacity: 0; clip-path: inset(0 0 40% 0); } to { clip-path: inset(0); } }
                @keyframes nav-shade { from { opacity: 0; } }
            `}</style>
        </>
    );
}
