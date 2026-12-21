export const limits = { files: 8, perFile: 128 * 1024, total: 512 * 1024 } as const;
export const sections = ['Decisions', 'Blockers', 'Next steps'] as const;
export type Section = typeof sections[number];
export type Note = { id: string; name: string; text: string; bytes: number };
export type Evidence = { id: string; noteId: string; filename: string; line: number; quote: string; section: Section | 'Other' };
const markers: Record<Section, RegExp> = {
  Decisions: /\b(?:decisions?|decided|approved|agreed|in scope|out of scope|keep|deferred)\b/i,
  Blockers: /\b(?:blockers?|blocked|blocking|not verified|not passed|waiting on|cannot (?:ship|release))\b/i,
  'Next steps': /\b(?:next steps?|action items?|todo|owners?|owns|assigned to|follow.up)\b/i,
};
const heading = /^(?:decision|blocker|next step|action item|owner)s?$/i;
const titleCase = (value: string) => value.toLowerCase();
export const sample: Note[] = [
  { id: 'sample-decision', name: 'checkout-decisions.md', text: '# Decisions\n- Keep saved addresses in the pilot.\n- Guest checkout is out of scope.', bytes: 87 },
  { id: 'sample-release', name: 'release-tracker.txt', text: 'Blocker: Staging rollback is not verified.\nOwner: Priya owns the staging check.\nNext step: record the rollback result in REL-208.', bytes: 129 },
];

export function inspectNote(name: string, text: string) {
  const bytes = new TextEncoder().encode(text).byteLength;
  if (!/\.(?:txt|md)$/i.test(name)) return 'Choose a .txt or .md file.';
  if (!text.trim()) return 'This note is empty.';
  if (text.includes('\u0000')) return 'This does not look like a plain-text file.';
  if (bytes > limits.perFile) return 'A note can be at most 128 KB.';
  return { bytes };
}

export function readEvidence(notes: readonly Note[]): Evidence[] {
  const result: Evidence[] = [];
  for (const note of notes) {
    let current: Section | undefined;
    for (const [index, raw] of note.text.split(/\r\n|\r|\n/).entries()) {
      const quote = raw.trim();
      if (!quote) continue;
      const markdownHeading = /^#{1,6}\s+(.+)$/.exec(quote);
      const headingText = (markdownHeading?.[1] ?? quote).replace(/:\s*$/, '').trim();
      if (markdownHeading || heading.test(headingText)) {
        current = sections.find((section) => markers[section].test(headingText));
        continue;
      }
      const prefix = /^(?:[-*+]\s+)?(decision|blocker|next step|action item|owner)\s*:/i.exec(quote)?.[1];
      const section = (prefix && sections.find((s) => markers[s].test(prefix))) ||
        current || sections.find((s) => markers[s].test(quote)) || 'Other';
      result.push({ id: note.id + ':' + (index + 1), noteId: note.id, filename: note.name, line: index + 1, quote, section });
    }
  }
  return result;
}

export function findEvidence(evidence: readonly Evidence[], keyword: string) {
  const terms = titleCase(keyword.trim()).split(/\s+/).filter(Boolean);
  return evidence.filter((row) => terms.every((term) => titleCase(row.quote + ' ' + row.filename).includes(term)));
}

export function formatHandoff(evidence: readonly Evidence[], selected: readonly string[], isSample: boolean) {
  const approved = evidence.filter((row) => selected.includes(row.id));
  if (!approved.length) return '';
  return [
    'ANIMA | Project handoff',
    isSample ? 'Fictional sample workspace.' : 'Prepared from notes selected by the reviewer.',
    'These are source excerpts, not verified facts. Review disagreements before acting.',
    ...([...sections, 'Other'] as const).flatMap((section) => {
      const lines = approved.filter((row) => row.section === section);
      return lines.length ? [section.toUpperCase(), ...lines.map((r) => '> ' + r.quote + '\n  Source: ' + r.filename.replace(/[\r\n]/g, ' ') + ':' + r.line)] : [];
    }),
  ].join('\n\n') + '\n';
}
