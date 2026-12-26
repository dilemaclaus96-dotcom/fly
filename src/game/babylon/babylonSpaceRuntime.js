import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { PointLight } from '@babylonjs/core/Lights/pointLight';
import { Color3, Color4 } from '@babylonjs/core/Maths/math.color';
import { Quaternion, Vector3 } from '@babylonjs/core/Maths/math.vector';
import { PBRMaterial } from '@babylonjs/core/Materials/PBR/pbrMaterial';
import { ImageProcessingConfiguration } from '@babylonjs/core/Materials/imageProcessingConfiguration';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import { Mesh } from '@babylonjs/core/Meshes/mesh';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { VertexBuffer } from '@babylonjs/core/Buffers/buffer';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData';
import { GlowLayer } from '@babylonjs/core/Layers/glowLayer';
import { MAPS, PLANES } from '../airCatalog';
import { calculateFlightForces } from './babylonFlightModel';
import { buildMapIdentity, animateMapIdentity } from './babylonMapIdentity';
import { AirAudioEngine } from '../airAudio';
import { BABYLON_AIRFRAME_PROFILES, BABYLON_AIRCRAFT_VISUAL_PROFILE } from './babylonAirframeProfiles';
import { BABYLON_MAP_HAZARD_LAYOUTS } from './babylonMapHazardProfiles';
import { MAP_WORLD_PROFILES } from './babylonContentProfile';

const FIXED_STEP = 1 / 60;
const MAP_SCALE = 20;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const hexColor = (value) => Color3.FromHexString('#' + (value >>> 0).toString(16).padStart(6, '0'));

const AIRFRAME = BABYLON_AIRFRAME_PROFILES;

function pbr(scene, name, color, metallic = 0.55, roughness = 0.34, emission = null) {
  const material = new PBRMaterial(name, scene);
  material.albedoColor = typeof color === 'number' ? hexColor(color) : Color3.FromHexString(color);
  material.metallic = metallic;
  material.roughness = roughness;
  if (emission) material.emissiveColor = typeof emission === 'number' ? hexColor(emission) : Color3.FromHexString(emission);
  return material;
}

function createImageProfile(exposure, contrast) {
  const profile = new ImageProcessingConfiguration();
  profile.applyByPostProcess = false;
  profile.toneMappingEnabled = true;
  profile.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
  profile.exposure = exposure;
  profile.contrast = contrast;
  return profile;
}

function applyImageProfile(meshes, profile) {
  for (const mesh of meshes) {
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of materials) {
      if (material && 'imageProcessingConfiguration' in material) {
        material.imageProcessingConfiguration = profile;
      }
    }
  }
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

function buildLoftedFuselage(scene, planeDef, spec, material) {
  const scaleX = spec.bodyWidth;
  const scaleY = spec.thickness;
  const length = spec.length;
  const stations = [
    [0.59, 0.025, 0.035],
    [0.48, 0.22, 0.17],
    [0.31, 0.40, 0.28],
    [0.08, 0.50, 0.34],
    [-0.18, 0.47, 0.32],
    [-0.39, 0.35, 0.25],
    [-0.55, 0.24, 0.18],
  ];
  const radialSegments = 32;
  const positions = [];
  const indices = [];

  for (const [zFraction, rxScale, ryScale] of stations) {
    for (let j = 0; j < radialSegments; j++) {
      const angle = (j / radialSegments) * Math.PI * 2;
      positions.push(
        Math.cos(angle) * scaleX * rxScale,
        Math.sin(angle) * scaleY * ryScale,
        zFraction * length
      );
    }
  }

  for (let i = 0; i < stations.length - 1; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const next = (j + 1) % radialSegments;
      const a = i * radialSegments + j;
      const b = i * radialSegments + next;
      const c = (i + 1) * radialSegments + j;
      const d = (i + 1) * radialSegments + next;
      indices.push(a, c, b, b, c, d);
    }
  }

  const mesh = new Mesh(planeDef.id + '-sculpted-fuselage-loft', scene);
  const normals = [];
  VertexData.ComputeNormals(positions, indices, normals);
  mesh.setVerticesData(VertexBuffer.PositionKind, positions, true);
  mesh.setVerticesData(VertexBuffer.NormalKind, normals, true);
  mesh.setIndices(indices);
  mesh.material = material;
  mesh.isPickable = false;
  return mesh;
}

function wingBoundsAt(points, spanPosition) {
  const intersections = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    const minX = Math.min(a[0], b[0]);
    const maxX = Math.max(a[0], b[0]);
    if (spanPosition < minX - 0.0001 || spanPosition > maxX + 0.0001) continue;
    if (Math.abs(b[0] - a[0]) < 0.0001) {
      intersections.push(a[1], b[1]);
    } else {
      const t = (spanPosition - a[0]) / (b[0] - a[0]);
      if (t >= -0.0001 && t <= 1.0001) intersections.push(a[1] + (b[1] - a[1]) * t);
    }
  }
  if (intersections.length < 2) {
    const maxSpan = Math.max(...points.map((point) => point[0]));
    const fraction = Math.max(0, Math.min(1, spanPosition / Math.max(0.001, maxSpan)));
    return { leading: 1.8 * (1 - fraction) + 0.45, trailing: -1.6 * (1 - fraction) - 0.24 };
  }
  return {
    leading: Math.max(...intersections),
    trailing: Math.min(...intersections),
  };
}

function createAirfoilWing(scene, planeDef, spec, sign, material, edgeMaterial, root) {
  const spanRows = 9;
  const chordRows = 15;
  const maxSpan = Math.max(...spec.wing.map((point) => point[0]));
  const positions = [];
  const indices = [];
  const leadingEdge = [];
  const trailingEdge = [];
  const thicknessRatio = planeDef.index <= 2 ? 0.105 : planeDef.index <= 5 ? 0.12 : planeDef.index <= 7 ? 0.095 : 0.082;

  for (let surface = 0; surface < 2; surface++) {
    const offset = surface * spanRows * chordRows;
    for (let row = 0; row < spanRows; row++) {
      const spanFraction = 0.035 + (row / (spanRows - 1)) * 0.965;
      const x = maxSpan * spanFraction;
      const bounds = wingBoundsAt(spec.wing, x);
      const chord = Math.max(0.28, bounds.leading - bounds.trailing);
      const dihedral = (spec.dihedral ?? 0.19) * spanFraction * spanFraction;
      for (let col = 0; col < chordRows; col++) {
        const chordFraction = col / (chordRows - 1);
        const profile = 5 * thicknessRatio * (
          0.2969 * Math.sqrt(Math.max(0.0001, chordFraction)) -
          0.1260 * chordFraction -
          0.3516 * chordFraction ** 2 +
          0.2843 * chordFraction ** 3 -
          0.1015 * chordFraction ** 4
        );
        const camber = Math.sin(chordFraction * Math.PI) * chord * 0.009;
        const upper = (profile * chord + camber) * (surface === 0 ? 1 : -1);
        positions.push(sign * x, dihedral + upper, bounds.leading - chordFraction * chord);
        if (row === 0 && col === 0) leadingEdge.push(new Vector3(sign * x, dihedral, bounds.leading));
        if (row === spanRows - 1 && col === 0) leadingEdge.push(new Vector3(sign * x, dihedral, bounds.leading));
        if (row === 0 && col === chordRows - 1) trailingEdge.push(new Vector3(sign * x, dihedral, bounds.trailing));
        if (row === spanRows - 1 && col === chordRows - 1) trailingEdge.push(new Vector3(sign * x, dihedral, bounds.trailing));
      }
    }

    for (let row = 0; row < spanRows - 1; row++) {
      for (let col = 0; col < chordRows - 1; col++) {
        const a = offset + row * chordRows + col;
        const b = a + 1;
        const c = offset + (row + 1) * chordRows + col;
        const d = c + 1;
        if (surface === 0) indices.push(a, c, b, b, c, d);
        else indices.push(a, b, c, b, d, c);
      }
    }
  }

  const mesh = new Mesh(planeDef.id + (sign > 0 ? '-right-airfoil-wing' : '-left-airfoil-wing'), scene);
  const normals = [];
  VertexData.ComputeNormals(positions, indices, normals);
  mesh.setVerticesData(VertexBuffer.PositionKind, positions, true);
  mesh.setVerticesData(VertexBuffer.NormalKind, normals, true);
  mesh.setIndices(indices);
  mesh.material = material;
  mesh.parent = root;
  mesh.isPickable = false;

  const leadingPoints = [];
  const trailingPoints = [];
  for (let row = 0; row < spanRows; row++) {
    const spanFraction = 0.035 + (row / (spanRows - 1)) * 0.965;
    const x = maxSpan * spanFraction;
    const bounds = wingBoundsAt(spec.wing, x);
    const dihedral = (spec.dihedral ?? 0.19) * spanFraction * spanFraction;
    leadingPoints.push(new Vector3(sign * x, dihedral, bounds.leading));
    trailingPoints.push(new Vector3(sign * x, dihedral, bounds.trailing));
  }
  const leading = MeshBuilder.CreateTube(planeDef.id + '-leading-edge-' + sign, {
    path: leadingPoints, radius: 0.045, tessellation: 8,
  }, scene);
  leading.material = edgeMaterial;
  leading.parent = root;
  leading.isPickable = false;

  const trailing = MeshBuilder.CreateTube(planeDef.id + '-trailing-edge-' + sign, {
    path: trailingPoints, radius: 0.026, tessellation: 8,
  }, scene);
  trailing.material = edgeMaterial;
  trailing.parent = root;
  trailing.isPickable = false;
  return { mesh, maxSpan };
}

function createAircraft(scene, planeDef) {
  const spec = AIRFRAME[planeDef.silhouette] || AIRFRAME.swept_twin;
  const tier = planeDef.index;
  const root = new TransformNode('airframe-' + planeDef.id, scene);
  const hull = pbr(scene, planeDef.id + '-ceramic-titanium', planeDef.hullColor, 0.84, tier >= 8 ? 0.2 : 0.28);
  const secondary = pbr(scene, planeDef.id + '-carbon-composite', planeDef.secondaryColor, 0.8, 0.34);
  const accent = pbr(scene, planeDef.id + '-edge-alloy', planeDef.accentColor, 0.72, 0.19, planeDef.accentColor);
  const darkTrim = pbr(scene, planeDef.id + '-recessed-composite', '#080f1c', 0.86, 0.24);
  const glass = pbr(scene, planeDef.id + '-ceramic-canopy', planeDef.canopyColor, 0.76, 0.11);
  const exhaust = pbr(scene, planeDef.id + '-plasma', planeDef.flameColor, 0.08, 0.16, planeDef.flameColor);
  const nozzleGlow = pbr(scene, planeDef.id + '-nozzle-ceramic', planeDef.accentColor, 0.76, 0.2, planeDef.flameColor);

  // The starter aircraft remain visually clean; advanced tiers gain more aerodynamic
  // surfaces, ducts, cooling panels, vector nozzles and hardpoint fairings.
  const fuselage = buildLoftedFuselage(scene, planeDef, spec, hull);
  fuselage.parent = root;

  const lowerKeel = MeshBuilder.CreateBox(planeDef.id + '-ventral-armored-keel', {
    width: spec.bodyWidth * 0.62, height: 0.18 + tier * 0.012, depth: spec.length * 0.55,
  }, scene);
  lowerKeel.position.set(0, -spec.thickness * 0.28, -0.12);
  lowerKeel.material = secondary;
  lowerKeel.parent = root;

  const cockpit = MeshBuilder.CreateSphere(planeDef.id + '-single-seat-panoramic-canopy', {
    diameter: 1, segments: tier >= 8 ? 36 : 24,
  }, scene);
  cockpit.scaling.set(spec.bodyWidth * (tier >= 8 ? 0.53 : 0.46), 0.29 + spec.thickness * 0.14, spec.length * (tier >= 8 ? 0.22 : 0.18));
  cockpit.position.set(0, spec.thickness * 0.42, spec.length * 0.13);
  cockpit.material = glass;
  cockpit.parent = root;

  const cockpitRim = MeshBuilder.CreateTorus(planeDef.id + '-canopy-pressure-seal', {
    diameter: spec.bodyWidth * 0.92, thickness: 0.075, tessellation: 32,
  }, scene);
  cockpitRim.scaling.set(1, 0.74, 1.35);
  cockpitRim.position.set(0, spec.thickness * 0.39, spec.length * 0.11);
  cockpitRim.material = accent;
  cockpitRim.parent = root;

  const dorsalSpine = MeshBuilder.CreateBox(planeDef.id + '-dorsal-composite-spine', {
    width: spec.bodyWidth * (tier >= 8 ? 0.5 : 0.34),
    height: 0.1 + tier * 0.018,
    depth: spec.length * 0.46,
  }, scene);
  dorsalSpine.position.set(0, spec.thickness * 0.42, -spec.length * 0.17);
  dorsalSpine.material = tier >= 8 ? accent : secondary;
  dorsalSpine.parent = root;

  const wingControls = [];
  const plumeNodes = [];
  const vectorNozzles = [];

  for (const sign of [-1, 1]) {
    const wing = createAirfoilWing(scene, planeDef, spec, sign, hull, accent, root);
    const control = MeshBuilder.CreateBox(planeDef.id + '-outer-aileron-' + sign, {
      width: spec.span * 0.25, height: 0.075, depth: 0.68 + tier * 0.035,
    }, scene);
    control.position.set(sign * wing.maxSpan * 0.71, 0.06, -1.15 - tier * 0.025);
    control.material = tier >= 7 ? accent : secondary;
    control.parent = root;
    wingControls.push(control);

    if (tier >= 3) {
      const flap = MeshBuilder.CreateBox(planeDef.id + '-inner-flaperon-' + sign, {
        width: spec.span * 0.16, height: 0.06, depth: 0.54,
      }, scene);
      flap.position.set(sign * wing.maxSpan * 0.36, 0.035, -1.1);
      flap.material = secondary;
      flap.parent = root;
      wingControls.push(flap);
    }

    if (tier >= 5) {
      const wingFence = MeshBuilder.CreateBox(planeDef.id + '-wing-fence-' + sign, {
        width: 0.12, height: 0.5 + tier * 0.045, depth: 1.65,
      }, scene);
      wingFence.position.set(sign * wing.maxSpan * 0.62, 0.22, -0.15);
      wingFence.material = accent;
      wingFence.parent = root;
    }

    if (tier >= 7) {
      const wingtipPod = MeshBuilder.CreateCylinder(planeDef.id + '-wingtip-sensor-pod-' + sign, {
        height: 1.65, diameterTop: 0.14, diameterBottom: 0.34, tessellation: 18,
      }, scene);
      wingtipPod.rotation.x = Math.PI / 2;
      wingtipPod.position.set(sign * wing.maxSpan * 0.97, 0.1, -0.15);
      wingtipPod.material = darkTrim;
      wingtipPod.parent = root;
      const nav = sphere(scene, root, planeDef.id + '-wingtip-nav-light-' + sign,
        wingtipPod.position.add(new Vector3(0, 0.18, 0)), [0.16, 0.16, 0.16], sign < 0 ? accent : exhaust);
      void nav;
    }
  }

  // Distinct intakes and engine nacelles make the propulsion architecture readable at a glance.
  for (let i = 0; i < spec.engines.length; i++) {
    const x = spec.engines[i];
    const nozzleLength = spec.engines.length === 4 ? 1.7 : spec.engines.length === 1 ? 2.45 : 2.15;
    const engine = MeshBuilder.CreateCylinder(planeDef.id + '-turbine-nacelle-' + i, {
      height: nozzleLength * 1.45,
      diameterTop: 0.36 + tier * 0.018,
      diameterBottom: 0.68 + tier * 0.024,
      tessellation: 28,
    }, scene);
    engine.rotation.x = Math.PI / 2;
    engine.position.set(x, -0.17, -spec.length * 0.37);
    engine.material = secondary;
    engine.parent = root;

    const intake = MeshBuilder.CreateTorus(planeDef.id + '-variable-intake-lip-' + i, {
      diameter: 0.74 + tier * 0.035, thickness: 0.095, tessellation: 28,
    }, scene);
    intake.position.set(x, -0.16, -spec.length * 0.37 + nozzleLength * 0.55);
    intake.material = darkTrim;
    intake.parent = root;

    const nozzle = MeshBuilder.CreateTorus(planeDef.id + '-ceramic-exhaust-nozzle-' + i, {
      diameter: 0.72 + tier * 0.04, thickness: 0.14 + tier * 0.006, tessellation: 32,
    }, scene);
    nozzle.position.set(x, -0.17, -spec.length * 0.37 - nozzleLength * 0.73);
    nozzle.material = nozzleGlow;
    nozzle.parent = root;

    const inner = MeshBuilder.CreateCylinder(planeDef.id + '-exhaust-core-' + i, {
      height: 0.26, diameterTop: 0.46 + tier * 0.025, diameterBottom: 0.46 + tier * 0.025, tessellation: 28,
    }, scene);
    inner.rotation.x = Math.PI / 2;
    inner.position.set(x, -0.17, -spec.length * 0.37 - nozzleLength * 0.71);
    inner.material = darkTrim;
    inner.parent = root;

    const plume = MeshBuilder.CreateSphere(planeDef.id + '-plasma-plume-' + i, { diameter: 1, segments: 18 }, scene);
    plume.scaling.set(0.22 + tier * 0.009, 0.22 + tier * 0.009, 1.55 + tier * 0.1);
    plume.position.set(x, -0.17, -spec.length * 0.37 - nozzleLength * 1.3);
    plume.material = exhaust;
    plume.parent = root;
    plume.isPickable = false;
    plumeNodes.push(plume);

    const vector = new TransformNode(planeDef.id + '-vectoring-nozzle-pivot-' + i, scene);
    vector.position.set(x, -0.17, -spec.length * 0.37 - nozzleLength * 0.75);
    vector.parent = root;
    nozzle.parent = vector;
    inner.parent = vector;
    vectorNozzles.push(vector);
  }

  if (spec.canard) {
    for (const sign of [-1, 1]) {
      const canard = MeshBuilder.CreateBox(planeDef.id + '-active-canard-' + sign, {
        width: spec.span * 0.28, height: 0.1, depth: 0.9,
      }, scene);
      canard.position.set(sign * spec.span * 0.16, 0.15, spec.length * 0.22);
      canard.rotation.y = sign * 0.13;
      canard.material = accent;
      canard.parent = root;
      wingControls.push(canard);
    }
  }

  if (spec.tail === 'twin-boom') {
    for (const sign of [-1, 1]) {
      const boom = MeshBuilder.CreateCylinder(planeDef.id + '-twin-tail-boom-' + sign, {
        height: spec.length * 0.58, diameter: 0.34 + tier * 0.012, tessellation: 20,
      }, scene);
      boom.rotation.x = Math.PI / 2;
      boom.position.set(sign * (spec.span * 0.25), -0.1, -spec.length * 0.28);
      boom.material = secondary;
      boom.parent = root;
    }
    const tailplane = MeshBuilder.CreateBox(planeDef.id + '-twin-boom-tailplane', {
      width: spec.span * 1.48, height: 0.18, depth: 0.9,
    }, scene);
    tailplane.position.set(0, 0.08, -spec.length * 0.43);
    tailplane.material = hull;
    tailplane.parent = root;
  } else {
    const tailplane = MeshBuilder.CreateBox(planeDef.id + '-horizontal-stabilizer', {
      width: spec.span * (spec.tail === 'single' ? 0.38 : 0.72),
      height: 0.14, depth: 0.78,
    }, scene);
    tailplane.position.set(0, 0.05, -spec.length * 0.42);
    tailplane.material = secondary;
    tailplane.parent = root;
  }

  for (const sign of [-1, 1]) {
    const fin = MeshBuilder.CreateBox(planeDef.id + '-canted-vertical-stabilizer-' + sign, {
      width: 0.15 + tier * 0.008, height: spec.tail === 'v' ? 1.1 : 1.3, depth: 1.25,
    }, scene);
    fin.position.set(sign * (spec.tail === 'v' ? 0.65 : 0.88), 0.58, -spec.length * 0.39);
    fin.rotation.z = sign * (spec.tail === 'v' ? 0.52 : -0.14);
    fin.material = accent;
    fin.parent = root;
  }

  // Increasingly sophisticated cooling / sensor / armor modules from aircraft #3 onward.
  const detailCount = Math.max(1, tier - 1);
  for (let i = 0; i < detailCount; i++) {
    const fraction = (i + 1) / (detailCount + 1);
    const z = spec.length * 0.23 - fraction * spec.length * 0.63;
    const side = i % 2 === 0 ? 1 : -1;
    const panel = MeshBuilder.CreateBox(planeDef.id + '-service-panel-' + i, {
      width: spec.bodyWidth * 0.78, height: 0.055, depth: 0.42 + tier * 0.025,
    }, scene);
    panel.position.set(side * spec.bodyWidth * 0.41, 0.12, z);
    panel.rotation.y = side * 0.12;
    panel.material = i % 3 === 0 ? accent : secondary;
    panel.parent = root;
  }

  if (tier >= 6) {
    for (const sign of [-1, 1]) {
      const armor = MeshBuilder.CreateBox(planeDef.id + '-shoulder-armor-' + sign, {
        width: 1.3 + tier * 0.11, height: 0.16, depth: 2.8 + tier * 0.14,
      }, scene);
      armor.position.set(sign * (spec.bodyWidth * 0.72), -0.06, -0.72);
      armor.rotation.y = sign * 0.14;
      armor.material = secondary;
      armor.parent = root;
      const vent = MeshBuilder.CreateBox(planeDef.id + '-shoulder-vent-' + sign, {
        width: 0.16, height: 0.1, depth: 1.2,
      }, scene);
      vent.position.copyFrom(armor.position.add(new Vector3(sign * 0.18, 0.14, 0)));
      vent.material = accent;
      vent.parent = root;
    }
  }

  if (tier >= 8) {
    const dorsalRadar = MeshBuilder.CreateBox(planeDef.id + '-advanced-sensor-keel', {
      width: 0.34, height: 0.22, depth: spec.length * 0.38,
    }, scene);
    dorsalRadar.position.set(0, spec.thickness * 0.58, -spec.length * 0.23);
    dorsalRadar.material = accent;
    dorsalRadar.parent = root;

    for (const sign of [-1, 1]) {
      const plasmaRail = MeshBuilder.CreateTube(planeDef.id + '-wing-plasma-rail-' + sign, {
        path: [
          new Vector3(sign * spec.span * 0.12, 0.15, 1.4),
          new Vector3(sign * spec.span * 0.43, 0.22, -0.1),
          new Vector3(sign * spec.span * 0.88, 0.3, -1.6),
        ],
        radius: tier === 10 ? 0.11 : 0.075,
        tessellation: 8,
      }, scene);
      plasmaRail.material = accent;
      plasmaRail.parent = root;
      plasmaRail.isPickable = false;
    }
  }

  if (tier === 10) {
    // SO-10 flagship: triple-faceted dorsal crown, gold ion rings and oversized vector thrust.
    for (const sign of [-1, 1]) {
      const canard = MeshBuilder.CreateBox(planeDef.id + '-omega-leading-edge-control-' + sign, {
        width: 2.4, height: 0.13, depth: 1.2,
      }, scene);
      canard.position.set(sign * 1.0, 0.25, spec.length * 0.3);
      canard.rotation.y = sign * 0.22;
      canard.material = nozzleGlow;
      canard.parent = root;
    }
    for (let i = 0; i < 3; i++) {
      const crown = MeshBuilder.CreateBox(planeDef.id + '-omega-dorsal-fin-' + i, {
        width: 0.16, height: 0.5 + i * 0.18, depth: 2.7 + i * 0.55,
      }, scene);
      crown.position.set((i - 1) * 0.32, 0.66 + i * 0.07, -2.0 - i * 0.7);
      crown.rotation.z = (i - 1) * 0.18;
      crown.material = nozzleGlow;
      crown.parent = root;
    }
  }

  const missileCount = Math.min(planeDef.baseMissileCapacity || 0, 4);
  for (let i = 0; i < missileCount; i++) {
    const sign = i % 2 === 0 ? -1 : 1;
    const station = Math.floor(i / 2);
    const x = sign * (spec.span * (0.34 + station * 0.19));
    const missile = MeshBuilder.CreateCylinder(planeDef.id + '-wing-mounted-missile-' + i, {
      height: 1.6, diameterTop: 0.05, diameterBottom: 0.17, tessellation: 16,
    }, scene);
    missile.rotation.x = Math.PI / 2;
    missile.position.set(x, -0.3, -0.15 - station * 1.1);
    missile.material = tier >= 8 ? accent : secondary;
    missile.parent = root;

    const fairing = MeshBuilder.CreateBox(planeDef.id + '-missile-pylon-fairing-' + i, {
      width: 0.34, height: 0.17, depth: 1.15,
    }, scene);
    fairing.position.set(x, -0.2, -0.2 - station * 1.1);
    fairing.material = darkTrim;
    fairing.parent = root;
  }

  const missileCountSafe = Math.min(planeDef.baseMissileCapacity || 0, 4);
  root.metadata = {
    planeDef,
    spec,
    plumeNodes,
    wingControls,
    vectorNozzles,
    missileCount: missileCountSafe,
    tier,
  };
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
  const index = mapDef.index;
  const radius = index === 12 ? 124 : 68 + (index % 6) * 13;
  const position = new Vector3(116 + (index % 3) * 32, 90 + (index % 4) * 18, 445 + (index % 4) * 38);

  if (index === 20 || index === 29) {
    const core = MeshBuilder.CreateSphere('map-' + mapDef.id + '-black-hole-core', { diameter: radius * 1.4, segments: 80 }, scene);
    core.position.copyFrom(position);
    core.material = pbr(scene, 'map-' + mapDef.id + '-singularity-black-glass', '#02030a', 0.98, 0.03);
    core.material.emissiveColor = Color3.Black();
    core.isPickable = false;
    const disk = MeshBuilder.CreateTorus('map-' + mapDef.id + '-accretion-disk', {
      diameter: radius * 2.9, thickness: radius * 0.1, tessellation: 160,
    }, scene);
    disk.position.copyFrom(position);
    disk.rotation.set(0.28, 0.08, -0.2);
    disk.material = pbr(scene, 'map-' + mapDef.id + '-photon-disk', index === 20 ? mapDef.palette.ringAccent : 0xff6a38, 0.32, 0.18, index === 20 ? mapDef.palette.ringAccent : 0xff5b28);
    disk.isPickable = false;
    const photon = MeshBuilder.CreateTorus('map-' + mapDef.id + '-photon-ring', {
      diameter: radius * 1.95, thickness: radius * 0.025, tessellation: 160,
    }, scene);
    photon.position.copyFrom(position);
    photon.rotation.set(1.35, 0.18, 0.14);
    photon.material = pbr(scene, 'map-' + mapDef.id + '-photon-rim', mapDef.palette.ringColor, 0.22, 0.14, mapDef.palette.ringColor);
    photon.isPickable = false;
    return;
  }

  if (index === 25) {
    const star = MeshBuilder.CreateSphere('map-' + mapDef.id + '-nearby-star', { diameter: radius * 2, segments: 96 }, scene);
    star.position.copyFrom(position);
    star.material = pbr(scene, 'map-' + mapDef.id + '-stellar-photosphere', '#ffb34e', 0.06, 0.3, '#ff8b32');
    star.isPickable = false;
    for (let i = 0; i < 3; i++) {
      const corona = MeshBuilder.CreateTorus('map-' + mapDef.id + '-corona-ring-' + i, {
        diameter: radius * (2.18 + i * 0.23), thickness: 1.6 + i * 0.5, tessellation: 128,
      }, scene);
      corona.position.copyFrom(position);
      corona.rotation.set(0.35 + i * 0.28, 0.15 + i * 0.17, -0.28);
      corona.material = pbr(scene, 'map-' + mapDef.id + '-corona-material-' + i,
        i === 1 ? mapDef.palette.ringAccent : mapDef.palette.ringColor, 0.12, 0.18,
        i === 1 ? mapDef.palette.ringAccent : mapDef.palette.ringColor);
      corona.isPickable = false;
    }
    return;
  }

  if (index === 23) {
    const nebulaColors = [mapDef.palette.ringColor, mapDef.palette.ringAccent, mapDef.palette.skyTint];
    for (let i = 0; i < 4; i++) {
      const cloud = MeshBuilder.CreateSphere('map-' + mapDef.id + '-nebula-cloud-' + i, { diameter: 1, segments: 24 }, scene);
      cloud.position.set(position.x + (i - 1.5) * 95, position.y + (i % 2) * 55, position.z + i * 34);
      cloud.scaling.set(80 + i * 12, 34 + i * 7, 62 + i * 8);
      const cloudMat = new StandardMaterial('map-' + mapDef.id + '-nebula-cloud-material-' + i, scene);
      cloudMat.diffuseColor = hexColor(nebulaColors[i % nebulaColors.length]);
      cloudMat.emissiveColor = hexColor(nebulaColors[i % nebulaColors.length]).scale(0.24);
      cloudMat.alpha = 0.065 + i * 0.01;
      cloudMat.backFaceCulling = false;
      cloud.material = cloudMat;
      cloud.isPickable = false;
    }
    return;
  }

  const planet = MeshBuilder.CreateSphere('map-' + mapDef.id + '-primary-planet', {
    diameter: radius * 2, segments: 96,
  }, scene);
  planet.position.copyFrom(position);
  const positions = planet.getVerticesData(VertexBuffer.PositionKind);
  const colors = [];
  const base = hexColor(mapDef.palette.terrainTint);
  const ocean = hexColor(mapDef.palette.waterTint);
  const land = hexColor(mapDef.palette.ringAccent);
  const ice = hexColor(mapDef.palette.skyTint);
  const gasGiant = index === 12;
  const volcanic = [2, 9, 19].includes(index);
  const iceWorld = [4, 8, 24].includes(index);
  const desertWorld = [6, 14].includes(index);
  const jungleWorld = [5, 17].includes(index);
  const prismWorld = [11, 14, 21, 26].includes(index);

  for (let i = 0; i < positions.length; i += 3) {
    const nx = positions[i] / radius;
    const ny = positions[i + 1] / radius;
    const nz = positions[i + 2] / radius;
    const broad = Math.sin(nx * 6.7 + index * 0.83) * Math.cos(ny * 8.3 - index * 0.4);
    const detail = Math.sin(nz * 19 + nx * 13 + index) * 0.32 + Math.cos(ny * 25 + nz * 9) * 0.18;
    const ridged = 1 - Math.abs(Math.sin(nx * 12 + ny * 7 - nz * 9 + index));
    let terrain = broad * 0.42 + detail;
    if (gasGiant) terrain = Math.sin(ny * 54 + Math.sin(nx * 8 + nz * 7) * 2.4 + index) * 0.6 + detail * 0.13;
    if (desertWorld) terrain += Math.sin(ny * 23 + nx * 8 + index) * 0.35;
    if (iceWorld) terrain += ridged * 0.27;
    if (volcanic) terrain += Math.pow(Math.max(0, Math.sin(nx * 11 + nz * 13 + ny * 7 + index)), 5) * 0.65;
    if (jungleWorld) terrain += Math.cos(nx * 16 + ny * 12) * Math.sin(nz * 21) * 0.25;
    if (prismWorld) terrain += Math.sin(nx * 22 + nz * 18) * 0.24;
    const displacement = 1 + terrain * (gasGiant ? 0.002 : volcanic || iceWorld ? 0.026 : 0.018);
    positions[i] *= displacement;
    positions[i + 1] *= displacement;
    positions[i + 2] *= displacement;

    let color;
    if (gasGiant) {
      const band = Math.sin(ny * 50 + index) + Math.sin(ny * 17 + nz * 3);
      color = band > 0.65 ? land : band < -0.55 ? ocean : base;
      const stormSpot = Math.exp(-((nx - 0.25) ** 2 + (ny + 0.18) ** 2) * 36);
      color = Color3.Lerp(color, land, stormSpot * 0.82);
    } else if (iceWorld) {
      color = terrain > 0.05 ? ice : Color3.Lerp(base, ocean, 0.42);
    } else if (volcanic) {
      color = terrain > 0.48 ? land : terrain > -0.12 ? base : ocean;
    } else if (desertWorld) {
      color = terrain > 0.12 ? land : Color3.Lerp(base, ocean, 0.12);
    } else if (jungleWorld) {
      color = terrain > 0.15 ? land : Color3.Lerp(base, ocean, 0.08);
    } else if (prismWorld) {
      color = terrain > 0.38 ? ice : terrain > -0.1 ? land : base;
    } else {
      color = terrain > 0.22 ? land : terrain > -0.27 ? base : ocean;
    }
    colors.push(color.r, color.g, color.b, 1);
  }

  const normals = [];
  VertexData.ComputeNormals(positions, planet.getIndices(), normals);
  planet.setVerticesData(VertexBuffer.PositionKind, positions, true);
  planet.setVerticesData(VertexBuffer.NormalKind, normals, true);
  planet.setVerticesData(VertexBuffer.ColorKind, colors, true);
  planet.refreshBoundingInfo();
  planet.material = pbr(scene, 'planet-' + mapDef.id + '-procedural-pbr-surface', '#ffffff', gasGiant ? 0.02 : 0.12, gasGiant ? 0.72 : 0.9);
  planet.material.useVertexColors = true;
  planet.isPickable = false;

  const atmosphereMat = new StandardMaterial('planet-' + mapDef.id + '-atmosphere', scene);
  atmosphereMat.diffuseColor = hexColor(mapDef.palette.skyTint);
  atmosphereMat.emissiveColor = hexColor(mapDef.palette.skyTint).scale(iceWorld ? 0.34 : 0.2);
  atmosphereMat.alpha = gasGiant ? 0.16 : 0.1;
  atmosphereMat.backFaceCulling = false;
  const atmosphere = MeshBuilder.CreateSphere('planet-' + mapDef.id + '-atmosphere-shell', {
    diameter: radius * 2.055, segments: 48,
  }, scene);
  atmosphere.position.copyFrom(position);
  atmosphere.material = atmosphereMat;
  atmosphere.isPickable = false;

  if (gasGiant || [1, 4, 6, 14, 21, 30].includes(index)) {
    const cloudMat = new StandardMaterial('planet-' + mapDef.id + '-cloud-decks', scene);
    cloudMat.diffuseColor = iceWorld ? new Color3(0.7, 0.9, 1) : new Color3(0.76, 0.82, 0.9);
    cloudMat.emissiveColor = hexColor(mapDef.palette.skyTint).scale(0.06);
    cloudMat.alpha = gasGiant ? 0.12 : 0.07;
    cloudMat.backFaceCulling = false;
    const clouds = MeshBuilder.CreateSphere('planet-' + mapDef.id + '-cloud-shell', {
      diameter: radius * 2.018, segments: 48,
    }, scene);
    clouds.position.copyFrom(position);
    clouds.material = cloudMat;
    clouds.isPickable = false;
  }

  if ([1, 4, 10, 12, 16, 22, 24, 30].includes(index)) {
    const ring = MeshBuilder.CreateTorus('planet-' + mapDef.id + '-distinct-orbital-ring', {
      diameter: radius * (gasGiant ? 3.2 : 2.75), thickness: Math.max(1.1, radius * 0.026), tessellation: 160,
    }, scene);
    ring.position.copyFrom(position);
    ring.rotation.set(0.36 + index * 0.017, 0.22 + index * 0.03, -0.34);
    ring.material = pbr(scene, 'planet-' + mapDef.id + '-mineral-ring', mapDef.palette.ringColor, 0.78, 0.2, mapDef.palette.ringColor);
    ring.isPickable = false;
  }

  if ([1, 4, 8, 11, 14, 21, 24, 26].includes(index)) {
    const moon = MeshBuilder.CreateSphere('map-' + mapDef.id + '-secondary-moon', {
      diameter: radius * (index === 24 ? 0.62 : 0.25), segments: 40,
    }, scene);
    moon.position.set(position.x - radius * 1.9, position.y - radius * 0.7, position.z + 65);
    moon.material = pbr(scene, 'secondary-moon-' + mapDef.id, index === 24 ? mapDef.palette.ringAccent : mapDef.palette.terrainTint, 0.22, 0.94);
    moon.isPickable = false;
  }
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
      // Vertical aurora curtains replace the old arch-shaped torus silhouette.
      for (let curtain = 0; curtain < 3; curtain++) {
        const x = base.x + side * (curtain - 1) * 7;
        const aurora = MeshBuilder.CreateTube('cryo-' + i + '-aurora-curtain-' + curtain, {
          path: [
            new Vector3(x, base.y + 5, base.z - 10),
            new Vector3(x + side * 2.5, base.y + 13, base.z - 3),
            new Vector3(x - side * 1.8, base.y + 23, base.z + 4),
            new Vector3(x + side * 1.2, base.y + 31, base.z + 12),
          ],
          radius: 0.18 + curtain * 0.035,
          tessellation: 8,
        }, scene);
        aurora.material = glow;
        aurora.parent = root;
      }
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

function buildMapSpecificCollisionHazards(scene, mapDef, rapier, world, samples) {
  const layout = BABYLON_MAP_HAZARD_LAYOUTS[mapDef.id];
  if (!layout) return false;

  const bodyMaterial = pbr(scene, 'map-' + mapDef.id + '-signature-hazard-body', layout.bodyColor, 0.88, 0.25);
  const glowMaterial = pbr(scene, 'map-' + mapDef.id + '-signature-hazard-glow', layout.glowColor, 0.18, 0.18, layout.glowColor);

  for (let i = 0; i < layout.count; i++) {
    const fraction = layout.startFraction + (i / Math.max(1, layout.count - 1)) * layout.spanFraction;
    const index = Math.floor(fraction * (samples.length - 1));
    const { center, right, up } = frameAt(samples, index);
    const side = i % 2 === 0 ? -1 : 1;
    const laneCenter = side * layout.laneDrift;

    for (const edge of [-1, 1]) {
      const lateral = laneCenter + edge * (layout.safeHalfWidth + layout.obstacleOffset);
      const anchor = center.add(right.scale(lateral));

      if (layout.pattern === 'obsidian-reef-shards') {
        const height = layout.obstacleHeight + (i % 3) * 2;
        const base = anchor.add(up.scale(layout.verticalOffset));
        const shard = MeshBuilder.CreateCylinder('obsidian-reef-glass-blade-' + i + '-' + edge, {
          height, diameterTop: 0.18, diameterBottom: layout.colliderHalfWidth * 2.7, tessellation: 6,
        }, scene);
        shard.position.copyFrom(base.add(up.scale(height * 0.5)));
        shard.rotation.z = -edge * 0.11;
        shard.material = bodyMaterial;
        shard.isPickable = false;
        const fissure = MeshBuilder.CreateBox('obsidian-reef-fracture-vein-' + i + '-' + edge, {
          width: 0.24, height: height * 0.62, depth: 0.32,
        }, scene);
        fissure.position.copyFrom(shard.position.add(right.scale(edge * 0.7)));
        fissure.material = glowMaterial;
        fissure.isPickable = false;
        addStaticCollider(
          rapier, world,
          rapier.ColliderDesc.cuboid(layout.colliderHalfWidth, height * 0.43, layout.colliderHalfDepth),
          shard.position.x, shard.position.y, shard.position.z
        );
      } else if (layout.pattern === 'pagoda-terraces') {
        const levelSign = edge * (i % 2 === 0 ? 1 : -1);
        const terracePosition = anchor.add(up.scale(levelSign * layout.verticalOffset));
        const terrace = MeshBuilder.CreateBox('crimson-pagoda-terrace-' + i + '-' + edge, {
          width: 10, height: 1.7, depth: 13.2,
        }, scene);
        terrace.position.copyFrom(terracePosition);
        terrace.material = bodyMaterial;
        terrace.isPickable = false;
        const lowerRoof = MeshBuilder.CreateBox('crimson-pagoda-lacquer-roof-' + i + '-' + edge, {
          width: 8.8, height: 0.8, depth: 10.6,
        }, scene);
        lowerRoof.position.copyFrom(terracePosition.add(up.scale(1.5)));
        lowerRoof.material = bodyMaterial;
        lowerRoof.isPickable = false;
        const lantern = MeshBuilder.CreateSphere('crimson-pagoda-gold-lantern-' + i + '-' + edge, {
          diameter: 1.35, segments: 12,
        }, scene);
        lantern.position.copyFrom(terracePosition.add(up.scale(3.1)));
        lantern.material = glowMaterial;
        lantern.isPickable = false;
        addStaticCollider(
          rapier, world, rapier.ColliderDesc.cuboid(layout.colliderHalfWidth, 0.9, layout.colliderHalfDepth),
          terrace.position.x, terrace.position.y, terrace.position.z
        );
      } else if (layout.pattern === 'citadel-radial-fan') {
        // Segmented armor fan assemblies, three broad swept blades around each hub.
        const hubPosition = anchor.add(up.scale(layout.verticalOffset + 1));
        const hub = MeshBuilder.CreateCylinder('citadel-fan-hub-' + i + '-' + edge, {
          height: 5.2, diameterTop: 3.2, diameterBottom: 4.1, tessellation: 12,
        }, scene);
        hub.position.copyFrom(hubPosition);
        hub.rotation.x = Math.PI / 2;
        hub.material = bodyMaterial;
        hub.isPickable = false;
        for (let bladeIndex = 0; bladeIndex < 3; bladeIndex++) {
          const angle = (bladeIndex - 1) * 0.44 + edge * 0.1;
          const blade = MeshBuilder.CreateBox('citadel-fan-blade-' + i + '-' + edge + '-' + bladeIndex, {
            width: 2.3, height: 17 + bladeIndex * 1.8, depth: 4.8,
          }, scene);
          blade.position.copyFrom(hubPosition.add(right.scale(edge * (3.2 + bladeIndex * 0.25))).add(up.scale(7.5 + bladeIndex * 0.7)));
          blade.rotation.z = angle;
          blade.material = bodyMaterial;
          blade.isPickable = false;
          const edgeLight = MeshBuilder.CreateBox('citadel-fan-edge-light-' + i + '-' + edge + '-' + bladeIndex, {
            width: 0.22, height: 15.5 + bladeIndex * 1.8, depth: 4.95,
          }, scene);
          edgeLight.position.copyFrom(blade.position.add(right.scale(edge * 1.25)));
          edgeLight.rotation.z = angle;
          edgeLight.material = glowMaterial;
          edgeLight.isPickable = false;
        }
        addStaticCollider(
          rapier, world,
          rapier.ColliderDesc.cuboid(layout.colliderHalfWidth, layout.obstacleHeight * 0.45, layout.colliderHalfDepth),
          hubPosition.x, hubPosition.y + 7, hubPosition.z
        );
      } else if (layout.pattern === 'prism-refraction-fins') {
        // Iridescent five-sided prisms with individual spectral fracture veins.
        for (let prismIndex = 0; prismIndex < 4; prismIndex++) {
          const height = layout.obstacleHeight * (0.72 + prismIndex * 0.12);
          const prismPosition = anchor
            .add(right.scale(-edge * prismIndex * 1.15))
            .add(up.scale(layout.verticalOffset + (prismIndex - 1.5) * 3.6 + height * 0.5));
          const prism = MeshBuilder.CreateCylinder('prism-refraction-spire-' + i + '-' + edge + '-' + prismIndex, {
            height, diameterTop: 0.55, diameterBottom: 5.2 - prismIndex * 0.38, tessellation: 5,
          }, scene);
          prism.position.copyFrom(prismPosition);
          prism.rotation.z = edge * (0.12 + prismIndex * 0.05);
          prism.material = bodyMaterial;
          prism.isPickable = false;
          const spectralCore = MeshBuilder.CreateTube('prism-spectrum-vein-' + i + '-' + edge + '-' + prismIndex, {
            path: [
              prismPosition.add(up.scale(-height * 0.31)),
              prismPosition.add(right.scale(edge * 0.7)),
              prismPosition.add(up.scale(height * 0.32)),
            ],
            radius: 0.16, tessellation: 7,
          }, scene);
          spectralCore.material = glowMaterial;
          spectralCore.isPickable = false;
        }
        addStaticCollider(
          rapier, world, rapier.ColliderDesc.cuboid(layout.colliderHalfWidth, layout.obstacleHeight * 0.46, layout.colliderHalfDepth),
          anchor.x, anchor.y + layout.verticalOffset, anchor.z
        );
      } else if (layout.pattern === 'habitat-spoke-weave') {
        // Station hub and separated radial spokes; no enclosing ring or bridge over the course.
        const hubPosition = anchor.add(up.scale(layout.verticalOffset));
        const hub = MeshBuilder.CreateCylinder('vesper-spoke-hub-' + i + '-' + edge, {
          height: 5.4, diameterTop: 4.0, diameterBottom: 4.8, tessellation: 16,
        }, scene);
        hub.position.copyFrom(hubPosition);
        hub.rotation.x = Math.PI / 2;
        hub.material = bodyMaterial;
        hub.isPickable = false;
        for (let spokeIndex = 0; spokeIndex < 4; spokeIndex++) {
          const angle = spokeIndex * Math.PI / 2 + edge * 0.16;
          const spokePosition = hubPosition
            .add(right.scale(Math.cos(angle) * 6.1))
            .add(up.scale(Math.sin(angle) * 6.1));
          const spoke = MeshBuilder.CreateBox('vesper-radial-spoke-' + i + '-' + edge + '-' + spokeIndex, {
            width: 2.0, height: 16.5, depth: 3.0,
          }, scene);
          spoke.position.copyFrom(spokePosition);
          spoke.rotation.z = angle;
          spoke.material = bodyMaterial;
          spoke.isPickable = false;
          const guide = MeshBuilder.CreateBox('vesper-radial-spoke-guide-' + i + '-' + edge + '-' + spokeIndex, {
            width: 0.2, height: 13.5, depth: 3.2,
          }, scene);
          guide.position.copyFrom(spokePosition.add(right.scale(1.1)));
          guide.rotation.z = angle;
          guide.material = glowMaterial;
          guide.isPickable = false;
        }
        addStaticCollider(
          rapier, world, rapier.ColliderDesc.cuboid(layout.colliderHalfWidth, 8.5, layout.colliderHalfDepth),
          hubPosition.x, hubPosition.y, hubPosition.z
        );
      } else if (layout.pattern === 'nova-wreckage-shards') {
        // Broken carrier modules and separated torn-sail plates, offset around an open lane.
        const wreckPosition = anchor.add(up.scale(layout.verticalOffset + 1.4));
        const hull = MeshBuilder.CreateBox('nova-wreckage-hull-fragment-' + i + '-' + edge, {
          width: 6.8, height: 4.0, depth: 9.2,
        }, scene);
        hull.position.copyFrom(wreckPosition);
        hull.rotation.set(edge * 0.22, edge * 0.31, -edge * 0.2);
        hull.material = bodyMaterial;
        hull.isPickable = false;
        for (let sail = 0; sail < 3; sail++) {
          const shard = MeshBuilder.CreatePolyhedron('nova-torn-solar-sail-' + i + '-' + edge + '-' + sail, {
            type: 1, size: 3.5 + sail * 0.5,
          }, scene);
          shard.position.copyFrom(wreckPosition.add(right.scale(edge * (3.5 + sail * 1.2))).add(up.scale(4 + sail * 2)));
          shard.rotation.set(sail * 0.2, edge * 0.32, sail * edge * 0.17);
          shard.material = bodyMaterial;
          shard.isPickable = false;
        }
        const ember = MeshBuilder.CreateSphere('nova-flare-ember-' + i + '-' + edge, { diameter: 2.4, segments: 12 }, scene);
        ember.position.copyFrom(wreckPosition.add(up.scale(6.6)).add(right.scale(-edge * 2.8)));
        ember.material = glowMaterial;
        ember.isPickable = false;
        addStaticCollider(
          rapier, world, rapier.ColliderDesc.cuboid(layout.colliderHalfWidth, 3.2, layout.colliderHalfDepth),
          wreckPosition.x, wreckPosition.y, wreckPosition.z
        );
      } else if (layout.pattern === 'bazaar-terraces') {
        // Three independent stepped vendor decks, with a lit minaret on the outside edge.
        const terracePosition = anchor.add(up.scale(layout.verticalOffset));
        for (let tier = 0; tier < 3; tier++) {
          const terrace = MeshBuilder.CreateBox('eclipse-bazaar-step-' + i + '-' + edge + '-' + tier, {
            width: 10.5 - tier * 1.7, height: 1.4, depth: 13 - tier * 1.5,
          }, scene);
          terrace.position.copyFrom(terracePosition.add(up.scale(tier * 2.6)));
          terrace.material = bodyMaterial;
          terrace.isPickable = false;
          addStaticCollider(
            rapier, world, rapier.ColliderDesc.cuboid((10.5 - tier * 1.7) * 0.5, 0.72, (13 - tier * 1.5) * 0.5),
            terrace.position.x, terrace.position.y, terrace.position.z
          );
        }
        const minaret = MeshBuilder.CreateCylinder('eclipse-bazaar-minaret-' + i + '-' + edge, {
          height: 8.5, diameterTop: 0.65, diameterBottom: 2.2, tessellation: 6,
        }, scene);
        minaret.position.copyFrom(terracePosition.add(right.scale(edge * 3.8)).add(up.scale(7.2)));
        minaret.material = glowMaterial;
        minaret.isPickable = false;
      } else if (layout.pattern === 'event-horizon-shards') {
        // Dark lensing monoliths and bent light ribbons near the void boundary.
        const shardPosition = anchor.add(up.scale(layout.verticalOffset + 8));
        const shard = MeshBuilder.CreateCylinder('event-horizon-gravity-shard-' + i + '-' + edge, {
          height: layout.obstacleHeight, diameterTop: 0.35, diameterBottom: 5.6, tessellation: 7,
        }, scene);
        shard.position.copyFrom(shardPosition);
        shard.rotation.z = edge * 0.2;
        shard.material = bodyMaterial;
        shard.isPickable = false;
        const facet = MeshBuilder.CreatePolyhedron('event-horizon-lensing-facet-' + i + '-' + edge, { type: 1, size: 3.0 }, scene);
        facet.position.copyFrom(shardPosition.add(up.scale(layout.obstacleHeight * 0.52)));
        facet.material = bodyMaterial;
        facet.isPickable = false;
        const ribbon = MeshBuilder.CreateTube('event-horizon-light-bend-' + i + '-' + edge, {
          path: [
            shardPosition.add(up.scale(-10)),
            shardPosition.add(right.scale(edge * 2.2)),
            shardPosition.add(up.scale(11)),
          ],
          radius: 0.24, tessellation: 8,
        }, scene);
        ribbon.material = glowMaterial;
        ribbon.isPickable = false;
        addStaticCollider(
          rapier, world, rapier.ColliderDesc.cuboid(layout.colliderHalfWidth, layout.obstacleHeight * 0.46, layout.colliderHalfDepth),
          shardPosition.x, shardPosition.y, shardPosition.z
        );
      } else if (layout.pattern === 'chronos-gear-planes') {
        // A toothed mechanical plane with a hub, eight independent teeth and pointer vanes.
        const gearPosition = anchor.add(up.scale(layout.verticalOffset + 1.4));
        const hub = MeshBuilder.CreateCylinder('chronos-drive-hub-' + i + '-' + edge, {
          height: 4.2, diameterTop: 4.8, diameterBottom: 5.4, tessellation: 10,
        }, scene);
        hub.position.copyFrom(gearPosition);
        hub.rotation.x = Math.PI / 2;
        hub.material = bodyMaterial;
        hub.isPickable = false;
        for (let tooth = 0; tooth < 8; tooth++) {
          const angle = tooth * Math.PI / 4;
          const plate = MeshBuilder.CreateBox('chronos-gear-tooth-' + i + '-' + edge + '-' + tooth, {
            width: 2.2, height: 5.8, depth: 4.8,
          }, scene);
          plate.position.copyFrom(gearPosition.add(right.scale(Math.cos(angle) * 6.3)).add(up.scale(Math.sin(angle) * 6.3)));
          plate.rotation.z = angle;
          plate.material = bodyMaterial;
          plate.isPickable = false;
        }
        for (let vane = 0; vane < 2; vane++) {
          const pointer = MeshBuilder.CreateBox('chronos-gear-pointer-' + i + '-' + edge + '-' + vane, {
            width: 0.6, height: 9 + vane * 3, depth: 0.8,
          }, scene);
          pointer.position.copyFrom(gearPosition.add(up.scale(vane === 0 ? 5 : -3.2)).add(new Vector3(0, 0, 2.2)));
          pointer.rotation.z = vane * 1.2;
          pointer.material = glowMaterial;
          pointer.isPickable = false;
        }
        addStaticCollider(
          rapier, world, rapier.ColliderDesc.cuboid(layout.colliderHalfWidth, 7.5, layout.colliderHalfDepth),
          gearPosition.x, gearPosition.y, gearPosition.z
        );
      } else if (layout.pattern === 'phantom-beacon-lattice') {
        // Isolated beacon spires create a light-triangulated route without a spanning gate.
        const beaconBase = anchor.add(up.scale(layout.verticalOffset));
        const spire = MeshBuilder.CreateCylinder('phantom-beacon-spire-' + i + '-' + edge, {
          height: layout.obstacleHeight, diameterTop: 0.25, diameterBottom: 3.6, tessellation: 6,
        }, scene);
        spire.position.copyFrom(beaconBase.add(up.scale(layout.obstacleHeight * 0.5)));
        spire.material = bodyMaterial;
        spire.isPickable = false;
        const core = MeshBuilder.CreatePolyhedron('phantom-beacon-light-core-' + i + '-' + edge, { type: 1, size: 2.3 }, scene);
        core.position.copyFrom(spire.position.add(up.scale(layout.obstacleHeight * 0.54)));
        core.material = glowMaterial;
        core.isPickable = false;
        for (let vane = 0; vane < 3; vane++) {
          const marker = MeshBuilder.CreateBox('phantom-beacon-vane-' + i + '-' + edge + '-' + vane, {
            width: 0.42, height: 11, depth: 2.4,
          }, scene);
          marker.position.copyFrom(spire.position.add(right.scale((vane - 1) * 2.2)).add(up.scale(vane * 2.2)));
          marker.rotation.z = (vane - 1) * 0.22;
          marker.material = glowMaterial;
          marker.isPickable = false;
        }
        addStaticCollider(
          rapier, world, rapier.ColliderDesc.cuboid(layout.colliderHalfWidth, layout.obstacleHeight * 0.44, layout.colliderHalfDepth),
          spire.position.x, spire.position.y, spire.position.z
        );
      } else if (layout.pattern === 'fortress-shield-slabs') {
        const shieldHeight = layout.obstacleHeight + (i % 2) * 2.2;
        const shield = MeshBuilder.CreateBox('iron-fortress-moving-shield-' + i + '-' + edge, {
          width: layout.colliderHalfWidth * 2, height: shieldHeight, depth: layout.colliderHalfDepth * 2,
        }, scene);
        shield.position.copyFrom(anchor.add(up.scale(layout.verticalOffset + shieldHeight * 0.5)));
        shield.material = bodyMaterial;
        shield.isPickable = false;
        const spine = MeshBuilder.CreateBox('iron-fortress-plasma-spine-' + i + '-' + edge, {
          width: 0.42, height: shieldHeight * 0.92, depth: layout.colliderHalfDepth * 2.05,
        }, scene);
        spine.position.copyFrom(shield.position.add(right.scale(edge * layout.colliderHalfWidth * 0.72)));
        spine.material = glowMaterial;
        spine.isPickable = false;
        addStaticCollider(
          rapier, world,
          rapier.ColliderDesc.cuboid(layout.colliderHalfWidth, shieldHeight * 0.5, layout.colliderHalfDepth),
          shield.position.x, shield.position.y, shield.position.z
        );
      }
      } else if (layout.pattern === 'mycelial-root-tendrils') {
        const trunkPosition = anchor.add(up.scale(layout.verticalOffset + layout.obstacleHeight * 0.46));
        const trunk = MeshBuilder.CreateCylinder('mycelial-root-trunk-' + i + '-' + edge, {
          height: layout.obstacleHeight, diameterTop: 1.7, diameterBottom: 4.2, tessellation: 9,
        }, scene);
        trunk.position.copyFrom(trunkPosition);
        trunk.material = bodyMaterial;
        trunk.isPickable = false;

        const rootPath = [
          anchor.add(up.scale(-6)),
          anchor.add(up.scale(-1)).add(right.scale(-edge * 0.8)),
          anchor.add(up.scale(4)).add(right.scale(-edge * 2.0)),
          anchor.add(up.scale(7)).add(right.scale(-edge * 2.5)),
        ];
        const rootTube = MeshBuilder.CreateTube('mycelial-root-main-tendril-' + i + '-' + edge, {
          path: rootPath, radius: 0.92, tessellation: 8,
        }, scene);
        rootTube.material = bodyMaterial;
        rootTube.isPickable = false;

        const branchPath = [
          anchor.add(up.scale(-2)),
          anchor.add(up.scale(1)).add(right.scale(-edge * 1.4)),
          anchor.add(up.scale(5)).add(right.scale(-edge * 3.0)).add(new Vector3(0, 0, 2)),
        ];
        const branch = MeshBuilder.CreateTube('mycelial-root-branch-' + i + '-' + edge, {
          path: branchPath, radius: 0.46, tessellation: 7,
        }, scene);
        branch.material = glowMaterial;
        branch.isPickable = false;

        const spore = MeshBuilder.CreateSphere('mycelial-root-spore-' + i + '-' + edge, {
          diameter: 2.2, segments: 12,
        }, scene);
        spore.position.copyFrom(trunkPosition.add(up.scale(layout.obstacleHeight * 0.5 + 1.4)));
        spore.material = glowMaterial;
        spore.isPickable = false;

        addStaticCollider(
          rapier, world,
          rapier.ColliderDesc.cuboid(layout.colliderHalfWidth, layout.obstacleHeight * 0.34, layout.colliderHalfDepth),
          trunkPosition.x, trunkPosition.y, trunkPosition.z
        );
        addStaticCollider(
          rapier, world,
          rapier.ColliderDesc.cuboid(layout.colliderHalfWidth * 0.75, 2.1, layout.colliderHalfDepth * 0.8),
          anchor.x - edge * layout.safeHalfWidth * 0.32,
          anchor.y + 3.2,
          anchor.z + 3.2
        );
      } else {
        const shieldHeight = layout.obstacleHeight + (i % 2) * 2.2;
        const shield = MeshBuilder.CreateBox('iron-fortress-moving-shield-' + i + '-' + edge, {
          width: layout.colliderHalfWidth * 2, height: shieldHeight, depth: layout.colliderHalfDepth * 2,
        }, scene);
        shield.position.copyFrom(anchor.add(up.scale(layout.verticalOffset + shieldHeight * 0.5)));
        shield.material = bodyMaterial;
        shield.isPickable = false;
        const spine = MeshBuilder.CreateBox('iron-fortress-plasma-spine-' + i + '-' + edge, {
          width: 0.42, height: shieldHeight * 0.92, depth: layout.colliderHalfDepth * 2.05,
        }, scene);
        spine.position.copyFrom(shield.position.add(right.scale(edge * layout.colliderHalfWidth * 0.72)));
        spine.material = glowMaterial;
        spine.isPickable = false;
        addStaticCollider(
          rapier, world,
          rapier.ColliderDesc.cuboid(layout.colliderHalfWidth, shieldHeight * 0.5, layout.colliderHalfDepth),
          shield.position.x, shield.position.y, shield.position.z
        );
      }
    }
  }
  return true;
}

function buildCollisionHazards(scene, mapDef, rapier, world, samples, courseWidth) {
  if (buildMapSpecificCollisionHazards(scene, mapDef, rapier, world, samples)) return;

  // Remaining maps retain their current kit until their routes receive individual geometry.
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
    this.audio = new AirAudioEngine();
    this.audio.setAircraftProfile(this.planeDef.id, this.planeDef.silhouette, this.planeDef.index);
    this.engineAudioStarted = false;
    this.wasBoosting = false;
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
      this.unlockEngineAudio();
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
      this.unlockEngineAudio();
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

  unlockEngineAudio() {
    if (this.engineAudioStarted || !this.audio) return;
    this.audio.startEngine();
    this.engineAudioStarted = true;
  }

  async start() {
    this.engine = new Engine(this.canvas, true, {
      antialias: true, stencil: false, preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    this.engine.setHardwareScalingLevel(Math.max(1, Math.min(window.devicePixelRatio || 1, 1.5)));
    this.scene = new Scene(this.engine);

    const palette = this.mapDef.palette;
    const worldLighting = MAP_WORLD_PROFILES[this.mapDef.id].lighting;
    const sky = hexColor(palette.skyTint).scale(0.055);
    const fog = hexColor(palette.fogColor);
    this.scene.clearColor = new Color4(sky.r, sky.g, sky.b, 1);
    // Do not fog the aircraft and planet through a scene-wide effect. Atmosphere
    // remains an authored per-map shell/material; any later haze is a separate layer.
    this.scene.fogEnabled = false;
    this.scene.fogMode = Scene.FOGMODE_EXP2;
    this.scene.fogDensity = clamp(palette.fogDensity * 1.6, 0.00008, 0.0007);
    this.scene.fogColor = fog.scale(0.32);
    // Scene output stays neutral; each material domain owns its own image transform.
    this.scene.imageProcessingConfiguration.applyByPostProcess = false;
    this.scene.imageProcessingConfiguration.toneMappingEnabled = false;
    this.scene.imageProcessingConfiguration.exposure = 1;
    this.scene.imageProcessingConfiguration.contrast = 1;

    this.imageProfiles = {
      aircraft: createImageProfile(BABYLON_AIRCRAFT_VISUAL_PROFILE.exposure, BABYLON_AIRCRAFT_VISUAL_PROFILE.contrast),
      space: createImageProfile(worldLighting?.spaceExposure ?? 1.08, worldLighting?.spaceContrast ?? 1.06),
      planet: createImageProfile(worldLighting?.planetExposure ?? 0.98, worldLighting?.planetContrast ?? 1.2),
      environment: createImageProfile(worldLighting?.environmentExposure ?? 1.02, worldLighting?.environmentContrast ?? 1.14),
      course: createImageProfile(worldLighting?.courseExposure ?? 1.12, worldLighting?.courseContrast ?? 1.18),
    };

    this.camera = new FreeCamera('flight-follow-camera', new Vector3(0, 24, -26), this.scene);
    this.camera.minZ = 0.15;
    this.camera.fov = worldLighting?.cameraFov ?? 0.82;
    this.camera.setTarget(new Vector3(0, 10, 14));

    const sun = new DirectionalLight('map-' + this.mapDef.id + '-stellar-key', new Vector3(-0.45, -0.8, 0.3), this.scene);
    sun.position.set(180, 260, -80);
    sun.intensity = clamp(palette.sunIntensity * 0.68 * (worldLighting?.sunScale ?? 1), 0.78, 2.35);
    sun.diffuse = hexColor(palette.sunColor);
    const fill = new HemisphericLight('map-' + this.mapDef.id + '-planet-bounce', new Vector3(0, 1, 0), this.scene);
    fill.intensity = 0.86 * (worldLighting?.fillScale ?? 1);
    fill.diffuse = hexColor(palette.hemiSky);
    fill.groundColor = hexColor(palette.hemiGround).scale(1.12);
    const rim = new PointLight('map-' + this.mapDef.id + '-cyan-rim', new Vector3(-28, 28, 48), this.scene);
    rim.diffuse = hexColor(palette.ringColor);
    rim.intensity = 88 * (worldLighting?.rimScale ?? 1);
    rim.range = 250;

    // Celestial bodies have their own lighting rig. It cannot change the exposure
    // or readability of the aircraft and track.
    const planetKey = new DirectionalLight('planet-' + this.mapDef.id + '-surface-key', new Vector3(-0.62, -0.5, 0.34), this.scene);
    planetKey.diffuse = hexColor(palette.sunColor);
    planetKey.intensity = 1.35 * (worldLighting?.planetKeyScale ?? 1);
    const planetFill = new HemisphericLight('planet-' + this.mapDef.id + '-atmosphere-fill', new Vector3(0, 1, 0), this.scene);
    planetFill.diffuse = hexColor(palette.hemiSky);
    planetFill.groundColor = hexColor(palette.hemiGround);
    planetFill.intensity = 0.34 * (worldLighting?.planetFillScale ?? 1);
    const planetRim = new PointLight('planet-' + this.mapDef.id + '-atmosphere-rim', new Vector3(156, 142, 390), this.scene);
    planetRim.diffuse = hexColor(palette.ringAccent);
    planetRim.intensity = 95 * (worldLighting?.planetRimScale ?? 1);
    planetRim.range = 330;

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
    const planetMeshes = this.scene.meshes.filter((mesh) =>
      mesh.name.startsWith('planet-' + this.mapDef.id + '-') ||
      mesh.name.startsWith('map-' + this.mapDef.id + '-')
    );
    const spaceMeshes = this.scene.meshes.filter((mesh) =>
      mesh.name === 'deep-space-stellar-dome' || mesh.name.startsWith('star-source-') || mesh.name.startsWith('star-')
    );
    if ([3, 10, 13, 16, 22, 27].includes(this.mapDef.index)) createStation(this.scene, this.mapDef);
    this.buildTrack(samples);
    this.mapIdentity = buildMapIdentity(this.scene, this.mapDef, samples);
    this.mapIdentity.parent = this.environmentRoot;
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

    // Independent image transforms and strict light domains: aircraft, environment,
    // and course geometry are processed separately instead of changing scene exposure.
    const aircraftMeshes = this.shipRoot.getChildMeshes(false);
    const aircraftMeshSet = new Set(aircraftMeshes);
    const courseMeshes = this.courseRoot.getChildMeshes(false);
    const courseMeshSet = new Set(courseMeshes);
    const planetMeshSet = new Set(planetMeshes);
    const spaceMeshSet = new Set(spaceMeshes);
    const environmentMeshes = this.scene.meshes.filter(
      (mesh) =>
        !aircraftMeshSet.has(mesh) &&
        !courseMeshSet.has(mesh) &&
        !planetMeshSet.has(mesh) &&
        !spaceMeshSet.has(mesh)
    );

    applyImageProfile(aircraftMeshes, this.imageProfiles.aircraft);
    applyImageProfile(spaceMeshes, this.imageProfiles.space);
    applyImageProfile(planetMeshes, this.imageProfiles.planet);
    applyImageProfile(environmentMeshes, this.imageProfiles.environment);
    applyImageProfile(courseMeshes, this.imageProfiles.course);

    // Aircraft and distant celestial layers ignore global fog to retain crisp silhouettes.
    for (const mesh of aircraftMeshes.concat(spaceMeshes).concat(planetMeshes)) mesh.applyFog = false;

    const worldAndCourseMeshes = environmentMeshes.concat(courseMeshes);
    sun.includedOnlyMeshes = worldAndCourseMeshes;
    fill.includedOnlyMeshes = worldAndCourseMeshes;
    rim.includedOnlyMeshes = worldAndCourseMeshes;
    planetKey.includedOnlyMeshes = planetMeshes;
    planetFill.includedOnlyMeshes = planetMeshes;
    planetRim.includedOnlyMeshes = planetMeshes;
    const aircraftKey = new PointLight(
      'aircraft-' + this.planeDef.id + '-cool-key',
      new Vector3(...BABYLON_AIRCRAFT_VISUAL_PROFILE.key.position),
      this.scene
    );
    aircraftKey.diffuse = new Color3(...BABYLON_AIRCRAFT_VISUAL_PROFILE.key.color);
    aircraftKey.intensity = BABYLON_AIRCRAFT_VISUAL_PROFILE.key.intensity;
    aircraftKey.range = BABYLON_AIRCRAFT_VISUAL_PROFILE.key.range;
    aircraftKey.parent = this.shipRoot;
    aircraftKey.includedOnlyMeshes = aircraftMeshes;

    const aircraftFill = new PointLight(
      'aircraft-' + this.planeDef.id + '-warm-fill',
      new Vector3(...BABYLON_AIRCRAFT_VISUAL_PROFILE.fill.position),
      this.scene
    );
    aircraftFill.diffuse = new Color3(...BABYLON_AIRCRAFT_VISUAL_PROFILE.fill.color);
    aircraftFill.intensity = BABYLON_AIRCRAFT_VISUAL_PROFILE.fill.intensity;
    aircraftFill.range = BABYLON_AIRCRAFT_VISUAL_PROFILE.fill.range;
    aircraftFill.parent = this.shipRoot;
    aircraftFill.includedOnlyMeshes = aircraftMeshes;

    const aircraftRim = new PointLight(
      'aircraft-' + this.planeDef.id + '-ion-rim',
      new Vector3(...BABYLON_AIRCRAFT_VISUAL_PROFILE.rim.position),
      this.scene
    );
    aircraftRim.diffuse = hexColor(this.mapDef.palette.ringColor);
    aircraftRim.intensity = BABYLON_AIRCRAFT_VISUAL_PROFILE.rim.intensity;
    aircraftRim.range = BABYLON_AIRCRAFT_VISUAL_PROFILE.rim.range;
    aircraftRim.parent = this.shipRoot;
    aircraftRim.includedOnlyMeshes = aircraftMeshes;
    this.planeMass = this.shipRoot.metadata.spec.mass;
    this.planeBody = this.world.createRigidBody(
      this.rapier.RigidBodyDesc.dynamic()
        .setTranslation(this.shipRoot.position.x, this.shipRoot.position.y, this.shipRoot.position.z)
        .setLinearDamping(0.025)
        .setAngularDamping(1.2)
        .setCcdEnabled(true)
        .setCanSleep(false)
    );
    this.world.createCollider(
      this.rapier.ColliderDesc.cuboid(Math.max(2.2, this.shipRoot.metadata.spec.span * 0.68), 0.42, 3.35)
        .setMass(this.planeMass)
        .setFriction(0.22)
        .setRestitution(0.06),
      this.planeBody
    );
    const startingSpeed = this.planeDef.baseSpeedKmh / 3.6;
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
    if (boost && !this.wasBoosting && this.engineAudioStarted) this.audio.playAfterburnerIgnite();
    this.wasBoosting = boost;
    const plumes = this.shipRoot.metadata?.plumeNodes || [];
    const pulse = 0.96 + Math.sin(now * 0.018) * 0.07;
    for (const plume of plumes) {
      plume.scaling.z = (boost ? 3.1 : 1.65) * pulse;
      plume.scaling.x = boost ? 0.31 : 0.23;
      plume.scaling.y = boost ? 0.31 : 0.23;
    }

    const velocity = this.planeBody.linvel();
    const speedMps = Math.hypot(velocity.x, velocity.y, velocity.z);
    const angular = this.planeBody.angvel();
    if (this.engineAudioStarted) {
      this.audio.updateEngine(
        speedMps / Math.max(1, this.planeDef.baseSpeedKmh / 3.6),
        boost,
        false,
        clamp(angular.z * 0.12, -0.6, 0.6)
      );
    }

    const controls = this.shipRoot.metadata?.wingControls || [];
    const pitchInput = (this.keys.has('s') ? 1 : 0) - (this.keys.has('w') ? 1 : 0);
    const rollInput = (this.keys.has('d') ? 1 : 0) - (this.keys.has('a') ? 1 : 0);
    controls.forEach((surface, index) => {
      const side = index % 2 === 0 ? 1 : -1;
      surface.rotation.z = clamp(-rollInput * side * 0.16 + pitchInput * 0.07, -0.24, 0.24);
    });
    const vectorNozzles = this.shipRoot.metadata?.vectorNozzles || [];
    vectorNozzles.forEach((nozzle, index) => {
      const side = index % 2 === 0 ? 1 : -1;
      nozzle.rotation.x = clamp(-pitchInput * 0.055, -0.08, 0.08);
      nozzle.rotation.y = clamp(rollInput * side * 0.04, -0.06, 0.06);
    });
    animateMapIdentity(this.mapIdentity, now / 1000);

    const aircraftRotation = this.shipRoot.rotationQuaternion || Quaternion.Identity();
    const flightForward = new Vector3(0, 0, 1).rotateByQuaternionToRef(aircraftRotation, new Vector3()).normalize();
    const flightUp = new Vector3(0, 1, 0).rotateByQuaternionToRef(aircraftRotation, new Vector3()).normalize();
    const speedRatio = clamp(speedMps / Math.max(1, this.planeDef.boostSpeedKmh / 3.6), 0, 1);
    const desiredCamera = this.shipRoot.position
      .add(flightForward.scale(-22 - speedRatio * 2.5))
      .add(flightUp.scale(7.5));
    this.camera.position = Vector3.Lerp(this.camera.position, desiredCamera, 0.075 + speedRatio * 0.025);

    // A world-up vector keeps the horizon readable while look-ahead follows turns.
    const lookAhead = this.shipRoot.position
      .add(flightForward.scale(25 + speedRatio * 7))
      .add(flightUp.scale(1.1));
    this.camera.upVector.copyFrom(Vector3.Up());
    this.camera.setTarget(lookAhead);
    const targetFov = 0.76 + speedRatio * 0.12;
    this.camera.fov += (targetFov - this.camera.fov) * 0.04;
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
    this.audio?.stopEngine();
    this.audio?.dispose();
    this.world?.free();
    this.scene?.dispose();
    this.engine?.dispose();
  }
}
