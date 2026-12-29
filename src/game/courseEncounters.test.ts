import assert from 'node:assert/strict';
import test from 'node:test';
import { MAPS } from './airCatalog';
import {
  buildInterleavedEncounterSequence,
  buildMapEncounterSpecs,
  getMapEncounterMix,
  getMapSurfaceDangerKind,
  SET_PIECE_CATALOG_21,
} from './courseEncounters';

test('every map defines at most 3 active encounter mechanics and builds valid spline-ordered specs', () => {
  assert.ok(SET_PIECE_CATALOG_21.length >= 21);

  for (const map of MAPS) {
    const mix = getMapEncounterMix(map);
    const activeKinds = Object.entries(mix.counts).filter(([, n]) => (n ?? 0) > 0);
    assert.ok(
      activeKinds.length >= 1 && activeKinds.length <= 3,
      `Map ${map.id} must have 1..3 encounter kinds, got ${activeKinds.length}`
    );

    const sequence = buildInterleavedEncounterSequence(mix.counts);
    const expectedTotal = activeKinds.reduce((sum, [, n]) => sum + (n ?? 0), 0);
    assert.equal(sequence.length, expectedTotal);

    const specs = buildMapEncounterSpecs(map, 14, 1);
    assert.equal(specs.length, expectedTotal, `Map ${map.id} encounter spec count mismatch`);

    for (const spec of specs) {
      assert.ok(spec.t > 0.05 && spec.t < 0.96, `Map ${map.id} spec t=${spec.t} out of safe bounds`);
      if (map.theme === 'storm') {
        assert.ok(
          spec.t < 0.6 || spec.t > 0.72,
          `Storm map ${map.id} must keep steep escape climb window (0.60..0.72) clear, got t=${spec.t}`
        );
      }
    }

    assert.equal(getMapSurfaceDangerKind(map), 'none');
  }
});
