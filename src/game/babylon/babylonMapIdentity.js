import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { Color3 } from '@babylonjs/core/Maths/math.color';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';

const hex = (value) => Color3.FromHexString('#' + (value >>> 0).toString(16).padStart(6, '0'));

function material(scene, name, color, metallic = 0.45, roughness = 0.52, glow = null) {
  const mat = new PBRMaterial(name, scene);
  mat.albedoColor = typeof color === 'number' ? hex(color) : Color3.FromHexString(color);
  mat.metallic = metallic;
  mat.roughness = roughness;
  if (glow) mat.emissiveColor = typeof glow === 'number' ? hex(glow) : Color3.FromHexString(glow);
  return mat;
}

function frameAt(samples, fraction) {
  const index = Math.max(0, Math.min(samples.length - 1, Math.round(fraction * (samples.length - 1))));
  const center = samples[index];
  const before = samples[Math.max(0, index - 1)];
  const after = samples[Math.min(samples.length - 1, index + 1)];
  const tangent = after.subtract(before).normalize();
  let right = Vector3.Cross(Vector3.Up(), tangent).normalize();
  if (right.lengthSquared() < 0.0001) right = Vector3.Right();
  const up = Vector3.Cross(tangent, right).normalize();
  return { center, tangent, right, up };
}

function anchor(samples, fraction, side = 1, distance = 25, height = 0) {
  const frame = frameAt(samples, fraction);
  return {
    ...frame,
    position: frame.center.add(frame.right.scale(side * distance)).add(frame.up.scale(height)),
  };
}

function parent(mesh, root, mat) {
  mesh.parent = root;
  if (mat) mesh.material = mat;
  mesh.isPickable = false;
  return mesh;
}

function box(scene, root, name, position, size, mat, rotation = null) {
  const mesh = MeshBuilder.CreateBox(name, { width: size[0], height: size[1], depth: size[2] }, scene);
  mesh.position.copyFrom(position);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  return parent(mesh, root, mat);
}

function sphere(scene, root, name, position, size, mat) {
  const mesh = MeshBuilder.CreateSphere(name, { diameter: 1, segments: 18 }, scene);
  mesh.position.copyFrom(position);
  mesh.scaling.set(size[0], size[1], size[2]);
  return parent(mesh, root, mat);
}

function cylinder(scene, root, name, position, height, diameter, mat, sides = 8, rotation = null, top = null) {
  const mesh = MeshBuilder.CreateCylinder(name, {
    height, diameterTop: top === null ? diameter : top, diameterBottom: diameter,
    tessellation: sides, subdivisions: 1,
  }, scene);
  mesh.position.copyFrom(position);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  return parent(mesh, root, mat);
}

function ring(scene, root, name, position, diameter, thickness, mat, rotation = null) {
  const mesh = MeshBuilder.CreateTorus(name, { diameter, thickness, tessellation: 64 }, scene);
  mesh.position.copyFrom(position);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  return parent(mesh, root, mat);
}

function tube(scene, root, name, points, radius, mat) {
  return parent(MeshBuilder.CreateTube(name, { path: points, radius, tessellation: 10 }, scene), root, mat);
}

function makeAnimated(root, mesh, axis, rate, base = 0) {
  root.metadata.animated.push({ mesh, axis, rate, base });
}

function panelArray(scene, root, name, base, direction, count, materialRef, scale = 1) {
  for (let i = 0; i < count; i++) {
    const p = base.add(direction.scale(i * scale));
    box(scene, root, name + '-' + i, p, [2.4 * scale, 0.28, 1.15 * scale], materialRef, [0.02, i * 0.045, 0]);
  }
}

export function buildMapIdentity(scene, mapDef, samples) {
  const index = mapDef.index;
  const root = new TransformNode('map-' + mapDef.id + '-signature-world', scene);
  root.metadata = { animated: [] };

  const rock = material(scene, 'map-' + index + '-mineral', mapDef.palette.terrainTint, 0.68, 0.87);
  const dark = material(scene, 'map-' + index + '-structure', mapDef.palette.fogColor, 0.82, 0.42);
  const alloy = material(scene, 'map-' + index + '-alloy', '#8197a8', 0.91, 0.26);
  const glow = material(scene, 'map-' + index + '-ion-light', mapDef.palette.ringColor, 0.2, 0.18, mapDef.palette.ringColor);
  const warm = material(scene, 'map-' + index + '-secondary-light', mapDef.palette.ringAccent, 0.24, 0.23, mapDef.palette.ringAccent);
  const blackGlass = material(scene, 'map-' + index + '-obsidian-glass', '#121827', 0.88, 0.12);

  const left = (fraction, distance = 24, height = 0) => anchor(samples, fraction, -1, distance, height);
  const right = (fraction, distance = 24, height = 0) => anchor(samples, fraction, 1, distance, height);
  const center = (fraction, height = 0) => anchor(samples, fraction, 0, 0, height);

  if (index === 1) {
    // Lumen Frontier: floating basalt mesas and fractured vertical mineral blades; no arches.
    for (const [f, side, scale] of [[0.17, -1, 1], [0.44, 1, 1.35], [0.7, -1, 1.1], [0.88, 1, 0.9]]) {
      const a = anchor(samples, f, side, 31, 8 + scale * 5);
      const island = sphere(scene, root, 'lumen-floating-basalt-mesa-' + f, a.position, [14 * scale, 3.5 * scale, 10 * scale], dark);
      island.rotation.set(0.1, f * 4, 0.16);
      const shelf = box(scene, root, 'lumen-strata-shelf-' + f, a.position.add(new Vector3(0, -2.4 * scale, 0)), [19 * scale, 1.1, 12 * scale], rock, [0.04, f * 2, 0.1]);
      for (let blade = 0; blade < 3; blade++) {
        const shard = cylinder(scene, root, 'lumen-fracture-blade-' + f + '-' + blade,
          a.position.add(new Vector3((blade - 1) * 5.2 * scale, 9 * scale + blade * 2, 2 * blade)),
          18 * scale, 3.2 * scale, blade === 1 ? warm : rock, 7, [0.08, 0, (blade - 1) * 0.16], 0.25);
        makeAnimated(root, shard, 'y', 0.006 + blade * 0.002, 0);
      }
      void shelf;
    }
  } else if (index === 2) {
    // Ash Moon: glassy volcanic craters, obsidian calderas and rising magma vents.
    for (const [f, side] of [[0.19, -1], [0.42, 1], [0.67, -1], [0.84, 1]]) {
      const a = anchor(samples, f, side, 23, 1);
      const crater = ring(scene, root, 'ash-moon-caldera-' + f, a.position, 16, 2.6, blackGlass, [0.12, 0, 0]);
      const core = sphere(scene, root, 'ash-moon-magma-core-' + f, a.position.add(new Vector3(0, 0.25, 0)), [6, 1.2, 6], warm);
      const vent = cylinder(scene, root, 'ash-moon-plasma-vent-' + f, a.position.add(new Vector3(0, 5, 0)), 10, 3.8, rock, 9, null, 0.35);
      makeAnimated(root, core, 'y', 0.35 + f, 0);
      makeAnimated(root, crater, 'y', 0.11, 0);
      makeAnimated(root, vent, 'y', 0.16, 0);
    }
  } else if (index === 3) {
    // Astra Shipyard: suspended dry docks, crane arms, cargo frames and industrial gantries.
    for (const [f, side] of [[0.16, -1], [0.4, 1], [0.64, -1], [0.84, 1]]) {
      const a = anchor(samples, f, side, 30, 2);
      box(scene, root, 'astra-dock-platform-' + f, a.position, [34, 1.3, 18], dark);
      for (const s of [-1, 1]) {
        cylinder(scene, root, 'astra-crane-tower-' + f + '-' + s, a.position.add(new Vector3(s * 13, 9, 0)), 18, 1.15, alloy, 12);
      }
      box(scene, root, 'astra-overhead-crane-' + f, a.position.add(new Vector3(0, 18.5, 0)), [33, 1.2, 2.2], alloy);
      box(scene, root, 'astra-hanging-load-' + f, a.position.add(new Vector3(4, 11, 2)), [5.4, 4.4, 5.4], warm);
      for (let p = 0; p < 4; p++) {
        box(scene, root, 'astra-light-strip-' + f + '-' + p, a.position.add(new Vector3(-12 + p * 8, 18, 1.3)), [2.5, 0.14, 0.16], glow);
      }
    }
  } else if (index === 4) {
    // Cryo-Halo: immense faceted ice needles, blue crystal walls and aurora hoops.
    for (const [f, side] of [[0.16, -1], [0.36, 1], [0.6, -1], [0.82, 1]]) {
      const a = anchor(samples, f, side, 25, 0);
      for (let k = 0; k < 5; k++) {
        const h = 11 + ((k * 7 + index) % 4) * 5;
        cylinder(scene, root, 'cryo-spire-' + f + '-' + k, a.position.add(new Vector3(side * (k - 2) * 4, h / 2, k * 2)), h, 5.5, k % 2 ? glow : rock, 6, [0, 0, (k - 2) * 0.08], 0.12);
      }
      const aurora = ring(scene, root, 'cryo-aurora-ribbon-' + f, a.position.add(new Vector3(0, 19, 0)), 31, 0.32, glow, [0.2, 0, 0.42]);
      makeAnimated(root, aurora, 'z', 0.055, 0.42);
    }
  } else if (index === 5) {
    // Eden-9: bioluminescent fungal canopy, giant spore bulbs and hanging roots.
    for (const [f, side] of [[0.18, -1], [0.4, 1], [0.62, -1], [0.84, 1]]) {
      const a = anchor(samples, f, side, 27, 0);
      cylinder(scene, root, 'eden-giant-root-trunk-' + f, a.position.add(new Vector3(0, 9, 0)), 18, 2.4, rock, 12, [0, 0, side * 0.18]);
      sphere(scene, root, 'eden-spore-crown-' + f, a.position.add(new Vector3(side * 1.4, 21, 0)), [9, 5.4, 8], glow);
      for (let k = 0; k < 4; k++) {
        const bulb = sphere(scene, root, 'eden-hanging-spore-' + f + '-' + k, a.position.add(new Vector3(side * (k - 1.5) * 4, 11 + (k % 2) * 5, k * 3)), [2.3, 3.2, 2.3], k % 2 ? warm : glow);
        makeAnimated(root, bulb, 'y', 0.18 + k * 0.04, 0);
        tube(scene, root, 'eden-root-tendril-' + f + '-' + k, [
          a.position.add(new Vector3(side * k * 3, 18, k * 2)),
          a.position.add(new Vector3(side * (k + 1) * 4, 9, k * 2 + 3)),
          a.position.add(new Vector3(side * (k + 1.7) * 5, 2, k * 2 + 7)),
        ], 0.26, rock);
      }
    }
  } else if (index === 6) {
    // Redshift: towering desert fins, eroded sandstone bridges and dune ridges.
    for (const [f, side] of [[0.17, -1], [0.39, 1], [0.61, -1], [0.84, 1]]) {
      const a = anchor(samples, f, side, 28, 0);
      for (let k = 0; k < 4; k++) {
        const spire = cylinder(scene, root, 'redshift-erosion-fin-' + f + '-' + k, a.position.add(new Vector3(side * (k - 1.5) * 5, 9 + k * 2, k * 3)), 20 + k * 3, 7, k % 2 ? warm : rock, 7, [0, 0, side * 0.12], 0.5);
        makeAnimated(root, spire, 'y', 0.014, 0);
      }
      for (let fin = 0; fin < 3; fin++) {
        cylinder(scene, root, 'redshift-sandstone-spire-' + f + '-' + fin,
          a.position.add(new Vector3(side * (fin - 1) * 7, 11 + fin * 2, 3 + fin * 2)),
          24 + fin * 3, 4.2, fin === 1 ? warm : rock, 7, [0, 0, side * (0.12 + fin * 0.035)], 0.35);
      }
    }
  } else if (index === 7) {
    // Nacre City: vertical alien skyline, elevated bridges and luminous sky lanes.
    for (const [f, side] of [[0.15, -1], [0.34, 1], [0.55, -1], [0.75, 1], [0.88, -1]]) {
      const a = anchor(samples, f, side, 31, 0);
      for (let k = 0; k < 5; k++) {
        const h = 22 + (k * 9 + index) % 29;
        const tower = box(scene, root, 'nacre-arcology-tower-' + f + '-' + k,
          a.position.add(new Vector3(side * (k - 2) * 5.4, h / 2, k * 4)),
          [4.1 + (k % 2), h, 4.4], k % 2 ? dark : alloy, [0, (k - 2) * 0.035, 0]);
        box(scene, root, 'nacre-tower-spine-' + f + '-' + k,
          tower.position.add(new Vector3(side * 2.1, 0, 0)), [0.2, h * 0.7, 0.22], glow);
      }
      const bridge = ring(scene, root, 'nacre-skybridge-loop-' + f, a.position.add(new Vector3(0, 21, 1)), 33, 1.1, glow, [Math.PI / 2, 0, 0]);
      makeAnimated(root, bridge, 'y', 0.02, 0);
    }
  } else if (index === 8) {
    // Europa Deep Frontier: translucent ice ceiling, hydrothermal vents and deep-sea bioluminescence.
    for (const [f, side] of [[0.14, -1], [0.34, 1], [0.58, -1], [0.79, 1]]) {
      const a = anchor(samples, f, side, 20, 2);
      const ceiling = sphere(scene, root, 'europa-ice-ceiling-' + f, a.position.add(new Vector3(0, 27, 2)), [33, 8, 22], dark);
      ceiling.material.alpha = 0.76;
      const vent = cylinder(scene, root, 'europa-hydrothermal-chimney-' + f, a.position.add(new Vector3(0, 6, 0)), 12, 4.4, rock, 12, null, 1.3);
      const glowOrb = sphere(scene, root, 'europa-abyssal-creature-' + f, a.position.add(new Vector3(side * 7, 16, 6)), [5, 2.7, 7], glow);
      makeAnimated(root, glowOrb, 'y', 0.2, 0);
      ring(scene, root, 'europa-pressure-ripple-' + f, vent.position.add(new Vector3(0, 4, 0)), 10, 0.24, warm, [Math.PI / 2, 0, 0]);
    }
  } else if (index === 9) {
    // Shard Belt: giant fractured asteroid slabs, refinery gantries and ore conveyors.
    for (const [f, side] of [[0.14, -1], [0.37, 1], [0.6, -1], [0.82, 1]]) {
      const a = anchor(samples, f, side, 29, 0);
      for (let k = 0; k < 3; k++) {
        const rockMesh = sphere(scene, root, 'shard-belt-mining-rock-' + f + '-' + k,
          a.position.add(new Vector3(side * (k - 1) * 8, 10 + k * 4, k * 6)),
          [12 + k * 3, 8 + k * 2, 11 + k], k % 2 ? rock : dark);
        rockMesh.rotation.set(k * 0.3, k * 0.6, k * 0.2);
      }
      box(scene, root, 'shard-belt-extractor-platform-' + f, a.position.add(new Vector3(0, 2, 8)), [25, 1.6, 15], alloy);
      for (const s of [-1, 1]) {
        cylinder(scene, root, 'shard-belt-refinery-leg-' + f + '-' + s, a.position.add(new Vector3(s * 9, 7, 8)), 13, 1, dark, 12);
      }
    }
  } else if (index === 10) {
    // Helios Gates: star-sized orbital aperture, solar fins and nested transit rings.
    const a = center(0.56, 20);
    const gate1 = ring(scene, root, 'helios-primary-star-gate', a.position, 82, 2.8, warm, [0.32, 0.1, 0]);
    const gate2 = ring(scene, root, 'helios-inner-ion-gate', a.position, 61, 1.5, glow, [-0.22, 0.2, 0.08]);
    makeAnimated(root, gate1, 'z', 0.012, 0);
    makeAnimated(root, gate2, 'y', -0.018, 0);
    for (const side of [-1, 1]) {
      const p = right(0.54, 41, 5);
      const panelRoot = p.position.add(new Vector3(side * 18, 0, 0));
      for (let k = 0; k < 7; k++) {
        box(scene, root, 'helios-solar-collector-' + side + '-' + k,
          panelRoot.add(new Vector3(k * 0.7, 0, (k - 3) * 4.1)), [2.4, 0.5, 3.8], dark, [0, 0, side * 0.13]);
      }
    }
  } else if (index === 11) {
    // Obsidian Rift: polished black-glass canyon walls split by violet energy seams.
    for (const [f, side] of [[0.13, -1], [0.33, 1], [0.55, -1], [0.78, 1], [0.9, -1]]) {
      const a = anchor(samples, f, side, 26, 0);
      const wall = box(scene, root, 'obsidian-rift-wall-slab-' + f, a.position.add(new Vector3(0, 12, 0)), [6, 30, 19], blackGlass, [0.05, f * 2, side * 0.12]);
      tube(scene, root, 'obsidian-violet-fault-line-' + f, [
        wall.position.add(new Vector3(0, -10, 8)),
        wall.position.add(new Vector3(0.8, 0, 2)),
        wall.position.add(new Vector3(-0.4, 14, -5)),
      ], 0.42, glow);
      ring(scene, root, 'obsidian-rift-stabilizer-' + f, a.position.add(new Vector3(0, 19, 0)), 17, 0.8, warm, [0.3, 0, 0.8]);
    }
  } else if (index === 12) {
    // Iron Fortress: an armored citadel above a gas giant, with separated shield
    // platforms and exposed storm coils. The central race corridor stays open.
    for (const [f, side] of [[0.15, -1], [0.36, 1], [0.58, -1], [0.81, 1]]) {
      const a = anchor(samples, f, side, 31, 1);
      const bastion = box(scene, root, 'iron-fortress-bastion-' + f,
        a.position.add(new Vector3(0, 10, 0)), [28, 19, 16], dark, [0.04, f * 1.1, side * 0.06]);
      for (let k = 0; k < 3; k++) {
        const shield = box(scene, root, 'iron-fortress-shield-plate-' + f + '-' + k,
          bastion.position.add(new Vector3(side * (k - 1) * 7, 12 + k * 2, 0)),
          [5.4, 17 + k, 10], alloy, [0, side * 0.08, side * 0.04]);
        box(scene, root, 'iron-fortress-plasma-edge-' + f + '-' + k,
          shield.position.add(new Vector3(side * 2.85, 0, 0)), [0.36, 16 + k, 10.2], warm);
      }
      const mast = cylinder(scene, root, 'iron-fortress-lightning-mast-' + f,
        a.position.add(new Vector3(0, 34, 0)), 42, 2.8, alloy, 10, null, 0.25);
      for (let coilIndex = 0; coilIndex < 3; coilIndex++) {
        const coil = ring(scene, root, 'iron-fortress-induction-coil-' + f + '-' + coilIndex,
          mast.position.add(new Vector3(0, -13 + coilIndex * 12, 0)), 9 + coilIndex * 2, 0.55, glow, [Math.PI / 2, 0, 0]);
        makeAnimated(root, coil, 'y', (coilIndex % 2 ? -1 : 1) * 0.32, 0);
      }
      tube(scene, root, 'iron-fortress-lightning-bolt-' + f, [
        mast.position.add(new Vector3(0, 20, 0)),
        mast.position.add(new Vector3(side * 7, 12, 1)),
        mast.position.add(new Vector3(side * 2, 4, 6)),
      ], 0.32, warm);
    }
  } else if (index === 13) {
    // Titanium Citadel: fortress bastions, angled shields, armored bulkheads and gun towers.
    for (const [f, side] of [[0.14, -1], [0.35, 1], [0.58, -1], [0.8, 1]]) {
      const a = anchor(samples, f, side, 29, 0);
      box(scene, root, 'citadel-fortress-wall-' + f, a.position.add(new Vector3(0, 9, 0)), [29, 18, 6], dark, [0, f * 0.3, side * 0.12]);
      for (let k = 0; k < 4; k++) {
        cylinder(scene, root, 'citadel-bastion-turret-' + f + '-' + k,
          a.position.add(new Vector3(side * (k - 1.5) * 7, 19, 0)), 8, 4.7, alloy, 8, null, 2.2);
      }
      const shield = box(scene, root, 'citadel-rotating-shield-' + f, a.position.add(new Vector3(0, 24, 7)), [27, 0.45, 10], glow, [0.3, 0, side * 0.3]);
      makeAnimated(root, shield, 'z', side * 0.024, shield.rotation.z);
      for (let fan = 0; fan < 3; fan++) {
        const blade = box(scene, root, 'citadel-swept-defense-blade-' + f + '-' + fan,
          a.position.add(new Vector3(side * (fan - 1) * 8, 31 + fan * 2, 8 + fan * 2)),
          [3.2, 19, 5.2], alloy, [0.12, side * 0.08, side * (0.32 + fan * 0.12)]);
        makeAnimated(root, blade, 'z', side * (0.018 + fan * 0.004), blade.rotation.z);
      }
      cylinder(scene, root, 'citadel-reactor-column-' + f,
        a.position.add(new Vector3(0, 38, -9)), 24, 2.4, glow, 8, null, 0.3);
    }
  } else if (index === 14) {
    // Prism Expanse: multi-colour crystal desert and long refraction prisms.
    for (const [f, side] of [[0.13, -1], [0.33, 1], [0.56, -1], [0.78, 1], [0.9, -1]]) {
      const a = anchor(samples, f, side, 27, 0);
      for (let k = 0; k < 5; k++) {
        const crystal = cylinder(scene, root, 'prism-spire-' + f + '-' + k,
          a.position.add(new Vector3(side * (k - 2) * 4.2, 10 + (k % 2) * 5, k * 2.8)),
          19 + (k % 3) * 5, 4.4, k % 2 ? glow : warm, 5, [0, 0, (k - 2) * 0.09], 0.12);
        makeAnimated(root, crystal, 'y', (k - 2) * 0.008, crystal.rotation.y);
      }
      tube(scene, root, 'prism-light-bridge-' + f, [
        a.position.add(new Vector3(0, 16, -6)),
        a.position.add(new Vector3(side * 7, 22, 0)),
        a.position.add(new Vector3(side * 14, 16, 6)),
      ], 0.3, glow);
      for (let prism = 0; prism < 3; prism++) {
        const facet = box(scene, root, 'prism-refraction-panel-' + f + '-' + prism,
          a.position.add(new Vector3(side * (prism - 1) * 8, 27 + (prism % 2) * 4, 8 + prism * 3)),
          [5.2, 0.45, 10.5], prism % 2 ? warm : glow, [0.18, side * 0.1, side * (0.24 + prism * 0.08)]);
        makeAnimated(root, facet, 'y', 0.004 + prism * 0.002, facet.rotation.y);
      }
    }
  } else if (index === 15) {
    // Crimson Pagoda: layered vermilion sanctuaries on separate floating terraces.
    // Roof planes step upward independently; no connected roofline crosses the course.
    for (const [f, side] of [[0.14, -1], [0.35, 1], [0.57, -1], [0.79, 1]]) {
      const a = anchor(samples, f, side, 29, 1);
      const platform = box(scene, root, 'crimson-pagoda-foundation-' + f, a.position, [24, 1.8, 21], dark);
      for (let tier = 0; tier < 3; tier++) {
        const roof = box(scene, root, 'crimson-pagoda-tier-roof-' + f + '-' + tier,
          platform.position.add(new Vector3(0, 3.2 + tier * 3.4, 0)),
          [20 - tier * 4.3, 1.0, 17 - tier * 3.6], tier === 1 ? warm : alloy,
          [0, 0, side * (0.035 + tier * 0.018)]);
        makeAnimated(root, roof, 'y', side * (0.003 + tier * 0.001), roof.position.y);
        for (const xSide of [-1, 1]) {
          cylinder(scene, root, 'crimson-pagoda-lantern-pillar-' + f + '-' + tier + '-' + xSide,
            roof.position.add(new Vector3(xSide * (6 - tier), 1.6, 0)), 3.2, 0.9, alloy, 8);
        }
      }
      for (let lanternIndex = 0; lanternIndex < 5; lanternIndex++) {
        const lanternPosition = platform.position.add(new Vector3((lanternIndex - 2) * 4.2, 9, side * 8));
        const lantern = sphere(scene, root, 'crimson-pagoda-floating-lantern-' + f + '-' + lanternIndex,
          lanternPosition, [1.25, 1.9, 1.25], warm);
        makeAnimated(root, lantern, 'y', 0.15 + lanternIndex * 0.025, 0);
      }
      for (const xSide of [-1, 1]) {
        box(scene, root, 'crimson-pagoda-flying-eave-blade-' + f + '-' + xSide,
          platform.position.add(new Vector3(xSide * 17, 7, 0)), [5.5, 1.4, 14], glow, [0, 0, xSide * 0.12]);
      }
    }
  } else if (index === 16) {
    // Vesper Ring Works: race inside a colossal rotating habitat ring with spokes and service bays.
    const a = center(0.58, 4);
    const shell = ring(scene, root, 'vesper-habitat-main-ring', a.position, 100, 4.2, dark, [0.45, 0.1, 0.2]);
    makeAnimated(root, shell, 'z', 0.009, 0.2);
    for (let i = 0; i < 12; i++) {
      const angle = i * Math.PI / 6;
      const p = a.position.add(new Vector3(Math.cos(angle) * 48, Math.sin(angle) * 48, 0));
      const spoke = box(scene, root, 'vesper-ring-spoke-' + i, p, [3, 3, 23], alloy, [0, 0, angle]);
      const light = box(scene, root, 'vesper-ring-light-' + i, p.add(new Vector3(0, 1.8, 0)), [0.4, 0.2, 15], glow, [0, 0, angle]);
      if (i % 3 === 0) {
        const dock = box(scene, root, 'vesper-repair-dock-' + i,
          p.add(new Vector3(Math.cos(angle) * 8, Math.sin(angle) * 8, 9)),
          [8, 3.2, 11], dark, [0.08, 0.16, angle]);
        box(scene, root, 'vesper-dock-beacon-' + i,
          dock.position.add(new Vector3(0, 2.1, 0)), [5.5, 0.22, 0.6], warm, [0, 0, angle]);
      }
      void spoke; void light;
    }
  } else if (index === 17) {
    // Mycelial Depths: vast mushroom trunks, branching tendrils and spore clouds; no arches.
    for (const [f, side] of [[0.13, -1], [0.34, 1], [0.57, -1], [0.8, 1]]) {
      const a = anchor(samples, f, side, 22, 0);
      const cap = sphere(scene, root, 'mycelium-giant-cap-' + f, a.position.add(new Vector3(0, 24, 0)), [17, 5, 14], warm);
      cylinder(scene, root, 'mycelium-giant-stem-' + f, a.position.add(new Vector3(0, 10, 0)), 20, 3.2, rock, 12);
      for (let k = 0; k < 6; k++) {
        const spore = sphere(scene, root, 'mycelium-spore-cloud-' + f + '-' + k,
          a.position.add(new Vector3(side * (k - 2.5) * 4, 10 + (k % 2) * 5, k * 2)), [2.2, 3.5, 2.2], glow);
        makeAnimated(root, spore, 'y', 0.11 + k * 0.01, 0);
      }
      tube(scene, root, 'mycelium-branching-root-' + f, [
        cap.position.add(new Vector3(-13, 3, -4)),
        cap.position.add(new Vector3(-5, 10, 0)),
        cap.position.add(new Vector3(2, 7, 5)),
        cap.position.add(new Vector3(12, 14, 8)),
      ], 0.9, dark);
    }
  } else if (index === 18) {
    // Nova Scar: wrecked orbital modules, torn solar sails and active flare fragments.
    for (const [f, side] of [[0.14, -1], [0.36, 1], [0.58, -1], [0.83, 1]]) {
      const a = anchor(samples, f, side, 28, 4);
      const hull = box(scene, root, 'nova-wrecked-hull-' + f, a.position, [18, 5, 8], dark, [0.32, f * 2, 0.25]);
      for (let k = 0; k < 3; k++) {
        const shard = box(scene, root, 'nova-torn-solar-sail-' + f + '-' + k,
          hull.position.add(new Vector3(side * (k - 1) * 9, 7 + k * 2, 5)), [10, 0.15, 5], alloy, [0.3, 0.15, side * 0.28]);
        makeAnimated(root, shard, 'z', side * 0.02, shard.rotation.z);
      }
      sphere(scene, root, 'nova-flare-ember-' + f, a.position.add(new Vector3(0, 15, 3)), [5, 5, 5], warm);
      for (let fragment = 0; fragment < 4; fragment++) {
        const shard = sphere(scene, root, 'nova-hull-fragment-' + f + '-' + fragment,
          hull.position.add(new Vector3(side * (fragment - 1.5) * 5.2, 5 + fragment * 1.2, -6 + fragment * 3)),
          [2.4 + fragment * 0.5, 1.2, 3.8], fragment % 2 ? alloy : rock);
        makeAnimated(root, shard, 'z', side * (0.012 + fragment * 0.003), shard.rotation.z);
      }
      tube(scene, root, 'nova-flare-tail-' + f, [
        a.position.add(new Vector3(-side * 8, 13, -3)),
        a.position.add(new Vector3(0, 18, 3)),
        a.position.add(new Vector3(side * 11, 12, 9)),
      ], 0.28, warm);
    }
  } else if (index === 19) {
    // Eclipse Bazaar: suspended alien market platforms, lantern towers and magma canals.
    for (const [f, side] of [[0.14, -1], [0.37, 1], [0.61, -1], [0.82, 1]]) {
      const a = anchor(samples, f, side, 25, 9);
      box(scene, root, 'eclipse-market-terrace-' + f, a.position, [27, 1.8, 19], dark);
      for (let k = 0; k < 4; k++) {
        const lantern = sphere(scene, root, 'eclipse-bazaar-lantern-' + f + '-' + k,
          a.position.add(new Vector3(side * (k - 1.5) * 6, 6 + (k % 2) * 4, k * 3)), [2.5, 3.2, 2.5], k % 2 ? glow : warm);
        makeAnimated(root, lantern, 'y', 0.13, 0);
      }
      for (let k = 0; k < 3; k++) {
        box(scene, root, 'eclipse-suspended-vendor-pod-' + f + '-' + k,
          a.position.add(new Vector3(side * (k - 1) * 8, 14, -8)), [5.5, 4.2, 4.5], rock);
      }
      tube(scene, root, 'eclipse-magma-canal-' + f, [
        a.position.add(new Vector3(-12, -1, 10)),
        a.position.add(new Vector3(0, 0.1, 16)),
        a.position.add(new Vector3(12, -1, 10)),
      ], 0.5, warm);
      for (let canopy = 0; canopy < 3; canopy++) {
        const shade = box(scene, root, 'eclipse-market-sail-canopy-' + f + '-' + canopy,
          a.position.add(new Vector3(side * (canopy - 1) * 8, 17 + (canopy % 2) * 2, -5)),
          [8.2, 0.35, 6.2], canopy % 2 ? glow : warm, [0.1, 0, side * (0.16 + canopy * 0.08)]);
        makeAnimated(root, shade, 'y', 0.005 + canopy * 0.002, shade.rotation.y);
      }
    }
  } else if (index === 20) {
    // Event Horizon: black-hole lens, accretion disk, photon rings and broken light bridges.
    const a = center(0.54, 22);
    const voidSphere = sphere(scene, root, 'event-horizon-black-core', a.position, [62, 62, 62], blackGlass);
    voidSphere.material.emissiveColor = Color3.Black();
    const disk = ring(scene, root, 'event-horizon-accretion-disk', a.position, 112, 6.5, warm, [0.18, 0.1, 0.05]);
    const photon = ring(scene, root, 'event-horizon-photon-ring', a.position, 75, 1.3, glow, [1.32, 0.12, 0.2]);
    makeAnimated(root, disk, 'z', 0.016, 0.05);
    makeAnimated(root, photon, 'y', -0.027, 0.12);
    for (const side of [-1, 1]) {
      tube(scene, root, 'event-horizon-light-bridge-' + side, [
        a.position.add(new Vector3(side * 66, -17, -13)),
        a.position.add(new Vector3(side * 43, 2, 0)),
        a.position.add(new Vector3(side * 72, 22, 17)),
      ], 0.55, glow);
      for (let shardIndex = 0; shardIndex < 3; shardIndex++) {
        const shard = cylinder(scene, root, 'event-horizon-lensing-shard-' + side + '-' + shardIndex,
          a.position.add(new Vector3(side * (78 + shardIndex * 8), -9 + shardIndex * 11, 8 + shardIndex * 4)),
          18 + shardIndex * 4, 2.6 + shardIndex * 0.4, blackGlass, 6,
          [0.18, side * 0.12, side * (0.22 + shardIndex * 0.08)], 0.12);
        makeAnimated(root, shard, 'y', 0.006 + shardIndex * 0.002, shard.rotation.y);
      }
    }
  } else if (index === 21) {
    // Obsidian Canyon: black-glass walls, fractured mineral reefs and violet fault seams.
    for (const [f, side] of [[0.12, -1], [0.31, 1], [0.51, -1], [0.71, 1], [0.88, -1]]) {
      const a = anchor(samples, f, side, 27, 0);
      const cliff = box(scene, root, 'obsidian-canyon-black-glass-cliff-' + f,
        a.position.add(new Vector3(0, 13, 0)), [14, 32, 22], blackGlass, [0.08, f * 2.2, side * 0.11]);
      for (let k = 0; k < 4; k++) {
        const shard = cylinder(scene, root, 'obsidian-canyon-mineral-blade-' + f + '-' + k,
          cliff.position.add(new Vector3(side * (k - 1.5) * 4.2, 16 + k * 1.5, k * 2.2)),
          26 + k * 4, 4.2, k % 2 ? glow : rock, 6, [0.06, 0, side * (k - 1.5) * 0.12], 0.16);
        makeAnimated(root, shard, 'y', 0.009 + k * 0.002, shard.rotation.y);
      }
      tube(scene, root, 'obsidian-canyon-violet-fault-seam-' + f, [
        cliff.position.add(new Vector3(0, -13, 11)),
        cliff.position.add(new Vector3(side * 2.5, 0, 3)),
        cliff.position.add(new Vector3(-side * 1.6, 15, -8)),
      ], 0.42, warm);
      const floatingShard = sphere(scene, root, 'obsidian-canyon-floating-glass-boulder-' + f,
        a.position.add(new Vector3(side * 4, 28, 7)), [5.5, 4.2, 6.4], blackGlass);
      makeAnimated(root, floatingShard, 'y', 0.025, 0);
    }
  } else if (index === 22) {
    // Chronos Array: enormous rotating clockwork gears with radial teeth and synchronized rings.
    for (const [f, side] of [[0.2, -1], [0.5, 1], [0.8, -1]]) {
      const a = anchor(samples, f, side, 27, 16);
      const gear = ring(scene, root, 'chronos-gear-wheel-' + f, a.position, 45, 2.7, alloy, [Math.PI / 2, 0, 0]);
      makeAnimated(root, gear, 'z', side * 0.045, 0);
      for (let k = 0; k < 14; k++) {
        const angle = k * Math.PI * 2 / 14;
        const tooth = box(scene, root, 'chronos-gear-tooth-' + f + '-' + k,
          a.position.add(new Vector3(Math.cos(angle) * 23, Math.sin(angle) * 23, 0)), [3.6, 5.3, 4], alloy, [0, 0, angle]);
        void tooth;
      }
      ring(scene, root, 'chronos-synchronizer-ring-' + f, a.position.add(new Vector3(0, 0, 4)), 23, 0.65, glow, [Math.PI / 2, 0, 0]);
      for (let plane = 0; plane < 3; plane++) {
        const gearPlane = box(scene, root, 'chronos-staggered-gear-plane-' + f + '-' + plane,
          a.position.add(new Vector3(side * (plane - 1) * 9, 8 + plane * 5, 7 + plane * 4)),
          [7.2, 0.8, 12.5], plane === 1 ? glow : alloy, [0.12, plane * 0.08, side * (0.14 + plane * 0.1)]);
        makeAnimated(root, gearPlane, 'z', side * (0.006 + plane * 0.002), gearPlane.rotation.z);
      }
    }
  } else if (index === 23) {
    // Phantom Nebula: monumental derelict silhouettes and dense drifting nebula globes.
    for (const [f, side] of [[0.15, -1], [0.39, 1], [0.64, -1], [0.86, 1]]) {
      const a = anchor(samples, f, side, 31, 12);
      const wreck = box(scene, root, 'phantom-nebula-ghost-hulk-' + f, a.position, [24, 6, 11], dark, [0.38, f * 4, 0.22]);
      for (const s of [-1, 1]) {
        cylinder(scene, root, 'phantom-nebula-broken-engine-' + f + '-' + s, wreck.position.add(new Vector3(s * 12, -1, -4)), 8, 4.5, alloy, 16, [Math.PI / 2, 0, 0]);
      }
      const cloud = sphere(scene, root, 'phantom-nebula-glowing-cloud-' + f, a.position.add(new Vector3(0, 22, 0)), [20, 10, 20], glow);
      cloud.material.alpha = 0.22;
      for (let beacon = 0; beacon < 3; beacon++) {
        const point = anchor(samples, f + (beacon - 1) * 0.018, side, 22 + beacon * 5, 18 + beacon * 3);
        const tower = cylinder(scene, root, 'phantom-nebula-triangulation-beacon-' + f + '-' + beacon,
          point.position, 13 + beacon * 2, 1.25, alloy, 6, [0.08, 0, side * 0.12], 0.15);
        const core = sphere(scene, root, 'phantom-nebula-beacon-core-' + f + '-' + beacon,
          tower.position.add(new Vector3(0, 8.2 + beacon, 0)), [1.4, 2.1, 1.4], warm);
        makeAnimated(root, core, 'y', 0.09 + beacon * 0.025, 0);
      }
    }
  } else if (index === 24) {
    // Leviathan Graveyard: fossilized vertical ribs and vertebrae rise beside the flight lane; no arches.
    for (const [f, side] of [[0.14, -1], [0.38, 1], [0.63, -1], [0.84, 1]]) {
      const a = anchor(samples, f, side, 27, 0);
      for (let k = 0; k < 7; k++) {
        const rib = cylinder(scene, root, 'leviathan-vertical-rib-' + f + '-' + k,
          a.position.add(new Vector3(side * (k - 3) * 2.4, 12, k * 1.2)),
          25 + (k % 2) * 6, 1.6, rock, 7, [0.08, 0, side * 0.16], 0.35);
        makeAnimated(root, rib, 'y', 0.003 + k * 0.0004, 0);
      }
      const spine = tube(scene, root, 'leviathan-spine-' + f, [
        a.position.add(new Vector3(-12, 2, -5)),
        a.position.add(new Vector3(-2, 4, 0)),
        a.position.add(new Vector3(10, 3, 6)),
      ], 2.1, dark);
      void spine;
    }
  } else if (index === 25) {
    // Solar Furnace: huge solar collectors, heat-shield bunkers and a close stellar limb.
    const a = center(0.53, 24);
    const star = sphere(scene, root, 'solar-furnace-stellar-limb', a.position.add(new Vector3(230, 110, 150)), [145, 145, 145], warm);
    ring(scene, root, 'solar-furnace-corona-ring', star.position, 198, 2.3, glow, [0.42, 0.2, 0.1]);
    makeAnimated(root, star, 'y', 0.004, 0);
    for (const [f, side] of [[0.2, -1], [0.5, 1], [0.8, -1]]) {
      const p = anchor(samples, f, side, 26, 3);
      panelArray(scene, root, 'solar-furnace-collector-' + f, p.position, p.tangent, 5, alloy, 4);
      box(scene, root, 'solar-furnace-shield-bunker-' + f, p.position.add(new Vector3(0, -3, 10)), [22, 5, 11], dark);
    }
  } else if (index === 26) {
    // Broken Dimension: separated terrain slabs, impossible-looking gaps and phase gates.
    for (let i = 0; i < 11; i++) {
      const f = 0.08 + i * 0.084;
      const a = anchor(samples, f, i % 2 ? 1 : -1, 18 + (i % 3) * 4, 4 + (i % 4) * 4);
      const slab = box(scene, root, 'fractured-dimension-floating-slab-' + i, a.position,
        [15 + (i % 3) * 4, 1.4, 12 + (i % 4) * 3], i % 2 ? dark : rock,
        [i * 0.08, i * 0.2, (i % 2 ? 1 : -1) * 0.18]);
      makeAnimated(root, slab, 'y', 0.025 + i * 0.002, slab.rotation.y);
      if (i % 2 === 0) {
        ring(scene, root, 'fractured-dimension-phase-gate-' + i, a.position.add(new Vector3(0, 8, 0)), 17, 0.55, glow, [0.1, 0, 0.3]);
      }
    }
  } else if (index === 27) {
    // Ancient Ark: vast interstellar carrier hull, hangar mouths, fin arrays and docking corridors.
    const a = center(0.57, 8);
    const hull = box(scene, root, 'ancient-ark-mother-ship-keel', a.position, [38, 15, 86], dark, [0, 0, 0.08]);
    const bow = cylinder(scene, root, 'ancient-ark-forward-spine', hull.position.add(new Vector3(0, 0, 48)), 28, 18, alloy, 10, [Math.PI / 2, 0, 0], 0.5);
    for (let i = 0; i < 5; i++) {
      const bay = box(scene, root, 'ancient-ark-hangar-mouth-' + i,
        hull.position.add(new Vector3((i - 2) * 7.2, 1.2, 10 - i * 11)), [4.7, 6.8, 0.5], glow);
      makeAnimated(root, bay, 'y', 0.01, 0);
    }
    for (const side of [-1, 1]) {
      const fin = box(scene, root, 'ancient-ark-solar-keel-fin-' + side,
        hull.position.add(new Vector3(side * 26, 3, -7)), [17, 0.8, 67], alloy, [0.1, 0, side * 0.18]);
      void fin;
    }
    ring(scene, root, 'ancient-ark-docking-ring', bow.position.add(new Vector3(0, 0, 11)), 31, 1.4, warm, [Math.PI / 2, 0, 0]);
  } else if (index === 28) {
    // Magnetar Passage: charged magnetic pylons, curved field lines and electrostatic gates.
    for (const [f, side] of [[0.13, -1], [0.33, 1], [0.56, -1], [0.79, 1]]) {
      const a = anchor(samples, f, side, 24, 0);
      const pylon = cylinder(scene, root, 'magnetar-field-pylon-' + f, a.position.add(new Vector3(0, 15, 0)), 30, 2.2, alloy, 16);
      for (let j = 0; j < 3; j++) {
        const coil = ring(scene, root, 'magnetar-coil-' + f + '-' + j, pylon.position.add(new Vector3(0, -8 + j * 8, 0)), 10 + j * 1.5, 0.5, glow, [Math.PI / 2, 0, 0]);
        makeAnimated(root, coil, 'y', (j % 2 ? -1 : 1) * 0.22, 0);
      }
      tube(scene, root, 'magnetar-field-line-' + f, [
        a.position.add(new Vector3(-19, 4, -7)),
        a.position.add(new Vector3(0, 26, 0)),
        a.position.add(new Vector3(19, 4, 7)),
      ], 0.36, warm);
    }
  } else if (index === 29) {
    // Silent Singularity: black core, molten caldera rings and gravity-bent magma streams.
    const a = center(0.54, 19);
    const core = sphere(scene, root, 'silent-singularity-core', a.position, [68, 68, 68], blackGlass);
    const accretion = ring(scene, root, 'silent-singularity-accretion-ring', a.position, 116, 5.8, warm, [0.38, 0.12, 0.1]);
    const horizon = ring(scene, root, 'silent-singularity-horizon-rim', a.position, 83, 1.3, glow, [-0.16, 0.23, 0.4]);
    makeAnimated(root, accretion, 'z', 0.013, 0.1);
    makeAnimated(root, horizon, 'y', -0.022, 0.2);
    for (const side of [-1, 1]) {
      tube(scene, root, 'silent-singularity-magma-stream-' + side, [
        a.position.add(new Vector3(side * 56, -24, -23)),
        a.position.add(new Vector3(side * 36, -4, 0)),
        a.position.add(new Vector3(side * 65, 16, 25)),
      ], 0.7, warm);
    }
    void core;
  } else if (index === 30) {
    // Galactic Crown: monumental crown gate, seven orbital spires and a planet-scale radiant halo.
    const a = center(0.53, 23);
    const halo = ring(scene, root, 'galactic-crown-grand-halo', a.position, 142, 3.3, warm, [0.24, 0.1, 0.08]);
    const inner = ring(scene, root, 'galactic-crown-ion-circuit', a.position, 91, 1.7, glow, [-0.35, 0.3, 0.18]);
    makeAnimated(root, halo, 'z', 0.008, 0.1);
    makeAnimated(root, inner, 'y', -0.019, 0.3);
    for (let k = 0; k < 7; k++) {
      const angle = -Math.PI * 0.82 + k * Math.PI * 0.82 / 6;
      const position = a.position.add(new Vector3(Math.cos(angle) * 61, Math.sin(angle) * 49 + 12, 0));
      const spire = cylinder(scene, root, 'galactic-crown-spire-' + k, position.add(new Vector3(0, 9, 0)),
        18 + (k === 3 ? 17 : 0), 4.8, k % 2 ? glow : warm, 6, [0, 0, -Math.cos(angle) * 0.16], 0.1);
      makeAnimated(root, spire, 'y', 0.012, 0);
    }
  }

  return root;
}

export function animateMapIdentity(root, timeSeconds) {
  const animated = root?.metadata?.animated || [];
  for (const item of animated) {
    item.mesh[item.axis] = item.base + timeSeconds * item.rate;
  }
}
