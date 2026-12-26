import * as THREE from 'three';
import { MapDef } from './airCatalog';
import { buildSpaceEnvironment, getSpaceWorldProfile } from './spaceEnvironment';
import { computeMapMissilePickupCount } from './airEconomy';
import {
  buildMapEncounterSpecs,
  getMapSurfaceDangerKind,
} from './courseEncounters';
import {
  getMapDifficultyProfile,
  ObstacleLogicSpec,
} from './obstaclePhysics';

export type MissilePickupChallengeKind = 'high_climb' | 'low_dive' | 'tunnel_risk';

export interface RingGateNode {
  index: number;
  t: number;
  center: THREE.Vector3;
  radius: number;
  group: THREE.Group;
  innerMesh: THREE.Object3D;
  glowSprite?: THREE.Sprite;
  passed: boolean;
  kind?: 'coin' | 'missile';
  challengeKind?: MissilePickupChallengeKind;
}

export interface ObstacleNode {
  spec: ObstacleLogicSpec;
  group: THREE.Group;
  basePos: THREE.Vector3;
  rightVec: THREE.Vector3;
  upVec: THREE.Vector3;
  spinPivots: THREE.Object3D[];
  doorLeft?: THREE.Object3D;
  doorRight?: THREE.Object3D;
  doorBaseHalfGap?: number;
  bonusVisual?: THREE.Object3D;
}

export interface AnimatedArrowNode {
  obj: THREE.Object3D;
  mat: THREE.MeshBasicMaterial;
  axis: 'x' | 'y' | 'z';
  dir: number;
  basePos: number;
  phase: number;
  baseOpacity: number;
}

export interface TurretNode {
  t: number;
  pos: THREE.Vector3;
  cooldown: number;
  beaconMat: THREE.MeshBasicMaterial;
}

export interface MilitaryBlastEvent {
  t: number;
  pos: THREE.Vector3;
  kind: 'explosion' | 'rocket';
  triggered: boolean;
}

export interface WorldTextures {
  skyCanyon: THREE.Texture | null;
  skySunset: THREE.Texture | null;
  skyDramatic: THREE.Texture | null;
  skyAurora: THREE.Texture | null;
  skyVolcano: THREE.Texture | null;
  skyOrbital: THREE.Texture | null;
  canyonRock: THREE.Texture | null;
  alpineRock: THREE.Texture | null;
  volcanoBasalt: THREE.Texture | null;
  glacierIce: THREE.Texture | null;
  desertSandstone: THREE.Texture | null;
  metalAirbase: THREE.Texture | null;
  cityFacade: THREE.Texture | null;
  oceanWaves: THREE.Texture | null;
  timberLog: THREE.Texture | null;
  africanMonument: THREE.Texture | null;
  obsMagma: THREE.Texture | null;
  obsCyber: THREE.Texture | null;
  obsCryo: THREE.Texture | null;
  obsOrbital: THREE.Texture | null;
  obsStorm: THREE.Texture | null;
  obsCanyonBronze: THREE.Texture | null;
  obsFuturistic: THREE.Texture | null;
  obsSolarBronze: THREE.Texture | null;
  obsHydroSteel: THREE.Texture | null;
  obsPagodaGold: THREE.Texture | null;
  earthOrbit: THREE.Texture | null;
  satelliteSolarGold: THREE.Texture | null;
  volcanoCaldera: THREE.Texture | null;
  orbitalGateHull: THREE.Texture | null;
  pagodaGateWrap: THREE.Texture | null;
  bumpTex: THREE.Texture;
}

export interface BuiltWorld {
  spline: THREE.CatmullRomCurve3;
  splineLength: number;
  gates: RingGateNode[];
  obstacles: ObstacleNode[];
  animatedArrows: AnimatedArrowNode[];
  turrets: TurretNode[];
  militaryBlastEvents: MilitaryBlastEvent[];
  startLights: THREE.MeshBasicMaterial[];
  skyMesh: THREE.Mesh;
  waterTex: THREE.Texture | null;
  ambientParticles: THREE.Points | null;
  seaSurfaceMesh?: THREE.Mesh;
}

const WORLD_UP = new THREE.Vector3(0, 1, 0);

function makeSeededRand(seed: number): () => number {
  let s = seed * 16807 + 137;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s & 0xfffffff) / 0xfffffff;
  };
}

function makeTiledTexture(
  src: THREE.Texture | null,
  repX: number,
  repY: number
): THREE.Texture | null {
  if (!src) return null;
  const t = src.clone();
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.needsUpdate = true;
  return t;
}

function sculptCraggyGeometry(
  geo: THREE.BufferGeometry,
  seed: number,
  amp: number
): THREE.BufferGeometry {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n1 = Math.sin(x * 0.24 + y * 0.17 + seed) * Math.cos(z * 0.22 - seed * 0.7);
    const n2 = Math.sin(y * 0.45 + seed * 1.9) * 0.45;
    const f = 1 + (n1 + n2) * amp;
    pos.setXYZ(i, x * f, y, z * f);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a continuous spline-following 3D landscape mesh (no pointy cones poking out of water!).
 * Produces authentic U-shaped red-rock canyons (Map 1), alpine pine-to-snow valleys (Map 3),
 * sheer aurora glacial fjords (Map 4), rolling Sahara sand dunes (Map 6), and dark volcanic basalt
 * caldera walls cradling a magma canyon (Map 9).
 */
function buildContinuousTerrainMesh(
  spline: THREE.CatmullRomCurve3,
  map: MapDef
): { geometry: THREE.BufferGeometry; useVertexColors: boolean } {
  const segZ = 144;
  const segX = 42;
  const halfWidth = map.theme === 'glacier' ? 400 : 480;
  const vertCount = (segZ + 1) * (segX + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  const indices: number[] = [];

  const tmp = new THREE.Color();
  const cValleyDark = new THREE.Color(0x1f4729);
  const cValleyBright = new THREE.Color(0x3f7842);
  const cGranite = new THREE.Color(0x5e6770);
  const cSnow = new THREE.Color(0xf1f7fe);

  const cCanyonFloor = new THREE.Color(0xb1552b);
  const cCanyonMid = new THREE.Color(0xd77647);
  const cCanyonRim = new THREE.Color(0xf0a66c);

  const cGlacierBase = new THREE.Color(0x28698a);
  const cGlacierIce = new THREE.Color(0x9be2f7);
  const cGlacierRim = new THREE.Color(0xeaf9ff);

  const cSaharaDeep = new THREE.Color(0xc2813b);
  const cSaharaCrest = new THREE.Color(0xf4c47a);

  const cBasaltFloor = new THREE.Color(0x231717);
  const cBasaltCliff = new THREE.Color(0x452f2f);
  const cCalderaEmber = new THREE.Color(0x7c2d17);

  const tmpPt = new THREE.Vector3();
  const prevPt = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();
  let arcDist = 0;

  for (let iz = 0; iz <= segZ; iz++) {
    const rawT = iz / segZ;
    const clampedT = Math.max(0, Math.min(1, rawT));
    spline.getPointAt(clampedT, tmpPt);
    if (iz > 0) arcDist += tmpPt.distanceTo(prevPt);
    prevPt.copy(tmpPt);
    spline.getTangentAt(clampedT, tmpTan).normalize();
    tmpRight.crossVectors(tmpTan, WORLD_UP).normalize();

    // Smooth wide amphitheater opening around Hangar / Start gantry so backdrop feels expansive and scenic
    const startEase = Math.max(0, 1 - iz / 26);
    const extraZ =
      rawT < 0 ? rawT * 460 : rawT > 1 ? (rawT - 1) * 460 : 0;
    const cx = tmpPt.x + tmpTan.x * extraZ;
    const cz = tmpPt.z + tmpTan.z * extraZ;
    const pathY = tmpPt.y;

    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX; // 0..1
      const sNorm = u * 2 - 1; // -1..+1
      const lat = sNorm * halfWidth;
      const absLat = Math.abs(lat);

      const wx = cx + tmpRight.x * lat;
      const wz = cz + tmpRight.z * lat;

      const ridge1 = Math.abs(Math.sin(wz * 0.0044 + wx * 0.0031 + map.index));
      const ridge2 = Math.abs(Math.cos(wz * 0.0105 - wx * 0.0078 + map.index * 1.7));
      const strata = Math.sin(wz * 0.018 + wx * 0.012) * 3.5;
      const roll = Math.sin(wz * 0.006 + sNorm * 4.5) * Math.cos(wx * 0.005);

      let y = 0;

      if (map.theme === 'canyon') {
        const startWide = 64 + startEase * 112;
        const tRim = Math.max(0, (absLat - startWide) / 165);
        const mesaStep = Math.floor(Math.min(4.2, tRim * 3.8)) * 30 + ((tRim * 3.8) % 1) * 14;
        const cliff = (Math.pow(Math.min(1.4, tRim), 1.25) * 156 + mesaStep * 0.54) * (1 - startEase * 0.76);
        const riverCut = absLat < 18 ? -2.4 : 0;
        y = 16 + riverCut + roll * 4 + cliff + (absLat > startWide ? (ridge1 * 48 + strata) * (1 - startEase * 0.72) : 2);
        const hNorm = Math.max(0, Math.min(1, (y - 14) / 210));
        if (hNorm < 0.35) tmp.copy(cCanyonFloor).lerp(cCanyonMid, hNorm / 0.35);
        else tmp.copy(cCanyonMid).lerp(cCanyonRim, (hNorm - 0.35) / 0.65);
      } else if (map.theme === 'forest') {
        const valleyFloor = 16 + Math.sin(wz * 0.0028) * 8.5 + (absLat > 26 ? 4 : -2);
        const tSlope = Math.max(0, (absLat - (48 + startEase * 24)) / 215);
        const alpineRidge =
          Math.pow(tSlope, 1.25) * 242 +
          Math.pow(tSlope, 0.8) * (ridge1 * 96 + ridge2 * 48);
        y = valleyFloor + alpineRidge;
        const hNorm = Math.max(0, Math.min(1, (y - 12) / 295));
        const snowLine = 0.54 + Math.sin(wz * 0.005 + wx * 0.004) * 0.07;
        if (hNorm < 0.34) tmp.copy(cValleyDark).lerp(cValleyBright, hNorm / 0.34);
        else if (hNorm < snowLine)
          tmp.copy(cValleyBright).lerp(cGranite, (hNorm - 0.34) / Math.max(0.08, snowLine - 0.34));
        else tmp.copy(cGranite).lerp(cSnow, Math.min(1, (hNorm - snowLine) / 0.16));
      } else if (map.theme === 'glacier') {
        const startWide = 56 + startEase * 38;
        const tWall = Math.max(0, (absLat - startWide) / 114);
        const steppedIce = Math.pow(Math.min(1.42, tWall), 0.78) * 222 + (absLat > startWide ? ridge1 * 64 + strata : 2);
        y = 14 + steppedIce + Math.sin(wz * 0.008) * 3;
        const hNorm = Math.max(0, Math.min(1, (y - 12) / 250));
        if (hNorm < 0.45) tmp.copy(cGlacierBase).lerp(cGlacierIce, hNorm / 0.45);
        else tmp.copy(cGlacierIce).lerp(cGlacierRim, (hNorm - 0.45) / 0.55);
      } else if (map.theme === 'desert') {
        const duneWave = Math.abs(Math.sin(wz * 0.0055 + wx * 0.0038)) * 32;
        const duneShelf = Math.max(0, (absLat - 50) / 255) * 92;
        y = 14 + duneWave + duneShelf + roll * 10;
        const hNorm = Math.max(0, Math.min(1, (y - 14) / 100));
        tmp.copy(cSaharaDeep).lerp(cSaharaCrest, hNorm);
      } else {
        const meander = Math.sin(wz * 0.0035) * 24;
        const distFromMagmaRiver = Math.abs(lat - meander);
        const riverDip = distFromMagmaRiver < 34 ? -10 : 0;
        const tWall = Math.max(0, (absLat - (44 + startEase * 24)) / 172);
        const calderaWall =
          Math.pow(tWall, 1.08) * 204 + (absLat > 44 ? ridge1 * 78 + ridge2 * 38 : 0);
        y = 20 + riverDip + calderaWall + roll * 4;
        const hNorm = Math.max(0, Math.min(1, (y - 14) / 220));
        if (hNorm < 0.25) tmp.copy(cCalderaEmber).lerp(cBasaltFloor, hNorm / 0.25);
        else tmp.copy(cBasaltFloor).lerp(cBasaltCliff, (hNorm - 0.25) / 0.75);
      }

      // Clamp floor clearance comfortably under waypoints
      y = Math.min(y, pathY + (absLat < 64 ? -24 : 265));

      const idx = iz * (segX + 1) + ix;
      positions[idx * 3] = wx;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = wz;

      // World-scale horizontal strata UV mapping so canyon layers read smoothly across slopes
      uvs[idx * 2] = (lat * 0.55 + arcDist * 0.22) / 132;
      uvs[idx * 2 + 1] = (arcDist + y * 0.42) / 132;

      colors[idx * 3] = tmp.r;
      colors[idx * 3 + 1] = tmp.g;
      colors[idx * 3 + 2] = tmp.b;
    }
  }

  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * (segX + 1) + ix;
      const b = a + 1;
      const c = a + (segX + 1);
      const d = c + 1;
      // Winding (b-a) x (c-a) faces +Y upward because course advances toward -Z!
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return { geometry: geo, useVertexColors: true };
}

function createCheckeredBannerTexture(label: string, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 512, 128);

  const sq = 24;
  for (let x = 0; x < 512; x += sq) {
    ctx.fillStyle = (x / sq) % 2 === 0 ? '#f8fafc' : '#111827';
    ctx.fillRect(x, 0, sq, 20);
    ctx.fillStyle = (x / sq) % 2 === 1 ? '#f8fafc' : '#111827';
    ctx.fillRect(x, 108, sq, 20);
  }

  ctx.fillStyle = accentHex;
  ctx.font = '800 56px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 256, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWarningBannerTexture(text: string, bgHex: string, fgHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 160);

  // Diagonal hazard border stripes top & bottom
  ctx.fillStyle = fgHex;
  for (let x = -40; x < 560; x += 48) {
    ctx.fillRect(x, 0, 24, 18);
    ctx.fillRect(x + 24, 142, 24, 18);
  }

  ctx.fillStyle = fgHex;
  ctx.font = '900 54px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 82);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createEasternLacquerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // Rich crimson-vermilion Eastern lacquer base
  ctx.fillStyle = '#7c161c';
  ctx.fillRect(0, 0, 256, 256);

  // Gold horizontal pagoda band & ornamental fretwork grid
  ctx.strokeStyle = '#e8b349';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.strokeRect(32, 32, 192, 192);

  ctx.lineWidth = 4;
  for (let i = 64; i <= 192; i += 64) {
    ctx.beginPath();
    ctx.moveTo(32, i);
    ctx.lineTo(224, i);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i, 32);
    ctx.lineTo(i, 224);
    ctx.stroke();
  }

  // Warm lantern glow panels
  ctx.fillStyle = '#fbbf24';
  for (const gx of [52, 116, 180]) {
    for (const gy of [52, 116, 180]) {
      ctx.fillRect(gx, gy, 24, 24);
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createSingleRunwayStripTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#333942';
  ctx.fillRect(0, 0, 512, 512);

  // Concrete slab expansion joints
  ctx.strokeStyle = '#252a32';
  ctx.lineWidth = 3;
  for (let y = 0; y < 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 64; x < 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  // Yellow shoulder lines & dashed white runway centerline
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(22, 0, 10, 512);
  ctx.fillRect(480, 0, 10, 512);

  ctx.fillStyle = '#f1f5f9';
  for (let y = 20; y < 512; y += 72) {
    ctx.fillRect(249, y, 14, 42);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 55);
  return tex;
}

function createFlysCoinEmblemTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 112, 14, 128, 128, 126);
  grad.addColorStop(0, '#fff7cc');
  grad.addColorStop(0.55, '#f5c249');
  grad.addColorStop(1, '#b87914');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 106, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#fef3c7';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#471e05';
  ctx.font = '900 128px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('F', 128, 134);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Rich seamless 512x512 alpine meadow, mossy slate rock strata, and pine needle ground texture
 * for Map 3 (Alpine Forest) so slopes have crisp high-detail surface texture alongside vertex colors!
 */
function createAlpineForestTerrainTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#cad8cc';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal geological rock & meadow strata
  for (let y = 0; y < 512; y += 6) {
    const shade = 186 + Math.round(Math.sin(y * 0.085) * 24 + Math.cos(y * 0.21) * 14);
    ctx.fillStyle = `rgba(${shade - 12}, ${shade}, ${shade - 8}, 0.28)`;
    ctx.fillRect(0, y, 512, 6);
  }

  // Organic pine-needle / moss & weathered granite speckles wrapped seamlessly
  let s = 9187;
  const nextRand = () => {
    s = (s * 48271) % 2147483647;
    return (s & 0xfffffff) / 0xfffffff;
  };
  for (let i = 0; i < 420; i++) {
    const x = nextRand() * 512;
    const y = nextRand() * 512;
    const r = 4 + nextRand() * 16;
    const dark = i % 3 === 0;
    const moss = i % 3 === 1;
    const col = dark
      ? 'rgba(54, 78, 58, 0.22)'
      : moss
      ? 'rgba(88, 128, 86, 0.24)'
      : 'rgba(232, 240, 236, 0.20)';
    for (const ox of [-512, 0, 512]) {
      for (const oy of [-512, 0, 512]) {
        const px = x + ox;
        const py = y + oy;
        if (px + r < 0 || px - r > 512 || py + r < 0 || py - r > 512) continue;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Sharp granite fracture seams
  ctx.strokeStyle = 'rgba(44, 58, 52, 0.22)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 28; i++) {
    const y0 = nextRand() * 512;
    ctx.beginPath();
    ctx.moveTo(0, y0);
    ctx.bezierCurveTo(170, y0 + (nextRand() - 0.5) * 34, 340, y0 + (nextRand() - 0.5) * 34, 512, y0);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.2, 3.2);
  return tex;
}

function createStartFinishGantry(
  pos: THREE.Vector3,
  tangent: THREE.Vector3,
  isFinish: boolean,
  accentHex: number,
  orbitalTexture: THREE.Texture | null,
  bumpTexture: THREE.Texture,
  lang: 'ru' | 'en' = 'ru'
): { group: THREE.Group; lights: THREE.MeshBasicMaterial[] } {
  const group = new THREE.Group();
  group.position.copy(pos);
  group.lookAt(pos.clone().add(tangent));
  group.name = isFinish ? 'orbital-finish-gate' : 'orbital-start-gate';

  const lights: THREE.MeshBasicMaterial[] = [];
  const hull = new THREE.MeshPhysicalMaterial({
    color: 0x6c88a8,
    map: orbitalTexture,
    bumpMap: bumpTexture,
    bumpScale: 0.12,
    metalness: 0.62,
    roughness: 0.24,
    clearcoat: 0.75,
    clearcoatRoughness: 0.18,
    emissive: 0x162b47,
    emissiveIntensity: 0.25,
  });
  const titanium = new THREE.MeshStandardMaterial({
    color: 0x9ab0c7,
    map: orbitalTexture,
    bumpMap: bumpTexture,
    bumpScale: 0.07,
    metalness: 0.6,
    roughness: 0.24,
  });
  const accent = new THREE.MeshBasicMaterial({ color: accentHex, toneMapped: false });
  const warm = new THREE.MeshBasicMaterial({ color: isFinish ? 0xff8a54 : 0x6cecff, toneMapped: false });

  // Open twin vertical orbital pylons (NO arches or enclosing rings!) with luminous guide beacons.
  for (const side of [-1, 1]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(5.2, 68, 5.2), hull);
    pylon.position.set(side * 38, 6, 0);
    group.add(pylon);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.1, 62, 1.4), accent);
    rail.position.set(side * 34.8, 6, 2.2);
    group.add(rail);

    const rearRail = rail.clone();
    rearRail.position.z = -2.2;
    group.add(rearRail);

    for (let k = -2; k <= 2; k++) {
      const chevron = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.1, 1.4), k === 0 ? warm : accent);
      chevron.position.set(side * 32.5, 6 + k * 11, 0);
      chevron.rotation.z = side * -0.32;
      group.add(chevron);
    }
  }

  for (const side of [-1, 1]) {
    const dock = new THREE.Group();
    dock.position.set(side * 40, -8, 0);
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.2, 18, 12), hull);
    pod.rotation.z = side * -0.12;
    dock.add(pod);

    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 1.6, 6.5, 12), titanium);
    thruster.position.y = -10.6;
    dock.add(thruster);

    const exhaust = new THREE.Mesh(
      new THREE.ConeGeometry(2.0, 7.2, 12),
      new THREE.MeshBasicMaterial({ color: 0x63eaff, transparent: true, opacity: 0.82 })
    );
    exhaust.rotation.x = Math.PI;
    exhaust.position.y = -17.5;
    dock.add(exhaust);

    const trim = new THREE.Mesh(new THREE.BoxGeometry(9.5, 0.8, 5.5), accent);
    trim.position.y = 5.5;
    dock.add(trim);
    group.add(dock);
  }

  const bannerTex = createCheckeredBannerTexture(
    isFinish ? (lang === 'en' ? 'FINISH' : 'Р¤РРќРРЁ') : lang === 'en' ? 'START' : 'РЎРўРђР Рў',
    isFinish ? '#ff7a45' : '#38dfff'
  );
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(30, 6.2),
    new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true })
  );
  banner.position.set(0, 44.6, 2.4);
  group.add(banner);

  const rearBanner = banner.clone();
  rearBanner.position.z = -2.4;
  rearBanner.rotation.y = Math.PI;
  group.add(rearBanner);

  // Three countdown / finish-state lamps keep the existing HUD light controller contract.
  for (let i = 0; i < 3; i++) {
    const material = new THREE.MeshBasicMaterial({ color: isFinish ? 0xff8a54 : 0xff3b30 });
    lights.push(material);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.65, 12, 10), material);
    lamp.position.set((i - 1) * 5.2, 52.3, 0);
    group.add(lamp);
  }

  // Open segmented finish marker: three independent light bars, no arch or ring.
  const finishBeamMat = isFinish ? warm : accent;
  lights.push(finishBeamMat);
  for (const [segment, x] of [-1, 0, 1].map((side) => [side, side * 8.4] as const)) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.95, 1.35), finishBeamMat);
    beam.position.set(x, 52, 0);
    group.add(beam);
  }
  const finishDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(1.45, 0), finishBeamMat);
  finishDiamond.position.set(0, 50.2, 0);
  group.add(finishDiamond);

  return { group, lights };
}

interface BiomeMats {
  primaryMat: THREE.Material;
  obsMat: THREE.Material;
  darkMat: THREE.Material;
  timberMat: THREE.Material;
  africanMat: THREE.Material;
  easternMat: THREE.Material;
  magmaMat: THREE.Material;
  volcanoCalderaMat: THREE.Material;
  orbitalHullMat: THREE.Material;
  satelliteMat: THREE.Material;
  pagodaWrapMat: THREE.Material;
  futuristicMat: THREE.Material;
  solarBronzeMat: THREE.Material;
  hydroSteelMat: THREE.Material;
  pagodaGoldMat: THREE.Material;
  forbiddenTex: THREE.Texture;
}

function buildOrbitalSatellite(
  scale: number,
  satelliteMat: THREE.Material,
  darkMat: THREE.Material,
  goldAccentMat: THREE.Material,
  beaconColorHex = 0x22d3ee
): THREE.Group {
  const sat = new THREE.Group();

  // 1. Gold Kapton octagonal main satellite bus
  const bus = new THREE.Mesh(new THREE.CylinderGeometry(3.2 * scale, 3.2 * scale, 6.4 * scale, 8), satelliteMat);
  bus.rotation.z = Math.PI / 2;
  sat.add(bus);

  // 2. Titanium collar rings on bus ends
  for (const sx of [-3.3 * scale, 3.3 * scale]) {
    const collar = new THREE.Mesh(new THREE.TorusGeometry(3.15 * scale, 0.36 * scale, 8, 16), darkMat);
    collar.rotation.y = Math.PI / 2;
    collar.position.x = sx;
    sat.add(collar);
  }

  // 3. Twin expansive photovoltaic solar array wings wrapped with satelliteSolarGold texture
  for (const sz of [-1, 1]) {
    const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.28 * scale, 0.28 * scale, 3.6 * scale, 6), darkMat);
    boom.rotation.x = Math.PI / 2;
    boom.position.set(0, 0, sz * 4.2 * scale);
    sat.add(boom);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(5.6 * scale, 0.35 * scale, 12.5 * scale), satelliteMat);
    wing.position.set(0, 0, sz * 11.4 * scale);
    sat.add(wing);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(6.0 * scale, 0.22 * scale, 13.0 * scale), darkMat);
    frame.position.set(0, -0.14 * scale, sz * 11.4 * scale);
    sat.add(frame);
  }

  // 4. Parabolic High-Gain Dish Antenna & feed mast
  const dish = new THREE.Mesh(
    new THREE.SphereGeometry(2.5 * scale, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.42),
    goldAccentMat
  );
  dish.rotation.z = -Math.PI / 2;
  dish.position.set(4.4 * scale, 0, 0);
  sat.add(dish);

  const antennaMast = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.24 * scale, 3.2 * scale, 6), darkMat);
  antennaMast.rotation.z = Math.PI / 2;
  antennaMast.position.set(5.4 * scale, 0, 0);
  sat.add(antennaMast);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.58 * scale, 8, 6),
    new THREE.MeshBasicMaterial({ color: beaconColorHex })
  );
  beacon.position.set(-4.0 * scale, 0, 0);
  sat.add(beacon);

  return sat;
}

function createTranslucentArrowMesh(
  colorHex: number,
  direction: 'up' | 'down' | 'left' | 'right' | 'forward',
  scale = 1,
  baseOpacity = 0.72
): { group: THREE.Group; mat: THREE.MeshBasicMaterial } {
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: baseOpacity,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const g = new THREE.Group();
  const armW = 2.6 * scale;
  const armH = 0.72 * scale;
  const armD = 0.45 * scale;
  const armGeo = new THREE.BoxGeometry(armW, armH, armD);
  const leftWing = new THREE.Mesh(armGeo, mat);
  leftWing.position.set(-0.92 * scale, 0, 0);
  leftWing.rotation.z = 0.56;
  const rightWing = new THREE.Mesh(armGeo, mat);
  rightWing.position.set(0.92 * scale, 0, 0);
  rightWing.rotation.z = -0.56;
  g.add(leftWing, rightWing);

  if (direction === 'down') {
    g.rotation.z = Math.PI;
  } else if (direction === 'left') {
    g.rotation.z = Math.PI / 2;
  } else if (direction === 'right') {
    g.rotation.z = -Math.PI / 2;
  } else if (direction === 'forward') {
    g.rotation.x = Math.PI / 2;
  }
  return { group: g, mat };
}

/**
 * Normalizes Three.js ExtrudeGeometry UVs (which default to raw shape meters)
 * so tiled rock/ice/metal materials render crisp strata instead of solid flat color.
 */
function normalizeExtrudeUvs(geo: THREE.BufferGeometry, tileMeters = 105): void {
  const uv = geo.getAttribute('uv');
  if (!uv) return;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) / tileMeters, uv.getY(i) / tileMeters);
  }
  uv.needsUpdate = true;
}

/**
 * Retained for the dedicated square speed-gate encounter. This is a four-sided
 * square frame, not a curved arch or an enclosing cave/tunnel.
 */
function buildNeonSquareFrame(
  halfSize: number,
  thickness: number,
  depth: number,
  mat: THREE.Material
): THREE.Group {
  const frame = new THREE.Group();
  const span = halfSize * 2 + thickness;
  const top = new THREE.Mesh(new THREE.BoxGeometry(span, thickness, depth), mat);
  top.position.y = halfSize;
  const bot = new THREE.Mesh(new THREE.BoxGeometry(span, thickness, depth), mat);
  bot.position.y = -halfSize;
  const left = new THREE.Mesh(new THREE.BoxGeometry(thickness, span, depth), mat);
  left.position.x = -halfSize;
  const right = new THREE.Mesh(new THREE.BoxGeometry(thickness, span, depth), mat);
  right.position.x = halfSize;
  frame.add(top, bot, left, right);
  return frame;
}

function createHazardAsteroidGeo(seed: number, radius = 1): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const s1 = seed * 1.43 + 0.5;
  const s2 = seed * 2.17 + 1.1;
  const s3 = seed * 0.91 + 2.3;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const d = v.clone().normalize();
    const bump =
      Math.sin(d.x * 3.4 + s1) * Math.cos(d.y * 3.1 + s2) * Math.sin(d.z * 3.6 + s3) * 0.22 +
      Math.sin(d.x * 7.1 - s2) * Math.cos(d.z * 6.8 + s1) * 0.08;
    v.copy(d).multiplyScalar(radius * Math.max(0.62, 1 + bump));
    v.x *= 1.12;
    v.y *= 0.88;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function buildBiomeObstacle(
  spec: ObstacleLogicSpec,
  spline: THREE.CatmullRomCurve3,
  map: MapDef,
  mats: BiomeMats,
  glowAccentHex: number,
  animatedArrows: AnimatedArrowNode[]
): ObstacleNode {
  const pt = spline.getPointAt(spec.t);
  const tan = spline.getTangentAt(spec.t).normalize();
  const rightVec = new THREE.Vector3().crossVectors(tan, WORLD_UP).normalize();
  const upVec = new THREE.Vector3().crossVectors(rightVec, tan).normalize();

  const group = new THREE.Group();
  const basePos = pt
    .clone()
    .addScaledVector(rightVec, spec.kind === 'beam' || spec.kind === 'blocked_climb_ridge' ? 0 : spec.offsetX)
    .addScaledVector(upVec, spec.kind === 'slit' || spec.kind === 'blocked_climb_ridge' ? 0 : spec.offsetY);

  group.position.copy(basePos);
  group.lookAt(basePos.clone().add(tan));

  const spinPivots: THREE.Object3D[] = [];
  let doorLeft: THREE.Object3D | undefined;
  let doorRight: THREE.Object3D | undefined;
  let doorBaseHalfGap: number | undefined;
  let bonusVisual: THREE.Object3D | undefined;

  const spaceProfile = getSpaceWorldProfile(map.index);
  const rockMat = spec.lethal || map.theme === 'volcano' ? mats.magmaMat : mats.primaryMat;
  const energyMat = new THREE.MeshBasicMaterial({
    color: glowAccentHex || spaceProfile.accent,
    toneMapped: false,
  });
  const hazardMat = new THREE.MeshBasicMaterial({
    color: 0xff4b2b,
    toneMapped: false,
  });
  const safeBeaconMat = new THREE.MeshBasicMaterial({
    color: 0x38f2ff,
    transparent: true,
    opacity: 0.72,
    toneMapped: false,
  });

  const makeMovingRock = (radius: number, seed: number, mat: THREE.Material = rockMat) => {
    const rock = new THREE.Mesh(createHazardAsteroidGeo(seed, radius), mat);
    rock.rotation.set(seed * 0.7, seed * 1.1, seed * 0.4);
    spinPivots.push(rock);
    return rock;
  };

  if (spec.kind === 'drone_wave' || spec.kind === 'aa_flak_curtain') {
    // Sleek futuristic enemy interceptor drone squadron (no boxy turrets or arches!)
    const droneCount = spec.kind === 'drone_wave' ? 3 : 2;
    for (let i = 0; i < droneCount; i++) {
      const d = new THREE.Group();
      const spread = (i - (droneCount - 1) / 2) * 8.5;
      d.position.set(spread, (i % 2 === 0 ? 1 : -1) * 2.2, 0);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 1), mats.orbitalHullMat);
      core.scale.set(1.2, 0.7, 1.8);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.35, 1.8), mats.darkMat);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), hazardMat);
      eye.position.z = -2.2;
      d.add(core, wing, eye);
      spinPivots.push(d);
      group.add(d);
    }
  } else if (spec.kind === 'closing_blast_doors' || spec.kind === 'slit' || spec.kind === 'razor_canyon_slot') {
    // Sculpted moving twin asteroids flanking an open space passage (zero industrial boxes or gates!)
    const halfGap = Math.max(12, spec.gapRadius);
    doorBaseHalfGap = halfGap;
    const leftRock = makeMovingRock(9.5, spec.id * 5 + 1, rockMat);
    leftRock.position.set(-(halfGap + 9.5), 0, 0);
    const rightRock = makeMovingRock(9.5, spec.id * 5 + 2, rockMat);
    rightRock.position.set(halfGap + 9.5, 0, 0);
    doorLeft = leftRock;
    doorRight = rightRock;
    group.add(leftRock, rightRock);
    // Subtle luminous trajectory chevron marking the open gap
    const marker = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), safeBeaconMat);
    marker.position.set(0, 8.5, 0);
    group.add(marker);
  } else if (spec.kind === 'beam' || spec.kind === 'blocked_climb_ridge' || spec.kind === 'bridge_underpass_skim') {
    // Floating sculpted asteroid cluster / debris field occupying the blocked altitude layer (no walls, no bridges, no arches!)
    const blockY = spec.kind === 'bridge_underpass_skim' ? spec.offsetY + 9 : -6.5;
    for (let k = -2; k <= 2; k++) {
      const r = 6.2 + (Math.abs(k) % 2) * 2.4;
      const rock = makeMovingRock(r, spec.id * 11 + k + 7, k === 0 ? mats.magmaMat : rockMat);
      rock.position.set(k * 12.5, blockY + (k % 2) * 2.5, (Math.abs(k) - 1) * 3.5);
      group.add(rock);
    }
    const hintDir = spec.kind === 'bridge_underpass_skim' ? 'down' : 'up';
    const arrow = createTranslucentArrowMesh(0x38f2ff, hintDir, 1.35, 0.65);
    arrow.group.position.set(0, spec.kind === 'bridge_underpass_skim' ? -4 : 11, 0);
    group.add(arrow.group);
    animatedArrows.push({
      obj: arrow.group,
      mat: arrow.mat,
      axis: 'y',
      dir: hintDir === 'up' ? 1 : -1,
      basePos: arrow.group.position.y,
      phase: spec.id * 0.7,
      baseOpacity: 0.65,
    });
  } else if (spec.kind === 'thermal_vortex' || spec.kind === 'jetstream_slingshot' || spec.kind === 'wall_boost_bank') {
    // Pure futuristic plasma slipstream / energy anomaly markers (NO circles or rings!)
    for (let ai = 0; ai < 2; ai++) {
      const arrow = createTranslucentArrowMesh(spaceProfile.accent, 'forward', 1.65, 0.72);
      const baseZ = -8 + ai * 14;
      arrow.group.position.set(0, 0, baseZ);
      group.add(arrow.group);
      animatedArrows.push({
        obj: arrow.group,
        mat: arrow.mat,
        axis: 'z',
        dir: 1,
        basePos: baseZ,
        phase: ai * 0.9 + spec.id,
        baseOpacity: 0.72,
      });
    }
    for (const side of [-1, 1]) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 0), energyMat);
      crystal.scale.set(0.65, 2.2, 0.65);
      crystal.position.set(side * Math.max(13, spec.gapRadius * 0.85), 0, 0);
      spinPivots.push(crystal);
      group.add(crystal);
    }
  } else {
    // Default authentic deep-space sculpted moving asteroid obstacle with magma/mineral glow (zero rings/arches!)
    const coreRadius = Math.max(5.8, Math.min(11.5, spec.pillarRadius * 1.45));
    const mainRock = makeMovingRock(coreRadius, spec.id * 17 + map.index, spec.id % 3 === 0 ? mats.magmaMat : rockMat);
    group.add(mainRock);
    // 2 smaller satellite fragments orbiting the main asteroid
    for (const s of [-1, 1]) {
      const frag = makeMovingRock(coreRadius * 0.42, spec.id * 23 + s + 9, rockMat);
      frag.position.set(s * (coreRadius + 4.8), s * 3.2, -s * 3.6);
      group.add(frag);
    }
  }

  void bonusVisual;

  return {
    spec,
    group,
    basePos,
    rightVec,
    upVec,
    spinPivots,
    doorLeft,
    doorRight,
    doorBaseHalfGap,
    bonusVisual,
  };
}

// Keep unused legacy helper references quiet without removing exports
void buildOrbitalSatellite;
void buildAaTurret;
void createFlysCoinEmblemTexture;


function buildAaTurret(
  pos: THREE.Vector3,
  tan: THREE.Vector3,
  darkMat: THREE.Material,
  rockMat: THREE.Material
): { group: THREE.Group; beaconMat: THREE.MeshBasicMaterial } {
  const g = new THREE.Group();
  g.position.copy(pos);
  g.lookAt(pos.clone().sub(tan));

  const hull = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 3.2, 2.8, 8), darkMat);
  g.add(hull);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.48, 8, 18), rockMat);
  rim.rotation.x = Math.PI / 2;
  g.add(rim);

  const thrustMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const underJet = new THREE.Mesh(new THREE.ConeGeometry(2.1, 4.6, 8), thrustMat);
  underJet.rotation.x = Math.PI;
  underJet.position.y = -3.4;
  g.add(underJet);

  const head = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 4.2), darkMat);
  head.position.y = 2.2;
  g.add(head);

  for (const sx of [-0.75, 0.75]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 6.2, 6), darkMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(sx, 2.3, 4.2);
    g.add(barrel);
  }

  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  const optic = new THREE.Mesh(new THREE.SphereGeometry(0.95, 8, 6), beaconMat);
  optic.position.set(0, 3.8, 1.4);
  g.add(optic);

  return { group: g, beaconMat };
}

/**
 * Solar Canyon signature set dressing: a continuous river ribbon and two distant
 * waterfall sheets. These are visual depth cues below the flight corridor; they
 * do not add collision volumes or alter the race spline.
 */
function addSolarCanyonLandmarks(
  spline: THREE.CatmullRomCurve3,
  worldGroup: THREE.Group
): void {
  const segments = 72;
  const halfWidth = 19;
  const positions = new Float32Array((segments + 1) * 2 * 3);
  const uvs = new Float32Array((segments + 1) * 2 * 2);
  const indices: number[] = [];
  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  const right = new THREE.Vector3();

  for (let i = 0; i <= segments; i++) {
    const t = 0.035 + (i / segments) * 0.93;
    spline.getPointAt(t, point);
    spline.getTangentAt(t, tangent).normalize();
    right.crossVectors(tangent, WORLD_UP).normalize();
    const riverY = 4.8 + Math.sin(t * Math.PI * 8) * 0.65;
    for (let side = 0; side < 2; side++) {
      const offset = side === 0 ? -halfWidth : halfWidth;
      const idx = i * 2 + side;
      positions[idx * 3] = point.x + right.x * offset;
      positions[idx * 3 + 1] = riverY;
      positions[idx * 3 + 2] = point.z + right.z * offset;
      uvs[idx * 2] = side;
      uvs[idx * 2 + 1] = i / segments * 12;
    }
  }
  for (let i = 0; i < segments; i++) {
    const a = i * 2;
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  riverGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  riverGeo.setIndex(indices);
  riverGeo.computeVertexNormals();
  const riverMat = new THREE.MeshStandardMaterial({
    color: 0x3aa9b8,
    emissive: 0x075985,
    emissiveIntensity: 0.18,
    metalness: 0.24,
    roughness: 0.3,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const river = new THREE.Mesh(riverGeo, riverMat);
  river.renderOrder = 1;
  worldGroup.add(river);

  const fallMat = new THREE.MeshBasicMaterial({
    color: 0x8be4ed,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (const fall of [
    { t: 0.29, side: -1, x: -76, y: 58, z: 0 },
    { t: 0.69, side: 1, x: 76, y: 66, z: 0 },
  ]) {
    const p = spline.getPointAt(fall.t);
    const tan = spline.getTangentAt(fall.t).normalize();
    const sideVec = new THREE.Vector3().crossVectors(tan, WORLD_UP).normalize();
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(22, fall.y), fallMat);
    sheet.position.copy(p).addScaledVector(sideVec, fall.x);
    sheet.position.y = fall.y * 0.5 + 7;
    sheet.rotation.y = Math.atan2(tan.x, tan.z);
    worldGroup.add(sheet);
    const lip = new THREE.Mesh(
      new THREE.BoxGeometry(25, 1.4, 3.2),
      new THREE.MeshBasicMaterial({ color: 0xb9f5ff, transparent: true, opacity: 0.72 })
    );
    lip.position.copy(sheet.position);
    lip.position.y += fall.y * 0.5;
    worldGroup.add(lip);
  }
}

/**
 * Chapter 1 / Map 2: side-of-runway military infrastructure.
 * All structures stay well outside the racing corridor and are visual-only scenery.
 */
export function addMilitaryBaseLandmarks(
  spline: THREE.CatmullRomCurve3,
  floorY: number,
  worldGroup: THREE.Group
): void {
  const shellMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.72,
    roughness: 0.42,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0x263746,
    metalness: 0.82,
    roughness: 0.3,
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x172536,
    metalness: 0.48,
    roughness: 0.62,
  });
  const amberMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const cyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const roofPanelGeo = new THREE.BoxGeometry(44, 2.4, 92);
  const baseGeo = new THREE.BoxGeometry(82, 2.8, 92);
  const doorGeo = new THREE.PlaneGeometry(58, 38);

  const hangarSites = [
    { t: 0.18, side: -1 },
    { t: 0.49, side: 1 },
    { t: 0.8, side: -1 },
  ] as const;

  for (let i = 0; i < hangarSites.length; i++) {
    const site = hangarSites[i];
    const point = spline.getPointAt(site.t);
    const tangent = spline.getTangentAt(site.t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, WORLD_UP).normalize();
    const basis = new THREE.Matrix4().makeBasis(right, WORLD_UP, tangent);
    const hangar = new THREE.Group();
    hangar.name = `military-hangar-${i + 1}`;
    hangar.position.copy(point).addScaledVector(right, site.side * 218);
    hangar.position.y = floorY + 30;
    hangar.quaternion.setFromRotationMatrix(basis);

    const foundation = new THREE.Mesh(baseGeo, trimMat);
    foundation.position.y = -29;
    hangar.add(foundation);

    for (const side of [-1, 1] as const) {
      const roofPanel = new THREE.Mesh(roofPanelGeo, shellMat);
      roofPanel.position.set(side * 19, 12, 0);
      roofPanel.rotation.z = -side * 0.22;
      hangar.add(roofPanel);
      const doorPost = new THREE.Mesh(new THREE.BoxGeometry(2.8, 39, 3.2), trimMat);
      doorPost.position.set(side * 30, -8, 39.4);
      hangar.add(doorPost);
    }
    const door = new THREE.Mesh(doorGeo, doorMat);
    door.position.set(0, -8, 39.2);
    hangar.add(door);

    for (const y of [-20, -8, 4]) {
      const shutterRib = new THREE.Mesh(new THREE.BoxGeometry(58, 0.9, 0.8), shellMat);
      shutterRib.position.set(0, y, 40);
      hangar.add(shutterRib);
    }

    for (const x of [-34, 34]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.7, 8, 6), i === 1 ? amberMat : cyanMat);
      lamp.position.set(x, 12, 39.5);
      hangar.add(lamp);
    }

    worldGroup.add(hangar);
  }

  // A single control tower gives the airbase a readable skyline landmark.
  const towerPoint = spline.getPointAt(0.62);
  const towerTangent = spline.getTangentAt(0.62).normalize();
  const towerRight = new THREE.Vector3().crossVectors(towerTangent, WORLD_UP).normalize();
  const towerBasis = new THREE.Matrix4().makeBasis(towerRight, WORLD_UP, towerTangent);
  const tower = new THREE.Group();
  tower.name = 'military-control-tower';
  tower.position.copy(towerPoint).addScaledVector(towerRight, 270);
  tower.position.y = floorY + 50;
  tower.quaternion.setFromRotationMatrix(towerBasis);

  const towerBody = new THREE.Mesh(new THREE.BoxGeometry(17, 100, 17), trimMat);
  towerBody.position.y = 0;
  tower.add(towerBody);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(38, 19, 34), shellMat);
  cabin.position.y = 58;
  tower.add(cabin);

  const windowBand = new THREE.Mesh(
    new THREE.BoxGeometry(39, 5, 35),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.72 })
  );
  windowBand.position.y = 57;
  tower.add(windowBand);

  const dishStem = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 18, 8), trimMat);
  dishStem.position.set(0, 78, 0);
  tower.add(dishStem);

  const radarDish = new THREE.Mesh(
    new THREE.CircleGeometry(13, 20),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.74, roughness: 0.3, side: THREE.DoubleSide })
  );
  radarDish.position.set(0, 90, 0);
  radarDish.rotation.set(-0.55, 0, 0.18);
  tower.add(radarDish);

  for (const x of [-12, 12]) {
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6), amberMat);
    beacon.position.set(x, 72, 0);
    tower.add(beacon);
  }
  worldGroup.add(tower);
}

/**
 * Chapter 1 / Map 3: a high alpine cableway above the valley.
 * Its cable and cabins are intentionally elevated above the flight envelope.
 */
export function addAlpinePassLandmarks(
  spline: THREE.CatmullRomCurve3,
  worldGroup: THREE.Group
): void {
  const point = spline.getPointAt(0.47);
  const tangent = spline.getTangentAt(0.47).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, WORLD_UP).normalize();
  const cableHeight = 188;
  const span = 224;
  const leftBase = point.clone().addScaledVector(right, -span);
  const rightBase = point.clone().addScaledVector(right, span);
  leftBase.y = point.y + 8;
  rightBase.y = point.y + 8;
  const leftTop = leftBase.clone();
  const rightTop = rightBase.clone();
  leftTop.y = point.y + cableHeight;
  rightTop.y = point.y + cableHeight;

  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.62, roughness: 0.42 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.82, roughness: 0.28 });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, metalness: 0.52, roughness: 0.28 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x075985,
    emissiveIntensity: 0.18,
    metalness: 0.24,
    roughness: 0.12,
    transparent: true,
    opacity: 0.78,
  });

  const addCable = (a: THREE.Vector3, b: THREE.Vector3, radius: number) => {
    const delta = b.clone().sub(a);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), 7), cableMat);
    cable.position.copy(a).add(b).multiplyScalar(0.5);
    cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    worldGroup.add(cable);
  };

  for (const [index, base] of [[0, leftBase], [1, rightBase]] as const) {
    const pylon = new THREE.Group();
    pylon.name = `alpine-cable-pylon-${index + 1}`;
    pylon.position.copy(base);
    const mast = new THREE.Mesh(
      new THREE.BoxGeometry(8, cableHeight - 8, 8),
      pylonMat
    );
    mast.position.y = (cableHeight - 8) * 0.5;
    pylon.add(mast);

    const crossArm = new THREE.Mesh(new THREE.BoxGeometry(42, 6, 7), pylonMat);
    crossArm.position.y = cableHeight - 10;
    pylon.add(crossArm);

    for (const x of [-16, 16]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(5.5, 1.1, 6, 12), cableMat);
      wheel.position.set(x, cableHeight - 5, 0);
      wheel.rotation.y = Math.PI / 2;
      pylon.add(wheel);
    }
    worldGroup.add(pylon);
  }

  addCable(leftTop, rightTop, 0.72);

  for (let i = 0; i < 3; i++) {
    const f = 0.24 + i * 0.26;
    const cabin = new THREE.Group();
    cabin.name = `alpine-cable-gondola-${i + 1}`;
    cabin.position.copy(leftTop).lerp(rightTop, f);
    cabin.position.y -= 28;

    const hanger = new THREE.Mesh(new THREE.BoxGeometry(1.8, 25, 1.8), cableMat);
    hanger.position.y = 14;
    cabin.add(hanger);

    const body = new THREE.Mesh(new THREE.BoxGeometry(20, 13, 16), cabinMat);
    cabin.add(body);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(22, 2.2, 18), pylonMat);
    roof.position.y = 7.5;
    cabin.add(roof);

    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(20.4, 8.5, 0.8), glassMat);
    frontGlass.position.z = 8.1;
    cabin.add(frontGlass);
    const rearGlass = frontGlass.clone();
    rearGlass.position.z = -8.1;
    cabin.add(rearGlass);

    worldGroup.add(cabin);
  }
}

type MapSignatureKind =
  | 'pagoda'
  | 'obelisk'
  | 'skyline'
  | 'airship'
  | 'vent'
  | 'orbital'
  | 'fortress'
  | 'spire'
  | 'crystal';

interface MapSignatureSpec {
  kind: MapSignatureKind;
  t: number;
  side: -1 | 1;
  elevation: number;
  scale: number;
  primary: number;
  accent: number;
}

// One distinct distant silhouette for every later track. These are scenic landmarks,
// not gates or collision objects, and sit outside the racing corridor.
const MAP_SIGNATURES: Partial<Record<MapDef['id'], MapSignatureSpec>> = {
  canyon: { kind: 'spire', t: 0.38, side: -1, elevation: 205, scale: 1.18, primary: 0x38566f, accent: 0x49e6f4 },
  emerald_bay: { kind: 'vent', t: 0.62, side: 1, elevation: 185, scale: 1.12, primary: 0x351e2c, accent: 0xff754f },
  alpine: { kind: 'fortress', t: 0.44, side: -1, elevation: 225, scale: 1.08, primary: 0x445c70, accent: 0x37d7e8 },
  glacier: { kind: 'crystal', t: 0.42, side: -1, elevation: 210, scale: 1.18, primary: 0x65d8ed, accent: 0x9c9bff },
  sunset_city: { kind: 'spire', t: 0.58, side: 1, elevation: 220, scale: 1.22, primary: 0x24584f, accent: 0x61edbd },
  sahara: { kind: 'obelisk', t: 0.36, side: -1, elevation: 180, scale: 1.22, primary: 0x8c433e, accent: 0xffc36e },
  neon_city: { kind: 'pagoda', t: 0.64, side: 1, elevation: 215, scale: 1.08, primary: 0x35416d, accent: 0x68eaff },
  storm_sea: { kind: 'airship', t: 0.48, side: -1, elevation: 225, scale: 1.15, primary: 0x24495b, accent: 0x57eaff },
  volcano: { kind: 'skyline', t: 0.72, side: 1, elevation: 210, scale: 1.12, primary: 0x252c45, accent: 0xffb35b },
  stratosphere: { kind: 'orbital', t: 0.55, side: -1, elevation: 245, scale: 1.12, primary: 0x475569, accent: 0xffd66e },
  red_mesa_rally: { kind: 'obelisk', t: 0.32, side: 1, elevation: 200, scale: 1.2, primary: 0x9a4b2b, accent: 0xf59e0b },
  iron_fortress: { kind: 'airship', t: 0.66, side: -1, elevation: 205, scale: 1.05, primary: 0x475569, accent: 0xef4444 },
  pine_avalanche: { kind: 'fortress', t: 0.38, side: 1, elevation: 235, scale: 1.15, primary: 0x64748b, accent: 0xe0f2fe },
  aurora_drift: { kind: 'crystal', t: 0.7, side: -1, elevation: 235, scale: 1.25, primary: 0x38bdf8, accent: 0xa78bfa },
  crimson_pagoda: { kind: 'skyline', t: 0.44, side: 1, elevation: 205, scale: 1.2, primary: 0x991b1b, accent: 0xfbbf24 },
  mirage_dunes: { kind: 'skyline', t: 0.74, side: -1, elevation: 190, scale: 1.25, primary: 0xb77936, accent: 0x38bdf8 },
  cyber_grid: { kind: 'spire', t: 0.35, side: 1, elevation: 220, scale: 1.2, primary: 0x312e81, accent: 0xf472b6 },
  maelstrom_dive: { kind: 'vent', t: 0.62, side: -1, elevation: 250, scale: 1.2, primary: 0x334155, accent: 0x67e8f9 },
  magma_ridge: { kind: 'pagoda', t: 0.4, side: 1, elevation: 210, scale: 1.3, primary: 0x292524, accent: 0xf97316 },
  solar_ring: { kind: 'orbital', t: 0.72, side: -1, elevation: 260, scale: 1.2, primary: 0x334155, accent: 0xfde047 },
  obsidian_canyon: { kind: 'crystal', t: 0.6, side: 1, elevation: 250, scale: 1.4, primary: 0x426c80, accent: 0x6cf3ff },
  bunker_gauntlet: { kind: 'pagoda', t: 0.34, side: -1, elevation: 250, scale: 1.35, primary: 0x3e4b79, accent: 0xffd36f },
  thunder_peaks: { kind: 'spire', t: 0.68, side: 1, elevation: 285, scale: 1.45, primary: 0x51417d, accent: 0x9b8cff },
  frostbite_chasm: { kind: 'airship', t: 0.4, side: -1, elevation: 270, scale: 1.5, primary: 0x3b7183, accent: 0x75f1ff },
  amber_metropolis: { kind: 'skyline', t: 0.72, side: 1, elevation: 255, scale: 1.45, primary: 0x68434b, accent: 0xffd16c },
  sirocco_sprint: { kind: 'crystal', t: 0.42, side: -1, elevation: 250, scale: 1.5, primary: 0x49446d, accent: 0x7beeff },
  midnight_overdrive: { kind: 'fortress', t: 0.68, side: 1, elevation: 270, scale: 1.45, primary: 0x29354f, accent: 0x8feaff },
  kraken_trench: { kind: 'vent', t: 0.4, side: -1, elevation: 285, scale: 1.45, primary: 0x23475b, accent: 0x52e7ff },
  inferno_core: { kind: 'obelisk', t: 0.64, side: 1, elevation: 255, scale: 1.6, primary: 0x211c33, accent: 0xb7a3ff },
  zenith_orbit: { kind: 'orbital', t: 0.52, side: -1, elevation: 305, scale: 1.55, primary: 0x405b86, accent: 0xffdf82 },
};

function createChamferedLandmarkBox(width: number, height: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.5, -height * 0.5);
  shape.lineTo(width * 0.5, -height * 0.5);
  shape.lineTo(width * 0.5, height * 0.5);
  shape.lineTo(-width * 0.5, height * 0.5);
  shape.closePath();

  const shortestEdge = Math.min(width, height, depth);
  const bevel = Math.max(0.01, shortestEdge * 0.12);
  const coreDepth = Math.max(0.02, depth - bevel * 2);
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: coreDepth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 3,
    steps: 1,
  });
  geometry.translate(0, 0, -coreDepth * 0.5);
  geometry.computeVertexNormals();
  return geometry;
}

function addSpacePlanetBackdrop(map: MapDef, splineLength: number, worldGroup: THREE.Group): void {
  // Orbital themes already create their own hero planet; all other courses receive a distinct distant world.
  if (map.index < 1 || map.index > 30 || map.theme === 'stratosphere') return;

  const side = map.index % 2 === 0 ? 1 : -1;
  const radius = 1080 + (map.index % 3) * 145;
  const planetColor = new THREE.Color(map.palette.terrainTint).lerp(
    new THREE.Color(map.palette.fogColor),
    0.22
  );
  const accentColor = new THREE.Color(map.palette.ringColor);
  const planet = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 40, 28),
    new THREE.MeshStandardMaterial({
      color: planetColor,
      roughness: 0.94,
      metalness: 0.04,
      emissive: accentColor,
      emissiveIntensity: 0.045,
    })
  );
  planet.position.set(
    side * (1720 + (map.index % 3) * 230),
    -1510 + (map.index % 4) * 145,
    -splineLength * (0.46 + (map.index % 3) * 0.025)
  );
  planet.rotation.set(0.18 * map.index, 0.31 * map.index, -0.07 * map.index);
  worldGroup.add(planet);

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.045, 36, 24),
    new THREE.MeshBasicMaterial({
      color: map.palette.ringAccent,
      transparent: true,
      opacity: 0.115,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    })
  );
  atmosphere.position.copy(planet.position);
  worldGroup.add(atmosphere);

  if (map.index % 4 === 1) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.34, 13 + map.index, 6, 64),
      new THREE.MeshBasicMaterial({
        color: map.palette.ringAccent,
        transparent: true,
        opacity: 0.58,
      })
    );
    ring.position.copy(planet.position);
    ring.rotation.set(0.85, 0.12 * map.index, 0.28);
    worldGroup.add(ring);
  }

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(76 + (map.index % 3) * 18, 14, 10),
    new THREE.MeshStandardMaterial({
      color: map.palette.ringAccent,
      roughness: 0.86,
      metalness: 0.08,
    })
  );
  moon.position.copy(planet.position).add(
    new THREE.Vector3(-radius * 1.55, radius * 0.72, radius * 0.2)
  );
  worldGroup.add(moon);
}

export function addMapSignatureLandmark(
  spline: THREE.CatmullRomCurve3,
  map: MapDef,
  worldGroup: THREE.Group
): void {
  const spec = MAP_SIGNATURES[map.id];
  if (!spec) return;

  const point = spline.getPointAt(spec.t);
  const tangent = spline.getTangentAt(spec.t).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, WORLD_UP).normalize();
  const basis = new THREE.Matrix4().makeBasis(right, WORLD_UP, tangent);
  const group = new THREE.Group();
  group.name = `signature-${map.id}`;
  group.position.copy(point).addScaledVector(right, spec.side * 252);
  group.position.y = point.y + spec.elevation;
  group.quaternion.setFromRotationMatrix(basis);

  const primary = new THREE.MeshStandardMaterial({
    color: spec.primary,
    metalness: 0.62,
    roughness: 0.36,
  });
  const accent = new THREE.MeshStandardMaterial({
    color: spec.accent,
    emissive: spec.accent,
    emissiveIntensity: 0.32,
    metalness: 0.68,
    roughness: 0.24,
  });
  const glow = new THREE.MeshBasicMaterial({ color: spec.accent });
  const s = spec.scale;
  const addMesh = (geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  switch (spec.kind) {
    case 'pagoda': {
      addMesh(createChamferedLandmarkBox(34 * s, 54 * s, 34 * s), primary, 0, 26 * s, 0);
      for (let tier = 0; tier < 3; tier++) {
        const roof = new THREE.Mesh(
          new THREE.CylinderGeometry((25 - tier * 4) * s, (39 - tier * 4) * s, 7 * s, 4),
          tier === 1 ? accent : primary
        );
        roof.rotation.y = Math.PI / 4;
        roof.position.y = (55 + tier * 23) * s;
        group.add(roof);
        addMesh(createChamferedLandmarkBox(2.4 * s, 18 * s, 2.4 * s), accent, 0, (66 + tier * 23) * s, 0);
      }
      break;
    }
    case 'obelisk': {
      addMesh(createChamferedLandmarkBox(48 * s, 9 * s, 48 * s), primary, 0, -4 * s, 0);
      addMesh(new THREE.CylinderGeometry(2 * s, 15 * s, 102 * s, 5), primary, 0, 48 * s, 0);
      addMesh(new THREE.OctahedronGeometry(8 * s, 0), accent, 0, 103 * s, 0);
      for (const x of [-24, 24]) {
        addMesh(new THREE.TorusGeometry(7 * s, 1.2 * s, 6, 12), accent, x * s, 10 * s, 0);
      }
      break;
    }
    case 'skyline': {
      const heights = [76, 118, 92, 145];
      for (let i = 0; i < heights.length; i++) {
        const x = (i - 1.5) * 28 * s;
        const h = heights[i] * s;
        addMesh(createChamferedLandmarkBox(22 * s, h, 22 * s), primary, x, h * 0.5, 0);
        const band = addMesh(createChamferedLandmarkBox(22.8 * s, 3.2 * s, 22.8 * s), accent, x, h * 0.68, 0);
        band.position.z = 0;
        addMesh(createChamferedLandmarkBox(3 * s, 9 * s, 3 * s), glow, x, h + 5 * s, 0);
      }
      break;
    }
    case 'airship': {
      const hull = addMesh(new THREE.SphereGeometry(1, 18, 12), primary, 0, 0, 0);
      hull.scale.set(74 * s, 22 * s, 28 * s);
      addMesh(createChamferedLandmarkBox(44 * s, 8 * s, 18 * s), accent, 0, -24 * s, 0);
      for (const x of [-54, 54]) {
        const fin = addMesh(createChamferedLandmarkBox(22 * s, 3 * s, 20 * s), primary, x * s, 0, 0);
        fin.rotation.z = x < 0 ? 0.2 : -0.2;
      }
      addMesh(new THREE.ConeGeometry(8 * s, 28 * s, 8), accent, 0, -8 * s, 24 * s).rotation.x = Math.PI / 2;
      for (const x of [-30, 0, 30]) addMesh(new THREE.SphereGeometry(2.2 * s, 8, 6), glow, x * s, -25 * s, 0);
      break;
    }
    case 'vent': {
      addMesh(new THREE.CylinderGeometry(20 * s, 42 * s, 48 * s, 12, 1, true), primary, 0, 0, 0);
      addMesh(new THREE.TorusGeometry(31 * s, 5 * s, 8, 18), accent, 0, 24 * s, 0);
      addMesh(new THREE.ConeGeometry(13 * s, 44 * s, 8), glow, 0, 48 * s, 0);
      addMesh(new THREE.OctahedronGeometry(10 * s, 0), accent, 0, 76 * s, 0);
      break;
    }
    case 'orbital': {
      const ring = addMesh(new THREE.TorusGeometry(52 * s, 4 * s, 8, 32), accent, 0, 0, 0);
      ring.rotation.set(0.58, 0.2, 0.32);
      const core = addMesh(new THREE.SphereGeometry(17 * s, 16, 12), primary, 0, 0, 0);
      core.scale.set(1.0, 0.76, 1.0);
      for (const side of [-1, 1]) {
        const panel = addMesh(createChamferedLandmarkBox(54 * s, 2.2 * s, 22 * s), primary, side * 72 * s, 0, 0);
        panel.rotation.y = side * 0.12;
        for (let i = 0; i < 4; i++) {
          addMesh(createChamferedLandmarkBox(1.1 * s, 2.6 * s, 22 * s), accent, side * (52 + i * 13) * s, 0, 0);
        }
      }
      break;
    }
    case 'fortress': {
      addMesh(createChamferedLandmarkBox(112 * s, 38 * s, 54 * s), primary, 0, 0, 0);
      for (const x of [-48, 48]) {
        addMesh(createChamferedLandmarkBox(24 * s, 92 * s, 24 * s), primary, x * s, 55 * s, 0);
        addMesh(new THREE.ConeGeometry(16 * s, 24 * s, 4), accent, x * s, 112 * s, 0);
      }
      addMesh(createChamferedLandmarkBox(42 * s, 8 * s, 58 * s), accent, 0, 24 * s, 0);
      break;
    }
    case 'spire': {
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 25 * s;
        const h = (72 + (i % 3) * 26) * s;
        addMesh(new THREE.ConeGeometry((15 + (i % 2) * 5) * s, h, 7), primary, x, h * 0.5, 0);
        addMesh(new THREE.ConeGeometry(12 * s, 22 * s, 7), accent, x, h * 0.78, 0);
      }
      break;
    }
    case 'crystal': {
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 24 * s;
        const crystal = addMesh(
          new THREE.OctahedronGeometry((17 + (i % 2) * 7) * s, 1),
          i % 2 === 0 ? primary : accent,
          x,
          (34 + (i % 3) * 12) * s,
          0
        );
        crystal.scale.y = 2.6;
        crystal.rotation.z = (i - 2) * 0.12;
      }
      break;
    }
  }

  worldGroup.add(group);
}

export function buildRaceWorld(
  map: MapDef,
  textures: WorldTextures,
  worldGroup: THREE.Group,
  cloudGroup: THREE.Group,
  lang: 'ru' | 'en' = 'ru'
): BuiltWorld {
  const rand = makeSeededRand(map.index * 97 + 13);
  const p = map.palette;
  const tier = map.difficultyTier ?? Math.min(10, map.index);
  const profile = getMapDifficultyProfile(tier);
  const pts = map.waypoints.map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const spline = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.45);
  const splineLength = spline.getLength();

  // Production maps now render as true deep-space locations; no skybox from the old terrestrial biomes.
  const spaceEnvironment = buildSpaceEnvironment(map, spline, splineLength, worldGroup, textures);
  const skyMesh = spaceEnvironment.skyMesh;
  const ambientParticles = spaceEnvironment.ambientParticles;
  const waterTex: THREE.Texture | null = null;
  const floorY = -900;
  let seaSurfaceMesh: THREE.Mesh | undefined;

  // 3. Biome PBR Materials
  // NOTE: Storm Sea uses dark wet coastal rock (canyonRock tinted slate-charcoal), NEVER white snow or glowing lava!
  let rawPrimaryTex: THREE.Texture | null = textures.canyonRock;
  if (map.theme === 'glacier') rawPrimaryTex = textures.glacierIce || textures.alpineRock;
  else if (map.theme === 'forest') rawPrimaryTex = textures.alpineRock || textures.canyonRock;
  else if (map.theme === 'desert') rawPrimaryTex = textures.desertSandstone || textures.canyonRock;
  else if (map.theme === 'abandoned_base' || map.theme === 'stratosphere')
    rawPrimaryTex = textures.metalAirbase || textures.cityFacade;
  else if (map.theme === 'volcano')
    rawPrimaryTex = textures.volcanoBasalt || textures.canyonRock;
  else if (map.theme === 'storm')
    rawPrimaryTex = textures.canyonRock;
  else if (map.theme === 'city_sunset' || map.theme === 'city_night')
    rawPrimaryTex = textures.cityFacade || textures.metalAirbase;

  const isArchitecture =
    map.theme === 'city_sunset' ||
    map.theme === 'city_night' ||
    map.theme === 'abandoned_base' ||
    map.theme === 'stratosphere';
  const primaryTex = makeTiledTexture(rawPrimaryTex, isArchitecture ? 2.2 : 2.6, isArchitecture ? 4.2 : 3.2);
  const metalTiledTex = makeTiledTexture(textures.metalAirbase, 2.2, 2.2);
  const timberTex = makeTiledTexture(textures.timberLog, 2.2, 2.2);
  const africanTex = makeTiledTexture(textures.africanMonument, 1.8, 2.4);
  const easternTex = createEasternLacquerTexture();
  easternTex.repeat.set(2, 2);
  const forbiddenTex = createWarningBannerTexture('Р—РђРџР Р•Р©Р•РќРћ', '#7f1d1d', '#fde047');

  const primaryMat = new THREE.MeshStandardMaterial({
    color: primaryTex ? 0xffffff : p.terrainTint,
    map: primaryTex,
    bumpMap: textures.bumpTex,
    bumpScale: map.theme === 'glacier' ? 0.45 : map.theme === 'canyon' ? 0.28 : 0.78,
    roughness: map.theme === 'glacier' ? 0.22 : map.theme === 'storm' ? 0.42 : isArchitecture ? 0.36 : 0.84,
    metalness:
      map.theme === 'stratosphere' || map.theme === 'abandoned_base'
        ? 0.62
        : map.theme === 'city_sunset' || map.theme === 'city_night'
        ? 0.52
        : map.theme === 'glacier'
        ? 0.16
        : 0.08,
    emissive: map.theme === 'volcano' ? 0x3b0d06 : map.theme === 'city_night' ? 0x0a1c36 : 0x000000,
    emissiveIntensity: map.theme === 'volcano' ? 0.22 : map.theme === 'city_night' ? 0.22 : 0,
  });
  if (primaryTex) {
    primaryMat.color
      .setHex(map.theme === 'storm' ? 0x2f3b49 : p.terrainTint)
      .lerp(new THREE.Color(0xffffff), map.theme === 'storm' ? 0.25 : 0.42);
  }

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: map.theme === 'stratosphere' ? 0x475569 : 0x263244,
    map: metalTiledTex,
    bumpMap: textures.bumpTex,
    bumpScale: 0.42,
    roughness: 0.38,
    metalness: 0.78,
  });

  const timberMat = new THREE.MeshStandardMaterial({
    color: timberTex ? 0xffffff : 0x6b4423,
    map: timberTex,
    bumpMap: textures.bumpTex,
    bumpScale: 0.85,
    roughness: 0.88,
    metalness: 0.04,
  });

  const africanMat = new THREE.MeshStandardMaterial({
    color: africanTex ? 0xf6dfc0 : 0xc68a4d,
    map: africanTex,
    bumpMap: textures.bumpTex,
    bumpScale: 0.72,
    roughness: 0.82,
    metalness: 0.08,
  });

  const easternMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: easternTex,
    roughness: 0.34,
    metalness: 0.42,
    emissive: 0x3f0a0c,
    emissiveIntensity: 0.22,
  });

  const magmaTiled = makeTiledTexture(textures.obsMagma || textures.volcanoBasalt, 2.0, 2.0);
  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xff9f4a,
    map: magmaTiled,
    emissive: 0xff4500,
    emissiveIntensity: 1.15,
    roughness: 0.3,
    metalness: 0.2,
  });

  let rawObsTex: THREE.Texture | null = textures.obsCanyonBronze;
  let obsEmissive = 0x000000;
  let obsEmissiveInt = 0;
  let obsMetalness = 0.72;
  let obsRoughness = 0.32;
  if (map.theme === 'volcano') {
    rawObsTex = textures.volcanoBasalt;
    obsEmissive = 0x2b0a05;
    obsEmissiveInt = 0.35;
  } else if (map.theme === 'city_night') {
    rawObsTex = textures.obsCyber || textures.cityFacade;
    obsEmissive = 0x09314d;
    obsEmissiveInt = 0.42;
  } else if (map.theme === 'glacier') {
    rawObsTex = textures.obsCryo || textures.glacierIce;
    obsEmissive = 0x0c4a6e;
    obsEmissiveInt = 0.38;
    obsMetalness = 0.35;
    obsRoughness = 0.16;
  } else if (map.theme === 'stratosphere') {
    rawObsTex = textures.obsOrbital || textures.metalAirbase;
    obsEmissive = 0x1e293b;
    obsEmissiveInt = 0.18;
    obsMetalness = 0.85;
    obsRoughness = 0.22;
  } else if (map.theme === 'storm' || map.theme === 'abandoned_base') {
    rawObsTex = textures.obsStorm || textures.metalAirbase;
    obsEmissive = 0x0a2540;
    obsEmissiveInt = 0.24;
    obsMetalness = 0.82;
    obsRoughness = 0.34;
  }

  const obsTiledTex = makeTiledTexture(rawObsTex, 2.0, 2.0);
  const obsMat = new THREE.MeshStandardMaterial({
    color: obsTiledTex ? 0xffffff : p.terrainTint,
    map: obsTiledTex,
    bumpMap: textures.bumpTex,
    bumpScale: 0.35,
    metalness: obsMetalness,
    roughness: obsRoughness,
    emissive: obsEmissive,
    emissiveIntensity: obsEmissiveInt,
  });

  const futuristicTiled = makeTiledTexture(textures.obsFuturistic || textures.obsCyber || textures.metalAirbase, 2.0, 2.0);
  const futuristicMat = new THREE.MeshStandardMaterial({
    color: futuristicTiled ? 0xffffff : 0x22d3ee,
    map: futuristicTiled,
    bumpMap: textures.bumpTex,
    bumpScale: 0.32,
    metalness: 0.72,
    roughness: 0.28,
    emissive: 0x083344,
    emissiveIntensity: 0.32,
  });

  const solarBronzeTiled = makeTiledTexture(textures.obsSolarBronze || textures.obsCanyonBronze || textures.africanMonument, 1.8, 2.0);
  const solarBronzeMat = new THREE.MeshStandardMaterial({
    color: solarBronzeTiled ? 0xf6dfc0 : 0xd97706,
    map: solarBronzeTiled,
    bumpMap: textures.bumpTex,
    bumpScale: 0.48,
    metalness: 0.55,
    roughness: 0.38,
    emissive: 0x451a03,
    emissiveIntensity: 0.2,
  });

  const hydroSteelTiled = makeTiledTexture(textures.obsHydroSteel || textures.obsStorm || textures.metalAirbase, 2.0, 2.0);
  const hydroSteelMat = new THREE.MeshStandardMaterial({
    color: hydroSteelTiled ? 0xffffff : 0x475569,
    map: hydroSteelTiled,
    bumpMap: textures.bumpTex,
    bumpScale: 0.4,
    metalness: 0.78,
    roughness: 0.34,
    emissive: 0x0f172a,
    emissiveIntensity: 0.2,
  });

  const pagodaGoldTiled = makeTiledTexture(textures.obsPagodaGold || easternTex, 2.0, 2.0);
  const pagodaGoldMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pagodaGoldTiled,
    bumpMap: textures.bumpTex,
    bumpScale: 0.3,
    metalness: 0.45,
    roughness: 0.3,
    emissive: 0x450a0a,
    emissiveIntensity: 0.25,
  });

  const volcanoCalderaTiled = makeTiledTexture(
    textures.volcanoCaldera || textures.obsMagma || textures.volcanoBasalt,
    2.2,
    2.2
  );
  const volcanoCalderaMat = new THREE.MeshStandardMaterial({
    color: volcanoCalderaTiled ? 0xffffff : 0x3b1812,
    map: volcanoCalderaTiled,
    emissive: 0xff4500,
    emissiveMap: volcanoCalderaTiled,
    emissiveIntensity: 0.72,
    bumpMap: textures.bumpTex,
    bumpScale: 0.62,
    roughness: 0.56,
    metalness: 0.24,
  });

  const orbitalHullTiled = makeTiledTexture(
    textures.orbitalGateHull || textures.obsOrbital || textures.metalAirbase,
    3.0,
    1.2
  );
  const orbitalHullMat = new THREE.MeshStandardMaterial({
    color: orbitalHullTiled ? 0xffffff : 0x94a3b8,
    map: orbitalHullTiled,
    bumpMap: textures.bumpTex,
    bumpScale: 0.34,
    metalness: 0.82,
    roughness: 0.24,
    emissive: 0x0f172a,
    emissiveIntensity: 0.22,
  });

  const satelliteTiled = makeTiledTexture(
    textures.satelliteSolarGold || textures.obsOrbital || textures.metalAirbase,
    1.0,
    1.0
  );
  const satelliteMat = new THREE.MeshStandardMaterial({
    color: satelliteTiled ? 0xffffff : 0xd97706,
    map: satelliteTiled,
    metalness: 0.86,
    roughness: 0.2,
    emissive: 0x1e293b,
    emissiveIntensity: 0.14,
  });

  const pagodaWrapTiled = makeTiledTexture(
    textures.pagodaGateWrap || textures.obsPagodaGold || easternTex,
    2.5,
    1.4
  );
  const pagodaWrapMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: pagodaWrapTiled,
    bumpMap: textures.bumpTex,
    bumpScale: 0.32,
    metalness: 0.45,
    roughness: 0.32,
    emissive: 0x450a0a,
    emissiveIntensity: 0.22,
  });

  // Legacy terrestrial terrain, floors, biome dressing and ground landmarks have been removed from the production world builder.
  const militaryBlastEvents: MilitaryBlastEvent[] = [];


  const obstacles: ObstacleNode[] = [];
  const animatedArrows: AnimatedArrowNode[] = [];
  const biomeMats: BiomeMats = {
    primaryMat,
    obsMat,
    darkMat: darkMetalMat,
    timberMat,
    africanMat,
    easternMat,
    magmaMat,
    volcanoCalderaMat,
    orbitalHullMat,
    satelliteMat,
    pagodaWrapMat,
    futuristicMat,
    solarBronzeMat,
    hydroSteelMat,
    pagodaGoldMat,
    forbiddenTex,
  };

  const encounterSpecs = buildMapEncounterSpecs(map, profile.archGapRadius, profile.damageScale);
  for (const spec of encounterSpecs) {
    const obsNode = buildBiomeObstacle(
      spec,
      spline,
      map,
      biomeMats,
      p.ringAccent,
      animatedArrows
    );
    worldGroup.add(obsNode.group);
    obstacles.push(obsNode);
  }

  // 5b. Floating AA turrets removed for clean open-space flight (combat relies on rival starfighters & moving space hazards).
  const turrets: TurretNode[] = [];

  // 6. Open-space Start & Finish Orbital Beacons (3 bottom highway rails removed completely).
  const startPt = spline.getPointAt(0.014);
  const startTan = spline.getTangentAt(0.014).normalize();
  const startGantry = createStartFinishGantry(startPt, startTan, false, p.ringAccent, textures.orbitalGateHull ?? textures.obsOrbital, textures.bumpTex, lang);
  worldGroup.add(startGantry.group);

  const finishPt = spline.getPointAt(0.992);
  const finishTan = spline.getTangentAt(0.992).normalize();
  const finishGantry = createStartFinishGantry(finishPt, finishTan, true, 0xff5a1f, textures.orbitalGateHull ?? textures.obsOrbital, textures.bumpTex, lang);
  worldGroup.add(finishGantry.group);

  // Shared soft additive radial glow textures positioned BEHIND pickups (never slicing across or covering!)
  const makeRadialGlowTex = (inner: string, mid: string, outer: string) => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.42, mid);
    grad.addColorStop(0.76, outer);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  // Combat amber/crimson missile badge ("Г—1" rocket icon вЂ” ZERO green medkit "+" cross!)
  const makeRocketBadgeTex = () => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 128, 128);
    ctx.save();
    ctx.translate(64, 64);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.fillRect(-38, -38, 76, 76);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#f97316';
    ctx.strokeRect(-38, -38, 76, 76);
    ctx.restore();
    // Crisp white rocket silhouette + "Г—1" label
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Г—1', 64, 67);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // Soft cyan-gold holographic plasma halo behind energy crystal pickups
  const coinCoronaCanvas = document.createElement('canvas');
  coinCoronaCanvas.width = 128;
  coinCoronaCanvas.height = 128;
  const ccCtx = coinCoronaCanvas.getContext('2d')!;
  const ccGrad = ccCtx.createRadialGradient(64, 64, 12, 64, 64, 62);
  ccGrad.addColorStop(0.0, 'rgba(224, 249, 255, 0.22)');
  ccGrad.addColorStop(0.36, 'rgba(56, 232, 255, 0.36)');
  ccGrad.addColorStop(0.65, 'rgba(14, 165, 233, 0.26)');
  ccGrad.addColorStop(0.86, 'rgba(251, 191, 36, 0.14)');
  ccGrad.addColorStop(1.0, 'rgba(0, 0, 0, 0)');
  ccCtx.fillStyle = ccGrad;
  ccCtx.fillRect(0, 0, 128, 128);
  const coinGlowTex = new THREE.CanvasTexture(coinCoronaCanvas);
  coinGlowTex.colorSpace = THREE.SRGBColorSpace;
  const coinGlowMat = new THREE.SpriteMaterial({
    map: coinGlowTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // 7. Holographic Space Energy Crystals (+10 Flys each — replaces legacy gold coins & circles!)
  const gates: RingGateNode[] = [];
  const crystalShellMat = new THREE.MeshPhysicalMaterial({
    color: 0x38e8ff,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.92,
    metalness: 0.22,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.88,
  });
  const crystalCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    toneMapped: false,
  });
  const crystalWireMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
    toneMapped: false,
  });
  const crystalOuterGeo = new THREE.OctahedronGeometry(3.2, 0);
  crystalOuterGeo.scale(0.68, 1.48, 0.68);
  const crystalCoreGeo = new THREE.OctahedronGeometry(1.55, 0);
  crystalCoreGeo.scale(0.65, 1.38, 0.65);
  const crystalCageGeo = new THREE.OctahedronGeometry(3.95, 0);
  crystalCageGeo.scale(0.76, 1.56, 0.76);

  const gateCount = map.ringCount;
  for (let i = 0; i < gateCount; i++) {
    const t = 0.045 + (i / Math.max(1, gateCount - 1)) * 0.905;
    const pt = spline.getPointAt(t);
    const tan = spline.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, WORLD_UP).normalize();
    const up = new THREE.Vector3().crossVectors(right, tan).normalize();

    let offX = Math.sin(i * 1.15 + map.index) * 14.5;
    let offY = Math.cos(i * 0.9) * 5.2;

    for (const obs of obstacles) {
      if (Math.abs(obs.spec.t - t) < 0.032) {
        if (obs.spec.kind === 'blocked_climb_ridge') {
          offX = Math.sin(i * 1.15) * 10;
          offY = obs.spec.gapRadius + 5.6;
        } else if (obs.spec.kind === 'bridge_underpass_skim') {
          offX = obs.spec.offsetX;
          offY = obs.spec.offsetY - 6.8;
        } else if (obs.spec.kind === 'roller_crest_hills') {
          offX = obs.spec.offsetX;
          offY = obs.spec.offsetY + 5.2;
        } else if (
          obs.spec.kind === 'tunnel_shortcut_missile' ||
          obs.spec.kind === 'razor_canyon_slot' ||
          obs.spec.kind === 'closing_blast_doors' ||
          obs.spec.kind === 'jetstream_slingshot'
        ) {
          offX = obs.spec.offsetX;
          offY = obs.spec.offsetY;
        } else if (obs.spec.kind === 'aa_flak_curtain') {
          offX = obs.spec.offsetX >= 0 ? -13 : 13;
          offY = obs.spec.offsetY;
        } else {
          offX = obs.spec.offsetX >= 0 ? -15 : 15;
          offY = 2;
        }
      }
    }

    const center = pt.clone().addScaledVector(right, offX).addScaledVector(up, offY);
    const group = new THREE.Group();
    group.position.copy(center);
    group.lookAt(center.clone().add(tan));

    // Positioned cleanly BEHIND the full 5.2-radius coin spin sphere (z = +6.8 > 5.2) so rotation NEVER clips half!
    const glowSprite = new THREE.Sprite(coinGlowMat);
    glowSprite.position.set(0, 0, 6.8);
    glowSprite.scale.set(21, 21, 1);
    glowSprite.renderOrder = -2;
    group.add(glowSprite);

    const coinPivot = new THREE.Group();
    const crystalShell = new THREE.Mesh(crystalOuterGeo, crystalShellMat);
    crystalShell.renderOrder = 2;
    coinPivot.add(crystalShell);
    const crystalCore = new THREE.Mesh(crystalCoreGeo, crystalCoreMat);
    crystalCore.renderOrder = 3;
    coinPivot.add(crystalCore);
    const crystalCage = new THREE.Mesh(crystalCageGeo, crystalWireMat);
    crystalCage.renderOrder = 4;
    coinPivot.add(crystalCage);

    group.add(coinPivot);
    worldGroup.add(group);

    gates.push({
      index: i,
      t,
      center,
      radius: 10.8,
      group,
      innerMesh: coinPivot,
      glowSprite,
      passed: false,
      kind: 'coin',
    });
  }

  // 7b. Risk-Reward Collectible 3D In-Flight Missile Pickups (high climb в†‘, crimson water/lava danger в†“, side tunnels!)
  const pickupCount = computeMapMissilePickupCount(map.courseLengthMeters, tier);
  const stopPresets: Record<number, number[]> = {
    2: [0.3, 0.72],
    3: [0.22, 0.52, 0.81],
    4: [0.18, 0.4, 0.63, 0.84],
    5: [0.16, 0.34, 0.52, 0.7, 0.85],
  };
  const missileTStops = stopPresets[pickupCount] ?? stopPresets[2];
  const surfaceDanger = getMapSurfaceDangerKind(map);

  const mGlowTex = makeRadialGlowTex(
    'rgba(255, 224, 178, 0.76)',
    'rgba(249, 115, 22, 0.48)',
    'rgba(244, 63, 94, 0.16)'
  );
  const mGlowMat = new THREE.SpriteMaterial({
    map: mGlowTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const mRedGlowTex = makeRadialGlowTex(
    'rgba(255, 195, 200, 0.88)',
    'rgba(239, 68, 68, 0.68)',
    'rgba(185, 28, 28, 0.25)'
  );
  const mRedGlowMat = new THREE.SpriteMaterial({
    map: mRedGlowTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const rocketBadgeTex = makeRocketBadgeTex();
  const rocketBadgeMat = new THREE.SpriteMaterial({
    map: rocketBadgeTex,
    transparent: true,
    depthWrite: false,
  });

  const mBodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x334155,
    emissiveIntensity: 0.45,
    metalness: 0.55,
    roughness: 0.22,
  });
  const mDangerBodyMat = new THREE.MeshStandardMaterial({
    color: 0xff2b3d,
    emissive: 0xdc2626,
    emissiveIntensity: 1.05,
    metalness: 0.4,
    roughness: 0.2,
  });
  const mNoseMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xf43f5e,
    emissiveIntensity: 0.9,
    metalness: 0.35,
    roughness: 0.24,
  });
  const mFinMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.75,
    metalness: 0.5,
    roughness: 0.25,
  });
  const mTunnelShellMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    emissive: 0x0f172a,
    emissiveIntensity: 0.32,
    metalness: 0.78,
    roughness: 0.24,
  });
  const mTunnelGlowMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const mTunnelWarnMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const mDangerHaloMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
  const mHaloMat = new THREE.MeshBasicMaterial({ color: 0xf97316 });
  const mBodyGeo = new THREE.CylinderGeometry(0.82, 0.88, 6.2, 12);
  const mNoseGeo = new THREE.ConeGeometry(0.82, 2.4, 12);
  const mFinGeo = new THREE.BoxGeometry(3.1, 1.75, 0.26);
  const mHaloGeo = new THREE.TorusGeometry(6.8, 0.28, 6, 4);

  const challengeCycle: MissilePickupChallengeKind[] = ['high_climb', 'tunnel_risk', 'low_dive'];

  for (let mIdx = 0; mIdx < missileTStops.length; mIdx++) {
    let t = missileTStops[mIdx];
    const challenge = challengeCycle[(mIdx + (map.index % 2)) % challengeCycle.length];

    for (let attempt = 0; attempt < 3; attempt++) {
      const clash = obstacles.some((obs) => Math.abs(obs.spec.t - t) < 0.036);
      if (!clash) break;
      t = Math.min(0.89, t + 0.022);
    }

    const pt = spline.getPointAt(t);
    const tan = spline.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, WORLD_UP).normalize();
    const up = new THREE.Vector3().crossVectors(right, tan).normalize();

    const sideSign = (mIdx + map.index) % 2 === 0 ? 1 : -1;
    let offX = sideSign * (15.5 + (mIdx % 2) * 3.0);
    let offY = 6.0;

    if (challenge === 'high_climb') {
      // High-altitude missile climb: burns cruise speed vs rivals in exchange for a lethal rocket!
      offX = sideSign * (10.5 + (mIdx % 2) * 4.0);
      offY = 21.0;
    } else if (challenge === 'low_dive') {
      // Danger surface skim over water/lava (glows red on ocean/lava maps!)
      offX = sideSign * (13.0 + (mIdx % 2) * 3.5);
      offY = -14.8;
    } else {
      // Carved mountain/armor side tunnel with glowing entry chevrons
      offX = sideSign * 16.5;
      offY = mIdx % 2 === 0 ? 4.5 : -4.5;
    }

    const center = pt.clone().addScaledVector(right, offX).addScaledVector(up, offY);
    const group = new THREE.Group();
    group.position.copy(center);
    group.lookAt(center.clone().add(tan));

    const isRedSurfaceDanger = challenge === 'low_dive' && surfaceDanger !== 'none';
    const glowSprite = new THREE.Sprite(isRedSurfaceDanger ? mRedGlowMat : mGlowMat);
    glowSprite.position.set(0, 0, 2.2);
    glowSprite.scale.set(isRedSurfaceDanger ? 28 : 24, isRedSurfaceDanger ? 28 : 24, 1);
    glowSprite.renderOrder = -2;
    group.add(glowSprite);

    const rocketPivot = new THREE.Group();
    const rocketModel = new THREE.Group();
    const bodyMesh = new THREE.Mesh(mBodyGeo, isRedSurfaceDanger ? mDangerBodyMat : mBodyMat);
    bodyMesh.renderOrder = 2;
    rocketModel.add(bodyMesh);

    const noseMesh = new THREE.Mesh(mNoseGeo, mNoseMat);
    noseMesh.position.y = 4.1;
    noseMesh.renderOrder = 2;
    rocketModel.add(noseMesh);

    const finA = new THREE.Mesh(mFinGeo, isRedSurfaceDanger ? mNoseMat : mFinMat);
    finA.position.y = -2.35;
    finA.renderOrder = 2;
    rocketModel.add(finA);
    const finB = new THREE.Mesh(mFinGeo, isRedSurfaceDanger ? mNoseMat : mFinMat);
    finB.position.y = -2.35;
    finB.rotation.y = Math.PI / 2;
    finB.renderOrder = 2;
    rocketModel.add(finB);

    rocketModel.rotation.z = -Math.PI * 0.2;
    rocketPivot.add(rocketModel);

    const outerHalo = new THREE.Mesh(mHaloGeo, isRedSurfaceDanger ? mDangerHaloMat : mHaloMat);
    outerHalo.rotation.z = Math.PI / 4;
    group.add(outerHalo);

    const rocketBadge = new THREE.Sprite(rocketBadgeMat);
    rocketBadge.position.set(5.8, 5.4, -0.5);
    rocketBadge.scale.set(5.8, 5.8, 1);
    rocketBadge.renderOrder = 4;
    group.add(rocketBadge);

    group.add(rocketPivot);
    worldGroup.add(group);

    if (challenge === 'high_climb') {
      // Smooth translucent rising cyan/gold UP-arrows underneath high missile climb
      const flareCol = new THREE.Group();
      flareCol.position.copy(center);
      flareCol.lookAt(center.clone().add(tan));
      for (let step = 1; step <= 3; step++) {
        const arrow = createTranslucentArrowMesh(step === 1 ? 0xfbbf24 : 0x38bdf8, 'up', 1.85, 0.84);
        const baseY = -step * 5.2;
        arrow.group.position.set(0, baseY, 0);
        flareCol.add(arrow.group);
        animatedArrows.push({
          obj: arrow.group,
          mat: arrow.mat,
          axis: 'y',
          dir: 1,
          basePos: baseY,
          phase: step * 0.85 + mIdx,
          baseOpacity: 0.84,
        });
      }
      worldGroup.add(flareCol);
    } else if (challenge === 'low_dive') {
      // Translucent RED/gold DOWN-arrows pointing directly toward low surface-skim rocket!
      const diveFrame = new THREE.Group();
      diveFrame.position.copy(center);
      diveFrame.lookAt(center.clone().add(tan));
      const arrowColor = isRedSurfaceDanger ? 0xff2b3d : 0xfbbf24;
      for (let step = 1; step <= 2; step++) {
        const arrow = createTranslucentArrowMesh(arrowColor, 'down', 2.0, 0.88);
        const baseY = 5.4 + step * 3.8;
        arrow.group.position.set(0, baseY, 0);
        diveFrame.add(arrow.group);
        animatedArrows.push({
          obj: arrow.group,
          mat: arrow.mat,
          axis: 'y',
          dir: -1,
          basePos: baseY,
          phase: step * 0.8 + mIdx,
          baseOpacity: 0.88,
        });
      }
      for (const sx of [-10.8, 10.8]) {
        const buoy = new THREE.Mesh(new THREE.OctahedronGeometry(2.4, 0), mNoseMat);
        buoy.position.set(sx, 0, 0);
        diveFrame.add(buoy);
      }
      worldGroup.add(diveFrame);
    } else {
      // Open asteroid-scree shortcut: a risky side line marked by drifting fragments, never an arch or tunnel.
      const debrisGroup = new THREE.Group();
      debrisGroup.position.copy(center);
      debrisGroup.lookAt(center.clone().add(tan));
      for (let fragment = 0; fragment < 7; fragment++) {
        const angle = fragment * 2.399;
        const radius = 4.5 + (fragment % 3) * 2.2;
        const rock = new THREE.Mesh(
          new THREE.IcosahedronGeometry(1.7 + (fragment % 3) * 0.9, 1),
          fragment % 2 ? mTunnelShellMat : mBodyMat
        );
        rock.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.8, (fragment - 3) * 4.2);
        rock.rotation.set(angle * 0.7, angle, angle * 0.35);
        debrisGroup.add(rock);
      }
      const intoDir = offX >= 0 ? 'right' : 'left';
      const sideArrow = createTranslucentArrowMesh(0x38bdf8, intoDir, 1.8, 0.88);
      sideArrow.group.position.set(-Math.sign(offX) * 10, 0, -18);
      debrisGroup.add(sideArrow.group);
      animatedArrows.push({
        obj: sideArrow.group,
        mat: sideArrow.mat,
        axis: 'x',
        dir: Math.sign(offX) || 1,
        basePos: -Math.sign(offX) * 10,
        phase: mIdx * 0.9,
        baseOpacity: 0.88,
      });
      worldGroup.add(debrisGroup);
    }

    gates.push({
      index: gateCount + mIdx,
      t,
      center,
      radius: challenge === 'tunnel_risk' ? 8.8 : 9.4,
      group,
      innerMesh: rocketPivot,
      glowSprite,
      passed: false,
      kind: 'missile',
      challengeKind: challenge,
    });
  }

  // ZERO artificial 3D cloud blobs anywhere!
  void cloudGroup;

  // ambientParticles is the production starfield returned by buildSpaceEnvironment().
  return {
    spline,
    splineLength,
    gates,
    obstacles,
    animatedArrows,
    turrets,
    militaryBlastEvents,
    startLights: startGantry.lights,
    skyMesh,
    waterTex,
    ambientParticles,
    seaSurfaceMesh,
  };
}
