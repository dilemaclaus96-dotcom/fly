import * as THREE from 'three';
import { MapDef } from './airCatalog';
import { buildSpaceEnvironment, createLavaOnlyEmissiveMap, getSpaceWorldProfile } from './spaceEnvironment';
import { computeMapMissilePickupCount } from './airEconomy';
import {
  buildMapEncounterSpecs,
  getMapSurfaceDangerKind,
} from './courseEncounters';
import {
  getMapDifficultyProfile,
  ObstacleLogicSpec,
} from './obstaclePhysics';
import {
  buildMapCargoNode,
  type CargoWorldNode,
} from './cargoAndPortalVisuals';
import { getMissionContractByMapId } from './missionModes';
import {
  createUniqueMapFinishLandmark,
  type FinishLandmarkRuntime,
} from './missionProps3d';
import { resolveTrackMissilePickupCount } from './flightControlLogic';
import {
  createGraphiteMetalMeteoriteTextures,
  createLunarCraterTextures,
  createObsidianMeteoriteTextures,
  createOceanReefMeteoriteTextures,
} from './mapMeteoriteVisuals';
import {
  createBlinkingFiveDotMine,
  createElectricChargeOrb,
  createElectricChargeOrbSharedResources,
  createSpaceJunkAssembly,
  createSpaceJunkSharedResources,
  createSpaceMineSharedResources,
  createSpikedNavalMine,
  type ElectricChargeOrbSharedResources,
  type SpaceJunkSharedResources,
  type SpaceMineSharedResources,
} from './map678Visuals';
import {
  createCooledMagmaStone,
  createIceMeteoriteAssembly,
  createIceMeteoriteSharedResources,
  createMap10LavaSharedResources,
  createPureMoltenLavaMass,
  type IceMeteoriteSharedResources,
  type Map10LavaSharedResources,
} from './map910Visuals';
import {
  createJellyfishAssembly,
  createJellyfishSharedResources,
  type JellyfishSharedResources,
} from './map5Jellyfish';
import { createBespokeBlenderMissile } from './models/shipGlbLoader';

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
  isCloudHazard?: boolean;
  cloudRadius?: number;
  isElectricHazard?: boolean;
  electricRadius?: number;
  solidMeshes?: Array<{
    obj: THREE.Object3D;
    radius: number;
    isLava?: boolean;
    isMine?: boolean;
    isElectric?: boolean;
  }>;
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
  group: THREE.Group;
  headGroup: THREE.Group;
  muzzleLeft: THREE.Object3D;
  muzzleRight: THREE.Object3D;
  muzzleFlashMats: [THREE.MeshBasicMaterial, THREE.MeshBasicMaterial];
  barrelMeshes: [THREE.Mesh, THREE.Mesh];
  barrelRecoil: [number, number];
  burstShotsRemaining: number;
  burstShotTimer: number;
  barrelToggle: boolean;
  laserBeam: THREE.Mesh;
  laserBeamMat: THREE.MeshBasicMaterial;
  laserCore: THREE.Mesh;
  laserCoreMat: THREE.MeshBasicMaterial;
  laserFlashTimer: number;
  hoverBaseY: number;
  hoverPhase: number;
  hp: number;
  maxHp: number;
  alive: boolean;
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
  asteroidRegolith?: THREE.Texture | null;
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
  portalVortexUniforms: Array<{ uTime: { value: number } }>;
  finishLandmark?: FinishLandmarkRuntime;
  cargoNode: CargoWorldNode;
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
  stoneMeteorMat: THREE.Material;
  blackMeteorMat: THREE.Material;
  blueMeteorMat: THREE.Material;
  volcanoCalderaMat: THREE.Material;
  orbitalHullMat: THREE.Material;
  satelliteMat: THREE.Material;
  pagodaWrapMat: THREE.Material;
  futuristicMat: THREE.Material;
  solarBronzeMat: THREE.Material;
  hydroSteelMat: THREE.Material;
  pagodaGoldMat: THREE.Material;
  forbiddenTex: THREE.Texture;
  lunarCraterMat?: THREE.Material;
  graphiteMetalMat?: THREE.Material;
  oceanReefMat?: THREE.Material;
  map5JellyShared?: JellyfishSharedResources | null;
  map6MineShared?: SpaceMineSharedResources | null;
  map7ElectricShared?: ElectricChargeOrbSharedResources | null;
  map8JunkShared?: SpaceJunkSharedResources | null;
  map9IceShared?: IceMeteoriteSharedResources | null;
  map10LavaShared?: Map10LavaSharedResources | null;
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

export function createHazardAsteroidGeo(seed: number, radius = 1): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const dir = new THREE.Vector3();

  const s1 = seed * 1.37 + 0.65;
  const s2 = seed * 2.19 + 1.45;
  const s3 = seed * 0.87 + 2.75;

  // 5 deterministic concave impact craters with raised ejecta rims
  const craters: Array<{ center: THREE.Vector3; rad: number; depth: number }> = [
    { center: new THREE.Vector3(Math.sin(s1), Math.cos(s2), Math.sin(s3)).normalize(), rad: 0.44, depth: 0.25 },
    { center: new THREE.Vector3(Math.cos(s2), Math.sin(s3), -Math.cos(s1)).normalize(), rad: 0.36, depth: 0.21 },
    { center: new THREE.Vector3(-Math.sin(s3), Math.cos(s1), Math.sin(s2)).normalize(), rad: 0.32, depth: 0.19 },
    { center: new THREE.Vector3(Math.sin(s2 + 1.4), -Math.cos(s3), Math.cos(s1 + 0.9)).normalize(), rad: 0.27, depth: 0.16 },
    { center: new THREE.Vector3(-Math.cos(s1 + 0.6), -Math.sin(s2 + 1.1), -Math.sin(s3 + 0.4)).normalize(), rad: 0.24, depth: 0.14 },
  ];

  // Pronounced per-seed triaxial asteroid stretch (angular oblong rock, never a smooth sphere)
  const stretchX = 1.14 + Math.sin(s1 * 1.7) * 0.14;
  const stretchY = 0.78 + Math.cos(s2 * 1.3) * 0.10;
  const stretchZ = 1.02 + Math.sin(s3 * 1.9) * 0.14;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    dir.copy(v).normalize();

    // Multi-octave craggy ridged strata + fractured rocky facets
    const lobe = Math.sin(dir.x * 2.4 + s1) * Math.cos(dir.y * 2.2 + s2) * Math.sin(dir.z * 2.5 + s3);
    const ridgeRaw = Math.sin(dir.x * 4.8 - s2) * Math.cos(dir.y * 4.4 + s3) * Math.sin(dir.z * 5.1 + s1);
    const ridge = (1 - Math.abs(ridgeRaw) * 2) * 0.14;
    const fine = Math.sin(dir.x * 9.3 + dir.z * 7.8 + s2) * Math.cos(dir.y * 8.9 - s1) * 0.055;

    let radial = 1.0 + lobe * 0.22 + ridge + fine;
    let craterOcclusion = 0;
    let rimHighlight = 0;

    for (let c = 0; c < craters.length; c++) {
      const cr = craters[c];
      const d = dir.distanceTo(cr.center);
      if (d < cr.rad) {
        const t = 1 - d / cr.rad;
        const bowl = t * t;
        radial -= bowl * cr.depth;
        craterOcclusion = Math.max(craterOcclusion, bowl);
      } else if (d < cr.rad + 0.11) {
        const rim = 1 - Math.abs(d - (cr.rad + 0.045)) / 0.065;
        if (rim > 0) {
          radial += rim * cr.depth * 0.34;
          rimHighlight = Math.max(rimHighlight, rim);
        }
      }
    }

    const finalR = radius * Math.max(0.54, radial);
    v.copy(dir).multiplyScalar(finalR);
    v.x *= stretchX;
    v.y *= stretchY;
    v.z *= stretchZ;
    pos.setXYZ(i, v.x, v.y, v.z);

    // Per-vertex crevice & crater ambient occlusion shading: dark crater bowls/fissures, crisp sunlit rims
    const heightNorm = THREE.MathUtils.clamp((radial - 0.62) / 0.62, 0, 1);
    const shade = THREE.MathUtils.clamp(
      0.56 + heightNorm * 0.48 - craterOcclusion * 0.32 + rimHighlight * 0.18 + Math.max(0, ridge) * 0.65,
      0.38,
      1.16
    );
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade * 0.99;
    colors[i * 3 + 2] = shade * 0.98;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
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
  const pickMeteorMat = (seed: number) => {
    const m = Math.abs(seed);
    // STRICTLY Map 2 ONLY: black obsidian & molten lava-veined meteorites (zero blue meteorites!)
    if (map.index === 2) {
      return m % 2 === 0 ? mats.blackMeteorMat : mats.magmaMat;
    }
    // STRICTLY Map 4 ONLY: lunar crater & forged metallic silver-graphite meteorites!
    if (map.index === 4 && mats.lunarCraterMat && mats.graphiteMetalMat) {
      return m % 5 === 0 || m % 5 === 2 ? mats.graphiteMetalMat : mats.lunarCraterMat;
    }
    // STRICTLY Map 5 ONLY: wet bioluminescent ocean-reef meteorites paired with volumetric clouds!
    if (map.index === 5 && mats.oceanReefMat) {
      return mats.oceanReefMat;
    }
    if (spaceProfile.body === 'ice' || spaceProfile.body === 'crystal') {
      return m % 3 === 0 ? mats.stoneMeteorMat : mats.blueMeteorMat;
    }
    if (spaceProfile.body === 'star' || map.theme === 'volcano') {
      return m % 2 === 0 ? mats.magmaMat : mats.stoneMeteorMat;
    }
    return m % 2 === 0 ? mats.stoneMeteorMat : mats.blueMeteorMat;
  };
  const rockMat = pickMeteorMat(spec.id);
  const hazardMat = new THREE.MeshBasicMaterial({
    color: 0xff4b2b,
    toneMapped: false,
  });

  let isElectricHazard = false;
  let electricRadius: number | undefined;
  const solidMeshes: Array<{
    obj: THREE.Object3D;
    radius: number;
    isLava?: boolean;
    isMine?: boolean;
    isElectric?: boolean;
  }> = [];

  const makeMovingRock = (radius: number, seed: number, mat: THREE.Material = pickMeteorMat(seed)) => {
    if (map.index === 5 && mats.map5JellyShared) {
      // Map 5: ZERO meteorites — majestic undulating electric jellyfish upright in the flight lane!
      isElectricHazard = true;
      electricRadius = Math.max(electricRadius ?? 0, radius * 1.48);
      return createJellyfishAssembly(mats.map5JellyShared, seed, radius * 1.48);
    }
    if (map.index === 6 && mats.map6MineShared) {
      const mine =
        Math.abs(seed) % 2 === 0
          ? createBlinkingFiveDotMine(mats.map6MineShared, seed, radius * 1.05)
          : createSpikedNavalMine(mats.map6MineShared, seed, radius * 1.12);
      if (Math.abs(seed) % 2 === 0) {
        mine.rotation.set(0, Math.PI, 0);
      } else {
        mine.rotation.set(seed * 0.5, seed * 0.8, seed * 0.3);
        spinPivots.push(mine);
      }
      solidMeshes.push({ obj: mine, radius: radius * 1.05, isMine: true });
      return mine;
    }
    if (map.index === 7 && mats.map7ElectricShared) {
      const tierIdx = Math.abs(Math.floor(seed * 17)) % 5;
      const sizeScale =
        tierIdx === 0 ? 0.44 : tierIdx === 1 ? 0.72 : tierIdx === 2 ? 1.05 : tierIdx === 3 ? 1.48 : 1.92;
      const orbRadius = radius * sizeScale;
      isElectricHazard = true;
      electricRadius = Math.max(electricRadius ?? 0, orbRadius * 1.18);
      const orb = createElectricChargeOrb(mats.map7ElectricShared, seed, orbRadius);
      orb.rotation.set(seed * 0.4, seed * 0.7, seed * 0.3);
      spinPivots.push(orb);
      solidMeshes.push({ obj: orb, radius: orbRadius * 0.94, isElectric: true });
      return orb;
    }
    if (map.index === 8 && mats.map8JunkShared) {
      const tierIdx = Math.abs(Math.floor(seed * 19)) % 5;
      const junkScale =
        tierIdx === 0 ? 0.48 : tierIdx === 1 ? 0.76 : tierIdx === 2 ? 1.08 : tierIdx === 3 ? 1.46 : 1.85;
      const junk = createSpaceJunkAssembly(mats.map8JunkShared, seed, radius * junkScale, 'satellite');
      junk.rotation.set(seed * 0.6, seed * 0.9, seed * 0.4);
      spinPivots.push(junk);
      solidMeshes.push({ obj: junk, radius: radius * junkScale * 0.85 });
      return junk;
    }
    if (map.index === 9 && mats.map9IceShared) {
      const tierIdx = Math.abs(Math.floor(seed * 23)) % 5;
      const iceScale =
        tierIdx === 0 ? 0.50 : tierIdx === 1 ? 0.85 : tierIdx === 2 ? 1.25 : tierIdx === 3 ? 1.72 : 2.15;
      const iceRock = createIceMeteoriteAssembly(mats.map9IceShared, seed, radius * iceScale);
      iceRock.rotation.set(seed * 0.7, seed * 1.1, seed * 0.4);
      spinPivots.push(iceRock);
      solidMeshes.push({ obj: iceRock, radius: radius * iceScale * 0.88 });
      return iceRock;
    }
    if (map.index === 10 && mats.map10LavaShared) {
      if (Math.abs(Math.floor(seed)) % 2 === 0) {
        const lava = createPureMoltenLavaMass(mats.map10LavaShared, seed, radius * 1.04);
        solidMeshes.push({ obj: lava, radius: radius * 0.98, isLava: true });
        return lava;
      }
      const cooled = createCooledMagmaStone(mats.map10LavaShared, seed, radius * 1.08);
      cooled.rotation.set(seed * 0.7, seed * 1.1, seed * 0.4);
      spinPivots.push(cooled);
      solidMeshes.push({ obj: cooled, radius: radius * 0.98 });
      return cooled;
    }
    const rock = new THREE.Mesh(createHazardAsteroidGeo(seed, radius), mat);
    rock.rotation.set(seed * 0.7, seed * 1.1, seed * 0.4);
    spinPivots.push(rock);
    solidMeshes.push({ obj: rock, radius: radius * 0.92 });
    return rock;
  };
  void rockMat;

  // Map 5 has ZERO clouds — only realistic bioluminescent jellyfish remain!
  const isCloudHazard = false;
  const cloudRadius: number | undefined = undefined;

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
    // Sculpted moving twin asteroids of varied natural sizes flanking an open space passage (ZERO crystals!)
    const halfGap = Math.max(13, spec.gapRadius);
    doorBaseHalfGap = halfGap;
    const rLeft = 6.2 + ((spec.id * 3) % 5) * 1.45;
    const rRight = 5.4 + ((spec.id * 7 + 2) % 5) * 1.55;
    const leftRock = makeMovingRock(rLeft, spec.id * 5 + 1);
    leftRock.position.set(-(halfGap + rLeft + 2.0), 0, 0);
    const rightRock = makeMovingRock(rRight, spec.id * 5 + 2);
    rightRock.position.set(halfGap + rRight + 2.0, 0, 0);
    doorLeft = leftRock;
    doorRight = rightRock;
    group.add(leftRock, rightRock);
  } else if (spec.kind === 'beam' || spec.kind === 'blocked_climb_ridge' || spec.kind === 'bridge_underpass_skim') {
    // Clean well-separated individual asteroids of contrasting sizes (ZERO orange magma rocks, ZERO clumping!)
    const blockY = spec.kind === 'bridge_underpass_skim' ? spec.offsetY + 9 : -6.5;
    const rA = 4.6 + ((spec.id * 5) % 4) * 1.65;
    const rB = 7.4 + ((spec.id * 3 + 1) % 4) * 1.85;
    const rockA = makeMovingRock(rA, spec.id * 11 + 6);
    rockA.position.set(-21.0, blockY - 1.8, -5.0);
    const rockB = makeMovingRock(rB, spec.id * 11 + 9);
    rockB.position.set(22.5, blockY + 2.4, 5.5);
    group.add(rockA, rockB);
  } else if (spec.kind === 'thermal_vortex' || spec.kind === 'jetstream_slingshot' || spec.kind === 'wall_boost_bank') {
    // Natural flanking sculpted asteroids marking the slipstream lane (ZERO floating crystals!)
    const rSide = 5.2 + ((spec.id * 4) % 4) * 1.4;
    for (const side of [-1, 1]) {
      const flank = makeMovingRock(rSide * (side > 0 ? 1.18 : 0.84), spec.id * 13 + side + 4);
      flank.position.set(side * (Math.max(16, spec.gapRadius) + rSide), side * 3.0, side * 4.0);
      group.add(flank);
    }
  } else {
    // Single clean sculpted moving solo asteroid with authentic size variety (small 4.5m up to giant 13m!)
    const sizeTier = (spec.id + map.index) % 4;
    const tierRadius = sizeTier === 0 ? 4.8 : sizeTier === 1 ? 7.6 : sizeTier === 2 ? 10.4 : 12.8;
    const coreRadius = Math.max(4.5, Math.min(13.2, (tierRadius + spec.pillarRadius) * 0.65));
    const mainRock = makeMovingRock(coreRadius, spec.id * 17 + map.index);
    group.add(mainRock);
  }
  void spaceProfile;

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
    isCloudHazard,
    cloudRadius,
    isElectricHazard,
    electricRadius,
    solidMeshes,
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

  const magmaTiled = makeTiledTexture(
    textures.volcanoBasalt ?? textures.canyonRock ?? null,
    2.0,
    2.0
  );
  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xd8c6bc,
    map: magmaTiled,
    bumpMap: magmaTiled ?? textures.bumpTex,
    bumpScale: 1.35,
    emissive: 0xff4d12,
    emissiveMap: magmaTiled,
    emissiveIntensity: 0.72,
    roughness: 0.72,
    metalness: 0.14,
    vertexColors: true,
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


  const stoneRockTex = makeTiledTexture(textures.canyonRock ?? null, 2.0, 2.0);

  // 1. Rocky silicate meteorite — weathered stratified canyon stone with deep crater AO crevices
  const stoneMeteorMat = new THREE.MeshStandardMaterial({
    color: 0xd4c8b8,
    map: stoneRockTex,
    bumpMap: stoneRockTex ?? textures.bumpTex,
    bumpScale: 1.45,
    roughness: 0.88,
    metalness: 0.06,
    emissive: 0x1c1917,
    emissiveIntensity: 0.12,
    vertexColors: true,
  });

  // 2. Classic black basalt meteorite — photorealistic raw volcanic dark stone wrap strictly on Map 2 (zero plastic sheen!), original dark basalt elsewhere
  const registerWorldTex = (tex: THREE.Texture) => {
    const list = (worldGroup.userData.spaceGeneratedTextures as THREE.Texture[] | undefined) ?? [];
    list.push(tex);
    worldGroup.userData.spaceGeneratedTextures = list;
    return tex;
  };
  const map2ObsidianTex = map.index === 2 ? createObsidianMeteoriteTextures(registerWorldTex) : null;
  const blackMeteorMat: THREE.MeshStandardMaterial =
    map.index === 2 && map2ObsidianTex
      ? new THREE.MeshStandardMaterial({
          color: 0xd4d8e0,
          map: map2ObsidianTex.albedoTex,
          bumpMap: map2ObsidianTex.bumpTex,
          bumpScale: 2.8,
          roughnessMap: map2ObsidianTex.roughnessTex,
          roughness: 0.94,
          metalness: 0.12,
          emissive: 0x050608,
          emissiveIntensity: 0.04,
          vertexColors: true,
        })
      : new THREE.MeshStandardMaterial({
          color: 0x383f4d,
          map: stoneRockTex,
          bumpMap: stoneRockTex ?? textures.bumpTex,
          bumpScale: 1.5,
          roughness: 0.78,
          metalness: 0.14,
          emissive: 0x0d121c,
          emissiveIntensity: 0.14,
          vertexColors: true,
        });

  // Strictly Map 2 ONLY: authentic photographic fractured basalt magma material with molten fissure emissive mask
  let effectiveMagmaMat: THREE.MeshStandardMaterial = magmaMat;
  if (map.index === 2) {
    const map2LavaEmissive = createLavaOnlyEmissiveMap(textures.volcanoBasalt ?? textures.canyonRock, 2.0);
    effectiveMagmaMat = new THREE.MeshPhysicalMaterial({
      color: 0xd8d2ce,
      map: magmaTiled,
      bumpMap: magmaTiled ?? textures.bumpTex,
      bumpScale: 2.0,
      roughness: 0.64,
      metalness: 0.18,
      clearcoat: 0.24,
      clearcoatRoughness: 0.4,
      envMapIntensity: 1.2,
      emissive: 0xff6218,
      emissiveMap: map2LavaEmissive ?? magmaTiled,
      emissiveIntensity: 2.1,
      vertexColors: true,
    });
  }

  // 3. Blue cryo-ice comet meteorite — fractured glacial crystal surface with deep sapphire crevasses & frosted clearcoat
  const blueIceTex = makeTiledTexture(textures.glacierIce ?? null, 2.0, 2.0);
  const blueMeteorMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4f1ff,
    map: blueIceTex,
    bumpMap: blueIceTex ?? textures.bumpTex,
    bumpScale: 1.25,
    roughness: 0.28,
    metalness: 0.12,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
    emissive: 0x0e4d6c,
    emissiveIntensity: 0.18,
    vertexColors: true,
  });

  // Map 4 ONLY: lunar crater & metallic silver-graphite obstacle materials
  let map4LunarCraterMat: THREE.MeshStandardMaterial | undefined;
  let map4GraphiteMetalMat: THREE.MeshStandardMaterial | undefined;
  if (map.index === 4) {
    const lTex = createLunarCraterTextures(registerWorldTex);
    map4LunarCraterMat = new THREE.MeshStandardMaterial({
      color: 0xf4f6fa,
      map: lTex.albedoTex,
      bumpMap: lTex.bumpTex,
      bumpScale: 2.95,
      roughnessMap: lTex.roughnessTex,
      roughness: 0.95,
      metalness: 0.02,
      emissive: 0x161b24,
      emissiveIntensity: 0.10,
      vertexColors: true,
    });
    const gTex = createGraphiteMetalMeteoriteTextures(registerWorldTex);
    map4GraphiteMetalMat = new THREE.MeshStandardMaterial({
      color: 0xc8d2de,
      map: gTex.albedoTex,
      bumpMap: gTex.bumpTex,
      bumpScale: 2.75,
      roughnessMap: gTex.roughnessTex,
      roughness: 0.96,
      metalnessMap: gTex.metalnessTex,
      metalness: 0.92,
      envMapIntensity: 2.2,
      emissive: 0x0b1018,
      emissiveIntensity: 0.08,
      vertexColors: true,
    });
  }

  // Map 5 ONLY: ultra-detailed translucent jellyfish (ZERO clouds!) + ocean-reef fallback material
  let map5OceanReefMat: THREE.MeshStandardMaterial | undefined;
  let map5JellyShared: JellyfishSharedResources | null = null;
  if (map.index === 5) {
    map5JellyShared = createJellyfishSharedResources(registerWorldTex);
    const oTex = createOceanReefMeteoriteTextures(registerWorldTex);
    map5OceanReefMat = new THREE.MeshStandardMaterial({
      color: 0xd8eef6,
      map: oTex.albedoTex,
      bumpMap: oTex.bumpTex,
      bumpScale: 2.6,
      roughnessMap: oTex.roughnessTex,
      roughness: 0.85,
      metalness: 0.14,
      emissive: 0xff3b22,
      emissiveMap: oTex.emissiveTex,
      emissiveIntensity: 1.25,
      vertexColors: true,
    });
  }

  // Map 6 ONLY: Two distinct Space Mine types (5-dot blinking spherical mine + spiked naval contact mine)
  let map6MineShared: SpaceMineSharedResources | null = null;
  if (map.index === 6) {
    map6MineShared = createSpaceMineSharedResources(registerWorldTex);
  }

  // Map 7 ONLY: Electric Charge Orbs with crackling cyan-violet discharges
  let map7ElectricShared: ElectricChargeOrbSharedResources | null = null;
  if (map.index === 7) {
    map7ElectricShared = createElectricChargeOrbSharedResources(registerWorldTex);
  }

  // Map 8 ONLY: Detailed multi-part realistic Space Junk assemblies
  let map8JunkShared: SpaceJunkSharedResources | null = null;
  if (map.index === 8) {
    map8JunkShared = createSpaceJunkSharedResources(registerWorldTex);
  }

  // Map 9 ONLY: Glacial crystalline ice meteorites in snowstorm
  let map9IceShared: IceMeteoriteSharedResources | null = null;
  if (map.index === 9) {
    map9IceShared = createIceMeteoriteSharedResources(registerWorldTex);
  }

  // Map 10 ONLY: Pure molten dripping lava masses + dark cooled solidified magma stones
  let map10LavaShared: Map10LavaSharedResources | null = null;
  if (map.index === 10) {
    map10LavaShared = createMap10LavaSharedResources(registerWorldTex);
  }

  const obstacles: ObstacleNode[] = [];
  const animatedArrows: AnimatedArrowNode[] = [];
  const biomeMats: BiomeMats = {
    primaryMat,
    obsMat,
    darkMat: darkMetalMat,
    timberMat,
    africanMat,
    easternMat,
    magmaMat: effectiveMagmaMat,
    stoneMeteorMat,
    blackMeteorMat,
    blueMeteorMat,
    volcanoCalderaMat,
    orbitalHullMat,
    satelliteMat,
    pagodaWrapMat,
    futuristicMat,
    solarBronzeMat,
    hydroSteelMat,
    pagodaGoldMat,
    forbiddenTex,
    lunarCraterMat: map4LunarCraterMat,
    graphiteMetalMat: map4GraphiteMetalMat,
    oceanReefMat: map5OceanReefMat,
    map5JellyShared,
    map6MineShared,
    map7ElectricShared,
    map8JunkShared,
    map9IceShared,
    map10LavaShared,
  };

  // 6b. Unique per-map square cargo container on monumental glowing orbital anti-grav platform (built FIRST so obstacles stay clear!)
  const cargoNode = buildMapCargoNode(map, spline, worldGroup, biomeMats.stoneMeteorMat);
  const cargoPadPos = cargoNode.platformGroup.position;
  const cargoCratePos = cargoNode.baseCrateWorldPos;

  const encounterSpecs = buildMapEncounterSpecs(map, profile.archGapRadius, profile.damageScale);
  for (const spec of encounterSpecs) {
    // Guarantee ZERO meteorites or obstacles sit on or swing across the cargo platform pickup area!
    if (Math.abs(spec.t - cargoNode.t) < 0.052) continue;
    const obsNode = buildBiomeObstacle(
      spec,
      spline,
      map,
      biomeMats,
      p.ringAccent,
      animatedArrows
    );
    const swayPad = (spec.motionAmp || 0) + Math.max(spec.gapRadius || 16, spec.pillarRadius || 16) + 175;
    if (
      obsNode.basePos.distanceTo(cargoPadPos) < swayPad ||
      obsNode.basePos.distanceTo(cargoCratePos) < swayPad
    ) {
      continue;
    }
    worldGroup.add(obsNode.group);
    obstacles.push(obsNode);
  }

  // 5b. High-detail Military-Grade Levitating Orbital Rail-Defense Turrets (Map 9: Cryo/Ice Crystal Defense Turrets!)
  const isMap9CryoTurret = map.index === 9;
  const turrets: TurretNode[] = [];
  const turretCount = Math.max(2, Math.min(5, profile.turretCount || 3));
  const turretArmorMat = new THREE.MeshPhysicalMaterial({
    color: isMap9CryoTurret ? 0xc8e8f8 : 0x8fa5bf,
    map: orbitalHullTiled,
    bumpMap: textures.bumpTex,
    bumpScale: 0.52,
    metalness: isMap9CryoTurret ? 0.36 : 0.58,
    roughness: isMap9CryoTurret ? 0.22 : 0.34,
    emissive: isMap9CryoTurret ? 0x0d2f4a : 0x0c1726,
    emissiveIntensity: isMap9CryoTurret ? 0.45 : 0.38,
    clearcoat: isMap9CryoTurret ? 0.92 : 0.32,
    clearcoatRoughness: isMap9CryoTurret ? 0.1 : 0.26,
  });
  const turretGunmetalMat = new THREE.MeshPhysicalMaterial({
    color: isMap9CryoTurret ? 0xe0f5ff : 0xb6c7dc,
    map: hydroSteelTiled,
    bumpMap: textures.bumpTex,
    bumpScale: 0.42,
    metalness: isMap9CryoTurret ? 0.48 : 0.7,
    roughness: isMap9CryoTurret ? 0.16 : 0.26,
    emissive: isMap9CryoTurret ? 0x164e63 : 0x0e1826,
    emissiveIntensity: isMap9CryoTurret ? 0.38 : 0.28,
    clearcoat: isMap9CryoTurret ? 0.96 : 0.28,
    clearcoatRoughness: isMap9CryoTurret ? 0.08 : 0.22,
  });
  const turretDarkChassisMat = new THREE.MeshStandardMaterial({
    color: isMap9CryoTurret ? 0x264c6b : 0x2f3c4e,
    bumpMap: textures.bumpTex,
    bumpScale: 0.34,
    metalness: 0.54,
    roughness: isMap9CryoTurret ? 0.32 : 0.44,
    emissive: isMap9CryoTurret ? 0x0a1e30 : 0x070d16,
    emissiveIntensity: 0.28,
  });
  const turretCopperCoilMat = new THREE.MeshPhysicalMaterial({
    color: isMap9CryoTurret ? 0x67e8f9 : 0xd97706,
    metalness: isMap9CryoTurret ? 0.35 : 0.92,
    roughness: isMap9CryoTurret ? 0.12 : 0.2,
    emissive: isMap9CryoTurret ? 0x38bdf8 : 0x5c1d0c,
    emissiveIntensity: isMap9CryoTurret ? 0.95 : 0.45,
    clearcoat: isMap9CryoTurret ? 1.0 : 0.35,
  });
  const turretAccentMat = new THREE.MeshBasicMaterial({
    color: isMap9CryoTurret ? 0x67e8f9 : 0xff2d48,
    toneMapped: false,
  });
  const turretHeatVentMat = new THREE.MeshBasicMaterial({
    color: isMap9CryoTurret ? 0x38bdf8 : 0xff7a22,
    toneMapped: false,
  });
  const turretRepulsorMat = new THREE.MeshBasicMaterial({
    color: isMap9CryoTurret ? 0xbae6fd : 0x38f2ff,
    transparent: true,
    opacity: 0.88,
    toneMapped: false,
  });
  const cryoCrystalMat = isMap9CryoTurret
    ? new THREE.MeshPhysicalMaterial({
        color: 0xb9f2ff,
        metalness: 0.08,
        roughness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        iridescence: 0.6,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.72,
        transparent: true,
        opacity: 0.88,
      })
    : null;
  const cryoCrystalGeo = isMap9CryoTurret ? new THREE.ConeGeometry(0.62, 3.6, 5) : null;

  // 6. NO start portal (open deep-space launch!) + 10 UNIQUE map-specific 3D Finish Landmarks!
  void createStartFinishGantry;
  void lang;
  const finishPt = spline.getPointAt(0.992);
  const finishTan = spline.getTangentAt(0.992).normalize();
  const finishContract = getMissionContractByMapId(map.id);
  const finishLandmark = createUniqueMapFinishLandmark(
    finishContract.finishKind,
    finishPt,
    finishTan,
    p.ringAccent || 0x38e8ff
  );
  worldGroup.add(finishLandmark.group);

  const portalVortexUniforms: Array<{ uTime: { value: number } }> = [];

  // Shared soft additive radial glow textures positioned BEHIND pickups & thrusters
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

  const cyanHaloTex = makeRadialGlowTex(
    'rgba(103, 232, 249, 0.95)',
    'rgba(56, 232, 255, 0.42)',
    'rgba(14, 165, 233, 0.12)'
  );
  const amberGlowTex = makeRadialGlowTex(
    'rgba(254, 243, 199, 0.96)',
    'rgba(251, 146, 60, 0.55)',
    'rgba(249, 115, 22, 0.12)'
  );

  // Populate Orbital Laser Defense Turrets along the track (offset cleanly from cargo platform)
  const turretLaserOuterGeo = new THREE.CylinderGeometry(0.55, 0.55, 1, 8, 1, true);
  turretLaserOuterGeo.rotateX(Math.PI / 2);
  turretLaserOuterGeo.translate(0, 0, 0.5);
  const turretLaserCoreGeo = new THREE.CylinderGeometry(0.18, 0.18, 1, 6, 1, true);
  turretLaserCoreGeo.rotateX(Math.PI / 2);
  turretLaserCoreGeo.translate(0, 0, 0.5);

  const upVec = new THREE.Vector3(0, 1, 0);
  const tmpTan = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();

  for (let ti = 0; ti < turretCount; ti++) {
    let t = turretCount === 1 ? 0.48 : 0.175 + (ti / Math.max(1, turretCount - 1)) * 0.66;
    if (Math.abs(t - cargoNode.t) < 0.055) {
      t = Math.min(0.88, cargoNode.t + 0.068);
    }
    const basePt = spline.getPointAt(t);
    spline.getTangentAt(t, tmpTan).normalize();
    tmpRight.crossVectors(tmpTan, upVec).normalize();

    const side = ti % 2 === 0 ? 1 : -1;
    const lateral = (34 + ((ti * 7 + map.index * 3) % 12)) * side;
    const vert = ti === 0 ? 5.5 : ((ti % 3) - 1) * 7.5;
    const turretPos = basePt
      .clone()
      .addScaledVector(tmpRight, lateral)
      .addScaledVector(upVec, vert);

    const g = new THREE.Group();
    g.name = `orbital-laser-turret-${ti}`;
    g.position.copy(turretPos);

    // 1. Armored octagonal gyro-stabilizer hull + geared azimuth bearing + 4 ion thruster pods
    const upperBaseRing = new THREE.Mesh(new THREE.CylinderGeometry(4.55, 5.1, 1.35, 8), turretArmorMat);
    upperBaseRing.position.y = -1.65;
    g.add(upperBaseRing);

    const lowerBaseHull = new THREE.Mesh(new THREE.CylinderGeometry(4.85, 2.85, 2.1, 8), turretDarkChassisMat);
    lowerBaseHull.position.y = -3.35;
    g.add(lowerBaseHull);

    // Geared machined azimuth turntable collar supporting the rotating weapon head
    const bearingCollar = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.65, 0.9, 16), turretGunmetalMat);
    bearingCollar.position.y = -0.58;
    g.add(bearingCollar);
    const bearingRim = new THREE.Mesh(new THREE.TorusGeometry(3.52, 0.24, 8, 24), turretDarkChassisMat);
    bearingRim.rotation.x = Math.PI / 2;
    bearingRim.position.y = -0.95;
    g.add(bearingRim);

    // Central bottom anti-grav repulsor core + soft volumetric thruster glow
    const repulsorRing = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.28, 8, 24), turretRepulsorMat);
    repulsorRing.rotation.x = Math.PI / 2;
    repulsorRing.position.y = -4.42;
    g.add(repulsorRing);

    const hoverGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cyanHaloTex,
        color: 0x38f2ff,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    hoverGlow.position.y = -5.0;
    hoverGlow.scale.set(11.5, 11.5, 1);
    g.add(hoverGlow);

    // 4 heavy armored outrigger struts terminating in dedicated cylindrical ion thruster pods
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      const strut = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.35, 3.8), turretArmorMat);
      strut.position.set(Math.cos(a) * 4.4, -1.9, Math.sin(a) * 4.4);
      strut.rotation.y = -a + Math.PI / 2;
      g.add(strut);

      const podX = Math.cos(a) * 6.05;
      const podZ = Math.sin(a) * 6.05;
      const podCasing = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 1.08, 2.35, 10), turretGunmetalMat);
      podCasing.position.set(podX, -2.05, podZ);
      g.add(podCasing);

      const podCap = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.92, 0.55, 10), turretArmorMat);
      podCap.position.set(podX, -0.62, podZ);
      g.add(podCap);

      const podNozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.84, 0.55, 10), turretDarkChassisMat);
      podNozzle.position.set(podX, -3.45, podZ);
      g.add(podNozzle);

      const podRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.14, 6, 14), turretRepulsorMat);
      podRing.rotation.x = Math.PI / 2;
      podRing.position.set(podX, -3.72, podZ);
      g.add(podRing);
    }

    // 2. Articulated Military-Grade Armored Twin-Railgun Head (tracks player smoothly in 3D!)
    const headGroup = new THREE.Group();
    headGroup.position.y = 0.85;

    // Main faceted armored mantle + sloped ballistic frontal glacis + dark underside cradle
    const mainChassis = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.75, 5.6), turretArmorMat);
    mainChassis.position.set(0, 0.3, -0.3);
    headGroup.add(mainChassis);

    const upperGlacis = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 3.65, 1.45, 6), turretArmorMat);
    upperGlacis.rotation.y = Math.PI / 6;
    upperGlacis.position.set(0, 2.15, -0.45);
    headGroup.add(upperGlacis);

    const frontMantle = new THREE.Mesh(new THREE.BoxGeometry(4.1, 2.05, 1.9), turretGunmetalMat);
    frontMantle.position.set(0, 0.25, 2.85);
    headGroup.add(frontMantle);

    // Armored side cheek shields protecting weapon trunnions
    for (const sx of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.35, 4.9), turretArmorMat);
      cheek.position.set(sx * 2.85, 0.4, -0.1);
      cheek.rotation.z = sx * -0.14;
      headGroup.add(cheek);
    }

    // Rear thermal heatsink radiator block with 5 cooling fins + recessed amber exhaust vent
    const rearBlock = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.1, 1.85), turretDarkChassisMat);
    rearBlock.position.set(0, 0.35, -3.65);
    headGroup.add(rearBlock);
    for (let fi = -2; fi <= 2; fi++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.95, 1.25), turretGunmetalMat);
      fin.position.set(fi * 0.72, 0.45, -4.55);
      headGroup.add(fin);
    }
    const rearGlowVent = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.42, 0.22), turretHeatVentMat);
    rearGlowVent.position.set(0, 0.35, -4.62);
    headGroup.add(rearGlowVent);

    // Recessed electro-optic targeting slit visor on frontal mantle
    const visorHousing = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.92, 0.75), turretDarkChassisMat);
    visorHousing.position.set(0, 0.62, 3.68);
    headGroup.add(visorHousing);
    const visorSlit = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.32, 0.26), turretAccentMat);
    visorSlit.position.set(0, 0.62, 4.02);
    headGroup.add(visorSlit);

    // Top armored military FLIR electro-optic targeting pod + dual tactical comms antennas
    const sensorHousing = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.15, 1.95), turretArmorMat);
    sensorHousing.position.set(0, 3.35, 0.35);
    headGroup.add(sensorHousing);
    const sensorHood = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.3, 2.25), turretGunmetalMat);
    sensorHood.position.set(0, 3.98, 0.55);
    headGroup.add(sensorHood);
    const sensorBezel = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.74, 0.34), turretDarkChassisMat);
    sensorBezel.position.set(0, 3.35, 1.26);
    headGroup.add(sensorBezel);

    const beaconMat = new THREE.MeshBasicMaterial({
      color: isMap9CryoTurret ? 0x67e8f9 : 0xff2d48,
      toneMapped: false,
    });
    // Precision laser-rangefinder optic (right) + secondary cyan FLIR thermal optic (left)
    const sensorLens = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.24, 14), beaconMat);
    sensorLens.rotation.x = Math.PI / 2;
    sensorLens.position.set(0.38, 3.35, 1.38);
    headGroup.add(sensorLens);
    const flirOptic = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.24, 14), turretRepulsorMat);
    flirOptic.rotation.x = Math.PI / 2;
    flirOptic.position.set(-0.36, 3.35, 1.38);
    headGroup.add(flirOptic);

    const radarMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 2.45, 6), turretGunmetalMat);
    radarMast.position.set(-1.38, 3.85, -1.25);
    radarMast.rotation.z = 0.08;
    headGroup.add(radarMast);
    const radarMast2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.09, 1.65, 6), turretGunmetalMat);
    radarMast2.position.set(1.38, 3.45, -1.35);
    radarMast2.rotation.z = -0.07;
    headGroup.add(radarMast2);

    const muzzleLeft = new THREE.Object3D();
    const muzzleRight = new THREE.Object3D();
    const muzzleFlashLeftMat = new THREE.MeshBasicMaterial({
      color: isMap9CryoTurret ? 0x67e8f9 : 0xff2d48,
      toneMapped: false,
    });
    const muzzleFlashRightMat = new THREE.MeshBasicMaterial({
      color: isMap9CryoTurret ? 0x67e8f9 : 0xff2d48,
      toneMapped: false,
    });

    // 3. Twin Heavy Rail-Plasma Autocannons (armored breech + recoiling barrel + copper accelerator coils + perforated muzzle brake!)
    const barrelMeshes: THREE.Mesh[] = [];
    for (const [bIdx, sx] of [-3.35, 3.35].entries()) {
      // Heavy armored cannon breech housing & trunnion
      const breech = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.95, 4.65), turretArmorMat);
      breech.position.set(sx, -0.05, 1.35);
      headGroup.add(breech);

      const breechShroud = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.62, 3.9), turretGunmetalMat);
      breechShroud.position.set(sx, 0.85, 1.65);
      headGroup.add(breechShroud);

      // Fixed outer twin rail-guide bars flanking the recoiling barrel
      for (const railY of [-0.52, 0.42]) {
        const railBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 5.4), turretDarkChassisMat);
        railBar.position.set(sx, railY, 5.45);
        headGroup.add(railBar);
      }

      // Recoiling heavy stepped ordnance barrel (children recoil cleanly with barrelMeshes[bi]!)
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 6.8, 12), turretGunmetalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(sx, -0.05, 5.5);

      // 3 copper electromagnetic rail accelerator coils mounted along the recoiling barrel
      for (const cz of [-1.2, 0.45, 1.95]) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.11, 8, 16), turretCopperCoilMat);
        coil.rotation.x = Math.PI / 2;
        coil.position.y = cz;
        barrel.add(coil);
      }

      // Machined slotted muzzle brake collar at the barrel tip
      const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.46, 1.05, 8), turretDarkChassisMat);
      muzzleBrake.position.y = 3.25;
      barrel.add(muzzleBrake);

      // Flush glowing recessed plasma muzzle vent (NO protruding red sphere ball!)
      const flashMat = bIdx === 0 ? muzzleFlashLeftMat : muzzleFlashRightMat;
      const muzzleCore = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.35, 10), flashMat);
      muzzleCore.position.y = 3.72;
      barrel.add(muzzleCore);

      headGroup.add(barrel);
      barrelMeshes.push(barrel);

      const anchor = bIdx === 0 ? muzzleLeft : muzzleRight;
      anchor.position.set(sx, -0.05, 9.45);
      headGroup.add(anchor);
    }

    // Map 9 Cryo Turret: 5 translucent glacier crystal capacitor spires framing the armor
    if (isMap9CryoTurret && cryoCrystalGeo && cryoCrystalMat) {
      const spireSpecs: Array<[number, number, number, number, number, number, number]> = [
        [-2.75, 2.75, -1.05, -0.35, 0.2, 0.58, 1.05],
        [2.75, 2.75, -1.05, -0.35, -0.2, -0.58, 1.05],
        [-3.45, 0.85, -2.55, -0.82, 0.15, 0.65, 0.85],
        [3.45, 0.85, -2.55, -0.82, -0.15, -0.65, 0.85],
        [0, 4.95, -0.25, -0.18, 0, 0, 1.15],
      ];
      for (const [px, py, pz, rx, ry, rz, sc] of spireSpecs) {
        const spire = new THREE.Mesh(cryoCrystalGeo, cryoCrystalMat);
        spire.position.set(px, py, pz);
        spire.rotation.set(rx, ry, rz);
        spire.scale.setScalar(sc);
        headGroup.add(spire);
      }
    }

    g.add(headGroup);

    // Compatibility beam meshes remain permanently hidden — turrets fire rapid discrete laser blaster bolts!
    const laserBeamMat = new THREE.MeshBasicMaterial({
      color: 0xff2244,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const laserBeam = new THREE.Mesh(turretLaserOuterGeo, laserBeamMat);
    laserBeam.visible = false;
    laserBeam.frustumCulled = false;
    worldGroup.add(laserBeam);

    const laserCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffe4e6,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    const laserCore = new THREE.Mesh(turretLaserCoreGeo, laserCoreMat);
    laserCore.visible = false;
    laserCore.frustumCulled = false;
    worldGroup.add(laserCore);

    worldGroup.add(g);

    turrets.push({
      t,
      pos: turretPos,
      cooldown: 0.65 + (ti % 3) * 0.35,
      beaconMat,
      group: g,
      headGroup,
      muzzleLeft,
      muzzleRight,
      muzzleFlashMats: [muzzleFlashLeftMat, muzzleFlashRightMat],
      barrelMeshes: [barrelMeshes[0], barrelMeshes[1]],
      barrelRecoil: [0, 0],
      burstShotsRemaining: 0,
      burstShotTimer: 0,
      barrelToggle: ti % 2 === 1,
      laserBeam,
      laserBeamMat,
      laserCore,
      laserCoreMat,
      laserFlashTimer: 0,
      hoverBaseY: turretPos.y,
      hoverPhase: ti * 1.45,
      hp: 2,
      maxHp: 2,
      alive: true,
    });
  }

  // 7. Restore Collectible Rockets (3 to 4 per map depending on map!) with TWO animated arrows STRICTLY AT THE TOP ONLY!
  const gates: RingGateNode[] = [];
  const baseMissileCount = computeMapMissilePickupCount(
    map.courseLengthMeters,
    map.difficultyTier
  );
  const baseResolvedMissiles = resolveTrackMissilePickupCount(
    baseMissileCount,
    map.courseLengthMeters,
    map.difficultyTier
  );
  const missilePickupCount =
    map.id === 'alpine'
      ? Math.max(6, baseResolvedMissiles)
      : map.id === 'glacier' || map.id === 'sahara' || map.id === 'storm_sea'
      ? Math.max(5, baseResolvedMissiles)
      : map.id === 'neon_city' || map.id === 'stratosphere'
      ? Math.max(7, baseResolvedMissiles)
      : baseResolvedMissiles;
  const ringMatAmber = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const ringMatCyan = new THREE.MeshBasicMaterial({
    color: 0x38e8ff,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  for (let mi = 0; mi < missilePickupCount; mi++) {
    let t = 0.16 + (mi / Math.max(1, missilePickupCount - 1)) * 0.68;
    // Keep clear separation from the cargo platform so neither crowds the other
    if (Math.abs(t - cargoNode.t) < 0.06) {
      t = t < cargoNode.t ? Math.max(0.11, cargoNode.t - 0.068) : Math.min(0.88, cargoNode.t + 0.068);
    }

    const pt = spline.getPointAt(t);
    spline.getTangentAt(t, tmpTan).normalize();
    tmpRight.crossVectors(tmpTan, upVec).normalize();

    const sideSign = mi % 2 === 0 ? -1 : 1;
    const offX = mi === 0 ? -10 : sideSign * (15 + ((mi * 5 + map.index * 3) % 9));
    const offY = mi === 0 ? 4.5 : mi % 2 === 1 ? 8.5 : -1.5;
    const center = pt
      .clone()
      .addScaledVector(tmpRight, offX)
      .addScaledVector(upVec, offY);

    const gateGroup = new THREE.Group();
    gateGroup.name = `missile-pickup-${mi}`;
    gateGroup.position.copy(center);
    // Align local +Z with track direction so the two top chevron arrows face approaching pilots cleanly
    gateGroup.lookAt(center.clone().add(tmpTan));

    // Spinning heroic 3D collectible rocket + luminous orbital containment rings
    const innerPivot = new THREE.Group();
    const rocketMesh = createBespokeBlenderMissile('typhoon_s', 5.4);
    rocketMesh.rotation.set(0.28, 0.35, -0.38);
    innerPivot.add(rocketMesh);

    // Crisp glowing SQUARE armored pickup frame (unmistakably distinct from round asteroids!) around the spinning rocket
    const sqOuterHalf = 6.9;
    const sqOuterThick = 0.56;
    const sqOuterLen = sqOuterHalf * 2 + sqOuterThick;
    const sqBarHGeo = new THREE.BoxGeometry(sqOuterLen, sqOuterThick, sqOuterThick);
    const sqBarVGeo = new THREE.BoxGeometry(sqOuterThick, sqOuterLen, sqOuterThick);
    const sqCornerGeo = new THREE.BoxGeometry(1.35, 1.35, 0.95);
    const sqCornerMat = new THREE.MeshBasicMaterial({
      color: 0xfff7ed,
      toneMapped: false,
    });
    for (const s of [-1, 1]) {
      const topBar = new THREE.Mesh(sqBarHGeo, ringMatAmber);
      topBar.position.set(0, s * sqOuterHalf, 0);
      gateGroup.add(topBar);
      const sideBar = new THREE.Mesh(sqBarVGeo, ringMatAmber);
      sideBar.position.set(s * sqOuterHalf, 0, 0);
      gateGroup.add(sideBar);
      for (const sy of [-1, 1]) {
        const corner = new THREE.Mesh(sqCornerGeo, sqCornerMat);
        corner.position.set(s * sqOuterHalf, sy * sqOuterHalf, 0);
        gateGroup.add(corner);
      }
    }

    // Secondary sleek inner cyan square hairline gently framing the rocket inside
    const sqInnerHalf = 5.4;
    const sqInnerThick = 0.24;
    const sqInnerLen = sqInnerHalf * 2 + sqInnerThick;
    const sqInHGeo = new THREE.BoxGeometry(sqInnerLen, sqInnerThick, sqInnerThick);
    const sqInVGeo = new THREE.BoxGeometry(sqInnerThick, sqInnerLen, sqInnerThick);
    for (const s of [-1, 1]) {
      const ih = new THREE.Mesh(sqInHGeo, ringMatCyan);
      ih.position.set(0, s * sqInnerHalf, 0);
      gateGroup.add(ih);
      const iv = new THREE.Mesh(sqInVGeo, ringMatCyan);
      iv.position.set(s * sqInnerHalf, 0, 0);
      gateGroup.add(iv);
    }

    gateGroup.add(innerPivot);

    // Warm radial glow sprite behind rocket
    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: amberGlowTex,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    glowSprite.scale.set(17, 17, 1);
    gateGroup.add(glowSprite);

    // TWO stacked animated glowing downward chevron arrows STRICTLY DIRECTLY ABOVE the rocket (ZERO side arrows!)
    const arrowLower = createTranslucentArrowMesh(0xfbbf24, 'down', 1.48, 0.94);
    arrowLower.group.position.set(0, 10.6, 0);
    gateGroup.add(arrowLower.group);
    animatedArrows.push({
      obj: arrowLower.group,
      mat: arrowLower.mat,
      axis: 'y',
      dir: -1,
      basePos: 10.6,
      phase: 0,
      baseOpacity: 0.94,
    });

    const arrowUpper = createTranslucentArrowMesh(0xf97316, 'down', 1.18, 0.88);
    arrowUpper.group.position.set(0, 15.0, 0);
    gateGroup.add(arrowUpper.group);
    animatedArrows.push({
      obj: arrowUpper.group,
      mat: arrowUpper.mat,
      axis: 'y',
      dir: -1,
      basePos: 15.0,
      phase: 0.45,
      baseOpacity: 0.88,
    });

    worldGroup.add(gateGroup);

    const challengeKind: MissilePickupChallengeKind =
      offY >= 6 ? 'high_climb' : offY <= -1 ? 'low_dive' : 'tunnel_risk';

    gates.push({
      index: mi,
      t,
      center,
      radius: 12.5,
      group: gateGroup,
      innerMesh: innerPivot,
      glowSprite,
      passed: false,
      kind: 'missile',
      challengeKind,
    });
  }

  void getMapSurfaceDangerKind;
  void tier;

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
    startLights: [],
    portalVortexUniforms,
    finishLandmark,
    cargoNode,
    skyMesh,
    waterTex,
    ambientParticles,
    seaSurfaceMesh,
  };
}
