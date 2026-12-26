import assert from 'node:assert/strict';
import test from 'node:test';
import { MAPS, PLANES } from '../airCatalog';
import { AIRCRAFT_ROLE_PROFILES, MAP_WORLD_PROFILES } from './babylonContentProfile';
import { BABYLON_AIRFRAME_PROFILES, BABYLON_AIRCRAFT_VISUAL_PROFILE, type BabylonJetSilhouette } from './babylonAirframeProfiles';
import { BABYLON_MAP_HAZARD_LAYOUTS } from './babylonMapHazardProfiles';
import { BABYLON_RENDERING_PROFILE, getBabylonMapLightingGrade } from './babylonRenderProfile';

test('all 30 maps have a unique world identity and signature art direction', () => {
  assert.equal(MAPS.length, 30);
  const worldTypes = new Set<string>();
  for (const map of MAPS) {
    const profile = MAP_WORLD_PROFILES[map.id];
    assert.ok(profile, `Missing world identity for map ${map.id}`);
    assert.ok(profile.worldType.length > 3);
    assert.ok(profile.signature.length > 12);
    assert.doesNotMatch(profile.signature, /арка|арки|арочный|arch/i, `Map ${map.id} must not retain arch-shaped art direction`);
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

test('Babylon airframes contain ten unique, genuinely different flight silhouettes', () => {
  assert.equal(Object.keys(BABYLON_AIRFRAME_PROFILES).length, 10);
  const signatures = new Set<string>();
  for (const plane of PLANES) {
    const frame = BABYLON_AIRFRAME_PROFILES[plane.silhouette as BabylonJetSilhouette];
    assert.ok(frame, `Missing Babylon airframe geometry for ${plane.id}`);
    assert.ok(frame.span > 3 && frame.length > 7 && frame.bodyWidth > 0.5);
    assert.ok(frame.engines.length >= 1 && frame.engines.length <= 4);
    assert.ok(frame.wing.length >= 4);
    signatures.add(JSON.stringify({
      span: frame.span, length: frame.length, engines: frame.engines,
      wing: frame.wing, canard: frame.canard, tail: frame.tail, bodyWidth: frame.bodyWidth,
    }));
  }
  assert.equal(signatures.size, 10, 'Each plane must have a unique wing/engine/tail/fuselage profile');
  assert.ok(BABYLON_AIRCRAFT_VISUAL_PROFILE.exposure > 1);
  assert.ok(BABYLON_AIRCRAFT_VISUAL_PROFILE.key.intensity > 0);
  assert.ok(BABYLON_AIRCRAFT_VISUAL_PROFILE.fill.intensity > 0);
  assert.ok(BABYLON_AIRCRAFT_VISUAL_PROFILE.rim.intensity > 0);
});

test('fifteen Babylon maps have different collision-and-geometry layouts', () => {
  const layouts = [
    BABYLON_MAP_HAZARD_LAYOUTS.canyon!,
    BABYLON_MAP_HAZARD_LAYOUTS.emerald_bay!,
    BABYLON_MAP_HAZARD_LAYOUTS.alpine!,
    BABYLON_MAP_HAZARD_LAYOUTS.obsidian_canyon!,
    BABYLON_MAP_HAZARD_LAYOUTS.crimson_pagoda!,
    BABYLON_MAP_HAZARD_LAYOUTS.iron_fortress!,
    BABYLON_MAP_HAZARD_LAYOUTS.cyber_grid!,
    BABYLON_MAP_HAZARD_LAYOUTS.pine_avalanche!,
    BABYLON_MAP_HAZARD_LAYOUTS.aurora_drift!,
    BABYLON_MAP_HAZARD_LAYOUTS.mirage_dunes!,
    BABYLON_MAP_HAZARD_LAYOUTS.maelstrom_dive!,
    BABYLON_MAP_HAZARD_LAYOUTS.magma_ridge!,
    BABYLON_MAP_HAZARD_LAYOUTS.solar_ring!,
    BABYLON_MAP_HAZARD_LAYOUTS.bunker_gauntlet!,
    BABYLON_MAP_HAZARD_LAYOUTS.thunder_peaks!,
  ];
  assert.equal(new Set(layouts.map((layout) => layout.pattern)).size, 15);
  assert.deepEqual(
    [layouts[0].pattern, layouts[1].pattern, layouts[2].pattern],
    ['lumen-basalt-shelves', 'magma-vent-skewers', 'astra-crane-corridor']
  );
  assert.ok(layouts.every((layout) => layout.count >= 8));
  assert.ok(layouts.every((layout) => layout.safeHalfWidth > 5));
  assert.ok(layouts.every((layout) => layout.colliderHalfWidth > 0 && layout.colliderHalfDepth > 0));
});

test('eight new Babylon worlds have independent exposure, light and camera grades', () => {
  const ids = [
    'pine_avalanche', 'aurora_drift', 'mirage_dunes', 'maelstrom_dive',
    'magma_ridge', 'solar_ring', 'bunker_gauntlet', 'thunder_peaks',
  ] as const;
  const grades = ids.map((id) => MAP_WORLD_PROFILES[id].lighting);
  assert.ok(grades.every(Boolean));
  assert.equal(new Set(grades.map((grade) => JSON.stringify(grade))).size, ids.length);
  for (const grade of grades) {
    assert.ok(grade!.spaceExposure >= 0.95 && grade!.spaceExposure <= 1.2);
    assert.ok(grade!.planetExposure >= 0.95 && grade!.planetExposure <= 1.2);
    assert.ok(grade!.environmentExposure >= 0.95 && grade!.environmentExposure <= 1.2);
    assert.ok(grade!.courseExposure >= 0.95 && grade!.courseExposure <= 1.2);
    assert.ok(grade!.cameraFov >= 0.74 && grade!.cameraFov <= 0.95);
    assert.ok(grade!.sunScale > 0 && grade!.fillScale > 0 && grade!.rimScale > 0);
  }
});

test('performance tiers increase toward the flagship', () => {
  assert.ok(PLANES[0].baseSpeedKmh < PLANES[9].baseSpeedKmh);
  assert.ok(PLANES[0].boostSpeedKmh < PLANES[9].boostSpeedKmh);
  assert.ok(PLANES[0].handling < PLANES[9].handling);
  assert.ok(PLANES[0].baseArmor < PLANES[9].baseArmor);
});

test('Babylon production render foundation keeps HDR, shadows, highway and per-domain light independent', () => {
  assert.match(BABYLON_RENDERING_PROFILE.environmentPath, /\.hdr$/);
  assert.ok(BABYLON_RENDERING_PROFILE.environmentIntensity >= 1);
  assert.equal(BABYLON_RENDERING_PROFILE.pipeline.samples, 4);
  assert.equal(BABYLON_RENDERING_PROFILE.shadows.mapSize, 2048);
  assert.equal(BABYLON_RENDERING_PROFILE.highway.width, 30);
  assert.ok(BABYLON_RENDERING_PROFILE.highway.reflectiveMetallic >= 0.7);
  assert.ok(BABYLON_RENDERING_PROFILE.highway.reflectiveRoughness <= 0.3);
});

test('each map lighting grade keeps space, planet, course, aircraft and environment on separate exposures', () => {
  const grades = MAPS.map((map) => getBabylonMapLightingGrade(map.index, MAP_WORLD_PROFILES[map.id].lighting));
  for (const grade of grades) {
    assert.ok(grade.space.exposure >= 1.02 && grade.space.exposure <= 1.24);
    assert.ok(grade.planet.exposure >= 1.02 && grade.planet.exposure <= 1.23);
    assert.ok(grade.station.exposure >= 1.04 && grade.station.exposure <= 1.24);
    assert.ok(grade.asteroid.exposure >= 1.03 && grade.asteroid.exposure <= 1.23);
    assert.ok(grade.course.exposure >= 1.08 && grade.course.exposure <= 1.28);
    assert.ok(grade.aircraft.exposure > grade.space.exposure);
    assert.ok(grade.asteroid.contrast > grade.station.contrast);
  }
  assert.ok(grades.every((grade) => grade.cameraFov >= 0.74 && grade.cameraFov <= 0.95));
});
