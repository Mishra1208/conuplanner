"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

function readTheme() {
  if (typeof window === "undefined") return "light";
  // 1) DOM (truth) 2) localStorage 3) cookie 4) system
  const dom = document.documentElement.getAttribute("data-theme");
  if (dom === "dark" || dom === "light") return dom;

  try {
    const ls = localStorage.getItem("theme");
    if (ls === "dark" || ls === "light") return ls;
  } catch { }

  try {
    const m = document.cookie.match(/(?:^|; )theme=(dark|light)/);
    if (m && m[1]) return m[1];
  } catch { }

  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function applyTheme(next) {
  const root = document.documentElement;
  root.dataset.theme = next;
  root.style.colorScheme = next;

  // persist everywhere (cookie must be site-wide so SSR sees it on any route)
  try { localStorage.setItem("theme", next); } catch { }
  try {
    document.cookie = `theme=${next}; Path=/; Max-Age=31536000; SameSite=Lax`;
  } catch { }
}

export default function ThemeToggle() {
  const [theme, setTheme] = useState("light");

  useEffect(() => {
    const t = readTheme();
    applyTheme(t);
    setTheme(t);
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    applyTheme(next);
  }

  const next = theme === "dark" ? "light" : "dark";
  const Icon = theme === "dark" ? Sun : Moon;
  return (
    <button type="button" aria-label={`Switch to ${next} mode`} title={`Switch to ${next} mode`} onClick={toggle} className="grid h-10 w-10 place-items-center rounded-lg text-slate-700 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10">
      <Icon size={19} />
    </button>
  );
}
