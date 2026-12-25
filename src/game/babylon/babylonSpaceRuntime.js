import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer';
import { MAPS, PLANES } from '../airCatalog';
import { calculateFlightForces } from './babylonFlightModel';

const FIXED_STEP = 1 / 60;
const MAP_SCALE = 20;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const hexColor = (value) => Color3.FromHexString('#' + (value >>> 0).toString(16).padStart(6, '0'));

const AIRFRAME = {
  orbital_needle: {
    span: 3.45, length: 9.2, thickness: 0.74, mass: 13,
    engines: [0], wing: [[0.08, 2.2], [0.42, 0.95], [3.15, -1.3], [2.35, -2.2], [0.3, -1.55]],
    canard: false, tail: 'single', bodyWidth: 0.72,
  },
  ion_twin_boom: {
    span: 5.2, length: 8.3, thickness: 0.92, mass: 18,
    engines: [-1.12, 1.12], wing: [[0.4, 1.8], [0.9, 0.85], [4.9, -1.0], [4.55, -2.25], [0.45, -1.55]],
    canard: false, tail: 'twin-boom', bodyWidth: 0.92,
  },
  swept_twin: {
    span: 4.65, length: 8.0, thickness: 0.78, mass: 15,
    engines: [-0.82, 0.82], wing: [[0.22, 1.95], [0.8, 1.0], [4.45, -1.2], [3.85, -2.05], [0.35, -1.48]],
    canard: false, tail: 'twin', bodyWidth: 0.78,
  },
  delta_canard: {
    span: 4.8, length: 8.2, thickness: 0.86, mass: 16,
    engines: [-0.86, 0.86], wing: [[0.38, 1.95], [4.6, -1.1], [4.05, -2.2], [0.25, -1.5]],
    canard: true, tail: 'twin', bodyWidth: 0.82,
  },
  forward_swept: {
    span: 5.1, length: 8.4, thickness: 0.76, mass: 15,
    engines: [-0.9, 0.9], wing: [[0.35, 1.85], [4.85, 1.1], [4.05, -0.75], [0.3, -1.55]],
    canard: false, tail: 'canted', bodyWidth: 0.8,
  },
  quad_heavy: {
    span: 6.2, length: 9.1, thickness: 1.1, mass: 25,
    engines: [-1.55, -0.52, 0.52, 1.55], wing: [[0.55, 1.9], [1.35, 0.8], [5.9, -0.7], [5.7, -2.7], [0.55, -2.0]],
    canard: false, tail: 'twin', bodyWidth: 1.25,
  },
  stealth_diamond: {
    span: 5.6, length: 8.6, thickness: 0.72, mass: 16,
    engines: [-0.95, 0.95], wing: [[0.4, 2.15], [2.8, 0.65], [5.5, -1.6], [3.0, -2.55], [0.4, -1.65]],
    canard: false, tail: 'v', bodyWidth: 0.92,
  },
  supersonic_needle: {
    span: 3.3, length: 10.2, thickness: 0.62, mass: 14,
    engines: [0], wing: [[0.12, 2.1], [0.45, 0.8], [2.75, -1.3], [2.45, -2.1], [0.25, -1.5]],
    canard: true, tail: 'single', bodyWidth: 0.6,
  },
  twin_boom: {
    span: 6.0, length: 8.7, thickness: 1.05, mass: 22,
    engines: [-1.55, 1.55], wing: [[0.55, 1.8], [1.2, 0.9], [5.75, -0.4], [5.5, -2.4], [0.45, -1.95]],
    canard: false, tail: 'twin-boom', bodyWidth: 1.1,
  },
  hyper_stealth: {
    span: 5.4, length: 9.8, thickness: 0.7, mass: 17,
    engines: [-0.8, 0.8], wing: [[0.28, 2.4], [1.0, 0.75], [5.1, -1.5], [4.3, -2.5], [0.25, -1.75]],
    canard: true, tail: 'v', bodyWidth: 0.7,
  },
};

function pbr(scene, name, color, metallic = 0.55, roughness = 0.34, emission = null) {
  const material = new PBRMaterial(name, scene);
  material.albedoColor = typeof color === 'number' ? hexColor(color) : Color3.FromHexString(color);
  material.metallic = metallic;
  material.roughness = roughness;
  if (emission) material.emissiveColor = typeof emission === 'number' ? hexColor(emission) : Color3.FromHexString(emission);
  return material;
}

function routePoint(raw) {
  return new Vector3(raw[0] / MAP_SCALE, raw[1] / MAP_SCALE, -raw[2] / MAP_SCALE);
}

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  const blend = (a, b, c, d) =>
    0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
  return new Vector3(
    blend(p0.x, p1.x, p2.x, p3.x),
    blend(p0.y, p1.y, p2.y, p3.y),
    blend(p0.z, p1.z, p2.z, p3.z)
  );
}

function sampleMapRoute(mapDef, samplesPerSegment = 10) {
  const controls = mapDef.waypoints.map(routePoint);
  const samples = [];
  for (let i = 0; i < controls.length - 1; i++) {
    const p0 = controls[Math.max(0, i - 1)];
    const p1 = controls[i];
    const p2 = controls[i + 1];
    const p3 = controls[Math.min(controls.length - 1, i + 2)];
    for (let step = 0; step < samplesPerSegment; step++) {
      samples.push(catmullRom(p0, p1, p2, p3, step / samplesPerSegment));
    }
  }
  samples.push(controls[controls.length - 1].clone());
  return samples;
}

function tangentAt(samples, index) {
  const before = samples[Math.max(0, index - 1)];
  const after = samples[Math.min(samples.length - 1, index + 1)];
  return after.subtract(before).normalize();
}

function frameAt(samples, index) {
  const center = samples[index];
  const tangent = tangentAt(samples, index);
  let right = Vector3.Cross(Vector3.Up(), tangent).normalize();
  if (right.lengthSquared() < 0.0001) right = Vector3.Right();
  const up = Vector3.Cross(tangent, right).normalize();
  return { center, tangent, right, up };
}

function addStaticCollider(rapier, world, shape, x, y, z) {
  const body = world.createRigidBody(rapier.RigidBodyDesc.fixed().setTranslation(x, y, z));
  world.createCollider(shape, body);
}

function createWing(scene, name, sign, points, material, root) {
  const contour = points.map(([x, z]) => [x * sign, z]);
  const count = contour.length;
  const positions = [];
  const indices = [];
  const halfThickness = 0.13;
  for (const [x, z] of contour) positions.push(x, halfThickness, z);
  for (const [x, z] of contour) positions.push(x, -halfThickness, z);
  for (let i = 1; i < count - 1; i++) {
    indices.push(0, i, i + 1);
    indices.push(count, count + i + 1, count + i);
  }
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    indices.push(i, count + i, count + next);
    indices.push(i, count + next, next);
  }
  const mesh = new Mesh(name, scene);
  const normals = [];
  VertexData.ComputeNormals(positions, indices, normals);
  mesh.setVerticesData(VertexBuffer.PositionKind, positions, true);
  mesh.setVerticesData(VertexBuffer.NormalKind, normals, true);
  mesh.setIndices(indices);
  mesh.material = material;
  mesh.parent = root;
  mesh.isPickable = false;
  mesh.convertToFlatShadedMesh();
  return mesh;
}

function createAircraft(scene, planeDef) {
  const spec = AIRFRAME[planeDef.silhouette] || AIRFRAME.swept_twin;
  const root = new TransformNode('airframe-' + planeDef.id, scene);
  const hull = pbr(scene, planeDef.id + '-ceramic-titanium', planeDef.hullColor, 0.84, 0.27);
  const secondary = pbr(scene, planeDef.id + '-carbon-composite', planeDef.secondaryColor, 0.78, 0.34);
  const accent = pbr(scene, planeDef.id + '-edge-alloy', planeDef.accentColor, 0.68, 0.2, planeDef.accentColor);
  const glass = pbr(scene, planeDef.id + '-canopy-glass', planeDef.canopyColor, 0.72, 0.12);
  const exhaust = pbr(scene, planeDef.id + '-plasma', planeDef.flameColor, 0.12, 0.18, planeDef.flameColor);

  const fuselage = MeshBuilder.CreateCylinder(planeDef.id + '-fuselage', {
    height: spec.length, diameterTop: spec.bodyWidth * 0.2, diameterBottom: spec.bodyWidth,
    tessellation: 32,
  }, scene);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.z = 0;
  fuselage.material = hull;
  fuselage.parent = root;

  const nose = MeshBuilder.CreateCylinder(planeDef.id + '-needle-nose', {
    height: spec.length * 0.25, diameterTop: 0.025, diameterBottom: spec.bodyWidth * 0.58,
    tessellation: 28,
  }, scene);
  nose.rotation.x = Math.PI / 2;
  nose.position.z = spec.length * 0.61;
  nose.material = accent;
  nose.parent = root;

  createWing(scene, planeDef.id + '-right-wing', 1, spec.wing, hull, root);
  createWing(scene, planeDef.id + '-left-wing', -1, spec.wing, hull, root);

  const canopy = MeshBuilder.CreateSphere(planeDef.id + '-panoramic-canopy', {
    diameter: 1, segments: 28,
  }, scene);
  canopy.scaling.set(spec.bodyWidth * 0.48, 0.34 + spec.thickness * 0.08, spec.length * 0.19);
  canopy.position.set(0, spec.thickness * 0.44, spec.length * 0.12);
  canopy.material = glass;
  canopy.parent = root;

  const detailSpine = MeshBuilder.CreateBox(planeDef.id + '-upper-spine', {
    width: 0.24, height: 0.1, depth: spec.length * 0.6,
  }, scene);
  detailSpine.position.set(0, spec.thickness * 0.45, -0.3);
  detailSpine.material = accent;
  detailSpine.parent = root;

  const plumeNodes = [];
  for (let i = 0; i < spec.engines.length; i++) {
    const x = spec.engines[i];
    const nozzleLength = spec.engines.length === 4 ? 1.7 : spec.engines.length === 1 ? 2.3 : 2;
    const engine = MeshBuilder.CreateCylinder(planeDef.id + '-engine-pod-' + i, {
      height: nozzleLength * 1.45, diameterTop: 0.44, diameterBottom: 0.76, tessellation: 24,
    }, scene);
    engine.rotation.x = Math.PI / 2;
    engine.position.set(x, -0.14, -spec.length * 0.39);
    engine.material = secondary;
    engine.parent = root;

    const nozzle = MeshBuilder.CreateTorus(planeDef.id + '-nozzle-rim-' + i, {
      diameter: 0.72, thickness: 0.13, tessellation: 28,
    }, scene);
    nozzle.position.set(x, -0.14, -spec.length * 0.39 - nozzleLength * 0.7);
    nozzle.material = accent;
    nozzle.parent = root;

    const plume = MeshBuilder.CreateSphere(planeDef.id + '-plasma-plume-' + i, {
      diameter: 1, segments: 14,
    }, scene);
    plume.scaling.set(0.23, 0.23, 1.65);
    plume.position.set(x, -0.14, -spec.length * 0.39 - nozzleLength * 1.3);
    plume.material = exhaust;
    plume.parent = root;
    plume.isPickable = false;
    plumeNodes.push(plume);
  }

  if (spec.canard) {
    for (const sign of [-1, 1]) {
      const canard = MeshBuilder.CreateBox(planeDef.id + '-forward-canard-' + sign, {
        width: 1.7, height: 0.1, depth: 0.72,
      }, scene);
      canard.position.set(sign * 0.92, 0.16, spec.length * 0.22);
      canard.rotation.y = sign * 0.18;
      canard.material = accent;
      canard.parent = root;
    }
  }

  if (spec.tail === 'twin-boom') {
    for (const sign of [-1, 1]) {
      const boom = MeshBuilder.CreateCylinder(planeDef.id + '-tail-boom-' + sign, {
        height: spec.length * 0.54, diameter: 0.42, tessellation: 16,
      }, scene);
      boom.rotation.x = Math.PI / 2;
      boom.position.set(sign * 1.35, -0.12, -spec.length * 0.28);
      boom.material = secondary;
      boom.parent = root;
    }
    const tailplane = MeshBuilder.CreateBox(planeDef.id + '-connecting-tailplane', {
      width: spec.span * 1.45, height: 0.18, depth: 0.86,
    }, scene);
    tailplane.position.set(0, 0.08, -spec.length * 0.43);
    tailplane.material = hull;
    tailplane.parent = root;
  } else {
    const tailplane = MeshBuilder.CreateBox(planeDef.id + '-tailplane', {
      width: spec.span * (spec.tail === 'single' ? 0.44 : 0.78),
      height: 0.16, depth: 0.82,
    }, scene);
    tailplane.position.set(0, 0.04, -spec.length * 0.4);
    tailplane.material = secondary;
    tailplane.parent = root;
  }

  for (const sign of [-1, 1]) {
    const fin = MeshBuilder.CreateBox(planeDef.id + '-tail-fin-' + sign, {
      width: 0.16, height: spec.tail === 'v' ? 1.05 : 1.34, depth: 1.25,
    }, scene);
    fin.position.set(sign * (spec.tail === 'v' ? 0.66 : 0.84), 0.54, -spec.length * 0.38);
    fin.rotation.z = sign * (spec.tail === 'v' ? 0.44 : -0.13);
    fin.material = accent;
    fin.parent = root;
  }

  const pylons = [];
  const missileCount = Math.min(planeDef.baseMissileCapacity || 0, 4);
  for (let i = 0; i < missileCount; i++) {
    const sign = i % 2 === 0 ? -1 : 1;
    const station = Math.floor(i / 2);
    const missile = MeshBuilder.CreateCylinder(planeDef.id + '-missile-' + i, {
      height: 1.45, diameterTop: 0.08, diameterBottom: 0.14, tessellation: 12,
    }, scene);
    missile.rotation.x = Math.PI / 2;
    missile.position.set(sign * (spec.span * 0.48), -0.25, -0.2 - station * 1.2);
    missile.material = secondary;
    missile.parent = root;
    pylons.push(missile);
  }

  root.metadata = { planeDef, spec, plumeNodes, missileCount };
  return root;
}

function createStarfield(scene, seed) {
  const material = new StandardMaterial('deep-space-star-material', scene);
  material.emissiveColor = new Color3(0.68, 0.82, 1);
  material.disableLighting = true;
  const source = MeshBuilder.CreateSphere('star-source-' + seed, { diameter: 0.46, segments: 4 }, scene);
  source.material = material;
  source.position.set(0, -1800, 0);
  source.scaling.setAll(0.001);
  let state = 8191 + seed * 101;
  const random = () => {
    state = (state * 48271) % 2147483647;
    return state / 2147483647;
  };
  for (let i = 0; i < 260; i++) {
    const star = source.createInstance('star-' + seed + '-' + i);
    const angle = random() * Math.PI * 2;
    const elevation = (random() - 0.5) * 1.1;
    const radius = 240 + random() * 650;
    const z = -80 + random() * 900;
    star.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius + elevation * 210, z);
    star.scaling.setAll(0.14 + random() * 0.62);
  }
}

function createPlanet(scene, mapDef) {
  const radius = 76 + (mapDef.index % 5) * 14;
  const planet = MeshBuilder.CreateSphere('map-' + mapDef.id + '-primary-planet', {
    diameter: radius * 2, segments: 72,
  }, scene);
  planet.position.set(116 + (mapDef.index % 3) * 32, 90 + (mapDef.index % 4) * 18, 445 + (mapDef.index % 4) * 38);

  const positions = planet.getVerticesData(VertexBuffer.PositionKind);
  const colors = [];
  const base = hexColor(mapDef.palette.terrainTint);
  const ocean = hexColor(mapDef.palette.waterTint);
  const land = hexColor(mapDef.palette.ringAccent);
  for (let i = 0; i < positions.length; i += 3) {
    const nx = positions[i] / radius;
    const ny = positions[i + 1] / radius;
    const nz = positions[i + 2] / radius;
    const n = Math.sin(nx * 17 + mapDef.index) * Math.cos(ny * 14 - mapDef.index * 0.7) +
      Math.sin(nz * 21 + nx * 8) * 0.42 +
      Math.cos(ny * 32 + nz * 11) * 0.2;
    const displacement = 1 + n * 0.006;
    positions[i] *= displacement;
    positions[i + 1] *= displacement;
    positions[i + 2] *= displacement;
    const c = n > 0.18 ? land : n > -0.32 ? base : ocean;
    colors.push(c.r, c.g, c.b, 1);
  }
  const indices = planet.getIndices();
  const normals = [];
  VertexData.ComputeNormals(positions, indices, normals);
  planet.setVerticesData(VertexBuffer.PositionKind, positions, true);
  planet.setVerticesData(VertexBuffer.NormalKind, normals, true);
  planet.setVerticesData(VertexBuffer.ColorKind, colors, true);
  planet.refreshBoundingInfo();
  planet.material = pbr(scene, 'planet-' + mapDef.id + '-stratified-surface', '#ffffff', 0.06, 0.94);
  planet.material.useVertexColors = true;
  planet.isPickable = false;

  const atmosphereMat = new StandardMaterial('planet-' + mapDef.id + '-atmosphere', scene);
  atmosphereMat.diffuseColor = hexColor(mapDef.palette.skyTint);
  atmosphereMat.emissiveColor = hexColor(mapDef.palette.skyTint).scale(0.24);
  atmosphereMat.alpha = 0.12;
  atmosphereMat.backFaceCulling = false;
  const atmosphere = MeshBuilder.CreateSphere('planet-' + mapDef.id + '-atmosphere-shell', {
    diameter: radius * 2.065, segments: 48,
  }, scene);
  atmosphere.position.copyFrom(planet.position);
  atmosphere.material = atmosphereMat;
  atmosphere.isPickable = false;

  const ring = MeshBuilder.CreateTorus('planet-' + mapDef.id + '-orbital-ring', {
    diameter: radius * 2.85, thickness: Math.max(1.1, radius * 0.022), tessellation: 144,
  }, scene);
  ring.position.copyFrom(planet.position);
  ring.rotation.set(0.36 + mapDef.index * 0.017, 0.22, -0.34);
  ring.material = pbr(scene, 'planet-' + mapDef.id + '-ice-mineral-ring', mapDef.palette.ringColor, 0.74, 0.22, mapDef.palette.ringColor);
  ring.isPickable = false;

  const moon = MeshBuilder.CreateSphere('map-' + mapDef.id + '-secondary-moon', {
    diameter: radius * 0.25, segments: 32,
  }, scene);
  moon.position.set(planet.position.x - radius * 1.9, planet.position.y - radius * 0.7, planet.position.z + 65);
  moon.material = pbr(scene, 'secondary-moon-rock', mapDef.palette.terrainTint, 0.22, 0.94);
  moon.isPickable = false;
}

function createStation(scene, mapDef) {
  const root = new TransformNode('map-' + mapDef.id + '-orbital-megastructure', scene);
  root.position.set(-118, 54, 350 + mapDef.index * 9);
  const shell = pbr(scene, 'orbital-station-armored-alloy', '#778da2', 0.88, 0.32);
  const dark = pbr(scene, 'orbital-station-graphite', '#1b293a', 0.84, 0.3);
  const glow = pbr(scene, 'orbital-station-ion-markers', mapDef.palette.ringColor, 0.35, 0.2, mapDef.palette.ringColor);
  const spine = MeshBuilder.CreateCylinder('station-central-spine', {
    height: 80, diameter: 8, tessellation: 32,
  }, scene);
  spine.rotation.x = Math.PI / 2;
  spine.parent = root;
  spine.material = shell;
  for (let i = 0; i < 3; i++) {
    const ring = MeshBuilder.CreateTorus('station-habitat-ring-' + i, {
      diameter: 34 + i * 18, thickness: 1.25, tessellation: 80,
    }, scene);
    ring.rotation.y = i * 0.17;
    ring.parent = root;
    ring.material = i === 1 ? glow : dark;
  }
  for (const side of [-1, 1]) {
    const panel = MeshBuilder.CreateBox('station-solar-wing-' + side, {
      width: 38, height: 0.42, depth: 15,
    }, scene);
    panel.position.set(side * 36, 0, -16);
    panel.parent = root;
    panel.material = dark;
  }
}

function createSpaceDebris(scene, mapDef, rapier, world, samples, courseLength) {
  const rockMaterial = pbr(scene, 'map-' + mapDef.id + '-basalt-asteroid', '#5a6877', 0.58, 0.92);
  const source = MeshBuilder.CreateSphere('map-' + mapDef.id + '-asteroid-source', {
    diameter: 1, segments: 9,
  }, scene);
  source.material = rockMaterial;
  source.position.set(0, -1600, 0);
  source.scaling.setAll(0.001);
  let seed = 1777 + mapDef.index * 197;
  const random = () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
  const count = 42 + (mapDef.index % 4) * 8;
  for (let i = 0; i < count; i++) {
    const fraction = 0.08 + random() * 0.84;
    const index = Math.floor(fraction * (samples.length - 1));
    const { center, right, up } = frameAt(samples, index);
    const side = random() > 0.5 ? 1 : -1;
    const distance = 15 + random() * 34;
    const radius = 1.7 + random() * 5.5;
    const position = center.add(right.scale(side * distance)).add(up.scale(4 + random() * 30));
    const rock = source.createInstance('map-' + mapDef.id + '-asteroid-' + i);
    rock.position.copyFrom(position);
    rock.scaling.set(radius * (0.7 + random() * 0.45), radius * (0.6 + random() * 0.75), radius * (0.65 + random() * 0.5));
    rock.rotation.set(random() * 3, random() * 3, random() * 3);
    if (i % 3 === 0) {
      addStaticCollider(
        rapier, world, rapier.ColliderDesc.ball(radius * 0.72),
        position.x, position.y, position.z
      );
    }
  }
}

function buildThemeLandmarks(scene, mapDef, samples) {
  const root = new TransformNode('map-' + mapDef.id + '-signature-environment', scene);
  const stone = pbr(scene, 'map-' + mapDef.id + '-environment-mineral', mapDef.palette.terrainTint, 0.62, 0.88);
  const dark = pbr(scene, 'map-' + mapDef.id + '-environment-structure', mapDef.palette.fogColor, 0.78, 0.45);
  const glow = pbr(scene, 'map-' + mapDef.id + '-environment-lumen', mapDef.palette.ringColor, 0.18, 0.2, mapDef.palette.ringColor);
  const warm = pbr(scene, 'map-' + mapDef.id + '-environment-secondary-lumen', mapDef.palette.ringAccent, 0.28, 0.22, mapDef.palette.ringAccent);

  for (let i = 0; i < 9; i++) {
    const fraction = 0.09 + i * 0.1;
    const index = Math.floor(fraction * (samples.length - 1));
    const { center, right, up } = frameAt(samples, index);
    const side = i % 2 === 0 ? 1 : -1;
    const base = center.add(right.scale(side * (24 + (i % 3) * 4)));
    base.y += 1.5;

    if (mapDef.theme === 'city_night' || mapDef.theme === 'city_sunset') {
      for (let tower = 0; tower < 4; tower++) {
        const height = 10 + ((i * 13 + tower * 7) % 27);
        const building = MeshBuilder.CreateBox('city-' + i + '-tower-' + tower, {
          width: 3.4 + (tower % 2), height, depth: 3.1 + (tower % 3),
        }, scene);
        building.position.set(base.x + side * (tower - 1.5) * 5, base.y + height * 0.5, base.z + tower * 2.2);
        building.material = tower % 2 === 0 ? dark : stone;
        building.parent = root;
        const strip = MeshBuilder.CreateBox('city-' + i + '-light-' + tower, {
          width: 0.18, height: height * 0.72, depth: 0.16,
        }, scene);
        strip.position.copyFrom(building.position);
        strip.position.x += side * 1.78;
        strip.material = tower % 2 === 0 ? glow : warm;
        strip.parent = root;
      }
    } else if (mapDef.theme === 'glacier') {
      for (let shard = 0; shard < 4; shard++) {
        const height = 7 + ((i + shard * 9) % 17);
        const crystal = MeshBuilder.CreateCylinder('cryo-' + i + '-crystal-' + shard, {
          height, diameterTop: 0.1, diameterBottom: 2.4 + shard * 0.28, tessellation: 6,
        }, scene);
        crystal.position.set(base.x + side * shard * 3.5, base.y + height * 0.5, base.z + shard * 1.5);
        crystal.rotation.z = (shard - 1.5) * 0.11;
        crystal.material = shard % 2 ? glow : stone;
        crystal.parent = root;
      }
      const aurora = MeshBuilder.CreateTorus('cryo-' + i + '-aurora-arch', {
        diameter: 24, thickness: 0.22, tessellation: 48,
      }, scene);
      aurora.position.copyFrom(base);
      aurora.position.y += 17;
      aurora.rotation.x = 0.2;
      aurora.material = glow;
      aurora.parent = root;
    } else if (mapDef.theme === 'forest') {
      for (let pod = 0; pod < 5; pod++) {
        const orb = MeshBuilder.CreateSphere('forest-' + i + '-spore-' + pod, {
          diameter: 4 + (pod % 3) * 1.5, segments: 16,
        }, scene);
        orb.position.set(base.x + side * (pod - 2) * 3.1, base.y + 7 + (pod % 2) * 5, base.z + pod * 1.8);
        orb.material = pod % 2 ? glow : warm;
        orb.parent = root;
      }
      const tendril = MeshBuilder.CreateTube('forest-' + i + '-root-tendril', {
        path: [
          base.add(new Vector3(0, -1, 0)),
          base.add(new Vector3(side * 5, 6, 2)),
          base.add(new Vector3(side * 11, 12, 4)),
          base.add(new Vector3(side * 16, 8, 6)),
        ],
        radius: 0.3, tessellation: 9,
      }, scene);
      tendril.material = stone;
      tendril.parent = root;
    } else if (mapDef.theme === 'abandoned_base') {
      const gantry = MeshBuilder.CreateBox('shipyard-' + i + '-gantry', {
        width: 29, height: 1.0, depth: 2.1,
      }, scene);
      gantry.position.copyFrom(base);
      gantry.position.y += 15;
      gantry.material = dark;
      gantry.parent = root;
      for (const legSide of [-1, 1]) {
        const leg = MeshBuilder.CreateBox('shipyard-' + i + '-support-' + legSide, {
          width: 1.25, height: 18, depth: 1.5,
        }, scene);
        leg.position.set(base.x + legSide * 12, base.y + 7, base.z);
        leg.material = stone;
        leg.parent = root;
      }
      const beacon = MeshBuilder.CreateBox('shipyard-' + i + '-beacon', {
        width: 2, height: 0.3, depth: 2,
      }, scene);
      beacon.position.copyFrom(gantry.position);
      beacon.position.y += 1;
      beacon.material = glow;
      beacon.parent = root;
    } else if (mapDef.theme === 'volcano' || mapDef.theme === 'canyon' || mapDef.theme === 'desert') {
      for (let rockIndex = 0; rockIndex < 4; rockIndex++) {
        const height = 7 + ((i * 5 + rockIndex * 3) % 18);
        const rock = MeshBuilder.CreateCylinder('mineral-' + i + '-spire-' + rockIndex, {
          height, diameterTop: 1.2 + rockIndex * 0.5, diameterBottom: 4 + rockIndex,
          tessellation: 7,
        }, scene);
        rock.position.set(base.x + side * rockIndex * 5, base.y + height * 0.46, base.z + rockIndex * 2.8);
        rock.rotation.z = side * (0.08 + rockIndex * 0.05);
        rock.material = rockIndex % 2 ? dark : stone;
        rock.parent = root;
      }
      const magmaLine = MeshBuilder.CreateTube('mineral-' + i + '-energy-seam', {
        path: [base.add(new Vector3(0, 0, 0)), base.add(new Vector3(side * 5, 2, 3)), base.add(new Vector3(side * 10, 0, 7))],
        radius: 0.17, tessellation: 8,
      }, scene);
      magmaLine.material = mapDef.theme === 'volcano' ? warm : glow;
      magmaLine.parent = root;
    } else if (mapDef.theme === 'storm') {
      for (let bubble = 0; bubble < 5; bubble++) {
        const orb = MeshBuilder.CreateSphere('storm-' + i + '-pressure-orb-' + bubble, {
          diameter: 3 + bubble * 0.7, segments: 16,
        }, scene);
        orb.position.set(base.x + side * bubble * 3.2, base.y + 5 + bubble * 2.4, base.z + bubble * 1.4);
        orb.material = bubble % 2 ? glow : warm;
        orb.parent = root;
      }
      const vent = MeshBuilder.CreateCylinder('storm-' + i + '-hydrothermal-vent', {
        height: 13, diameterTop: 0.5, diameterBottom: 3.2, tessellation: 16,
      }, scene);
      vent.position.copyFrom(base);
      vent.position.y += 5;
      vent.material = dark;
      vent.parent = root;
    } else {
      const ring = MeshBuilder.CreateTorus('orbital-' + i + '-megastructure-loop', {
        diameter: 26 + (i % 3) * 4, thickness: 1.3, tessellation: 64,
      }, scene);
      ring.position.copyFrom(base);
      ring.position.y += 12;
      ring.rotation.x = 0.3 + i * 0.08;
      ring.material = i % 2 ? glow : dark;
      ring.parent = root;
      const strut = MeshBuilder.CreateBox('orbital-' + i + '-strut', {
        width: 1.1, height: 15, depth: 1.1,
      }, scene);
      strut.position.copyFrom(base);
      strut.position.y += 7;
      strut.material = stone;
      strut.parent = root;
    }
  }
  return root;
}

function buildCollisionHazards(scene, mapDef, rapier, world, samples, courseWidth) {
  const bodyMaterial = pbr(scene, 'map-' + mapDef.id + '-hazard-titanium', '#17283b', 0.82, 0.3);
  const warningMaterial = pbr(scene, 'map-' + mapDef.id + '-hazard-warning', '#ff526e', 0.18, 0.2, '#c41b43');
  const hazardCount = 5 + Math.min(3, Math.floor(mapDef.difficultyTier / 3));
  for (let i = 0; i < hazardCount; i++) {
    const fraction = 0.16 + i * (0.68 / Math.max(1, hazardCount - 1));
    const index = Math.floor(fraction * (samples.length - 1));
    const { center, right, up } = frameAt(samples, index);
    const side = i % 2 === 0 ? 1 : -1;
    const position = center.add(right.scale(side * courseWidth * 0.77));
    const height = 13 + (i % 3) * 2;
    const pylon = MeshBuilder.CreateCylinder('map-' + mapDef.id + '-armored-pylon-' + i, {
      height, diameterTop: 1.5, diameterBottom: 3.1, tessellation: 20,
    }, scene);
    pylon.position.copyFrom(position);
    pylon.position.addInPlace(up.scale(height * 0.5));
    pylon.material = bodyMaterial;
    pylon.isPickable = false;
    const band = MeshBuilder.CreateTorus('map-' + mapDef.id + '-pylon-ion-band-' + i, {
      diameter: 2.25, thickness: 0.2, tessellation: 28,
    }, scene);
    band.position.copyFrom(pylon.position);
    band.position.y += 2.8;
    band.material = warningMaterial;
    band.isPickable = false;
    addStaticCollider(
      rapier, world, rapier.ColliderDesc.cuboid(1.3, height * 0.5, 1.3),
      pylon.position.x, pylon.position.y, pylon.position.z
    );
  }
}

export class BabylonSpaceRuntime {
  constructor(canvas, onTelemetry, mapId = 'canyon', planeId = 'strizh_1') {
    this.canvas = canvas;
    this.onTelemetry = onTelemetry;
    this.mapDef = MAPS.find((map) => map.id === mapId) || MAPS[0];
    this.planeDef = PLANES.find((plane) => plane.id === planeId) || PLANES[0];
    this.keys = new Set();
    this.pointerSteer = { x: 0, y: 0, active: false };
    this.disposed = false;
    this.frameAccumulator = 0;
    this.frameSamples = 0;
    this.lastHudAt = 0;
    this.lastFrameAt = 0;
    this.fps = 0;
    this.world = null;
    this.planeBody = null;

    this.onKeyDown = (event) => {
      const key = event.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'shift'].includes(key)) event.preventDefault();
      this.keys.add(key);
    };
    this.onKeyUp = (event) => this.keys.delete(event.key.toLowerCase());
    this.onBlur = () => {
      this.keys.clear();
      this.pointerSteer.active = false;
      this.pointerSteer.x = 0;
      this.pointerSteer.y = 0;
    };
    this.onPointerDown = (event) => {
      this.pointerSteer.active = true;
      this.canvas.setPointerCapture?.(event.pointerId);
      this.updatePointer(event);
    };
    this.onPointerMove = (event) => {
      if (this.pointerSteer.active) this.updatePointer(event);
    };
    this.onPointerUp = () => {
      this.pointerSteer.active = false;
      this.pointerSteer.x = 0;
      this.pointerSteer.y = 0;
    };
  }

  async start() {
    this.engine = new Engine(this.canvas, true, {
      antialias: true, stencil: false, preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    this.engine.setHardwareScalingLevel(Math.max(1, Math.min(window.devicePixelRatio || 1, 1.5)));
    this.scene = new Scene(this.engine);

    const palette = this.mapDef.palette;
    const sky = hexColor(palette.skyTint).scale(0.055);
    const fog = hexColor(palette.fogColor);
    this.scene.clearColor = new Color4(sky.r, sky.g, sky.b, 1);
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = clamp(palette.fogDensity * 1.6, 0.00008, 0.0007);
    this.scene.fogColor = fog.scale(0.32);
    this.scene.imageProcessingConfiguration.toneMappingEnabled = true;
    this.scene.imageProcessingConfiguration.exposure = 1.16;
    this.scene.imageProcessingConfiguration.contrast = 1.14;

    this.camera = new FreeCamera('flight-follow-camera', new Vector3(0, 24, -26), this.scene);
    this.camera.minZ = 0.15;
    this.camera.fov = 0.82;
    this.camera.setTarget(new Vector3(0, 10, 14));

    const sun = new DirectionalLight('map-' + this.mapDef.id + '-stellar-key', new Vector3(-0.45, -0.8, 0.3), this.scene);
    sun.position.set(180, 260, -80);
    sun.intensity = clamp(palette.sunIntensity * 0.68, 0.8, 2.2);
    sun.diffuse = hexColor(palette.sunColor);
    const fill = new HemisphericLight('map-' + this.mapDef.id + '-planet-bounce', new Vector3(0, 1, 0), this.scene);
    fill.intensity = 0.68;
    fill.diffuse = hexColor(palette.hemiSky);
    fill.groundColor = hexColor(palette.hemiGround);
    const rim = new PointLight('map-' + this.mapDef.id + '-cyan-rim', new Vector3(-28, 28, 48), this.scene);
    rim.diffuse = hexColor(palette.ringColor);
    rim.intensity = 88;
    rim.range = 250;

    this.glow = new GlowLayer('selective-ion-glow', this.scene, { blurKernelSize: 40 });
    this.glow.intensity = 0.68;

    const spaceDome = MeshBuilder.CreateSphere('deep-space-stellar-dome', {
      diameter: 2400, segments: 24, sideOrientation: Mesh.BACKSIDE,
    }, this.scene);
    spaceDome.position.z = 360;
    const skyMaterial = new StandardMaterial('deep-space-dome-material', this.scene);
    skyMaterial.disableLighting = true;
    skyMaterial.emissiveColor = fog.scale(0.085);
    skyMaterial.backFaceCulling = false;
    spaceDome.material = skyMaterial;
    spaceDome.isPickable = false;

    const samples = sampleMapRoute(this.mapDef);
    this.routeSamples = samples;
    this.courseLength = samples[samples.length - 1].z;
    this.courseWidth = 19 + (this.mapDef.difficultyTier >= 7 ? 1.5 : 0);
    this.courseRoot = new TransformNode('map-' + this.mapDef.id + '-actual-course', this.scene);
    this.environmentRoot = new TransformNode('map-' + this.mapDef.id + '-space-environment', this.scene);

    createStarfield(this.scene, this.mapDef.index);
    createPlanet(this.scene, this.mapDef);
    createStation(this.scene, this.mapDef);
    this.buildTrack(samples);
    buildThemeLandmarks(this.scene, this.mapDef, samples).parent = this.environmentRoot;
    const rapierModule = await import('@dimforge/rapier3d-compat');
    this.rapier = rapierModule.default ?? rapierModule;
    await this.rapier.init();
    if (this.disposed) return;
    this.world = new this.rapier.World({ x: 0, y: -9.81, z: 0 });
    this.world.timestep = FIXED_STEP;

    const floorBody = this.world.createRigidBody(
      this.rapier.RigidBodyDesc.fixed().setTranslation(0, -42, this.courseLength * 0.5)
    );
    this.world.createCollider(
      this.rapier.ColliderDesc.cuboid(700, 0.8, this.courseLength * 0.5 + 160),
      floorBody
    );

    createSpaceDebris(this.scene, this.mapDef, this.rapier, this.world, samples, this.courseLength);
    buildCollisionHazards(this.scene, this.mapDef, this.rapier, this.world, samples, this.courseWidth);

    this.shipRoot = createAircraft(this.scene, this.planeDef);
    this.shipRoot.position.set(samples[0].x, samples[0].y + 1.2, -9);
    this.planeMass = this.shipRoot.metadata.spec.mass;
    this.planeBody = this.world.createRigidBody(
      this.rapier.RigidBodyDesc.dynamic()
        .setTranslation(this.shipRoot.position.x, this.shipRoot.position.y, this.shipRoot.position.z)
        .setLinearDamping(0.025)
        .setAngularDamping(1.2)
        .setCanSleep(false)
    );
    this.world.createCollider(
      this.rapier.ColliderDesc.cuboid(Math.max(2.2, this.shipRoot.metadata.spec.span * 0.68), 0.42, 3.35)
        .setMass(this.planeMass)
        .setFriction(0.22)
        .setRestitution(0.06),
      this.planeBody
    );
    const startingSpeed = (this.planeDef.baseSpeedKmh / 3.6) * 0.78;
    this.planeBody.setLinvel({ x: 0, y: 0, z: startingSpeed }, true);

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown, { passive: false });
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    this.resizeObserver = new ResizeObserver(() => this.engine?.resize());
    this.resizeObserver.observe(this.canvas);
    this.lastFrameAt = performance.now();

    this.renderLoop = () => {
      if (this.disposed) return;
      const now = performance.now();
      const elapsed = clamp((now - this.lastFrameAt) / 1000, 0, 0.05);
      this.lastFrameAt = now;
      this.frameAccumulator += elapsed;
      let steps = 0;
      while (this.frameAccumulator >= FIXED_STEP && steps < 4) {
        this.stepPhysics(FIXED_STEP);
        this.frameAccumulator -= FIXED_STEP;
        steps++;
      }
      if (steps === 4) this.frameAccumulator = 0;
      this.updateVisuals(now);
      this.scene.render();
      this.frameSamples++;
      if (now - this.lastHudAt >= 180) {
        this.fps = Math.round(this.frameSamples * 1000 / Math.max(1, now - this.lastHudAt));
        this.frameSamples = 0;
        this.lastHudAt = now;
        this.emitTelemetry();
      }
    };
    this.engine.runRenderLoop(this.renderLoop);
    this.emitTelemetry();
  }

  buildTrack(samples) {
    const left = [];
    const right = [];
    const laneA = [];
    const laneB = [];
    for (let i = 0; i < samples.length; i++) {
      const { center, right: side } = frameAt(samples, i);
      left.push(center.subtract(side.scale(this.courseWidth * 0.5)));
      right.push(center.add(side.scale(this.courseWidth * 0.5)));
      laneA.push(center.add(side.scale(-3.1)).add(new Vector3(0, 0.18, 0)));
      laneB.push(center.add(side.scale(3.1)).add(new Vector3(0, 0.18, 0)));
    }

    const road = MeshBuilder.CreateRibbon('map-' + this.mapDef.id + '-raceway-surface', {
      pathArray: [left, right], sideOrientation: Mesh.DOUBLESIDE,
    }, this.scene);
    road.material = pbr(this.scene, 'map-' + this.mapDef.id + '-raceway-titanium', '#24374c', 0.86, 0.31);
    road.parent = this.courseRoot;
    road.isPickable = false;

    const railMaterial = pbr(this.scene, 'map-' + this.mapDef.id + '-ion-edge-rails', this.mapDef.palette.ringColor, 0.64, 0.22, this.mapDef.palette.ringColor);
    for (const [index, path] of [left, right].entries()) {
      const raised = path.map((point) => point.add(new Vector3(0, 0.78, 0)));
      const rail = MeshBuilder.CreateTube('map-' + this.mapDef.id + '-edge-rail-' + index, {
        path: raised, radius: 0.23, tessellation: 10,
      }, this.scene);
      rail.material = railMaterial;
      rail.parent = this.courseRoot;
      rail.isPickable = false;
    }

    const laneMaterial = pbr(this.scene, 'map-' + this.mapDef.id + '-lane-light', this.mapDef.palette.ringAccent, 0.4, 0.25, this.mapDef.palette.ringAccent);
    for (const [index, path] of [laneA, laneB].entries()) {
      const stripe = MeshBuilder.CreateTube('map-' + this.mapDef.id + '-lane-' + index, {
        path, radius: 0.055, tessellation: 6,
      }, this.scene);
      stripe.material = laneMaterial;
      stripe.parent = this.courseRoot;
      stripe.isPickable = false;
    }

    const gateColors = [this.mapDef.palette.ringColor, this.mapDef.palette.ringAccent, 0x7dd3fc];
    const gateMaterials = gateColors.map((color, i) => pbr(
      this.scene, 'map-' + this.mapDef.id + '-gate-material-' + i, color, 0.26, 0.19, color
    ));
    const gateCount = Math.max(10, Math.min(24, this.mapDef.ringCount));
    for (let i = 0; i < gateCount; i++) {
      const fraction = 0.06 + (i / (gateCount - 1)) * 0.88;
      const index = Math.floor(fraction * (samples.length - 1));
      const { center, tangent, up } = frameAt(samples, index);
      const gate = MeshBuilder.CreateTorus('map-' + this.mapDef.id + '-flight-gate-' + (i + 1), {
        diameter: this.courseWidth * 0.82, thickness: 0.48, tessellation: 64,
      }, this.scene);
      gate.position.copyFrom(center.add(up.scale(1.2)));
      gate.rotation.y = Math.atan2(tangent.x, tangent.z);
      gate.rotation.x = -Math.atan2(tangent.y, 1);
      gate.material = gateMaterials[i % gateMaterials.length];
      gate.parent = this.courseRoot;
      gate.isPickable = false;
    }

    const navMaterial = pbr(this.scene, 'map-' + this.mapDef.id + '-navigation-beacons', this.mapDef.palette.ringAccent, 0.25, 0.2, this.mapDef.palette.ringAccent);
    for (let i = 0; i < 16; i++) {
      const fraction = (i + 1) / 17;
      const index = Math.floor(fraction * (samples.length - 1));
      const { center, right: side } = frameAt(samples, index);
      const beacon = MeshBuilder.CreateCylinder('map-' + this.mapDef.id + '-navigation-' + i, {
        height: 2.4, diameterTop: 0.16, diameterBottom: 0.48, tessellation: 16,
      }, this.scene);
      beacon.position.copyFrom(center.add(side.scale(-this.courseWidth * 0.58)));
      beacon.position.y += 1.1;
      beacon.material = navMaterial;
      beacon.parent = this.courseRoot;
      beacon.isPickable = false;
    }
  }

  updatePointer(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerSteer.x = clamp(((event.clientX - rect.left) / rect.width - 0.5) * 2, -1, 1);
    this.pointerSteer.y = clamp(((event.clientY - rect.top) / rect.height - 0.5) * 2, -1, 1);
  }

  stepPhysics(dt) {
    if (!this.planeBody || !this.world) return;
    const velocity = this.planeBody.linvel();
    const rotation = this.planeBody.rotation();
    const q = new Quaternion(rotation.x, rotation.y, rotation.z, rotation.w);
    const forward = new Vector3(0, 0, 1).rotateByQuaternionToRef(q, new Vector3());
    const up = new Vector3(0, 1, 0).rotateByQuaternionToRef(q, new Vector3());
    const right = new Vector3(1, 0, 0).rotateByQuaternionToRef(q, new Vector3());
    const key = (name, alternate) => this.keys.has(name) || this.keys.has(alternate);
    const pitchInput =
      (key('s', 'arrowdown') ? 1 : 0) - (key('w', 'arrowup') ? 1 : 0) -
      (this.pointerSteer.active ? this.pointerSteer.y * 0.8 : 0);
    const rollInput =
      (key('d', 'arrowright') ? 1 : 0) - (key('a', 'arrowleft') ? 1 : 0) +
      (this.pointerSteer.active ? this.pointerSteer.x * 0.8 : 0);
    const yawInput = (this.keys.has('e') ? 1 : 0) - (this.keys.has('q') ? 1 : 0) + rollInput * 0.2;
    const boost = this.keys.has(' ') || this.keys.has('space');
    const brake = this.keys.has('shift');

    const model = calculateFlightForces({
      velocity,
      forward,
      up,
      right,
      angularVelocity: this.planeBody.angvel(),
      pitch: pitchInput,
      roll: rollInput,
      yaw: yawInput,
      boost,
      brake,
      baseSpeedKmh: this.planeDef.baseSpeedKmh,
      boostSpeedKmh: this.planeDef.boostSpeedKmh,
      handling: this.planeDef.handling,
      mass: this.planeMass,
    });
    this.planeBody.resetForces(true);
    this.planeBody.resetTorques(true);
    this.planeBody.addForce(model.force, true);
    this.planeBody.addTorque(model.torque, true);
    this.world.timestep = dt;
    this.world.step();

    const nextVelocity = this.planeBody.linvel();
    const speed = Math.hypot(nextVelocity.x, nextVelocity.y, nextVelocity.z);
    const maxSpeed = (this.planeDef.boostSpeedKmh / 3.6) * 1.06;
    if (speed > maxSpeed) {
      const factor = maxSpeed / speed;
      this.planeBody.setLinvel({
        x: nextVelocity.x * factor,
        y: nextVelocity.y * factor,
        z: nextVelocity.z * factor,
      }, true);
    }
  }

  updateVisuals(now) {
    if (!this.planeBody || !this.shipRoot) return;
    const pose = this.planeBody.translation();
    const rotation = this.planeBody.rotation();
    this.shipRoot.position.set(pose.x, pose.y, pose.z);
    this.shipRoot.rotationQuaternion = new Quaternion(rotation.x, rotation.y, rotation.z, rotation.w);

    const boost = this.keys.has(' ') || this.keys.has('space');
    const plumes = this.shipRoot.metadata?.plumeNodes || [];
    const pulse = 0.96 + Math.sin(now * 0.018) * 0.07;
    for (const plume of plumes) {
      plume.scaling.z = (boost ? 3.1 : 1.65) * pulse;
      plume.scaling.x = boost ? 0.31 : 0.23;
      plume.scaling.y = boost ? 0.31 : 0.23;
    }

    const desiredCamera = this.shipRoot.position.add(new Vector3(0, 7.5, -21));
    this.camera.position = Vector3.Lerp(this.camera.position, desiredCamera, 0.09);
    this.camera.setTarget(this.shipRoot.position.add(new Vector3(0, 1.2, 12)));
    const speed = this.planeBody.linvel();
    const targetFov = 0.78 + clamp(Math.hypot(speed.x, speed.y, speed.z) / 300, 0, 0.11);
    this.camera.fov += (targetFov - this.camera.fov) * 0.035;
  }

  emitTelemetry() {
    if (!this.planeBody || !this.onTelemetry) return;
    const pose = this.planeBody.translation();
    const velocity = this.planeBody.linvel();
    this.onTelemetry({
      speedKmh: Math.hypot(velocity.x, velocity.y, velocity.z) * 3.6,
      altitude: pose.y,
      progress: clamp((pose.z / this.courseLength) * 100, 0, 100),
      fps: this.fps,
      boost: this.keys.has(' ') || this.keys.has('space'),
      mapName: this.mapDef.name,
      planeName: this.planeDef.name,
    });
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.engine?.stopRenderLoop(this.renderLoop);
    this.resizeObserver?.disconnect();
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.world?.free();
    this.scene?.dispose();
    this.engine?.dispose();
  }
}
