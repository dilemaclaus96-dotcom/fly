import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { PLANES } from '../airCatalog';
import { buildPlaneFromDef } from '../aircraftBuilder';
import {
  buildSpacecraftFleetRig,
  SPACECRAFT_DESIGN_SPECS,
} from './spacecraftFleetBuilder';
import { UNIQUE_MISSILE_SPECS } from './spacecraftMissilesBuilder';

function computeSignedVolume(geo: THREE.BufferGeometry): number {
  const pos = geo.attributes.position;
  const idx = geo.index;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const cross = new THREE.Vector3();
  let vol = 0;

  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      a.fromBufferAttribute(pos, idx.getX(i));
      b.fromBufferAttribute(pos, idx.getX(i + 1));
      c.fromBufferAttribute(pos, idx.getX(i + 2));
      cross.crossVectors(b, c);
      vol += a.dot(cross) / 6;
    }
  } else {
    for (let i = 0; i < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i);
      b.fromBufferAttribute(pos, i + 1);
      c.fromBufferAttribute(pos, i + 2);
      cross.crossVectors(b, c);
      vol += a.dot(cross) / 6;
    }
  }
  return vol;
}

test('All 10 spacecraft have 10 fundamentally distinct silhouettes, 10 unique stern propulsion layouts, exact nozzle counts, and solid outward-normal hulls', () => {
  assert.equal(PLANES.length, 10);

  const expectedNozzlesByOrder = [2, 3, 2, 4, 2, 4, 3, 4, 3, 5];
  const archetypes = new Set<string>();
  const sternLayouts = new Set<string>();
  const nozzleCounts = new Set<number>();

  PLANES.forEach((plane, idx) => {
    const spec = SPACECRAFT_DESIGN_SPECS[plane.id];
    assert.ok(spec, `Missing spacecraft design spec for ${plane.id}`);
    archetypes.add(spec.archetype);
    sternLayouts.add(spec.sternLayout);
    nozzleCounts.add(spec.nozzleCount);

    assert.equal(
      spec.nozzleCount,
      expectedNozzlesByOrder[idx],
      `${plane.id} (#${idx + 1}) should have ${expectedNozzlesByOrder[idx]} nozzles, got ${spec.nozzleCount}`
    );

    const rig = buildPlaneFromDef(
      plane,
      plane.baseMissileCapacity,
      { metalPanels: null, stealthCarbon: null },
      false
    );
    assert.equal(rig.root.name, `spacecraft-aaa-${plane.id}`);
    assert.equal(
      rig.afterburners.length,
      expectedNozzlesByOrder[idx],
      `${plane.id} rendered afterburners must match nozzle count (${expectedNozzlesByOrder[idx]})`
    );
    assert.ok(rig.canopyMesh.children.length >= 4, `${plane.id} must have panoramic glass canopy + interior`);
    assert.ok((rig.ailerons?.length ?? 0) === 2, `${plane.id} must wire twin animated ailerons`);

    // Verify solid outward-normal fuselage geometry (positive signed volume, never hollow!)
    const hull = rig.root.getObjectByName('fuselage-hull') as THREE.Mesh | undefined;
    assert.ok(hull && hull.isMesh, `${plane.id} must include sculpted fuselage-hull mesh`);
    const hullVol = computeSignedVolume(hull.geometry);
    assert.ok(
      hullVol > 1.2,
      `${plane.id} fuselage must have solid positive signed volume, got ${hullVol.toFixed(3)}`
    );

    // Verify layered wings & neon energy conduits are built
    const wingsGroup = rig.root.getObjectByName('layered-wings');
    const neonGroup = rig.root.getObjectByName('neon-energy-strips');
    assert.ok(wingsGroup && wingsGroup.children.length >= 4, `${plane.id} layered wings must be populated`);
    assert.ok(neonGroup && neonGroup.children.length >= 4, `${plane.id} neon conduits must be built`);
  });

  assert.equal(archetypes.size, 10, 'All 10 spacecraft must have unique silhouette archetypes');
  assert.equal(sternLayouts.size, 10, 'All 10 spacecraft must have unique rear stern architectures');
  assert.ok(nozzleCounts.has(2) && nozzleCounts.has(3) && nozzleCounts.has(4) && nozzleCounts.has(5));
});

test('All 10 spacecraft carry 10 distinct 3D missile models with strict mounting rules (#1 and #2 underbelly centerline, #3..#10 under-wing)', () => {
  const missileArchetypes = new Set<string>();

  for (const plane of PLANES) {
    const missileSpec = UNIQUE_MISSILE_SPECS[plane.id];
    assert.ok(missileSpec, `Missing unique missile spec for ${plane.id}`);
    missileArchetypes.add(missileSpec.archetype);

    const rig = buildSpacecraftFleetRig(plane, plane.maxMissileCapacity, true);
    assert.ok(rig.missileMeshes.length >= 1, `${plane.id} must mount visible missile(s)`);

    // Verify each missile carries its ship-specific archetype and distinct geometry hierarchy
    for (const m of rig.missileMeshes) {
      assert.equal(m.name, `unique-missile-${plane.id}`);
      assert.equal(m.userData.missileArchetype, missileSpec.archetype);
      assert.ok(m.children.length >= 4, `${plane.id} missile must be multi-part sculpted 3D geometry`);
    }

    if (plane.id === 'strizh_1' || plane.id === 'korsar_2') {
      assert.equal(
        rig.missileMeshes.length,
        1,
        `${plane.id} must carry exactly 1 missile strictly under the fuselage`
      );
      const pos = rig.missileMeshes[0].position;
      assert.ok(
        Math.abs(pos.x) < 0.05,
        `${plane.id} missile must be centered on fuselage X=0, got x=${pos.x}`
      );
      assert.ok(
        pos.y <= -0.5,
        `${plane.id} missile must hang strictly under the fuselage belly, got y=${pos.y}`
      );
    } else {
      assert.ok(
        rig.missileMeshes.length >= 2,
        `${plane.id} (#${plane.index}) must carry symmetric under-wing missiles`
      );
      for (const m of rig.missileMeshes) {
        assert.ok(
          Math.abs(m.position.x) >= 1.5,
          `${plane.id} missile must be mounted on under-wing pylon (|x| >= 1.5), got x=${m.position.x}`
        );
        assert.ok(
          m.position.y < 0,
          `${plane.id} missile must hang underneath the wing, got y=${m.position.y}`
        );
      }
    }
  }

  assert.equal(missileArchetypes.size, 10, 'Every single spacecraft (#1..#10) must have its own unique 3D missile model');
});
