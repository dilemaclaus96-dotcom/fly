import assert from 'node:assert/strict';
import test from 'node:test';
import { MAPS } from './airCatalog';
import { evaluateObstacleInteraction, getDynamicObstacleOffsets } from './obstaclePhysics';
import {
  buildInterleavedEncounterSequence,
  buildMapEncounterSpecs,
  getMapEncounterMix,
} from './courseEncounters';

test('Aurora Drift uses the unique crystal shear weave route with a clear center corridor', () => {
  const aurora = MAPS.find((map) => map.id === 'aurora_drift');
  assert.ok(aurora, 'Aurora Drift must exist in the 30-map catalog');
  const mix = getMapEncounterMix(aurora);
  assert.equal(mix.counts.aurora_shear_weave, 8);
  const specs = buildMapEncounterSpecs(aurora, 15, 1 + aurora.difficultyTier * 0.04);
  const weave = specs.filter((spec) => spec.kind === 'aurora_shear_weave');
  assert.equal(weave.length, 8);
  assert.ok(weave.every((spec) => spec.gapRadius >= 8 && spec.pillarTopY === 36));
  assert.ok(weave.some((spec) => spec.motionType === 'oscillate_x'), 'Some aurora fins should shift across the route');

  const obstacle = weave.find((spec) => spec.motionType === 'oscillate_x') ?? weave[0];
  const elapsedSec = 0.73;
  const lane = getDynamicObstacleOffsets(obstacle, elapsedSec);
  const clean = evaluateObstacleInteraction(
    obstacle.t, obstacle.t - 0.01, lane.offsetX, lane.offsetY, obstacle, elapsedSec
  );
  assert.equal(clean.outcome, 'clean_pass');
  assert.equal(clean.rewardKind, 'aurora_weave');

  const near = evaluateObstacleInteraction(
    obstacle.t, obstacle.t - 0.01,
    lane.offsetX + obstacle.gapRadius, lane.offsetY, obstacle, elapsedSec
  );
  assert.equal(near.outcome, 'near_miss');

  const hit = evaluateObstacleInteraction(
    obstacle.t, obstacle.t - 0.01,
    lane.offsetX + obstacle.gapRadius + 4.5, lane.offsetY, obstacle, elapsedSec
  );
  assert.equal(hit.outcome, 'hit');
  assert.ok(hit.damage > 0);
});

test('Obsidian Canyon, Crimson Pagoda and Iron Fortress use bespoke route geometry and collision rewards', () => {
  const targets = [
    { id: 'obsidian_canyon', kind: 'obsidian_reef_slalom', reward: 'reef_slalom' },
    { id: 'crimson_pagoda', kind: 'pagoda_lantern_switchback', reward: 'lantern_switchback' },
    { id: 'iron_fortress', kind: 'fortress_shield_sweep', reward: 'fortress_shield' },
    { id: 'cyber_grid', kind: 'mycelial_root_weave', reward: 'root_weave' },
    { id: 'pine_avalanche', kind: 'citadel_fan_blades', reward: 'citadel_fan' },
    { id: 'mirage_dunes', kind: 'habitat_spoke_weave', reward: 'habitat_spokes' },
    { id: 'maelstrom_dive', kind: 'nova_wreckage_drift', reward: 'nova_wreckage' },
    { id: 'magma_ridge', kind: 'bazaar_terrace_shear', reward: 'bazaar_terraces' },
    { id: 'solar_ring', kind: 'event_horizon_shards', reward: 'horizon_shards' },
    { id: 'bunker_gauntlet', kind: 'chronos_gear_planes', reward: 'chronos_gears' },
    { id: 'thunder_peaks', kind: 'phantom_beacon_lattice', reward: 'phantom_beacons' },
  ] as const;
  for (const target of targets) {
    const map = MAPS.find((entry) => entry.id === target.id);
    assert.ok(map, `Missing target map ${target.id}`);
    const mix = getMapEncounterMix(map);
    assert.ok((mix.counts[target.kind] ?? 0) >= 7, `${target.id} must use its dedicated mechanic repeatedly`);
    const specs = buildMapEncounterSpecs(map, 15, 1 + map.difficultyTier * 0.04);
    const dedicated = specs.filter((spec) => spec.kind === target.kind);
    assert.equal(dedicated.length, mix.counts[target.kind]);
    assert.ok(dedicated.every((spec) => spec.motionType === 'static'));
    const obstacle = dedicated[0];
    const clean = evaluateObstacleInteraction(obstacle.t, obstacle.t - 0.01, obstacle.offsetX, obstacle.offsetY, obstacle);
    assert.equal(clean.outcome, 'clean_pass');
    assert.equal(clean.rewardKind, target.reward);
    const near = evaluateObstacleInteraction(
      obstacle.t, obstacle.t - 0.01, obstacle.offsetX + obstacle.gapRadius, obstacle.offsetY, obstacle
    );
    assert.equal(near.outcome, 'near_miss');
    const hit = evaluateObstacleInteraction(
      obstacle.t, obstacle.t - 0.01, obstacle.offsetX + obstacle.gapRadius + 4.5, obstacle.offsetY, obstacle
    );
    assert.equal(hit.outcome, 'hit');
    assert.ok(hit.damage > 0);
  }
});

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
