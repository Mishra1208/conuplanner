'use client';
import { useEffect, useState } from 'react';

const RECENT = 'conu-planner:recent-courses';
let list = null; // the course list, asked for once, when a page first needs it

export const loadCourses = () => (list ??= fetch('/course-list.json').then((r) => (r.ok ? r.json() : Promise.reject(new Error('no list')))).catch(() => { list = null; return []; }));

const read = () => {
    try { return JSON.parse(localStorage.getItem(RECENT) ?? '[]').filter((c) => typeof c === 'string').slice(0, 3); } catch { return []; }
};
/** The last three courses someone looked at, kept on their own device. */
export function useRecent() {
    const [recent, setRecent] = useState([]);
    useEffect(() => setRecent(read()), []);
    const remember = (code) => {
        const next = [code, ...read().filter((c) => c !== code)].slice(0, 3);
        setRecent(next);
        try { localStorage.setItem(RECENT, JSON.stringify(next)); } catch { /* storage is off */ }
    };
    return [recent, remember];
}
