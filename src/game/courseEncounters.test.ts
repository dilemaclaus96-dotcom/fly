import assert from 'node:assert/strict';
import test from 'node:test';
import { MAPS } from './airCatalog';
import {
  buildInterleavedEncounterSequence,
  buildMapEncounterSpecs,
  getMapEncounterMix,
} from './courseEncounters';

test('all 30 maps keep distinct encounter compositions', () => {
  assert.equal(MAPS.length, 30);
  const signatures = new Set<string>();

  for (const map of MAPS) {
    const mix = getMapEncounterMix(map);
    const entries = Object.entries(mix.counts).filter(([, count]) => (count ?? 0) > 0);
    assert.equal(entries.length, 3, `Map ${map.index} (${map.id}) must use exactly three challenge mechanics`);

    const signature = entries
      .map(([kind, count]) => `${kind}:${count}`)
      .sort()
      .join('|');
    assert.equal(signatures.has(signature), false, `Map ${map.index} (${map.id}) repeats another map's encounter composition`);
    signatures.add(signature);

    const sequence = buildInterleavedEncounterSequence(mix.counts);
    const specs = buildMapEncounterSpecs(map, 15, 1 + map.difficultyTier * 0.04);
    assert.equal(specs.length, sequence.length, `Map ${map.index} encounter sequence/spec count mismatch`);

    for (const [kind, expected] of entries) {
      assert.equal(sequence.filter((item) => item === kind).length, expected);
      assert.equal(specs.filter((spec) => spec.kind === kind).length, expected);
    }

    assert.equal(new Set(specs.map((spec) => spec.id)).size, specs.length, `Map ${map.index} has duplicate encounter IDs`);
    assert.ok(specs.every((spec) => Number.isFinite(spec.t) && spec.t > 0 && spec.t < 1));
  }

  assert.equal(signatures.size, 30, 'Every production map must have its own encounter composition');
});
