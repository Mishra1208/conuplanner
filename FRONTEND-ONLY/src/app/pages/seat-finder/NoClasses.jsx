'use client';
import Link from 'next/link';
import { Button, muted } from '../degree-tracker/pathfinder/ui';

/** Courses of the same subject with the closest numbers. */
function closest(course, courses) {
    const [subject, number] = course.split(' ');
    const apart = (code) => Math.abs(parseInt(code.split(' ')[1], 10) - parseInt(number, 10));
    return courses.map(([code]) => code).filter((code) => code.startsWith(`${subject} `)).sort((a, b) => apart(a) - apart(b)).slice(0, 4);
}

/** Shown when a search finds no class: either the course is not offered this term, or the code is not a course. */
export default function NoClasses({ course, term, courses, onPick }) {
    const exists = courses?.some(([code]) => code === course);
    const near = courses && !exists ? closest(course, courses) : [];
    return (
        <div className="py-12 text-center">
            <p className="text-lg font-semibold">{!courses || exists ? `${course} has no classes in ${term}` : `We can’t find ${course} in the course list`}</p>
            {exists && <p className={`mt-2 text-sm ${muted}`}>Try another term above, or <Link href={`/pages/courses/descriptions#${course.replace(' ', '-')}`} className="font-semibold text-slate-900 underline underline-offset-2 dark:text-white">read about the course</Link>.</p>}
            {courses && !exists && <p className={`mt-2 text-sm ${muted}`}>{near.length ? 'Check the number, or try one close to it.' : 'Check the letters, or pick a course from the list as you type.'}</p>}
            {near.length > 0 && <div className="mt-5 flex flex-wrap justify-center gap-2">{near.map((code) => <Button key={code} className="min-h-9 px-4 py-1" onClick={() => onPick(code)}>{code}</Button>)}</div>}
        </div>
    );
}
