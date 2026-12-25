import * as THREE from 'three';
import { MapDef } from './airCatalog';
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
  lang: 'ru' | 'en' = 'ru'
): { group: THREE.Group; lights: THREE.MeshBasicMaterial[] } {
  const g = new THREE.Group();
  g.position.copy(pos);
  const target = pos.clone().add(tangent);
  g.lookAt(target);

  const lights: THREE.MeshBasicMaterial[] = [];
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.78,
    roughness: 0.28,
  });
  const trimSteelMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    metalness: 0.84,
    roughness: 0.22,
  });
  const stripeMat = new THREE.MeshBasicMaterial({ color: accentHex });
  const thrusterMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const goldFlagMat = new THREE.MeshBasicMaterial({ color: isFinish ? 0xff5a1f : 0xfbbf24 });

  const span = 40;
  const h = 44;
  for (const s of [-1, 1]) {
    // Sleek sculpted hex-column pylon + swept aero wing fin
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.5, h, 8), pillarMat);
    pylon.position.set(s * span, 0, 0);
    g.add(pylon);

    const aeroWing = new THREE.Mesh(new THREE.BoxGeometry(11, 2.6, 5.4), trimSteelMat);
    aeroWing.position.set(s * (span + 5.5), h * 0.44, 0);
    aeroWing.rotation.z = s * 0.22;
    g.add(aeroWing);

    // Swept angled diagonal racing strut
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 16, 6), trimSteelMat);
    brace.position.set(s * (span - 4.8), h * 0.38, 0);
    brace.rotation.z = s * -0.78;
    g.add(brace);

    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.75, h * 0.84, 3.8), stripeMat);
    glow.position.set(s * (span - 1.45), 0, 0);
    g.add(glow);

    // Decorative corner pennant spire + glowing beacon
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.4, 8.5, 6), goldFlagMat);
    spire.position.set(s * (span + 1.5), h * 0.5 + 5.5, 0);
    g.add(spire);

    const hoverPod = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 1.5, 3.4, 8), pillarMat);
    hoverPod.position.set(s * span, -h * 0.5 - 1.7, 0);
    g.add(hoverPod);

    const jet = new THREE.Mesh(new THREE.ConeGeometry(1.6, 4.4, 8), thrusterMat);
    jet.rotation.x = Math.PI;
    jet.position.set(s * span, -h * 0.5 - 4.9, 0);
    g.add(jet);
  }

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 6, 4.4, 4.0), pillarMat);
  topBeam.position.set(0, h * 0.5, 0);
  g.add(topBeam);

  const botBeam = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 5, 2.2, 3.2), pillarMat);
  botBeam.position.set(0, -h * 0.5, 0);
  g.add(botBeam);

  const bannerTex = createCheckeredBannerTexture(
    isFinish ? (lang === 'en' ? 'FINISH' : 'ФИНИШ') : lang === 'en' ? 'START' : 'СТАРТ',
    isFinish ? '#ff5a1f' : '#38bdf8'
  );
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(38, 9.2),
    new THREE.MeshBasicMaterial({ map: bannerTex })
  );
  banner.position.set(0, h * 0.5 + 0.6, 2.2);
  g.add(banner);
  const bannerBack = new THREE.Mesh(
    new THREE.PlaneGeometry(38, 9.2),
    new THREE.MeshBasicMaterial({ map: bannerTex })
  );
  bannerBack.position.set(0, h * 0.5 + 0.6, -2.2);
  bannerBack.rotation.y = Math.PI;
  g.add(bannerBack);

  if (!isFinish) {
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      lights.push(mat);
      const pod = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), mat);
      pod.position.set((i - 1) * 5.4, h * 0.5 - 5.2, -2.3);
      g.add(pod);
    }
  } else {
    for (const s of [-1, 1]) {
      const finishWing = new THREE.Mesh(
        new THREE.BoxGeometry(16, 2.2, 2.8),
        new THREE.MeshBasicMaterial({ color: 0xff5a1f })
      );
      finishWing.position.set(s * 18, 4, 0);
      finishWing.rotation.z = s * -0.52;
      g.add(finishWing);
    }
  }

  return { group: g, lights };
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
 * Creates a true sculpted mountain/rock/ice/bunker massif with a carved front-to-back
 * arched cave tunnel cutout, stalactites, interior guide strips, and clear exit silhouette.
 */
function buildSculptedCaveMassif(
  boreR: number,
  tunnelLen: number,
  shellMat: THREE.Material,
  innerGlowMat: THREE.Material,
  accentMat: THREE.Material,
  seed: number,
  addStalactites = true
): THREE.Group {
  const cave = new THREE.Group();
  const outer = new THREE.Shape();
  const w = boreR + 13.5;
  const hTop = boreR + 14.5;
  const hBot = -boreR - 18;

  // Organic craggy mountain massif exterior silhouette
  outer.moveTo(-w * 1.18, hBot);
  outer.lineTo(-w * 1.12, -boreR * 0.15);
  outer.lineTo(-w * 0.96, boreR * 0.72 + Math.sin(seed) * 1.8);
  outer.lineTo(-w * 0.56, hTop * 0.92 + Math.cos(seed * 1.7) * 2.2);
  outer.lineTo(-w * 0.12, hTop + 3.2 + Math.sin(seed * 2.3) * 1.5);
  outer.lineTo(w * 0.34, hTop * 0.96 + Math.cos(seed * 1.1) * 2.0);
  outer.lineTo(w * 0.78, hTop * 0.78 + Math.sin(seed * 2.9) * 1.6);
  outer.lineTo(w * 1.1, boreR * 0.12);
  outer.lineTo(w * 1.18, hBot);
  outer.closePath();

  // Carved arched cave opening hole (entrance & exit visible straight through!)
  const hole = new THREE.Path();
  const segs = 16;
  for (let s = 0; s <= segs; s++) {
    const ang = (s / segs) * Math.PI * 2;
    const jitter = 1 + Math.sin(ang * 3 + seed) * 0.055;
    const hx = Math.cos(ang) * boreR * jitter;
    const hy = Math.sin(ang) * (boreR * (ang > 0 && ang < Math.PI ? 1.02 : 0.88)) * jitter;
    if (s === 0) hole.moveTo(hx, hy);
    else hole.lineTo(hx, hy);
  }
  outer.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: tunnelLen,
    bevelEnabled: true,
    bevelThickness: 2.2,
    bevelSize: 1.4,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.translate(0, 0, -tunnelLen * 0.5);
  normalizeExtrudeUvs(geo, 105);
  const massif = new THREE.Mesh(geo, shellMat);
  cave.add(massif);

  // Subtle recessed interior cave lighting rails along floor & vaulted ribs (guides eye straight through to exit!)
  for (const sx of [-boreR * 0.56, boreR * 0.56]) {
    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.45, tunnelLen + 2.8),
      innerGlowMat
    );
    rail.position.set(sx, -boreR * 0.76, 0);
    cave.add(rail);
  }

  // Faceted chamfered square entrance & exit frame accents (warm golden mouth, cyan exit glow!)
  for (const zPos of [-tunnelLen * 0.5 - 1.3, 0, tunnelLen * 0.5 + 1.3]) {
    const rimMat = zPos < 0 ? accentMat : innerGlowMat;
    const segLen = boreR * 1.15;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(segLen, 0.55, 0.85), rimMat);
    topBar.position.set(0, boreR * 0.96, zPos);
    cave.add(topBar);
    const botBar = new THREE.Mesh(new THREE.BoxGeometry(segLen * 1.25, 0.5, 0.85), rimMat);
    botBar.position.set(0, -boreR * 0.84, zPos);
    cave.add(botBar);
  }

  // Organic stalactites hanging around mouth lip (outside safe boreR clearance!)
  if (addStalactites) {
    for (const zSide of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        if (i === 0) continue;
        const angle = Math.PI * 0.5 + i * 0.34;
        const coneH = 2.6 + ((Math.abs(i * 7 + seed) % 3) * 0.9);
        const stal = new THREE.Mesh(
          new THREE.ConeGeometry(0.95, coneH, 6),
          shellMat
        );
        stal.rotation.x = Math.PI;
        stal.position.set(
          Math.cos(angle) * (boreR + 0.9),
          Math.sin(angle) * (boreR + 0.9) - 0.8,
          zSide * (tunnelLen * 0.5 + 0.4)
        );
        cave.add(stal);
      }
    }
  }
  return cave;
}

/**
 * Builds a hollow chamfered neon square/diamond speed frame (Antarctica-inspired, zero circular rings!).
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
  const beaconMat = new THREE.MeshBasicMaterial({ color: glowAccentHex });
  const hazardMat = new THREE.MeshBasicMaterial({ color: 0xff3b1f });
  const hazardYellowMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });
  const cyanLaserMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const emeraldLaserMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  const lavaMat = mats.magmaMat;
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    metalness: 0.84,
    roughness: 0.16,
  });
  const anodizedTealMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0e7490,
    emissiveIntensity: 0.38,
    metalness: 0.72,
    roughness: 0.22,
  });
  const anodizedCobaltMat = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    emissive: 0x1d4ed8,
    emissiveIntensity: 0.4,
    metalness: 0.72,
    roughness: 0.22,
  });
  const alertOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xc2410c,
    emissiveIntensity: 0.42,
    metalness: 0.62,
    roughness: 0.26,
  });

  const addCornerBeacons = (ringR: number, beaconColorMat: THREE.Material) => {
    for (let b = 0; b < 4; b++) {
      const ang = (b * Math.PI) / 2 + Math.PI / 4;
      const orb = new THREE.Mesh(new THREE.SphereGeometry(1.55, 10, 8), beaconColorMat);
      orb.position.set(Math.cos(ang) * ringR, Math.sin(ang) * ringR, 0);
      group.add(orb);
    }
  };

  const theme = map.theme;
  const variant = spec.variant ?? 0;

  const techSurfaceMat =
    theme === 'desert' || theme === 'forest'
      ? anodizedCobaltMat
      : theme === 'canyon'
      ? anodizedTealMat
      : theme === 'city_sunset'
      ? mats.pagodaWrapMat
      : theme === 'volcano'
      ? alertOrangeMat
      : theme === 'stratosphere'
      ? mats.orbitalHullMat
      : theme === 'storm' || theme === 'abandoned_base'
      ? mats.hydroSteelMat
      : mats.futuristicMat;

  const secondarySurfaceMat =
    theme === 'canyon'
      ? anodizedTealMat
      : theme === 'desert' || theme === 'forest'
      ? anodizedCobaltMat
      : theme === 'volcano'
      ? alertOrangeMat
      : theme === 'stratosphere'
      ? mats.orbitalHullMat
      : variant % 2 === 1
      ? mats.futuristicMat
      : techSurfaceMat;

  const addHoverPod = (parent: THREE.Object3D, x: number, y: number, z: number, colorHex: number, scale = 1) => {
    const pod = new THREE.Mesh(
      new THREE.CylinderGeometry(1.7 * scale, 1.05 * scale, 2.2 * scale, 8),
      mats.darkMat
    );
    pod.position.set(x, y, z);
    parent.add(pod);
    const jet = new THREE.Mesh(
      new THREE.ConeGeometry(1.2 * scale, 3.3 * scale, 8),
      new THREE.MeshBasicMaterial({ color: colorHex })
    );
    jet.rotation.x = Math.PI;
    jet.position.set(x, y - 2.5 * scale, z);
    parent.add(jet);
  };

  const isNavalSeaTheme = theme === 'storm';

  if (spec.kind === 'blocked_climb_ridge') {
    // 1. Sculpted Air-Path Break / Ski-Jump Cliff Rampart (ZERO ugly cube!)
    const crestY = spec.gapRadius;
    const wallMat =
      theme === 'canyon' || theme === 'desert' || theme === 'forest'
        ? mats.primaryMat
        : theme === 'glacier'
        ? mats.obsMat
        : theme === 'volcano'
        ? mats.volcanoCalderaMat
        : techSurfaceMat;
    const rimMat = theme === 'volcano' ? hazardMat : hazardYellowMat;

    // Sweeping sloped cliff jump profile extruded across track width!
    const rampShape = new THREE.Shape();
    rampShape.moveTo(-36, -42); // back-left base deep below corridor
    rampShape.lineTo(14, -42);  // sheer vertical drop cliff face after crest!
    rampShape.lineTo(12, crestY);
    rampShape.quadraticCurveTo(-4, crestY - 1.2, -34, -22); // smooth launch ski-jump curve!
    rampShape.closePath();

    const rampGeo = new THREE.ExtrudeGeometry(rampShape, {
      depth: 74,
      bevelEnabled: true,
      bevelThickness: 2.2,
      bevelSize: 1.5,
      bevelSegments: 2,
    });
    rampGeo.translate(0, 0, -37);
    rampGeo.rotateY(-Math.PI / 2); // ramp apron faces -Z (approaching pilot climbs smoothly up to +Z crest!)
    normalizeExtrudeUvs(rampGeo, 105);
    const rampMesh = new THREE.Mesh(rampGeo, wallMat);
    group.add(rampMesh);

    // Sculpted flanking geological rock buttresses framing the jump ramp
    for (const s of [-1, 1]) {
      const peakShape = new THREE.Shape();
      peakShape.moveTo(-14, -40);
      peakShape.lineTo(-9, crestY + 12);
      peakShape.lineTo(3, crestY + 16);
      peakShape.lineTo(11, -40);
      peakShape.closePath();
      const peakGeo = new THREE.ExtrudeGeometry(peakShape, {
        depth: 22,
        bevelEnabled: true,
        bevelThickness: 1.6,
        bevelSize: 1.1,
        bevelSegments: 2,
      });
      peakGeo.translate(s * 38, 0, -11);
      normalizeExtrudeUvs(peakGeo, 95);
      group.add(new THREE.Mesh(peakGeo, wallMat));
    }

    // Glowing amber ski-jump runway guide strips climbing the curved apron toward the lip!
    for (const lx of [-18, 0, 18]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.75, 42), rimMat);
      strip.position.set(lx, crestY - 12.2, -10.5);
      strip.rotation.x = -0.58; // matches upward slope along +Z
      group.add(strip);
    }

    // Glowing jump-lip chevron strip right at crest launch edge
    const lipBar = new THREE.Mesh(new THREE.BoxGeometry(72, 1.5, 3.2), rimMat);
    lipBar.position.set(0, crestY - 0.1, 11.2);
    group.add(lipBar);

    // Smooth translucent floating UP chevron arrows guiding sky-jump climb OVER crest
    for (let ai = 0; ai < 3; ai++) {
      const arrow = createTranslucentArrowMesh(0x38bdf8, 'up', 2.25, 0.85);
      const baseY = crestY + 4.2 + ai * 4.2;
      arrow.group.position.set(0, baseY, 1.5);
      group.add(arrow.group);
      animatedArrows.push({
        obj: arrow.group,
        mat: arrow.mat,
        axis: 'y',
        dir: 1,
        basePos: baseY,
        phase: ai * 0.9 + spec.id,
        baseOpacity: 0.85,
      });
    }
  } else if (spec.kind === 'tunnel_shortcut_missile') {
    // 2. Realistic Sculpted Cave Tunnel (true entrance & exit!) + Jagged Flank Ridge (ZERO cubes!)
    const boreR = Math.max(7.6, spec.gapRadius);
    const tunnelX = spec.offsetX;
    const tunnelY = spec.offsetY;
    const blockerSign = tunnelX >= 0 ? -1 : 1;
    // Keep the opposite-flank ridge outside the central flight lane.
    // Its world-space center matches the collision volume in obstaclePhysics.ts.
    const blockerCenterX = blockerSign * 30 - tunnelX;
    const blockerTopY = 13.5;

    const wallMat =
      theme === 'canyon' || theme === 'desert' || theme === 'forest'
        ? mats.primaryMat
        : theme === 'glacier'
        ? mats.obsMat
        : theme === 'volcano'
        ? mats.volcanoCalderaMat
        : techSurfaceMat;
    const caveGlowMat = theme === 'volcano' ? hazardMat : hazardYellowMat;

    // Jagged sculpted mountain ridge blocking opposite main flank (no cube!)
    const flankShape = new THREE.Shape();
    flankShape.moveTo(-18, -32);
    flankShape.lineTo(-14, blockerTopY - 17);
    flankShape.lineTo(-5, blockerTopY - 2);
    flankShape.lineTo(4, blockerTopY - 7);
    flankShape.lineTo(13, blockerTopY);
    flankShape.lineTo(18, -32);
    flankShape.closePath();
    const flankGeo = new THREE.ExtrudeGeometry(flankShape, {
      depth: 22,
      bevelEnabled: true,
      bevelThickness: 2.0,
      bevelSize: 1.5,
      bevelSegments: 2,
    });
    flankGeo.translate(blockerCenterX, -tunnelY, -11);
    normalizeExtrudeUvs(flankGeo, 100);
    group.add(new THREE.Mesh(flankGeo, wallMat));

    // Real carved continuous mountain cave massif with entrance, interior glow, stalactites & bright exit!
    const caveMassif = buildSculptedCaveMassif(
      boreR,
      36,
      wallMat,
      cyanLaserMat,
      caveGlowMat,
      spec.id * 1.9 + map.index,
      theme !== 'city_night' && theme !== 'stratosphere'
    );
    group.add(caveMassif);

    // Glowing +1 Rocket collectible visual hovering right inside cave belly
    const rocketVisual = new THREE.Group();
    const rBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.72, 4.8, 10),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.6, roughness: 0.2 })
    );
    const rNose = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.0, 10), hazardMat);
    rNose.position.y = 3.4;
    rocketVisual.add(rBody, rNose);
    rocketVisual.rotation.z = -Math.PI * 0.18;
    rocketVisual.position.set(0, 0, -2);
    group.add(rocketVisual);
    spinPivots.push(rocketVisual);
    bonusVisual = rocketVisual;

    // Translucent directional arrows pointing INTO cave mouth
    const intoDir = tunnelX >= 0 ? 'right' : 'left';
    for (let ai = 0; ai < 2; ai++) {
      const arrow = createTranslucentArrowMesh(0xfbbf24, intoDir, 1.65, 0.82);
      const bx = -Math.sign(tunnelX) * (boreR + 5.2 + ai * 3.8);
      arrow.group.position.set(bx, 0, -20.5);
      group.add(arrow.group);
      animatedArrows.push({
        obj: arrow.group,
        mat: arrow.mat,
        axis: 'x',
        dir: Math.sign(tunnelX) || 1,
        basePos: bx,
        phase: ai * 0.85 + spec.id,
        baseOpacity: 0.82,
      });
    }
  } else if (spec.kind === 'roller_crest_hills') {
    // 3. Smooth Sculpted Roller-Coaster Wave Crest ("Горки") — ZERO boxy slabs!
    const spanW = spec.gapRadius * 2;
    const hillMat =
      theme === 'forest' || theme === 'canyon' || theme === 'desert'
        ? mats.primaryMat
        : theme === 'glacier'
        ? mats.obsMat
        : techSurfaceMat;

    const waveShape = new THREE.Shape();
    waveShape.moveTo(-26, -40);
    waveShape.quadraticCurveTo(-13, -6, 0, -0.2);
    waveShape.quadraticCurveTo(13, -6, 26, -40);
    waveShape.closePath();

    const waveGeo = new THREE.ExtrudeGeometry(waveShape, {
      depth: spanW,
      bevelEnabled: true,
      bevelThickness: 1.5,
      bevelSize: 1.2,
      bevelSegments: 2,
      curveSegments: 14,
    });
    waveGeo.translate(0, 0, -spanW * 0.5);
    waveGeo.rotateY(-Math.PI / 2);
    normalizeExtrudeUvs(waveGeo, 105);
    group.add(new THREE.Mesh(waveGeo, hillMat));

    const crestLine = new THREE.Mesh(
      new THREE.BoxGeometry(spanW * 0.94, 1.0, 2.2),
      theme === 'glacier' ? emeraldLaserMat : hazardYellowMat
    );
    crestLine.position.set(0, -0.05, 0);
    group.add(crestLine);

    for (let ai = 0; ai < 2; ai++) {
      const arrow = createTranslucentArrowMesh(0x34d399, 'up', 1.75, 0.78);
      const baseY = 3.2 + ai * 3.6;
      arrow.group.position.set(0, baseY, -7);
      group.add(arrow.group);
      animatedArrows.push({
        obj: arrow.group,
        mat: arrow.mat,
        axis: 'y',
        dir: 1,
        basePos: baseY,
        phase: ai * 0.75 + spec.id,
        baseOpacity: 0.78,
      });
    }
  } else if (spec.kind === 'razor_canyon_slot') {
    // 4. Dramatic Diagonal Knife-Edge Cliff Crack ("НА КРЫЛО" — tilt plane to slice cleanly!)
    const halfW = spec.gapRadius;
    const tilt = spec.tiltAngle ?? 0.52;
    const slotGroup = new THREE.Group();
    slotGroup.rotation.z = tilt;

    const wallMat =
      theme === 'canyon' || theme === 'desert' || theme === 'forest'
        ? mats.primaryMat
        : theme === 'city_sunset'
        ? mats.pagodaWrapMat
        : theme === 'glacier'
        ? mats.obsMat
        : theme === 'volcano'
        ? mats.volcanoCalderaMat
        : techSurfaceMat;
    const beamMat = theme === 'city_sunset' ? hazardYellowMat : cyanLaserMat;
    const wallTop = spec.pillarTopY;

    for (const s of [-1, 1]) {
      // Tapered jagged spire silhouette (not boxy twin pillars!)
      const fang = new THREE.Shape();
      fang.moveTo(0, -56);
      fang.lineTo(s * 24, -56);
      fang.lineTo(s * 20, -6);
      fang.lineTo(s * 12, wallTop - 2);
      fang.lineTo(s * 2.5, wallTop + 6);
      fang.lineTo(-s * 0.3, wallTop - 4);
      fang.lineTo(0, -8);
      fang.closePath();

      const fangGeo = new THREE.ExtrudeGeometry(fang, {
        depth: 13,
        bevelEnabled: true,
        bevelThickness: 1.5,
        bevelSize: 1.0,
        bevelSegments: 2,
      });
      fangGeo.translate(s * halfW, 0, -6.5);
      normalizeExtrudeUvs(fangGeo, 100);
      slotGroup.add(new THREE.Mesh(fangGeo, wallMat));

      // Glowing razor edge neon blade guiding wing alignment angle
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.85, wallTop + 46, 14.5), beamMat);
      blade.position.set(s * (halfW + 0.2), (wallTop - 46) * 0.5 + 8, 0);
      slotGroup.add(blade);
    }

    const arrow = createTranslucentArrowMesh(0x38bdf8, 'forward', 1.85, 0.8);
    arrow.group.position.set(0, 1.0, -7.5);
    slotGroup.add(arrow.group);
    animatedArrows.push({
      obj: arrow.group,
      mat: arrow.mat,
      axis: 'z',
      dir: 1,
      basePos: -7.5,
      phase: spec.id * 0.7,
      baseOpacity: 0.8,
    });
    group.add(slotGroup);
  } else if (spec.kind === 'closing_blast_doors') {
    // 5. Heavy Chamfered Bunker Arch + Interlocking Trapezoidal Blast Jaws
    const openHalfW = spec.gapRadius;
    doorBaseHalfGap = openHalfW;

    const frameMat = mats.darkMat;
    const doorFaceMat = theme === 'volcano' ? mats.volcanoCalderaMat : techSurfaceMat;
    const housingFrame = buildNeonSquareFrame(openHalfW + 17.5, 2.6, 6.2, frameMat);
    group.add(housingFrame);

    const buildJaw = (side: -1 | 1) => {
      const jaw = new THREE.Group();
      const jawShape = new THREE.Shape();
      // Interlocking beveled chevron blade shape (NOT a flat cube!)
      jawShape.moveTo(0, -15);
      jawShape.lineTo(side * 15, -15);
      jawShape.lineTo(side * 15, 15);
      jawShape.lineTo(0, 15);
      jawShape.lineTo(-side * 4.2, 0); // biting chevron edge pointing inward!
      jawShape.closePath();

      const jawGeo = new THREE.ExtrudeGeometry(jawShape, {
        depth: 4.4,
        bevelEnabled: true,
        bevelThickness: 0.8,
        bevelSize: 0.6,
        bevelSegments: 2,
      });
      jawGeo.translate(0, 0, -2.2);
      normalizeExtrudeUvs(jawGeo, 75);
      jaw.add(new THREE.Mesh(jawGeo, doorFaceMat));

      const edgeTop = new THREE.Mesh(new THREE.BoxGeometry(1.1, 15.8, 5.2), hazardMat);
      edgeTop.position.set(-side * 2.1, 7.5, 0);
      edgeTop.rotation.z = side * 0.27;
      const edgeBot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 15.8, 5.2), hazardMat);
      edgeBot.position.set(-side * 2.1, -7.5, 0);
      edgeBot.rotation.z = -side * 0.27;
      jaw.add(edgeTop, edgeBot);

      jaw.position.set(side * (openHalfW + 8), 0, 0);
      return jaw;
    };

    doorLeft = buildJaw(-1);
    doorRight = buildJaw(1);
    group.add(doorLeft, doorRight);
  } else if (spec.kind === 'bridge_underpass_skim') {
    // 6. Sculpted Arched Stone/Steel Viaduct Bridge (ZERO bare vertical sticks!)
    const deckHalfW = Math.max(15, spec.gapRadius);
    const deckH = Math.max(2.3, spec.pillarRadius) * 2;
    const deckMat =
      theme === 'city_sunset'
        ? mats.pagodaWrapMat
        : theme === 'storm'
        ? mats.hydroSteelMat
        : theme === 'canyon' || theme === 'desert'
        ? mats.primaryMat
        : mats.darkMat;

    // Sweeping Roman/Steel arch cutout spanning cleanly across canyon!
    const bridgeShape = new THREE.Shape();
    bridgeShape.moveTo(-deckHalfW - 18, -46);
    bridgeShape.lineTo(-deckHalfW - 14, deckH * 0.85);
    bridgeShape.lineTo(deckHalfW + 14, deckH * 0.85);
    bridgeShape.lineTo(deckHalfW + 18, -46);
    bridgeShape.lineTo(deckHalfW - 1.5, -46);
    bridgeShape.quadraticCurveTo(deckHalfW - 2.0, -deckH * 0.5, 0, -deckH * 0.48);
    bridgeShape.quadraticCurveTo(-deckHalfW + 2.0, -deckH * 0.5, -deckHalfW + 1.5, -46);
    bridgeShape.closePath();

    const bridgeGeo = new THREE.ExtrudeGeometry(bridgeShape, {
      depth: 16,
      bevelEnabled: true,
      bevelThickness: 1.1,
      bevelSize: 0.9,
      bevelSegments: 2,
      curveSegments: 16,
    });
    bridgeGeo.translate(0, 0, -8);
    normalizeExtrudeUvs(bridgeGeo, 105);
    group.add(new THREE.Mesh(bridgeGeo, deckMat));

    // Amber crest trim sits on top of the deck; it never crosses the fly-through opening.
    const trimBar = new THREE.Mesh(
      new THREE.BoxGeometry(deckHalfW * 2 + 26, 0.9, 17.8),
      hazardYellowMat
    );
    trimBar.position.set(0, deckH * 0.85 + 0.65, 0);
    group.add(trimBar);

    // Smooth translucent DOWN arrows beckoning pilot under the arch!
    for (let ai = 0; ai < 2; ai++) {
      const arrow = createTranslucentArrowMesh(0xfbbf24, 'down', 2.05, 0.86);
      const baseY = -deckH * 0.5 - 3.6 - ai * 3.4;
      arrow.group.position.set(0, baseY, -9);
      group.add(arrow.group);
      animatedArrows.push({
        obj: arrow.group,
        mat: arrow.mat,
        axis: 'y',
        dir: -1,
        basePos: baseY,
        phase: ai * 0.8 + spec.id,
        baseOpacity: 0.86,
      });
    }
  } else if (spec.kind === 'aa_flak_curtain') {
    // 7. Armored AA Flak Mine / Patrol Drone Cluster (faceted octo-mine + spinning warning spikes)
    const r = Math.max(3.8, spec.pillarRadius);
    const isUnderwater = isNavalSeaTheme && basePos.y < 50;
    const drone = new THREE.Group();

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(r * 0.78, 0),
      isUnderwater ? mats.hydroSteelMat : mats.darkMat
    );
    drone.add(core);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(r * 0.95, r * 0.14, 6, 6),
      theme === 'city_night' ? mats.futuristicMat : alertOrangeMat
    );
    drone.add(collar);

    const bladeCluster = new THREE.Group();
    for (let k = 0; k < 4; k++) {
      const ang = (k * Math.PI) / 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(r * 0.22, r * 0.9, 6), hazardMat);
      spike.position.set(Math.cos(ang) * r * 0.92, Math.sin(ang) * r * 0.92, 0);
      spike.rotation.z = ang - Math.PI / 2;
      bladeCluster.add(spike);
    }
    drone.add(bladeCluster);
    spinPivots.push(bladeCluster);

    const eye = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.34, 0), hazardMat);
    eye.position.set(0, 0, -r * 0.78);
    drone.add(eye);
    group.add(drone);
  } else if (spec.kind === 'wall_boost_bank') {
    // 8. Banked Neon Wall-Run Boost Ramp! Ride along the curved flank wall for a massive speed slingshot!
    const wallSide = spec.offsetX >= 0 ? 1 : -1;
    const neonHex =
      theme === 'glacier' || theme === 'storm'
        ? 0x22d3ee
        : theme === 'city_night' || theme === 'stratosphere'
        ? 0xa855f7
        : theme === 'volcano'
        ? 0xff5a1f
        : 0xfacc15;
    const wallMat =
      theme === 'canyon' || theme === 'desert' || theme === 'forest'
        ? mats.primaryMat
        : theme === 'glacier'
        ? mats.obsMat
        : mats.darkMat;
    const boostMat = new THREE.MeshBasicMaterial({
      color: neonHex,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // Concave banked racing wall running 58 units along Z!
    const wallShape = new THREE.Shape();
    wallShape.moveTo(0, -18);
    wallShape.quadraticCurveTo(wallSide * 5.8, 0, 0, 18);
    wallShape.lineTo(wallSide * 6.5, 18);
    wallShape.quadraticCurveTo(wallSide * 11.5, 0, wallSide * 6.5, -18);
    wallShape.closePath();

    const bankGeo = new THREE.ExtrudeGeometry(wallShape, {
      depth: 58,
      bevelEnabled: true,
      bevelThickness: 0.9,
      bevelSize: 0.6,
      bevelSegments: 2,
      curveSegments: 12,
    });
    bankGeo.translate(0, 0, -29);
    normalizeExtrudeUvs(bankGeo, 95);
    group.add(new THREE.Mesh(bankGeo, wallMat));

    // Glowing racing speed strips seated flush on the concave curved wall inner face!
    for (const sy of [-10, 0, 10]) {
      const curveX = sy === 0 ? 2.9 : 2.0; // quadraticCurveTo control point (0, wallSide*5.8, 0) mid-values
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.5, 57), boostMat);
      strip.position.set(wallSide * (curveX - 0.5), sy, 0);
      group.add(strip);
    }

    // Animated giant forward boost arrows hugging the banked wall!
    for (let ai = 0; ai < 3; ai++) {
      const arrow = createTranslucentArrowMesh(neonHex, 'forward', 2.35, 0.88);
      const baseZ = -18 + ai * 18;
      arrow.group.position.set(-wallSide * 3.8, 0, baseZ);
      arrow.group.rotation.z = wallSide * 0.45;
      group.add(arrow.group);
      animatedArrows.push({
        obj: arrow.group,
        mat: arrow.mat,
        axis: 'z',
        dir: 1,
        basePos: baseZ,
        phase: ai * 0.85 + spec.id,
        baseOpacity: 0.88,
      });
    }
  } else if (spec.kind === 'jetstream_slingshot') {
    // 9. Antarctica-Inspired Hollow Neon Square Energy Portals (zero circular rings, massive speed burst!)
    const halfS = Math.max(10, spec.gapRadius * 0.88);
    const streamHex =
      theme === 'desert' || theme === 'canyon'
        ? 0xfbbf24
        : theme === 'glacier' || theme === 'storm'
        ? 0x22d3ee
        : theme === 'volcano'
        ? 0xf97316
        : theme === 'stratosphere' || theme === 'city_night'
        ? 0xa855f7
        : 0x34d399;

    const neonFrameMat = new THREE.MeshBasicMaterial({
      color: streamHex,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    // 3 staggered hollow neon square gates (rotated subtly like sleek futuristic energy portals!)
    for (let k = 0; k < 3; k++) {
      const sq = buildNeonSquareFrame(halfS * (1 - k * 0.06), 1.05, 1.35, neonFrameMat);
      sq.position.z = -15 + k * 15;
      sq.rotation.z = k === 1 ? Math.PI / 4 : 0;
      group.add(sq);
    }

    for (let ai = 0; ai < 2; ai++) {
      const arrow = createTranslucentArrowMesh(streamHex, 'forward', 1.95, 0.82);
      const baseZ = -10 + ai * 14;
      arrow.group.position.set(0, 0, baseZ);
      group.add(arrow.group);
      animatedArrows.push({
        obj: arrow.group,
        mat: arrow.mat,
        axis: 'z',
        dir: 1,
        basePos: baseZ,
        phase: ai * 0.9 + spec.id,
        baseOpacity: 0.82,
      });
    }
  } else {
    // Legacy compatibility fallback
    const gapR = spec.gapRadius;
    const sq = buildNeonSquareFrame(gapR, 1.4, 2.2, cyanLaserMat);
    group.add(sq);
  }

  void addCornerBeacons;
  void secondarySurfaceMat;
  void addHoverPod;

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
  const roofGeo = new THREE.CylinderGeometry(30, 30, 78, 20, 1, true, Math.PI / 2, Math.PI);
  roofGeo.rotateX(Math.PI / 2);
  const baseGeo = new THREE.BoxGeometry(82, 2.8, 92);
  const doorGeo = new THREE.PlaneGeometry(58, 38);
  const archGeo = new THREE.TorusGeometry(29, 1.4, 6, 24, Math.PI);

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

    const roof = new THREE.Mesh(roofGeo, shellMat);
    hangar.add(roof);

    const door = new THREE.Mesh(doorGeo, doorMat);
    door.position.set(0, -8, 39.2);
    hangar.add(door);

    const arch = new THREE.Mesh(archGeo, trimMat);
    arch.position.z = 39.4;
    hangar.add(arch);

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
  | 'arch'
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
  canyon: { kind: 'arch', t: 0.38, side: -1, elevation: 205, scale: 1.18, primary: 0x38566f, accent: 0x49e6f4 },
  emerald_bay: { kind: 'vent', t: 0.62, side: 1, elevation: 185, scale: 1.12, primary: 0x351e2c, accent: 0xff754f },
  alpine: { kind: 'fortress', t: 0.44, side: -1, elevation: 225, scale: 1.08, primary: 0x445c70, accent: 0x37d7e8 },
  glacier: { kind: 'crystal', t: 0.42, side: -1, elevation: 210, scale: 1.18, primary: 0x65d8ed, accent: 0x9c9bff },
  sunset_city: { kind: 'spire', t: 0.58, side: 1, elevation: 220, scale: 1.22, primary: 0x24584f, accent: 0x61edbd },
  sahara: { kind: 'obelisk', t: 0.36, side: -1, elevation: 180, scale: 1.22, primary: 0x8c433e, accent: 0xffc36e },
  neon_city: { kind: 'pagoda', t: 0.64, side: 1, elevation: 215, scale: 1.08, primary: 0x35416d, accent: 0x68eaff },
  storm_sea: { kind: 'airship', t: 0.48, side: -1, elevation: 225, scale: 1.15, primary: 0x24495b, accent: 0x57eaff },
  volcano: { kind: 'skyline', t: 0.72, side: 1, elevation: 210, scale: 1.12, primary: 0x252c45, accent: 0xffb35b },
  stratosphere: { kind: 'orbital', t: 0.55, side: -1, elevation: 245, scale: 1.12, primary: 0x475569, accent: 0xffd66e },
  red_mesa_rally: { kind: 'arch', t: 0.32, side: 1, elevation: 200, scale: 1.2, primary: 0x9a4b2b, accent: 0xf59e0b },
  iron_fortress: { kind: 'airship', t: 0.66, side: -1, elevation: 205, scale: 1.05, primary: 0x475569, accent: 0xef4444 },
  pine_avalanche: { kind: 'fortress', t: 0.38, side: 1, elevation: 235, scale: 1.15, primary: 0x64748b, accent: 0xe0f2fe },
  aurora_drift: { kind: 'crystal', t: 0.7, side: -1, elevation: 235, scale: 1.25, primary: 0x38bdf8, accent: 0xa78bfa },
  crimson_pagoda: { kind: 'skyline', t: 0.44, side: 1, elevation: 205, scale: 1.2, primary: 0x991b1b, accent: 0xfbbf24 },
  mirage_dunes: { kind: 'skyline', t: 0.74, side: -1, elevation: 190, scale: 1.25, primary: 0xb77936, accent: 0x38bdf8 },
  cyber_grid: { kind: 'spire', t: 0.35, side: 1, elevation: 220, scale: 1.2, primary: 0x312e81, accent: 0xf472b6 },
  maelstrom_dive: { kind: 'vent', t: 0.62, side: -1, elevation: 250, scale: 1.2, primary: 0x334155, accent: 0x67e8f9 },
  magma_ridge: { kind: 'pagoda', t: 0.4, side: 1, elevation: 210, scale: 1.3, primary: 0x292524, accent: 0xf97316 },
  solar_ring: { kind: 'orbital', t: 0.72, side: -1, elevation: 260, scale: 1.2, primary: 0x334155, accent: 0xfde047 },
  obsidian_canyon: { kind: 'arch', t: 0.6, side: 1, elevation: 230, scale: 1.35, primary: 0x292524, accent: 0xa78bfa },
  bunker_gauntlet: { kind: 'fortress', t: 0.34, side: -1, elevation: 225, scale: 1.25, primary: 0x1e293b, accent: 0xf97316 },
  thunder_peaks: { kind: 'spire', t: 0.68, side: 1, elevation: 265, scale: 1.35, primary: 0x64748b, accent: 0xfde68a },
  frostbite_chasm: { kind: 'crystal', t: 0.4, side: -1, elevation: 255, scale: 1.45, primary: 0x67e8f9, accent: 0xa5f3fc },
  amber_metropolis: { kind: 'pagoda', t: 0.72, side: 1, elevation: 225, scale: 1.35, primary: 0x92400e, accent: 0xfef08a },
  sirocco_sprint: { kind: 'obelisk', t: 0.42, side: -1, elevation: 215, scale: 1.4, primary: 0xd97706, accent: 0xfef3c7 },
  midnight_overdrive: { kind: 'skyline', t: 0.68, side: 1, elevation: 245, scale: 1.35, primary: 0x111827, accent: 0x818cf8 },
  kraken_trench: { kind: 'airship', t: 0.4, side: -1, elevation: 275, scale: 1.35, primary: 0x1e293b, accent: 0x22d3ee },
  inferno_core: { kind: 'vent', t: 0.64, side: 1, elevation: 235, scale: 1.5, primary: 0x1c1917, accent: 0xfb3c1f },
  zenith_orbit: { kind: 'orbital', t: 0.52, side: -1, elevation: 285, scale: 1.4, primary: 0x1e293b, accent: 0xfacc15 },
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
    case 'arch': {
      addMesh(new THREE.TorusGeometry(42 * s, 5.2 * s, 8, 28, Math.PI), primary, 0, 0, 0);
      for (const x of [-42, 42]) {
        addMesh(new THREE.CylinderGeometry(8 * s, 11 * s, 54 * s, 8), primary, x * s, -25 * s, 0);
      }
      addMesh(createChamferedLandmarkBox(104 * s, 3 * s, 12 * s), accent, 0, -50 * s, 0);
      break;
    }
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

  // 1. Distinct Biome Sky Dome
  let chosenSky: THREE.Texture | null = textures.skyCanyon;
  if (map.skyVariant === 'aurora') chosenSky = textures.skyAurora || textures.skyDramatic;
  else if (map.skyVariant === 'volcano') chosenSky = textures.skyVolcano || textures.skySunset;
  else if (map.skyVariant === 'orbital') chosenSky = textures.skyOrbital || textures.skyDramatic;
  else if (map.skyVariant === 'sunset') chosenSky = textures.skySunset || textures.skyCanyon;
  else if (map.skyVariant === 'dramatic') chosenSky = textures.skyDramatic || textures.skyCanyon;

  let skyMap: THREE.Texture | null = chosenSky;
  if (map.skyVariant === 'volcano' && chosenSky) {
    const vSky = chosenSky.clone();
    vSky.colorSpace = THREE.SRGBColorSpace;
    vSky.wrapS = THREE.RepeatWrapping;
    vSky.wrapT = THREE.ClampToEdgeWrapping;
    vSky.offset.set(0, -0.15);
    vSky.needsUpdate = true;
    skyMap = vSky;
  }

  const skyMat = new THREE.MeshBasicMaterial({
    color: skyMap ? p.skyTint : p.fogColor,
    map: skyMap,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(4800, 32, 18), skyMat);
  if (map.skyVariant === 'volcano') {
    skyMesh.rotation.y = -Math.PI / 2;
  }
  worldGroup.add(skyMesh);

  // Chapter I is now a space frontier: give every planetary course its own distant world.
  addSpacePlanetBackdrop(map, splineLength, worldGroup);

  // 2. Ground / Sea / Runway Surface (ONLY assign waterTex when floor actually animates like water/lava!)
  let waterTex: THREE.Texture | null = null;
  let floorY = -145;
  let seaSurfaceMesh: THREE.Mesh | undefined;

  if (map.theme === 'canyon' || map.theme === 'desert') {
    floorY = 10;
  } else if (map.theme === 'abandoned_base') {
    floorY = 4;
  } else if (map.theme === 'volcano') {
    // Magma river floor beneath the basalt caldera canyon floor
    waterTex = makeTiledTexture(textures.obsMagma || textures.volcanoBasalt, 18, 80);
    floorY = 14;
  } else if (map.theme === 'forest') {
    // Alpine emerald lake nestled inside deep valley basins (terrain rises cleanly around it!)
    waterTex = makeTiledTexture(textures.oceanWaves, 48, 96);
    floorY = 11;
  } else if (map.theme === 'glacier') {
    floorY = 10;
  } else if (map.theme === 'storm') {
    waterTex = makeTiledTexture(textures.oceanWaves, 65, 130);
    floorY = -36;
  } else if (map.theme === 'city_sunset' || map.theme === 'city_night') {
    floorY = 6;
  } else if (map.theme === 'stratosphere') {
    waterTex = null;
    floorY = -900;
  } else {
    waterTex = makeTiledTexture(textures.oceanWaves, 60, 120);
    floorY = -145;
  }

  let baseGroundTex: THREE.Texture | null = waterTex;
  if (map.theme === 'abandoned_base') {
    baseGroundTex = makeTiledTexture(textures.metalAirbase, 40, 80);
  } else if (map.theme === 'glacier') {
    baseGroundTex = makeTiledTexture(textures.glacierIce, 45, 90);
  } else if (map.theme === 'city_sunset' || map.theme === 'city_night') {
    baseGroundTex = makeTiledTexture(textures.metalAirbase, 50, 90);
  } else if (map.theme === 'canyon' || map.theme === 'desert') {
    baseGroundTex = makeTiledTexture(textures.desertSandstone || textures.canyonRock, 55, 110);
  }

  const floorMat = new THREE.MeshStandardMaterial({
    color:
      map.theme === 'abandoned_base'
        ? 0x4b535c
        : map.theme === 'city_sunset'
        ? 0x2c222e
        : map.theme === 'city_night'
        ? 0x0b1224
        : p.waterTint,
    map: baseGroundTex,
    roughness:
      map.theme === 'forest' || map.theme === 'storm' ? 0.25 : 0.88,
    metalness: map.theme === 'forest' || map.theme === 'storm' ? 0.28 : 0.08,
    emissive: map.theme === 'volcano' ? 0xd9480f : 0x000000,
    emissiveIntensity: map.theme === 'volcano' ? 0.58 : 0,
  });
  if (map.theme !== 'stratosphere') {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(22000, 32000), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, floorY, -splineLength * 0.45);
    worldGroup.add(floor);
  }

  if (map.theme === 'storm') {
    const seaSurfTex = makeTiledTexture(textures.oceanWaves, 70, 140);
    const seaSurfMat = new THREE.MeshStandardMaterial({
      color: 0x185c82,
      map: seaSurfTex,
      roughness: 0.22,
      metalness: 0.26,
      transparent: true,
      opacity: 0.76,
      side: THREE.DoubleSide,
    });
    seaSurfaceMesh = new THREE.Mesh(new THREE.PlaneGeometry(18000, 26000), seaSurfMat);
    seaSurfaceMesh.rotation.x = -Math.PI / 2;
    seaSurfaceMesh.position.set(0, 52, -splineLength * 0.48);
    worldGroup.add(seaSurfaceMesh);
  }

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
  const forbiddenTex = createWarningBannerTexture('ЗАПРЕЩЕНО', '#7f1d1d', '#fde047');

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

  // 3b. Continuous Sculpted Terrain Heightfields + Planet Earth Horizon for Stratosphere
  if (map.theme === 'stratosphere') {
    const alienPlanetMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(p.terrainTint),
      roughness: 0.9,
      metalness: 0.08,
      emissive: new THREE.Color(p.ringAccent),
      emissiveIntensity: 0.07,
      fog: false,
    });
    const earthSphere = new THREE.Mesh(new THREE.SphereGeometry(2800, 56, 36), alienPlanetMat);
    earthSphere.position.set(-380, -3020, -splineLength * 0.48);
    earthSphere.rotation.set(0.32, 1.15, -0.22);
    worldGroup.add(earthSphere);

    const earthAtmo = new THREE.Mesh(
      new THREE.SphereGeometry(2865, 44, 28),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      })
    );
    earthAtmo.position.copy(earthSphere.position);
    worldGroup.add(earthAtmo);
  }

  if (
    map.theme === 'canyon' ||
    map.theme === 'forest' ||
    map.theme === 'glacier' ||
    map.theme === 'desert' ||
    map.theme === 'volcano'
  ) {
    const terrain = buildContinuousTerrainMesh(spline, map);
    const forestProcTex = map.theme === 'forest' ? createAlpineForestTerrainTexture() : null;
    const terrainTex =
      map.theme === 'forest'
        ? makeTiledTexture(textures.alpineRock, 2.4, 2.4) || forestProcTex
        : map.theme === 'canyon'
        ? makeTiledTexture(textures.canyonRock, 1, 1)
        : map.theme === 'glacier'
        ? makeTiledTexture(textures.glacierIce, 1, 1)
        : map.theme === 'desert'
        ? makeTiledTexture(textures.desertSandstone, 1, 1)
        : makeTiledTexture(textures.volcanoCaldera || textures.volcanoBasalt, 2.2, 2.2);
    const terrainMat = new THREE.MeshStandardMaterial({
      vertexColors: terrain.useVertexColors,
      map: terrainTex,
      bumpMap: textures.bumpTex,
      bumpScale: map.theme === 'forest' ? 1.15 : map.theme === 'glacier' ? 0.5 : map.theme === 'canyon' ? 0.42 : 0.78,
      roughness: map.theme === 'glacier' ? 0.26 : map.theme === 'volcano' ? 0.72 : 0.86,
      metalness: map.theme === 'glacier' ? 0.14 : 0.06,
      emissive: map.theme === 'volcano' ? 0xff4500 : 0x000000,
      emissiveMap: map.theme === 'volcano' ? terrainTex : null,
      emissiveIntensity: map.theme === 'volcano' ? 0.38 : 0,
    });
    const terrainMesh = new THREE.Mesh(terrain.geometry, terrainMat);
    worldGroup.add(terrainMesh);
    if (map.id === 'canyon') addSolarCanyonLandmarks(spline, worldGroup);
  }

  // Single crisp central runway strip for Map 2 (Military Airbase) + Cyber highway / Harbor canal strips
  if (map.theme === 'abandoned_base') {
    const runwayTex = createSingleRunwayStripTexture();
    const runwayStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(84, splineLength + 2400),
      new THREE.MeshStandardMaterial({
        map: runwayTex,
        roughness: 0.72,
        metalness: 0.1,
      })
    );
    runwayStrip.rotation.x = -Math.PI / 2;
    runwayStrip.position.set(0, floorY + 0.6, -splineLength * 0.48);
    worldGroup.add(runwayStrip);
  } else if (map.theme === 'city_night') {
    const laneMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    for (const sx of [-18, 18]) {
      const glowLane = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, splineLength + 2000), laneMat);
      glowLane.position.set(sx, floorY + 0.5, -splineLength * 0.48);
      worldGroup.add(glowLane);
    }
  } else if (map.theme === 'city_sunset') {
    const canalMat = new THREE.MeshStandardMaterial({
      color: 0x9c4b47,
      emissive: 0x7c2d12,
      emissiveIntensity: 0.28,
      roughness: 0.18,
      metalness: 0.65,
    });
    const canal = new THREE.Mesh(new THREE.PlaneGeometry(92, splineLength + 2200), canalMat);
    canal.rotation.x = -Math.PI / 2;
    canal.position.set(0, floorY + 0.4, -splineLength * 0.48);
    worldGroup.add(canal);
  }

  const buildingGeo = new THREE.BoxGeometry(46, 260, 46);
  const militaryBlastEvents: MilitaryBlastEvent[] = [];

  // Shared landmark materials & geometries for rich, high-FPS multi-part biome worlds
  const warmWindowMat = new THREE.MeshBasicMaterial({ color: 0xfde68a });
  const beaconRedMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  const beaconCyanMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const beaconAmberMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const pineDarkMat = new THREE.MeshStandardMaterial({ color: 0x18422b, roughness: 0.92, metalness: 0.04 });
  const pineMidMat = new THREE.MeshStandardMaterial({ color: 0x265e3a, roughness: 0.9, metalness: 0.04 });
  const alienFloraStemMat = new THREE.MeshStandardMaterial({
    color: 0x235c59,
    roughness: 0.56,
    metalness: 0.12,
    emissive: 0x0b625c,
    emissiveIntensity: 0.22,
  });
  const alienFloraGlowMat = new THREE.MeshStandardMaterial({
    color: 0x8dffd0,
    emissive: 0x37e8b3,
    emissiveIntensity: 1.15,
    roughness: 0.18,
    metalness: 0.18,
  });
  const myceliumStemMat = new THREE.MeshStandardMaterial({
    color: 0x34446f,
    roughness: 0.68,
    metalness: 0.08,
    emissive: 0x29205f,
    emissiveIntensity: 0.28,
  });
  const myceliumGlowMat = new THREE.MeshStandardMaterial({
    color: 0xd1c4ff,
    emissive: 0x815cff,
    emissiveIntensity: 1.35,
    roughness: 0.16,
    metalness: 0.12,
  });
  const snowCapMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65, metalness: 0.08 });
  const iceCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    metalness: 0.35,
    roughness: 0.12,
    transparent: true,
    opacity: 0.86,
  });
  const solarBlueMat = new THREE.MeshStandardMaterial({
    color: 0x0f2f6a,
    emissive: 0x0e4f9a,
    emissiveIntensity: 0.32,
    metalness: 0.82,
    roughness: 0.18,
  });
  const neonMagentaMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const neonCyanMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const neonGoldMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const goldAccentShared = new THREE.MeshStandardMaterial({
    color: 0xf5c249,
    metalness: 0.88,
    roughness: 0.18,
  });
  const whitePaintMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42, metalness: 0.15 });
  const redStripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45, metalness: 0.12 });
  const pineConeGeo = new THREE.ConeGeometry(10, 26, 7);
  const pineTrunkGeo = new THREE.CylinderGeometry(1.6, 2.2, 10, 6);
  const beaconSphereGeo = new THREE.SphereGeometry(2.6, 8, 6);

  const pineLightMat = new THREE.MeshStandardMaterial({ color: 0x357c4b, roughness: 0.86, metalness: 0.04 });
  const graniteBoulderMat = new THREE.MeshStandardMaterial({
    color: 0x6b7680,
    bumpMap: textures.bumpTex,
    bumpScale: 0.85,
    roughness: 0.88,
    metalness: 0.06,
  });
  const pineBoughGeo = new THREE.ConeGeometry(9.5, 22, 8);
  const alpineBoulderGeo = sculptCraggyGeometry(new THREE.DodecahedronGeometry(12, 1), 37, 0.28);

  // Biome-specific atmospheric sky landmarks & scenic rivers
  if (map.theme === 'canyon' || map.theme === 'forest') {
    // Sparkling turquoise desert river (Map 1) OR crystal emerald alpine river (Map 3)!
    const riverTex = makeTiledTexture(textures.oceanWaves, 2.5, 45);
    const isForest = map.theme === 'forest';
    const riverMat = new THREE.MeshStandardMaterial({
      color: isForest ? 0x0284c7 : 0x0ea5e9,
      map: riverTex,
      roughness: 0.14,
      metalness: 0.52,
      emissive: isForest ? 0x0f766e : 0x0369a1,
      emissiveIntensity: isForest ? 0.28 : 0.25,
    });
    const river = new THREE.Mesh(new THREE.PlaneGeometry(isForest ? 42 : 30, splineLength + 1800), riverMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, isForest ? 16.4 : 15.2, -splineLength * 0.48);
    worldGroup.add(river);

    // Map 01 signature landmark: an aerospace service bridge suspended over a side ravine.
    // It is deliberately offset from the flight spline so it enriches the vista without
    // introducing an unannounced collision into the beginner racing line.
    if (map.id === 'canyon') {
      const bridgeDeckMat = new THREE.MeshStandardMaterial({
        color: 0x263746,
        metalness: 0.78,
        roughness: 0.34,
      });
      const bridgeTrimMat = new THREE.MeshStandardMaterial({
        color: 0x647b8d,
        metalness: 0.82,
        roughness: 0.28,
      });
      const bridgeGlowMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const bridgeDeckGeo = new THREE.BoxGeometry(190, 5.2, 18);
      const bridgeRibGeo = new THREE.BoxGeometry(4.2, 2.4, 18);
      const bridgeRailGeo = new THREE.BoxGeometry(190, 1.4, 1.2);
      const bridgePylonGeo = new THREE.BoxGeometry(7, 68, 7);
      const bridgeCableGeo = new THREE.CylinderGeometry(0.42, 0.42, 82, 6);
      const bridgeLampGeo = new THREE.SphereGeometry(1.7, 8, 6);

      for (const [bridgeT, bridgeSide] of [[0.43, 1], [0.76, -1]] as const) {
        const bridgePoint = spline.getPointAt(bridgeT);
        const bridgeTangent = spline.getTangentAt(bridgeT).normalize();
        const bridgeRight = new THREE.Vector3().crossVectors(bridgeTangent, WORLD_UP).normalize();
        const bridge = new THREE.Group();
        bridge.position.copy(bridgePoint).addScaledVector(bridgeRight, bridgeSide * 178);
        bridge.position.y += 52;
        bridge.rotation.y = Math.atan2(bridgeTangent.x, bridgeTangent.z);

        const deck = new THREE.Mesh(bridgeDeckGeo, bridgeDeckMat);
        bridge.add(deck);

        const lowerTruss = new THREE.Mesh(new THREE.BoxGeometry(190, 2.4, 2.2), bridgeTrimMat);
        lowerTruss.position.y = -7.2;
        bridge.add(lowerTruss);

        for (const x of [-70, 70]) {
          const pylon = new THREE.Mesh(bridgePylonGeo, bridgeTrimMat);
          pylon.position.set(x, -34, 0);
          bridge.add(pylon);

          const cable = new THREE.Mesh(bridgeCableGeo, bridgeTrimMat);
          cable.position.set(x * 0.72, 0, 0);
          cable.rotation.z = Math.PI / 2;
          bridge.add(cable);
        }

        for (let rib = -5; rib <= 5; rib++) {
          const support = new THREE.Mesh(bridgeRibGeo, bridgeTrimMat);
          support.position.set(rib * 16, -3.4, 0);
          support.rotation.z = rib % 2 === 0 ? 0.34 : -0.34;
          bridge.add(support);
        }

        for (const z of [-8.4, 8.4]) {
          const rail = new THREE.Mesh(bridgeRailGeo, bridgeTrimMat);
          rail.position.set(0, 4.0, z);
          bridge.add(rail);
        }

        for (let lamp = -8; lamp <= 8; lamp++) {
          const beacon = new THREE.Mesh(bridgeLampGeo, bridgeGlowMat);
          beacon.position.set(lamp * 11, 4.6, lamp % 2 === 0 ? -8.8 : 8.8);
          bridge.add(beacon);
        }

        worldGroup.add(bridge);
      }

      // A distant carved stone arch frames the route as a skyline landmark, not a gate.
      const archPoint = spline.getPointAt(0.61);
      const archTangent = spline.getTangentAt(0.61).normalize();
      const archRight = new THREE.Vector3().crossVectors(archTangent, WORLD_UP).normalize();
      const arch = new THREE.Group();
      arch.position.copy(archPoint).addScaledVector(archRight, -245);
      arch.position.y += 38;
      arch.rotation.y = Math.atan2(archTangent.x, archTangent.z);
      const archGeo = new THREE.TorusGeometry(42, 9, 10, 28, Math.PI);
      const stoneArch = new THREE.Mesh(archGeo, primaryMat);
      stoneArch.position.y = 28;
      arch.add(stoneArch);
      const leftFoot = new THREE.Mesh(new THREE.CylinderGeometry(10, 16, 54, 8), primaryMat);
      leftFoot.position.set(-42, 1, 0);
      const rightFoot = leftFoot.clone();
      rightFoot.position.x = 42;
      arch.add(leftFoot, rightFoot);
      worldGroup.add(arch);
    }
  } else if (map.theme === 'glacier') {
    const auroraMatA = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.36,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const auroraMatB = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const auroraMatC = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    for (let ai = 0; ai < 9; ai++) {
      const ribbon = new THREE.Mesh(
        new THREE.PlaneGeometry(580 + (ai % 2) * 200, 138),
        ai % 3 === 0 ? auroraMatA : ai % 3 === 1 ? auroraMatB : auroraMatC
      );
      const ap = spline.getPointAt(0.08 + ai * 0.105);
      ribbon.position.set(ap.x + (ai % 2 === 0 ? -150 : 150), 330 + (ai % 3) * 38, ap.z - 220);
      ribbon.rotation.set(0.28, ai % 2 === 0 ? 0.35 : -0.35, Math.sin(ai) * 0.2);
      worldGroup.add(ribbon);
    }
  } else if (map.theme === 'abandoned_base') {
    // Crisp glowing runway approach lights lining the military airstrip!
    const rLightGeo = new THREE.SphereGeometry(1.6, 6, 6);
    for (let rl = 0; rl < 42; rl++) {
      const t = 0.04 + (rl / 41) * 0.92;
      const p = spline.getPointAt(t);
      for (const sx of [-42, 42]) {
        const bulb = new THREE.Mesh(rLightGeo, rl % 3 === 0 ? beaconAmberMat : beaconCyanMat);
        bulb.position.set(sx, floorY + 2.2, p.z);
        worldGroup.add(bulb);
      }
    }
  }

  if (map.theme === 'abandoned_base') {
    addMilitaryBaseLandmarks(spline, floorY, worldGroup);
  }
  if (map.id === 'alpine') {
    addAlpinePassLandmarks(spline, worldGroup);
  }

  addMapSignatureLandmark(spline, map, worldGroup);

  // Dramatic glowing sun/planet corona disc floating high downrange for cinematic horizon depth
  if (
    map.theme === 'canyon' ||
    map.theme === 'desert' ||
    map.theme === 'city_sunset' ||
    map.theme === 'forest'
  ) {
    const sunColor =
      map.theme === 'city_sunset'
        ? 0xfb7185
        : map.theme === 'desert'
        ? 0xfde047
        : map.theme === 'forest'
        ? 0xe0f2fe
        : 0xfdba74;
    const endPt = spline.getPointAt(0.99);
    const sunHalo = new THREE.Mesh(
      new THREE.CircleGeometry(340, 32),
      new THREE.MeshBasicMaterial({
        color: sunColor,
        transparent: true,
        opacity: map.theme === 'forest' ? 0.28 : 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    sunHalo.position.set(endPt.x + 120, 390, endPt.z - 1600);
    worldGroup.add(sunHalo);
    const sunCore = new THREE.Mesh(
      new THREE.CircleGeometry(120, 28),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    sunCore.position.set(endPt.x + 120, 390, endPt.z - 1595);
    worldGroup.add(sunCore);
  }

  const desertCactusMat = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.85, metalness: 0.04 });
  const waterfallMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
  });
  const oasisWaterMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0e7490,
    emissiveIntensity: 0.35,
    roughness: 0.14,
    metalness: 0.55,
  });
  const searchlightMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // 4. Distinct High-Detail Biome Landmarks & Architectural Horizon Skylines
  const landmarkSteps = 54;
  for (let i = 1; i < landmarkSteps; i++) {
    const t = i / landmarkSteps;
    const pt = spline.getPointAt(t);
    const tan = spline.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, WORLD_UP).normalize();
    const yaw = Math.atan2(tan.x, tan.z);

    for (const side of [-1, 1]) {
      if (map.theme === 'canyon') {
        // MAP 1 / 11 / 21: Flanking Red-Rock Mesas, Bright Frontier Lookouts & Hoodoo Spires (ZERO stone arches blocking flight line!)
        if (t < 0.11) continue; // Keep Hangar backdrop vista clean & uncluttered
        const dist = 128 + rand() * 88;
        const lx = pt.x + right.x * side * dist;
        const lz = pt.z + right.z * side * dist;

        if (i % 6 === 0) {
          // Flat-topped monument mesa towering outside the canyon corridor
          const mh = 86 + rand() * 58;
          const mesa = new THREE.Mesh(
            sculptCraggyGeometry(new THREE.CylinderGeometry(28, 42, mh, 10, 3), i * 13 + side, 0.2),
            primaryMat
          );
          mesa.position.set(lx, 18 + mh * 0.45, lz);
          const capRim = new THREE.Mesh(
            sculptCraggyGeometry(new THREE.CylinderGeometry(31, 29, 12, 10, 2), i * 17 + side, 0.14),
            obsMat
          );
          capRim.position.set(lx, 18 + mh * 0.92, lz);
          worldGroup.add(mesa, capRim);
        } else if (i % 4 === 2) {
          const tower = new THREE.Group();
          tower.position.set(lx, 28, lz);
          const rockPedestal = new THREE.Mesh(
            sculptCraggyGeometry(new THREE.CylinderGeometry(11, 18, 24, 8, 2), i * 5, 0.16),
            primaryMat
          );
          rockPedestal.position.y = 12;
          const base = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 9.5, 28, 8), timberMat);
          base.position.y = 36;
          const deck = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 11.5, 4.2, 8), timberMat);
          deck.position.y = 51;
          const roof = new THREE.Mesh(new THREE.ConeGeometry(16, 11, 8), solarBronzeMat);
          roof.position.y = 60;
          const lamp = new THREE.Mesh(beaconSphereGeo, beaconCyanMat);
          lamp.position.y = 55;
          tower.add(rockPedestal, base, deck, roof, lamp);
          worldGroup.add(tower);
        } else {
          // Hoodoo spire with sculpted plateau cap + stylized canyon cacti on foreground sandy shelf
          const h = 72 + rand() * 68;
          const spire = new THREE.Mesh(
            sculptCraggyGeometry(new THREE.CylinderGeometry(13, 24, h, 9, 3), i * 11 + side, 0.2),
            primaryMat
          );
          spire.position.set(lx, 22 + h * 0.45, lz);
          const cap = new THREE.Mesh(
            sculptCraggyGeometry(new THREE.CylinderGeometry(21, 14, 11, 8, 2), i * 17 + side, 0.16),
            obsMat
          );
          cap.position.set(lx, 22 + h * 0.92, lz);
          cap.rotation.y = rand() * Math.PI;
          worldGroup.add(spire, cap);

          if (i % 2 === 1) {
            const cx = pt.x + right.x * side * (44 + rand() * 14);
            const cz = pt.z + right.z * side * (44 + rand() * 14);
            const cactus = new THREE.Group();
            cactus.position.set(cx, 17, cz);
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 14, 7), desertCactusMat);
            stem.position.y = 7;
            const arm = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.1, 7, 6), desertCactusMat);
            arm.position.set(2.4, 9, 0);
            arm.rotation.z = -0.5;
            cactus.add(stem, arm);
            worldGroup.add(cactus);
          }
        }
      } else if (map.theme === 'abandoned_base') {
        // MAP 2 / 12 / 22: Airbase — Hangars, Tarmac Parked Jets, Floodlights, Radar Towers & Fuel Berms!
        const dist = 84 + rand() * 62;
        const lx = pt.x + right.x * side * dist;
        const lz = pt.z + right.z * side * dist;

        if (i % 4 === 0) {
          const hangar = new THREE.Group();
          hangar.position.set(lx, floorY + 2, lz);
          hangar.rotation.y = yaw + Math.PI / 2;
          const shell = new THREE.Mesh(
            new THREE.CylinderGeometry(24, 24, 62, 12, 1, false, 0, Math.PI),
            obsMat
          );
          shell.rotation.z = Math.PI / 2;
          const door = new THREE.Mesh(new THREE.BoxGeometry(44, 18, 2.4), darkMetalMat);
          door.position.set(0, 9, 22);
          const trim = new THREE.Mesh(new THREE.BoxGeometry(48, 2.6, 3.0), beaconAmberMat);
          trim.position.set(0, 19.5, 22.5);
          hangar.add(shell, door, trim);
          worldGroup.add(hangar);
        } else if (i % 4 === 1) {
          const towerGrp = new THREE.Group();
          towerGrp.position.set(lx, floorY, lz);
          const tower = new THREE.Mesh(new THREE.BoxGeometry(15, 82, 15), darkMetalMat);
          tower.position.y = 41;
          const cab = new THREE.Mesh(new THREE.BoxGeometry(24, 10, 24), whitePaintMat);
          cab.position.y = 84;
          const glass = new THREE.Mesh(new THREE.BoxGeometry(25, 5, 25), beaconCyanMat);
          glass.position.y = 85;
          const radome = new THREE.Mesh(new THREE.SphereGeometry(10, 10, 8), obsMat);
          radome.position.y = 97;
          const strobe = new THREE.Mesh(beaconSphereGeo, beaconRedMat);
          strobe.position.y = 109;
          towerGrp.add(tower, cab, glass, radome, strobe);
          worldGroup.add(towerGrp);
        } else if (i % 4 === 2) {
          // Parked Static Fighter Jet Silhouette + Floodlight Mast on Apron Pad!
          const apron = new THREE.Group();
          apron.position.set(pt.x + right.x * side * 66, floorY + 1.2, pt.z + right.z * side * 66);
          apron.rotation.y = yaw + side * 0.45;
          const pad = new THREE.Mesh(new THREE.BoxGeometry(28, 1.0, 30), darkMetalMat);
          const jetFuse = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 16, 8), obsMat);
          jetFuse.rotation.x = Math.PI / 2;
          jetFuse.position.y = 3.2;
          const jetWing = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 5.2), obsMat);
          jetWing.position.set(0, 3.0, 1.5);
          const jetTail = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.2, 3.4), beaconAmberMat);
          jetTail.position.set(0, 5.2, -5.8);
          apron.add(pad, jetFuse, jetWing, jetTail);
          worldGroup.add(apron);
        } else {
          const depot = new THREE.Group();
          depot.position.set(lx, floorY, lz);
          for (const fz of [-17, 17]) {
            const silo = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 24, 12), obsMat);
            silo.position.set(0, 12, fz);
            const band = new THREE.Mesh(new THREE.CylinderGeometry(11.3, 11.3, 3, 12), redStripeMat);
            band.position.set(0, 18, fz);
            depot.add(silo, band);
          }
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 2.6, 56, 6), darkMetalMat);
          mast.position.set(16, 28, 0);
          const topLight = new THREE.Mesh(beaconSphereGeo, beaconRedMat);
          topLight.position.set(16, 58, 0);
          depot.add(mast, topLight);
          worldGroup.add(depot);
        }
      } else if (map.theme === 'forest') {
        // MAP 3 / 13 / 23: Rich Multi-Layer Pines, Stratified Granite Cliffs, Misty Waterfalls & Timber Chalets!
        const dist = 62 + rand() * 108;
        const lx = pt.x + right.x * side * dist;
        const lz = pt.z + right.z * side * dist;
        const slopeLift = Math.max(0, (dist - 55) * 0.44);
        const baseY = 18 + slopeLift;

        if (map.id === 'sunset_city') {
          // Verdant Exoplanet: replace Earth pines/chalets with alien spore towers and luminous root fans.
          const flora = new THREE.Group();
          flora.position.set(lx, baseY, lz);
          flora.rotation.y = yaw + side * 0.22;
          if (i % 3 === 0) {
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 6.4, 38 + rand() * 18, 9), alienFloraStemMat);
            stem.position.y = 20;
            const crown = new THREE.Mesh(new THREE.SphereGeometry(17 + rand() * 8, 12, 9), alienFloraGlowMat);
            crown.scale.set(1.35, 0.62, 1.1);
            crown.position.y = 43;
            const halo = new THREE.Mesh(new THREE.TorusGeometry(21, 1.4, 6, 18), beaconCyanMat);
            halo.position.y = 44;
            halo.rotation.x = Math.PI / 2;
            flora.add(stem, crown, halo);
          } else {
            const root = new THREE.Mesh(new THREE.TorusGeometry(24 + rand() * 8, 3.2, 7, 18, Math.PI), alienFloraStemMat);
            root.rotation.x = Math.PI / 2;
            root.rotation.z = (rand() - 0.5) * 0.5;
            root.position.y = 24;
            const pod = new THREE.Mesh(new THREE.SphereGeometry(7 + rand() * 4, 10, 8), alienFloraGlowMat);
            pod.scale.y = 1.45;
            pod.position.set((rand() - 0.5) * 28, 38, (rand() - 0.5) * 25);
            flora.add(root, pod);
          }
          worldGroup.add(flora);
        } else if (map.id === 'cyber_grid') {
          // Mycelium Deep: giant fungal caps, violet gills, and glowing spore clusters replace all terrestrial vegetation.
          const grove = new THREE.Group();
          grove.position.set(lx, baseY, lz);
          grove.rotation.y = yaw + side * 0.18;
          if (i % 3 === 0) {
            const stalk = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 8, 48 + rand() * 18, 10), myceliumStemMat);
            stalk.position.y = 25;
            const cap = new THREE.Mesh(new THREE.SphereGeometry(22 + rand() * 6, 14, 9), myceliumGlowMat);
            cap.scale.set(1.45, 0.48, 1.2);
            cap.position.y = 54;
            const gills = new THREE.Mesh(new THREE.TorusGeometry(24, 2.2, 6, 24), myceliumGlowMat);
            gills.position.y = 46;
            gills.rotation.x = Math.PI / 2;
            grove.add(stalk, cap, gills);
          } else {
            const arch = new THREE.Mesh(new THREE.TorusGeometry(30 + rand() * 12, 4.2, 8, 22, Math.PI), myceliumStemMat);
            arch.rotation.x = Math.PI / 2;
            arch.rotation.z = (rand() - 0.5) * 0.6;
            arch.position.y = 34;
            const sporeA = new THREE.Mesh(new THREE.SphereGeometry(7 + rand() * 4, 10, 8), myceliumGlowMat);
            sporeA.position.set(-19, 42, 3);
            const sporeB = new THREE.Mesh(new THREE.SphereGeometry(5 + rand() * 3, 10, 8), myceliumGlowMat);
            sporeB.position.set(17, 26, -8);
            grove.add(arch, sporeA, sporeB);
          }
          worldGroup.add(grove);
        } else if (side === 1 && i % 14 === 0) {
          // Scenic orbital service bridges suspended high above the alien valley!
          const susp = new THREE.Group();
          susp.position.set(pt.x, pt.y + 42, pt.z);
          susp.rotation.y = yaw;
          const deck = new THREE.Mesh(new THREE.BoxGeometry(195, 4.5, 11), timberMat);
          const cableL = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 195, 6), darkMetalMat);
          cableL.rotation.z = Math.PI / 2;
          cableL.position.set(0, 9, -5.5);
          const cableR = cableL.clone();
          cableR.position.set(0, 9, 5.5);
          susp.add(deck, cableL, cableR);
          worldGroup.add(susp);
        }

        if (i % 7 === 0) {
          // Sculpted rock ledge flanking cascading alpine waterfall + frothy white mist plume!
          const cliffRock = new THREE.Mesh(alpineBoulderGeo, graniteBoulderMat);
          cliffRock.position.set(pt.x + right.x * side * 140, 54, pt.z + right.z * side * 140);
          cliffRock.scale.set(2.4, 3.6, 2.2);
          worldGroup.add(cliffRock);

          const wf = new THREE.Mesh(new THREE.PlaneGeometry(20, 128), waterfallMat);
          wf.position.set(pt.x + right.x * side * 136, 74, pt.z + right.z * side * 136);
          wf.rotation.y = yaw + side * -Math.PI * 0.45;
          wf.rotation.x = side * 0.22;
          worldGroup.add(wf);

          const splash = new THREE.Mesh(
            new THREE.SphereGeometry(14, 10, 8),
            new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.42 })
          );
          splash.scale.set(1.5, 0.65, 1.5);
          splash.position.set(pt.x + right.x * side * 114, 20, pt.z + right.z * side * 114);
          worldGroup.add(splash);
        } else if (i % 5 === 0) {
          const chalet = new THREE.Group();
          chalet.position.set(lx, baseY, lz);
          chalet.rotation.y = yaw + side * 0.3;
          const stoneBase = new THREE.Mesh(new THREE.BoxGeometry(27, 5, 21), graniteBoulderMat);
          stoneBase.position.y = 2.5;
          const walls = new THREE.Mesh(new THREE.BoxGeometry(24, 13, 18), timberMat);
          walls.position.y = 10.5;
          const roof = new THREE.Mesh(new THREE.ConeGeometry(21, 12, 4), snowCapMat);
          roof.rotation.y = Math.PI / 4;
          roof.position.y = 22;
          const win = new THREE.Mesh(new THREE.BoxGeometry(24.8, 4.2, 8.5), warmWindowMat);
          win.position.y = 11.2;
          chalet.add(stoneBase, walls, roof, win);
          worldGroup.add(chalet);
        } else {
          // Exposed mossy granite shoreline rock cluster alongside forest groves
          if (i % 2 === 0) {
            const boulder = new THREE.Mesh(alpineBoulderGeo, graniteBoulderMat);
            boulder.position.set(pt.x + right.x * side * (46 + rand() * 14), 17, pt.z + right.z * side * (46 + rand() * 14));
            boulder.scale.set(1.1 + rand() * 0.8, 0.75 + rand() * 0.5, 1.2 + rand() * 0.8);
            boulder.rotation.y = rand() * Math.PI;
            worldGroup.add(boulder);
          }

          for (let pIdx = 0; pIdx < 4; pIdx++) {
            const ox = (pIdx - 1.5) * 15 + (rand() - 0.5) * 9;
            const oz = (rand() - 0.5) * 28;
            const sc = 0.88 + rand() * 0.76;
            const tree = new THREE.Group();
            tree.position.set(lx + ox, baseY + pIdx * 1.9, lz + oz);
            tree.rotation.z = (rand() - 0.5) * 0.06;

            const trunk = new THREE.Mesh(pineTrunkGeo, timberMat);
            trunk.position.y = 5.5 * sc;
            trunk.scale.set(sc, sc, sc);

            const tier1 = new THREE.Mesh(pineBoughGeo, pineDarkMat);
            tier1.position.y = 17 * sc;
            tier1.rotation.y = rand() * Math.PI;
            tier1.scale.set(sc * 1.22, sc * 1.05, sc * 1.22);

            const tier2 = new THREE.Mesh(pineBoughGeo, pineMidMat);
            tier2.position.y = 27 * sc;
            tier2.rotation.y = rand() * Math.PI;
            tier2.scale.set(sc * 0.94, sc * 0.98, sc * 0.94);

            const tier3 = new THREE.Mesh(pineBoughGeo, pineLightMat);
            tier3.position.y = 36 * sc;
            tier3.rotation.y = rand() * Math.PI;
            tier3.scale.set(sc * 0.68, sc * 0.86, sc * 0.68);

            tree.add(trunk, tier1, tier2, tier3);
            if (dist > 95) {
              const tip = new THREE.Mesh(pineConeGeo, snowCapMat);
              tip.position.y = 43.5 * sc;
              tip.scale.set(sc * 0.42, sc * 0.45, sc * 0.42);
              tree.add(tip);
            }
            worldGroup.add(tree);
          }
        }
      } else if (map.theme === 'glacier') {
        // MAP 4 / 14 / 24: Crystal Ice Arches, Floating Icebergs, Glowing Spires & Research Domes!
        const dist = 76 + rand() * 82;
        const lx = pt.x + right.x * side * dist;
        const lz = pt.z + right.z * side * dist;

        if (side === 1 && i % 11 === 0) {
          const iceArch = new THREE.Mesh(
            sculptCraggyGeometry(new THREE.TorusGeometry(92, 10, 6, 16, Math.PI), i * 13, 0.2),
            iceCrystalMat
          );
          iceArch.position.set(pt.x, pt.y - 4, pt.z);
          iceArch.rotation.y = yaw;
          worldGroup.add(iceArch);
        }

        if (i % 5 === 0) {
          const station = new THREE.Group();
          station.position.set(lx, 22, lz);
          const dome = new THREE.Mesh(new THREE.SphereGeometry(18, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), whitePaintMat);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(17.5, 1.5, 6, 16), redStripeMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = 2;
          const beacon = new THREE.Mesh(beaconSphereGeo, beaconAmberMat);
          beacon.position.y = 22;
          station.add(dome, ring, beacon);
          worldGroup.add(station);
        } else {
          const h = 62 + rand() * 92;
          const spire = new THREE.Mesh(
            new THREE.ConeGeometry(12 + rand() * 11, h, 6),
            iceCrystalMat
          );
          spire.position.set(lx, 18 + h * 0.42, lz);
          spire.rotation.set((rand() - 0.5) * 0.28, rand() * Math.PI, side * -0.14);
          worldGroup.add(spire);
        }
      } else if (map.theme === 'city_sunset') {
        // MAP 5 / 15 / 25: Eastern Sunset Metropolis — Flared Pagoda Roofs, Illuminated Windows & Lantern Skybridges!
        const dist = 88 + rand() * 95;
        const lx = pt.x + right.x * side * dist;
        const lz = pt.z + right.z * side * dist;
        const hScale = 0.78 + rand() * 1.12;
        const baseW = 1.0 + rand() * 0.42;
        const podium = new THREE.Mesh(new THREE.BoxGeometry(62 * baseW, 44, 62 * baseW), darkMetalMat);
        podium.position.set(lx, floorY + 22, lz);
        worldGroup.add(podium);

        const tower = new THREE.Mesh(buildingGeo, primaryMat);
        tower.scale.set(baseW * 0.85, hScale, baseW * 0.85);
        tower.position.set(lx, floorY + hScale * 130, lz);
        worldGroup.add(tower);

        const topY = floorY + hScale * 260;
        const pagodaEave = new THREE.Mesh(new THREE.ConeGeometry(50 * baseW, 14, 4), easternMat);
        pagodaEave.rotation.y = Math.PI / 4;
        pagodaEave.position.set(lx, topY + 3, lz);
        worldGroup.add(pagodaEave);
        const lanternTrim = new THREE.Mesh(new THREE.BoxGeometry(64 * baseW, 2.6, 64 * baseW), warmWindowMat);
        lanternTrim.position.set(lx, topY - 4.2, lz);
        worldGroup.add(lanternTrim);
        const tier2 = new THREE.Mesh(new THREE.ConeGeometry(34 * baseW, 12, 4), easternMat);
        tier2.rotation.y = Math.PI / 4;
        tier2.position.set(lx, topY + 14, lz);
        worldGroup.add(tier2);
        const spire = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 3.2, 28, 6), goldAccentShared);
        spire.position.set(lx, topY + 30, lz);
        worldGroup.add(spire);

        if (side === 1 && i % 6 === 0) {
          const bridge = new THREE.Group();
          bridge.position.set(pt.x, pt.y + 52, pt.z);
          bridge.rotation.y = yaw;
          const beam = new THREE.Mesh(new THREE.BoxGeometry(dist * 2.0, 6.5, 14), easternMat);
          bridge.add(beam);
          for (let li = -3; li <= 3; li++) {
            const lantern = new THREE.Mesh(new THREE.SphereGeometry(2.8, 8, 8), beaconAmberMat);
            lantern.position.set(li * 22, -5.5, 0);
            bridge.add(lantern);
          }
          worldGroup.add(bridge);
        }
      } else if (map.theme === 'desert') {
        // MAP 6 / 16 / 26: Golden Pyramids, Emerald Palm Oases, Ancient Obelisks, Wind Turbines & Solar Fields!
        const dist = 104 + rand() * 90;
        const lx = pt.x + right.x * side * dist;
        const lz = pt.z + right.z * side * dist;
        if (i % 5 === 0) {
          const pyrH = 88 + rand() * 58;
          const pyr = new THREE.Mesh(new THREE.ConeGeometry(68 + rand() * 28, pyrH, 4), africanMat);
          pyr.rotation.y = Math.PI / 4 + rand() * 0.25;
          pyr.position.set(lx, 18 + pyrH * 0.46, lz);
          worldGroup.add(pyr);
          const capstone = new THREE.Mesh(new THREE.ConeGeometry(14, 18, 4), goldAccentShared);
          capstone.rotation.y = pyr.rotation.y;
          capstone.position.set(lx, 18 + pyrH * 0.9, lz);
          worldGroup.add(capstone);
        } else if (i % 5 === 1) {
          // Ancient Desert Colonnade / Obelisk Monument
          const obH = 74 + rand() * 34;
          const ob = new THREE.Mesh(new THREE.CylinderGeometry(4, 9, obH, 4), africanMat);
          ob.rotation.y = Math.PI / 4;
          ob.position.set(lx, 20 + obH * 0.5, lz);
          worldGroup.add(ob);
        } else if (i % 5 === 2) {
          // Sleek Desert Wind Turbine
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 3.6, 86, 8), whitePaintMat);
          mast.position.set(lx, 60, lz);
          const hub = new THREE.Group();
          hub.position.set(lx, 102, lz);
          hub.rotation.y = yaw;
          for (let b = 0; b < 3; b++) {
            const blade = new THREE.Mesh(new THREE.BoxGeometry(2.4, 34, 0.8), whitePaintMat);
            blade.position.set(Math.sin((b * Math.PI * 2) / 3) * 16, Math.cos((b * Math.PI * 2) / 3) * 16, 2);
            blade.rotation.z = -(b * Math.PI * 2) / 3;
            hub.add(blade);
          }
          worldGroup.add(mast, hub);
        } else if (i % 5 === 3) {
          // Sparkling Turquoise Desert Oasis with Palm Clusters!
          const oasis = new THREE.Group();
          oasis.position.set(lx, 17, lz);
          const pool = new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 1.4, 18), oasisWaterMat);
          oasis.add(pool);
          for (let pi = 0; pi < 5; pi++) {
            const ang = (pi / 5) * Math.PI * 2;
            const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.6, 22, 6), timberMat);
            trunk.position.set(Math.cos(ang) * 26, 11, Math.sin(ang) * 26);
            const crown = new THREE.Mesh(new THREE.ConeGeometry(8.5, 6.5, 6), pineMidMat);
            crown.position.set(Math.cos(ang) * 26, 22, Math.sin(ang) * 26);
            oasis.add(trunk, crown);
          }
          worldGroup.add(oasis);
        } else {
          for (let sIdx = -1; sIdx <= 1; sIdx++) {
            const panel = new THREE.Mesh(new THREE.BoxGeometry(22, 1.2, 34), solarBlueMat);
            panel.position.set(lx + sIdx * 28, 30, lz);
            panel.rotation.x = 0.38;
            worldGroup.add(panel);
          }
        }
      } else if (map.theme === 'city_night') {
        // MAP 7 / 17 / 27: Multi-Layer Cyberpunk Skyline — Neon Skyscrapers, Parallax Distant Towers & Searchlights!
        const dist = 92 + rand() * 96;
        const lx = pt.x + right.x * side * dist;
        const lz = pt.z + right.z * side * dist;
        const hScale = 0.88 + rand() * 1.25;
        const sx = 0.85 + rand() * 0.62;
        const b = new THREE.Mesh(buildingGeo, primaryMat);
        b.scale.set(sx, hScale, sx);
        b.position.set(lx, floorY + hScale * 130, lz);
        worldGroup.add(b);

        const trimMat = i % 2 === 0 ? neonCyanMat : neonMagentaMat;
        const topY = floorY + hScale * 255;
        const neonTop = new THREE.Mesh(new THREE.BoxGeometry(49 * sx, 3.2, 49 * sx), trimMat);
        neonTop.position.set(lx, topY, lz);
        worldGroup.add(neonTop);

        // Vertical glowing light strips running down skyscraper face
        const strip = new THREE.Mesh(new THREE.BoxGeometry(2.8, hScale * 230, 2.8), trimMat);
        strip.position.set(lx - side * 23 * sx, floorY + hScale * 125, lz);
        worldGroup.add(strip);

        const midY = floorY + hScale * 145;
        const billboard = new THREE.Mesh(
          new THREE.BoxGeometry(4.0, 32, 38),
          i % 3 === 0 ? neonGoldMat : i % 2 === 0 ? neonMagentaMat : neonCyanMat
        );
        billboard.position.set(lx - side * 24 * sx, midY, lz);
        billboard.rotation.y = yaw;
        worldGroup.add(billboard);

        const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.2, 48, 6), darkMetalMat);
        spire.position.set(lx, topY + 24, lz);
        const beacon = new THREE.Mesh(beaconSphereGeo, beaconRedMat);
        beacon.position.set(lx, topY + 49, lz);
        worldGroup.add(spire, beacon);

        // Distant second-tier parallax skyline tower + upward searchlight beam!
        if (i % 2 === 0) {
          const farDist = dist + 115 + rand() * 55;
          const fh = 1.1 + rand() * 1.1;
          const farB = new THREE.Mesh(buildingGeo, darkMetalMat);
          farB.scale.set(1.25, fh, 1.25);
          farB.position.set(pt.x + right.x * side * farDist, floorY + fh * 130, pt.z + right.z * side * farDist);
          worldGroup.add(farB);
        }
        if (i % 4 === 0) {
          const beam = new THREE.Mesh(new THREE.ConeGeometry(28, 360, 10, 1, true), searchlightMat);
          beam.position.set(lx, topY + 170, lz);
          beam.rotation.z = side * 0.24;
          worldGroup.add(beam);
        }
        if (side === 1 && i % 6 === 0) {
          const skyBridge = new THREE.Mesh(new THREE.BoxGeometry(dist * 1.95, 5, 10), neonCyanMat);
          skyBridge.position.set(pt.x, pt.y + 44, pt.z);
          skyBridge.rotation.y = yaw;
          worldGroup.add(skyBridge);
        }
      } else if (map.theme === 'storm') {
        // MAP 8 / 18 / 28: Lighthouses, Offshore Helipad Rigs, Storm Freighters, Sea Stacks & Zeppelins!
        if (pt.y > 52) {
          const dist = 110 + rand() * 75;
          const lx = pt.x + right.x * side * dist;
          const lz = pt.z + right.z * side * dist;
          if (i % 5 === 0) {
            const lh = new THREE.Group();
            lh.position.set(lx, 52, lz);
            const rock = new THREE.Mesh(new THREE.CylinderGeometry(20, 30, 18, 10), primaryMat);
            rock.position.y = 4;
            const b1 = new THREE.Mesh(new THREE.CylinderGeometry(9, 13, 34, 12), whitePaintMat);
            b1.position.y = 29;
            const b2 = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 9, 24, 12), redStripeMat);
            b2.position.y = 58;
            const b3 = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 7.2, 22, 12), whitePaintMat);
            b3.position.y = 81;
            const lantern = new THREE.Mesh(new THREE.SphereGeometry(8.2, 10, 8), beaconAmberMat);
            lantern.position.y = 97;
            lh.add(rock, b1, b2, b3, lantern);
            worldGroup.add(lh);
          } else if (i % 5 === 1) {
            const ship = new THREE.Group();
            ship.position.set(lx, 124 + rand() * 34, lz);
            ship.rotation.y = yaw;
            const hull = new THREE.Mesh(new THREE.SphereGeometry(15, 14, 12), obsMat);
            hull.scale.set(0.92, 0.86, 3.25);
            const stripe = new THREE.Mesh(new THREE.CylinderGeometry(14.0, 14.0, 8, 14), redStripeMat);
            stripe.rotation.x = Math.PI / 2;
            const gondola = new THREE.Mesh(new THREE.BoxGeometry(7, 5, 22), darkMetalMat);
            gondola.position.y = -15;
            const finH = new THREE.Mesh(new THREE.BoxGeometry(28, 1.4, 12), redStripeMat);
            finH.position.set(0, 0, -34);
            const finV = new THREE.Mesh(new THREE.BoxGeometry(1.4, 24, 12), redStripeMat);
            finV.position.set(0, 0, -34);
            const noseLight = new THREE.Mesh(beaconSphereGeo, beaconAmberMat);
            noseLight.position.set(0, 0, 49);
            ship.add(hull, stripe, gondola, finH, finV, noseLight);
            worldGroup.add(ship);
          } else if (i % 5 === 2) {
            // Offshore Steel Oil Rig with Helipad Deck & Flare Stack!
            const rig = new THREE.Group();
            rig.position.set(lx, 52, lz);
            for (const sx of [-18, 18]) {
              for (const sz of [-18, 18]) {
                const leg = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.2, 42, 8), darkMetalMat);
                leg.position.set(sx, 16, sz);
                rig.add(leg);
              }
            }
            const deck = new THREE.Mesh(new THREE.BoxGeometry(52, 6, 52), obsMat);
            deck.position.y = 36;
            const heli = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 1.5, 16), beaconAmberMat);
            heli.position.set(14, 40, 14);
            const crane = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 2.8, 38, 6), redStripeMat);
            crane.position.set(-14, 56, -12);
            const flare = new THREE.Mesh(beaconSphereGeo, beaconRedMat);
            flare.position.set(-14, 76, -12);
            rig.add(deck, heli, crane, flare);
            worldGroup.add(rig);
          } else {
            const rockMass = new THREE.Mesh(
              sculptCraggyGeometry(new THREE.BoxGeometry(56, 130, 82, 3, 4, 3), i * 13 + side, 0.24),
              primaryMat
            );
            rockMass.position.set(lx, 44, lz);
            rockMass.rotation.y = rand() * Math.PI;
            worldGroup.add(rockMass);
            const surf = new THREE.Mesh(
              new THREE.TorusGeometry(46, 2.2, 6, 18),
              new THREE.MeshBasicMaterial({ color: 0xcbeafe, transparent: true, opacity: 0.45 })
            );
            surf.rotation.x = Math.PI / 2;
            surf.position.set(lx, 52.4, lz);
            worldGroup.add(surf);
          }
        }
      } else if (map.theme === 'volcano') {
        // MAP 9 / 19 / 29: Erupting Volcanoes, Molten Lava Waterfalls, Overhead Basalt Arches & Obsidian Spires!
        const dist = 112 + rand() * 94;
        const lx = pt.x + right.x * side * dist;
        const lz = pt.z + right.z * side * dist;

        if (side === 1 && i % 12 === 0) {
          const lavaArch = new THREE.Mesh(
            sculptCraggyGeometry(new THREE.TorusGeometry(96, 11, 6, 18, Math.PI), i * 23, 0.25),
            volcanoCalderaMat
          );
          lavaArch.position.set(pt.x, pt.y - 6, pt.z);
          lavaArch.rotation.y = yaw;
          worldGroup.add(lavaArch);
        }

        if (i % 3 === 0) {
          const coneH = 95 + rand() * 82;
          const baseR = 52 + rand() * 24;
          const topR = 16 + rand() * 8;
          const volcanoCone = new THREE.Mesh(
            sculptCraggyGeometry(
              new THREE.CylinderGeometry(topR, baseR, coneH, 14, 4),
              i * 17 + side,
              0.22
            ),
            volcanoCalderaMat
          );
          volcanoCone.position.set(lx, 12 + coneH * 0.45, lz);
          worldGroup.add(volcanoCone);

          const craterRim = new THREE.Mesh(new THREE.TorusGeometry(topR * 0.92, 2.2, 8, 18), primaryMat);
          craterRim.rotation.x = Math.PI / 2;
          craterRim.position.set(lx, 12 + coneH * 0.94, lz);
          worldGroup.add(craterRim);

          const magmaPool = new THREE.Mesh(new THREE.CircleGeometry(topR * 0.85, 16), magmaMat);
          magmaPool.rotation.x = -Math.PI / 2;
          magmaPool.position.set(lx, 12 + coneH * 0.93, lz);
          worldGroup.add(magmaPool);

          const plume = new THREE.Mesh(
            new THREE.ConeGeometry(topR * 0.65, 68 + rand() * 32, 8),
            new THREE.MeshBasicMaterial({
              color: 0xff6b2b,
              transparent: true,
              opacity: 0.52,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          );
          plume.position.set(lx, 12 + coneH * 0.95 + 32, lz);
          plume.rotation.x = Math.PI;
          worldGroup.add(plume);
        } else if (i % 3 === 1) {
          // Glowing lava cascade pouring down caldera cliff wall!
          const lavaFall = new THREE.Mesh(new THREE.BoxGeometry(12, 110, 4), magmaMat);
          lavaFall.position.set(pt.x + right.x * side * 96, 62, pt.z + right.z * side * 96);
          lavaFall.rotation.y = yaw + side * -Math.PI * 0.48;
          lavaFall.rotation.x = side * 0.28;
          worldGroup.add(lavaFall);
        } else {
          const h = 68 + rand() * 54;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(15, h, 5), darkMetalMat);
          spike.position.set(lx, 18 + h * 0.46, lz);
          spike.rotation.z = side * 0.16;
          worldGroup.add(spike);
        }
      } else if (map.theme === 'stratosphere') {
        // MAP 10 / 20 / 30: Detailed Orbital Satellites, Huge Habitat Rings & Glowing Ion Relay Gates!
        if (i % 3 === 1 || i === 2) {
          const dist = 110 + rand() * 82;
          const sat = buildOrbitalSatellite(1.85 + rand() * 0.55, satelliteMat, darkMetalMat, goldAccentShared);
          sat.position.set(
            pt.x + right.x * side * dist,
            pt.y + (rand() - 0.35) * 65,
            pt.z + right.z * side * dist
          );
          sat.rotation.set(rand() * 0.35, yaw + rand() * 0.6, rand() * 0.25);
          worldGroup.add(sat);
        } else if (i % 5 === 2 && side === 1) {
          const dist = 154 + rand() * 58;
          const stationGrp = new THREE.Group();
          stationGrp.position.set(pt.x + right.x * side * dist, pt.y + 38, pt.z + right.z * side * dist);
          stationGrp.lookAt(pt);
          const relay = new THREE.Mesh(new THREE.TorusGeometry(34, 3.8, 10, 32), orbitalHullMat);
          const innerGlow = new THREE.Mesh(new THREE.TorusGeometry(30.0, 0.9, 8, 32), neonCyanMat);
          const hub = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 8.5, 22, 12), darkMetalMat);
          hub.rotation.x = Math.PI / 2;
          const spokeA = new THREE.Mesh(new THREE.BoxGeometry(66, 2.2, 2.2), whitePaintMat);
          const spokeB = new THREE.Mesh(new THREE.BoxGeometry(2.2, 66, 2.2), whitePaintMat);
          stationGrp.add(relay, innerGlow, hub, spokeA, spokeB);
          worldGroup.add(stationGrp);
        }
      }
    }
  }

  // MAP 2 Live Chaos ("Кипиш"): Schedule Airbase Explosions & SAM Rocket Launches along the route!
  if (map.theme === 'abandoned_base') {
    const eventTs = [0.14, 0.27, 0.4, 0.53, 0.66, 0.79, 0.9];
    eventTs.forEach((et, idx) => {
      const ePt = spline.getPointAt(et);
      const eTan = spline.getTangentAt(et).normalize();
      const eRight = new THREE.Vector3().crossVectors(eTan, WORLD_UP).normalize();
      const side = idx % 2 === 0 ? -1 : 1;
      const pos = ePt.clone().addScaledVector(eRight, side * (46 + (idx % 3) * 14));
      pos.y = floorY + 8;
      militaryBlastEvents.push({
        t: et,
        pos,
        kind: idx % 2 === 0 ? 'rocket' : 'explosion',
        triggered: false,
      });
    });
  }

  // MAP 8 Submerged Hydro-Tunnel Structure + Dead-End Bulkhead Wall at t = 0.646!
  if (map.theme === 'storm') {
    const tunnelFrameMat = new THREE.MeshStandardMaterial({
      color: 0x0f2537,
      metalness: 0.75,
      roughness: 0.3,
    });
    const tunnelGlowMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
    const coralPinkMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: 0xdb2777,
      emissiveIntensity: 0.45,
      roughness: 0.65,
    });
    const kelpTealMat = new THREE.MeshStandardMaterial({
      color: 0x2dd4bf,
      emissive: 0x0d9488,
      emissiveIntensity: 0.35,
      roughness: 0.72,
    });
    for (let ti = 0; ti < 16; ti++) {
      const tt = 0.25 + (ti / 15) * 0.38; // underwater segment
      const tPt = spline.getPointAt(tt);
      const tTan = spline.getTangentAt(tt).normalize();
      const tRight = new THREE.Vector3().crossVectors(tTan, WORLD_UP).normalize();
      const ringGroup = new THREE.Group();
      ringGroup.position.copy(tPt);
      ringGroup.lookAt(tPt.clone().add(tTan));
      const outer = new THREE.Mesh(new THREE.TorusGeometry(42, 2.2, 6, 8), tunnelFrameMat);
      ringGroup.add(outer);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(39, 0.5, 6, 8), tunnelGlowMat);
      ringGroup.add(inner);
      worldGroup.add(ringGroup);

      // Bioluminescent deep-sea reef clusters & glowing coral along tunnel seabed!
      for (const s of [-1, 1]) {
        const reef = new THREE.Mesh(
          new THREE.ConeGeometry(4.5 + (ti % 3) * 1.5, 14, 6),
          ti % 2 === 0 ? coralPinkMat : kelpTealMat
        );
        reef.position.copy(tPt).addScaledVector(tRight, s * 30);
        reef.position.y = floorY + 7;
        reef.rotation.z = s * 0.18;
        worldGroup.add(reef);
      }
    }

    // Dead-End Tunnel Bulkhead Wall right ahead of the escape shaft (at y ~ 19, t ~ 0.642)
    const deadPt = spline.getPointAt(0.61);
    const deadTan = spline.getTangentAt(0.61).normalize();
    const deadPos = deadPt.clone().addScaledVector(deadTan, 195);
    deadPos.y = 18;
    const bulkhead = new THREE.Group();
    bulkhead.position.copy(deadPos);
    bulkhead.lookAt(deadPt);

    const wall = new THREE.Mesh(new THREE.BoxGeometry(92, 54, 8), darkMetalMat);
    bulkhead.add(wall);
    const deadBannerTex = createWarningBannerTexture('ТУПИК! ВВЕРХ!', '#7f1d1d', '#fde047');
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(66, 20),
      new THREE.MeshBasicMaterial({ map: deadBannerTex })
    );
    sign.position.set(0, 2, 4.5);
    bulkhead.add(sign);
    worldGroup.add(bulkhead);

    // Upward Escape Shaft golden V-chevron climb guides pulling out through y = 52!
    const escMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    for (const et of [0.64, 0.675, 0.71]) {
      const ePt = spline.getPointAt(et);
      const eTan = spline.getTangentAt(et).normalize();
      const eg = new THREE.Group();
      eg.position.copy(ePt);
      eg.lookAt(ePt.clone().add(eTan));
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(16, 1.4, 2.2), escMat);
        wing.position.set(s * 11, 2, 0);
        wing.rotation.z = s * -0.58;
        eg.add(wing);
      }
      worldGroup.add(eg);
    }
  }

  // 5. HIGH-STAKES AERIAL SET-PIECES (Max 3 mechanics per track + smooth translucent directional arrows!)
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

  // 5b. HOVERING SKY-DEFENSE TURRET PLATFORMS (difficulty-profile controlled)
  const turrets: TurretNode[] = [];
  for (let ti = 0; ti < profile.turretCount; ti++) {
    const t = 0.095 + (ti / Math.max(1, profile.turretCount)) * 0.84;
    const pt = spline.getPointAt(t);
    const tan = spline.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, WORLD_UP).normalize();
    const up = new THREE.Vector3().crossVectors(right, tan).normalize();

    const side = ti % 2 === 0 ? -1 : 1;
    const tPos = pt
      .clone()
      .addScaledVector(right, side * (25 + (ti % 3) * 4))
      .addScaledVector(up, -6 + (ti % 2) * 8);

    const builtTurret = buildAaTurret(tPos, tan, darkMetalMat, primaryMat);
    worldGroup.add(builtTurret.group);
    turrets.push({
      t,
      pos: tPos.clone().add(new THREE.Vector3(0, 2.5, 0)),
      cooldown: 0.4 + (ti % 3) * 0.25,
      beaconMat: builtTurret.beaconMat,
    });
  }

  // 6. Start & Finish Gantries
  const startPt = spline.getPointAt(0.014);
  const startTan = spline.getTangentAt(0.014).normalize();
  const startGantry = createStartFinishGantry(startPt, startTan, false, p.ringAccent, lang);
  worldGroup.add(startGantry.group);

  const finishPt = spline.getPointAt(0.992);
  const finishTan = spline.getTangentAt(0.992).normalize();
  const finishGantry = createStartFinishGantry(finishPt, finishTan, true, 0xff5a1f, lang);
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
  // Combat amber/crimson missile badge ("×1" rocket icon — ZERO green medkit "+" cross!)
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
    // Crisp white rocket silhouette + "×1" label
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('×1', 64, 67);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  // Hollow-center soft golden corona behind coin spin sphere (NEVER covers or slices across coin mid-spin!)
  const coinCoronaCanvas = document.createElement('canvas');
  coinCoronaCanvas.width = 128;
  coinCoronaCanvas.height = 128;
  const ccCtx = coinCoronaCanvas.getContext('2d')!;
  const ccGrad = ccCtx.createRadialGradient(64, 64, 16, 64, 64, 62);
  ccGrad.addColorStop(0.0, 'rgba(255, 244, 179, 0.14)');
  ccGrad.addColorStop(0.38, 'rgba(253, 224, 71, 0.34)');
  ccGrad.addColorStop(0.62, 'rgba(251, 191, 36, 0.46)');
  ccGrad.addColorStop(0.84, 'rgba(245, 158, 11, 0.14)');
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

  // 7. Spinning Glowing 3D Gold Flys Coins (+10 Flys each) — full-clearance halo placed behind spin sphere!
  const gates: RingGateNode[] = [];
  const coinFaceTex = createFlysCoinEmblemTexture();
  const coinEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xffc83b,
    emissive: 0xd97706,
    emissiveIntensity: 0.78,
    metalness: 0.85,
    roughness: 0.14,
    depthWrite: true,
    depthTest: true,
  });
  const coinFaceMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    map: coinFaceTex,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.58,
    metalness: 0.68,
    roughness: 0.16,
    depthWrite: true,
    depthTest: true,
  });
  const coinDiscGeo = new THREE.CylinderGeometry(5.2, 5.2, 0.98, 28);
  coinDiscGeo.rotateX(Math.PI / 2);
  const coinEmblemGeo = new THREE.CircleGeometry(4.9, 28);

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
    const disc = new THREE.Mesh(coinDiscGeo, coinEdgeMat);
    disc.renderOrder = 2;
    coinPivot.add(disc);
    const emblemFront = new THREE.Mesh(coinEmblemGeo, coinFaceMat);
    emblemFront.position.z = 0.51;
    emblemFront.renderOrder = 3;
    coinPivot.add(emblemFront);
    const emblemBack = new THREE.Mesh(coinEmblemGeo, coinFaceMat);
    emblemBack.rotation.y = Math.PI;
    emblemBack.position.z = -0.51;
    emblemBack.renderOrder = 3;
    coinPivot.add(emblemBack);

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

  // 7b. Risk-Reward Collectible 3D In-Flight Missile Pickups (high climb ↑, crimson water/lava danger ↓, side tunnels!)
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
      // Realistic Sculpted Cave Tunnel with Entrance, Stalactites, Glow Guide & Exit Light (ZERO floating cubes!)
      const tunnelGapR = 9.2;
      const tunnelGroup = buildSculptedCaveMassif(
        tunnelGapR,
        30,
        mTunnelShellMat,
        mTunnelGlowMat,
        mTunnelWarnMat,
        mIdx * 2.3 + map.index,
        map.theme !== 'city_night' && map.theme !== 'stratosphere'
      );
      tunnelGroup.position.copy(center);
      tunnelGroup.lookAt(center.clone().add(tan));

      const intoDir = offX >= 0 ? 'right' : 'left';
      const sideArrow = createTranslucentArrowMesh(0xfbbf24, intoDir, 1.6, 0.82);
      const bx = -Math.sign(offX) * (tunnelGapR + 5.6);
      sideArrow.group.position.set(bx, 0, -17.5);
      tunnelGroup.add(sideArrow.group);
      animatedArrows.push({
        obj: sideArrow.group,
        mat: sideArrow.mat,
        axis: 'x',
        dir: Math.sign(offX) || 1,
        basePos: bx,
        phase: mIdx * 0.9,
        baseOpacity: 0.82,
      });

      worldGroup.add(tunnelGroup);

      obstacles.push({
        spec: {
          id: 900 + mIdx,
          kind: 'arch',
          variant: 0,
          t,
          offsetX: offX,
          offsetY: offY,
          gapRadius: tunnelGapR,
          pillarRadius: 0,
          pillarTopY: 0,
          motionType: 'static',
          damageMultiplier: profile.damageScale * 1.1,
          lethal: false,
          resolved: false,
        },
        group: tunnelGroup,
        basePos: center.clone(),
        rightVec: right.clone(),
        upVec: up.clone(),
        spinPivots: [],
      });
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

  // Biome Atmospheric Weather Particles (snow, rain, volcano embers, desert motes, alpine mist, orbital stars)
  let ambientParticles: THREE.Points | null = null;
  if (
    map.theme === 'glacier' ||
    map.theme === 'storm' ||
    map.theme === 'volcano' ||
    map.theme === 'forest' ||
    map.theme === 'desert' ||
    map.theme === 'stratosphere'
  ) {
    const pCount = 240;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (rand() - 0.5) * 320;
      pPos[i * 3 + 1] = (rand() - 0.45) * 180;
      pPos[i * 3 + 2] = (rand() - 0.5) * 320;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pColor =
      map.theme === 'volcano'
        ? 0xff7a2f
        : map.theme === 'desert'
        ? 0xfcd34d
        : map.theme === 'glacier'
        ? 0xe0f2fe
        : map.theme === 'storm'
        ? 0xbae6fd
        : map.theme === 'stratosphere'
        ? 0xfef08a
        : 0xd9f99d;
    const pMat = new THREE.PointsMaterial({
      color: pColor,
      map: createSoftParticleTexture(),
      size: map.theme === 'storm' ? 2.6 : map.theme === 'glacier' ? 3.2 : 2.8,
      transparent: true,
      opacity: map.theme === 'desert' ? 0.42 : 0.62,
      depthWrite: false,
      blending: map.theme === 'volcano' || map.theme === 'stratosphere' ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    ambientParticles = new THREE.Points(pGeo, pMat);
    worldGroup.add(ambientParticles);
  }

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
