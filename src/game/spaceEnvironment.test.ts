import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getSpaceHeroLandmarkName,
  getSpaceWorldProfile,
  PLANET_SURFACE_TEXTURE_HEIGHT,
  PLANET_SURFACE_TEXTURE_WIDTH,
  SPACE_SKY_DOME_RADIUS,
} from './spaceEnvironment';

test('all 30 production maps have unique deep-space locations', () => {
  const profiles = Array.from({ length: 30 }, (_, index) => getSpaceWorldProfile(index + 1));
  assert.equal(profiles.length, 30);
  assert.equal(new Set(profiles.map((profile) => profile.name)).size, 30);
  assert.equal(new Set(profiles.map((profile) => profile.archetype)).size, 30);
  assert.equal(profiles.filter((profile) => profile.body === 'blackhole').length, 3);
  assert.equal(profiles.filter((profile) => profile.body === 'star').length, 3);
});

test('space profile lookup safely clamps invalid map indices', () => {
  assert.equal(getSpaceWorldProfile(0).name, getSpaceWorldProfile(1).name);
  assert.equal(getSpaceWorldProfile(31).name, getSpaceWorldProfile(30).name);
});

test('all 30 production maps have their own hero landmark identity', () => {
  const landmarks = Array.from({ length: 30 }, (_, index) => getSpaceHeroLandmarkName(index + 1));
  assert.equal(landmarks.length, 30);
  assert.equal(new Set(landmarks).size, 30);
  assert.equal(getSpaceHeroLandmarkName(0), getSpaceHeroLandmarkName(1));
  assert.equal(getSpaceHeroLandmarkName(31), getSpaceHeroLandmarkName(30));
});

test('deep-space sky dome remains inside the production camera far plane', () => {
  assert.ok(SPACE_SKY_DOME_RADIUS < 9500);
  assert.ok(SPACE_SKY_DOME_RADIUS > 8000);
});


test('planet surface maps use a 2:1 equirectangular layout with higher detail', () => {
  assert.equal(PLANET_SURFACE_TEXTURE_WIDTH / PLANET_SURFACE_TEXTURE_HEIGHT, 2);
  assert.ok(PLANET_SURFACE_TEXTURE_WIDTH >= 1536);
  assert.ok(PLANET_SURFACE_TEXTURE_HEIGHT >= 768);
});
