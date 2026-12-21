export const sources = [
  {
    id: 'ADR-014', title: 'Checkout decision log', kind: 'Decision record', date: 'Dec 16',
    excerpt: 'Saved addresses are in scope for the pilot. Guest checkout will stay behind its feature flag until the address migration passes in staging.',
  },
  {
    id: 'REL-208', title: 'Release readiness tracker', kind: 'Work item', date: 'Dec 18',
    excerpt: 'Open blocker: address migration rollback has not been verified in staging. Priya owns the verification. No production release until it passes.',
  },
  {
    id: 'RUN-031', title: 'Staging verification runbook', kind: 'Runbook', date: 'Dec 18',
    excerpt: 'Run the migration against the staging snapshot, validate saved addresses, then roll back and verify the original rows are still intact. Record the result in REL-208.',
  },
] as const;
export type SourceId = (typeof sources)[number]['id'];

export const scenarios = [
  {
    id: 'decision', question: 'What did we decide about checkout?',
    answer: 'Saved addresses are in the pilot. Guest checkout stays behind a feature flag until the address migration passes in staging.',
    ids: ['ADR-014'],
  },
  {
    id: 'blocker', question: 'What is blocking the release?',
    answer: 'The staging rollback has not been verified. Priya owns that check. The release remains blocked until it passes.',
    ids: ['REL-208'],
  },
  {
    id: 'handoff', question: 'What should the next engineer do?',
    answer: 'Run the address migration on the staging snapshot, validate saved addresses, and verify rollback. Record the result in REL-208 so Priya can close the release blocker.',
    ids: ['REL-208', 'RUN-031'],
  },
  {
    id: 'date', question: 'When will we ship to production?',
    answer: null, ids: [],
  },
] as const satisfies readonly {
  id: string;
  question: string;
  answer: string | null;
  ids: readonly SourceId[];
}[];
export type Scenario = (typeof scenarios)[number];

export function resolveScenario(scenario: Scenario, available: readonly SourceId[]) {
  const missing = scenario.ids.filter((id) => !available.includes(id));
  if (scenario.answer === null || missing.length > 0) {
    return {
      status: 'unverified' as const,
      answer: missing.length
        ? 'There is not enough enabled evidence to answer this. Restore the missing source or check the original record.'
        : 'The sample records do not give a production date. The release tracker has a blocker, not a schedule.',
      citations: [],
      missing,
    };
  }
  const citations = sources.filter((source) => scenario.ids.some((id) => id === source.id));
  return { status: 'supported' as const, answer: scenario.answer, citations, missing: [] };
}

export function makeBrief(available: readonly SourceId[]) {
  return [
    '# ANIMA · Checkout pilot handoff',
    'Fictional sample data. Generated from a guided demo, not a live account.',
    ...scenarios.map((scenario) => {
      const result = resolveScenario(scenario, available);
      return [
        '## ' + scenario.question,
        result.status === 'supported' ? 'Supported by sample records' : 'Not verified',
        result.answer,
        ...result.citations.map((s) => '- ' + s.id + ' · ' + s.title + ': ' + s.excerpt),
        ...(result.missing.length ? ['Missing: ' + result.missing.join(', ')] : []),
      ].join('\n');
    }),
  ].join('\n\n');
}
