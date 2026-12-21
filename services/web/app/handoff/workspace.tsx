'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';
import { findEvidence, formatHandoff, inspectNote, limits, readEvidence, sample, sections, type Evidence, type Note } from '@/lib/handoff-workspace';
import styles from './workspace.module.css';

export default function Workspace() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [mode, setMode] = useState<'empty' | 'local' | 'sample'>('empty');
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState<Evidence['section'] | 'All'>('All');
  const [selected, setSelected] = useState<string[]>([]);
  const [pasted, setPasted] = useState('');
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [visibleCount, setVisibleCount] = useState(20);
  const serial = useRef(0);
  const evidence = useMemo(() => readEvidence(notes), [notes]);
  const visible = useMemo(() => findEvidence(evidence, keyword).filter((row) => category === 'All' || row.section === category), [evidence, keyword, category]);
  const approved = useMemo(() => evidence.filter((row) => selected.includes(row.id)), [evidence, selected]);

  function reset(nextMode: 'empty' | 'sample') {
    setNotes(nextMode === 'sample' ? sample : []);
    setMode(nextMode);
    setSelected([]);
    setPasted('');
    setName('');
    setKeyword('');
    setCategory('All');
    setVisibleCount(20);
    setMessage(nextMode === 'sample' ? 'Fictional sample loaded.' : 'Workspace cleared.');
  }

  function add(entries: { filename: string; content: string }[], rejected: string[] = []) {
    const next = mode === 'sample' ? [] : [...notes];
    let size = next.reduce((sum, note) => sum + note.bytes, 0);
    const errors = [...rejected];
    let added = 0;
    for (const { filename, content } of entries) {
      const checked = inspectNote(filename, content);
      if (typeof checked === 'string') { errors.push(filename + ': ' + checked); continue; }
      if (next.length >= limits.files || size + checked.bytes > limits.total) {
        errors.push(filename + ': workspace limit reached.'); continue;
      }
      if (next.some((note) => note.name.toLowerCase() === filename.toLowerCase())) {
        errors.push(filename + ': this source name is already in use.'); continue;
      }
      next.push({ id: 'local-' + (++serial.current), name: filename, text: content, bytes: checked.bytes });
      size += checked.bytes;
      added++;
    }
    if (added) {
      if (mode === 'sample') setSelected([]);
      setNotes(next); setMode('local'); setVisibleCount(20); setCategory('All'); setKeyword('');
    }
    setMessage([added ? added + (added === 1 ? ' note added.' : ' notes added.') : '', ...errors].filter(Boolean).join(' '));
    return added > 0;
  }

  async function importFiles(files: File[]) {
    if (!files.length) return;
    setBusy(true);
    const entries: { filename: string; content: string }[] = [];
    const failed: string[] = files.length > limits.files ? ['Only the first eight selected files were checked.'] : [];
    for (const file of files.slice(0, limits.files)) {
      if (file.size > limits.perFile || !/\.(txt|md)$/i.test(file.name)) {
        failed.push(file.name + ': choose a .txt or .md file up to 128 KB.');
        continue;
      }
      try {
        entries.push({ filename: file.name, content: new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()) });
      } catch { failed.push(file.name + ': could not read UTF-8 text.'); }
    }
    add(entries, failed);
    setBusy(false);
  }

  function remove(note: Note) {
    setNotes((list) => list.filter((n) => n.id !== note.id));
    setSelected((list) => list.filter((id) => !id.startsWith(note.id + ':')));
    setMessage(note.name + ' removed along with any excerpts from it.');
  }

  function download() {
    const text = formatHandoff(evidence, selected, mode === 'sample');
    if (!text) return;
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'anima-project-handoff.txt';
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage('Handoff downloaded. It includes only the excerpts you selected.');
  }

  return (
    <main className={styles.workspace}>
      <div className={styles.shell}>
        <nav className={styles.nav} aria-label="Workspace navigation"><Link href="/">ANIMA</Link><span>PRIVATE BY DEFAULT</span></nav>
        <header className={styles.hero}>
          <p className={styles.kicker}>01 / PROJECT HANDOFF</p>
          <h1>Turn project notes<br /> into a handoff.</h1>
          <p>Bring your notes, surface the exact lines that matter, and decide what the next engineer needs to see.</p>
        </header>
        <div className={styles.layout}>
          <section className={styles.panel} aria-labelledby="bring">
            <h2 id="bring">01 <span>Add sources</span></h2>
            <p>Notes stay in this tab until you close or refresh it. No upload, account, or AI service.</p>
            {mode === 'sample' && <p className={styles.flag}>Fictional sample. Importing your first note replaces it.</p>}
            <label className={styles.upload}>Import TXT / Markdown <input type="file" accept=".txt,.md,text/plain,text/markdown" multiple disabled={busy} onChange={(e) => { const files = Array.from(e.currentTarget.files ?? []); e.currentTarget.value = ''; void importFiles(files); }} /></label>
            <details>
              <summary>Paste a note instead</summary>
              <form onSubmit={(e) => { e.preventDefault(); if (busy) return; const filename = (name.trim() || 'Meeting note') + '.txt'; if(add([{filename, content:pasted}])) {setPasted('');setName('');} }}>
                <label>Note name <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder="Release sync" /></label>
                <label>Note text <textarea value={pasted} rows={5} maxLength={limits.perFile} onChange={(e) => setPasted(e.target.value)} placeholder="Blocker: Rollback is not verified." required /></label>
                <button type="submit" disabled={busy}>Add note</button>
              </form>
            </details>
            <p className={styles.small}>Up to 8 files · 128 KB each · 512 KB total</p>
            {notes.length > 0 && <ul className={styles.notes}>{notes.map((note) => <li key={note.id}><span>{note.name}</span><button type="button" disabled={busy} aria-label={'Remove ' + note.name} onClick={() => remove(note)}>Remove</button></li>)}</ul>}
            {!notes.length && <button type="button" disabled={busy} onClick={() => reset('sample')}>Try sample notes</button>}
            {notes.length > 0 && <button type="button" disabled={busy} onClick={() => reset('empty')}>Clear workspace</button>}
          </section>
          <section className={styles.panel} aria-labelledby="review">
            <h2 id="review">02 <span>Review evidence</span></h2>
            <p>These are source excerpts, grouped by keywords. Check their meaning and any disagreements before including them.</p>
            <label>Search source lines <input type="search" value={keyword} onChange={(e) => {setKeyword(e.target.value);setVisibleCount(20);}} placeholder="e.g. staging rollback" /></label>
            <div className={styles.filters} aria-label="Evidence categories">{(['All', ...sections, 'Other'] as const).map((value) => <button type="button" aria-pressed={category === value} key={value} onClick={() => {setCategory(value);setVisibleCount(20);}}>{value}</button>)}</div>
            <p className={styles.small} aria-live="polite">{visible.length} matching source {visible.length === 1 ? 'line' : 'lines'}</p>
            {!visible.length && <p>{notes.length ? 'No evidence found for this filter. Try another search or add a source.' : 'Import a note to see its lines here.'}</p>}
            <ul className={styles.results}>{visible.slice(0, visibleCount).map((row) => (
              <li key={row.id}>
                <div className={styles.source}>{row.filename}:{row.line} <span>{row.section}</span></div>
                <blockquote>{row.quote}</blockquote>
                <button type="button" aria-pressed={selected.includes(row.id)} aria-label={(selected.includes(row.id) ? 'Remove excerpt ' : 'Include excerpt ') + row.filename + ' line ' + row.line}
                  onClick={() => setSelected((list) => list.includes(row.id) ? list.filter((id) => id !== row.id) : [...list, row.id])}>
                  {selected.includes(row.id) ? '✓ Included' : '+ Include excerpt'}
                </button>
              </li>
            ))}</ul>
            {visible.length > visibleCount && <button type="button" onClick={() => setVisibleCount((n) => n + 20)}>Show more lines</button>}
          </section>
          <section className={styles.panel} aria-labelledby="export">
            <h2 id="export">03 <span>Deliver handoff</span></h2>
            <p>{approved.length ? approved.length + ' selected excerpts. The export preserves their source names and line numbers.' : 'Review and include at least one excerpt to prepare a handoff.'}</p>
            {approved.length > 0 && <ol className={styles.selected}>{approved.map((row) => <li key={row.id}><b>{row.filename}:{row.line}</b><span>{row.quote}</span></li>)}</ol>}
            <button className={styles.primary} type="button" disabled={!approved.length} onClick={download}>Download handoff ↓</button>
          </section>
        </div>
        <p role="status" className={styles.status}>{busy ? 'Reading files in this tab…' : message}</p>
        <div className={styles.footer}><Link href="/demo">View guided example ↗</Link><span>Source text is shown as plain text, never interpreted as commands.</span></div>
      </div>
    </main>
  );
}
