import * as THREE from 'three';
import type { AircraftRig } from '../aircraftBuilder';
import { getPlaneById, PlaneId } from '../airCatalog';
import {
  createAileronPivot,
  createAngledSupersonicIntake,
  createCanopyGlassMaterial,
  createJetExhaustNozzle,
  createPlaneMatchedMissile,
  createSculptedPilot,
  FuselageStation,
  loftAirfoilWing,
  loftFuselage,
  makeDefaultCockpitFrame,
  mirrorGeometryX,
  pseudoRand,
} from './aircraftGeoUtils';

type JetPlaneId = PlaneId;

interface JetSkinPack {
  hull: THREE.CanvasTexture;
  wing: THREE.CanvasTexture;
  tail: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
}

const skinCache = new Map<JetPlaneId, JetSkinPack>();

function paintPanelGrid(
  ctx: CanvasRenderingContext2D,
  bCtx: CanvasRenderingContext2D | null,
  size: number,
  step: number,
  darkAlpha = 0.28
): void {
  ctx.strokeStyle = `rgba(12, 16, 22, ${darkAlpha})`;
  ctx.lineWidth = 1.6;
  if (bCtx) {
    bCtx.strokeStyle = '#525252';
    bCtx.lineWidth = 2;
  }
  for (let p = step; p < size; p += step) {
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    if (bCtx) {
      bCtx.beginPath();
      bCtx.moveTo(0, p);
      bCtx.lineTo(size, p);
      bCtx.moveTo(p, 0);
      bCtx.lineTo(p, size);
      bCtx.stroke();
    }
  }
}

function paintSplinterPatches(
  ctx: CanvasRenderingContext2D,
  size: number,
  colors: string[],
  seed: number,
  count = 28,
  angular = true
): void {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colors[i % colors.length];
    const cx = pseudoRand(i * 5.3 + seed) * size;
    const cy = pseudoRand(i * 9.7 + seed + 3) * size;
    const w = 90 + pseudoRand(i * 3.1 + seed) * 210;
    const h = 70 + pseudoRand(i * 7.1 + seed) * 180;
    ctx.beginPath();
    if (angular) {
      ctx.moveTo(cx - w * 0.4, cy - h * 0.35);
      ctx.lineTo(cx + w * 0.5, cy - h * 0.2);
      ctx.lineTo(cx + w * 0.3, cy + h * 0.45);
      ctx.lineTo(cx - w * 0.5, cy + h * 0.25);
    } else {
      ctx.ellipse(cx, cy, w * 0.48, h * 0.36, pseudoRand(i + seed) * Math.PI, 0, Math.PI * 2);
    }
    ctx.closePath();
    ctx.fill();
  }
}

function paintFuturisticChevrons(
  ctx: CanvasRenderingContext2D,
  size: number,
  accent: string,
  secondary: string
): void {
  // Sleek sci-fi racing/interceptor diagonal energy stripes along fuselage flanks & dorsal spine
  ctx.save();
  ctx.fillStyle = accent;
  for (const fy of [0.06, 0.25, 0.75, 0.94]) {
    const cy = size * fy;
    ctx.beginPath();
    ctx.moveTo(size * 0.16, cy - 16);
    ctx.lineTo(size * 0.42, cy - 10);
    ctx.lineTo(size * 0.39, cy - 2);
    ctx.lineTo(size * 0.13, cy - 8);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(size * 0.52, cy + 4);
    ctx.lineTo(size * 0.78, cy + 4);
    ctx.lineTo(size * 0.74, cy + 12);
    ctx.lineTo(size * 0.48, cy + 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
  }
  ctx.restore();
}

function paintSciFiWingBands(
  ctx: CanvasRenderingContext2D,
  size: number,
  accent: string,
  trim: string,
  secondary: string
): void {
  // Upper (0..size/2) and lower (size/2..size) futuristic energy bands & tech seams — zero military insignia
  for (const baseY of [0, size * 0.5]) {
    ctx.fillStyle = trim;
    ctx.fillRect(0, baseY + size * 0.04, size, 18);
    ctx.fillStyle = accent;
    ctx.fillRect(size * 0.12, baseY + size * 0.08, size * 0.76, 12);
    ctx.fillStyle = secondary;
    ctx.fillRect(size * 0.56, baseY + size * 0.18, size * 0.26, 20);
    ctx.fillStyle = accent;
    ctx.fillRect(size * 0.78, baseY + size * 0.25, size * 0.14, 14);
    // Clean geometric chevron near wingtip
    ctx.beginPath();
    ctx.moveTo(size * 0.72, baseY + size * 0.32);
    ctx.lineTo(size * 0.88, baseY + size * 0.39);
    ctx.lineTo(size * 0.72, baseY + size * 0.46);
    ctx.lineTo(size * 0.77, baseY + size * 0.39);
    ctx.closePath();
    ctx.fill();
  }
}

function paintSciFiTail(
  ctx: CanvasRenderingContext2D,
  tSize: number,
  base: string,
  panel: string,
  accent: string,
  glow: string
): void {
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, tSize, tSize);
  paintSplinterPatches(ctx, tSize, [panel, base], 91, 14, true);
  // Dark leading/tip armored cap + bright luminous plasma stripe
  ctx.fillStyle = panel;
  ctx.fillRect(0, 0, tSize, tSize * 0.16);
  ctx.fillStyle = accent;
  ctx.fillRect(0, tSize * 0.16, tSize, 22);
  ctx.fillStyle = glow;
  ctx.fillRect(0, tSize * 0.22, tSize, 8);
  // Angular tech chevron (no roundels, stars, or tail codes)
  ctx.beginPath();
  ctx.moveTo(tSize * 0.22, tSize * 0.68);
  ctx.lineTo(tSize * 0.52, tSize * 0.42);
  ctx.lineTo(tSize * 0.82, tSize * 0.68);
  ctx.lineTo(tSize * 0.68, tSize * 0.68);
  ctx.lineTo(tSize * 0.52, tSize * 0.53);
  ctx.lineTo(tSize * 0.36, tSize * 0.68);
  ctx.closePath();
  ctx.fillStyle = accent;
  ctx.fill();
}

function getJetSkins(id: JetPlaneId): JetSkinPack {
  const existing = skinCache.get(id);
  if (existing) return existing;

  const size = 1024;
  const hC = document.createElement('canvas');
  hC.width = size;
  hC.height = size;
  const ha = hC.getContext('2d')!;

  const wC = document.createElement('canvas');
  wC.width = size;
  wC.height = size;
  const wa = wC.getContext('2d')!;

  const tSize = 512;
  const tC = document.createElement('canvas');
  tC.width = tSize;
  tC.height = tSize;
  const ta = tC.getContext('2d')!;

  const bC = document.createElement('canvas');
  bC.width = 512;
  bC.height = 512;
  const ba = bC.getContext('2d')!;
  ba.fillStyle = '#808080';
  ba.fillRect(0, 0, 512, 512);

  // Clean futuristic starfighter liveries for all 10 ships (zero stars, roundels, or military tail codes).
  const liveries: Record<
    JetPlaneId,
    {
      base: string;
      patches: string[];
      radome: string;
      accent: string;
      secondary: string;
      glow: string;
      seed: number;
    }
  > = {
    strizh_1: {
      // #1 Искра SP-01: Pearl-white / brushed titanium with electric cyan rails
      base: '#e1ebf5',
      patches: ['#f1f7fd', '#c2d3e6', '#2b3d54'],
      radome: '#182436',
      accent: '#38e8ff',
      secondary: '#0ea5e9',
      glow: '#a5f3fc',
      seed: 181,
    },
    korsar_2: {
      // #2 Корсар-X CR-02: Brushed titanium-silver with solar-amber armor bands
      base: '#d2dce8',
      patches: ['#e8f0f9', '#9eb1c7', '#2c3c52'],
      radome: '#1e293b',
      accent: '#ffb347',
      secondary: '#f59e0b',
      glow: '#fde68a',
      seed: 193,
    },
    typhoon_s: {
      // #3 Тайфун-Сигма: Deep orbital cyan-slate & bright plasma blue
      base: '#4b7fa1',
      patches: ['#386887', '#1d3c5c', '#8be9ff'],
      radome: '#12253a',
      accent: '#56e5ff',
      secondary: '#38bdf8',
      glow: '#bae6fd',
      seed: 11,
    },
    yastreb_m: {
      // #4 Ястреб-Зенит: High-altitude titanium silver-grey & solar coral plasma
      base: '#97a9ba',
      patches: ['#75899d', '#33485e', '#d6e4f0'],
      radome: '#1b2636',
      accent: '#ff705f',
      secondary: '#fb7185',
      glow: '#fecdd3',
      seed: 41,
    },
    valkyrie_gt: {
      // #5 Валькирия-Нова: Deep indigo-navy digital armor & violet ion arcs
      base: '#2b4764',
      patches: ['#1c3048', '#466c90', '#cfdcef'],
      radome: '#141f31',
      accent: '#b9a2ff',
      secondary: '#8b5cf6',
      glow: '#ddd6fe',
      seed: 59,
    },
    buran_9: {
      // #6 Буран: Crimson-obsidian strike hull with burnished gold conduits
      base: '#84313f',
      patches: ['#58202f', '#321c31', '#c74c58'],
      radome: '#1f1626',
      accent: '#ffc06d',
      secondary: '#ff6b43',
      glow: '#fed7aa',
      seed: 83,
    },
    phantom_x: {
      // #7 Фантом-X: Dark stealth ceramic slate with razor cyan telemetry lines
      base: '#313d4f',
      patches: ['#1c2635', '#47566c', '#232e3f'],
      radome: '#111827',
      accent: '#5de2ff',
      secondary: '#06b6d4',
      glow: '#cffafe',
      seed: 101,
    },
    mirage_v: {
      // #8 Мираж-В: Cobalt sapphire delta frame with electric azure edges
      base: '#3b628f',
      patches: ['#244166', '#5c85b4', '#b9d6f2'],
      radome: '#112238',
      accent: '#4d9dff',
      secondary: '#60a5fa',
      glow: '#dbeafe',
      seed: 127,
    },
    thunder_s: {
      // #9 Страйкер: Gunmetal obsidian-violet stealth hull with neon amethyst core
      base: '#383652',
      patches: ['#1d1e33', '#524f78', '#292942'],
      radome: '#141628',
      accent: '#c2a1ff',
      secondary: '#a855f7',
      glow: '#e9d5ff',
      seed: 149,
    },
    sokol_x_gold: {
      // #10 Сокол-Омега: Matte obsidian carbon-stealth with pure metallic gold piping
      base: '#151921',
      patches: ['#0f1218', '#212733'],
      radome: '#0d1016',
      accent: '#ffd66e',
      secondary: '#d9b86c',
      glow: '#fef3c7',
      seed: 173,
    },
  };

  const lv = liveries[id];

  // Hull canvas
  ha.fillStyle = lv.base;
  ha.fillRect(0, 0, size, size);
  paintSplinterPatches(ha, size, lv.patches, lv.seed, id === 'sokol_x_gold' ? 24 : 32, true);
  // Dark ceramic nose cone cap + glowing plasma collar
  ha.fillStyle = lv.radome;
  ha.fillRect(0, 0, size * 0.13, size);
  ha.fillStyle = lv.accent;
  ha.fillRect(size * 0.13, 0, size * 0.022, size);
  ha.fillStyle = lv.glow;
  ha.fillRect(size * 0.152, 0, size * 0.008, size);
  paintFuturisticChevrons(ha, size, lv.accent, lv.secondary);

  // Wing canvas
  wa.fillStyle = lv.base;
  wa.fillRect(0, 0, size, size);
  paintSplinterPatches(wa, size, lv.patches, lv.seed + 7, id === 'sokol_x_gold' ? 18 : 26, true);
  if (id === 'sokol_x_gold') {
    wa.strokeStyle = lv.secondary;
    wa.lineWidth = 14;
    wa.strokeRect(8, 8, size - 16, size * 0.5 - 16);
    wa.strokeRect(8, size * 0.5 + 8, size - 16, size * 0.5 - 16);
  }
  paintSciFiWingBands(wa, size, lv.accent, lv.radome, lv.secondary);

  // Tail canvas
  paintSciFiTail(ta, tSize, lv.base, lv.radome, lv.accent, lv.glow);
  if (id === 'sokol_x_gold') {
    ta.strokeStyle = lv.secondary;
    ta.lineWidth = 14;
    ta.strokeRect(8, 8, tSize - 16, tSize - 16);
  }

  paintPanelGrid(ha, ba, size, 128, id === 'sokol_x_gold' ? 0.15 : 0.22);
  paintPanelGrid(wa, null, size, 128, id === 'sokol_x_gold' ? 0.15 : 0.2);

  const hull = new THREE.CanvasTexture(hC);
  hull.colorSpace = THREE.SRGBColorSpace;
  hull.anisotropy = 8;

  const wing = new THREE.CanvasTexture(wC);
  wing.colorSpace = THREE.SRGBColorSpace;
  wing.anisotropy = 8;

  const tail = new THREE.CanvasTexture(tC);
  tail.colorSpace = THREE.SRGBColorSpace;

  const bump = new THREE.CanvasTexture(bC);

  const pack = { hull, wing, tail, bump };
  skinCache.set(id, pack);
  return pack;
}

/**
 * Helper to create a swept vertical tail fin with normalized UVs so roundels/stars map cleanly.
 */
function createSweptFinGeometry(
  pts: [number, number][],
  thickness = 0.06
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.35,
    bevelSize: thickness * 0.35,
    bevelSegments: 2,
  });

  const pos = geo.attributes.position;
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  const uvs = new Float32Array(pos.count * 2);
  const dx = Math.max(0.01, maxX - minX);
  const dy = Math.max(0.01, maxY - minY);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = (pos.getX(i) - minX) / dx;
    // CanvasTexture flipY=true: v=1 samples canvas top (y=0) so top stripes & text sit right-side-up!
    uvs[i * 2 + 1] = (pos.getY(i) - minY) / dy;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.rotateY(-Math.PI / 2);
  return geo;
}

/**
 * Dedicated builder for #10 «Сокол Gold» (X-99 GOLD / F-117 Nighthawk faceted stealth).
 * Matches 10_a5106d1a.webp: flat-faceted obsidian black hull with razor-sharp gold piping
 * along EVERY faceted edge, angular gold-framed cockpit, gridded side stealth intakes,
 * swept faceted delta wings, and iconic wide V-tail butterfly fins!
 */
function buildSokolGoldRig(visibleMissiles: number, isSoftwareGl: boolean): AircraftRig {
  const root = new THREE.Group();
  const ailerons: THREE.Object3D[] = [];
  const skins = getJetSkins('sokol_x_gold');

  const obsidianFacetMat = new THREE.MeshStandardMaterial({
    color: 0x20242c,
    map: skins.hull,
    roughness: 0.76,
    metalness: 0.14,
    flatShading: true,
  });
  const obsidianWingMat = new THREE.MeshStandardMaterial({
    color: 0x20242c,
    map: skins.wing,
    roughness: 0.74,
    metalness: 0.14,
    flatShading: true,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xdcb968,
    roughness: 0.24,
    metalness: 0.9,
  });
  const goldLineMat = new THREE.LineBasicMaterial({ color: 0xe3c274 });
  const intakeGridMat = new THREE.MeshStandardMaterial({
    color: 0x090b0f,
    roughness: 0.85,
    metalness: 0.35,
  });
  const glassMat = createCanopyGlassMaterial(0x161c24, isSoftwareGl, 0.58);

  // 1. Iconic Flat-Faceted F-117 Diamond Pyramid Fuselage (6-sided faceted cross sections!)
  const f117Stations: FuselageStation[] = [
    { z: -4.55, rx: 0.03, ryTop: 0.02, ryBot: 0.02, cy: -0.18, u: 0.0, flatBottom: 1.0 },
    { z: -3.25, rx: 0.76, ryTop: 0.42, ryBot: 0.06, cy: -0.16, u: 0.16, flatBottom: 1.0, chinePower: 1.4 },
    { z: -1.75, rx: 1.48, ryTop: 1.02, ryBot: 0.1, cy: -0.14, u: 0.34, flatBottom: 1.0, chinePower: 1.5 },
    { z: -0.35, rx: 1.72, ryTop: 0.96, ryBot: 0.12, cy: -0.14, u: 0.52, flatBottom: 1.0, chinePower: 1.4 },
    { z: 1.35, rx: 1.54, ryTop: 0.78, ryBot: 0.1, cy: -0.12, u: 0.72, flatBottom: 1.0, chinePower: 1.3 },
    { z: 2.85, rx: 1.05, ryTop: 0.48, ryBot: 0.08, cy: -0.08, u: 0.9, flatBottom: 1.0, chinePower: 1.3 },
    { z: 3.45, rx: 0.74, ryTop: 0.24, ryBot: 0.06, cy: -0.06, u: 1.0, flatBottom: 1.0 },
  ];
  const hullGeo = loftFuselage(f117Stations, 6);
  const hullMesh = new THREE.Mesh(hullGeo, obsidianFacetMat);
  root.add(hullMesh);

  // Crisp Metallic Gold Piping tracing EVERY F-117 facet edge!
  const hullEdges = new THREE.LineSegments(new THREE.EdgesGeometry(hullGeo, 14), goldLineMat);
  hullEdges.scale.setScalar(1.005);
  root.add(hullEdges);

  const addGoldBar = (p1: [number, number, number], p2: [number, number, number], radius = 0.022) => {
    const v1 = new THREE.Vector3(...p1);
    const v2 = new THREE.Vector3(...p2);
    const dir = v2.clone().sub(v1);
    const len = dir.length();
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 6), goldTrimMat);
    bar.position.copy(v1).add(v2).multiplyScalar(0.5);
    bar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    root.add(bar);
  };

  // Dorsal gold spine + nose chine gold bars
  addGoldBar([0, -0.16, -4.55], [0, 0.88, -1.75], 0.024);
  addGoldBar([0, 0.88, -1.75], [0, 0.66, 1.35], 0.022);
  addGoldBar([0, 0.66, 1.35], [0, 0.18, 3.45], 0.02);
  for (const side of [-1, 1]) {
    addGoldBar([0, -0.16, -4.55], [side * 1.48, -0.14, -1.75], 0.024);
    addGoldBar([side * 1.48, -0.14, -1.75], [side * 1.72, -0.14, -0.35], 0.024);
    addGoldBar([side * 1.72, -0.14, -0.35], [side * 1.05, -0.08, 2.85], 0.022);
    const probe = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.018, 0.52, 6), goldTrimMat);
    probe.rotation.x = Math.PI / 2;
    probe.position.set(side * 0.16, -0.16, -4.74);
    root.add(probe);
  }

  // 2. Angular Faceted F-117 Cockpit Canopy Cap + Sculpted Gold-Helmet Ace Pilot!
  const canopyGroup = new THREE.Group();
  const f117CanopyGeo = new THREE.ConeGeometry(0.76, 1.65, 4);
  f117CanopyGeo.rotateY(Math.PI / 4);
  const f117Canopy = new THREE.Mesh(f117CanopyGeo, glassMat);
  f117Canopy.scale.set(0.95, 0.36, 1.42);
  f117Canopy.position.set(0, 0.72, -1.88);
  canopyGroup.add(f117Canopy);
  const canopyEdges = new THREE.LineSegments(
    new THREE.EdgesGeometry(f117CanopyGeo, 15),
    goldLineMat
  );
  canopyEdges.scale.copy(f117Canopy.scale).multiplyScalar(1.01);
  canopyEdges.position.copy(f117Canopy.position);
  canopyGroup.add(canopyEdges);

  const f117Pilot = createSculptedPilot({
    style: 'modern_mask',
    scale: 0.68,
    seatColor: 0x161922,
    helmetColor: 0xdcb968,
  });
  f117Pilot.position.set(0, 0.54, -1.86);
  root.add(f117Pilot);
  root.add(canopyGroup);

  const { cockpitFrame, cockpitAnchor } = makeDefaultCockpitFrame(0x14171c);
  root.add(cockpitFrame, cockpitAnchor);

  // 3. Flush Angled Stealth Side Intakes integrated neatly along Falcon Gold chines (ZERO crooked boxes!)
  const sokolIntakeR = createAngledSupersonicIntake({
    innerX: 0.66,
    width: 0.52,
    halfHeight: 0.17,
    centerY: 0.04,
    frontZ: -1.48,
    rearZ: 0.36,
    bottomRakeZ: 0.30,
    outerSweepZ: 0.24,
    topCantX: 0.16,
    botCantX: 0.08,
  });
  const sokolIntakeL = {
    shellGeo: mirrorGeometryX(sokolIntakeR.shellGeo),
    throatGeo: mirrorGeometryX(sokolIntakeR.throatGeo),
    rampGeo: mirrorGeometryX(sokolIntakeR.rampGeo),
  };
  root.add(
    new THREE.Mesh(sokolIntakeR.shellGeo, obsidianFacetMat),
    new THREE.Mesh(sokolIntakeR.throatGeo, intakeGridMat),
    new THREE.Mesh(sokolIntakeR.rampGeo, goldTrimMat),
    new THREE.Mesh(sokolIntakeL.shellGeo, obsidianFacetMat),
    new THREE.Mesh(sokolIntakeL.throatGeo, intakeGridMat),
    new THREE.Mesh(sokolIntakeL.rampGeo, goldTrimMat)
  );
  for (const side of [-1, 1]) {
    addGoldBar([side * 0.66, 0.21, -1.48], [side * 1.02, 0.21, -1.24], 0.018);
    addGoldBar([side * 1.02, 0.21, -1.24], [side * 1.10, -0.13, -0.94], 0.018);
  }

  // 4. Sharply Swept Faceted Delta Wings with Razor Knife Tips & Gold Edge Trim!
  const rightWingGeo = loftAirfoilWing({
    spanStart: 1.25,
    spanEnd: 5.05,
    rootLeZ: -1.45,
    rootTeZ: 2.35,
    tipLeZ: 1.92,
    tipTeZ: 2.95,
    rootThickness: 0.22,
    tipThickness: 0.055,
    camber: 0,
    sharpLeadingEdge: true,
    knifeTip: true,
    spanStations: 10,
  });
  const rightWing = new THREE.Mesh(rightWingGeo, obsidianWingMat);
  rightWing.position.set(0, -0.1, 0);
  const leftWingGeo = mirrorGeometryX(rightWingGeo);
  const leftWing = new THREE.Mesh(leftWingGeo, obsidianWingMat);
  leftWing.position.set(0, -0.1, 0);
  root.add(rightWing, leftWing);

  // Gold Falcon control surfaces follow the swept trailing edge.
  for (const side of [-1, 1]) {
    const pivot = createAileronPivot(1.02, 0.46, obsidianWingMat);
    pivot.position.set(side * 4.08, 0.02, 2.24);
    root.add(pivot);
    ailerons.push(pivot);
  }

  for (const side of [-1, 1]) {
    addGoldBar([side * 1.25, -0.08, -1.45], [side * 3.99, -0.08, 0.98], 0.028);
    addGoldBar([side * 3.99, -0.08, 0.98], [side * 5.05, -0.08, 2.81], 0.024);
    addGoldBar([side * 5.05, -0.08, 2.81], [side * 1.25, -0.08, 2.35], 0.024);
  }

  // 5. Iconic Wide Butterfly V-Tail Fins with Gold Perimeter Trim!
  const vTailGeo = createSweptFinGeometry(
    [
      [1.82, 0.0],
      [3.12, 0.0],
      [3.78, 1.62],
      [2.96, 1.62],
    ],
    0.055
  );
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0x20242c,
    map: skins.tail,
    roughness: 0.74,
    metalness: 0.14,
    flatShading: true,
  });
  for (const side of [-1, 1]) {
    const vt = new THREE.Mesh(vTailGeo, tailMat);
    vt.position.set(side * 0.68, 0.26, 0);
    vt.rotation.z = side * -0.68; // wide iconic F-117 butterfly cant!
    root.add(vt);

    const vtEdges = new THREE.LineSegments(new THREE.EdgesGeometry(vTailGeo, 18), goldLineMat);
    vtEdges.position.copy(vt.position);
    vtEdges.rotation.copy(vt.rotation);
    root.add(vtEdges);
  }

  // 6. Flat Galactic Plasma Exhaust Slot Nozzles + Glowing Omega Energy Strips
  const omegaGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffd66e,
    toneMapped: false,
  });
  const omegaSpine = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.042, 2.55), omegaGlowMat);
  omegaSpine.position.set(0, 0.72, -0.05);
  omegaSpine.rotation.x = 0.07;
  root.add(omegaSpine);
  for (const side of [-1, 1]) {
    const omegaWingStrip = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.036, 0.11), omegaGlowMat);
    omegaWingStrip.position.set(side * 2.55, -0.01, 0.85);
    omegaWingStrip.rotation.y = side * -0.72;
    root.add(omegaWingStrip);
    const intakeGlow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.035, 0.04), omegaGlowMat);
    intakeGlow.position.set(side * 0.9, 0.04, -1.42);
    root.add(intakeGlow);
  }

  const afterburners: THREE.Mesh[] = [];
  const omegaFlameHex = getPlaneById('sokol_x_gold').flameColor;
  for (const nx of [-0.46, 0.46]) {
    const noz = createJetExhaustNozzle(nx, -0.04, 3.28, 0.32, omegaFlameHex, true);
    root.add(noz.group);
    afterburners.push(noz.flame);
  }
  const goldDorsalBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff3b30 })
  );
  goldDorsalBeacon.position.set(0, 0.72, 1.05);
  root.add(goldDorsalBeacon);
  const goldVentralBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff3b30 })
  );
  goldVentralBeacon.position.set(0, -0.27, 0.85);
  root.add(goldVentralBeacon);

  // 7. Mounted Obsidian-Gold Stealth Missiles under wings (all hardpoints mounted, visibility reflects ammo)
  const missileMeshes: THREE.Object3D[] = [];
  const hardpoints: [number, number, number][] = [
    [-1.85, -0.34, 0.55],
    [1.85, -0.34, 0.55],
    [-2.55, -0.34, 0.98],
    [2.55, -0.34, 0.98],
  ];
  const sokolDef = getPlaneById('sokol_x_gold');
  const baySlots = sokolDef.hasMissiles ? Math.min(hardpoints.length, Math.max(sokolDef.baseMissileCapacity, visibleMissiles)) : 0;
  for (let i = 0; i < baySlots; i++) {
    const [hx, hy, hz] = hardpoints[i];
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.18, 0.92), obsidianFacetMat);
    pylon.position.set(hx, hy + 0.15, hz);
    root.add(pylon);
    const pylonTrim = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.035, 0.88), goldTrimMat);
    pylonTrim.position.set(hx, hy + 0.08, hz);
    root.add(pylonTrim);
    const m = createPlaneMatchedMissile('sokol_x_gold', 1.12);
    m.position.set(hx, hy - 0.02, hz);
    m.visible = i < visibleMissiles;
    root.add(m);
    missileMeshes.push(m);
  }

  const wingtipLeft = new THREE.Object3D();
  wingtipLeft.position.set(-5.05, -0.08, 2.81);
  const wingtipRight = new THREE.Object3D();
  wingtipRight.position.set(5.05, -0.08, 2.81);
  root.add(wingtipLeft, wingtipRight);

  const strobeGeo = new THREE.SphereGeometry(0.05, 8, 8);
  const strobeLightLeft = new THREE.Mesh(strobeGeo, new THREE.MeshBasicMaterial({ color: 0xff2d55 }));
  strobeLightLeft.position.copy(wingtipLeft.position);
  const strobeLightRight = new THREE.Mesh(strobeGeo, new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  strobeLightRight.position.copy(wingtipRight.position);
  root.add(strobeLightLeft, strobeLightRight);

  return {
    root,
    canopyMesh: canopyGroup,
    cockpitFrame,
    cockpitAnchor,
    propellers: [],
    afterburners,
    muzzleFlashes: [],
    missileMeshes,
    gunMuzzles: [],
    wingtipLeft,
    wingtipRight,
    strobeLightLeft,
    strobeLightRight,
    ailerons,
  };
}

/**
 * Builds bespoke, reference-matched 3D rigs for all 8 modern fighter jets (#3..#10).
 */
export function buildModernJetRig(
  id: JetPlaneId,
  visibleMissiles: number,
  isSoftwareGl: boolean
): AircraftRig {
  if (id === 'sokol_x_gold') {
    return buildSokolGoldRig(visibleMissiles, isSoftwareGl);
  }

  const root = new THREE.Group();
  const ailerons: THREE.Object3D[] = [];
  const skins = getJetSkins(id);

  const isStrizh = id === 'strizh_1';
  const isKorsar = id === 'korsar_2';
  const isStealth = id === 'phantom_x' || id === 'thunder_s' || isStrizh;
  const isMirage = id === 'mirage_v';
  const isMig31 = id === 'yastreb_m';
  const isF15 = id === 'buran_9';
  const isSu35 = id === 'typhoon_s';
  const isSu47 = id === 'valkyrie_gt';
  const isFlanker = isSu35 || isSu47;

  const planeColorDef = getPlaneById(id);
  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: skins.hull,
    bumpMap: skins.bump,
    bumpScale: 0.018,
    roughness: isStealth ? 0.28 : 0.32,
    metalness: isStealth ? 0.62 : 0.52,
    emissive: planeColorDef.accentColor,
    emissiveIntensity: 0.06,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: skins.wing,
    bumpMap: skins.bump,
    bumpScale: 0.016,
    roughness: isStealth ? 0.28 : 0.32,
    metalness: isStealth ? 0.62 : 0.52,
    emissive: planeColorDef.accentColor,
    emissiveIntensity: 0.05,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: skins.tail,
    roughness: 0.34,
    metalness: 0.5,
    emissive: planeColorDef.accentColor,
    emissiveIntensity: 0.05,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x181c24,
    roughness: 0.48,
    metalness: 0.78,
  });
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x647080,
    roughness: 0.34,
    metalness: 0.82,
  });
  const intakeHullColor = getPlaneById(id).hullColor;
  const intakeMat = new THREE.MeshStandardMaterial({
    color: intakeHullColor,
    roughness: 0.48,
    metalness: isMig31 ? 0.58 : 0.45,
  });

  const canopyHex = getPlaneById(id).canopyColor;
  const glassMat = createCanopyGlassMaterial(
    canopyHex,
    isSoftwareGl,
    id === 'phantom_x' || id === 'thunder_s' ? 0.66 : 0.48
  );

  // =========================================================================
  // 1. SCULPTED FUSELAGE (Dramatically distinct airframe proportions per jet!)
  // =========================================================================
  const noseZ = isStrizh ? -4.9 : isKorsar ? -4.62 : isMig31 ? -5.15 : isSu35 ? -4.95 : isMirage ? -4.75 : isStealth ? -4.65 : -4.45;
  const tailZ = isKorsar ? 4.25 : isSu35 ? 4.45 : isSu47 ? 4.15 : isMig31 ? 3.95 : isMirage ? 3.55 : 3.6;
  const chine = isStealth ? 1.55 : isKorsar ? 1.42 : isMig31 ? 1.38 : isF15 ? 1.25 : 1.05;
  const flatB = isStealth ? 0.85 : isKorsar ? 0.64 : isMig31 ? 0.72 : isF15 ? 0.52 : 0.2;
  const noseDroop = isStrizh ? 0.02 : isKorsar ? -0.08 : isSu35 ? -0.22 : isSu47 ? -0.1 : -0.02;

  const stations: FuselageStation[] = [
    { z: noseZ, rx: 0.02, ryTop: 0.02, ryBot: 0.02, cy: noseDroop, u: 0.0 },
    { z: noseZ * 0.8, rx: isMig31 ? 0.34 : 0.24, ryTop: isMig31 ? 0.3 : 0.22, ryBot: isMig31 ? 0.28 : 0.2, cy: noseDroop * 0.65, u: 0.1, chinePower: chine },
    { z: noseZ * 0.55, rx: isMig31 ? 0.58 : isF15 ? 0.54 : 0.45, ryTop: isMig31 ? 0.48 : 0.42, ryBot: 0.36, cy: noseDroop * 0.25, u: 0.22, chinePower: chine, flatBottom: flatB },
    { z: noseZ * 0.26, rx: isStealth ? 0.86 : isMig31 ? 0.82 : isF15 ? 0.78 : 0.64, ryTop: isF15 ? 0.62 : 0.56, ryBot: 0.42, cy: 0.04, u: 0.37, chinePower: chine, flatBottom: flatB },
    { z: 0.15, rx: isStealth ? 1.24 : isKorsar ? 1.22 : isMig31 ? 1.12 : isF15 ? 1.04 : isMirage ? 0.66 : 0.82, ryTop: isMig31 ? 0.62 : isKorsar ? 0.6 : 0.54, ryBot: 0.44, cy: 0.05, u: 0.56, chinePower: chine, flatBottom: flatB },
    { z: 1.85, rx: isStealth ? 1.18 : isMig31 ? 1.14 : isF15 ? 1.02 : isMirage ? 0.58 : 0.9, ryTop: isMig31 ? 0.56 : 0.48, ryBot: 0.4, cy: 0.04, u: 0.78, chinePower: chine, flatBottom: flatB },
    { z: 3.15, rx: isMirage ? 0.48 : isMig31 ? 1.02 : 0.86, ryTop: 0.42, ryBot: 0.34, cy: 0.02, u: 0.93, flatBottom: flatB },
    { z: tailZ, rx: isFlanker ? 0.12 : isMirage ? 0.42 : 0.78, ryTop: isFlanker ? 0.12 : 0.34, ryBot: isFlanker ? 0.1 : 0.3, cy: 0.02, u: 1.0 },
  ];
  root.add(new THREE.Mesh(loftFuselage(stations, isStealth ? 20 : 30), hullMat));

  // Nose pitot probe on non-stealth fighters (#3, #4, #5, #8)
  if (!isStealth && !isF15) {
    const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.024, isMig31 ? 0.92 : 0.72, 8), titaniumMat);
    pitot.rotation.x = Math.PI / 2;
    pitot.position.set(0, noseDroop, noseZ - (isMig31 ? 0.44 : 0.34));
    root.add(pitot);
  }

  // Signature Mirage 2000 fixed curved refueling probe ahead of cockpit!
  if (isMirage) {
    const probeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.24, 0.26, -2.18),
      new THREE.Vector3(0.32, 0.54, -2.42),
      new THREE.Vector3(0.36, 0.58, -2.76),
    ]);
    root.add(new THREE.Mesh(new THREE.TubeGeometry(probeCurve, 12, 0.032, 8, false), darkMetalMat));
  }

  // #3 Su-35S: Signature long central rear radar tail sting between twin engines!
  if (isSu35) {
    const tailSting = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.85, 12), intakeMat);
    tailSting.rotation.x = Math.PI / 2;
    tailSting.position.set(0, 0.04, 4.35);
    root.add(tailSting);
  }

  // Smoothly tapered twin engine dorsal fairings (distinct spacing per jet!)
  if (!isMirage) {
    const nacelleGeo = new THREE.CapsuleGeometry(isStealth ? 0.3 : isKorsar ? 0.42 : isMig31 ? 0.4 : 0.34, isKorsar ? 3.45 : 3.15, 8, 16);
    nacelleGeo.rotateX(Math.PI / 2);
    for (const side of [-1, 1]) {
      const hump = new THREE.Mesh(nacelleGeo, intakeMat);
      hump.scale.set(
        isMig31 ? 1.15 : isKorsar ? 0.78 : isSu47 ? 0.96 : 1.05,
        isMig31 ? 0.66 : isSu47 ? 0.46 : 0.58,
        1.0
      );
      hump.position.set(
        side * (isFlanker ? 0.64 : isKorsar ? 0.68 : isMig31 ? 0.58 : 0.48),
        isMig31 ? 0.28 : isSu47 ? 0.14 : 0.2,
        1.55
      );
      root.add(hump);
    }
  }

  // =========================================================================
  // 2. AIRFRAME-SPECIFIC ENGINE INTAKES (Signature Visual Identity!)
  // =========================================================================
  if (isMig31) {
    // #4 MiG-31 Foxhound (Ястреб): Razor-sharp swept & forward-raked supersonic wedge intakes + red arrow stripe + twin ventral fins!
    const migIntakeR = createAngledSupersonicIntake({
      innerX: 0.72,
      width: 0.9,
      halfHeight: 0.35,
      centerY: 0.0,
      frontZ: -2.02,
      rearZ: 2.48,
      bottomRakeZ: 0.66, // bold ~36 deg overhanging supersonic wedge!
      outerSweepZ: 0.44, // sharp swept-back outer cheek lip!
      topCantX: 0.06,
      botCantX: 0.18,
    });
    const migIntakeL = {
      shellGeo: mirrorGeometryX(migIntakeR.shellGeo),
      throatGeo: mirrorGeometryX(migIntakeR.throatGeo),
      rampGeo: mirrorGeometryX(migIntakeR.rampGeo),
    };
    root.add(
      new THREE.Mesh(migIntakeR.shellGeo, intakeMat),
      new THREE.Mesh(migIntakeR.throatGeo, darkMetalMat),
      new THREE.Mesh(migIntakeR.rampGeo, titaniumMat),
      new THREE.Mesh(migIntakeL.shellGeo, intakeMat),
      new THREE.Mesh(migIntakeL.throatGeo, darkMetalMat),
      new THREE.Mesh(migIntakeL.rampGeo, titaniumMat)
    );

    const redStripeMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.42 });
    for (const side of [-1, 1]) {
      // Iconic MiG-31 bold red angled intake arrow stripe hugging the beveled outer wall
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.09, 1.85), redStripeMat);
      stripe.position.set(side * 1.62, 0.05, -0.22);
      stripe.rotation.x = 0.12;
      stripe.rotation.y = side * -0.05;
      root.add(stripe);

      // Twin ventral stability fins underneath rear engines (classic MiG-31 silhouette!)
      const vStrake = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 1.55), intakeMat);
      vStrake.position.set(side * 0.78, -0.52, 2.35);
      vStrake.rotation.z = side * 0.22;
      root.add(vStrake);
    }
  } else if (isF15) {
    // #6 F-15EX Eagle (Буран, crimson-red): Sharp angled variable-ramp supersonic intakes + Conformal Fuel Tanks (CFTs) + heavy underwing ordnance!
    const f15IntakeR = createAngledSupersonicIntake({
      innerX: 0.58,
      width: 0.78,
      halfHeight: 0.32,
      centerY: 0.08,
      frontZ: -1.76,
      rearZ: 2.32,
      bottomRakeZ: 0.6, // iconic F-15EX aggressive angled overhanging upper ramp!
      outerSweepZ: 0.38, // sharp diagonal outer sweep (eliminates square box feel!)
      topCantX: 0.05,
      botCantX: 0.16,
    });
    const f15IntakeL = {
      shellGeo: mirrorGeometryX(f15IntakeR.shellGeo),
      throatGeo: mirrorGeometryX(f15IntakeR.throatGeo),
      rampGeo: mirrorGeometryX(f15IntakeR.rampGeo),
    };
    root.add(
      new THREE.Mesh(f15IntakeR.shellGeo, intakeMat),
      new THREE.Mesh(f15IntakeR.throatGeo, darkMetalMat),
      new THREE.Mesh(f15IntakeR.rampGeo, titaniumMat),
      new THREE.Mesh(f15IntakeL.shellGeo, intakeMat),
      new THREE.Mesh(f15IntakeL.throatGeo, darkMetalMat),
      new THREE.Mesh(f15IntakeL.rampGeo, titaniumMat)
    );

    for (const side of [-1, 1]) {
      // Sleek F-15EX Conformal Fuel Tanks hugging the lower angled intake flanks
      const cft = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 2.15, 6, 12), intakeMat);
      cft.rotation.x = Math.PI / 2;
      cft.position.set(side * 1.24, -0.18, 0.78);
      root.add(cft);
    }
  } else for (const side of [-1, 1]) {
    if (isMirage) {
      // Iconic Mirage 2000 semicircular shock-cone intakes!
      const housing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.38, 2.2, 16),
        intakeMat
      );
      housing.rotation.x = Math.PI / 2;
      housing.position.set(side * 0.68, -0.04, 0.05);
      root.add(housing);

      const throat = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.12, 16), darkMetalMat);
      throat.rotation.x = Math.PI / 2;
      throat.position.set(side * 0.68, -0.04, -1.04);
      root.add(throat);

      const shockCone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.62, 14), intakeMat);
      shockCone.rotation.x = -Math.PI / 2;
      shockCone.position.set(side * 0.64, -0.04, -1.22);
      root.add(shockCone);
    } else if (isKorsar) {
    // CR-02 twin intake cheeks and armored side ducts for the wide twin-engine raider.
    const corsairIntake = createAngledSupersonicIntake({
      innerX: 0.64, width: 0.72, halfHeight: 0.3, centerY: -0.02,
      frontZ: -1.62, rearZ: 2.55, bottomRakeZ: 0.48, outerSweepZ: 0.3,
      topCantX: 0.1, botCantX: 0.14,
    });
    const mirrored = {
      shellGeo: mirrorGeometryX(corsairIntake.shellGeo),
      throatGeo: mirrorGeometryX(corsairIntake.throatGeo),
      rampGeo: mirrorGeometryX(corsairIntake.rampGeo),
    };
    root.add(
      new THREE.Mesh(corsairIntake.shellGeo, intakeMat),
      new THREE.Mesh(corsairIntake.throatGeo, darkMetalMat),
      new THREE.Mesh(corsairIntake.rampGeo, titaniumMat),
      new THREE.Mesh(mirrored.shellGeo, intakeMat),
      new THREE.Mesh(mirrored.throatGeo, darkMetalMat),
      new THREE.Mesh(mirrored.rampGeo, titaniumMat)
    );
  } else if (isStealth) {
      // Swept angled trapezoidal caret stealth intakes (#7 F-22X Phantom & #9 YF-23X Striker — flush, crisp angle, zero crooked boxes!)
      if (side === 1) {
        const stealthR = createAngledSupersonicIntake({
          innerX: 0.45,
          width: 0.62,
          halfHeight: 0.24,
          centerY: -0.08,
          frontZ: -1.08,
          rearZ: 2.05,
          bottomRakeZ: 0.38,
          outerSweepZ: 0.42,
          topCantX: 0.17,
          botCantX: 0.12,
        });
        const stealthL = {
          shellGeo: mirrorGeometryX(stealthR.shellGeo),
          throatGeo: mirrorGeometryX(stealthR.throatGeo),
          rampGeo: mirrorGeometryX(stealthR.rampGeo),
        };
        root.add(
          new THREE.Mesh(stealthR.shellGeo, intakeMat),
          new THREE.Mesh(stealthR.throatGeo, darkMetalMat),
          new THREE.Mesh(stealthR.rampGeo, titaniumMat),
          new THREE.Mesh(stealthL.shellGeo, intakeMat),
          new THREE.Mesh(stealthL.throatGeo, darkMetalMat),
          new THREE.Mesh(stealthL.rampGeo, titaniumMat)
        );
      }

      if (id === 'thunder_s') {
        const hexVent = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.24, 0.08, 6),
          darkMetalMat
        );
        hexVent.rotation.z = side * 0.95;
        hexVent.position.set(side * 0.92, 0.24, 0.28);
        root.add(hexVent);
      }
    } else if (isSu47) {
      // #5 Su-47 Валькирия: Sleek tapered angled stealth cone intakes + recessed rear exhaust/air-exit vents
      if (side === 1) {
        const valkR = createAngledSupersonicIntake({
          innerX: 0.44,
          width: 0.58,
          halfHeight: 0.24,
          centerY: -0.20,
          frontZ: -1.10,
          rearZ: 2.12,
          bottomRakeZ: 0.44,
          outerSweepZ: 0.34,
          topCantX: 0.14,
          botCantX: 0.08,
        });
        const valkL = {
          shellGeo: mirrorGeometryX(valkR.shellGeo),
          throatGeo: mirrorGeometryX(valkR.throatGeo),
          rampGeo: mirrorGeometryX(valkR.rampGeo),
        };
        root.add(
          new THREE.Mesh(valkR.shellGeo, intakeMat),
          new THREE.Mesh(valkR.throatGeo, darkMetalMat),
          new THREE.Mesh(valkR.rampGeo, titaniumMat),
          new THREE.Mesh(valkL.shellGeo, intakeMat),
          new THREE.Mesh(valkL.throatGeo, darkMetalMat),
          new THREE.Mesh(valkL.rampGeo, titaniumMat)
        );
      }
      // Subtle recessed rear exhaust / boundary-layer vents on aft flanks
      const rearVent = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.44, 5, 10), darkMetalMat);
      rearVent.rotation.x = Math.PI / 2;
      rearVent.scale.set(0.55, 1.0, 1.0);
      rearVent.position.set(side * 0.96, -0.14, 1.72);
      root.add(rearVent);
    } else {
      // #3 Su-35S Typhoon: Tapered angled supersonic cone-like twin ducts (replaces blunt boxes!)
      if (side === 1) {
        const su35R = createAngledSupersonicIntake({
          innerX: 0.40,
          width: 0.58,
          halfHeight: 0.25,
          centerY: -0.28,
          frontZ: -1.18,
          rearZ: 2.38,
          bottomRakeZ: 0.46,
          outerSweepZ: 0.26,
          topCantX: 0.06,
          botCantX: 0.14,
        });
        const su35L = {
          shellGeo: mirrorGeometryX(su35R.shellGeo),
          throatGeo: mirrorGeometryX(su35R.throatGeo),
          rampGeo: mirrorGeometryX(su35R.rampGeo),
        };
        root.add(
          new THREE.Mesh(su35R.shellGeo, intakeMat),
          new THREE.Mesh(su35R.throatGeo, darkMetalMat),
          new THREE.Mesh(su35R.rampGeo, titaniumMat),
          new THREE.Mesh(su35L.shellGeo, intakeMat),
          new THREE.Mesh(su35L.throatGeo, darkMetalMat),
          new THREE.Mesh(su35L.rampGeo, titaniumMat)
        );
      }
    }
  }

  // =========================================================================
  // 3. CANOPY & PILOT (Tall Bubble F-15EX vs Tandem Stepped MiG-31 vs Sleek Flanker!)
  // =========================================================================
  const canopyGroup = new THREE.Group();
  const canopyLen = isMig31 ? 3.2 : isF15 ? 2.8 : 2.38;
  const canopyHeight = isF15 ? 1.02 : isMig31 ? 0.72 : 0.78;
  const canopyZ = isStealth ? -1.48 : isMig31 ? -1.55 : isF15 ? -1.35 : -1.32;
  const canopyDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    glassMat
  );
  canopyDome.scale.set(isF15 ? 0.92 : 0.84, canopyHeight, canopyLen);
  canopyDome.position.set(0, isF15 ? 0.5 : 0.44, canopyZ);
  canopyGroup.add(canopyDome);

  // Smoothly arched oval canopy frame bridge dividing MiG-31 front & rear tandem cockpits
  if (isMig31) {
    const tandemArch = new THREE.Mesh(
      new THREE.CylinderGeometry(0.37, 0.39, 0.42, 24, 1, false, 0, Math.PI),
      intakeMat
    );
    tandemArch.rotation.z = Math.PI / 2;
    tandemArch.rotation.y = Math.PI / 2;
    tandemArch.scale.set(1.0, 0.92, 0.84);
    tandemArch.position.set(0, 0.45, canopyZ + 0.11);
    canopyGroup.add(tandemArch);

    const archTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.365, 0.022, 10, 24, Math.PI),
      darkMetalMat
    );
    archTrim.position.set(0, 0.45, canopyZ - 0.10);
    archTrim.scale.set(1.0, 0.86, 1.0);
    canopyGroup.add(archTrim);
  }

  const pilotY = isF15 ? 0.52 : 0.45;
  const frontPilot = createSculptedPilot({
    style: 'modern_mask',
    scale: isF15 ? 1.02 : 0.94,
    helmetColor: isMig31 ? 0xf8fafc : isSu47 ? 0xdbeafe : 0xe2e8f0,
  });
  frontPilot.position.set(0, pilotY, canopyZ - (isMig31 ? 0.28 : 0.22));
  canopyGroup.add(frontPilot);

  if (isMig31 || isF15) {
    // Second tandem crew member (rear WSO / Navigator with full helmet, visor & oxygen mask!)
    const rearPilot = createSculptedPilot({
      style: 'modern_mask',
      scale: isF15 ? 1.0 : 0.92,
      helmetColor: isMig31 ? 0xe2e8f0 : 0xcbd5e1,
    });
    rearPilot.position.set(0, isF15 ? 0.55 : 0.44, canopyZ + (isMig31 ? 0.50 : 0.45));
    canopyGroup.add(rearPilot);
  }

  // Framing bows on non-frameless fighters
  if (!isStealth) {
    const bowZs = isMig31
      ? [canopyZ - 0.62, canopyZ - 0.12, canopyZ + 0.42, canopyZ + 0.82]
      : [canopyZ - 0.48, canopyZ + 0.28];
    for (const bz of bowZs) {
      const bow = new THREE.Mesh(
        new THREE.TorusGeometry(isF15 ? 0.38 : 0.35, 0.022, 8, 20, Math.PI),
        darkMetalMat
      );
      bow.position.set(0, isF15 ? 0.5 : 0.44, bz);
      bow.scale.set(1.0, isF15 ? 1.08 : 0.88, 1.0);
      canopyGroup.add(bow);
    }
  }
  root.add(canopyGroup);

  const { cockpitFrame, cockpitAnchor } = makeDefaultCockpitFrame(0x141922);
  root.add(cockpitFrame, cockpitAnchor);

  // =========================================================================
  // 4. AIRFRAME-SPECIFIC WINGS (Unmistakably different planforms for #3..#9!)
  // =========================================================================
  let spanHalf = 4.6;
  let wingY = 0.04;
  let tipZOverride: number | null = null;
  let rightWingGeo: THREE.BufferGeometry;

  if (isStrizh) {
    // SP-01 Iskra: compact, low-observable arrowhead wing with clipped plasma tips.
    spanHalf = 4.18;
    wingY = 0.02;
    tipZOverride = 1.9;
    rightWingGeo = loftAirfoilWing({
      spanStart: 0.72, spanEnd: spanHalf, rootLeZ: -1.82, rootTeZ: 1.95,
      tipLeZ: 0.42, tipTeZ: 1.82, rootThickness: 0.18, tipThickness: 0.045,
      camber: 0.006, sharpLeadingEdge: true, knifeTip: true, spanStations: 16,
    });
  } else if (isKorsar) {
    // CR-02 Korsar-X: broader twin-boom wing with staggered trailing edges and heavier lift surfaces.
    spanHalf = 5.0;
    wingY = -0.02;
    tipZOverride = 1.55;
    rightWingGeo = loftAirfoilWing({
      spanStart: 0.86, spanEnd: spanHalf, rootLeZ: -1.1, rootTeZ: 2.35,
      tipLeZ: 0.72, tipTeZ: 2.02, kinkFrac: 0.28, kinkLeZ: -0.42, kinkTeZ: 2.28,
      rootThickness: 0.26, tipThickness: 0.07, camber: 0.02,
      sharpLeadingEdge: true, knifeTip: true, spanStations: 18,
    });
  } else if (isMirage) {
    // #8 Pure Tailless Mirage 2000 Swept Delta Wing with Razor Knife Tip!
    spanHalf = 4.35;
    wingY = -0.14;
    tipZOverride = 2.6;
    rightWingGeo = loftAirfoilWing({
      spanStart: 0.55,
      spanEnd: spanHalf,
      rootLeZ: -1.35,
      rootTeZ: 2.68,
      tipLeZ: 1.98,
      tipTeZ: 2.72,
      rootThickness: 0.22,
      tipThickness: 0.05,
      camber: 0.015,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 18,
    });
  } else if (isStealth) {
    // #7 F-22X & #9 YF-23X Stealth Diamond / Wide Trapezoid Wings with Knife Tips!
    spanHalf = id === 'thunder_s' ? 4.95 : 4.72;
    wingY = 0.0;
    tipZOverride = 1.72;
    rightWingGeo = loftAirfoilWing({
      spanStart: 0.92,
      spanEnd: spanHalf,
      rootLeZ: -1.35,
      rootTeZ: 1.98,
      tipLeZ: 0.88,
      tipTeZ: 1.85,
      kinkFrac: 0.26,
      kinkLeZ: -0.78,
      kinkTeZ: 1.92,
      rootThickness: 0.22,
      tipThickness: 0.05,
      camber: 0.01,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 18,
    });
  } else if (isMig31) {
    // #4 MiG-31 Foxhound: Compact stubby high-mounted swept anhedral interceptor wings with Knife Tips!
    spanHalf = 4.05;
    wingY = 0.3;
    tipZOverride = 1.68;
    rightWingGeo = loftAirfoilWing({
      spanStart: 1.18,
      spanEnd: spanHalf,
      rootLeZ: -0.62,
      rootTeZ: 1.95,
      tipLeZ: 1.05,
      tipTeZ: 1.82,
      rootThickness: 0.24,
      tipThickness: 0.065,
      dihedralRise: -0.34, // unmistakable MiG-31 downward anhedral!
      camber: 0.012,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 18,
    });
  } else if (isSu47) {
    // #5 Su-47 Валькирия: DRAMATIC FORWARD-SWEPT WINGS ("Обратная стреловидность") + FORWARD CANARDS with Knife Tips!
    spanHalf = 4.95;
    wingY = 0.06;
    tipZOverride = -0.84;
    rightWingGeo = loftAirfoilWing({
      spanStart: 0.65,
      spanEnd: spanHalf,
      rootLeZ: -0.65,
      rootTeZ: 2.15,
      tipLeZ: -1.85, // Sweeps BOLDLY FORWARD toward nose!
      tipTeZ: -0.72,
      kinkFrac: 0.22,
      kinkLeZ: -0.15,
      kinkTeZ: 1.85,
      rootThickness: 0.24,
      tipThickness: 0.055,
      dihedralRise: 0.14,
      camber: 0.018,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 18,
    });

    // Iconic Forward Canard Foreplanes ahead of wing roots with tapered knife tips!
    const canardGeo = loftAirfoilWing({
      spanStart: 0.52,
      spanEnd: 2.25,
      rootLeZ: -2.65,
      rootTeZ: -1.55,
      tipLeZ: -1.82,
      tipTeZ: -1.32,
      rootThickness: 0.1,
      tipThickness: 0.036,
      dihedralRise: 0.16,
      camber: 0,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 12,
    });
    const canardR = new THREE.Mesh(canardGeo, wingMat);
    canardR.position.set(0, 0.14, 0);
    const canardL = new THREE.Mesh(mirrorGeometryX(canardGeo), wingMat);
    canardL.position.set(0, 0.14, 0);
    root.add(canardR, canardL);
  } else if (isF15) {
    // #6 F-15EX Eagle: Broad high-mounted swept wings with Knife Tips!
    spanHalf = 4.78;
    wingY = 0.24;
    tipZOverride = 1.72;
    rightWingGeo = loftAirfoilWing({
      spanStart: 1.0,
      spanEnd: spanHalf,
      rootLeZ: -0.95,
      rootTeZ: 1.98,
      tipLeZ: 0.78,
      tipTeZ: 1.84,
      rootThickness: 0.24,
      tipThickness: 0.06,
      camber: 0.018,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 18,
    });
  } else {
    // #3 Su-35S Тайфун: Sweeping wide-span blended LERX Flanker wings with razor Knife Tips!
    spanHalf = 5.08;
    wingY = 0.02;
    tipZOverride = 1.72;
    rightWingGeo = loftAirfoilWing({
      spanStart: 0.56,
      spanEnd: spanHalf,
      rootLeZ: -2.68,
      rootTeZ: 1.88,
      tipLeZ: 0.92,
      tipTeZ: 1.85,
      kinkFrac: 0.25,
      kinkLeZ: -0.98,
      kinkTeZ: 1.85,
      rootThickness: 0.24,
      tipThickness: 0.055,
      camber: 0.022,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 18,
    });
  }

  const rightWing = new THREE.Mesh(rightWingGeo, wingMat);
  rightWing.position.set(0, wingY, 0);
  const leftWing = new THREE.Mesh(mirrorGeometryX(rightWingGeo), wingMat);
  leftWing.position.set(0, wingY, 0);
  root.add(rightWing, leftWing);

  // Hinged trailing-edge ailerons. The panels follow each jet's actual wing
  // planform and remain separate pivots so roll input can animate them in flight.
  const aileronTrailingZ = isMirage
    ? 2.68
    : isSu47
      ? 0.34
      : isStealth
        ? 1.84
        : isMig31
          ? 1.82
          : 1.86;
  const aileronShape = new THREE.Shape();
  aileronShape.moveTo(-0.56, 0);
  aileronShape.lineTo(0.56, 0);
  aileronShape.lineTo(0.45, 0.46);
  aileronShape.lineTo(-0.45, 0.46);
  aileronShape.closePath();
  const aileronGeo = new THREE.ExtrudeGeometry(aileronShape, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  aileronGeo.rotateX(Math.PI / 2);
  const hingeMat = new THREE.MeshStandardMaterial({
    color: 0x202832,
    metalness: 0.72,
    roughness: 0.42,
  });
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(side * spanHalf * 0.72, wingY + 0.12, aileronTrailingZ - 0.46);
    const panel = new THREE.Mesh(aileronGeo, wingMat);
    hinge.add(panel);
    const hingeLine = new THREE.Mesh(
      new THREE.BoxGeometry(1.04, 0.018, 0.028),
      hingeMat
    );
    hingeLine.position.set(0, 0.018, 0.035);
    hinge.add(hingeLine);
    root.add(hinge);
    ailerons.push(hinge);
  }

  // Outboard shoulder ECM pods on #3 Su-35S & launch rails on #4/#6 + underwing flap actuator fairings
  if (isSu35) {
    for (const side of [-1, 1]) {
      const ecm = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 1.25, 6, 10), titaniumMat);
      ecm.rotation.x = Math.PI / 2;
      ecm.position.set(side * (spanHalf * 0.82), wingY - 0.06, 1.38);
      root.add(ecm);
    }
  } else if (!isStealth && !isMirage && !isSu47) {
    for (const side of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 1.18), titaniumMat);
      rail.position.set(side * (spanHalf * 0.8), wingY + (isMig31 ? -0.34 : -0.06), 1.34);
      root.add(rail);
    }
  }

  // Underwing flap/aileron actuator fairings + dorsal UHF blade antenna & anti-collision beacons
  for (const frac of [0.42, 0.65]) {
    for (const side of [-1, 1]) {
      const flapCanoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.46, 4, 8), titaniumMat);
      flapCanoe.rotation.x = Math.PI / 2;
      flapCanoe.position.set(
        side * (spanHalf * frac),
        wingY + (isMig31 ? -0.18 : -0.08),
        isSu47 ? 0.88 - frac * 1.35 : 1.56
      );
      root.add(flapCanoe);
    }
  }

  const spineAntenna = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.24, 0.22), darkMetalMat);
  spineAntenna.position.set(0, 0.56, 0.32);
  spineAntenna.rotation.x = -0.36;
  root.add(spineAntenna);

  const jetDorsalBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.044, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff2d55 })
  );
  jetDorsalBeacon.position.set(0, 0.49, 1.12);
  root.add(jetDorsalBeacon);

  // Under-tail carrier arrestor tailhook & nose chin IRST pod on classic fighters
  if (!isMirage && !isStealth) {
    const hookShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.15, 6), titaniumMat);
    hookShaft.rotation.x = Math.PI / 2 - 0.14;
    hookShaft.position.set(0, -0.32, 2.75);
    root.add(hookShaft);
  }
  if (isSu35 || isSu47 || isMig31) {
    const irstDome = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), darkMetalMat);
    irstDome.position.set(0.08, isMig31 ? -0.32 : 0.42, isMig31 ? -2.92 : -2.62);
    root.add(irstDome);
  }

  // =========================================================================
  // 5. HORIZONTAL STABILIZERS (Omitted on Tailless Mirage 2000!) & VERTICAL TAILS
  // =========================================================================
  if (!isMirage) {
    const hTailGeo = loftAirfoilWing({
      spanStart: 0.72,
      spanEnd: isSu35 ? 2.95 : isStealth ? 2.55 : isMig31 ? 2.65 : 2.68,
      rootLeZ: 2.18,
      rootTeZ: 3.45,
      tipLeZ: 2.95,
      tipTeZ: 3.65,
      rootThickness: 0.11,
      tipThickness: 0.04,
      camber: 0,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 12,
    });
    const hR = new THREE.Mesh(hTailGeo, wingMat);
    hR.position.set(0, 0.02, 0);
    const hL = new THREE.Mesh(mirrorGeometryX(hTailGeo), wingMat);
    hL.position.set(0, 0.02, 0);
    root.add(hR, hL);
  }

  if (isMirage) {
    // Tall iconic single swept Mirage 2000 vertical stabilizer!
    const singleFinGeo = createSweptFinGeometry(
      [
        [1.15, 0.24],
        [3.38, 0.24],
        [3.52, 2.38],
        [2.85, 2.38],
      ],
      0.068
    );
    const fin = new THREE.Mesh(singleFinGeo, tailMat);
    fin.position.set(0.034, 0.14, 0);
    root.add(fin);
  } else {
    const cant =
      id === 'phantom_x'
        ? 0.46
        : id === 'thunder_s'
        ? 0.56
        : isMig31
        ? 0.24
        : isSu47
        ? 0.32
        : isF15
        ? 0.02
        : 0.06;
    const twinFinGeo = createSweptFinGeometry(
      isStealth
        ? [
            [1.68, 0.1],
            [3.22, 0.1],
            [3.62, 1.78],
            [2.68, 1.78],
          ]
        : isF15
        ? [
            [1.75, 0.18],
            [3.28, 0.18],
            [3.42, 2.38],
            [2.72, 2.38],
          ]
        : isMig31
        ? [
            [1.55, 0.2],
            [3.45, 0.2],
            [3.78, 2.32],
            [2.88, 2.32],
          ]
        : [
            [1.68, 0.14],
            [3.35, 0.14],
            [3.68, 2.18],
            [2.96, 2.18],
          ],
      0.065
    );
    const tailX = isSu35 ? 0.94 : isMig31 ? 1.05 : isF15 ? 0.98 : isSu47 ? 0.84 : 0.78;
    for (const side of [-1, 1]) {
      const vt = new THREE.Mesh(twinFinGeo, tailMat);
      vt.position.set(side * tailX, 0.18, 0);
      vt.rotation.z = side * -cant;
      root.add(vt);
    }
  }

  // =========================================================================
  // 6. JET EXHAUST NOZZLES & AFTERBURNERS
  // =========================================================================
  const afterburners: THREE.Mesh[] = [];
  const flameHex = getPlaneById(id).flameColor;
  if (isMirage || isStrizh) {
    const nozzleZ = isStrizh ? tailZ + 0.16 : 3.45;
    const nozzleRadius = isStrizh ? 0.3 : 0.42;
    const noz = createJetExhaustNozzle(0, 0.0, nozzleZ, nozzleRadius, flameHex, isStrizh);
    root.add(noz.group);
    afterburners.push(noz.flame);
  } else {
    const sep =
      id === 'yastreb_m' ? 0.62 :
      id === 'valkyrie_gt' ? 0.64 :
      id === 'buran_9' ? 0.72 :
      id === 'phantom_x' ? 0.54 :
      id === 'thunder_s' ? 0.58 :
      id === 'typhoon_s' ? 0.56 :
      isKorsar ? 0.68 : isFlanker ? 0.6 : 0.48;
    const nozzleRadius =
      id === 'buran_9' ? 0.46 :
      id === 'yastreb_m' ? 0.4 :
      id === 'valkyrie_gt' ? 0.32 :
      id === 'phantom_x' ? 0.38 :
      id === 'thunder_s' ? 0.48 :
      id === 'typhoon_s' ? 0.36 :
      isKorsar ? 0.42 : 0.34;
    const flatNozzle = ['typhoon_s', 'valkyrie_gt', 'phantom_x', 'thunder_s'].includes(id);
    for (const nx of [-sep, sep]) {
      const noz = createJetExhaustNozzle(
        nx,
        0.0,
        isKorsar ? 3.82 : 3.48,
        nozzleRadius,
        flameHex,
        flatNozzle
      );
      root.add(noz.group);
      afterburners.push(noz.flame);
    }
  }

  // =========================================================================
  // 7. VISIBLE MOUNTED MISSILES + FUTURISTIC NEON ENERGY STRIPS
  //    - Planes #1 (strizh_1) & #2 (korsar_2): 1 centerline missile UNDER THE FUSELAGE (not on wings!)
  //    - Planes #3..#10: wing-mounted hardpoints matching catalog capacity
  // =========================================================================
  const planeDef = getPlaneById(id);
  const neonStripMat = new THREE.MeshBasicMaterial({
    color: planeDef.accentColor,
    toneMapped: false,
  });
  // Sleek glowing sci-fi wing leading-edge strips & dorsal energy spine (reference-inspired!)
  for (const side of [-1, 1]) {
    const wingStrip = new THREE.Mesh(new THREE.BoxGeometry(spanHalf * 0.62, 0.042, 0.14), neonStripMat);
    wingStrip.position.set(side * spanHalf * 0.48, wingY + 0.06, 0.55);
    wingStrip.rotation.y = side * -0.26;
    root.add(wingStrip);
  }
  const dorsalStrip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 2.35), neonStripMat);
  dorsalStrip.position.set(0, 0.48, 1.05);
  root.add(dorsalStrip);

  const missileMeshes: THREE.Object3D[] = [];
  const isCenterlineSingle = isStrizh || isKorsar;
  const hardpoints: [number, number, number][] = isCenterlineSingle
    ? [[0, -0.52, 0.35]]
    : [
        [-1.68, wingY - 0.3, 0.48],
        [1.68, wingY - 0.3, 0.48],
        [-2.32, wingY - 0.3, 0.78],
        [2.32, wingY - 0.3, 0.78],
        [-2.96, wingY - 0.3, 1.05],
        [2.96, wingY - 0.3, 1.05],
      ];
  const baySlots = planeDef.hasMissiles ? Math.min(hardpoints.length, Math.max(planeDef.baseMissileCapacity, visibleMissiles)) : 0;
  for (let i = 0; i < baySlots; i++) {
    const [hx, hy, hz] = hardpoints[i];
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.22, 0.96), titaniumMat);
    pylon.position.set(hx, hy + 0.16, hz + 0.04);
    root.add(pylon);
    const m = createPlaneMatchedMissile(id, isCenterlineSingle ? 1.12 : 1.04);
    m.position.set(hx, hy, hz);
    m.visible = i < visibleMissiles;
    root.add(m);
    missileMeshes.push(m);
  }

  // 8. Wingtips & Navigation Strobes
  const tipZ = tipZOverride ?? (isMirage ? 2.3 : 1.28);
  const tipYOffset = isMig31 ? -0.34 : isSu47 ? 0.16 : 0.04;
  const wingtipLeft = new THREE.Object3D();
  wingtipLeft.position.set(-spanHalf, wingY + tipYOffset, tipZ);
  const wingtipRight = new THREE.Object3D();
  wingtipRight.position.set(spanHalf, wingY + tipYOffset, tipZ);
  root.add(wingtipLeft, wingtipRight);

  const strobeGeo = new THREE.SphereGeometry(0.05, 8, 8);
  const strobeLightLeft = new THREE.Mesh(strobeGeo, new THREE.MeshBasicMaterial({ color: 0xff2d55 }));
  strobeLightLeft.position.copy(wingtipLeft.position);
  const strobeLightRight = new THREE.Mesh(strobeGeo, new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  strobeLightRight.position.copy(wingtipRight.position);
  root.add(strobeLightLeft, strobeLightRight);

  return {
    root,
    canopyMesh: canopyGroup,
    cockpitFrame,
    cockpitAnchor,
    propellers: [],
    afterburners,
    muzzleFlashes: [],
    missileMeshes,
    gunMuzzles: [],
    wingtipLeft,
    wingtipRight,
    strobeLightLeft,
    strobeLightRight,
  };
}
