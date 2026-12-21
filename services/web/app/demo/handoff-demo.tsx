'use client';

import Link from 'next/link';
import { useState } from 'react';
import { makeBrief, resolveScenario, scenarios, sources, type Scenario, type SourceId } from '@/lib/handoff-demo';
import styles from './handoff.module.css';

const allSources = sources.map((item) => item.id);

export default function HandoffDemo() {
  const [scenario, setScenario] = useState<Scenario>(scenarios[1]);
  const [enabled, setEnabled] = useState<SourceId[]>(allSources);
  const [notice, setNotice] = useState('');
  const answer = resolveScenario(scenario, enabled);

  function toggle(id: SourceId) {
    setEnabled((list) => list.includes(id) ? list.filter((item) => item !== id) : [...list, id]);
    setNotice('');
  }

  function exportBrief() {
    const href = URL.createObjectURL(new Blob([makeBrief(enabled)], { type: 'text/markdown;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = href;
    anchor.download = 'anima-checkout-handoff.md';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(href), 1000);
    setNotice('Sample handoff downloaded.');
  }

  return (
    <main className={styles.demo}>
      <div className={styles.shell}>
        <nav className={styles.top} aria-label="Demo navigation">
          <Link href="/" className={styles.brand}><span aria-hidden="true">A</span> ANIMA</Link>
          <span className={styles.note}>GUIDED DEMO <span aria-hidden="true">/</span> SAMPLE DATA</span>
        </nav>
        <header className={styles.hero}>
          <p className={styles.kicker}>PROJECT HANDOFF <span>01 / CHECKOUT PILOT</span></p>
          <h1>Pick up where the<br className={styles.break} /> last engineer left off.</h1>
          <p>Find the decision, the blocker, and who owns the next step. Then open the source and check it yourself.</p>
        </header>
        <div className={styles.board}>
          <section className={styles.questions} aria-labelledby="questions">
            <h2 id="questions">01 <span>Choose a question</span></h2>
            <ul>{scenarios.map((item) => (
              <li key={item.id}>
                <button type="button" aria-pressed={scenario.id === item.id} onClick={() => {setScenario(item); setNotice('');}}>
                  {item.question}<span aria-hidden="true">↗</span>
                </button>
              </li>
            ))}</ul>
          </section>
          <section className={styles.answer} aria-labelledby="answer">
            <h2 id="answer">02 <span>Read the answer</span></h2>
            <div aria-live="polite" aria-atomic="true">
              <div className={answer.status === 'supported' ? styles.supported : styles.unverified}>
                {answer.status === 'supported' ? 'Supported by sample records' : 'Not verified'}
              </div>
              <p className={styles.answerText}>{answer.answer}</p>
              {answer.missing.length > 0 && <p className={styles.note}>Missing source: {answer.missing.join(', ')}</p>}
            </div>
            {answer.citations.map((s) => (
              <details key={s.id} className={styles.citation}>
                <summary>{s.id} <span>{s.title}</span></summary>
                <blockquote>{s.excerpt}</blockquote>
              </details>
            ))}
          </section>
          <section className={styles.sources} aria-labelledby="sources">
            <h2 id="sources">03 <span>Test the evidence</span></h2>
            <p>Turn off a cited source. See ANIMA stop short of a claim it can’t support.</p>
            <ul>{sources.map((s) => (
              <li key={s.id}><label><input type="checkbox" checked={enabled.includes(s.id)} onChange={() => toggle(s.id)} />
                <span><b>{s.title}</b><small>{s.id} · {s.kind} · {s.date}</small></span>
              </label></li>
            ))}</ul>
            <button type="button" className={styles.reset} onClick={() => {setEnabled(allSources); setScenario(scenarios[1]); setNotice('Demo reset.');}}>Reset sample</button>
          </section>
        </div>
        <footer className={styles.footer}>
          <div><h2>Take the handoff with you.</h2><p>Fictional records and scripted answers. No sign-in, camera, or live AI calls.</p></div>
          <button type="button" className={styles.export} onClick={exportBrief}>Download handoff <span aria-hidden="true">↓</span></button>
        </footer>
        <p role="status" className={styles.status}>{notice}</p>
      </div>
    </main>
  );
}
