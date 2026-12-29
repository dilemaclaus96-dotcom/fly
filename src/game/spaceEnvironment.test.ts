import assert from 'node:assert/strict';
import test from 'node:test';
import { MAPS } from './airCatalog';
import {
  PLANET_SURFACE_TEXTURE_HEIGHT,
  PLANET_SURFACE_TEXTURE_WIDTH,
  SPACE_SKY_DOME_RADIUS,
  getSpaceWorldProfile,
} from './spaceEnvironment';

test('all 10 maps resolve distinct space world profiles including planets and stars', () => {
  const bodies = new Set<string>();
  const names = new Set<string>();
  let ringedCount = 0;

  for (const map of MAPS) {
    const profile = getSpaceWorldProfile(map.index);
    assert.ok(profile.name.length > 0, `Map ${map.index} should have a profile name`);
    assert.ok(profile.archetype.length > 0, `Map ${map.index} should have an archetype`);
    bodies.add(profile.body);
    names.add(profile.name);
    if (profile.rings) ringedCount++;
  }

  assert.equal(MAPS.length, 10);
  assert.ok(bodies.has('star'), 'Space catalog should include stellar environments');
  assert.ok(bodies.has('gas'), 'Space catalog should include gas giant environments');
  assert.ok(bodies.has('rocky'), 'Space catalog should include rocky worlds');
  assert.ok(ringedCount >= 1, 'Space catalog should include ringed planets');
  assert.equal(names.size, 10, 'Each of the 10 maps should have a unique space profile');
});

test('space environment constants preserve high-res planet textures and deep sky dome radius', () => {
  assert.ok(SPACE_SKY_DOME_RADIUS >= 8000);
  assert.ok(PLANET_SURFACE_TEXTURE_WIDTH >= 1024);
  assert.ok(PLANET_SURFACE_TEXTURE_HEIGHT >= 512);
});
