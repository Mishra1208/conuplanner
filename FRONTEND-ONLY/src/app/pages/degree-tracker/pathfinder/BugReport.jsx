'use client';
import { useState } from 'react';
import { Button, Dialog, field } from './ui';

const GOOGLE_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbzS7dsgA_3Fv72I0CcCMwPKjeGAvHTbRZwL9AtLtiB7wIhq-K2JjrRBQhsqCybsv_Rs/exec';

export default function BugReport({ program, entry, onClose }) {
  const [form, setForm] = useState({ course: '', error: '', correctMethod: '' });
  const [status, setStatus] = useState('idle');
  const send = async (e) => {
    e.preventDefault();
    setStatus('sending');
    try {
      await fetch(GOOGLE_SCRIPT_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, ecp: entry === 'regular' ? 'No' : entry === 'ecp' ? 'Yes' : 'Mature Entry', program, type: 'bug-report', degree: program, timestamp: new Date().toLocaleString() }) });
      setStatus('sent');
    } catch { setStatus('failed'); }
  };
  const input = (key, label, required) => <label className="block text-sm font-medium">{label}<textarea rows={key === 'course' ? 1 : 3} required={required} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className={`${field} mt-1`} /></label>;
  return (
    <Dialog title="Report a mistake" subtitle={program} onClose={onClose}>
      {status === 'sent' ? <p role="status" className="py-6 text-center font-medium">Thank you. We will check it.</p> : (
        <form onSubmit={send} className="space-y-4">
          {input('course', 'Course, if it is about one')}
          {input('error', 'What is wrong?', true)}
          {input('correctMethod', 'What should it be?')}
          {status === 'failed' && <p role="alert" className="text-sm font-medium text-red-700 dark:text-red-400">It did not send. Check your connection and try again.</p>}
          <Button type="submit" look="primary" disabled={status === 'sending'}>{status === 'sending' ? 'Sending…' : 'Send report'}</Button>
        </form>
      )}
    </Dialog>
  );
}
