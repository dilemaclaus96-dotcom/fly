import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { MapDef } from './airCatalog';
import {
  getCargoManifestForMap,
  type CargoInteriorKind,
  type CargoManifestItem,
} from './cargoCatalog';
const cargoCrateWrapUrl = '/assets/images/cargo_crate_wrap_1798385197108.jpg';
const cargoPlatformDeckUrl = '/assets/images/cargo_platform_deck_1798385197112.jpg';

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
  pointerArrowGroup: THREE.Group;
  pointerArrowSecondary: THREE.Object3D;
  pointerArrowMats: THREE.Material[];
  pointerArrowGlowUniforms: { uTime: { value: number }; uColor: { value: THREE.Color } };
  crateAuraUniforms: { uTime: { value: number }; uColor: { value: THREE.Color } };
  interiorGroup: THREE.Group;
  interiorKind: CargoInteriorKind;
  baseCrateWorldPos: THREE.Vector3;
  captureRadius: number;
  state: 'waiting' | 'pulling' | 'towing' | 'rival_towing' | 'collected';
  pullProgress: number;
  pullStartPos: THREE.Vector3;
  towPos: THREE.Vector3;
  rivalAnchorPos: THREE.Vector3;
  edgeStripMats: THREE.MeshBasicMaterial[];
}

const wrapTexLoader = new THREE.TextureLoader();
let cachedCrateWrapTex: THREE.Texture | null = null;
let cachedPlatformDeckTex: THREE.Texture | null = null;

function getGeneratedCargoCrateTexture(): THREE.Texture | null {
  if (typeof window === 'undefined') return null;
  if (cachedCrateWrapTex) return cachedCrateWrapTex;
  const tex = wrapTexLoader.load(cargoCrateWrapUrl);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cachedCrateWrapTex = tex;
  return tex;
}

function getGeneratedPlatformDeckTexture(): THREE.Texture | null {
  if (typeof window === 'undefined') return null;
  if (cachedPlatformDeckTex) return cachedPlatformDeckTex;
  const tex = wrapTexLoader.load(cargoPlatformDeckUrl);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cachedPlatformDeckTex = tex;
  return tex;
}

let cachedDeckColorTex: THREE.CanvasTexture | null = null;
let cachedDeckBumpTex: THREE.CanvasTexture | null = null;

function getOrbitalDockDeckTextures(): {
  colorMap: THREE.CanvasTexture | null;
  bumpMap: THREE.CanvasTexture | null;
} {
  if (typeof document === 'undefined') return { colorMap: null, bumpMap: null };
  if (cachedDeckColorTex && cachedDeckBumpTex) {
    return { colorMap: cachedDeckColorTex, bumpMap: cachedDeckBumpTex };
  }

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  const bctx = b.getContext('2d');
  if (!ctx || !bctx) return { colorMap: null, bumpMap: null };

  // Base brushed dark aerospace titanium plating
  ctx.fillStyle = '#242c39';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Armored deck tile grid & panel seams
  const tile = 64;
  for (let y = 0; y < size; y += tile) {
    for (let x = 0; x < size; x += tile) {
      const alt = ((x / tile + y / tile) % 2) === 0;
      ctx.fillStyle = alt ? '#2a3342' : '#212936';
      ctx.fillRect(x + 2, y + 2, tile - 4, tile - 4);
      ctx.strokeStyle = '#141922';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1.5, y + 1.5, tile - 3, tile - 3);

      // Recessed rivets in tile corners
      ctx.fillStyle = '#475569';
      bctx.fillStyle = '#d4d4d4';
      for (const rx of [x + 8, x + tile - 8]) {
        for (const ry of [y + 8, y + tile - 8]) {
          ctx.fillRect(rx - 1.5, ry - 1.5, 3, 3);
          bctx.fillRect(rx - 2, ry - 2, 4, 4);
        }
      }

      // Seam recess in bump map
      bctx.strokeStyle = '#242424';
      bctx.lineWidth = 4;
      bctx.strokeRect(x + 1, y + 1, tile - 2, tile - 2);
    }
  }

  // Industrial docking floor grating lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
  ctx.lineWidth = 1.5;
  for (let i = 16; i < size; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 44);
    ctx.lineTo(i, size - 44);
    ctx.stroke();
  }

  // Bold industrial safety hazard chevron border around perimeter
  const border = 34;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, size, size);
  ctx.rect(border, border, size - border * 2, size - border * 2);
  ctx.clip('evenodd');
  ctx.fillStyle = '#11161f';
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#f59e0b';
  for (let d = -size; d < size * 2; d += 36) {
    ctx.beginPath();
    ctx.moveTo(d, 0);
    ctx.lineTo(d + 18, 0);
    ctx.lineTo(d + 18 - size, size);
    ctx.lineTo(d - size, size);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Luminous cyan docking alignment crosshair & landing pad octagon ring
  ctx.strokeStyle = '#38e8ff';
  ctx.lineWidth = 5;
  ctx.strokeRect(border + 8, border + 8, size - (border + 8) * 2, size - (border + 8) * 2);

  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 138, 0, Math.PI * 2);
  ctx.strokeStyle = '#67e8f9';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 92, 0, Math.PI * 2);
  ctx.strokeStyle = '#e0f8ff';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Radial power bus conduits feeding central anti-grav reactor
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(size / 2 + Math.cos(a) * 94, size / 2 + Math.sin(a) * 94);
    ctx.lineTo(size / 2 + Math.cos(a) * 214, size / 2 + Math.sin(a) * 214);
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 8;
    ctx.stroke();
    bctx.beginPath();
    bctx.moveTo(size / 2 + Math.cos(a) * 94, size / 2 + Math.sin(a) * 94);
    bctx.lineTo(size / 2 + Math.cos(a) * 214, size / 2 + Math.sin(a) * 214);
    bctx.strokeStyle = '#ffffff';
    bctx.lineWidth = 10;
    bctx.stroke();
  }

  const colorMap = new THREE.CanvasTexture(c);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;
  colorMap.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.anisotropy = 4;
  bumpMap.needsUpdate = true;

  cachedDeckColorTex = colorMap;
  cachedDeckBumpTex = bumpMap;
  return { colorMap, bumpMap };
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
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 12), bioMat);
      body.scale.set(1.0, 1.25, 1.0);
      body.position.y = 0.25;
      g.add(body);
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

const WHITE_ARROW_GLOW_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vLocalY;
  void main() {
    vUv = uv;
    vLocalY = position.y;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const SOFT_ARROW_CORE_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vLocalY;
  void main() {
    float h = clamp(vLocalY / 86.0, 0.0, 1.0);
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);

    // Soft holographic Fresnel glow so it unmistakably reads as a translucent non-physical guidance beacon (ZERO stripes!)
    float fresnel = pow(1.0 - ndv, 2.0);
    float coreGlow = pow(ndv, 1.4);
    float pulse = 0.92 + 0.08 * sin(uTime * 2.8);

    vec3 deepRed = mix(uColor, vec3(0.95, 0.06, 0.08), 0.45);
    vec3 brightRim = vec3(1.0, 0.34, 0.22);
    float tipBoost = (1.0 - smoothstep(0.0, 0.28, h)) * 0.42;

    vec3 col = deepRed * (0.78 + 0.32 * coreGlow + tipBoost) + brightRim * (fresnel * 1.15);
    col *= pulse;

    // Translucent body fading smoothly up the long slender shaft
    float vertAlpha = mix(0.76, 0.16, pow(h, 0.72));
    float alpha = clamp(vertAlpha + fresnel * 0.22, 0.14, 0.84);
    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Classic sleek LONG procedural translucent red pointer arrow (86m tall slender shaft + crisp tapered cone head).
 * Built as a single continuous closed LatheGeometry so it reads cleanly from every 360-degree angle with zero inner seams.
 */
function createGeometricOrigamiArrowGeometry(): THREE.BufferGeometry {
  const profile: THREE.Vector2[] = [
    new THREE.Vector2(0.01, 0.0),    // razor-sharp downward tip
    new THREE.Vector2(6.8, 18.8),    // sleek tapered arrowhead cone
    new THREE.Vector2(6.55, 19.6),   // crisp beveled shoulder
    new THREE.Vector2(2.05, 19.8),   // clean collar transition to slender shaft
    new THREE.Vector2(1.75, 56.0),   // long sleek vertical shaft
    new THREE.Vector2(1.32, 84.5),   // gentle upward taper
    new THREE.Vector2(0.01, 86.0),   // clean closed top cap
  ];
  const geo = new THREE.LatheGeometry(profile, 24);
  geo.computeVertexNormals();
  return geo;
}

const CRATE_AURA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  void main() {
    float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
    float pulse = 0.85 + 0.15 * sin(uTime * 3.2);
    // Soft radial haze strongest near the crate edges, fading seamlessly to 0 at the sphere boundary
    float softGlow = pow(ndv, 3.2);
    float alpha = softGlow * 0.36 * pulse;
    gl_FragColor = vec4(uColor * 1.15, clamp(alpha, 0.0, 0.42));
  }
`;

/**
 * Builds the massive, hyper-realistic clean TWO-OBJECT orbital cargo pad:
 * 1) Monumental 88m x 88m beveled square titanium platform with PBR deck texture,
 *    machined side ribs, low-profile corner armor bumpers, and flush recessed glowing edges.
 * 2) Ultra-detailed 14.8m levitating cargo vault with generated sci-fi armored texture,
 *    8 cast corner protector gussets, 12 structural titanium rails, and hydraulic clamps.
 * Plus a tall, glowing PURE-WHITE downward pointer arrow (incandescent core + GLSL glow halo)
 * staying strictly upright in world space and following the cargo carrier.
 */
export interface CargoPlatformAnchor {
  t: number;
  padPos: THREE.Vector3;
  cratePos: THREE.Vector3;
  tan: THREE.Vector3;
  right: THREE.Vector3;
  up: THREE.Vector3;
}

export const CARGO_PLATFORM_CRATE_SCALE = 0.52;

/** Deterministic single source of truth for the cargo platform and crate positions along the course spline. */
export function computeCargoPlatformAnchor(
  map: MapDef,
  spline: THREE.CatmullRomCurve3
): CargoPlatformAnchor {
  const t = 0.34 + ((map.index * 7) % 10) * 0.01;
  const pt = spline.getPointAt(t);
  const tan = spline.getTangentAt(t).normalize();
  const right = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
  const up = new THREE.Vector3().crossVectors(right, tan).normalize();

  const sideSign = map.index % 2 === 0 ? 1 : -1;
  const offX = sideSign * (24.0 + (map.index % 3) * 4.5);
  const offY = ((map.index % 3) - 1) * 6.0;

  const padPos = pt.clone().addScaledVector(right, offX).addScaledVector(up, offY - 10.5);
  const cratePos = padPos.clone().addScaledVector(up, 13.5);
  return { t, padPos, cratePos, tan, right, up };
}

export function buildMapCargoNode(
  map: MapDef,
  spline: THREE.CatmullRomCurve3,
  worldGroup: THREE.Group,
  _rockMaterial: THREE.Material
): CargoWorldNode {
  const manifest = getCargoManifestForMap(map.index ? map.id : 'canyon');

  // Place the cargo platform clearly visible along the sector
  const { t, padPos, tan, up } = computeCargoPlatformAnchor(map, spline);
  const platformGroup = new THREE.Group();
  platformGroup.position.copy(padPos);
  platformGroup.lookAt(padPos.clone().add(tan));
  platformGroup.scale.setScalar(0.58);
  platformGroup.name = `cargo-platform-${map.id}`;

  const edgeTint = new THREE.Color(manifest.accentHex).lerp(new THREE.Color(0x7de8ff), 0.58);
  const deckTex = getGeneratedPlatformDeckTexture();
  const fallbackDeck = getOrbitalDockDeckTextures().colorMap;
  const crateTex = getGeneratedCargoCrateTexture();

  if (deckTex) {
    deckTex.anisotropy = 16;
  }
  if (crateTex) {
    crateTex.anisotropy = 16;
  }

  // 1. MASSIVE ULTRA-REALISTIC SQUARE ARMORED PLATFORM (88m x 88m) — clean, industrial, ZERO clutter!
  const deckMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: deckTex ?? fallbackDeck ?? undefined,
    bumpMap: deckTex ?? fallbackDeck ?? undefined,
    bumpScale: 0.72,
    metalness: 0.68,
    roughness: 0.32,
    clearcoat: 0.32,
    clearcoatRoughness: 0.28,
    emissive: new THREE.Color(0x1f627d),
    emissiveIntensity: 0.28,
  });
  const sideArmorMat = new THREE.MeshPhysicalMaterial({
    color: 0x1c2533,
    metalness: 0.86,
    roughness: 0.32,
    clearcoat: 0.18,
  });
  const machinedSteelMat = new THREE.MeshPhysicalMaterial({
    color: 0x4b5c73,
    metalness: 0.9,
    roughness: 0.24,
    clearcoat: 0.25,
  });
  const darkRecessMat = new THREE.MeshStandardMaterial({
    color: 0x0f1520,
    metalness: 0.7,
    roughness: 0.45,
  });

  // Main upper titanium landing deck (88m x 88m)
  const mainSlab = new THREE.Mesh(new THREE.BoxGeometry(88, 3.0, 88), [
    sideArmorMat,
    sideArmorMat,
    deckMat,
    darkRecessMat,
    sideArmorMat,
    sideArmorMat,
  ]);
  mainSlab.position.y = -1.5;
  platformGroup.add(mainSlab);

  // Heavy mid beveled armor skirt (91.4m x 91.4m) framing the recessed LED channels
  const midArmorBand = new THREE.Mesh(new THREE.BoxGeometry(91.4, 2.5, 91.4), sideArmorMat);
  midArmorBand.position.y = -4.25;
  platformGroup.add(midArmorBand);

  // Stepped lower chamfered structural keel (looks engineered even from underneath!)
  const lowerKeel = new THREE.Mesh(new THREE.BoxGeometry(74, 4.2, 74), machinedSteelMat);
  lowerKeel.position.y = -7.6;
  platformGroup.add(lowerKeel);
  const subSpine = new THREE.Mesh(new THREE.BoxGeometry(52, 3.4, 52), darkRecessMat);
  subSpine.position.y = -11.4;
  platformGroup.add(subSpine);

  // Low-profile heavy machined corner armor plates (flush with deck — NOT tall pylons!)
  const cornerGeo = new THREE.BoxGeometry(10.8, 3.8, 10.8);
  const cornerCapGeo = new THREE.BoxGeometry(7.2, 0.65, 7.2);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const bumper = new THREE.Mesh(cornerGeo, machinedSteelMat);
      bumper.position.set(sx * 41.2, -2.0, sz * 41.2);
      platformGroup.add(bumper);
      const cap = new THREE.Mesh(cornerCapGeo, sideArmorMat);
      cap.position.set(sx * 41.2, 0.08, sz * 41.2);
      platformGroup.add(cap);
    }
  }

  // Machined side docking clamp ribs evenly spaced along all 4 outer flanks
  const ribZGeo = new THREE.BoxGeometry(6.4, 3.4, 2.2);
  const ribXGeo = new THREE.BoxGeometry(2.2, 3.4, 6.4);
  for (const s of [-1, 1]) {
    for (const off of [-26, -13, 0, 13, 26]) {
      const rz = new THREE.Mesh(ribZGeo, machinedSteelMat);
      rz.position.set(off, -4.1, s * 46.0);
      platformGroup.add(rz);
      const rx = new THREE.Mesh(ribXGeo, machinedSteelMat);
      rx.position.set(s * 46.0, -4.1, off);
      platformGroup.add(rx);
    }
  }

  // FULL UNOBSTRUCTED CONTINUOUS glowing perimeter edge frame around ALL 4 sides & corners (top, outer face, and lower rim)!
  const edgeStripMats: THREE.MeshBasicMaterial[] = [];
  for (const s of [-1, 1]) {
    // 1. Continuous TOP luminous deck perimeter bar (flush above corners — zero occlusion from above/approach!)
    const topBarZMat = new THREE.MeshBasicMaterial({ color: 0xe8fbff, toneMapped: false });
    const topBarZ = new THREE.Mesh(new THREE.BoxGeometry(94.6, 0.68, 1.45), topBarZMat);
    topBarZ.position.set(0, 0.42, s * 46.6);
    platformGroup.add(topBarZ);
    edgeStripMats.push(topBarZMat);

    const topBarXMat = new THREE.MeshBasicMaterial({ color: 0xe8fbff, toneMapped: false });
    const topBarX = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.68, 94.6), topBarXMat);
    topBarX.position.set(s * 46.6, 0.42, 0);
    platformGroup.add(topBarX);
    edgeStripMats.push(topBarXMat);

    // 2. Continuous OUTER cyan energy edge rail wrapping completely outside corner bumpers & side ribs!
    const matZ = new THREE.MeshBasicMaterial({ color: edgeTint, toneMapped: false });
    const stripZ = new THREE.Mesh(new THREE.BoxGeometry(96.4, 1.35, 0.9), matZ);
    stripZ.position.set(0, -1.25, s * 47.45);
    platformGroup.add(stripZ);
    edgeStripMats.push(matZ);

    const matX = new THREE.MeshBasicMaterial({ color: edgeTint, toneMapped: false });
    const stripX = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.35, 96.4), matX);
    stripX.position.set(s * 47.45, -1.25, 0);
    platformGroup.add(stripX);
    edgeStripMats.push(matX);

    // 3. Continuous lower white-cyan crisp outer perimeter trim rail (visible from below & low approach!)
    const trimZMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const trimZ = new THREE.Mesh(new THREE.BoxGeometry(96.0, 0.62, 0.72), trimZMat);
    trimZ.position.set(0, -4.1, s * 47.5);
    platformGroup.add(trimZ);
    edgeStripMats.push(trimZMat);

    const trimXMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const trimX = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.62, 96.0), trimXMat);
    trimX.position.set(s * 47.5, -4.1, 0);
    platformGroup.add(trimX);
    edgeStripMats.push(trimXMat);
  }

  // Luminous top landing ring halo painted flush on the deck under the levitating vault
  const deckHaloMat = new THREE.MeshBasicMaterial({
    color: 0x7ef3ff,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const deckHalo = new THREE.Mesh(new THREE.RingGeometry(18, 22, 64), deckHaloMat);
  deckHalo.rotation.x = -Math.PI / 2;
  deckHalo.position.y = 0.22;
  platformGroup.add(deckHalo);

  // Subtle aerospace pad key light illuminating brushed titanium seams & the hovering cargo vault above
  const padKeyLight = new THREE.PointLight(0xeefaff, 6.2, 260, 1.25);
  padKeyLight.position.set(0, 26, 0);
  platformGroup.add(padKeyLight);

  worldGroup.add(platformGroup);

  // 2. MUSEUM-GRADE ULTRA-REALISTIC LEVITATING CARGO VAULT (proportioned realistically to fighter aircraft!)
  const baseCrateWorldPos = padPos.clone().addScaledVector(up, 13.5);
  const crateGroup = new THREE.Group();
  crateGroup.position.copy(baseCrateWorldPos);
  crateGroup.scale.setScalar(CARGO_PLATFORM_CRATE_SCALE);
  crateGroup.name = `cargo-crate-${map.id}`;

  const crateSize = 14.8;
  const crateEmissiveTint = new THREE.Color(manifest.accentHex).lerp(new THREE.Color(0xe6fbff), 0.55);
  const crateWrapMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: crateTex ?? undefined,
    bumpMap: crateTex ?? undefined,
    bumpScale: 0.56,
    metalness: 0.56,
    roughness: 0.28,
    clearcoat: 0.42,
    clearcoatRoughness: 0.22,
    emissive: crateEmissiveTint,
    emissiveMap: crateTex ?? undefined,
    emissiveIntensity: 0.62,
  });
  const frameMat = new THREE.MeshPhysicalMaterial({
    color: manifest.frameHex ? new THREE.Color(manifest.frameHex).lerp(new THREE.Color(0x9fb5cf), 0.48) : 0x6f849e,
    metalness: 0.85,
    roughness: 0.2,
    clearcoat: 0.36,
    emissive: edgeTint,
    emissiveIntensity: 0.45,
  });
  const cornerCastMat = new THREE.MeshPhysicalMaterial({
    color: 0x334155,
    metalness: 0.86,
    roughness: 0.25,
    clearcoat: 0.28,
    emissive: 0x1e4058,
    emissiveIntensity: 0.25,
  });
  const seamGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    toneMapped: false,
  });

  if (manifest.crateStyle === 'glass') {
    // Crystal-clear beveled armored containment glass vault paired with heavy machined textured bulkhead caps
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6fbff,
      emissive: crateEmissiveTint,
      emissiveIntensity: 0.48,
      metalness: 0.08,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const glassBox = new THREE.Mesh(
      new THREE.BoxGeometry(crateSize * 0.9, crateSize * 0.74, crateSize * 0.9),
      glassMat
    );
    crateGroup.add(glassBox);

    const capGeo = new THREE.BoxGeometry(crateSize * 0.99, crateSize * 0.16, crateSize * 0.99);
    const topCap = new THREE.Mesh(capGeo, crateWrapMat);
    topCap.position.y = crateSize * 0.43;
    crateGroup.add(topCap);
    const botCap = new THREE.Mesh(capGeo, crateWrapMat);
    botCap.position.y = -crateSize * 0.43;
    crateGroup.add(botCap);

    // Subtle internal bulkhead ribs making the vault look engineered and heavy
    const innerRimGeo = new THREE.BoxGeometry(crateSize * 0.94, 0.52, crateSize * 0.94);
    const innerTop = new THREE.Mesh(innerRimGeo, cornerCastMat);
    innerTop.position.y = crateSize * 0.34;
    crateGroup.add(innerTop);
    const innerBot = new THREE.Mesh(innerRimGeo, cornerCastMat);
    innerBot.position.y = -crateSize * 0.34;
    crateGroup.add(innerBot);
  } else {
    // Full high-detail generated sci-fi armored container wrap texture mapped cleanly on ALL 6 faces!
    const crateBox = new THREE.Mesh(new THREE.BoxGeometry(crateSize * 0.97, crateSize * 0.97, crateSize * 0.97), crateWrapMat);
    crateGroup.add(crateBox);
  }

  // 12 precision machined structural edge rails framing the entire cargo vault
  const half = crateSize * 0.51;
  const barThick = 0.92;
  const edgeLen = crateSize + barThick;
  const hGeo = new THREE.BoxGeometry(edgeLen, barThick, barThick);
  const vGeo = new THREE.BoxGeometry(barThick, edgeLen, barThick);
  const dGeo = new THREE.BoxGeometry(barThick, barThick, edgeLen);
  const stripHGeo = new THREE.BoxGeometry(edgeLen * 0.92, 0.28, 0.28);
  const stripVGeo = new THREE.BoxGeometry(0.28, edgeLen * 0.92, 0.28);
  const stripDGeo = new THREE.BoxGeometry(0.28, 0.28, edgeLen * 0.92);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const dBar = new THREE.Mesh(dGeo, frameMat);
      dBar.position.set(sx * half, sy * half, 0);
      crateGroup.add(dBar);
      const dGlow = new THREE.Mesh(stripDGeo, seamGlowMat);
      dGlow.position.set(sx * (half + 0.42), sy * (half + 0.42), 0);
      crateGroup.add(dGlow);
    }
    for (const sz of [-1, 1]) {
      const vBar = new THREE.Mesh(vGeo, frameMat);
      vBar.position.set(sx * half, 0, sz * half);
      crateGroup.add(vBar);
      const vGlow = new THREE.Mesh(stripVGeo, seamGlowMat);
      vGlow.position.set(sx * (half + 0.42), 0, sz * (half + 0.42));
      crateGroup.add(vGlow);
    }
  }
  for (const sy of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const hBar = new THREE.Mesh(hGeo, frameMat);
      hBar.position.set(0, sy * half, sz * half);
      crateGroup.add(hBar);
      const hGlow = new THREE.Mesh(stripHGeo, seamGlowMat);
      hGlow.position.set(0, sy * (half + 0.42), sz * (half + 0.42));
      crateGroup.add(hGlow);
    }
  }

  // 8 heavy cast corner armor protector gussets giving unmistakable aerospace silhouette & specular catchlights!
  const gussetGeo = new THREE.BoxGeometry(2.6, 2.6, 2.6);
  const latchGeo = new THREE.BoxGeometry(1.15, crateSize * 0.28, 1.15);
  const slitGeo = new THREE.BoxGeometry(0.42, crateSize * 0.26, 0.42);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (const sy of [-1, 1]) {
        const gusset = new THREE.Mesh(gussetGeo, cornerCastMat);
        gusset.position.set(sx * (half - 0.12), sy * (half - 0.12), sz * (half - 0.12));
        crateGroup.add(gusset);
      }
      // Mid-edge hydraulic locking clamp housing + crisp recessed hairline LED slit
      const clamp = new THREE.Mesh(latchGeo, cornerCastMat);
      clamp.position.set(sx * (half + 0.18), 0, sz * (half + 0.18));
      crateGroup.add(clamp);
      const slit = new THREE.Mesh(slitGeo, seamGlowMat);
      slit.position.set(sx * (half + 0.62), 0, sz * (half + 0.62));
      crateGroup.add(slit);
    }
  }

  const interiorGroup = buildCrateInterior(manifest.interiorKind, manifest.accentHex);
  interiorGroup.scale.setScalar(3.35);
  if (manifest.crateStyle === 'armored') {
    interiorGroup.visible = false;
  }
  crateGroup.add(interiorGroup);

  // Soft outer luminous Fresnel aura around the cargo vault (independent cool-white/cyan glow!)
  const crateAuraUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0xc8f6ff) },
  };
  const crateAuraMat = new THREE.ShaderMaterial({
    vertexShader: WHITE_ARROW_GLOW_VERTEX,
    fragmentShader: CRATE_AURA_FRAGMENT,
    uniforms: crateAuraUniforms,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.BackSide,
  });
  const crateAura = new THREE.Mesh(new THREE.SphereGeometry(crateSize * 1.15, 24, 18), crateAuraMat);
  crateGroup.add(crateAura);

  worldGroup.add(crateGroup);

  // 3. CRISP 3D GEOMETRIC ORIGAMI RED POINTER ARROW (exact tapered spear silhouette & folded crimson facets + subtle red glow!)
  const pointerArrowGlowUniforms = {
    uTime: { value: 0 },
    uColor: { value: new THREE.Color(0xf40e12) },
  };
  const pointerArrowGroup = new THREE.Group();
  pointerArrowGroup.name = `cargo-pointer-arrow-${map.id}`;

  const arrowCoreMat = new THREE.ShaderMaterial({
    vertexShader: WHITE_ARROW_GLOW_VERTEX,
    fragmentShader: SOFT_ARROW_CORE_FRAGMENT,
    uniforms: pointerArrowGlowUniforms,
    transparent: true,
    depthWrite: true,
    side: THREE.FrontSide,
  });

  const origamiArrowGeo = createGeometricOrigamiArrowGeometry();
  const arrowCoreMesh = new THREE.Mesh(origamiArrowGeo, arrowCoreMat);
  arrowCoreMesh.renderOrder = 12;
  pointerArrowGroup.add(arrowCoreMesh);

  // Soft radial red glow aura behind the arrow ONLY (NO duplicate halo arrow mesh!)
  const glowGroup = new THREE.Group();
  const softGlowCanvas = document.createElement('canvas');
  softGlowCanvas.width = 128;
  softGlowCanvas.height = 128;
  const sgCtx = softGlowCanvas.getContext('2d');
  if (sgCtx) {
    const grad = sgCtx.createRadialGradient(64, 64, 3, 64, 64, 62);
    grad.addColorStop(0, 'rgba(255, 24, 18, 0.62)');
    grad.addColorStop(0.38, 'rgba(240, 12, 12, 0.24)');
    grad.addColorStop(0.72, 'rgba(190, 8, 8, 0.06)');
    grad.addColorStop(1, 'rgba(160, 4, 4, 0.0)');
    sgCtx.fillStyle = grad;
    sgCtx.fillRect(0, 0, 128, 128);
  }
  const softGlowTex = new THREE.CanvasTexture(softGlowCanvas);
  softGlowTex.colorSpace = THREE.SRGBColorSpace;
  const softGlowSpriteMat = new THREE.SpriteMaterial({
    map: softGlowTex,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    depthTest: true,
  });
  const glowSprite = new THREE.Sprite(softGlowSpriteMat);
  glowSprite.position.set(0, 26.0, 0);
  glowSprite.scale.set(34, 72, 1);
  glowSprite.renderOrder = 11;
  glowGroup.add(glowSprite);
  pointerArrowGroup.add(glowGroup);

  pointerArrowGroup.scale.setScalar(0.86);
  pointerArrowGroup.position.set(baseCrateWorldPos.x, baseCrateWorldPos.y + 7.2, baseCrateWorldPos.z);
  worldGroup.add(pointerArrowGroup);

  return {
    manifest,
    t,
    platformGroup,
    crateGroup,
    pointerArrowGroup,
    pointerArrowSecondary: glowGroup,
    pointerArrowMats: [arrowCoreMat, softGlowSpriteMat],
    pointerArrowGlowUniforms,
    crateAuraUniforms,
    interiorGroup,
    interiorKind: manifest.interiorKind,
    baseCrateWorldPos,
    captureRadius: 135,
    state: 'waiting',
    pullProgress: 0,
    pullStartPos: baseCrateWorldPos.clone(),
    towPos: baseCrateWorldPos.clone(),
    rivalAnchorPos: baseCrateWorldPos.clone(),
    edgeStripMats,
  };
}

/** Animates the levitating cargo vault, perimeter glow, and softened glowing RED downward pointer arrow. */
export function animateCargoInterior(
  node: CargoWorldNode,
  clockSec: number,
  dt: number,
  _cameraPos?: THREE.Vector3
): void {
  const pulse = 0.84 + 0.16 * Math.sin(clockSec * 3.4);
  const edgeBase = node.state === 'waiting' ? pulse : 0.42;
  for (let i = 0; i < node.edgeStripMats.length; i++) {
    const slot = i % 6;
    if (slot < 2 || slot >= 4) {
      node.edgeStripMats[i].color.setRGB(0.95 * edgeBase, 0.99 * edgeBase, 1.0 * edgeBase);
    } else {
      node.edgeStripMats[i].color.setRGB(0.38 * edgeBase, 0.95 * edgeBase, 1.0 * edgeBase);
    }
  }

  node.pointerArrowGlowUniforms.uTime.value = clockSec;
  node.crateAuraUniforms.uTime.value = clockSec;

  const glowPulse = 0.96 + 0.08 * Math.sin(clockSec * 3.2);
  node.pointerArrowSecondary.scale.set(glowPulse, 1.0, glowPulse);

  if (node.state === 'waiting') {
    const bob = Math.sin(clockSec * 1.85) * 1.15;
    node.crateGroup.position.copy(node.baseCrateWorldPos);
    node.crateGroup.position.y += bob;
    node.crateGroup.rotation.y += dt * 0.42;
    node.crateGroup.rotation.x = Math.sin(clockSec * 1.05) * 0.05;
    node.crateGroup.rotation.z = Math.cos(clockSec * 0.85) * 0.04;

    // Smooth unmistakable up-down animated pointing wave above the cargo platform!
    const arrowBob = Math.sin(clockSec * 3.1) * 2.5;
    node.pointerArrowGroup.visible = true;
    node.pointerArrowGroup.scale.setScalar(0.86);
    node.pointerArrowGroup.position.set(
      node.crateGroup.position.x,
      node.crateGroup.position.y + 7.2 + arrowBob,
      node.crateGroup.position.z
    );
    if (_cameraPos) {
      const dx = _cameraPos.x - node.pointerArrowGroup.position.x;
      const dz = _cameraPos.z - node.pointerArrowGroup.position.z;
      node.pointerArrowGroup.rotation.y = Math.atan2(dx, dz) + Math.sin(clockSec * 0.9) * 0.24;
    } else {
      node.pointerArrowGroup.rotation.y = clockSec * 0.85;
    }
    node.pointerArrowGlowUniforms.uColor.value.setHex(0xf40e12);
    node.crateAuraUniforms.uColor.value.setHex(0xc8f6ff);
  } else if (node.state === 'towing') {
    // Player is carrying the cargo -> HIDE pointer arrow immediately
    node.pointerArrowGroup.visible = false;
    node.crateAuraUniforms.uColor.value.setHex(0xc8f6ff);
  } else if (node.state === 'rival_towing') {
    // Rival intercepted the cargo -> single steady long 3D glowing red arrow smoothly floating above the thief (ZERO jitter!)
    const rivalArrowBob = Math.sin(clockSec * 2.4) * 0.65;
    node.pointerArrowGroup.visible = true;
    node.pointerArrowGroup.scale.setScalar(0.42);
    node.pointerArrowGroup.position.set(
      node.rivalAnchorPos.x,
      node.rivalAnchorPos.y + 5.8 + rivalArrowBob,
      node.rivalAnchorPos.z
    );
    if (_cameraPos) {
      const dx = _cameraPos.x - node.pointerArrowGroup.position.x;
      const dz = _cameraPos.z - node.pointerArrowGroup.position.z;
      // Gentle fixed 3D three-quarter angle so sculpted beveled depth shines clearly without jitter!
      node.pointerArrowGroup.rotation.y = Math.atan2(dx, dz) + 0.36;
    } else {
      node.pointerArrowGroup.rotation.y = 0.36;
    }
    node.pointerArrowGlowUniforms.uColor.value.setHex(0xf40e12);
    node.crateAuraUniforms.uColor.value.setHex(0xc8e4ff);
  } else if (node.state === 'collected') {
    node.pointerArrowGroup.visible = false;
    return;
  }

  const ig = node.interiorGroup;
  if (!ig.visible) return;

  if (node.interiorKind === 'alien_tentacle' || node.interiorKind === 'bio_jellyfish') {
    const p = 1.0 + Math.sin(clockSec * 4.2) * 0.08;
    ig.scale.set(2.95 * p, 2.95 / Math.sqrt(p), 2.95 * p);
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

// ============================================================================
// 3. REALISTIC FORKED GLSL ELECTRIC PLASMA DISCHARGE (NO BLINDING WHITE BLOBS!)
// ============================================================================

const LIGHTNING_RIBBON_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const LIGHTNING_RIBBON_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColorCore;
  uniform vec3 uColorOuter;
  varying vec2 vUv;

  void main() {
    float distFromCenter = abs(vUv.y - 0.5) * 2.0;
    float core = exp(-distFromCenter * distFromCenter * 18.0);
    float innerGlow = exp(-distFromCenter * distFromCenter * 5.2);
    float outerAura = exp(-distFromCenter * distFromCenter * 1.9);
    float pulse = 0.8 + 0.2 * sin(vUv.x * 26.0 - uTime * 38.0);
    float endFade = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
    float alpha = (core * 1.15 + innerGlow * 0.65 + outerAura * 0.28) * uIntensity * pulse * endFade;
    vec3 col = mix(uColorOuter, uColorCore, clamp(core * 1.25 + innerGlow * 0.25, 0.0, 1.0));
    gl_FragColor = vec4(col * (0.95 + core * 0.9), clamp(alpha, 0.0, 1.0));
  }
`;

// Pre-allocated scratch vectors for zero-GC recursive midpoint displacement lightning
const _beamDir = new THREE.Vector3();
const _beamFwd = new THREE.Vector3();
const _beamPerpA = new THREE.Vector3();
const _beamPerpB = new THREE.Vector3();
const _beamSide = new THREE.Vector3();
const _beamWorldUp = new THREE.Vector3(0, 1, 0);
const _pA = new THREE.Vector3();
const _pB = new THREE.Vector3();
const _pDiff = new THREE.Vector3();

function pseudoRand(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Generates a realistic jagged recursive midpoint-displacement lightning path between two points.
 * Writes directly into pre-allocated flat `outPts` buffer (count * 3 floats, count = 2^levels + 1).
 */
function buildMidpointBolt(
  from: THREE.Vector3,
  to: THREE.Vector3,
  outPts: Float32Array,
  levels: number,
  initialAmp: number,
  perpA: THREE.Vector3,
  perpB: THREE.Vector3,
  seedBase: number
): void {
  const count = 1 << levels; // e.g. 32 segments => 33 vertices
  outPts[0] = from.x;
  outPts[1] = from.y;
  outPts[2] = from.z;
  outPts[count * 3] = to.x;
  outPts[count * 3 + 1] = to.y;
  outPts[count * 3 + 2] = to.z;

  let step = count;
  let amp = initialAmp;
  let seed = seedBase;
  for (let lv = 0; lv < levels; lv++) {
    const half = step >> 1;
    for (let i = 0; i < count; i += step) {
      const i0 = i * 3;
      const i1 = (i + step) * 3;
      const im = (i + half) * 3;
      const mx = (outPts[i0] + outPts[i1]) * 0.5;
      const my = (outPts[i0 + 1] + outPts[i1 + 1]) * 0.5;
      const mz = (outPts[i0 + 2] + outPts[i1 + 2]) * 0.5;
      const j1 = (pseudoRand(seed++) - 0.5) * 2.0 * amp;
      const j2 = (pseudoRand(seed++) - 0.5) * 2.0 * amp;
      outPts[im] = mx + perpA.x * j1 + perpB.x * j2;
      outPts[im + 1] = my + perpA.y * j1 + perpB.y * j2;
      outPts[im + 2] = mz + perpA.z * j1 + perpB.z * j2;
    }
    step = half;
    amp *= 0.52;
  }
}

/**
 * Volumetric multi-branch forked electric plasma discharge tether connecting the ship's stern
 * emitter to the clearly visible towed cargo crate. Uses recursive midpoint-displacement ribbons
 * + custom GLSL HDR flicker shader + branching crackling forks + tiny crisp contact sparks
 * (NO giant blinding white spheres obscuring the crate!).
 */
export class ElectricTractorBeam {
  public readonly group = new THREE.Group();
  private readonly levels = 5; // 32 segments => 33 vertices
  private readonly segs = 1 << 5;
  private readonly mainPts = new Float32Array((1 << 5) * 3 + 3);
  private readonly auxAPts = new Float32Array((1 << 5) * 3 + 3);
  private readonly auxBPts = new Float32Array((1 << 5) * 3 + 3);

  private readonly ribbons: Array<{
    mesh: THREE.Mesh;
    posAttr: THREE.BufferAttribute;
    mat: THREE.ShaderMaterial;
    pts: Float32Array;
    halfWidth: number;
  }> = [];

  private readonly sparkShip: THREE.Mesh;
  private readonly sparkCrate: THREE.Mesh;
  private crateWrapVisible = true;

  constructor() {
    this.group.name = 'electric-tractor-beam';
    this.group.visible = false;

    const ribbonConfigs = [
      { pts: this.mainPts, halfWidth: 0.58, core: 0xffffff, outer: 0x22d3ee, intensity: 1.0 },
      { pts: this.auxAPts, halfWidth: 0.34, core: 0xe0f2fe, outer: 0x38bdf8, intensity: 0.85 },
      { pts: this.auxBPts, halfWidth: 0.28, core: 0xf5f3ff, outer: 0x8b5cf6, intensity: 0.78 },
    ];

    for (const cfg of ribbonConfigs) {
      const vertCount = (this.segs + 1) * 2;
      const positions = new Float32Array(vertCount * 3);
      const uvs = new Float32Array(vertCount * 2);
      const indices: number[] = [];
      for (let i = 0; i <= this.segs; i++) {
        const u = i / this.segs;
        uvs[i * 4] = u;
        uvs[i * 4 + 1] = 0;
        uvs[i * 4 + 2] = u;
        uvs[i * 4 + 3] = 1;
        if (i < this.segs) {
          const a = i * 2;
          indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      const geo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(positions, 3);
      posAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', posAttr);
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);

      const mat = new THREE.ShaderMaterial({
        vertexShader: LIGHTNING_RIBBON_VERTEX,
        fragmentShader: LIGHTNING_RIBBON_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: cfg.intensity },
          uColorCore: { value: new THREE.Color(cfg.core) },
          uColorOuter: { value: new THREE.Color(cfg.outer) },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      this.group.add(mesh);
      this.ribbons.push({ mesh, posAttr, mat, pts: cfg.pts, halfWidth: cfg.halfWidth });
    }

    // Small crisp contact sparks (0.34m radius — ZERO thin wispy wires or giant white blobs!)
    const sparkGeo = new THREE.OctahedronGeometry(0.34, 0);
    const sparkMat = new THREE.MeshBasicMaterial({
      color: 0xe0faff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.sparkShip = new THREE.Mesh(sparkGeo, sparkMat);
    this.sparkCrate = new THREE.Mesh(sparkGeo, sparkMat.clone());
    this.group.add(this.sparkShip);
    this.group.add(this.sparkCrate);
  }

  private writeRibbonFromPts(
    pts: Float32Array,
    posAttr: THREE.BufferAttribute,
    halfWidth: number,
    camPos: THREE.Vector3
  ): void {
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i <= this.segs; i++) {
      const idx = i * 3;
      const px = pts[idx];
      const py = pts[idx + 1];
      const pz = pts[idx + 2];

      const prevIdx = Math.max(0, i - 1) * 3;
      const nextIdx = Math.min(this.segs, i + 1) * 3;
      _pDiff.set(
        pts[nextIdx] - pts[prevIdx],
        pts[nextIdx + 1] - pts[prevIdx + 1],
        pts[nextIdx + 2] - pts[prevIdx + 2]
      );
      if (_pDiff.lengthSq() < 1e-6) _pDiff.copy(_beamFwd);
      else _pDiff.normalize();

      // Face camera so the lightning ribbon always reads sharp & volumetric from any angle
      _pA.set(camPos.x - px, camPos.y - py, camPos.z - pz);
      _beamSide.crossVectors(_pDiff, _pA);
      if (_beamSide.lengthSq() < 1e-6) _beamSide.copy(_beamPerpA);
      else _beamSide.normalize();

      // Slightly taper right near the stern emitter and crate attachment point
      const u = i / this.segs;
      const w = halfWidth * (0.45 + 0.55 * Math.sin(u * Math.PI));
      const v0 = i * 6;
      arr[v0] = px - _beamSide.x * w;
      arr[v0 + 1] = py - _beamSide.y * w;
      arr[v0 + 2] = pz - _beamSide.z * w;
      arr[v0 + 3] = px + _beamSide.x * w;
      arr[v0 + 4] = py + _beamSide.y * w;
      arr[v0 + 5] = pz + _beamSide.z * w;
    }
    posAttr.needsUpdate = true;
  }

  public update(
    fromPos: THREE.Vector3,
    toPos: THREE.Vector3,
    clockSec: number,
    camPos?: THREE.Vector3
  ): void {
    this.group.visible = true;
    _beamDir.subVectors(toPos, fromPos);
    const dist = Math.max(0.5, _beamDir.length());
    _beamFwd.copy(_beamDir).divideScalar(dist);
    _beamPerpA.crossVectors(_beamFwd, _beamWorldUp);
    if (_beamPerpA.lengthSq() < 0.01) _beamPerpA.set(1, 0, 0);
    _beamPerpA.normalize();
    _beamPerpB.crossVectors(_beamFwd, _beamPerpA).normalize();

    // Quantize regeneration at ~15 Hz so arcs crackle authentically instead of mushily swimming
    const snapSeed = Math.floor(clockSec * 15.0) * 37.3;

    buildMidpointBolt(fromPos, toPos, this.mainPts, this.levels, Math.min(1.65, dist * 0.14), _beamPerpA, _beamPerpB, snapSeed + 1.1);
    buildMidpointBolt(fromPos, toPos, this.auxAPts, this.levels, Math.min(2.25, dist * 0.19), _beamPerpA, _beamPerpB, snapSeed + 113.7);
    buildMidpointBolt(fromPos, toPos, this.auxBPts, this.levels, Math.min(2.55, dist * 0.22), _beamPerpA, _beamPerpB, snapSeed + 271.3);

    const viewTarget = camPos ?? _pB.set(fromPos.x + _beamPerpA.x * 10, fromPos.y + 8, fromPos.z + _beamPerpB.z * 10);
    for (let r = 0; r < this.ribbons.length; r++) {
      const rb = this.ribbons[r];
      rb.mat.uniforms.uTime.value = clockSec;
      this.writeRibbonFromPts(rb.pts, rb.posAttr, rb.halfWidth, viewTarget);
    }

    // Tiny crisp contact sparks at the ship stern emitter & crate nose
    this.sparkShip.position.copy(fromPos);
    this.sparkShip.rotation.set(clockSec * 14, clockSec * 11, clockSec * 7);
    this.sparkShip.scale.setScalar(0.75 + pseudoRand(snapSeed + 3.0) * 0.55);

    this.sparkCrate.visible = this.crateWrapVisible;
    if (this.crateWrapVisible) {
      this.sparkCrate.position.copy(toPos).addScaledVector(_beamFwd, -1.1);
      this.sparkCrate.rotation.set(-clockSec * 12, clockSec * 16, clockSec * 9);
      this.sparkCrate.scale.setScalar(0.7 + pseudoRand(snapSeed + 9.0) * 0.5);
    }
  }

  public setCrateWrapVisible(visible: boolean): void {
    this.crateWrapVisible = visible;
    this.sparkCrate.visible = visible;
  }

  private currentTint: 'player' | 'rival' = 'player';

  public setTint(mode: 'player' | 'rival'): void {
    if (this.currentTint === mode) return;
    this.currentTint = mode;
    if (mode === 'rival') {
      this.ribbons[0].mat.uniforms.uColorCore.value.setHex(0xfff1f2);
      this.ribbons[0].mat.uniforms.uColorOuter.value.setHex(0xf43f5e);
      this.ribbons[1].mat.uniforms.uColorCore.value.setHex(0xffe4e6);
      this.ribbons[1].mat.uniforms.uColorOuter.value.setHex(0xfb7185);
      this.ribbons[2].mat.uniforms.uColorCore.value.setHex(0xfef2f2);
      this.ribbons[2].mat.uniforms.uColorOuter.value.setHex(0xf97316);
      (this.sparkShip.material as THREE.MeshBasicMaterial).color.setHex(0xffe4e6);
      (this.sparkCrate.material as THREE.MeshBasicMaterial).color.setHex(0xffe4e6);
    } else {
      this.ribbons[0].mat.uniforms.uColorCore.value.setHex(0xffffff);
      this.ribbons[0].mat.uniforms.uColorOuter.value.setHex(0x22d3ee);
      this.ribbons[1].mat.uniforms.uColorCore.value.setHex(0xe0f2fe);
      this.ribbons[1].mat.uniforms.uColorOuter.value.setHex(0x38bdf8);
      this.ribbons[2].mat.uniforms.uColorCore.value.setHex(0xf5f3ff);
      this.ribbons[2].mat.uniforms.uColorOuter.value.setHex(0x8b5cf6);
      (this.sparkShip.material as THREE.MeshBasicMaterial).color.setHex(0xe0faff);
      (this.sparkCrate.material as THREE.MeshBasicMaterial).color.setHex(0xe0faff);
    }
  }

  public hide(): void {
    this.group.visible = false;
  }

  public dispose(): void {
    for (const rb of this.ribbons) {
      rb.mesh.geometry.dispose();
      rb.mat.dispose();
    }
    this.sparkShip.geometry.dispose();
    (this.sparkShip.material as THREE.Material).dispose();
    (this.sparkCrate.material as THREE.Material).dispose();
  }
}

const _shockFrom = new THREE.Vector3();
const _shockTo = new THREE.Vector3();
const _shockRight = new THREE.Vector3();
const _shockUp = new THREE.Vector3();
const _shockFwd = new THREE.Vector3();
const _shockArcDir = new THREE.Vector3();
const _shockPerpA = new THREE.Vector3();
const _shockPerpB = new THREE.Vector3();
const _shockSide = new THREE.Vector3();
const _shockSegDiff = new THREE.Vector3();
const _shockCamDir = new THREE.Vector3();

/**
 * Realistic 3D spacecraft electrocution discharge FX:
 * 6 volumetric crackling lightning arcs jumping across nose, wings, canopy & engines
 * plus flashing high-voltage contact sparks whenever the player hits an electric jellyfish or orb!
 */
export class ShipElectricShockArcs {
  public readonly group = new THREE.Group();
  private readonly levels = 4; // 16 segments => 17 vertices
  private readonly segs = 1 << 4;
  private readonly arcs: Array<{
    mesh: THREE.Mesh;
    posAttr: THREE.BufferAttribute;
    mat: THREE.ShaderMaterial;
    pts: Float32Array;
    halfWidth: number;
    seedOffset: number;
    aLocal: [number, number, number];
    bLocal: [number, number, number];
  }> = [];
  private readonly sparks: THREE.Mesh[] = [];
  private readonly sparkLocals: Array<[number, number, number]> = [
    [-4.2, 0.3, -0.8],
    [4.2, 0.3, -0.8],
    [0.0, 1.35, 3.8],
    [0.0, 0.9, -4.4],
    [-2.4, -0.4, 1.6],
    [2.4, -0.4, 1.6],
  ];

  constructor() {
    this.group.name = 'ship-electric-shock-arcs';
    this.group.visible = false;

    const arcDefs: Array<{
      a: [number, number, number];
      b: [number, number, number];
      w: number;
      core: number;
      outer: number;
      seed: number;
    }> = [
      { a: [-5.2, 0.25, -1.2], b: [0.0, 1.4, 4.4], w: 0.44, core: 0xffffff, outer: 0x38e8ff, seed: 11.3 },
      { a: [5.2, 0.25, -1.2], b: [0.0, 1.4, 4.4], w: 0.44, core: 0xffffff, outer: 0x22d3ee, seed: 47.9 },
      { a: [-5.0, 0.15, -1.6], b: [5.0, 0.15, -1.6], w: 0.48, core: 0xf0f9ff, outer: 0x60a5fa, seed: 89.1 },
      { a: [-3.4, 0.85, 0.8], b: [1.8, 0.75, -4.8], w: 0.36, core: 0xf5f3ff, outer: 0x818cf8, seed: 131.7 },
      { a: [3.4, 0.85, 0.8], b: [-1.8, 0.75, -4.8], w: 0.36, core: 0xffffff, outer: 0x38bdf8, seed: 197.4 },
      { a: [0.0, 1.65, 2.2], b: [0.0, 0.45, -5.2], w: 0.40, core: 0xffffff, outer: 0x22d3ee, seed: 251.8 },
    ];

    for (const def of arcDefs) {
      const vertCount = (this.segs + 1) * 2;
      const positions = new Float32Array(vertCount * 3);
      const uvs = new Float32Array(vertCount * 2);
      const indices: number[] = [];
      for (let i = 0; i <= this.segs; i++) {
        const u = i / this.segs;
        uvs[i * 4] = u;
        uvs[i * 4 + 1] = 0;
        uvs[i * 4 + 2] = u;
        uvs[i * 4 + 3] = 1;
        if (i < this.segs) {
          const a = i * 2;
          indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      const geo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(positions, 3);
      posAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', posAttr);
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);

      const mat = new THREE.ShaderMaterial({
        vertexShader: LIGHTNING_RIBBON_VERTEX,
        fragmentShader: LIGHTNING_RIBBON_FRAGMENT,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: 1.15 },
          uColorCore: { value: new THREE.Color(def.core) },
          uColorOuter: { value: new THREE.Color(def.outer) },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 14;
      this.group.add(mesh);
      this.arcs.push({
        mesh,
        posAttr,
        mat,
        pts: new Float32Array((this.segs + 1) * 3),
        halfWidth: def.w,
        seedOffset: def.seed,
        aLocal: def.a,
        bLocal: def.b,
      });
    }

    const sparkGeo = new THREE.OctahedronGeometry(0.45, 0);
    for (let i = 0; i < this.sparkLocals.length; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xe0faff : 0x93c5fd,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const sp = new THREE.Mesh(sparkGeo, mat);
      sp.renderOrder = 15;
      this.group.add(sp);
      this.sparks.push(sp);
    }
  }

  public update(
    shipPos: THREE.Vector3,
    shipQuat: THREE.Quaternion,
    strength: number,
    clockSec: number,
    camPos: THREE.Vector3,
    sourcePos?: THREE.Vector3 | null
  ): void {
    if (strength <= 0.01) {
      this.group.visible = false;
      return;
    }
    this.group.visible = true;
    _shockRight.set(1, 0, 0).applyQuaternion(shipQuat).normalize();
    _shockUp.set(0, 1, 0).applyQuaternion(shipQuat).normalize();
    _shockFwd.set(0, 0, 1).applyQuaternion(shipQuat).normalize();

    // Rapid 22 Hz electric crackle strobe
    const snapSeed = Math.floor(clockSec * 22.0) * 41.7;
    const flicker = 0.65 + 0.35 * Math.abs(Math.sin(clockSec * 52.0));
    const intensity = Math.min(1.45, strength * 1.35) * flicker;

    for (let aIdx = 0; aIdx < this.arcs.length; aIdx++) {
      const arc = this.arcs[aIdx];
      const [ax, ay, az] = arc.aLocal;
      const [bx, by, bz] = arc.bLocal;

      // If an external shock source (jellyfish / electric orb) is nearby, anchor the first 2 arcs directly from it to the ship!
      if (aIdx < 2 && sourcePos && sourcePos.distanceToSquared(shipPos) < 48 * 48) {
        _shockFrom.copy(sourcePos);
      } else {
        _shockFrom
          .copy(shipPos)
          .addScaledVector(_shockRight, ax)
          .addScaledVector(_shockUp, ay)
          .addScaledVector(_shockFwd, az);
      }
      _shockTo
        .copy(shipPos)
        .addScaledVector(_shockRight, bx)
        .addScaledVector(_shockUp, by)
        .addScaledVector(_shockFwd, bz);

      _shockArcDir.subVectors(_shockTo, _shockFrom);
      const len = Math.max(0.5, _shockArcDir.length());
      _shockArcDir.divideScalar(len);
      _shockPerpA.crossVectors(_shockArcDir, _shockUp);
      if (_shockPerpA.lengthSq() < 0.01) _shockPerpA.copy(_shockRight);
      _shockPerpA.normalize();
      _shockPerpB.crossVectors(_shockArcDir, _shockPerpA).normalize();

      buildMidpointBolt(
        _shockFrom,
        _shockTo,
        arc.pts,
        this.levels,
        Math.min(2.1, len * 0.24),
        _shockPerpA,
        _shockPerpB,
        snapSeed + arc.seedOffset
      );

      arc.mat.uniforms.uTime.value = clockSec;
      arc.mat.uniforms.uIntensity.value = intensity;

      const arr = arc.posAttr.array as Float32Array;
      for (let i = 0; i <= this.segs; i++) {
        const idx = i * 3;
        const px = arc.pts[idx];
        const py = arc.pts[idx + 1];
        const pz = arc.pts[idx + 2];
        const prevIdx = Math.max(0, i - 1) * 3;
        const nextIdx = Math.min(this.segs, i + 1) * 3;
        _shockSegDiff.set(
          arc.pts[nextIdx] - arc.pts[prevIdx],
          arc.pts[nextIdx + 1] - arc.pts[prevIdx + 1],
          arc.pts[nextIdx + 2] - arc.pts[prevIdx + 2]
        );
        if (_shockSegDiff.lengthSq() < 1e-6) _shockSegDiff.copy(_shockArcDir);
        else _shockSegDiff.normalize();

        _shockCamDir.set(camPos.x - px, camPos.y - py, camPos.z - pz);
        _shockSide.crossVectors(_shockSegDiff, _shockCamDir);
        if (_shockSide.lengthSq() < 1e-6) _shockSide.copy(_shockPerpA);
        else _shockSide.normalize();

        const u = i / this.segs;
        const w = arc.halfWidth * (0.55 + 0.55 * Math.sin(u * Math.PI)) * (0.7 + 0.45 * strength);
        const v0 = i * 6;
        arr[v0] = px - _shockSide.x * w;
        arr[v0 + 1] = py - _shockSide.y * w;
        arr[v0 + 2] = pz - _shockSide.z * w;
        arr[v0 + 3] = px + _shockSide.x * w;
        arr[v0 + 4] = py + _shockSide.y * w;
        arr[v0 + 5] = pz + _shockSide.z * w;
      }
      arc.posAttr.needsUpdate = true;
    }

    for (let i = 0; i < this.sparks.length; i++) {
      const sp = this.sparks[i];
      const [sx, sy, sz] = this.sparkLocals[i];
      const jx = (pseudoRand(snapSeed + i * 17.3) - 0.5) * 1.4;
      const jy = (pseudoRand(snapSeed + i * 29.1) - 0.5) * 1.0;
      const jz = (pseudoRand(snapSeed + i * 43.7) - 0.5) * 1.4;
      sp.position
        .copy(shipPos)
        .addScaledVector(_shockRight, sx + jx)
        .addScaledVector(_shockUp, sy + jy)
        .addScaledVector(_shockFwd, sz + jz);
      sp.rotation.set(clockSec * 19 + i, clockSec * 14, clockSec * 11);
      const sc = (0.45 + pseudoRand(snapSeed + i * 7.9) * 1.15) * strength;
      sp.scale.setScalar(sc);
      (sp.material as THREE.MeshBasicMaterial).opacity = Math.min(1, 0.55 + strength * 0.55);
    }
  }

  public hide(): void {
    this.group.visible = false;
  }

  public dispose(): void {
    for (const arc of this.arcs) {
      arc.mesh.geometry.dispose();
      arc.mat.dispose();
    }
    if (this.sparks.length > 0) {
      this.sparks[0].geometry.dispose();
    }
    for (const sp of this.sparks) {
      (sp.material as THREE.Material).dispose();
    }
  }
}
