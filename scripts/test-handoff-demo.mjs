import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeBrief, resolveScenario, scenarios, sources } from '../services/web/lib/handoff-demo.ts';

const ids = sources.map((source) => source.id);
for (let mask = 0; mask < (1 << ids.length); mask++) {
  const enabled = ids.filter((_, index) => mask & (1 << index));
  for (const scenario of scenarios) {
    test(scenario.id + ' with sources ' + (enabled.join(', ') || '(none)'), () => {
      const result = resolveScenario(scenario, enabled);
      const supported = scenario.answer !== null && scenario.ids.every((id) => enabled.includes(id));
      assert.equal(result.status, supported ? 'supported' : 'unverified');
      assert.deepEqual(result.citations.map((source) => source.id), supported ? [...scenario.ids] : []);
      assert.deepEqual(result.missing, scenario.ids.filter((id) => !enabled.includes(id)));
    });
  }
  test('export with sources ' + (enabled.join(', ') || '(none)'), () => {
    const brief = makeBrief(enabled);
    assert.match(brief, /Fictional sample data/);
    assert.match(brief, /When will we ship to production\?\nNot verified/);
    for (const record of sources) {
      const shouldCite = scenarios.some((scenario) =>
        scenario.ids.includes(record.id) && scenario.ids.every((id) => enabled.includes(id)));
      assert.equal(brief.includes(record.excerpt), shouldCite);
    }
  });
}
