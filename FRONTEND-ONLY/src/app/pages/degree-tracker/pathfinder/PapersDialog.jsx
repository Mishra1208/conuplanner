'use client';
import { ExternalLink, FileDown } from 'lucide-react';
import { documentsFor } from '@/lib/pathfinder/documents.mjs';
import { programLabel } from '@/lib/pathfinder/programs.mjs';
import { Dialog, muted } from './ui';

const row = 'group flex min-h-14 items-center gap-3 px-1 py-3 hover:text-burgundy focus-visible:outline focus-visible:outline-2 focus-visible:outline-burgundy dark:hover:text-rose-300';
const Item = ({ url, name, hint, Icon }) => (
  <li><a href={url} target="_blank" rel="noopener noreferrer" className={row}><span className="flex-1"><span className="block font-semibold">{name}</span><span className={`block text-sm ${muted}`}>{hint}</span></span><Icon size={19} className="shrink-0 text-slate-500 group-hover:text-current" /></a></li>
);

export default function PapersDialog({ program, entry, second, onClose }) {
  const { files, page, rules, more } = documentsFor(program.id, entry, second?.id);
  return (
    <Dialog title="Official course requirements" subtitle={programLabel(program)} onClose={onClose}>
      <p className={`mb-2 text-sm ${muted}`}>{files.length ? 'These open on Concordia’s website, where you can save or print them.' : 'Concordia has no PDF for this program. The full list is in its calendar.'}</p>
      <ul className="divide-y divide-slate-200 dark:divide-white/10">
        {files.map((f) => <Item key={f.url} {...f} hint={f.hint ?? 'PDF'} Icon={FileDown} />)}
        {more && <Item url={more} name="Minor requirements" hint="Concordia web page" Icon={ExternalLink} />}
        {rules && <Item url={rules} name="Extra first-year courses" hint="Calendar page" Icon={ExternalLink} />}
        <Item url={page} name={files.length ? 'All documents for this program' : 'Official requirements'} hint="Concordia web page" Icon={ExternalLink} />
      </ul>
    </Dialog>
  );
}
