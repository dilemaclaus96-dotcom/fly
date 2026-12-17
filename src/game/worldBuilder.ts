import * as THREE from 'three';
import { MapDef } from './airCatalog';
import {
  getMapDifficultyProfile,
  ObstacleKind,
  ObstacleLogicSpec,
  ObstacleMotionType,
} from './obstaclePhysics';

export interface RingGateNode {
  index: number;
  t: number;
  center: THREE.Vector3;
  radius: number;
  group: THREE.Group;
  innerMesh: THREE.Object3D;
  passed: boolean;
  kind?: 'coin' | 'missile';
}

export interface ObstacleNode {
  spec: ObstacleLogicSpec;
  group: THREE.Group;
  basePos: THREE.Vector3;
  rightVec: THREE.Vector3;
  upVec: THREE.Vector3;
  spinPivots: THREE.Object3D[];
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
  const segZ = 112;
  const segX = 32;
  const halfWidth = map.theme === 'glacier' ? 380 : 460;
  const vertCount = (segZ + 1) * (segX + 1);
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  const indices: number[] = [];

  const tmp = new THREE.Color();
  const cValleyDark = new THREE.Color(0x1f4729);
  const cValleyBright = new THREE.Color(0x3a6e3c);
  const cGranite = new THREE.Color(0x5e6770);
  const cSnow = new THREE.Color(0xeef5fc);

  const cCanyonFloor = new THREE.Color(0xa14d28);
  const cCanyonMid = new THREE.Color(0xd27042);
  const cCanyonRim = new THREE.Color(0xe89b60);

  const cGlacierBase = new THREE.Color(0x2d7091);
  const cGlacierIce = new THREE.Color(0x9be2f7);
  const cGlacierRim = new THREE.Color(0xe6f8ff);

  const cSaharaDeep = new THREE.Color(0xb67936);
  const cSaharaCrest = new THREE.Color(0xf1be72);

  const cBasaltFloor = new THREE.Color(0x221717);
  const cBasaltCliff = new THREE.Color(0x3d2a2a);
  const cCalderaEmber = new THREE.Color(0x6b2819);

  const tmpPt = new THREE.Vector3();
  const tmpTan = new THREE.Vector3();
  const tmpRight = new THREE.Vector3();

  for (let iz = 0; iz <= segZ; iz++) {
    const rawT = iz / segZ;
    const clampedT = Math.max(0, Math.min(1, rawT));
    spline.getPointAt(clampedT, tmpPt);
    spline.getTangentAt(clampedT, tmpTan).normalize();
    tmpRight.crossVectors(tmpTan, WORLD_UP).normalize();

    // Extend ends gently beyond 0..1 so horizon never drops off abruptly
    const extraZ =
      rawT < 0 ? rawT * 420 : rawT > 1 ? (rawT - 1) * 420 : 0;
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

      // Subtle multi-octave noise along world coords
      const ridge1 = Math.abs(Math.sin(wz * 0.0042 + wx * 0.0029 + map.index));
      const ridge2 = Math.abs(Math.cos(wz * 0.0095 - wx * 0.0072 + map.index * 1.7));
      const roll = Math.sin(wz * 0.006 + sNorm * 4.5) * Math.cos(wx * 0.005);

      let y = 0;

      if (map.theme === 'canyon') {
        // Wide dry flat canyon bed (clear >= 66m at start gantry!), then dramatic stepped sandstone terraces
        const startWide = iz < 8 ? 72 : 52;
        const tRim = Math.max(0, (absLat - startWide) / 145);
        const mesaStep = Math.floor(Math.min(3.5, tRim * 3.4)) * 34 + (tRim * 3.4 % 1) * 18;
        const cliff = Math.pow(Math.min(1.35, tRim), 1.25) * 155 + mesaStep * 0.55;
        y = 16 + roll * 4 + cliff + ridge1 * (absLat > startWide ? 55 : 3);
        const hNorm = Math.max(0, Math.min(1, (y - 14) / 210));
        if (hNorm < 0.35) tmp.copy(cCanyonFloor).lerp(cCanyonMid, hNorm / 0.35);
        else tmp.copy(cCanyonMid).lerp(cCanyonRim, (hNorm - 0.35) / 0.65);
      } else if (map.theme === 'forest') {
        // Continuous Alpine Mountain Valley: lush emerald meadows above lake level (y=11),
        // dipping into calm mountain lake basins where sin < -0.5, rising into jagged snow-capped ridges!
        const valleyFloor = 16 + Math.sin(wz * 0.0028) * 8.5 + (absLat > 26 ? 4 : -2);
        const tSlope = Math.max(0, (absLat - 46) / 215);
        const alpineRidge =
          Math.pow(tSlope, 1.28) * 235 +
          Math.pow(tSlope, 0.82) * (ridge1 * 92 + ridge2 * 46);
        y = valleyFloor + alpineRidge;
        const hNorm = Math.max(0, Math.min(1, (y - 12) / 290));
        const snowLine = 0.56 + Math.sin(wz * 0.005 + wx * 0.004) * 0.07;
        if (hNorm < 0.34) tmp.copy(cValleyDark).lerp(cValleyBright, hNorm / 0.34);
        else if (hNorm < snowLine)
          tmp.copy(cValleyBright).lerp(cGranite, (hNorm - 0.34) / Math.max(0.08, snowLine - 0.34));
        else tmp.copy(cGranite).lerp(cSnow, Math.min(1, (hNorm - snowLine) / 0.16));
      } else if (map.theme === 'glacier') {
        // Sheer towering ice canyon cliffs (wide clear corridor at start gantry!)
        const startWide = iz < 8 ? 72 : 56;
        const tWall = Math.max(0, (absLat - startWide) / 110);
        const steppedIce = Math.pow(Math.min(1.4, tWall), 0.78) * 215 + ridge1 * (absLat > startWide ? 62 : 2);
        y = 14 + steppedIce + Math.sin(wz * 0.008) * 3;
        const hNorm = Math.max(0, Math.min(1, (y - 12) / 245));
        if (hNorm < 0.45) tmp.copy(cGlacierBase).lerp(cGlacierIce, hNorm / 0.45);
        else tmp.copy(cGlacierIce).lerp(cGlacierRim, (hNorm - 0.45) / 0.55);
      } else if (map.theme === 'desert') {
        // Continuous rolling wind-sculpted Sahara sand dunes & stepped desert plateaus
        const duneWave = Math.abs(Math.sin(wz * 0.0055 + wx * 0.0038)) * 30;
        const duneShelf = Math.max(0, (absLat - 48) / 260) * 85;
        y = 14 + duneWave + duneShelf + roll * 10;
        const hNorm = Math.max(0, Math.min(1, (y - 14) / 95));
        tmp.copy(cSaharaDeep).lerp(cSaharaCrest, hNorm);
      } else {
        // Map 9 Volcano: rugged dark obsidian caldera terrain with sunken glowing magma river channel at center!
        const meander = Math.sin(wz * 0.0035) * 24;
        const distFromMagmaRiver = Math.abs(lat - meander);
        const riverDip = distFromMagmaRiver < 32 ? -10 : 0;
        const tWall = Math.max(0, (absLat - 42) / 175);
        const calderaWall =
          Math.pow(tWall, 1.1) * 195 + (absLat > 42 ? ridge1 * 76 + ridge2 * 36 : 0);
        y = 20 + riverDip + calderaWall + roll * 4;
        const hNorm = Math.max(0, Math.min(1, (y - 14) / 215));
        if (hNorm < 0.25) tmp.copy(cCalderaEmber).lerp(cBasaltFloor, hNorm / 0.25);
        else tmp.copy(cBasaltFloor).lerp(cBasaltCliff, (hNorm - 0.25) / 0.75);
      }

      // Clamp floor clearance comfortably under waypoints
      y = Math.min(y, pathY + (absLat < 60 ? -24 : 260));

      const idx = iz * (segX + 1) + ix;
      positions[idx * 3] = wx;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = wz;

      uvs[idx * 2] = u * 10;
      uvs[idx * 2 + 1] = rawT * 46;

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
    roughness: 0.3,
  });
  const stripeMat = new THREE.MeshBasicMaterial({ color: accentHex });
  const thrusterMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

  const span = 38;
  const h = 44;
  for (const s of [-1, 1]) {
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(3.0, h, 3.4), pillarMat);
    pylon.position.set(s * span, 0, 0);
    g.add(pylon);

    const glow = new THREE.Mesh(new THREE.BoxGeometry(0.65, h * 0.86, 3.6), stripeMat);
    glow.position.set(s * (span - 1.5), 0, 0);
    g.add(glow);

    const hoverPod = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 1.4, 3.2, 8), pillarMat);
    hoverPod.position.set(s * span, -h * 0.5 - 1.6, 0);
    g.add(hoverPod);

    const jet = new THREE.Mesh(new THREE.ConeGeometry(1.5, 4.2, 8), thrusterMat);
    jet.rotation.x = Math.PI;
    jet.position.set(s * span, -h * 0.5 - 4.8, 0);
    g.add(jet);
  }

  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(span * 2 + 5, 4.2, 3.8), pillarMat);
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
    new THREE.PlaneGeometry(36, 8.6),
    new THREE.MeshBasicMaterial({ map: bannerTex })
  );
  banner.position.set(0, h * 0.5 + 0.5, 2.1);
  g.add(banner);
  const bannerBack = new THREE.Mesh(
    new THREE.PlaneGeometry(36, 8.6),
    new THREE.MeshBasicMaterial({ map: bannerTex })
  );
  bannerBack.position.set(0, h * 0.5 + 0.5, -2.1);
  bannerBack.rotation.y = Math.PI;
  g.add(bannerBack);

  if (!isFinish) {
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      lights.push(mat);
      const pod = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 8), mat);
      pod.position.set((i - 1) * 5.2, h * 0.5 - 5.2, -2.2);
      g.add(pod);
    }
  } else {
    const finishLoop = new THREE.Mesh(
      new THREE.TorusGeometry(24, 1.05, 10, 40),
      new THREE.MeshBasicMaterial({ color: 0xff5a1f })
    );
    finishLoop.position.set(0, 0, 0);
    g.add(finishLoop);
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

function buildBiomeObstacle(
  spec: ObstacleLogicSpec,
  spline: THREE.CatmullRomCurve3,
  map: MapDef,
  mats: BiomeMats,
  glowAccentHex: number
): ObstacleNode {
  const pt = spline.getPointAt(spec.t);
  const tan = spline.getTangentAt(spec.t).normalize();
  const rightVec = new THREE.Vector3().crossVectors(tan, WORLD_UP).normalize();
  const upVec = new THREE.Vector3().crossVectors(rightVec, tan).normalize();

  const group = new THREE.Group();
  const basePos = pt
    .clone()
    .addScaledVector(rightVec, spec.kind === 'beam' ? 0 : spec.offsetX)
    .addScaledVector(upVec, spec.kind === 'slit' ? 0 : spec.offsetY);

  group.position.copy(basePos);
  group.lookAt(basePos.clone().add(tan));

  const spinPivots: THREE.Object3D[] = [];
  const beaconMat = new THREE.MeshBasicMaterial({ color: glowAccentHex });
  const hazardMat = new THREE.MeshBasicMaterial({ color: 0xff3b1f });
  const cyanLaserMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee });
  const emeraldLaserMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  const lavaMat = mats.magmaMat;
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf5c249,
    metalness: 0.88,
    roughness: 0.18,
  });

  const theme = map.theme;
  const variant = spec.variant ?? 0;

  const techSurfaceMat =
    theme === 'desert' || theme === 'canyon'
      ? mats.solarBronzeMat
      : theme === 'city_sunset'
      ? mats.pagodaWrapMat
      : theme === 'volcano'
      ? mats.volcanoCalderaMat
      : theme === 'stratosphere'
      ? mats.orbitalHullMat
      : theme === 'storm' || theme === 'abandoned_base'
      ? mats.hydroSteelMat
      : mats.futuristicMat;

  const secondarySurfaceMat =
    theme === 'volcano'
      ? mats.volcanoCalderaMat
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

  if (spec.kind === 'arch') {
    const gapR = spec.gapRadius;

    if (theme === 'volcano') {
      // MAP 9: Sculpted Obsidian-Magma Caldera Ring Portal with glowing molten inner channel
      const outer = new THREE.Mesh(
        sculptCraggyGeometry(new THREE.TorusGeometry(gapR + 3.6, 2.9, 10, 22), spec.id * 11, 0.16),
        mats.volcanoCalderaMat
      );
      group.add(outer);
      const lavaRim = new THREE.Mesh(new THREE.TorusGeometry(gapR + 0.85, 0.68, 8, 28), lavaMat);
      group.add(lavaRim);
      const flareRing = new THREE.Group();
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2 + (variant % 2 === 0 ? 0 : Math.PI / 4);
        const ember = new THREE.Mesh(new THREE.OctahedronGeometry(1.85, 0), lavaMat);
        ember.position.set(Math.cos(ang) * (gapR + 4.4), Math.sin(ang) * (gapR + 4.4), 0);
        flareRing.add(ember);
      }
      group.add(flareRing);
      spinPivots.push(flareRing);
    } else if (theme === 'stratosphere') {
      // MAP 10: Aerospace Titanium & Gold Orbital Station Dock Ring
      const hullRing = new THREE.Mesh(new THREE.TorusGeometry(gapR + 3.1, 2.4, 10, 32), mats.orbitalHullMat);
      group.add(hullRing);
      const trim = new THREE.Mesh(new THREE.TorusGeometry(gapR + 0.8, 0.48, 8, 32), goldAccentMat);
      group.add(trim);
      const chevronRing = new THREE.Mesh(new THREE.TorusGeometry(gapR + 1.5, 0.32, 6, 32), cyanLaserMat);
      chevronRing.position.z = 1.6;
      group.add(chevronRing);
      const dishRotor = new THREE.Group();
      for (let a = 0; a < 3; a++) {
        const ang = (a * Math.PI * 2) / 3;
        const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 5.2, 6), mats.satelliteMat);
        fin.position.set(Math.cos(ang) * (gapR + 6.4), Math.sin(ang) * (gapR + 6.4), 0);
        fin.rotation.z = ang - Math.PI / 2;
        dishRotor.add(fin);
      }
      group.add(dishRotor);
      spinPivots.push(dishRotor);
    } else if (theme === 'city_sunset') {
      // MAP 5: Ornate Circular Eastern Moon-Gate Ring wrapped in crimson-gold lacquer texture
      const moonGate = new THREE.Mesh(new THREE.TorusGeometry(gapR + 3.4, 2.7, 10, 28), mats.pagodaWrapMat);
      group.add(moonGate);
      const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(gapR + 0.9, 0.52, 8, 28), goldAccentMat);
      group.add(goldTrim);
      for (const s of [-1, 1]) {
        const lantern = new THREE.Mesh(
          new THREE.SphereGeometry(2.1, 10, 8),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
        );
        lantern.position.set(s * (gapR + 4.8), -gapR * 0.35, 0);
        group.add(lantern);
      }
    } else if (variant === 1) {
      // VARIANT 1: Spinning Turbine / Iris Ring Gate (zero vertical columns or boxes!)
      const shell = new THREE.Mesh(
        new THREE.TorusGeometry(gapR + 3.2, 2.5, 10, 24),
        secondarySurfaceMat
      );
      group.add(shell);

      const innerBeacon = new THREE.Mesh(
        new THREE.TorusGeometry(gapR + 0.9, 0.48, 8, 28),
        cyanLaserMat
      );
      group.add(innerBeacon);

      const irisRotor = new THREE.Group();
      for (let a = 0; a < 6; a++) {
        const ang = (a * Math.PI) / 3;
        const vane = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 6.2, 6), mats.darkMat);
        vane.position.set(Math.cos(ang) * (gapR + 5.6), Math.sin(ang) * (gapR + 5.6), 0);
        vane.rotation.z = ang - Math.PI / 2 + 0.25;
        irisRotor.add(vane);
        const tipGlow = new THREE.Mesh(new THREE.SphereGeometry(0.85, 8, 6), beaconMat);
        tipGlow.position.set(Math.cos(ang) * (gapR + 2.4), Math.sin(ang) * (gapR + 2.4), 0);
        irisRotor.add(tipGlow);
      }
      group.add(irisRotor);
      spinPivots.push(irisRotor);
    } else if (variant === 2) {
      // VARIANT 2: Twin-Arc Split Plasma Ring Gate (curved plasma crescents, zero box walls!)
      for (const s of [-1, 1]) {
        const arc = new THREE.Mesh(
          new THREE.TorusGeometry(gapR + 3.4, 2.5, 8, 18, Math.PI * 0.72),
          techSurfaceMat
        );
        arc.rotation.z = s === 1 ? -Math.PI * 0.36 : Math.PI * 0.64;
        group.add(arc);
      }
      const guideRing = new THREE.Mesh(
        new THREE.TorusGeometry(gapR + 0.8, 0.44, 8, 26),
        emeraldLaserMat
      );
      group.add(guideRing);
      const scannerRotor = new THREE.Group();
      for (const sy of [-1, 1]) {
        const node = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0), goldAccentMat);
        node.position.set(0, sy * (gapR + 3.6), 0);
        scannerRotor.add(node);
      }
      group.add(scannerRotor);
      spinPivots.push(scannerRotor);
    } else if (variant === 3) {
      // VARIANT 3: Dual-Ring Hyper Acceleration Portal (circular twin rings, zero square boxes!)
      for (const dz of [-7.5, 7.5]) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(gapR + 3.2, 2.2, 8, 24),
          secondarySurfaceMat
        );
        ring.position.z = dz;
        group.add(ring);

        const plasmaLoop = new THREE.Mesh(
          new THREE.TorusGeometry(gapR + 0.9, 0.48, 8, 24),
          dz < 0 ? cyanLaserMat : goldAccentMat
        );
        plasmaLoop.position.z = dz;
        group.add(plasmaLoop);
      }
      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2 + Math.PI / 4;
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 16, 8), mats.darkMat);
        strut.rotation.x = Math.PI / 2;
        strut.position.set(Math.cos(ang) * (gapR + 4.0), Math.sin(ang) * (gapR + 4.0), 0);
        group.add(strut);
      }
    } else if (theme === 'canyon') {
      // MAP 1: Sculpted red sandstone canyon natural ring arch (zero rigid straight columns below!)
      const archStone = new THREE.Mesh(
        sculptCraggyGeometry(new THREE.TorusGeometry(gapR + 4.2, 3.8, 10, 24), spec.id * 11, 0.2),
        mats.primaryMat
      );
      archStone.scale.set(1.04, 1.0, 1.8);
      group.add(archStone);
      const bronzeRing = new THREE.Mesh(new THREE.TorusGeometry(gapR + 0.9, 0.48, 8, 24), mats.solarBronzeMat);
      group.add(bronzeRing);
    } else if (theme === 'abandoned_base') {
      // MAP 2: Curved Steel Airbase Hangar Ring Arch (clear circular tunnel without side box clutter!)
      const ringArch = new THREE.Mesh(
        new THREE.TorusGeometry(gapR + 3.4, 2.8, 10, 24),
        mats.hydroSteelMat
      );
      ringArch.scale.set(1.0, 1.0, 2.8);
      group.add(ringArch);
      const beaconRing = new THREE.Mesh(new THREE.TorusGeometry(gapR + 0.95, 0.55, 8, 28), beaconMat);
      group.add(beaconRing);
      for (const s of [-1, 1]) {
        addHoverPod(group, s * (gapR + 6.8), -gapR * 0.45, 0, glowAccentHex, 0.95);
      }
    } else if (theme === 'forest') {
      // MAP 3: Alpine Circular Timber-and-Bronze Wind Ring (pure ring, zero square wooden crates!)
      const timberRing = new THREE.Mesh(
        new THREE.TorusGeometry(gapR + 3.2, 2.5, 10, 24),
        mats.timberMat
      );
      group.add(timberRing);
      const goldInner = new THREE.Mesh(
        new THREE.TorusGeometry(gapR + 0.95, 0.52, 8, 24),
        goldAccentMat
      );
      group.add(goldInner);
      for (const s of [-1, 1]) {
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 95, 6), mats.darkMat);
        cable.position.set(s * (gapR + 32), gapR + 28, 0);
        cable.rotation.z = s * -0.95;
        group.add(cable);
      }
    } else if (theme === 'glacier') {
      // MAP 4: Cryo-Canyon Ice Ring Portal + emerald/cyan aurora loop (zero box pylons below!)
      const frame = new THREE.Mesh(new THREE.TorusGeometry(gapR + 3.2, 2.4, 8, 12), mats.obsMat);
      group.add(frame);
      const laserLoop = new THREE.Mesh(new THREE.TorusGeometry(gapR + 0.9, 0.52, 8, 28), emeraldLaserMat);
      group.add(laserLoop);
      const scanner = new THREE.Mesh(new THREE.TorusGeometry(gapR + 1.8, 0.4, 8, 24), cyanLaserMat);
      scanner.position.z = 3.2;
      group.add(scanner);
    } else if (theme === 'desert') {
      // MAP 6: Floating Sahara Solar Halo Ring Arch
      const solarRing = new THREE.Mesh(new THREE.TorusGeometry(gapR + 3.0, 2.3, 10, 20), mats.solarBronzeMat);
      group.add(solarRing);
      const goldInner = new THREE.Mesh(new THREE.TorusGeometry(gapR + 0.9, 0.55, 8, 28), goldAccentMat);
      group.add(goldInner);
      const sunDisc = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 1.5, 16), goldAccentMat);
      sunDisc.rotation.x = Math.PI / 2;
      sunDisc.position.set(0, gapR + 5.6, 0);
      group.add(sunDisc);
    } else if (theme === 'city_night') {
      // MAP 7: Neon Cyber Hex-Ring Portal
      const hex = new THREE.Mesh(new THREE.TorusGeometry(gapR + 2.8, 2.1, 8, 12), mats.futuristicMat);
      group.add(hex);
      const neonInner = new THREE.Mesh(new THREE.TorusGeometry(gapR + 0.7, 0.52, 8, 24), cyanLaserMat);
      group.add(neonInner);
      const neonOuter = new THREE.Mesh(new THREE.TorusGeometry(gapR + 4.2, 0.35, 8, 12), hazardMat);
      group.add(neonOuter);
    } else {
      // MAP 8: Hydro-Steel Storm Sea Ring
      const isUnderwater = basePos.y < 50;
      const shell = new THREE.Mesh(
        new THREE.TorusGeometry(gapR + 3.0, 2.6, 8, isUnderwater ? 24 : 18),
        mats.hydroSteelMat
      );
      group.add(shell);
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(gapR + 0.8, 0.55, 8, 24),
        isUnderwater ? cyanLaserMat : new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      group.add(arc);
    }
  } else {
    // 'pillar': Floating Compact Spherical / Gyro 3D Sky Hazards (ZERO vertical pillars, ZERO rectangular boxes!)
    const r = spec.pillarRadius;

    if (theme === 'stratosphere') {
      // MAP 10: Orbiting Textured 3D Defense Satellite Pod!
      const sat = buildOrbitalSatellite(
        Math.max(0.65, r * 0.16),
        mats.satelliteMat,
        mats.darkMat,
        goldAccentMat,
        0x22d3ee
      );
      group.add(sat);
      spinPivots.push(sat);
    } else if (theme === 'volcano') {
      // MAP 9: Incandescent Molten Magma Core Sphere wrapped in volcanoCaldera texture!
      const core = new THREE.Mesh(new THREE.SphereGeometry(r * 0.92, 16, 12), mats.volcanoCalderaMat);
      group.add(core);
      const lavaRing = new THREE.Mesh(new THREE.TorusGeometry(r * 1.24, 0.55, 8, 22), lavaMat);
      group.add(lavaRing);
      spinPivots.push(core);
      spinPivots.push(lavaRing);
    } else if (theme === 'desert') {
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.88, 0), mats.solarBronzeMat);
      group.add(core);
      spinPivots.push(core);
      const sunHalo = new THREE.Mesh(new THREE.TorusGeometry(r * 1.2, 0.48, 8, 22), goldAccentMat);
      group.add(sunHalo);
      spinPivots.push(sunHalo);
      addHoverPod(group, 0, -r * 1.15, 0, 0xfbbf24, 0.9);
    } else if (theme === 'canyon') {
      const boulder = new THREE.Mesh(
        sculptCraggyGeometry(new THREE.DodecahedronGeometry(r * 1.05, 1), spec.id * 19, 0.26),
        mats.primaryMat
      );
      group.add(boulder);
      spinPivots.push(boulder);
    } else if (theme === 'abandoned_base') {
      // Hovering Spherical Radar Drone Buoy (no vertical post!)
      const sphere = new THREE.Mesh(new THREE.SphereGeometry(r * 0.85, 12, 10), mats.hydroSteelMat);
      group.add(sphere);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.22, 0.42, 8, 20), beaconMat);
      group.add(ring);
      spinPivots.push(ring);
      addHoverPod(group, 0, -r * 1.1, 0, glowAccentHex, 0.9);
    } else if (theme === 'forest') {
      // Alpine Weather Gyro Sphere
      const pod = new THREE.Mesh(new THREE.SphereGeometry(r * 0.86, 12, 10), mats.timberMat);
      group.add(pod);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.24, 0.45, 8, 20), goldAccentMat);
      group.add(ring);
      spinPivots.push(ring);
    } else if (theme === 'glacier') {
      // Cryo Ice Prism Core
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(r * 0.92, 0), mats.obsMat);
      group.add(prism);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.24, 0.46, 8, 20), emeraldLaserMat);
      group.add(ring);
      spinPivots.push(prism);
      spinPivots.push(ring);
    } else if (theme === 'city_sunset') {
      // Suspended Crimson-Gold Imperial Sky Lantern Sphere
      const orb = new THREE.Mesh(new THREE.SphereGeometry(r * 0.92, 16, 12), mats.pagodaWrapMat);
      group.add(orb);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(r * 1.2, 0.48, 8, 22), goldAccentMat);
      group.add(halo);
      spinPivots.push(halo);
    } else if (theme === 'city_night') {
      // Cyber Patrol Gyro-Drone Sphere (zero boxy tower!)
      const droneCore = new THREE.Mesh(new THREE.SphereGeometry(r * 0.82, 14, 10), mats.futuristicMat);
      group.add(droneCore);
      const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(r * 1.26, 0.44, 8, 22), cyanLaserMat);
      group.add(outerHalo);
      const alertLight = new THREE.Mesh(new THREE.SphereGeometry(r * 0.28, 8, 6), hazardMat);
      alertLight.position.set(0, r * 1.15, 0);
      group.add(alertLight);
      spinPivots.push(outerHalo);
    } else {
      // Storm Sea: Underwater spiky sea mine OR atmospheric blimp
      const isUnderwater = basePos.y < 50;
      if (isUnderwater) {
        const mine = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.92, 1), mats.darkMat);
        group.add(mine);
        for (let a = 0; a < 8; a++) {
          const ang = (a / 8) * Math.PI * 2;
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.85, 3.4, 6), hazardMat);
          spike.position.set(Math.cos(ang) * r * 0.88, Math.sin(ang) * r * 0.88, 0);
          spike.rotation.z = ang - Math.PI / 2;
          group.add(spike);
        }
        spinPivots.push(mine);
      } else {
        const hull = new THREE.Mesh(new THREE.SphereGeometry(r * 0.95, 14, 10), mats.hydroSteelMat);
        hull.scale.set(0.92, 0.78, 2.8);
        group.add(hull);
        const noseLight = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 6), cyanLaserMat);
        noseLight.position.set(0, 0, r * 2.6);
        group.add(noseLight);
      }
    }
  }

  return {
    spec,
    group,
    basePos,
    rightVec,
    upVec,
    spinPivots,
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

export function buildRaceWorld(
  map: MapDef,
  textures: WorldTextures,
  worldGroup: THREE.Group,
  cloudGroup: THREE.Group,
  lang: 'ru' | 'en' = 'ru'
): BuiltWorld {
  const rand = makeSeededRand(map.index * 97 + 13);
  const p = map.palette;
  const profile = getMapDifficultyProfile(map.index);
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
    bumpScale: map.theme === 'glacier' ? 0.55 : 0.88,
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
      .lerp(new THREE.Color(0xffffff), map.theme === 'storm' ? 0.25 : 0.76);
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
    const earthTex = textures.earthOrbit;
    if (earthTex) {
      earthTex.colorSpace = THREE.SRGBColorSpace;
    }
    const earthMat = new THREE.MeshStandardMaterial({
      color: earthTex ? 0xffffff : 0x1d4ed8,
      map: earthTex,
      roughness: 0.72,
      metalness: 0.06,
      emissive: 0x1e3a5f,
      emissiveMap: earthTex,
      emissiveIntensity: 0.42,
      fog: false,
    });
    const earthSphere = new THREE.Mesh(new THREE.SphereGeometry(2800, 56, 36), earthMat);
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
    const terrainTex =
      map.theme === 'forest'
        ? null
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
      bumpScale: map.theme === 'glacier' ? 0.55 : 0.9,
      roughness: map.theme === 'glacier' ? 0.26 : map.theme === 'volcano' ? 0.72 : 0.88,
      metalness: map.theme === 'glacier' ? 0.14 : 0.08,
      emissive: map.theme === 'volcano' ? 0xff4500 : 0x000000,
      emissiveMap: map.theme === 'volcano' ? terrainTex : null,
      emissiveIntensity: map.theme === 'volcano' ? 0.38 : 0,
    });
    const terrainMesh = new THREE.Mesh(terrain.geometry, terrainMat);
    worldGroup.add(terrainMesh);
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

  // 4. Distinct Biome Landmarks & Architectural Horizon Skylines
  const landmarkSteps = 44;
  for (let i = 1; i < landmarkSteps; i++) {
    const t = i / landmarkSteps;
    const pt = spline.getPointAt(t);
    const tan = spline.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, WORLD_UP).normalize();

    for (const side of [-1, 1]) {
      if (map.theme === 'abandoned_base') {
        // MAP 2: Authentic Military Airbase — arched Quonset hangars, radar domes, fuel tanks & parked jets!
        const dist = 88 + rand() * 56;
        const lx = pt.x + right.x * side * dist;
        const lz = pt.z + right.z * side * dist;
        const yaw = Math.atan2(tan.x, tan.z);

        if (i % 3 === 0) {
          const padHangar = new THREE.Mesh(
            new THREE.CylinderGeometry(24, 24, 62, 12, 1, false, 0, Math.PI),
            obsMat
          );
          padHangar.rotation.z = Math.PI / 2;
          padHangar.rotation.y = yaw + Math.PI / 2;
          padHangar.position.set(lx, floorY + 2, lz);
          worldGroup.add(padHangar);
        } else if (i % 3 === 1) {
          const tower = new THREE.Mesh(new THREE.BoxGeometry(14, 78, 14), darkMetalMat);
          tower.position.set(lx, floorY + 39, lz);
          worldGroup.add(tower);
          const radome = new THREE.Mesh(new THREE.SphereGeometry(11, 10, 8), obsMat);
          radome.position.set(lx, floorY + 84, lz);
          worldGroup.add(radome);
        } else {
          // Twin fuel storage silos + perimeter blast berm
          for (const fz of [-16, 16]) {
            const silo = new THREE.Mesh(new THREE.CylinderGeometry(11, 11, 22, 12), obsMat);
            silo.position.set(lx, floorY + 11, lz + fz);
            worldGroup.add(silo);
          }
        }
      } else if (map.theme === 'city_sunset') {
        // MAP 5: Eastern Sunset Metropolis — stepped podiums + tiered high-rises + upturned pagoda roofs!
        const dist = 88 + rand() * 92;
        const lx = pt.x + right.x * side * dist;
        const lz = pt.z + right.z * side * dist;
        const hScale = 0.75 + rand() * 1.1;
        const baseW = 1.0 + rand() * 0.45;
        const podium = new THREE.Mesh(new THREE.BoxGeometry(62 * baseW, 44, 62 * baseW), darkMetalMat);
        podium.position.set(lx, floorY + 22, lz);
        worldGroup.add(podium);

        const tower = new THREE.Mesh(buildingGeo, primaryMat);
        tower.scale.set(baseW * 0.85, hScale, baseW * 0.85);
        tower.position.set(lx, floorY + hScale * 130, lz);
        worldGroup.add(tower);

        const topY = floorY + hScale * 260;
        const pagodaEave = new THREE.Mesh(new THREE.BoxGeometry(64 * baseW, 5, 64 * baseW), easternMat);
        pagodaEave.position.set(lx, topY, lz);
        worldGroup.add(pagodaEave);
        const tier2 = new THREE.Mesh(new THREE.BoxGeometry(44 * baseW, 4.5, 44 * baseW), easternMat);
        tier2.position.set(lx, topY + 7, lz);
        worldGroup.add(tier2);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(18 * baseW, 28, 4), easternMat);
        spire.rotation.y = Math.PI / 4;
        spire.position.set(lx, topY + 22, lz);
        worldGroup.add(spire);
      } else if (map.theme === 'desert') {
        // MAP 6: Wide sunlit sandstone arches & desert plateau mesas strictly outside the flight lane
        if (i % 3 === 0) {
          const dist = 138 + rand() * 85;
          const lx = pt.x + right.x * side * dist;
          const lz = pt.z + right.z * side * dist;
          const mesa = new THREE.Mesh(new THREE.BoxGeometry(58, 52, 74), africanMat);
          mesa.position.set(lx, 32, lz);
          mesa.rotation.y = rand() * Math.PI;
          worldGroup.add(mesa);
        }
      } else if (map.theme === 'city_night') {
        const dist = 94 + rand() * 98;
        const lx = pt.x + right.x * side * dist;
        const lz = pt.z + right.z * side * dist;
        const hScale = 0.85 + rand() * 1.15;
        const b = new THREE.Mesh(buildingGeo, primaryMat);
        b.scale.set(0.85 + rand() * 0.65, hScale, 0.85 + rand() * 0.65);
        b.position.set(lx, floorY + hScale * 130, lz);
        worldGroup.add(b);
        const neonRing = new THREE.Mesh(
          new THREE.BoxGeometry(50, 2.6, 50),
          new THREE.MeshBasicMaterial({ color: rand() > 0.5 ? 0x22d3ee : 0xf43f5e })
        );
        neonRing.position.set(lx, floorY + hScale * 255, lz);
        worldGroup.add(neonRing);
      } else if (map.theme === 'storm') {
        // MAP 8: Wet dark-slate coastal sea-stack mesas (NO lava cracks, NO sharp cones!) + Storm Dirigibles!
        if (pt.y > 52) {
          if (i % 2 === 0) {
            const dist = 122 + rand() * 72;
            const lx = pt.x + right.x * side * dist;
            const lz = pt.z + right.z * side * dist;
            const rockMass = new THREE.Mesh(
              sculptCraggyGeometry(new THREE.BoxGeometry(56, 130, 82, 3, 4, 3), i * 13 + side, 0.24),
              primaryMat
            );
            rockMass.position.set(lx, 44, lz);
            rockMass.rotation.y = rand() * Math.PI;
            worldGroup.add(rockMass);

            // White churning sea-foam surf collar around sea-stack waterline
            const surf = new THREE.Mesh(
              new THREE.TorusGeometry(46, 2.2, 6, 18),
              new THREE.MeshBasicMaterial({ color: 0xcbeafe, transparent: true, opacity: 0.45 })
            );
            surf.rotation.x = Math.PI / 2;
            surf.position.set(lx, 52.4, lz);
            worldGroup.add(surf);
          } else if (i % 4 === 1) {
            // Moored Sky Storm Dirigibles flanking the turbulent ocean horizon!
            const dist = 110 + rand() * 55;
            const lx = pt.x + right.x * side * dist;
            const lz = pt.z + right.z * side * dist;
            const hull = new THREE.Mesh(new THREE.SphereGeometry(14, 12, 10), obsMat);
            hull.scale.set(0.9, 0.85, 3.2);
            hull.position.set(lx, 128 + rand() * 28, lz);
            hull.rotation.y = Math.atan2(tan.x, tan.z);
            worldGroup.add(hull);
          }
        }
      } else if (map.theme === 'volcano') {
        // MAP 9: Sculpted Erupting Volcano Cones + Glowing Magma Craters flanking the canyon!
        if (i % 3 === 0) {
          const dist = 128 + rand() * 88;
          const lx = pt.x + right.x * side * dist;
          const lz = pt.z + right.z * side * dist;
          const coneH = 95 + rand() * 75;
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
        }
      } else if (map.theme === 'stratosphere') {
        // MAP 10: Authentic Multi-Part 3D Satellites & Orbital Relay Rings (zero random flat boxes!)
        const goldAccent = new THREE.MeshStandardMaterial({
          color: 0xf5c249,
          metalness: 0.88,
          roughness: 0.18,
        });
        if (i % 3 === 1 || i === 2) {
          const dist = 115 + rand() * 78;
          const sat = buildOrbitalSatellite(1.65 + rand() * 0.55, satelliteMat, darkMetalMat, goldAccent);
          sat.position.set(
            pt.x + right.x * side * dist,
            pt.y + (rand() - 0.35) * 65,
            pt.z + right.z * side * dist
          );
          sat.rotation.set(rand() * 0.35, Math.atan2(tan.x, tan.z) + rand() * 0.6, rand() * 0.25);
          worldGroup.add(sat);
        } else if (i % 6 === 2 && side === 1) {
          // Occasional distant Orbital Relay Ring Module outside flight lane
          const dist = 160 + rand() * 55;
          const relay = new THREE.Mesh(new THREE.TorusGeometry(28, 3.2, 10, 28), orbitalHullMat);
          relay.position.set(
            pt.x + right.x * side * dist,
            pt.y + 38,
            pt.z + right.z * side * dist
          );
          relay.lookAt(pt);
          worldGroup.add(relay);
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
    for (let ti = 0; ti < 14; ti++) {
      const tt = 0.25 + (ti / 13) * 0.38; // underwater segment
      const tPt = spline.getPointAt(tt);
      const tTan = spline.getTangentAt(tt).normalize();
      const ringGroup = new THREE.Group();
      ringGroup.position.copy(tPt);
      ringGroup.lookAt(tPt.clone().add(tTan));
      const outer = new THREE.Mesh(new THREE.TorusGeometry(42, 2.2, 8, 20), tunnelFrameMat);
      ringGroup.add(outer);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(39, 0.45, 8, 24), tunnelGlowMat);
      ringGroup.add(inner);
      worldGroup.add(ringGroup);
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

    // Upward Escape Shaft guide rings pulling out through y = 52!
    for (const et of [0.64, 0.675, 0.71]) {
      const ePt = spline.getPointAt(et);
      const eTan = spline.getTangentAt(et).normalize();
      const eg = new THREE.Group();
      eg.position.copy(ePt);
      eg.lookAt(ePt.clone().add(eTan));
      const glow = new THREE.Mesh(
        new THREE.TorusGeometry(34, 0.8, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      eg.add(glow);
      worldGroup.add(eg);
    }
  }

  // 5. ESCALATING RING PORTALS & COMPACT FLOATING SKY HAZARDS (ZERO column slits, ZERO rectangular planks!)
  const obstacles: ObstacleNode[] = [];
  const obstacleCount = profile.obstacleCount;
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

  // Weighted cleanly toward 3D Ring/Portal fly-throughs (~75%) + compact floating hazards (~25%), zero 'slit' or 'beam'!
  const allKinds: ObstacleKind[] = ['arch', 'arch', 'arch', 'pillar'];
  let prevVariant = -1;

  for (let o = 0; o < obstacleCount; o++) {
    const t = 0.095 + (o / Math.max(1, obstacleCount - 1)) * 0.84;
    // Skip placing obstacles during Map 8 sharp vertical climb shaft (t=0.61..0.72) so climb feels clean!
    if (map.theme === 'storm' && t >= 0.61 && t <= 0.72) continue;

    // Place a floating hazard orb every 4th spawn (starting index 2), and crisp ring portals everywhere else!
    const kind: ObstacleKind = o % 4 === 2 ? 'pillar' : 'arch';

    let variant = (o + map.index + Math.floor(rand() * 4)) % 4;
    if (variant === prevVariant) variant = (variant + 1) % 4;
    prevVariant = variant;

    const signX = o % 2 === 0 ? -1 : 1;
    const magFrac = 0.38 + ((o * 37 + map.index * 13 + Math.floor(rand() * 23)) % 56) / 100;
    const stuntX = signX * Math.min(24, profile.stuntOffsetXMax * magFrac);
    const stuntY = Math.sin(o * 1.65 + map.index) * Math.min(9.5, profile.stuntOffsetYMax * 0.65);

    let motionType: ObstacleMotionType = 'static';
    let motionAmp = 0;
    let motionSpeed = 1.25;
    const motionPhase = o * 1.15;
    let spinSpeed = 0;
    let surpriseShift = false;

    if (kind === 'pillar') {
      motionType = o % 2 === 0 ? 'oscillate_x' : 'oscillate_y';
      motionAmp = motionType === 'oscillate_x' ? Math.min(11, 5.5 + map.index * 0.5) : 6.0;
      motionSpeed = 1.15 + map.index * 0.07;
      surpriseShift = o % 3 === 1;
      spinSpeed = (o % 2 === 0 ? 1 : -1) * 1.25;
    } else if (variant >= 2 && map.index >= 4) {
      motionType = 'oscillate_x';
      motionAmp = 4.5 + (map.index - 4) * 0.55;
      motionSpeed = 0.95 + map.index * 0.05;
      surpriseShift = o % 3 === 1;
    }

    if (
      kind === 'arch' &&
      (variant >= 1 ||
        map.theme === 'volcano' ||
        map.theme === 'desert' ||
        map.theme === 'stratosphere' ||
        map.theme === 'city_night')
    ) {
      spinSpeed = (o % 2 === 0 ? 1 : -1) * (1.0 + (map.index % 4) * 0.3);
    }

    // Map 9 Volcano retains its signature lethal lava touch rule!
    const isLethal = map.theme === 'volcano';

    let spec: ObstacleLogicSpec;
    if (kind === 'arch') {
      spec = {
        id: o + 1,
        kind: 'arch',
        variant,
        t,
        offsetX: Math.round(stuntX * 0.68),
        offsetY: Math.round(stuntY * 0.6),
        gapRadius: profile.archGapRadius,
        pillarRadius: 0,
        pillarTopY: 0,
        motionType,
        motionAmp,
        motionSpeed,
        motionPhase,
        surpriseShift,
        spinSpeed,
        damageMultiplier: profile.damageScale,
        lethal: isLethal,
        resolved: false,
      };
    } else {
      const centerY = Math.round(Math.sin(o * 1.3 + map.index) * 5.0);
      const halfSpanY = 6.2;
      spec = {
        id: o + 1,
        kind: 'pillar',
        variant,
        t,
        offsetX: Math.round(signX * (11 + magFrac * 10)),
        offsetY: centerY,
        gapRadius: 0,
        pillarRadius: profile.pillarRadius,
        pillarBottomY: centerY - halfSpanY,
        pillarTopY: centerY + halfSpanY,
        motionType,
        motionAmp,
        motionSpeed,
        motionPhase,
        surpriseShift,
        spinSpeed,
        damageMultiplier: profile.damageScale,
        lethal: isLethal,
        resolved: false,
      };
    }

    void allKinds;
    const obsNode = buildBiomeObstacle(spec, spline, map, biomeMats, p.ringAccent);
    worldGroup.add(obsNode.group);
    obstacles.push(obsNode);
  }

  // 5b. HOVERING SKY-DEFENSE TURRET PLATFORMS (Maps 2..10)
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

  // 7. Spinning 3D Gold Flys Coins (+10 Flys each) routed cleanly THROUGH safe lines!
  const gates: RingGateNode[] = [];
  const coinFaceTex = createFlysCoinEmblemTexture();
  const coinEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xf5b82e,
    emissive: 0x92400e,
    emissiveIntensity: 0.42,
    metalness: 0.9,
    roughness: 0.16,
  });
  const coinFaceMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    map: coinFaceTex,
    emissive: 0x78350f,
    emissiveIntensity: 0.34,
    metalness: 0.8,
    roughness: 0.18,
  });
  const coinRimMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
  const coinDiscGeo = new THREE.CylinderGeometry(4.8, 4.8, 0.92, 24);
  coinDiscGeo.rotateX(Math.PI / 2);
  const coinEmblemGeo = new THREE.CircleGeometry(4.5, 24);
  const coinHaloGeo = new THREE.TorusGeometry(6.15, 0.24, 8, 28);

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
        if (obs.spec.kind === 'arch' || obs.spec.kind === 'slit') {
          offX = obs.spec.offsetX;
          offY = obs.spec.offsetY;
        } else if (obs.spec.kind === 'beam') {
          offY =
            obs.spec.offsetY >= 0
              ? obs.spec.offsetY - obs.spec.pillarRadius - 8.2
              : obs.spec.offsetY + obs.spec.pillarRadius + 8.2;
          offX = 0;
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

    const coinPivot = new THREE.Group();
    const disc = new THREE.Mesh(coinDiscGeo, coinEdgeMat);
    coinPivot.add(disc);
    // Upright front & back emblem faces so "F" never mirrors or flips upside down
    const emblemFront = new THREE.Mesh(coinEmblemGeo, coinFaceMat);
    emblemFront.position.z = 0.48;
    coinPivot.add(emblemFront);
    const emblemBack = new THREE.Mesh(coinEmblemGeo, coinFaceMat);
    emblemBack.rotation.y = Math.PI;
    emblemBack.position.z = -0.48;
    coinPivot.add(emblemBack);

    const halo = new THREE.Mesh(coinHaloGeo, coinRimMat);
    coinPivot.add(halo);

    group.add(coinPivot);
    worldGroup.add(group);

    gates.push({
      index: i,
      t,
      center,
      radius: 10.5,
      group,
      innerMesh: coinPivot,
      passed: false,
      kind: 'coin',
    });
  }

  // 7b. Collectible 3D In-Flight Missile Pickups (+1 live rocket per pickup, placed on challenging side/altitude lines!)
  const missileTStops = [0.16, 0.34, 0.52, 0.7, 0.85];
  const mBodyMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0x334155,
    emissiveIntensity: 0.25,
    metalness: 0.6,
    roughness: 0.25,
  });
  const mNoseMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 0.55,
    metalness: 0.35,
    roughness: 0.3,
  });
  const mFinMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    metalness: 0.5,
    roughness: 0.3,
  });
  const mHaloMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
  const mInnerRingMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  const mBodyGeo = new THREE.CylinderGeometry(0.68, 0.72, 5.4, 12);
  const mNoseGeo = new THREE.ConeGeometry(0.68, 2.0, 12);
  const mFinGeo = new THREE.BoxGeometry(2.6, 1.5, 0.22);
  const mHaloGeo = new THREE.TorusGeometry(6.3, 0.28, 8, 26);
  const mInnerRingGeo = new THREE.TorusGeometry(4.6, 0.16, 8, 22);

  for (let mIdx = 0; mIdx < missileTStops.length; mIdx++) {
    const t = missileTStops[mIdx];
    const pt = spline.getPointAt(t);
    const tan = spline.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tan, WORLD_UP).normalize();
    const up = new THREE.Vector3().crossVectors(right, tan).normalize();

    // Deliberately off-center & alternating elevation so grabbing a rocket takes skillful steering
    const sideSign = (mIdx + map.index) % 2 === 0 ? 1 : -1;
    let offX = sideSign * (15.5 + (mIdx % 3) * 2.4);
    let offY = mIdx % 2 === 0 ? 6.4 : -5.4;

    // Avoid overlapping directly inside any nearby obstacle solid geometry
    for (const obs of obstacles) {
      if (Math.abs(obs.spec.t - t) < 0.036) {
        if (obs.spec.kind === 'arch' || obs.spec.kind === 'slit') {
          offX = obs.spec.offsetX + sideSign * Math.min(6.5, obs.spec.gapRadius * 0.45);
          offY = obs.spec.offsetY + (mIdx % 2 === 0 ? 3.5 : -3.5);
        } else {
          offX = obs.spec.offsetX >= 0 ? -17 : 17;
          offY = 4.5;
        }
      }
    }

    const center = pt.clone().addScaledVector(right, offX).addScaledVector(up, offY);
    const group = new THREE.Group();
    group.position.copy(center);
    group.lookAt(center.clone().add(tan));

    const rocketPivot = new THREE.Group();
    const rocketModel = new THREE.Group();
    const bodyMesh = new THREE.Mesh(mBodyGeo, mBodyMat);
    rocketModel.add(bodyMesh);

    const noseMesh = new THREE.Mesh(mNoseGeo, mNoseMat);
    noseMesh.position.y = 3.7;
    rocketModel.add(noseMesh);

    const finA = new THREE.Mesh(mFinGeo, mFinMat);
    finA.position.y = -2.1;
    rocketModel.add(finA);
    const finB = new THREE.Mesh(mFinGeo, mFinMat);
    finB.position.y = -2.1;
    finB.rotation.y = Math.PI / 2;
    rocketModel.add(finB);

    // Tilt missile dramatically inside its pulsing crimson-gold pickup ring
    rocketModel.rotation.z = -Math.PI * 0.22;
    rocketPivot.add(rocketModel);

    const outerHalo = new THREE.Mesh(mHaloGeo, mHaloMat);
    rocketPivot.add(outerHalo);
    const innerRing = new THREE.Mesh(mInnerRingGeo, mInnerRingMat);
    innerRing.rotation.x = Math.PI * 0.35;
    rocketPivot.add(innerRing);

    group.add(rocketPivot);
    worldGroup.add(group);

    gates.push({
      index: gateCount + mIdx,
      t,
      center,
      radius: 8.6,
      group,
      innerMesh: rocketPivot,
      passed: false,
      kind: 'missile',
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
    turrets,
    militaryBlastEvents,
    startLights: startGantry.lights,
    skyMesh,
    waterTex,
    ambientParticles,
    seaSurfaceMesh,
  };
}
