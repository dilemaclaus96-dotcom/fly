import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { MapDef } from './airCatalog';
import {
  getCargoManifestForMap,
  type CargoInteriorKind,
  type CargoManifestItem,
} from './cargoCatalog';

const propLoader = new GLTFLoader();
const propCache = new Map<string, Promise<THREE.Group>>();

function loadPropGlb(url: string): Promise<THREE.Group> {
  const cached = propCache.get(url);
  if (cached) return cached;
  const promise = new Promise<THREE.Group>((resolve, reject) => {
    propLoader.load(
      url,
      (gltf) => {
        gltf.scene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const upgraded = mats.map((m) => {
            if (m instanceof THREE.MeshStandardMaterial) {
              const isGlass = /glass/i.test(m.name || '') || (m.transparent && m.opacity < 0.7);
              if (isGlass) {
                return new THREE.MeshPhysicalMaterial({
                  color: m.color.clone(),
                  metalness: 0.08,
                  roughness: 0.05,
                  clearcoat: 1.0,
                  clearcoatRoughness: 0.03,
                  transparent: true,
                  opacity: 0.24,
                  depthWrite: false,
                  side: THREE.DoubleSide,
                });
              }
              const clone = m.clone();
              clone.envMapIntensity = 0.75;
              clone.needsUpdate = true;
              return clone;
            }
            return m;
          });
          mesh.material = Array.isArray(mesh.material) ? upgraded : upgraded[0];
        });
        resolve(gltf.scene);
      },
      undefined,
      (err) => reject(err)
    );
  });
  propCache.set(url, promise);
  return promise;
}

// ============================================================================
// 1. HYPER-REALISTIC SPACE JUMPGATE PORTAL (Blender ring + GLSL Wormhole Vortex)
// ============================================================================

const PORTAL_VORTEX_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PORTAL_VORTEX_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = m * p * 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    if (r > 1.0) discard;

    float ang = atan(p.y, p.x);

    // Mesmerizing multi-arm Interstellar gravitational-lensing wormhole distortion
    float swirl1 = ang + 4.2 / (r + 0.24) - uTime * 0.92;
    float swirl2 = ang - 2.6 / (r + 0.36) + uTime * 0.54;
    vec2 sp1 = vec2(cos(swirl1), sin(swirl1)) * (r * 3.1);
    vec2 sp2 = vec2(cos(swirl2), sin(swirl2)) * (r * 2.1);

    float n1 = fbm(sp1 + vec2(uTime * 0.22, -uTime * 0.16));
    float n2 = fbm(sp2 - vec2(uTime * 0.30, uTime * 0.24));
    float spiralArms = sin(swirl1 * 3.0 + n1 * 4.5) * 0.5 + 0.5;
    float ripples = sin(r * 22.0 - uTime * 2.6 + n2 * 5.0) * 0.5 + 0.5;

    // Deep velvety cosmic singularity core surrounded by luminous sapphire, violet & astral-cyan bands
    float eventHorizon = smoothstep(0.11, 0.44, r);
    float innerEinstein = exp(-pow((r - 0.46) * 8.0, 2.0)) * (0.55 + 0.45 * spiralArms);
    float outerEinstein = exp(-pow((r - 0.86) * 11.0, 2.0));
    float edgeFade = smoothstep(1.0, 0.90, r);

    vec3 voidCore = vec3(0.012, 0.015, 0.065);
    vec3 deepSapphire = uColorA;
    vec3 cosmicViolet = vec3(0.46, 0.24, 0.96);
    vec3 astralCyan = uColorB;
    vec3 starPearl = vec3(0.88, 0.96, 1.0);

    vec3 nebulaFlow = mix(deepSapphire, cosmicViolet, clamp(n1 * 0.85 + ripples * 0.25, 0.0, 1.0));
    nebulaFlow = mix(nebulaFlow, astralCyan, clamp(spiralArms * n2 * 1.15, 0.0, 1.0));

    vec3 col = mix(voidCore, nebulaFlow * (0.68 + 0.95 * n2), eventHorizon * 0.88);
    col += mix(cosmicViolet, astralCyan, 0.65) * innerEinstein * 0.95;
    col += mix(astralCyan, starPearl, 0.62) * outerEinstein * (1.28 + 0.42 * n1);

    // Shimmering warped starlight streaks spiraling into the wormhole throat
    float starStreak = pow(max(0.0, n1 * n2 * spiralArms), 2.3) * smoothstep(0.12, 0.72, r);
    col += starPearl * starStreak * 1.85;

    float alpha = (0.48 + 0.36 * eventHorizon + 0.26 * outerEinstein) * edgeFade;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
  }
`;

export interface PortalGateRuntime {
  group: THREE.Group;
  vortexUniforms: {
    uTime: { value: number };
    uColorA: { value: THREE.Color };
    uColorB: { value: THREE.Color };
  };
  lights: THREE.MeshBasicMaterial[];
}

export function createRealisticPortalGate(
  pos: THREE.Vector3,
  tangent: THREE.Vector3,
  isFinish: boolean,
  accentHex: number
): PortalGateRuntime {
  const group = new THREE.Group();
  group.position.copy(pos);
  group.lookAt(pos.clone().add(tangent));
  group.name = isFinish ? 'orbital-finish-gate' : 'orbital-start-gate';
  // COLOSSAL monument scale on the Finish Portal so it towers majestically across the horizon!
  if (isFinish) {
    group.scale.setScalar(3.15);
  }

  // Slot for the Blender 5.3.1 segmented industrial jumpgate ring (.glb)
  const ringSlot = new THREE.Group();
  group.add(ringSlot);

  // Instant sleek dark-titanium segmented torus fallback shown only until GLB loads (~20ms)
  const fallbackRing = new THREE.Mesh(
    new THREE.TorusGeometry(34, 2.4, 16, 64),
    new THREE.MeshStandardMaterial({
      color: 0x222936,
      metalness: 0.78,
      roughness: 0.28,
    })
  );
  ringSlot.add(fallbackRing);

  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    void loadPropGlb('/assets/props/space_portal_gate.glb')
      .then((template) => {
        const inst = template.clone(true);
        // Luminous astral sapphire-cyan field emitters (ZERO cheap orange-yellow!)
        const emitCol = new THREE.Color(0x52ebff);
        inst.traverse((o) => {
          const m = (o as THREE.Mesh).material;
          if (m instanceof THREE.MeshStandardMaterial && /Portal_FieldEmitter/i.test(m.name)) {
            const c = m.clone();
            c.color.copy(emitCol);
            c.emissive.copy(emitCol);
            c.emissiveIntensity = 2.8;
            (o as THREE.Mesh).material = c;
          }
        });
        ringSlot.remove(fallbackRing);
        fallbackRing.geometry.dispose();
        (fallbackRing.material as THREE.Material).dispose();
        ringSlot.add(inst);
      })
      .catch(() => {
        // Keep clean torus fallback if offline
      });
  }

  // Mesmerizing deep-cosmic sapphire/violet/astral-cyan gravitational-lensing wormhole event-horizon!
  const colorA = new THREE.Color(0x1644cc);
  const colorB = new THREE.Color(accentHex && accentHex !== 0xff8a44 ? accentHex : 0x56f0ff).lerp(
    new THREE.Color(0x63f2ff),
    0.55
  );
  const vortexUniforms = {
    uTime: { value: 0 },
    uColorA: { value: colorA },
    uColorB: { value: colorB },
  };
  const vortexMat = new THREE.ShaderMaterial({
    vertexShader: PORTAL_VORTEX_VERTEX,
    fragmentShader: PORTAL_VORTEX_FRAGMENT,
    uniforms: vortexUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const vortexDisk = new THREE.Mesh(new THREE.CircleGeometry(31.2, 84), vortexMat);
  vortexDisk.name = isFinish ? 'portal-finish-vortex' : 'portal-start-vortex';
  group.add(vortexDisk);

  // Subtle translucent outer relativistic halo ring framing the colossal portal in deep space
  const outerHalo = new THREE.Mesh(
    new THREE.RingGeometry(36.2, 41.5, 84),
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  group.add(outerHalo);

  const outerVioletRing = new THREE.Mesh(
    new THREE.TorusGeometry(42.5, 0.42, 10, 96),
    new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  outerVioletRing.rotation.x = 0.22;
  outerVioletRing.rotation.y = -0.18;
  group.add(outerVioletRing);

  const lights: THREE.MeshBasicMaterial[] = [];
  return { group, vortexUniforms, lights };
}

// ============================================================================
// 2. REALISTIC CARGO PLATFORM + 30 UNIQUE ANIMATED CRATES + ELECTRIC TRACTOR BEAM
// ============================================================================

export interface CargoWorldNode {
  manifest: CargoManifestItem;
  t: number;
  platformGroup: THREE.Group;
  crateGroup: THREE.Group;
  interiorGroup: THREE.Group;
  interiorKind: CargoInteriorKind;
  baseCrateWorldPos: THREE.Vector3;
  captureRadius: number;
  state: 'waiting' | 'pulling' | 'collected';
  pullProgress: number;
  pullStartPos: THREE.Vector3;
}

function buildCrateInterior(
  kind: CargoInteriorKind,
  accentHex: number
): THREE.Group {
  const g = new THREE.Group();
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.25,
  });
  const darkTechMat = new THREE.MeshStandardMaterial({
    color: 0x1e2530,
    metalness: 0.8,
    roughness: 0.28,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe5b84b,
    metalness: 0.88,
    roughness: 0.2,
  });
  const bioMat = new THREE.MeshPhysicalMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.55,
    roughness: 0.16,
    metalness: 0.08,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.9,
  });

  switch (kind) {
    case 'alien_tentacle': {
      // Living alien organism inside glass crate: pulsing central head + 6 animated squirming tentacles!
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), bioMat);
      body.scale.set(1.0, 1.25, 1.0);
      body.position.y = 0.25;
      g.add(body);
      // Glowing alien eye/sensor core
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      eye.position.set(0, 0.35, 0.52);
      g.add(eye);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const tent = new THREE.Group();
        tent.position.set(Math.cos(a) * 0.36, -0.15, Math.sin(a) * 0.36);
        tent.userData.tentacleIndex = i;
        for (let seg = 0; seg < 4; seg++) {
          const r = 0.13 - seg * 0.024;
          const piece = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 8), bioMat);
          piece.position.set(Math.cos(a) * seg * 0.14, -seg * 0.28, Math.sin(a) * seg * 0.14);
          tent.add(piece);
        }
        g.add(tent);
      }
      break;
    }
    case 'bio_jellyfish': {
      // Translucent bioluminescent alien jellyfish pulsing smoothly inside the containment cube!
      const bell = new THREE.Mesh(
        new THREE.SphereGeometry(0.85, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58),
        bioMat
      );
      bell.position.y = 0.32;
      bell.name = 'jelly-bell';
      g.add(bell);
      const nucleus = new THREE.Mesh(new THREE.OctahedronGeometry(0.35, 1), glowMat);
      nucleus.position.y = 0.32;
      g.add(nucleus);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.015, 1.35, 6), glowMat);
        strand.position.set(Math.cos(a) * 0.34, -0.45, Math.sin(a) * 0.34);
        strand.userData.tentacleIndex = i;
        g.add(strand);
      }
      break;
    }
    case 'quantum_core': {
      // Counter-rotating gyroscopic quantum energy core
      const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 1), glowMat);
      g.add(core);
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.88 + i * 0.18, 0.055, 8, 28), i === 1 ? goldMat : darkTechMat);
        ring.rotation.set(i * 0.7, i * 1.1, 0);
        ring.userData.gyroAxis = i;
        g.add(ring);
      }
      break;
    }
    case 'plasma_crystal': {
      // Floating faceted crystal cluster with orbiting mineral shards
      const mainC = new THREE.Mesh(new THREE.OctahedronGeometry(0.72, 0), glowMat);
      mainC.scale.set(0.75, 1.65, 0.75);
      g.add(mainC);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const shard = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), bioMat);
        shard.scale.set(0.6, 1.5, 0.6);
        shard.position.set(Math.cos(a) * 0.85, (i % 2 ? 0.3 : -0.3), Math.sin(a) * 0.85);
        shard.rotation.z = 0.35;
        g.add(shard);
      }
      break;
    }
    case 'microchip_vault': {
      // High-value stacked gold superconducting quantum processor blades
      for (let i = -2; i <= 2; i++) {
        const board = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 1.75), darkTechMat);
        board.position.y = i * 0.42;
        g.add(board);
        const trace = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.15, 0.32), i === 0 ? glowMat : goldMat);
        trace.position.y = i * 0.42;
        g.add(trace);
      }
      break;
    }
    case 'cryo_vials': {
      // 4 glowing cryogenic suspension cylinders in a titanium carousel
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.2, 14), bioMat);
        vial.position.set(Math.cos(a) * 0.68, 0, Math.sin(a) * 0.68);
        g.add(vial);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.24, 14), darkTechMat);
        cap.position.set(Math.cos(a) * 0.68, 1.15, Math.sin(a) * 0.68);
        g.add(cap);
      }
      break;
    }
    case 'singularity_ring': {
      // Miniature dark event-horizon sphere with luminous tilted accretion ring
      const bh = new THREE.Mesh(new THREE.SphereGeometry(0.56, 20, 16), new THREE.MeshBasicMaterial({ color: 0x020308 }));
      g.add(bh);
      const acc = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.12, 10, 36), glowMat);
      acc.rotation.x = Math.PI * 0.38;
      acc.userData.gyroAxis = 1;
      g.add(acc);
      const outer = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.04, 8, 36), goldMat);
      outer.rotation.x = Math.PI * 0.38;
      outer.userData.gyroAxis = 2;
      g.add(outer);
      break;
    }
    case 'relic_cube': {
      // Floating ancient gold-inlaid tesseract artifact
      const cube = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.25, 1.25), darkTechMat);
      cube.rotation.set(0.5, 0.7, 0.3);
      g.add(cube);
      const wire = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.42, 1.42), new THREE.MeshBasicMaterial({ color: accentHex, wireframe: true }));
      wire.rotation.set(0.5, 0.7, 0.3);
      g.add(wire);
      const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), goldMat);
      g.add(inner);
      break;
    }
    case 'antimatter_coil': {
      // Pulsing copper-gold & cyan antimatter magnetic containment helix
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 2.3, 14), glowMat);
      g.add(core);
      for (let i = -2; i <= 2; i++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.09, 10, 24), goldMat);
        coil.rotation.x = Math.PI / 2;
        coil.position.y = i * 0.44;
        g.add(coil);
      }
      break;
    }
    case 'spore_colony':
    default: {
      // Drifting glowing alien spore orbs bobbing inside the glass crate
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const r = i === 0 ? 0 : 0.75;
        const orb = new THREE.Mesh(new THREE.SphereGeometry(i === 0 ? 0.44 : 0.24, 12, 10), i % 2 === 0 ? glowMat : bioMat);
        orb.position.set(Math.cos(a) * r, Math.sin(i * 1.9) * 0.55, Math.sin(a) * r);
        orb.userData.tentacleIndex = i;
        g.add(orb);
      }
      break;
    }
  }

  return g;
}

/**
 * Spawns the map's bespoke square cargo container on a clean beveled aerospace platform
 * (ZERO protruding sticks, subtle side-edge glow) in a tricky off-center asteroid-flanked
 * position (NO stunt required — steer around the flanking asteroid to enter tractor range).
 */
export function buildMapCargoNode(
  map: MapDef,
  spline: THREE.CatmullRomCurve3,
  worldGroup: THREE.Group,
  rockMaterial: THREE.Material
): CargoWorldNode {
  const manifest = getCargoManifestForMap(map.index ? map.id : 'canyon');

  // Place cargo in an unmistakable, tricky off-center pocket around t = 0.36..0.48 flanked by a sculpted asteroid!
  const t = 0.36 + ((map.index * 7) % 12) * 0.01;
  const pt = spline.getPointAt(t);
  const tan = spline.getTangentAt(t).normalize();
  const right = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, tan).normalize();

  const sideSign = map.index % 2 === 0 ? 1 : -1;
  const offX = sideSign * (15.0 + (map.index % 3) * 2.2);
  const offY = ((map.index % 3) - 1) * 5.2;

  const padPos = pt.clone().addScaledVector(right, offX).addScaledVector(up, offY - 6.8);
  const platformGroup = new THREE.Group();
  platformGroup.position.copy(padPos);
  platformGroup.lookAt(padPos.clone().add(tan));
  platformGroup.name = `cargo-platform-${map.id}`;

  // Flanking sculpted craggy guard asteroid sitting ahead-inward of the platform so you bank around it!
  const guardRockGeo = new THREE.IcosahedronGeometry(9.2, 3);
  const gPos = guardRockGeo.attributes.position as THREE.BufferAttribute;
  const seed = map.index * 1.37 + 0.5;
  for (let i = 0; i < gPos.count; i++) {
    const vx = gPos.getX(i);
    const vy = gPos.getY(i);
    const vz = gPos.getZ(i);
    const len = Math.hypot(vx, vy, vz) || 1;
    const nx = vx / len;
    const ny = vy / len;
    const nz = vz / len;
    const n1 = Math.sin(nx * 3.8 + seed) * Math.cos(ny * 4.1 - seed * 0.7) * Math.sin(nz * 3.5 + seed * 0.4);
    const n2 = Math.sin(nx * 8.4 - nz * 7.2 + seed * 1.9) * Math.cos(ny * 9.1 + seed);
    const crater = Math.max(0, Math.sin(nx * 2.2 + ny * 2.6 + seed) * 0.14);
    const scale = 1.0 + n1 * 0.24 + n2 * 0.08 - crater;
    gPos.setXYZ(i, vx * scale, vy * scale, vz * scale);
  }
  guardRockGeo.computeVertexNormals();
  const guardRock = new THREE.Mesh(guardRockGeo, rockMaterial);
  guardRock.scale.set(1.18, 0.88, 1.06);
  guardRock.position.set(-sideSign * 19.5, 6.2, -32.0);
  guardRock.rotation.set(map.index * 0.7, map.index * 1.1, 0.4);
  platformGroup.add(guardRock);

  // HUGE high-detail square beveled titanium platform (~28m x 28m, ZERO protruding sticks, bright glowing side edges!)
  const padSlot = new THREE.Group();
  padSlot.scale.setScalar(2.8);
  platformGroup.add(padSlot);

  const fallbackPad = new THREE.Mesh(
    new THREE.BoxGeometry(10, 1.0, 10),
    new THREE.MeshStandardMaterial({ color: 0x262d38, metalness: 0.65, roughness: 0.36 })
  );
  fallbackPad.position.y = -0.5;
  padSlot.add(fallbackPad);

  const edgeTint = new THREE.Color(manifest.accentHex).lerp(new THREE.Color(0xc8f4ff), 0.38);

  // Crisp glowing side-edge strips wrapping all 4 outer sides of the huge platform so it reads clearly from 700m+!
  const sideGlowMat = new THREE.MeshBasicMaterial({
    color: edgeTint,
    toneMapped: false,
  });
  const sideBarSpan = 26.2;
  for (const s of [-1, 1]) {
    const barZ = new THREE.Mesh(new THREE.BoxGeometry(sideBarSpan, 0.65, 0.38), sideGlowMat);
    barZ.position.set(0, -1.05, s * 14.25);
    platformGroup.add(barZ);
    const barX = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.65, sideBarSpan), sideGlowMat);
    barX.position.set(s * 14.25, -1.05, 0);
    platformGroup.add(barX);
  }

  // Soft upward containment spotlight beam rising from the deck around the huge cube (NO protruding sticks!)
  const beamGlowMat = new THREE.MeshBasicMaterial({
    color: edgeTint,
    transparent: true,
    opacity: 0.14,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const baySpotlight = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 10.6, 15.5, 4, 1, true), beamGlowMat);
  baySpotlight.rotation.y = Math.PI / 4;
  baySpotlight.position.y = 7.75;
  platformGroup.add(baySpotlight);

  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    void loadPropGlb('/assets/props/cargo_platform.glb')
      .then((tpl) => {
        const inst = tpl.clone(true);
        inst.traverse((o) => {
          const mat = (o as THREE.Mesh).material;
          if (mat instanceof THREE.MeshStandardMaterial && /Pad_SideEdgeGlow/i.test(mat.name)) {
            const c = mat.clone();
            c.color.copy(edgeTint);
            c.emissive.copy(edgeTint);
            c.emissiveIntensity = 3.2;
            (o as THREE.Mesh).material = c;
          }
        });
        padSlot.remove(fallbackPad);
        fallbackPad.geometry.dispose();
        (fallbackPad.material as THREE.Material).dispose();
        padSlot.add(inst);
      })
      .catch(() => {});
  }

  worldGroup.add(platformGroup);

  // HUGE Square Cargo Crate (~11.5m cube) hovering prominently above the huge glowing titanium pad!
  const baseCrateWorldPos = padPos.clone().addScaledVector(up, 8.6);
  const crateGroup = new THREE.Group();
  crateGroup.position.copy(baseCrateWorldPos);
  crateGroup.name = `cargo-crate-${map.id}`;

  const crateShellSlot = new THREE.Group();
  crateShellSlot.scale.setScalar(2.65);
  crateGroup.add(crateShellSlot);

  const crateUrl =
    manifest.crateStyle === 'glass'
      ? '/assets/props/cargo_crate_glass.glb'
      : '/assets/props/cargo_crate_armored.glb';

  const fallbackCrate = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 4.2, 4.2),
    new THREE.MeshStandardMaterial({
      color: manifest.frameHex,
      metalness: 0.65,
      roughness: 0.35,
      transparent: manifest.crateStyle === 'glass',
      opacity: manifest.crateStyle === 'glass' ? 0.22 : 1.0,
    })
  );
  crateShellSlot.add(fallbackCrate);

  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    void loadPropGlb(crateUrl)
      .then((tpl) => {
        const inst = tpl.clone(true);
        const frameCol = new THREE.Color(manifest.frameHex);
        const accCol = new THREE.Color(manifest.accentHex);
        inst.traverse((o) => {
          const mat = (o as THREE.Mesh).material;
          if (mat instanceof THREE.MeshStandardMaterial) {
            if (/Crate_TitaniumFrame|Vault_ArmorHull/i.test(mat.name)) {
              const c = mat.clone();
              c.color.copy(frameCol);
              (o as THREE.Mesh).material = c;
            } else if (/Crate_AccentStrip|Vault_TelemetryGlow/i.test(mat.name)) {
              const c = mat.clone();
              c.color.copy(accCol);
              c.emissive.copy(accCol);
              c.emissiveIntensity = 2.6;
              (o as THREE.Mesh).material = c;
            }
          }
        });
        crateShellSlot.remove(fallbackCrate);
        fallbackCrate.geometry.dispose();
        (fallbackCrate.material as THREE.Material).dispose();
        crateShellSlot.add(inst);
      })
      .catch(() => {});
  }

  // Huge vividly lit animated 3D interior specimen / secret cargo clearly visible inside transparent glass crates!
  const interiorGroup = buildCrateInterior(manifest.interiorKind, manifest.accentHex);
  interiorGroup.scale.setScalar(2.75);
  if (manifest.crateStyle === 'armored') {
    interiorGroup.visible = false;
  }
  crateGroup.add(interiorGroup);
  worldGroup.add(crateGroup);

  return {
    manifest,
    t,
    platformGroup,
    crateGroup,
    interiorGroup,
    interiorKind: manifest.interiorKind,
    baseCrateWorldPos,
    captureRadius: 68,
    state: 'waiting',
    pullProgress: 0,
    pullStartPos: baseCrateWorldPos.clone(),
  };
}

/** Animates the living alien / rotating quantum hardware inside the square cargo crate. */
export function animateCargoInterior(node: CargoWorldNode, clockSec: number, dt: number): void {
  if (node.state === 'collected') return;
  if (node.state === 'waiting') {
    // Gentle zero-G hover bob above the titanium pad
    node.crateGroup.position.copy(node.baseCrateWorldPos);
    node.crateGroup.position.y += Math.sin(clockSec * 2.1) * 0.42;
    node.crateGroup.rotation.y += dt * 0.42;
  }

  const ig = node.interiorGroup;
  if (!ig.visible) return;

  if (node.interiorKind === 'alien_tentacle' || node.interiorKind === 'bio_jellyfish') {
    const pulse = 1.0 + Math.sin(clockSec * 4.2) * 0.08;
    ig.scale.set(1.12 * pulse, 1.12 / Math.sqrt(pulse), 1.12 * pulse);
    ig.rotation.y = Math.sin(clockSec * 1.3) * 0.45;
    for (const ch of ig.children) {
      const idx = ch.userData.tentacleIndex as number | undefined;
      if (idx !== undefined) {
        ch.rotation.x = Math.sin(clockSec * 5.2 + idx * 1.1) * 0.32;
        ch.rotation.z = Math.cos(clockSec * 4.4 + idx * 0.9) * 0.28;
      }
    }
  } else if (node.interiorKind === 'quantum_core' || node.interiorKind === 'singularity_ring') {
    for (const ch of ig.children) {
      const axis = ch.userData.gyroAxis as number | undefined;
      if (axis === 0) ch.rotation.x += dt * 2.4;
      else if (axis === 1) ch.rotation.y += dt * 2.9;
      else if (axis === 2) ch.rotation.z += dt * 2.1;
    }
  } else if (node.interiorKind === 'spore_colony') {
    ig.rotation.y += dt * 0.9;
    for (const ch of ig.children) {
      const idx = ch.userData.tentacleIndex as number | undefined;
      if (idx !== undefined && idx > 0) {
        ch.position.y = Math.sin(clockSec * 3.1 + idx * 1.4) * 0.52;
      }
    }
  } else {
    ig.rotation.y += dt * 1.35;
    ig.rotation.x = Math.sin(clockSec * 1.6) * 0.16;
  }
}

/**
 * Multi-strand jagged electric plasma discharge tractor beam pulling the cargo crate to the ship!
 */
export class ElectricTractorBeam {
  public readonly group = new THREE.Group();
  private readonly strands: Array<{ line: THREE.Line; positions: Float32Array }> = [];
  private readonly segs = 14;
  private readonly impactGlow: THREE.Mesh;

  constructor() {
    this.group.name = 'electric-tractor-beam';
    this.group.visible = false;

    const strandConfigs = [
      { color: 0xe0f8ff, opacity: 0.95 },
      { color: 0x38e8ff, opacity: 0.85 },
      { color: 0x818cf8, opacity: 0.72 },
    ];
    for (const cfg of strandConfigs) {
      const positions = new Float32Array((this.segs + 1) * 3);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      this.group.add(line);
      this.strands.push({ line, positions });
    }

    this.impactGlow = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0x67e8f9,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.group.add(this.impactGlow);
  }

  public update(fromPos: THREE.Vector3, toPos: THREE.Vector3, clockSec: number): void {
    this.group.visible = true;
    const dir = toPos.clone().sub(fromPos);
    const dist = Math.max(0.5, dir.length());
    const fwd = dir.clone().normalize();
    const perpA = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0));
    if (perpA.lengthSq() < 0.01) perpA.set(1, 0, 0);
    perpA.normalize();
    const perpB = new THREE.Vector3().crossVectors(fwd, perpA).normalize();

    this.strands.forEach((strand, sIdx) => {
      const amp = Math.min(2.8, dist * 0.085) * (0.7 + sIdx * 0.35);
      for (let i = 0; i <= this.segs; i++) {
        const f = i / this.segs;
        const env = Math.sin(f * Math.PI); // pinned cleanly to ship & crate endpoints!
        const seed = clockSec * 42 + sIdx * 17.3 + i * 5.7;
        const jA = (Math.sin(seed * 1.9) * 0.6 + Math.cos(seed * 3.7) * 0.4) * amp * env;
        const jB = (Math.cos(seed * 2.3) * 0.6 + Math.sin(seed * 4.1) * 0.4) * amp * env;
        const px = THREE.MathUtils.lerp(fromPos.x, toPos.x, f) + perpA.x * jA + perpB.x * jB;
        const py = THREE.MathUtils.lerp(fromPos.y, toPos.y, f) + perpA.y * jA + perpB.y * jB;
        const pz = THREE.MathUtils.lerp(fromPos.z, toPos.z, f) + perpA.z * jA + perpB.z * jB;
        strand.positions[i * 3] = px;
        strand.positions[i * 3 + 1] = py;
        strand.positions[i * 3 + 2] = pz;
      }
      const attr = strand.line.geometry.attributes.position as THREE.BufferAttribute;
      attr.needsUpdate = true;
    });

    this.impactGlow.position.copy(toPos);
    const pulse = 0.85 + Math.sin(clockSec * 28) * 0.25;
    this.impactGlow.scale.setScalar(pulse);
  }

  public hide(): void {
    this.group.visible = false;
  }

  public dispose(): void {
    for (const s of this.strands) {
      s.line.geometry.dispose();
      (s.line.material as THREE.Material).dispose();
    }
    this.impactGlow.geometry.dispose();
    (this.impactGlow.material as THREE.Material).dispose();
  }
}
