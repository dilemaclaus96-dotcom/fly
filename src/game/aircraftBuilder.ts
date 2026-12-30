import * as THREE from 'three';
import { PlaneDef, PlaneSilhouette } from './airCatalog';
import { buildKorsarRig } from './models/korsarModel';
import { buildModernJetRig } from './models/modernJetsBuilder';
import { buildSpacecraftFleetRig } from './models/spacecraftFleetBuilder';
import { buildStarshipGlbRig } from './models/shipGlbLoader';
import { buildStrizhRig } from './models/strizhModel';
import { createAileronPivot } from './models/aircraftGeoUtils';

const UPLOADED_GLB_PLANE_IDS = new Set<string>([
  'strizh_1',
  'korsar_2',
  'typhoon_s',
  'yastreb_m',
  'valkyrie_gt',
  'buran_9',
  'phantom_x',
  'mirage_v',
  'thunder_s',
  'sokol_x_gold',
]);

export interface AircraftRig {
  root: THREE.Group;
  canopyMesh: THREE.Object3D;
  cockpitFrame: THREE.Group;
  cockpitAnchor: THREE.Object3D;
  landingGearGroup?: THREE.Group;
  propellers: THREE.Object3D[];
  afterburners: THREE.Mesh[];
  muzzleFlashes: THREE.Mesh[];
  missileMeshes: THREE.Object3D[];
  gunMuzzles: THREE.Object3D[];
  wingtipLeft: THREE.Object3D;
  wingtipRight: THREE.Object3D;
  strobeLightLeft: THREE.Mesh;
  strobeLightRight: THREE.Mesh;
  /** Hinged trailing-edge surfaces, animated with aircraft roll input. */
  ailerons?: THREE.Object3D[];
}

export interface AircraftTextures {
  metalPanels: THREE.Texture | null;
  stealthCarbon: THREE.Texture | null;
}

export interface AircraftBuildConfig {
  silhouette: PlaneSilhouette;
  hullColor: number;
  secondaryColor: number;
  accentColor: number;
  canopyColor: number;
  flameColor: number;
  missileCount: number; // visible missiles slung under wings (0..10)
}

const liveryCache = new Map<string, { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture }>();

function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function rgbStr(r: number, g: number, b: number, a = 1): string {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return a < 1 ? `rgba(${cr},${cg},${cb},${a})` : `rgb(${cr},${cg},${cb})`;
}

/**
 * Generates crisp 512x512 aerospace PBR livery & micro-rivet bump maps tailored
 * to each aircraft's exact hull/secondary/accent colors (eliminates muddy low-res tinting).
 */
function getAviationLiveryTextures(
  hullHex: number,
  secondaryHex: number,
  accentHex: number,
  isStealth: boolean
): { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const key = `${hullHex}_${secondaryHex}_${accentHex}_${isStealth ? 1 : 0}`;
  const cached = liveryCache.get(key);
  if (cached) return cached;

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d')!;

  const [hr, hg, hb] = hexToRgb(hullHex);
  const [sr, sg, sb] = hexToRgb(secondaryHex);
  const [ar, ag, ab] = hexToRgb(accentHex);

  // Subtle brushed-metal base gradient
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, rgbStr(hr * 1.12, hg * 1.12, hb * 1.12));
  grad.addColorStop(0.5, rgbStr(hr, hg, hb));
  grad.addColorStop(1, rgbStr(hr * 0.84, hg * 0.84, hb * 0.84));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle brushed aerospace composite / alloy panel patches (smooth metallic finish, zero checkerboard)
  const panelStep = isStealth ? 128 : 64;
  for (let y = 0; y < size; y += panelStep) {
    for (let x = 0; x < size; x += panelStep) {
      const hash = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const frac = hash - Math.floor(hash);
      const tone = 0.97 + frac * 0.055;
      ctx.fillStyle = rgbStr(hr * tone, hg * tone, hb * tone, 0.28);
      ctx.fillRect(x + 2, y + 2, panelStep - 4, panelStep - 4);

      const bumpShade = Math.round(122 + frac * 12);
      bCtx.fillStyle = `rgb(${bumpShade},${bumpShade},${bumpShade})`;
      bCtx.fillRect(x + 2, y + 2, panelStep - 4, panelStep - 4);
    }
  }

  // Crisp hairline aerospace panel seams
  ctx.lineWidth = isStealth ? 1.6 : 1.1;
  ctx.strokeStyle = 'rgba(8, 12, 18, 0.24)';
  bCtx.strokeStyle = '#484848';
  bCtx.lineWidth = 1.6;

  for (let p = 0; p <= size; p += panelStep) {
    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(0, p);
    bCtx.lineTo(size, p);
    bCtx.stroke();

    bCtx.beginPath();
    bCtx.moveTo(p, 0);
    bCtx.lineTo(p, size);
    bCtx.stroke();
  }

  // Highlight chamfer edge along seams for crisp metallic catch-light
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  for (let p = 0; p < size; p += panelStep) {
    ctx.beginPath();
    ctx.moveTo(0, p + 1.5);
    ctx.lineTo(size, p + 1.5);
    ctx.stroke();
  }

  // Flush aerospace rivets along non-stealth alloy seams
  if (!isStealth) {
    ctx.fillStyle = 'rgba(12, 16, 24, 0.36)';
    bCtx.fillStyle = '#505050';
    for (let y = 0; y < size; y += panelStep) {
      for (let x = 8; x < size; x += 16) {
        ctx.fillRect(x, y + 4, 2, 2);
        ctx.fillRect(x, y + panelStep - 6, 2, 2);
        bCtx.fillRect(x, y + 4, 2, 2);
      }
    }
  } else {
    // Diagonal stealth carbon micro-weave + tactical accent chevron stencil
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1;
    for (let d = -size; d < size * 2; d += 12) {
      ctx.beginPath();
      ctx.moveTo(d, 0);
      ctx.lineTo(d + size, size);
      ctx.stroke();
    }
  }

  // Subtle weathered airflow streaks + tactical service hatch accents
  ctx.fillStyle = rgbStr(ar, ag, ab, 0.22);
  ctx.fillRect(0, 244, size, 12);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.fillRect(0, 257, size, 3);

  const albedo = new THREE.CanvasTexture(c);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(1.5, 1.5);

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(1.5, 1.5);

  const pack = { albedo, bump };
  liveryCache.set(key, pack);
  return pack;
}

function makeWingShape(points: [number, number][]): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    s.lineTo(points[i][0], points[i][1]);
  }
  s.closePath();
  return s;
}

function normalizePlanarUvs(geo: THREE.BufferGeometry, scale = 0.24): void {
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = pos.getX(i) * scale + 0.5;
    uvs[i * 2 + 1] = pos.getY(i) * scale + 0.5;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
}

function createPropellerHub(accentMat: THREE.Material, bladeMat: THREE.Material): THREE.Group {
  const hub = new THREE.Group();
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.85, 20), accentMat);
  spinner.rotation.x = -Math.PI / 2;
  hub.add(spinner);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.34, 0.14, 18), bladeMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.z = 0.42;
  hub.add(collar);

  const bladeGeo = new THREE.BoxGeometry(0.14, 1.98, 0.028);
  const tipMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const tipGeo = new THREE.BoxGeometry(0.145, 0.18, 0.032);
  for (let i = 0; i < 3; i++) {
    const bladeWrap = new THREE.Group();
    bladeWrap.rotation.z = (i * Math.PI * 2) / 3;
    const b = new THREE.Mesh(bladeGeo, bladeMat);
    b.position.y = 0.96;
    b.rotation.y = 0.24;
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.y = 1.88;
    tip.rotation.y = 0.24;
    bladeWrap.add(b, tip);
    hub.add(bladeWrap);
  }

  // Translucent motion-blur prop disc for authentic high-RPM visual polish
  const blurDisc = new THREE.Mesh(
    new THREE.RingGeometry(0.38, 1.98, 28),
    new THREE.MeshBasicMaterial({
      color: 0xe2e8f0,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  blurDisc.position.z = 0.08;
  hub.add(blurDisc);
  return hub;
}

function createMountedMissile(accentHex: number): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.082, 0.082, 1.85, 12),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.5, roughness: 0.26 })
  );
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const warhead = new THREE.Mesh(
    new THREE.ConeGeometry(0.082, 0.4, 12),
    new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.35, roughness: 0.25 })
  );
  warhead.rotation.x = -Math.PI / 2;
  warhead.position.z = -1.1;
  g.add(warhead);

  const stripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.086, 0.086, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: 0xffb800, metalness: 0.5, roughness: 0.3 })
  );
  stripe.rotation.x = Math.PI / 2;
  stripe.position.z = -0.55;
  g.add(stripe);

  const finMat = new THREE.MeshStandardMaterial({ color: accentHex, metalness: 0.58, roughness: 0.3 });
  const finH = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.022, 0.28), finMat);
  finH.position.z = 0.68;
  const finV = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.42, 0.28), finMat);
  finV.position.z = 0.68;
  const frontFinH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.16), finMat);
  frontFinH.position.z = -0.7;
  g.add(finH, finV, frontFinH);
  return g;
}

function createExhaustNozzle(
  x: number,
  y: number,
  z: number,
  radius: number,
  darkMetalMat: THREE.Material,
  titaniumMat: THREE.Material,
  flameMat: THREE.Material,
  coreFlameMat: THREE.Material,
  flameColorHex: number
): { group: THREE.Group; flame: THREE.Mesh } {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const shroud = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 1.14, radius * 1.26, 0.72, 20),
    titaniumMat
  );
  shroud.rotation.x = Math.PI / 2;
  g.add(shroud);

  const petals = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.86, radius * 1.08, 0.58, 16),
    darkMetalMat
  );
  petals.rotation.x = Math.PI / 2;
  petals.position.z = 0.48;
  g.add(petals);

  // Segmented nozzle petals are merged into one mesh to preserve rival draw-call budget.
  const petalPositions: number[] = [];
  const segments = 12;
  const halfAngle = (Math.PI * 2 / segments) * 0.37;
  for (let i = 0; i < segments; i++) {
    const center = (i / segments) * Math.PI * 2;
    const a0 = center - halfAngle;
    const a1 = center + halfAngle;
    const r0 = radius * 0.93;
    const r1 = radius * 1.075;
    const p0 = [Math.cos(a0) * r0, Math.sin(a0) * r0, 0.22];
    const p1 = [Math.cos(a1) * r0, Math.sin(a1) * r0, 0.22];
    const p2 = [Math.cos(a1) * r1, Math.sin(a1) * r1, 0.66];
    const p3 = [Math.cos(a0) * r1, Math.sin(a0) * r1, 0.66];
    petalPositions.push(...p0, ...p1, ...p2, ...p0, ...p2, ...p3);
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.Float32BufferAttribute(petalPositions, 3));
  petalGeo.computeVertexNormals();
  const petalSleeve = new THREE.Mesh(
    petalGeo,
    new THREE.MeshStandardMaterial({
      color: 0x89939f,
      metalness: 0.88,
      roughness: 0.3,
      side: THREE.DoubleSide,
      flatShading: true,
    })
  );
  g.add(petalSleeve);
  const petalRetainer = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.06, radius * 0.045, 6, 24),
    titaniumMat
  );
  petalRetainer.position.z = 0.66;
  g.add(petalRetainer);

  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.72, radius * 0.11, 10, 22),
    new THREE.MeshBasicMaterial({ color: flameColorHex })
  );
  glowRing.position.z = 0.7;
  g.add(glowRing);

  const flame = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.74, 3.0, 14), flameMat);
  flame.rotation.x = Math.PI / 2;
  flame.position.z = 2.15;
  g.add(flame);

  const core = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.38, 1.65, 12), coreFlameMat);
  core.rotation.x = Math.PI / 2;
  core.position.z = 1.48;
  g.add(core);

  return { group: g, flame };
}

export function buildAircraftRig(
  cfg: AircraftBuildConfig,
  textures: AircraftTextures,
  isSoftwareGl: boolean
): AircraftRig {
  const root = new THREE.Group();
  const ailerons: THREE.Object3D[] = [];
  const propellers: THREE.Object3D[] = [];
  const afterburners: THREE.Mesh[] = [];
  const muzzleFlashes: THREE.Mesh[] = [];
  const missileMeshes: THREE.Object3D[] = [];
  const gunMuzzles: THREE.Object3D[] = [];

  const isProp = cfg.silhouette === 'prop_single' || cfg.silhouette === 'prop_twin';
  const isStealthSkin =
    cfg.silhouette === 'stealth_diamond' ||
    cfg.silhouette === 'quad_heavy' ||
    cfg.silhouette === 'hyper_stealth';
  const isEliteGold = cfg.silhouette === 'hyper_stealth';

  // Crisp bespoke aviation PBR skin texture with panel seams, flush rivets & livery stripes!
  const livery = getAviationLiveryTextures(
    cfg.hullColor,
    cfg.secondaryColor,
    cfg.accentColor,
    isStealthSkin
  );

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: isEliteGold && textures.stealthCarbon ? textures.stealthCarbon : livery.albedo,
    bumpMap: livery.bump,
    bumpScale: 0.032,
    metalness: isStealthSkin ? 0.68 : 0.58,
    roughness: isStealthSkin ? 0.24 : 0.3,
  });
  if (isEliteGold && textures.stealthCarbon) {
    hullMat.color.setHex(0xfce7b2);
  }

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: cfg.secondaryColor,
    bumpMap: livery.bump,
    bumpScale: 0.025,
    metalness: 0.72,
    roughness: 0.28,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: cfg.accentColor,
    metalness: 0.78,
    roughness: 0.22,
    emissive: 0x000000,
    emissiveIntensity: 0,
  });

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x7c8ca0,
    bumpMap: livery.bump,
    bumpScale: 0.02,
    metalness: 0.88,
    roughness: 0.22,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    // Keep engine housings and structural panels readable under cool space lighting;
    // near-black metal was swallowing the aircraft silhouette.
    color: 0x27364b,
    metalness: 0.78,
    roughness: 0.3,
    emissive: 0x0b1626,
    emissiveIntensity: 0.16,
  });

  const canopyMat = isSoftwareGl
    ? new THREE.MeshStandardMaterial({
        color: cfg.canopyColor,
        metalness: 0.9,
        roughness: 0.08,
        transparent: true,
        opacity: 0.74,
      })
    : new THREE.MeshPhysicalMaterial({
        color: cfg.canopyColor,
        metalness: 0.22,
        roughness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        transparent: true,
        opacity: 0.68,
        reflectivity: 0.98,
      });

  const flameMat = new THREE.MeshBasicMaterial({
    color: cfg.flameColor,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const coreFlameMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // 1. Sleek Multi-Section Sculpted Fuselage (28 smooth segments, nose at -Z, tail at +Z)
  const noseLength =
    cfg.silhouette === 'supersonic_needle' || cfg.silhouette === 'hyper_stealth'
      ? 4.95
      : isProp
      ? 3.45
      : 4.45;
  const lathePts = [
    new THREE.Vector2(0.01, -noseLength),
    new THREE.Vector2(0.16, -noseLength * 0.86),
    new THREE.Vector2(0.38, -noseLength * 0.62),
    new THREE.Vector2(0.58, -noseLength * 0.34),
    new THREE.Vector2(0.72, -0.55),
    new THREE.Vector2(0.76, 0.45),
    new THREE.Vector2(0.68, 1.75),
    new THREE.Vector2(0.52, 2.85),
    new THREE.Vector2(isProp ? 0.14 : 0.36, 3.65),
    new THREE.Vector2(0.04, isProp ? 4.05 : 3.85),
  ];
  const fuselageGeo = new THREE.LatheGeometry(lathePts, 28);
  fuselageGeo.rotateX(Math.PI / 2);
  const fuselage = new THREE.Mesh(fuselageGeo, hullMat);
  fuselage.scale.set(1.06, isProp ? 0.9 : 0.66, 1.0);
  root.add(fuselage);

  // Sleek aerodynamic radome tip + pitot probe
  const radome = new THREE.Mesh(
    new THREE.ConeGeometry(0.2, 0.96, 20),
    isProp ? accentMat : darkMetalMat
  );
  radome.rotation.x = -Math.PI / 2;
  radome.position.set(0, 0, -noseLength - 0.14);
  root.add(radome);

  if (!isProp) {
    const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.022, 0.78, 8), titaniumMat);
    pitot.rotation.x = Math.PI / 2;
    pitot.position.set(0, 0, -noseLength - 0.88);
    root.add(pitot);
  }

  // Sculpted Tapered Dorsal Avionics Spine (replaces blocky rectangular box!)
  const spineGeo = new THREE.CylinderGeometry(0.16, 0.28, 3.55, 14);
  spineGeo.rotateX(Math.PI / 2);
  const spine = new THREE.Mesh(spineGeo, secondaryMat);
  spine.scale.set(1.2, 0.62, 1.0);
  spine.position.set(0, 0.38, 1.05);
  root.add(spine);

  const spineTrim = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 2.55), accentMat);
  spineTrim.position.set(0, 0.51, 0.95);
  root.add(spineTrim);

  // Blended LERX Chines (F-18 / Su-57 / F-22 smooth fuselage-wing blend!)
  if (!isProp) {
    const lerxShape = makeWingShape([
      [0.42, -2.85],
      [1.38, -0.82],
      [1.26, 0.65],
      [0.42, 0.72],
    ]);
    const lerxGeo = new THREE.ExtrudeGeometry(lerxShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.035,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    normalizePlanarUvs(lerxGeo, 0.3);
    lerxGeo.rotateX(Math.PI / 2);
    const lerxR = new THREE.Mesh(lerxGeo, hullMat);
    lerxR.position.set(0, 0.04, 0);
    const lerxL = lerxR.clone();
    lerxL.scale.x = -1;
    root.add(lerxR, lerxL);
  }

  // 2. Smooth Tinted Bubble Canopy + Visible Pilot Helmet & HUD Combiner
  const canopyGroup = new THREE.Group();
  const canopyGeo = new THREE.SphereGeometry(0.49, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55);
  const canopy = new THREE.Mesh(canopyGeo, canopyMat);
  canopy.scale.set(0.84, 0.76, 2.52);
  canopy.position.set(0, 0.34, -0.72);
  canopyGroup.add(canopy);

  const frontBow = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.022, 10, 22, Math.PI), darkMetalMat);
  frontBow.position.set(0, 0.34, -1.16);
  frontBow.scale.set(1.0, 0.84, 1.0);
  frontBow.rotation.x = -0.26;
  canopyGroup.add(frontBow);

  const midBow = new THREE.Mesh(new THREE.TorusGeometry(0.385, 0.024, 10, 22, Math.PI), darkMetalMat);
  midBow.position.set(0, 0.34, -0.4);
  midBow.scale.set(1.02, 0.88, 1.0);
  canopyGroup.add(midBow);

  const cockpitTub = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.2, 1.55), darkMetalMat);
  cockpitTub.position.set(0, 0.32, -0.68);
  canopyGroup.add(cockpitTub);

  const pilotHelmet = new THREE.Mesh(
    new THREE.SphereGeometry(0.125, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.45, roughness: 0.2 })
  );
  pilotHelmet.position.set(0, 0.5, -0.56);
  canopyGroup.add(pilotHelmet);

  const helmetVisor = new THREE.Mesh(
    new THREE.SphereGeometry(0.108, 12, 10, 0, Math.PI, 0, Math.PI * 0.65),
    new THREE.MeshStandardMaterial({ color: 0xffb800, metalness: 0.92, roughness: 0.08 })
  );
  helmetVisor.position.set(0, 0.5, -0.61);
  helmetVisor.rotation.y = Math.PI;
  canopyGroup.add(helmetVisor);

  root.add(canopyGroup);

  // 1st-Person Interior Fighter Cockpit Frame (toggled via [V])
  const cockpitFrame = new THREE.Group();
  const dashMat = new THREE.MeshStandardMaterial({
    color: 0x0d121c,
    metalness: 0.55,
    roughness: 0.5,
  });
  const dashBody = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.11, 0.46), dashMat);
  dashBody.position.set(0, 0.56, -1.24);
  dashBody.rotation.x = 0.08;
  cockpitFrame.add(dashBody);

  const hudGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.16),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  hudGlass.position.set(0, 0.77, -1.22);
  hudGlass.rotation.x = -0.18;
  cockpitFrame.add(hudGlass);

  const canopyArch = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.022, 10, 28, Math.PI),
    darkMetalMat
  );
  canopyArch.position.set(0, 0.62, -1.06);
  canopyArch.rotation.x = -0.14;
  cockpitFrame.add(canopyArch);

  cockpitFrame.visible = false;
  root.add(cockpitFrame);

  const cockpitAnchor = new THREE.Object3D();
  cockpitAnchor.position.set(0, 0.94, -0.32);
  root.add(cockpitAnchor);

  // Sculpted Angled Supersonic Engine Intakes (replaces crude rectangles!)
  if (!isProp) {
    const intakeProfile = makeWingShape([
      [0.42, -1.35],
      [1.04, -1.08],
      [0.98, 2.05],
      [0.42, 2.25],
    ]);
    const intakeGeo = new THREE.ExtrudeGeometry(intakeProfile, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    normalizePlanarUvs(intakeGeo, 0.3);
    intakeGeo.rotateX(Math.PI / 2);

    const intakeR = new THREE.Mesh(intakeGeo, secondaryMat);
    intakeR.position.set(0, 0.08, 0);
    const intakeL = intakeR.clone();
    intakeL.scale.x = -1;
    root.add(intakeR, intakeL);

    for (const side of [-1, 1]) {
      const duct = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.14), darkMetalMat);
      duct.position.set(side * 0.72, -0.1, -1.26);
      duct.rotation.y = side * -0.24;
      root.add(duct);

      const lip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.16), accentMat);
      lip.position.set(side * 0.72, 0.06, -1.24);
      lip.rotation.y = side * -0.24;
      root.add(lip);
    }
  } else {
    // Authentic piston engine cowling exhaust stacks
    for (const side of [-1, 1]) {
      for (let e = 0; e < 4; e++) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.046, 0.24, 8), darkMetalMat);
        pipe.rotation.z = side * 1.15;
        pipe.position.set(side * 0.56, 0.04, -1.48 - e * 0.28);
        root.add(pipe);
      }
    }
  }

  // 3. Sleek Contoured Swept Wings with Chamfered Airfoil Bevels
  let wingCoords: [number, number][];
  let spanHalf = 4.3;

  switch (cfg.silhouette) {
    case 'prop_single':
      wingCoords = [
        [0.42, -0.95],
        [4.28, -0.52],
        [4.15, 0.22],
        [0.42, 0.78],
      ];
      spanHalf = 4.28;
      break;
    case 'prop_twin':
      wingCoords = [
        [0.44, -1.08],
        [4.58, -0.66],
        [4.45, 0.22],
        [0.44, 0.84],
      ];
      spanHalf = 4.58;
      break;
    case 'forward_swept':
      wingCoords = [
        [0.48, -0.1],
        [4.48, -1.68],
        [4.12, -0.76],
        [0.48, 1.38],
      ];
      spanHalf = 4.48;
      break;
    case 'delta_canard':
      wingCoords = [
        [0.5, -1.72],
        [4.25, 1.48],
        [3.92, 1.98],
        [0.5, 2.08],
      ];
      spanHalf = 4.25;
      break;
    case 'stealth_diamond':
      wingCoords = [
        [0.52, -1.55],
        [4.48, 0.62],
        [3.58, 1.88],
        [0.52, 2.15],
      ];
      spanHalf = 4.48;
      break;
    case 'supersonic_needle':
      wingCoords = [
        [0.46, -1.05],
        [3.78, 1.25],
        [3.42, 1.9],
        [0.46, 2.25],
      ];
      spanHalf = 3.78;
      break;
    case 'quad_heavy':
      wingCoords = [
        [0.54, -1.15],
        [4.72, 0.45],
        [4.42, 1.38],
        [0.54, 1.75],
      ];
      spanHalf = 4.72;
      break;
    case 'hyper_stealth':
      wingCoords = [
        [0.55, -2.08],
        [4.88, 0.95],
        [3.82, 2.22],
        [0.55, 2.45],
      ];
      spanHalf = 4.88;
      break;
    default:
      wingCoords = [
        [0.48, -1.2],
        [4.32, 0.46],
        [4.04, 1.3],
        [0.48, 1.25],
      ];
      spanHalf = 4.32;
      break;
  }

  const wingGeo = new THREE.ExtrudeGeometry(makeWingShape(wingCoords), {
    depth: 0.085,
    bevelEnabled: true,
    bevelThickness: 0.042,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  normalizePlanarUvs(wingGeo, 0.22);
  wingGeo.rotateX(Math.PI / 2);

  const rightWing = new THREE.Mesh(wingGeo, hullMat);
  rightWing.position.set(0, 0.04, 0);
  const leftWing = rightWing.clone();
  leftWing.scale.x = -1;
  root.add(rightWing, leftWing);

  // Rival aircraft use this shared silhouette builder. Give them the same
  // articulated trailing-edge surfaces as the player's selected aircraft.
  const aileronX = spanHalf * 0.72;
  const rootTrailing = wingCoords[3][1];
  const tipTrailing = wingCoords[2][1];
  const rootLeadingX = wingCoords[0][0];
  const tipTrailingX = wingCoords[2][0];
  const spanT = THREE.MathUtils.clamp(
    (aileronX - rootLeadingX) / Math.max(0.001, tipTrailingX - rootLeadingX),
    0,
    1
  );
  const aileronTrailingZ = rootTrailing + (tipTrailing - rootTrailing) * spanT;
  for (const side of [-1, 1]) {
    const pivot = createAileronPivot(0.96, 0.42, hullMat);
    pivot.position.set(side * aileronX, 0.04, aileronTrailingZ - 0.42);
    root.add(pivot);
    ailerons.push(pivot);
  }

  // Wingtip rails, winglets & squadron stripes
  const tipZ = cfg.silhouette === 'forward_swept' ? -1.15 : isProp ? -0.15 : 0.95;
  for (const side of [-1, 1]) {
    if (cfg.silhouette === 'prop_single') {
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.96), accentMat);
      band.position.set(side * 2.82, 0.04, -0.12);
      root.add(band);
    } else if (cfg.silhouette === 'prop_twin') {
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.15, 4.95, 16), hullMat);
      boom.rotation.x = Math.PI / 2;
      boom.position.set(side * 1.9, -0.02, 1.45);
      root.add(boom);

      const stripeBand = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.92), accentMat);
      stripeBand.position.set(side * 2.78, 0.04, -0.18);
      root.add(stripeBand);
    } else {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.09, 1.62), titaniumMat);
      rail.position.set(side * (spanHalf - 0.02), 0.02, tipZ);
      root.add(rail);

      if (cfg.silhouette === 'forward_swept' || cfg.silhouette === 'hyper_stealth') {
        const trimBar = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.048, 0.13), accentMat);
        trimBar.position.set(
          side * 2.4,
          0.1,
          cfg.silhouette === 'forward_swept' ? -0.82 : -0.42
        );
        trimBar.rotation.y = side * (cfg.silhouette === 'forward_swept' ? -0.36 : 0.56);
        root.add(trimBar);
      }
    }
  }

  // Forward Canards on delta-canard, forward-swept & apex stealth jets
  if (
    cfg.silhouette === 'delta_canard' ||
    cfg.silhouette === 'forward_swept' ||
    cfg.silhouette === 'hyper_stealth'
  ) {
    const canardGeo = new THREE.ExtrudeGeometry(
      makeWingShape([
        [0.45, -2.58],
        [1.76, -1.94],
        [1.56, -1.52],
        [0.45, -1.68],
      ]),
      { depth: 0.055, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.025, bevelSegments: 2 }
    );
    normalizePlanarUvs(canardGeo, 0.36);
    canardGeo.rotateX(Math.PI / 2);
    const cr = new THREE.Mesh(canardGeo, accentMat);
    cr.position.set(0, 0.12, 0);
    const cl = cr.clone();
    cl.scale.x = -1;
    root.add(cr, cl);
  }

  // 4. Horizontal Elevators + Canted Twin / Single Vertical Stabilizers
  if (cfg.silhouette === 'prop_twin') {
    const crossTail = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.11, 0.82), hullMat);
    crossTail.position.set(0, 0.06, 3.68);
    root.add(crossTail);

    const boomFinGeo = new THREE.ExtrudeGeometry(
      makeWingShape([
        [2.6, -0.35],
        [3.95, -0.35],
        [3.92, 1.25],
        [3.15, 1.25],
      ]),
      { depth: 0.075, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }
    );
    normalizePlanarUvs(boomFinGeo, 0.35);
    boomFinGeo.rotateY(-Math.PI / 2);
    for (const side of [-1, 1]) {
      const bf = new THREE.Mesh(boomFinGeo, hullMat);
      bf.position.set(side * 1.9, 0.05, 0);
      root.add(bf);
    }
  } else {
    if (cfg.silhouette !== 'delta_canard') {
      const hTailGeo = new THREE.ExtrudeGeometry(
        makeWingShape([
          [0.34, 2.42],
          [2.08, 3.12],
          [1.82, 3.68],
          [0.34, 3.45],
        ]),
        { depth: 0.07, bevelEnabled: true, bevelThickness: 0.024, bevelSize: 0.028, bevelSegments: 2 }
      );
      normalizePlanarUvs(hTailGeo, 0.32);
      hTailGeo.rotateX(Math.PI / 2);
      const hR = new THREE.Mesh(hTailGeo, secondaryMat);
      hR.position.set(0, 0.04, 0);
      const hL = hR.clone();
      hL.scale.x = -1;
      root.add(hR, hL);
    }

    const vTailGeo = new THREE.ExtrudeGeometry(
      makeWingShape([
        [2.05, 0.18],
        [3.52, 0.18],
        [3.82, 1.82],
        [3.04, 1.82],
      ]),
      { depth: 0.072, bevelEnabled: true, bevelThickness: 0.024, bevelSize: 0.028, bevelSegments: 2 }
    );
    normalizePlanarUvs(vTailGeo, 0.32);
    vTailGeo.rotateY(-Math.PI / 2);

    const twinTail =
      cfg.silhouette === 'swept_twin' ||
      cfg.silhouette === 'twin_boom' ||
      cfg.silhouette === 'stealth_diamond' ||
      cfg.silhouette === 'quad_heavy' ||
      cfg.silhouette === 'hyper_stealth' ||
      cfg.silhouette === 'forward_swept';

    if (twinTail) {
      const cant =
        cfg.silhouette === 'stealth_diamond' || cfg.silhouette === 'hyper_stealth' ? 0.44 : 0.25;
      for (const side of [-1, 1]) {
        const vt = new THREE.Mesh(vTailGeo, hullMat);
        vt.position.set(side * 0.64, 0.14, 0);
        vt.rotation.z = side * -cant;
        root.add(vt);

        if (isEliteGold) {
          const tipCap = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, 0.8), accentMat);
          tipCap.position.set(
            side * (0.64 + Math.sin(cant) * 1.6),
            0.14 + Math.cos(cant) * 1.65,
            3.38
          );
          tipCap.rotation.z = side * -cant;
          root.add(tipCap);
        }

        const vFin = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.4, 0.92), darkMetalMat);
        vFin.position.set(side * 0.56, -0.32, 2.72);
        vFin.rotation.z = side * 0.25;
        root.add(vFin);
      }
    } else {
      const vt = new THREE.Mesh(vTailGeo, cfg.silhouette === 'prop_single' ? hullMat : accentMat);
      vt.position.set(0.036, 0.16, 0);
      root.add(vt);
    }
  }

  // 5. Authentic Propellers (NO ugly tail jet flame on WWII single-prop!) OR Twin/Single Jet Nozzles
  if (cfg.silhouette === 'prop_single') {
    const prop = createPropellerHub(accentMat, darkMetalMat);
    prop.position.set(0, 0, -noseLength - 0.18);
    root.add(prop);
    propellers.push(prop);
  } else if (cfg.silhouette === 'prop_twin') {
    for (const side of [-1, 1]) {
      const nacelle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 2.35, 16), secondaryMat);
      nacelle.rotation.x = Math.PI / 2;
      nacelle.position.set(side * 1.9, -0.08, -0.65);
      root.add(nacelle);

      const prop = createPropellerHub(accentMat, darkMetalMat);
      prop.position.set(side * 1.9, -0.08, -1.9);
      prop.scale.setScalar(0.84);
      root.add(prop);
      propellers.push(prop);
    }
  } else {
    const twinEngine = cfg.silhouette !== 'supersonic_needle';
    const xs =
      cfg.silhouette === 'quad_heavy'
        ? [-0.72, -0.26, 0.26, 0.72]
        : twinEngine
        ? [-0.46, 0.46]
        : [0];
    for (const nx of xs) {
      const nozzle = createExhaustNozzle(
        nx,
        -0.02,
        3.32,
        twinEngine ? 0.34 : 0.44,
        darkMetalMat,
        titaniumMat,
        flameMat,
        coreFlameMat,
        cfg.flameColor
      );
      root.add(nozzle.group);
      afterburners.push(nozzle.flame);
    }
  }

  // 6. Aerodynamic Underwing Flap Actuator Canoes
  const flapCanoeGeo = new THREE.CapsuleGeometry(0.05, 0.76, 4, 8);
  flapCanoeGeo.rotateX(Math.PI / 2);
  for (const fx of [-2.15, 2.15, -3.15, 3.15]) {
    if (Math.abs(fx) < spanHalf - 0.35) {
      const canoe = new THREE.Mesh(flapCanoeGeo, titaniumMat);
      canoe.position.set(fx, -0.08, 0.72);
      root.add(canoe);
    }
  }

  // 7. Visible Underwing & Conformal Homing Missiles (0..10)
  const hardpointCoords: [number, number, number][] = [
    [-1.65, -0.34, 0.05],
    [1.65, -0.34, 0.05],
    [-2.25, -0.34, 0.22],
    [2.25, -0.34, 0.22],
    [-2.85, -0.34, 0.4],
    [2.85, -0.34, 0.4],
    [-3.45, -0.34, 0.62],
    [3.45, -0.34, 0.62],
    [-0.55, -0.58, 0.28],
    [0.55, -0.58, 0.28],
  ];
  const visibleCount = Math.min(10, Math.max(0, cfg.missileCount));
  for (let i = 0; i < visibleCount; i++) {
    const [hx, hy, hz] = hardpointCoords[i];
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, 0.92), titaniumMat);
    pylon.position.set(hx, hy + 0.18, hz + 0.05);
    root.add(pylon);

    const missile = createMountedMissile(cfg.accentColor);
    missile.position.set(hx, hy, hz);
    root.add(missile);
    missileMeshes.push(missile);
  }

  // 8. Wingtip Contrail Anchors + Red/Green Nav Strobes
  const strobeTipZ = cfg.silhouette === 'forward_swept' ? -0.95 : isProp ? -0.15 : 1.05;
  const wingtipLeft = new THREE.Object3D();
  wingtipLeft.position.set(-spanHalf, 0.1, strobeTipZ);
  root.add(wingtipLeft);

  const wingtipRight = new THREE.Object3D();
  wingtipRight.position.set(spanHalf, 0.1, strobeTipZ);
  root.add(wingtipRight);

  const strobeGeo = new THREE.SphereGeometry(0.052, 8, 8);
  const strobeLightLeft = new THREE.Mesh(
    strobeGeo,
    new THREE.MeshBasicMaterial({ color: 0xff2d55 })
  );
  strobeLightLeft.position.set(-spanHalf, 0.05, strobeTipZ);
  root.add(strobeLightLeft);

  const strobeLightRight = new THREE.Mesh(
    strobeGeo,
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  strobeLightRight.position.set(spanHalf, 0.05, strobeTipZ);
  root.add(strobeLightRight);

  return {
    root,
    canopyMesh: canopyGroup,
    cockpitFrame,
    cockpitAnchor,
    propellers,
    afterburners,
    muzzleFlashes,
    missileMeshes,
    gunMuzzles,
    wingtipLeft,
    wingtipRight,
    strobeLightLeft,
    strobeLightRight,
    ailerons,
  };
}

export function buildPlaneFromDef(
  def: PlaneDef,
  visibleMissiles: number,
  _textures: AircraftTextures,
  isSoftwareGl: boolean
): AircraftRig {
  void buildModernJetRig;
  if (typeof window !== 'undefined' && UPLOADED_GLB_PLANE_IDS.has(def.id)) {
    return buildStarshipGlbRig(def, visibleMissiles);
  }
  return buildSpacecraftFleetRig(def, visibleMissiles, isSoftwareGl);
}
