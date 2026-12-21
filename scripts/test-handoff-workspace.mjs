import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inspectNote, readEvidence, findEvidence, formatHandoff, limits, sample } from '../services/web/lib/handoff-workspace.ts';
const note = (text, name = 'plan.md', id = 'plan') => ({id, name, text, bytes:new TextEncoder().encode(text).byteLength});

test('accepts Unicode text and rejects invalid, empty, binary and oversized files', () => {
  assert.deepEqual(inspectNote('देव.md', 'न'), {bytes:3});
  assert.equal(typeof inspectNote('a.pdf','hi'), 'string');
  assert.equal(typeof inspectNote('a.txt',' \n'), 'string');
  assert.equal(typeof inspectNote('a.txt','a\0b'), 'string');
  assert.equal(typeof inspectNote('a.txt','a'.repeat(limits.perFile+1)), 'string');
});
test('preserves file identity, line references, and exact text including Markdown bullets', () => {
  const records = readEvidence([note('# Decisions\r\n\r\n- Keep saved addresses.\r\nNext step: Test a rollback.')]);
  assert.deepEqual(records.map(({filename,line,quote,section}) => [filename,line,quote,section]), [
    ['plan.md',3,'- Keep saved addresses.','Decisions'], ['plan.md',4,'Next step: Test a rollback.','Next steps'],
  ]);
});
test('does not auto-resolve disagreements or select search results', () => {
  const rows = readEvidence([note('Decision: Ship on Tuesday.'), note('Decision: Do not ship on Tuesday.', 'other.txt', 'other')]);
  assert.equal(findEvidence(rows,'tuesday ship').length,2);
  assert.equal(findEvidence(rows,'wednesday').length,0);
  assert.equal(formatHandoff(rows,[],false),'');
});
test('exports only selected existing rows with provenance, and labels sample', () => {
  const rows = readEvidence(sample);
  const included = rows.find((r) => r.section === 'Blockers');
  const reply = formatHandoff(rows,[included.id, 'made-up'],true);
  assert.match(reply,/Fictional sample workspace/);
  assert.match(reply,/release-tracker\.txt:1/);
  assert.doesNotMatch(reply,/Guest checkout|Priya|made-up/);
  assert.equal(formatHandoff(rows.filter((row) => row.id !== included.id),[included.id],true),'');
});
