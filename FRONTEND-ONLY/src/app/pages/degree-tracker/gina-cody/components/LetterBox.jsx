'use client';
import { useState } from 'react';
import { FileText, ShieldCheck } from 'lucide-react';
import { parseLetter } from '@/lib/pathfinder/letter.mjs';
import { course } from '@/lib/pathfinder/rules.mjs';
import { Button, Note, factsFrom, field, loadCatalogue, muted } from './ui';

const KINDS = [['', 'Choose one'], ['must', 'I must take it'], ['credit', 'I got credit for it'], ['exempt', 'Exempt, no credit'], ['skip', 'Ignore it']];

async function readPdf(file) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/legacy/build/pdf.worker.min.mjs', import.meta.url).toString();
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  let text = '';
  for (let n = 1; n <= pdf.numPages; n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    text += items.map((i) => i.str + (i.hasEOL ? '\n' : ' ')).join('') + '\n';
  }
  return text;
}

export default function LetterBox({ entry, onEntry, onApply }) {
  const [text, setText] = useState('');
  const [rows, setRows] = useState(null);
  const [found, setFound] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const read = async (source) => {
    const list = await loadCatalogue();
    const result = parseLetter(source, (c) => !!course(c) || !!list[c]);
    setFound(result.entry);
    setRows(result.courses.map((c) => ({ code: c.code, kind: c.kind ?? '', title: course(c.code)?.t ?? list[c.code][0], facts: factsFrom(list[c.code]) })));
    setMessage(result.courses.length ? '' : 'No course codes found. If your letter is a scanned picture, type the codes instead, for example: Exempt: MATH 203');
  };
  const run = async (job) => {
    setBusy(true); setMessage('');
    try { await job(); } catch { setMessage('This file could not be read. Copy the text of the letter and paste it below instead.'); }
    setBusy(false);
  };
  const apply = () => {
    const unused = onApply(rows.filter((r) => r.kind && r.kind !== 'skip'));
    setRows(null); setText(''); setFound(null);
    setMessage(unused.length ? `Added to your plan, except ${unused.join(', ')}: we could not match ${unused.length > 1 ? 'them' : 'it'} to a requirement. Ask your advisor where ${unused.length > 1 ? 'they count' : 'it counts'}.` : 'Added to your plan.');
  };

  return (
    <div>
      <p className={`flex items-start gap-2 text-sm ${muted}`}><ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" />Your letter is read on this device only. It is never uploaded or saved.</p>
      {!rows && (
        <div className="mt-4 space-y-3">
          <label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-100 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-burgundy dark:border-white/15 dark:hover:bg-white/5">
            <FileText size={16} />{busy ? 'Reading…' : 'Open a PDF letter'}
            <input type="file" accept="application/pdf" className="sr-only" disabled={busy} onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ''; if (file) run(async () => read(await readPdf(file))); }} />
          </label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} aria-label="Letter text" className={field} placeholder={'Or paste the part that lists courses, for example:\nExemptions: MATH 203, CHEM 205\nDeficiencies: PHYS 205'} />
          <Button disabled={!text.trim() || busy} onClick={() => run(() => read(text))}>Find my courses</Button>
        </div>
      )}
      {found && found !== entry && (
        <Note tone="warn" className="mt-4">
          <p>Your letter mentions the {found === 'ecp' ? 'Extended Credit Program' : 'Mature Entry program'}.</p>
          <Button className="mt-2" onClick={() => onEntry(found)}>Use {found === 'ecp' ? 'Extended Credit Program' : 'Mature Entry'}</Button>
        </Note>
      )}
      {rows?.length > 0 && (
        <div className="mt-4">
          <p className="text-sm font-semibold">Check each course against your letter</p>
          <ul className="mt-2 divide-y divide-slate-200 dark:divide-white/10">
            {rows.map((r, n) => (
              <li key={r.code} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="min-w-0 text-sm"><b>{r.code}</b> <span className={muted}>{r.title}</span></span>
                <select aria-label={`What the letter says about ${r.code}`} value={r.kind} onChange={(e) => setRows(rows.map((x, i) => (i === n ? { ...x, kind: e.target.value } : x)))} className={`${field} !w-auto !py-1.5 ${r.kind ? '' : '!border-amber-500'}`}>
                  {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </li>
            ))}
          </ul>
          <p className={`mt-2 text-sm ${muted}`}>Credit counts toward your degree. An exemption does not: you skip the course but replace its credits with another one.</p>
          <div className="mt-3 flex gap-2">
            <Button look="primary" disabled={rows.some((r) => !r.kind)} onClick={apply}>Use these courses</Button>
            <Button look="quiet" onClick={() => { setRows(null); setFound(null); }}>Start over</Button>
          </div>
        </div>
      )}
      {rows?.length === 0 && <Button className="mt-4" onClick={() => setRows(null)}>Try again</Button>}
      {message && <p role="status" className="mt-3 text-sm font-medium">{message}</p>}
    </div>
  );
}
