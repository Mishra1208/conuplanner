'use client';
import { loadCourses } from '@/lib/courseList';
import { termChoices } from '@/lib/terms.mjs';
import { refreshTerms } from '@/lib/useTerms';

// What Clara reads. The big lists are files made with the site, and each is asked for once, when a question needs it.
const kept = new Map();
const get = (path) => {
    if (!kept.has(path)) kept.set(path, fetch(path).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${path} answered ${r.status}`)))).catch((err) => { kept.delete(path); throw err; }));
    return kept.get(path);
};

export const data = {
    courses: loadCourses,
    words: () => get('/course-words.json'),
    prereqs: () => get('/prereqs.json'),
    details: (subject) => get(`/course-details/${subject}`),
    grades: () => get('/grades.json'),
    terms: async () => { await refreshTerms(); return termChoices(); },
    // Seats change, so they are never kept here.
    seats: async (term, subject, number) => {
        const res = await fetch('/api/check-seats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ term, subject, number }) });
        if (!res.ok) throw new Error(`Seats answered ${res.status}`);
        return (await res.json()).data ?? [];
    },
    facts: async (term, subject, number) => (await (await fetch(`/api/seat-facts?${new URLSearchParams({ term, subject, number })}`)).json()).classes ?? {},
    professors: async (name) => (name.trim().length < 2 ? [] : (await get(`/api/professors?q=${encodeURIComponent(name)}`)).professors),
};
