import assert from 'node:assert/strict';
import test from 'node:test';
import { MAPS, PLANES } from '../airCatalog';
import { AIRCRAFT_ROLE_PROFILES, MAP_WORLD_PROFILES } from './babylonContentProfile';

test('all 30 maps have a unique world identity and signature art direction', () => {
  assert.equal(MAPS.length, 30);
  const worldTypes = new Set<string>();
  for (const map of MAPS) {
    const profile = MAP_WORLD_PROFILES[map.id];
    assert.ok(profile, `Missing world identity for map ${map.id}`);
    assert.ok(profile.worldType.length > 3);
    assert.ok(profile.signature.length > 12);
    worldTypes.add(profile.worldType);
  }
  assert.equal(Object.keys(MAP_WORLD_PROFILES).length, MAPS.length);
  assert.equal(worldTypes.size, MAPS.length, 'Every track must have its own world identity');
});

test('ten aircraft progress from two starters to one flagship with distinct silhouettes', () => {
  assert.equal(PLANES.length, 10);
  assert.equal(Object.keys(AIRCRAFT_ROLE_PROFILES).length, 10);
  assert.deepEqual(PLANES.slice(0, 2).map((plane) => plane.index), [1, 2]);
  assert.equal(AIRCRAFT_ROLE_PROFILES.strizh_1.progression, '01 · Стартовый класс');
  assert.equal(AIRCRAFT_ROLE_PROFILES.korsar_2.progression, '02 · Стартовый класс');
  assert.equal(AIRCRAFT_ROLE_PROFILES.sokol_x_gold.progression, '10 · Абсолютный флагман');

  const silhouettes = new Set(PLANES.map((plane) => plane.silhouette));
  assert.equal(silhouettes.size, PLANES.length, 'Each aircraft must use a distinct base silhouette');
  for (const plane of PLANES) {
    const profile = AIRCRAFT_ROLE_PROFILES[plane.id];
    assert.ok(profile.classLabel.length > 3);
    assert.ok(profile.designNote.length > 12);
  }
});

test('performance tiers increase toward the flagship', () => {
  assert.ok(PLANES[0].baseSpeedKmh < PLANES[9].baseSpeedKmh);
  assert.ok(PLANES[0].boostSpeedKmh < PLANES[9].boostSpeedKmh);
  assert.ok(PLANES[0].handling < PLANES[9].handling);
  assert.ok(PLANES[0].baseArmor < PLANES[9].baseArmor);
});
