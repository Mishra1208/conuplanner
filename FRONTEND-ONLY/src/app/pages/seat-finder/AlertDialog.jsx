'use client';
import { useState } from 'react';
import { sectionName } from '@/lib/seatFacts.mjs';
import { Button, Dialog, Note, field, muted } from '../degree-tracker/pathfinder/ui';

export default function AlertDialog({ course, section, reserved, email: known, onClose }) {
    const [email, setEmail] = useState(known);
    const [state, setState] = useState({ step: 'idle', error: '' });

    const subscribe = async (e) => {
        e.preventDefault();
        setState({ step: 'sending', error: '' });
        try {
            const res = await fetch('/api/alerts/subscribe', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: email.toLowerCase().trim(),
                    term: course.term,
                    subject: course.subject,
                    courseNumber: course.number,
                    classNumber: section.classNbr,
                    initialStatus: section.status.toLowerCase(),
                }),
            });
            const data = await res.json();
            if (!data.success) throw new Error(data.error || data.message || 'The alert was not saved. Try again.');
            setState({ step: 'done', error: '' });
        } catch (error) {
            setState({ step: 'idle', error: error.message });
        }
    };

    return (
        <Dialog title="Email me when it opens" subtitle={`${course.subject} ${course.number}, ${sectionName(section.section).name}, class ${section.classNbr}`} onClose={onClose}>
            {state.step === 'done' ? (
                <div role="status" className="space-y-4 py-2">
                    <p className="font-semibold">Your alert is set.</p>
                    <p className={`text-sm ${muted}`}>We check regularly and email {email} when something opens.</p>
                    <Button look="primary" onClick={onClose}>Close</Button>
                </div>
            ) : (
                <form onSubmit={subscribe} className="space-y-4">
                    {reserved && <Note tone="warn">This class has reserved seats. It may open for those students only.</Note>}
                    <label className="block text-sm font-medium">Email
                        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={`${field} mt-1`} />
                    </label>
                    <p className={`text-sm leading-relaxed ${muted}`}>You get one email per alert. If the seat is gone before you register, you can set a new one here.</p>
                    {state.error && <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">{state.error}</p>}
                    <Button type="submit" look="primary" disabled={state.step === 'sending'}>{state.step === 'sending' ? 'Saving…' : 'Set alert'}</Button>
                </form>
            )}
        </Dialog>
    );
}
