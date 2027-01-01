import * as THREE from 'three';
import {
  createGraphiteMetalMeteoriteTextures,
  createLunarCraterTextures,
} from './mapMeteoriteVisuals';

export interface FallingMeteorSim {
  id: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  /** True for foreground corridor hazards; false for distant atmospheric lunar shooting bolides */
  isHazard: boolean;
  hitCooldown: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  /** Deterministic per-meteor phase offset for shader turbulence & ember drift */
  shaderSeed: number;
  /** Smooth 0..1 entry fade-in when a meteor spawns deep down the horizon (eliminates abrupt pop-in!) */
  fadeAge: number;
}

export interface MeteorSpawnBasis {
  playerPos: { x: number; y: number; z: number };
  /** Player world position at previous tick for continuous swept collision (zero high-speed tunneling!) */
  prevPlayerPos?: { x: number; y: number; z: number };
  forward: { x: number; y: number; z: number };
  right: { x: number; y: number; z: number };
  up: { x: number; y: number; z: number };
  playerSpeedUnitsPerSec: number;
}

export interface MeteorStepResult {
  collided: boolean;
  recycled: boolean;
  impactPos?: { x: number; y: number; z: number };
}

function hash01(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Pure deterministic spawner for a true volumetric, deep-field 3D lunar meteor storm:
 * - True world-space ballistic velocities from a shared upper-right astronomical radiant
 *   (NOT a flat camera-locked curtain right in front of the nose!)
 * - Hazard meteors recycle FAR down the horizon (1050–1650u ahead) high in the sky so players
 *   visibly watch meteors descend for 4–6 seconds and can read & dodge trajectories in advance!
 * - Initial race start staggers meteors smoothly across the ENTIRE 3D depth corridor (220–1650u)
 * - Distant deep-sky bolides span 1200–2450u across wide flanks for breathtaking movie-scale depth
 */
export function spawnFallingMeteorState(
  id: number,
  seed: number,
  isHazard: boolean,
  basis: MeteorSpawnBasis,
  initialStaggerFrac = 0
): FallingMeteorSim {
  const r1 = hash01(seed + id * 17.3);
  const r2 = hash01(seed + id * 31.7 + 5.1);
  const r3 = hash01(seed + id * 47.9 + 11.4);
  const r4 = hash01(seed + id * 63.1 + 19.2);

  const vPlayer = Math.max(145, basis.playerSpeedUnitsPerSec || 185);
  // Real world-space drift: meteors glide gently downward & sideways (NOT lunging toward the nose!).
  // Small positive/neutral headOnDrift lets the PLAYER smoothly fly toward and weave around each rock
  // with generous reaction time instead of meteors slamming into the camera!
  const headOnDrift = isHazard ? 6 + r2 * 22 : 14 + r2 * 30;
  const diagSideDrift = isHazard ? -(14 + r1 * 14) : -(16 + r1 * 18);
  const closingSpeed = Math.max(115, vPlayer - headOnDrift); // ~145..185 u/s calm readable approach

  // Evenly staggered horizon depth spans:
  // - Hazards: spread deep downrange (1080–1680u) so every obstacle is seen from far away with 6–10s to read
  // - Ambient bolides: stay deep in the far backdrop (1350–2550u) framing the horizon without crowding close-up
  const aheadDistFull = isHazard
    ? 1080 + r1 * 600
    : 1350 + r1 * 1200;

  // Time until this meteor reaches the player's Z plane (6.0..10.5s for hazards!)
  const tToPlayer = aheadDistFull / closingSpeed;

  // Generously spaced alternating slalom lanes for hazards (ALWAYS a wide clear path to dodge!),
  // and wide outer sky flanks for ambient distant bolides (never blocking the center corridor close-up!)
  const laneCenters = [-72, 48, -26, 70, -52, 24, -8, 60];
  const ambientLanes = [-460, 380, -330, 290, -520, 440, -240, 340];
  const distScale = Math.max(0.95, aheadDistFull / 1350);
  const targetCrossX = isHazard
    ? laneCenters[id % laneCenters.length] + (r2 - 0.5) * 14
    : (ambientLanes[id % ambientLanes.length] + (r2 - 0.5) * 55) * distScale;

  // Moderate lateral back-projection so meteors slice gracefully diagonally without crossing straight out of view
  const lateralOffsetFull = isHazard
    ? targetCrossX - diagSideDrift * tToPlayer * 0.62
    : targetCrossX - diagSideDrift * tToPlayer * 0.35;

  // Vary intercept altitude cleanly across the corridor so dodging can go left/right OR over/under
  const targetCrossY = isHazard
    ? id % 3 === 2
      ? -44 + r3 * 28
      : -12 + r3 * 44
    : -70 + r3 * 190;

  // Graceful perspective plunge speed:
  // Slightly above tan(29°) = 0.554 so distant meteors descend smoothly into view as you fly toward them
  // instead of sitting invisible at the top edge or plummeting chaotically into your cockpit!
  const maxVisibleTop = (aheadDistFull + 30) * 0.58 + 20;
  const targetRatio = isHazard ? 0.58 + r4 * 0.12 : 0.48 + r4 * 0.16;
  const desiredFallSpeed = closingSpeed * targetRatio;
  const startHeightFull = isHazard
    ? Math.max(maxVisibleTop * 0.90, Math.min(maxVisibleTop * 1.05, targetCrossY + desiredFallSpeed * tToPlayer))
    : Math.max(maxVisibleTop * 0.36, Math.min(maxVisibleTop * 0.88, targetCrossY + desiredFallSpeed * tToPlayer * (0.55 + r3 * 0.45)));
  const fallSpeed = Math.max(
    closingSpeed * (isHazard ? 0.52 : 0.34),
    (startHeightFull - targetCrossY) / Math.max(2.2, tToPlayer)
  );

  // On initial race start (initialStaggerFrac > 0), keep the CLOSEST hazard well ahead (>=460u!)
  // and stagger evenly out to the horizon so NOTHING pops up large right in front of the nose!
  const preAdvanceFrac = initialStaggerFrac > 0 ? (isHazard ? 0.06 + initialStaggerFrac * 0.62 : 0.05 + initialStaggerFrac * 0.55) : 0;
  const preAdvanceSec = preAdvanceFrac * tToPlayer;
  const aheadDist = Math.max(isHazard ? 460 : 920, aheadDistFull - closingSpeed * preAdvanceSec);
  const lateralOffset = lateralOffsetFull + diagSideDrift * preAdvanceSec;
  const startHeightAbove = isHazard
    ? startHeightFull - fallSpeed * preAdvanceSec
    : startHeightFull - fallSpeed * preAdvanceSec - (initialStaggerFrac > 0 ? (r3 - 0.15) * aheadDist * 0.22 : 0);

  const x =
    basis.playerPos.x +
    basis.forward.x * aheadDist +
    basis.right.x * lateralOffset +
    basis.up.x * startHeightAbove;
  const y =
    basis.playerPos.y +
    basis.forward.y * aheadDist +
    basis.right.y * lateralOffset +
    basis.up.y * startHeightAbove;
  const z =
    basis.playerPos.z +
    basis.forward.z * aheadDist +
    basis.right.z * lateralOffset +
    basis.up.z * startHeightAbove;

  const vx =
    basis.forward.x * headOnDrift +
    basis.right.x * diagSideDrift -
    basis.up.x * fallSpeed;
  const vy =
    basis.forward.y * headOnDrift +
    basis.right.y * diagSideDrift -
    basis.up.y * fallSpeed;
  const vz =
    basis.forward.z * headOnDrift +
    basis.right.z * diagSideDrift -
    basis.up.z * fallSpeed;

  // Balanced, realistic boulder scale: sleek dodgeable hazards (4.8–7.8m radius) and crisp distant
  // background bolides (7.2–12.0m radius) that stay far away across the horizon!
  const sizeTiers = [4.8, 6.2, 7.6, 5.4, 6.8];
  const baseRadius = isHazard ? sizeTiers[id % sizeTiers.length] : 7.2 + r4 * 4.8;
  const radius = baseRadius * (0.94 + r4 * 0.12);

  return {
    id,
    x,
    y,
    z,
    vx,
    vy,
    vz,
    radius,
    isHazard,
    hitCooldown: 0,
    spinX: (r1 - 0.5) * 1.9,
    spinY: (r2 - 0.5) * 1.9,
    spinZ: (r3 - 0.5) * 1.4,
    shaderSeed: id * 13.7 + r1 * 29.3 + r2 * 7.1,
    fadeAge: initialStaggerFrac > 0 ? 1.0 : 0.0,
  };
}

/**
 * Steps a single falling meteor forward by `dt`, performs continuous 3D swept segment-sphere
 * collision detection (eliminating high-speed pass-through tunneling!), and recycles ONLY once
 * completely past the bottom viewport edge or behind the camera (never vanishing mid-screen!).
 */
export function stepFallingMeteorSim(
  m: FallingMeteorSim,
  dt: number,
  basis: MeteorSpawnBasis,
  seedCounter: number,
  playerHitRadius = 4.6,
  playerInvulnerable = false
): MeteorStepResult {
  const safeDt = Math.max(0, Math.min(0.1, dt));
  const prevMx = m.x;
  const prevMy = m.y;
  const prevMz = m.z;

  m.x += m.vx * safeDt;
  m.y += m.vy * safeDt;
  m.z += m.vz * safeDt;
  m.fadeAge = Math.min(2.0, m.fadeAge + safeDt);
  if (m.hitCooldown > 0) {
    m.hitCooldown = Math.max(0, m.hitCooldown - safeDt);
  }

  // Reconstruct previous player position if caller didn't supply it explicitly
  const fallbackMove = Math.max(0, basis.playerSpeedUnitsPerSec || 0) * safeDt;
  const prevPx = basis.prevPlayerPos
    ? basis.prevPlayerPos.x
    : basis.playerPos.x - basis.forward.x * fallbackMove;
  const prevPy = basis.prevPlayerPos
    ? basis.prevPlayerPos.y
    : basis.playerPos.y - basis.forward.y * fallbackMove;
  const prevPz = basis.prevPlayerPos
    ? basis.prevPlayerPos.z
    : basis.playerPos.z - basis.forward.z * fallbackMove;

  // Continuous 3D swept segment-sphere closest distance in player's relative frame
  const ax = prevMx - prevPx;
  const ay = prevMy - prevPy;
  const az = prevMz - prevPz;
  const bx = m.x - basis.playerPos.x;
  const by = m.y - basis.playerPos.y;
  const bz = m.z - basis.playerPos.z;

  const segX = bx - ax;
  const segY = by - ay;
  const segZ = bz - az;
  const segLenSq = segX * segX + segY * segY + segZ * segZ;
  const tClosest =
    segLenSq > 1e-8
      ? Math.max(0, Math.min(1, -(ax * segX + ay * segY + az * segZ) / segLenSq))
      : 1;
  const cx = ax + segX * tClosest;
  const cy = ay + segY * tClosest;
  const cz = az + segZ * tClosest;
  const minDistSq = cx * cx + cy * cy + cz * cz;

  // Solid rock face + full spacecraft wingspan collision radius (zero ghost pass-through!)
  const combinedR = m.radius * 1.02 + playerHitRadius;
  if (!playerInvulnerable && m.hitCooldown <= 0 && minDistSq <= combinedR * combinedR) {
    const impactPos = {
      x: prevMx + (m.x - prevMx) * tClosest,
      y: prevMy + (m.y - prevMy) * tClosest,
      z: prevMz + (m.z - prevMz) * tClosest,
    };
    const respawned = spawnFallingMeteorState(m.id, seedCounter, m.isHazard, basis, 0);
    Object.assign(m, respawned);
    m.hitCooldown = 0.65;
    return { collided: true, recycled: true, impactPos };
  }

  // Frustum-aware recycle: NEVER delete a hazard meteor mid-screen! Recycle hazards only once completely
  // past the bottom edge or behind the camera. Recycle ambient distant bolides cleanly once they reach
  // mid-distance (540u) so background sky meteors never crowd close-up in front of the player!
  const distSq = bx * bx + by * by + bz * bz;
  const alongForward = bx * basis.forward.x + by * basis.forward.y + bz * basis.forward.z;
  const alongUp = bx * basis.up.x + by * basis.up.y + bz * basis.up.z;
  const bottomRecycleY = -(Math.max(210, Math.max(0, alongForward) * 0.96 + 135));
  const behindRecycleZ = m.isHazard ? -120 : 540;
  const maxDistSq = 3400 * 3400;

  if (alongForward < behindRecycleZ || alongUp < bottomRecycleY || distSq > maxDistSq) {
    const respawned = spawnFallingMeteorState(m.id, seedCounter, m.isHazard, basis, 0);
    Object.assign(m, respawned);
    return { collided: false, recycled: true };
  }

  return { collided: false, recycled: false };
}

export interface FallingMeteorVisual {
  sim: FallingMeteorSim;
  root: THREE.Group;
  rockMesh: THREE.Mesh;
  shards: THREE.Mesh[];
  fireMat: THREE.ShaderMaterial;
  smokeMat: THREE.ShaderMaterial;
  sparksMat: THREE.ShaderMaterial;
}

export interface MeteorShowerRig {
  group: THREE.Group;
  meteors: FallingMeteorVisual[];
  update: (
    dt: number,
    basis: MeteorSpawnBasis,
    playerInvulnerable: boolean,
    onMeteorCollision: (impactPos: THREE.Vector3) => void
  ) => void;
  dispose: () => void;
}

/**
 * High-resolution angular craggy meteorite geometry (Icosahedron detail=4, 2562 verts):
 * Combines NASA-grade flat-bottomed concave impact craters with fractured angular cliff facets,
 * dramatic asymmetric boulder proportions, and crevice ambient occlusion — zero smooth balls!
 */
function createCraggyMeteorBoulderGeometry(seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 4);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const dir = new THREE.Vector3();

  const s1 = seed * 1.37 + 0.8;
  const s2 = seed * 2.13 + 2.1;
  const s3 = seed * 0.91 + 3.4;

  // 12 crisp Fibonacci-distributed concave impact craters (large basins + medium pits)
  const craters: Array<{ center: THREE.Vector3; rad: number; depth: number; rimHeight: number }> = [];
  for (let c = 0; c < 12; c++) {
    const y = 1 - ((c + 0.5) / 12) * 2;
    const ringR = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = c * 2.39996 + seed * 1.19 + (hash01(seed * 19 + c * 7) - 0.5) * 0.5;
    const center = new THREE.Vector3(Math.cos(theta) * ringR, y, Math.sin(theta) * ringR).normalize();
    const isLarge = c < 4;
    const rad = isLarge ? 0.34 + hash01(seed + c * 11) * 0.11 : 0.19 + hash01(seed + c * 23) * 0.09;
    const depth = isLarge ? 0.27 : 0.19;
    craters.push({ center, rad, depth, rimHeight: depth * 0.44 });
  }

  // 5 angular fracture planes that shear clean rocky cliffs into the silhouette
  const fracturePlanes: Array<{ normal: THREE.Vector3; cut: number }> = [];
  for (let f = 0; f < 5; f++) {
    const fx = hash01(seed * 41 + f * 13) * 2 - 1;
    const fy = hash01(seed * 59 + f * 17) * 2 - 1;
    const fz = hash01(seed * 73 + f * 29) * 2 - 1;
    const normal = new THREE.Vector3(fx, fy, fz).normalize();
    fracturePlanes.push({ normal, cut: 0.64 + hash01(seed * 89 + f * 31) * 0.24 });
  }

  // Pronounced asymmetric oblong/jagged space-boulder stretch
  const stretchX = 1.24 + Math.sin(s1 * 1.4) * 0.16;
  const stretchY = 0.74 + Math.cos(s2 * 1.2) * 0.10;
  const stretchZ = 1.02 + Math.sin(s3 * 1.5) * 0.14;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    dir.copy(v).normalize();

    const broad = Math.sin(dir.x * 2.5 + s1) * Math.cos(dir.y * 2.4 + s2) * Math.sin(dir.z * 2.6 + s3) * 0.22;
    const ridgeRaw = Math.sin(dir.x * 4.8 - s2) * Math.cos(dir.y * 4.6 + s3) * Math.sin(dir.z * 5.0 + s1);
    const ridge = (1 - Math.abs(ridgeRaw) * 2) * 0.16;
    const grit = Math.sin(dir.x * 10.5 - s2) * Math.sin(dir.y * 9.8 + s3) * Math.cos(dir.z * 10.1 + s1) * 0.04;

    let r = 1.0 + broad + ridge + grit;
    let craterShadow = 0;
    let rimBright = 0;

    // Carve fractured planar rock ledges so silhouette reads unmistakably as broken asteroid stone
    for (let f = 0; f < fracturePlanes.length; f++) {
      const fp = fracturePlanes[f];
      const proj = dir.dot(fp.normal);
      if (proj > fp.cut) {
        r -= (proj - fp.cut) * 0.62;
      }
    }

    // Carve deep flat-bottomed lunar impact craters with sharp raised ejecta rims
    for (let c = 0; c < craters.length; c++) {
      const cr = craters[c];
      const d = dir.distanceTo(cr.center);
      if (d < cr.rad) {
        const u = d / cr.rad;
        const bowl = Math.pow(Math.max(0, 1 - u * u), 1.35);
        r -= bowl * cr.depth;
        craterShadow = Math.max(craterShadow, bowl);
      } else if (d < cr.rad + 0.10) {
        const rimT = 1 - Math.abs(d - (cr.rad + 0.035)) / 0.065;
        if (rimT > 0) {
          r += rimT * cr.rimHeight;
          rimBright = Math.max(rimBright, rimT);
        }
      }
    }

    v.copy(dir).multiplyScalar(Math.max(0.50, r));
    v.x *= stretchX;
    v.y *= stretchY;
    v.z *= stretchZ;
    pos.setXYZ(i, v.x, v.y, v.z);

    // High-contrast sculptural AO: deep dark crater bowls + sunlit raised ridges & fractured edges
    const heightNorm = THREE.MathUtils.clamp((r - 0.56) / 0.68, 0, 1);
    const shade = THREE.MathUtils.clamp(
      0.72 + heightNorm * 0.36 - craterShadow * 0.42 + rimBright * 0.18 + Math.max(0, ridge) * 0.38,
      0.38,
      1.14
    );
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade * 0.99;
    colors[i * 3 + 2] = shade * 0.97;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Small angular fractured rock shard geometry trailing behind disintegrating hero bolides.
 */
function createJaggedShardGeometry(seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = 0.68 + hash01(seed * 31 + i * 17) * 0.62;
    v.multiplyScalar(n);
    v.x *= 1.38;
    v.y *= 0.68;
    pos.setXYZ(i, v.x, v.y, v.z);
    const shade = 0.58 + n * 0.35;
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade * 0.96;
    colors[i * 3 + 2] = shade * 0.92;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * 512px razor-thin thermal fracture emissive mask: 96% pure black so photographic sunlit stone & metal
 * dominate the rock face, with delicate glowing magma-orange stress cracks only along fracture seams.
 */
function createThermalCrackEmissiveMap(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const drawCrack = (seed: number, width: number, color: string, blurPx: number) => {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = color;
    ctx.shadowBlur = blurPx;
    ctx.beginPath();
    let px = hash01(seed * 23.1) * size;
    let py = hash01(seed * 41.3 + 2.7) * size;
    ctx.moveTo(px, py);
    for (let s = 0; s < 5; s++) {
      const ang = hash01(seed * 59.7 + s * 13.1) * Math.PI * 2;
      const len = 14 + hash01(seed * 73.3 + s * 19.7) * 34;
      px += Math.cos(ang) * len;
      py += Math.sin(ang) * len;
      ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  };

  for (let i = 0; i < 10; i++) {
    drawCrack(i + 3, 3.6, 'rgba(170, 32, 4, 0.45)', 5);
    drawCrack(i + 3, 1.5, 'rgba(255, 102, 16, 0.85)', 2);
    drawCrack(i + 3, 0.7, 'rgba(255, 224, 140, 0.90)', 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Shared GLSL noise chunk for domain-warped turbulent atmospheric re-entry fire & billowing ash smoke.
 */
const GLSL_NOISE_CHUNK = /* glsl */ `
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.52;
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = p * 2.07 + vec2(13.7, 7.3);
      a *= 0.5;
    }
    return v;
  }
`;

/**
 * Organic, ragged, domain-warped re-entry flame tongues (zero straight white laser needle!).
 * Each meteor passes its own `uSeed` so every fire wake curls with unique turbulence.
 */
function createFireWakeMaterial(seed: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uFade: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      uniform float uFade;
      varying vec2 vUv;
      ${GLSL_NOISE_CHUNK}

      void main() {
        // vUv.y = 0 behind boulder rim, 1 at tattered flame tips
        float y = vUv.y;
        float x = (vUv.x - 0.5) * 2.0;

        // Domain-warped high-turbulence noise so flames break into licking jagged tongues
        vec2 flowA = vec2(x * 2.5 + uSeed * 1.7, y * 4.4 - uTime * 3.8);
        float warp = fbm(flowA) - 0.5;
        float n1 = fbm(vec2((x + warp * 0.65) * 3.2 - uSeed * 0.9, y * 6.2 - uTime * 5.2));
        float n2 = fbm(vec2((x - warp * 0.45) * 6.4 + uSeed * 2.3, y * 11.0 - uTime * 7.4));

        // Aerodynamic flame wrap: flares wide around the boulder's heated shoulders (y=0.05..0.24)
        // so flames lick around the rock itself instead of perching like a narrow candle on top!
        float swell = mix(0.88, 1.08, smoothstep(0.0, 0.18, y)) * (1.0 - smoothstep(0.20, 1.0, y) * 0.74);
        float wobble = warp * (0.48 + y * 0.85);
        float radial = pow(clamp(1.0 - abs(x + wobble) / max(0.1, swell), 0.0, 1.0), 1.38);

        // Aggressive turbulent flame breakup so silhouette is jagged licking fire, never a smooth cone
        float flameMask = smoothstep(0.30 + y * 0.24, 0.84, n1 * 0.68 + n2 * 0.42 + (1.0 - y) * 0.30);
        float headFade = smoothstep(0.0, 0.09, y);
        float tailFade = pow(clamp(1.0 - y, 0.0, 1.0), 1.58);

        float intensity = radial * flameMask * headFade * tailFade;
        if (intensity <= 0.008) discard;

        // Rich cinema fire palette: deep molten crimson -> roaring fiery orange -> brief warm amber pocket
        float temp = clamp((1.0 - y * 1.4) * 0.70 + radial * 0.32 + (n2 - 0.5) * 0.34, 0.0, 1.0);
        vec3 crimson = vec3(0.56, 0.06, 0.01);
        vec3 deepOrange = vec3(0.96, 0.30, 0.04);
        vec3 brightAmber = vec3(1.0, 0.64, 0.16);
        vec3 hotGold = vec3(1.0, 0.84, 0.46);

        vec3 col = mix(crimson, deepOrange, smoothstep(0.04, 0.44, temp));
        col = mix(col, brightAmber, smoothstep(0.44, 0.78, temp));
        col = mix(col, hotGold, smoothstep(0.80, 0.99, temp));

        float alpha = clamp(intensity * 0.86 * uFade, 0.0, 0.82);
        gl_FragColor = vec4(col * (0.85 + temp * 0.28), alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
}

/**
 * Thick billowing dark charcoal-ash & volcanic soot smoke plume trailing 2x farther than the fire.
 * Under-lit with warm orange fire-bounce right behind the boulder, cooling into billowing grey-black clouds.
 */
function createSmokePlumeMaterial(seed: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uFade: { value: 1 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      uniform float uFade;
      varying vec2 vUv;
      ${GLSL_NOISE_CHUNK}

      void main() {
        float y = vUv.y;
        float x = (vUv.x - 0.5) * 2.0;

        vec2 pA = vec2(x * 1.9 + uSeed * 2.1, y * 4.2 - uTime * 2.2);
        float n1 = fbm(pA);
        float n2 = fbm(vec2((x + (n1 - 0.5) * 0.55) * 3.8 - uSeed * 1.3, y * 7.8 - uTime * 3.3));
        float swirl = (n1 - 0.5) * (0.42 + y * 0.78);

        // Expands naturally as vaporized rock dust & soot billows outward behind the bolide
        float widthEnv = mix(0.46, 0.98, smoothstep(0.0, 0.72, y));
        float radial = pow(clamp(1.0 - abs(x + swirl * 0.52) / max(0.12, widthEnv), 0.0, 1.0), 1.45);

        float headIn = smoothstep(0.05, 0.22, y);
        float tailOut = pow(clamp(1.0 - y, 0.0, 1.0), 1.05);
        float puffs = smoothstep(0.24, 0.76, n1 * 0.65 + n2 * 0.42);

        float alpha = radial * headIn * tailOut * puffs * 0.64 * uFade;
        if (alpha <= 0.006) discard;

        // Visible slate-charcoal volcanic smoke puffs with warm orange under-lighting near the flame zone
        float fireBounce = pow(clamp(1.0 - y * 2.1, 0.0, 1.0), 1.55) * (0.45 + 0.55 * n2);
        vec3 darkSoot = vec3(0.13, 0.125, 0.14);
        vec3 litAsh = vec3(0.28, 0.27, 0.29);
        vec3 warmGlow = vec3(0.68, 0.25, 0.07);

        vec3 baseAsh = mix(darkSoot, litAsh, smoothstep(0.35, 0.85, n2));
        vec3 col = mix(baseAsh, warmGlow, fireBounce * 0.78);

        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    side: THREE.DoubleSide,
  });
}

function createEmberSparksMaterial(seed: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed },
      uFade: { value: 1 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uSeed;
      attribute vec4 aSeed; // x: speed, y: phase, z: radialSpread, w: angle
      varying float vHeat;
      varying float vAlpha;

      void main() {
        float life = fract(aSeed.y + uSeed * 0.13 + uTime * aSeed.x);
        float y = 0.5 + life * 14.5;
        float spread = (0.45 + life * 2.15) * aSeed.z;
        float ang = aSeed.w + uSeed + life * 2.8;
        vec3 pos = vec3(cos(ang) * spread, y, sin(ang) * spread);

        vHeat = clamp(1.0 - life * 1.12, 0.0, 1.0);
        vAlpha = smoothstep(0.0, 0.07, life) * pow(1.0 - life, 1.3);

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = clamp((155.0 / max(12.0, -mv.z)) * (0.5 + vHeat * 0.85), 2.0, 10.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uFade;
      varying float vHeat;
      varying float vAlpha;

      void main() {
        vec2 d = gl_PointCoord - vec2(0.5);
        float r = length(d) * 2.0;
        if (r > 1.0) discard;
        float core = pow(1.0 - r, 2.0);
        vec3 col = mix(vec3(0.92, 0.22, 0.03), vec3(1.0, 0.84, 0.42), vHeat);
        gl_FragColor = vec4(col * 1.25, core * vAlpha * 0.92 * uFade);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });
}

function createCrossedTriPlaneGeometry(): THREE.BufferGeometry {
  // 3 planes intersecting at 0°, 60°, 120° along Y (0..1) so volumetric flame & smoke read cleanly from every angle
  const planes: THREE.PlaneGeometry[] = [];
  for (let i = 0; i < 3; i++) {
    const p = new THREE.PlaneGeometry(1.0, 1.0, 1, 1);
    p.translate(0, 0.5, 0);
    p.rotateY((i * Math.PI) / 3);
    planes.push(p);
  }
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertOffset = 0;
  for (const p of planes) {
    const pos = p.attributes.position;
    const uv = p.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      uvs.push(uv.getX(i), uv.getY(i));
    }
    const idx = p.index!;
    for (let i = 0; i < idx.count; i++) {
      indices.push(idx.getX(i) + vertOffset);
    }
    vertOffset += pos.count;
    p.dispose();
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}

function createEmberSparksGeometry(count = 26): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    seeds[i * 4] = 0.5 + hash01(i * 13.7 + 1.1) * 0.65; // speed
    seeds[i * 4 + 1] = hash01(i * 29.3 + 4.7); // phase
    seeds[i * 4 + 2] = 0.45 + hash01(i * 41.9 + 8.3) * 1.15; // spread
    seeds[i * 4 + 3] = hash01(i * 59.1 + 2.5) * Math.PI * 2; // angle
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 8, 0), 22);
  return geo;
}

function createSoftHeatHaloTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const cx = size * 0.5;
  const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
  g.addColorStop(0.0, 'rgba(255, 130, 32, 0.58)');
  g.addColorStop(0.32, 'rgba(245, 78, 12, 0.26)');
  g.addColorStop(0.68, 'rgba(160, 28, 4, 0.07)');
  g.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the Map 4 ("Selena Rift") Photorealistic 3D Falling Meteor Shower:
 * - 4 ultra-detailed angular cratered meteorite boulder geometries (Icosahedron detail=4, 12 deep craters + fractured cliff planes)
 * - Paired NASA Lunar Crater stone & Forged Iron-Nickel Graphite PBR textures + razor-thin thermal fracture cracks
 * - Zero smooth outer sphere shell — the raw jagged sunlit boulder silhouette stays 100% exposed!
 * - Trailing tumbling fractured rock shards detaching behind each hero bolide
 * - Per-meteor unique domain-warped GLSL tattered fire tongues hugging the boulder + thick dark billowing smoke + sparks
 */
export function createMeteorShowerRig(
  basis: MeteorSpawnBasis,
  hazardCount = 5,
  ambientCount = 2
): MeteorShowerRig {
  const group = new THREE.Group();
  group.name = 'lunar-meteor-shower';

  const ownedTextures: THREE.Texture[] = [];
  const registerTex = (t: THREE.Texture) => {
    ownedTextures.push(t);
    return t;
  };

  // 4 ultra-detailed angular cratered boulder meshes + 2 jagged trailing shard meshes
  const rockGeos = [0, 1, 2, 3].map((k) => createCraggyMeteorBoulderGeometry(409 + k * 23));
  const shardGeos = [0, 1].map((k) => createJaggedShardGeometry(71 + k * 19));

  // Real photographic NASA Lunar Crater rock + Forged Iron-Nickel Graphite maps (matching Map 4's hero asteroids!)
  const lunarTex = typeof document !== 'undefined' ? createLunarCraterTextures(registerTex) : null;
  const graphiteTex = typeof document !== 'undefined' ? createGraphiteMetalMeteoriteTextures(registerTex) : null;
  const crackTex = createThermalCrackEmissiveMap();
  if (crackTex) ownedTextures.push(crackTex);

  // Scorched sunlit lunar silicate boulder material (crisp crater detail + subtle molten fracture seams)
  const lunarRockMat = new THREE.MeshStandardMaterial({
    color: 0xc9c4be,
    map: lunarTex?.albedoTex ?? null,
    bumpMap: lunarTex?.bumpTex ?? null,
    bumpScale: 3.1,
    roughnessMap: lunarTex?.roughnessTex ?? null,
    roughness: 0.94,
    metalness: 0.06,
    emissive: new THREE.Color(0xff5a12),
    emissiveMap: crackTex,
    emissiveIntensity: 1.45,
    vertexColors: true,
  });

  // Forged dark iron-nickel metallic chondrite material (catches crisp lunar rim highlights!)
  const ironRockMat = new THREE.MeshStandardMaterial({
    color: 0xaab4c2,
    map: graphiteTex?.albedoTex ?? null,
    bumpMap: graphiteTex?.bumpTex ?? null,
    bumpScale: 2.85,
    roughnessMap: graphiteTex?.roughnessTex ?? null,
    roughness: 0.92,
    metalnessMap: graphiteTex?.metalnessTex ?? null,
    metalness: 0.86,
    envMapIntensity: 1.9,
    emissive: new THREE.Color(0xff6218),
    emissiveMap: crackTex,
    emissiveIntensity: 1.55,
    vertexColors: true,
  });

  const wakeGeo = createCrossedTriPlaneGeometry();
  const sparksGeo = createEmberSparksGeometry(28);
  const heatHaloTex = createSoftHeatHaloTexture();
  if (heatHaloTex) ownedTextures.push(heatHaloTex);
  const heatHaloMat = new THREE.SpriteMaterial({
    map: heatHaloTex,
    color: 0xff7020,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
  });

  const meteors: FallingMeteorVisual[] = [];
  const total = hazardCount + ambientCount;
  let seedCounter = 101;
  let elapsedTime = 0;
  const tmpBackDir = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);
  const tmpQuat = new THREE.Quaternion();
  const tmpImpact = new THREE.Vector3();

  for (let i = 0; i < total; i++) {
    const isHazard = i < hazardCount;
    const stagger = isHazard ? i / Math.max(1, hazardCount) : (i - hazardCount) / Math.max(1, ambientCount);
    const sim = spawnFallingMeteorState(i, seedCounter++, isHazard, basis, stagger);

    const root = new THREE.Group();
    root.name = isHazard ? `falling-meteor-hazard-${i}` : `falling-meteor-sky-${i}`;

    const boulderMat = i % 3 === 1 ? ironRockMat : lunarRockMat;

    // 1. Fully exposed craggy sculpted cratered boulder (zero smooth sphere shell covering the rock!)
    const rockMesh = new THREE.Mesh(rockGeos[i % rockGeos.length], boulderMat);
    rockMesh.scale.setScalar(sim.radius);
    root.add(rockMesh);

    // 2. Soft atmospheric fire-bounce glow sprite (bathes the jagged silhouette in warm orange heat with ZERO hard edge!)
    const heatHalo = new THREE.Sprite(heatHaloMat);
    heatHalo.scale.setScalar(sim.radius * 3.8);
    heatHalo.position.set(0, sim.radius * 0.25, 0);
    heatHalo.renderOrder = 1;
    root.add(heatHalo);

    // 3. Detached jagged rock shards tumbling closely behind hero boulders
    const shards: THREE.Mesh[] = [];
    const shardCount = isHazard ? 3 : 2;
    for (let s = 0; s < shardCount; s++) {
      const shard = new THREE.Mesh(shardGeos[(i + s) % shardGeos.length], boulderMat);
      const sScale = sim.radius * (0.15 + hash01(i * 19 + s * 37) * 0.14);
      const ang = (s / shardCount) * Math.PI * 2 + hash01(i * 13 + s * 7) * 1.4;
      const radialOff = sim.radius * (0.78 + hash01(i * 29 + s * 11) * 0.62);
      const backOff = sim.radius * (1.65 + s * 1.2 + hash01(i * 43 + s * 17) * 0.85);
      shard.scale.setScalar(sScale);
      shard.position.set(Math.cos(ang) * radialOff, backOff, Math.sin(ang) * radialOff);
      shard.rotation.set(s * 1.1, i * 0.8, s * 0.6);
      root.add(shard);
      shards.push(shard);
    }

    // 4. Per-meteor unique billowing dark charcoal smoke & ash trail (sleeker so visibility stays crystal clear!)
    const smokeMat = createSmokePlumeMaterial(sim.shaderSeed);
    const smokePlume = new THREE.Mesh(wakeGeo, smokeMat);
    smokePlume.scale.set(sim.radius * 4.2, sim.radius * (isHazard ? 18.0 : 26.0), sim.radius * 4.2);
    smokePlume.position.y = sim.radius * 0.55;
    smokePlume.frustumCulled = false;
    smokePlume.renderOrder = 1;
    root.add(smokePlume);

    // 5. Per-meteor unique tattered re-entry fire tongues hugging the boulder without blinding the corridor
    const fireMat = createFireWakeMaterial(sim.shaderSeed);
    const fireWake = new THREE.Mesh(wakeGeo, fireMat);
    fireWake.scale.set(sim.radius * 3.1, sim.radius * (isHazard ? 10.5 : 17.5), sim.radius * 3.1);
    fireWake.position.y = -sim.radius * 0.38;
    fireWake.frustumCulled = false;
    fireWake.renderOrder = 2;
    root.add(fireWake);

    // 6. Scattered glowing ablation sparks drifting into the smoke wake
    const sparksMat = createEmberSparksMaterial(sim.shaderSeed);
    const sparks = new THREE.Points(sparksGeo, sparksMat);
    sparks.scale.setScalar(sim.radius * 0.92);
    sparks.frustumCulled = false;
    sparks.renderOrder = 3;
    root.add(sparks);

    root.position.set(sim.x, sim.y, sim.z);
    tmpBackDir.set(-sim.vx, -sim.vy, -sim.vz).normalize();
    tmpQuat.setFromUnitVectors(upAxis, tmpBackDir);
    root.quaternion.copy(tmpQuat);

    group.add(root);
    meteors.push({ sim, root, rockMesh, shards, fireMat, smokeMat, sparksMat });
  }

  let hasPrevPlayerPos = false;
  const lastPlayerPos = { x: basis.playerPos.x, y: basis.playerPos.y, z: basis.playerPos.z };
  const stepBasis: MeteorSpawnBasis = {
    playerPos: { x: basis.playerPos.x, y: basis.playerPos.y, z: basis.playerPos.z },
    prevPlayerPos: { x: basis.playerPos.x, y: basis.playerPos.y, z: basis.playerPos.z },
    forward: { x: basis.forward.x, y: basis.forward.y, z: basis.forward.z },
    right: { x: basis.right.x, y: basis.right.y, z: basis.right.z },
    up: { x: basis.up.x, y: basis.up.y, z: basis.up.z },
    playerSpeedUnitsPerSec: basis.playerSpeedUnitsPerSec,
  };

  return {
    group,
    meteors,
    update: (dt, nextBasis, playerInvulnerable, onMeteorCollision) => {
      const safeDt = Math.max(0, Math.min(0.1, dt));
      elapsedTime += safeDt;

      stepBasis.playerPos.x = nextBasis.playerPos.x;
      stepBasis.playerPos.y = nextBasis.playerPos.y;
      stepBasis.playerPos.z = nextBasis.playerPos.z;
      if (nextBasis.prevPlayerPos) {
        stepBasis.prevPlayerPos!.x = nextBasis.prevPlayerPos.x;
        stepBasis.prevPlayerPos!.y = nextBasis.prevPlayerPos.y;
        stepBasis.prevPlayerPos!.z = nextBasis.prevPlayerPos.z;
      } else if (hasPrevPlayerPos) {
        stepBasis.prevPlayerPos!.x = lastPlayerPos.x;
        stepBasis.prevPlayerPos!.y = lastPlayerPos.y;
        stepBasis.prevPlayerPos!.z = lastPlayerPos.z;
      } else {
        const backDist = Math.max(0, nextBasis.playerSpeedUnitsPerSec || 0) * safeDt;
        stepBasis.prevPlayerPos!.x = nextBasis.playerPos.x - nextBasis.forward.x * backDist;
        stepBasis.prevPlayerPos!.y = nextBasis.playerPos.y - nextBasis.forward.y * backDist;
        stepBasis.prevPlayerPos!.z = nextBasis.playerPos.z - nextBasis.forward.z * backDist;
      }
      stepBasis.forward.x = nextBasis.forward.x;
      stepBasis.forward.y = nextBasis.forward.y;
      stepBasis.forward.z = nextBasis.forward.z;
      stepBasis.right.x = nextBasis.right.x;
      stepBasis.right.y = nextBasis.right.y;
      stepBasis.right.z = nextBasis.right.z;
      stepBasis.up.x = nextBasis.up.x;
      stepBasis.up.y = nextBasis.up.y;
      stepBasis.up.z = nextBasis.up.z;
      stepBasis.playerSpeedUnitsPerSec = nextBasis.playerSpeedUnitsPerSec;

      lastPlayerPos.x = nextBasis.playerPos.x;
      lastPlayerPos.y = nextBasis.playerPos.y;
      lastPlayerPos.z = nextBasis.playerPos.z;
      hasPrevPlayerPos = true;

      for (const m of meteors) {
        m.fireMat.uniforms.uTime.value = elapsedTime;
        m.smokeMat.uniforms.uTime.value = elapsedTime;
        m.sparksMat.uniforms.uTime.value = elapsedTime;

        const preX = m.sim.x;
        const preY = m.sim.y;
        const preZ = m.sim.z;
        const res = stepFallingMeteorSim(
          m.sim,
          safeDt,
          stepBasis,
          seedCounter++,
          4.6,
          playerInvulnerable
        );
        const fadeIn = Math.min(1, m.sim.fadeAge / 0.65);
        // Smoothly dissolve ambient distant bolides before they ever come near the camera (780u -> 540u)
        const relX = m.sim.x - stepBasis.playerPos.x;
        const relY = m.sim.y - stepBasis.playerPos.y;
        const relZ = m.sim.z - stepBasis.playerPos.z;
        const fwdDist = relX * stepBasis.forward.x + relY * stepBasis.forward.y + relZ * stepBasis.forward.z;
        const ambientFadeOut = m.sim.isHazard
          ? 1
          : Math.max(0, Math.min(1, (fwdDist - 540) / 240));
        const fade = fadeIn * ambientFadeOut;
        m.fireMat.uniforms.uFade.value = fade;
        m.smokeMat.uniforms.uFade.value = fade;
        m.sparksMat.uniforms.uFade.value = fade;
        // Scale distant ambient bolide down gently as it fades so rock never pops or rushes into close-up
        m.root.scale.setScalar(m.sim.isHazard ? 1 : 0.2 + 0.8 * fade);
        if (res.collided) {
          const hit = res.impactPos;
          tmpImpact.set(hit ? hit.x : preX, hit ? hit.y : preY, hit ? hit.z : preZ);
          onMeteorCollision(tmpImpact);
        }
        m.root.position.set(m.sim.x, m.sim.y, m.sim.z);
        tmpBackDir.set(-m.sim.vx, -m.sim.vy, -m.sim.vz);
        if (tmpBackDir.lengthSq() > 1e-4) {
          tmpBackDir.normalize();
          tmpQuat.setFromUnitVectors(upAxis, tmpBackDir);
          m.root.quaternion.copy(tmpQuat);
        }
        m.rockMesh.rotation.x += m.sim.spinX * safeDt;
        m.rockMesh.rotation.y += m.sim.spinY * safeDt;
        m.rockMesh.rotation.z += m.sim.spinZ * safeDt;
        for (let s = 0; s < m.shards.length; s++) {
          const sh = m.shards[s];
          sh.rotation.x += (m.sim.spinX * 1.8 + 0.9 + s * 0.4) * safeDt;
          sh.rotation.y += (m.sim.spinY * 1.8 - 0.7 - s * 0.3) * safeDt;
        }
      }
    },
    dispose: () => {
      for (const g of rockGeos) g.dispose();
      for (const g of shardGeos) g.dispose();
      lunarRockMat.dispose();
      ironRockMat.dispose();
      heatHaloMat.dispose();
      wakeGeo.dispose();
      sparksGeo.dispose();
      for (const m of meteors) {
        m.fireMat.dispose();
        m.smokeMat.dispose();
        m.sparksMat.dispose();
      }
      for (const t of ownedTextures) t.dispose();
    },
  };
}
