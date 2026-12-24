import * as THREE from 'three';
import { getPlaneById } from './airCatalog';
import { AircraftRig, AircraftTextures, buildPlaneFromDef } from './aircraftBuilder';
import {
  computeAirshowCameraShot,
  PodiumEntry,
  PodiumRank,
  PodiumSlotLayout,
  sampleAirshowJetPose,
} from './podiumCeremony';

interface FlyingRankVisual {
  entry: PodiumEntry;
  group: THREE.Group;
  rig: AircraftRig;
  markerGroup: THREE.Group;
  numeralMesh: THREE.Mesh;
  wingRibbons: Array<{
    mesh: THREE.Mesh;
    positions: Float32Array;
    geo: THREE.BufferGeometry;
    side: -1 | 1;
  }>;
  phase: number;
}

interface FireworkSpark {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  baseScale: number;
  drag: number;
  gravity: number;
  isWillow: boolean;
}

interface FireworkBurst {
  group: THREE.Group;
  sparks: FireworkSpark[];
  tailSparks: THREE.Mesh[];
  flashRing: THREE.Mesh;
  comet: THREE.Mesh;
  origin: THREE.Vector3;
  target: THREE.Vector3;
  stage: 'launch' | 'burst' | 'idle';
  age: number;
  launchDuration: number;
  burstDuration: number;
  cooldown: number;
  colorHex: number;
  innerColorHex: number;
}

interface AirshowDemoUnit {
  slot: number;
  root: THREE.Group;
  afterburner: THREE.Mesh;
  ribbonMesh: THREE.Mesh;
  ribbonPositions: Float32Array;
  ribbonGeo: THREE.BufferGeometry;
}

interface FlightSpeedStreak {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  z: number;
  speed: number;
}

const FIREWORK_PALETTE = [
  0xffd000, // vivid festival gold
  0xff2e63, // vibrant celebration crimson-rose
  0x00d4ff, // electric sky cyan
  0x22e58b, // bright emerald neon
  0xff6b2b, // vivid firework tangerine
  0xd946ef, // bright festival magenta
  0xfff3b0, // warm starlight gold-white
];

// 5-jet Airshow Festival smoke colors
const AIRSHOW_SMOKE_COLORS = [
  0xffffff, // Center Leader: crisp airshow white
  0xff2e63, // Inner Left: vibrant festival crimson
  0x00d4ff, // Inner Right: electric sky cyan
  0xffd000, // Outer Left: championship gold
  0xff6b2b, // Outer Right: bold airshow orange
];

const SMOKE_SEGMENTS = 36;
const WING_TRAIL_SEGMENTS = 24;
const PASS_DURATION_SEC = 3.5;
const PASS_INTERVAL_SEC = 4.2;

const _sparkUp = new THREE.Vector3(0, 1, 0);
const _sparkDir = new THREE.Vector3();
const _podiumCamPos = new THREE.Vector3();
const _podiumLookAt = new THREE.Vector3();
const _jetForward = new THREE.Vector3();
const _jetLookTarget = new THREE.Vector3();
const _trailP0 = new THREE.Vector3();
const _trailP1 = new THREE.Vector3();
const _trailTan = new THREE.Vector3();
const _trailToCam = new THREE.Vector3();
const _trailSide = new THREE.Vector3();

/**
 * Crisp beveled 3D extruded vector numeral geometry ('1', '2', '3') —
 * pure virtual levitating place numerals with zero solid platform underneath!
 */
function createExtrudedDigitGeometry(rank: PodiumRank): THREE.BufferGeometry {
  const s = new THREE.Shape();

  if (rank === 1) {
    s.moveTo(-0.56, -1.15);
    s.lineTo(0.62, -1.15);
    s.lineTo(0.62, -0.74);
    s.lineTo(0.24, -0.74);
    s.lineTo(0.24, 1.18);
    s.lineTo(-0.18, 1.18);
    s.lineTo(-0.68, 0.72);
    s.lineTo(-0.44, 0.36);
    s.lineTo(-0.16, 0.62);
    s.lineTo(-0.16, -0.74);
    s.lineTo(-0.56, -0.74);
    s.closePath();
  } else if (rank === 2) {
    s.moveTo(-0.74, -1.15);
    s.lineTo(0.76, -1.15);
    s.lineTo(0.76, -0.74);
    s.lineTo(-0.12, -0.74);
    s.lineTo(0.58, 0.04);
    s.quadraticCurveTo(0.78, 0.3, 0.78, 0.62);
    s.quadraticCurveTo(0.78, 1.18, 0.04, 1.18);
    s.quadraticCurveTo(-0.62, 1.18, -0.76, 0.62);
    s.lineTo(-0.34, 0.48);
    s.quadraticCurveTo(-0.24, 0.78, 0.04, 0.78);
    s.quadraticCurveTo(0.34, 0.78, 0.34, 0.52);
    s.quadraticCurveTo(0.34, 0.32, 0.16, 0.12);
    s.lineTo(-0.74, -0.82);
    s.closePath();
  } else {
    s.moveTo(-0.72, -0.72);
    s.quadraticCurveTo(-0.54, -1.18, 0.06, -1.18);
    s.quadraticCurveTo(0.78, -1.18, 0.78, -0.5);
    s.quadraticCurveTo(0.78, -0.1, 0.42, 0.04);
    s.quadraticCurveTo(0.74, 0.2, 0.74, 0.58);
    s.quadraticCurveTo(0.74, 1.18, 0.04, 1.18);
    s.quadraticCurveTo(-0.54, 1.18, -0.72, 0.74);
    s.lineTo(-0.32, 0.58);
    s.quadraticCurveTo(-0.22, 0.8, 0.04, 0.8);
    s.quadraticCurveTo(0.32, 0.8, 0.32, 0.54);
    s.quadraticCurveTo(0.32, 0.26, -0.02, 0.24);
    s.lineTo(-0.24, 0.24);
    s.lineTo(-0.24, -0.14);
    s.lineTo(0.0, -0.14);
    s.quadraticCurveTo(0.36, -0.14, 0.36, -0.48);
    s.quadraticCurveTo(0.36, -0.78, 0.04, -0.78);
    s.quadraticCurveTo(-0.24, -0.78, -0.34, -0.54);
    s.closePath();
  }

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 10,
  });
  geo.center();
  return geo;
}

function createNameplateTexture(
  rank: PodiumRank,
  callsign: string,
  isPlayer: boolean,
  accentCss: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  ctx.clearRect(0, 0, c.width, c.height);

  ctx.beginPath();
  ctx.moveTo(28, 12);
  ctx.lineTo(484, 12);
  ctx.lineTo(500, 32);
  ctx.lineTo(484, 116);
  ctx.lineTo(28, 116);
  ctx.lineTo(12, 96);
  ctx.closePath();
  ctx.fillStyle = isPlayer ? 'rgba(34, 24, 6, 0.94)' : 'rgba(12, 17, 28, 0.88)';
  ctx.fill();

  ctx.lineWidth = isPlayer ? 5 : 3;
  ctx.strokeStyle = isPlayer ? '#fde047' : accentCss;
  ctx.stroke();

  ctx.font = '800 50px "Chakra Petch", "Rajdhani", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isPlayer ? '#fef08a' : '#f1f5f9';
  const label = isPlayer ? `★ ${callsign.toUpperCase()} ★` : `#${rank}  ${callsign.toUpperCase()}`;
  ctx.fillText(label, c.width / 2, c.height / 2 + 2);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural soft-feathered aerobatic festival smoke ribbon texture.
 */
function createSmokeRibbonTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, c.width, c.height);

  for (let i = 0; i < 42; i++) {
    const u = i / 41;
    const x = u * 246 + 5;
    const y = 32 + Math.sin(i * 1.9) * 3.5;
    const r = 14 + u * 16;
    const alpha = Math.pow(1 - u, 1.15) * (u < 0.06 ? u / 0.06 : 1) * 0.44;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
    grad.addColorStop(0, `rgba(255, 255, 255, ${alpha.toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(255, 255, 255, ${(alpha * 0.65).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAirshowDemoJet(accentHex: number): { root: THREE.Group; afterburner: THREE.Mesh } {
  const root = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    metalness: 0.55,
    roughness: 0.28,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.25,
    metalness: 0.4,
    roughness: 0.32,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.9,
    roughness: 0.12,
  });

  const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.38, 4.4, 8), bodyMat);
  fuselage.rotation.x = Math.PI / 2;
  fuselage.position.z = 0.25;
  root.add(fuselage);

  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 2.5), accentMat);
  spine.position.set(0, 0.14, -0.35);
  root.add(spine);

  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 1.05);
  wingShape.lineTo(2.45, -1.15);
  wingShape.lineTo(2.45, -1.55);
  wingShape.lineTo(0.35, -1.45);
  wingShape.lineTo(-0.35, -1.45);
  wingShape.lineTo(-2.45, -1.55);
  wingShape.lineTo(-2.45, -1.15);
  wingShape.closePath();
  const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.08, bevelEnabled: false });
  wingGeo.rotateX(Math.PI / 2);
  const wings = new THREE.Mesh(wingGeo, bodyMat);
  wings.position.set(0, 0.02, -0.15);
  root.add(wings);

  for (const side of [-1, 1]) {
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.72), accentMat);
    tip.position.set(side * 2.1, 0.0, -1.25);
    root.add(tip);
  }

  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.95), accentMat);
    fin.position.set(side * 0.42, 0.45, -1.35);
    fin.rotation.z = side * -0.26;
    root.add(fin);
  }

  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), canopyMat);
  canopy.scale.set(0.85, 0.72, 2.2);
  canopy.position.set(0, 0.24, 0.55);
  root.add(canopy);

  const afterburner = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 1.35, 8),
    new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  afterburner.rotation.x = -Math.PI / 2;
  afterburner.position.set(0, 0, -2.45);
  root.add(afterburner);

  root.scale.setScalar(0.88);
  return { root, afterburner };
}

function createRibbonGeometry(segmentCount: number): { geo: THREE.BufferGeometry; positions: Float32Array } {
  const vertCount = segmentCount * 2;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  for (let i = 0; i < segmentCount; i++) {
    const u = i / (segmentCount - 1);
    uvs[i * 4 + 0] = u;
    uvs[i * 4 + 1] = 0;
    uvs[i * 4 + 2] = u;
    uvs[i * 4 + 3] = 1;
    if (i < segmentCount - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return { geo, positions };
}

/**
 * Dedicated AAA high-contrast stratospheric twilight celebration sky dome texture.
 * Deep calm royal-indigo/sapphire behind the flying formation ensures every jet,
 * metallic 1-2-3 numeral, colored smoke ribbon, and firework pops with maximum clarity.
 */
function createVictorySkyDomeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0.0, '#04091a'); // deep stratospheric zenith
  grad.addColorStop(0.28, '#0b1838'); // royal twilight indigo
  grad.addColorStop(0.46, '#152b59'); // calm deep sapphire right behind the jets
  grad.addColorStop(0.56, '#2a3768'); // subtle violet transition
  grad.addColorStop(0.62, '#6d3b5c'); // warm celebratory sunset ribbon
  grad.addColorStop(0.67, '#b86246'); // distant golden-amber horizon gleam
  grad.addColorStop(0.73, '#1a2342'); // deep dusk cloud shadow
  grad.addColorStop(1.0, '#070d1e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, c.width, c.height);

  // Subtle high-altitude twinkling stars in the upper zenith (never cluttered)
  for (let i = 0; i < 95; i++) {
    const x = ((i * 73.13) % 1) * c.width;
    const y = ((i * 41.77) % 1) * (c.height * 0.38);
    const r = (i % 5 === 0) ? 1.5 : 0.9;
    const alpha = 0.25 + ((i * 19.3) % 1) * 0.55;
    ctx.fillStyle = `rgba(226, 240, 255, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft wide sunset halo glow along horizon center
  const sunGlow = ctx.createRadialGradient(c.width * 0.5, c.height * 0.65, 8, c.width * 0.5, c.height * 0.65, 170);
  sunGlow.addColorStop(0, 'rgba(255, 196, 118, 0.42)');
  sunGlow.addColorStop(0.5, 'rgba(232, 115, 92, 0.16)');
  sunGlow.addColorStop(1, 'rgba(20, 32, 68, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, c.width, c.height);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Low-contrast silky twilight cloud sea texture scrolling rapidly underneath the flying jets
 * to convey blazing supersonic speed without ever competing with the foreground aircraft.
 */
function createCloudSeaTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = '#0e1936';
  ctx.fillRect(0, 0, 256, 256);

  // Soft seamless wrapped cloud banks (drawn with wrap-around offsets)
  for (let i = 0; i < 34; i++) {
    const cx = ((i * 89.3) % 1) * 256;
    const cy = ((i * 53.7) % 1) * 256;
    const r = 28 + (i % 5) * 12;
    const warm = i % 4 === 0;
    const col = warm ? 'rgba(92, 74, 118, 0.24)' : 'rgba(56, 92, 156, 0.28)';
    for (const ox of [-256, 0, 256]) {
      for (const oy of [-256, 0, 256]) {
        const x = cx + ox;
        const y = cy + oy;
        if (x + r < 0 || x - r > 256 || y + r < 0 || y - r > 256) continue;
        const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
        grad.addColorStop(0, col);
        grad.addColorStop(1, 'rgba(14, 25, 54, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex;
}

function createFireworkGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.45)');
  grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.12)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class PodiumCeremonyController {
  public readonly root = new THREE.Group();
  private slots: FlyingRankVisual[] = [];
  private fireworks: FireworkBurst[] = [];
  private demoSquadron: AirshowDemoUnit[] = [];
  private speedStreaks: FlightSpeedStreak[] = [];
  private smokeTexture: THREE.CanvasTexture;
  private cloudSeaTex: THREE.CanvasTexture;
  private fireworkGlowTex: THREE.CanvasTexture;

  private sparkStreakGeo = new THREE.CylinderGeometry(0.085, 0.015, 2.2, 4);
  private innerSparkGeo = new THREE.CylinderGeometry(0.065, 0.015, 1.35, 4);
  private cometGeo = new THREE.SphereGeometry(0.24, 6, 5);
  private tailSparkGeo = new THREE.SphereGeometry(0.14, 5, 4);
  private flashRingGeo = new THREE.PlaneGeometry(3.6, 3.6);

  private elapsed = 0;
  private airshowClock = 0;
  private lastPassIndex = -1;
  private active = false;
  private playerLayout: PodiumSlotLayout | null = null;
  private onFireworkPop?: (pan?: number) => void;
  private onAirshowFlyby?: () => void;

  constructor(onFireworkPop?: (pan?: number) => void, onAirshowFlyby?: () => void) {
    this.onFireworkPop = onFireworkPop;
    this.onAirshowFlyby = onAirshowFlyby;
    this.root.visible = false;
    this.smokeTexture = createSmokeRibbonTexture();
    this.cloudSeaTex = createCloudSeaTexture();
    this.fireworkGlowTex = createFireworkGlowTexture();
    this.initVictoryStageBackdrop();
    this.initFireworkPool();
    this.initAirshowSquadron();
    this.initSpeedStreaks();
  }

  private initVictoryStageBackdrop(): void {
    // 1. Dedicated stratospheric twilight celebration sky dome (zero noisy track geometry!)
    const skyTex = createVictorySkyDomeTexture();
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(240, 28, 18),
      new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        fog: false,
        depthWrite: false,
      })
    );
    skyDome.rotation.y = Math.PI * 0.5; // center soft warm sunset halo cleanly on the horizon behind the flying trio
    this.root.add(skyDome);

    // 2. Smooth low-contrast high-altitude twilight cloud sea rushing rapidly beneath the formation
    const cloudSea = new THREE.Mesh(
      new THREE.PlaneGeometry(420, 420),
      new THREE.MeshBasicMaterial({
        map: this.cloudSeaTex,
        transparent: true,
        opacity: 0.92,
      })
    );
    cloudSea.rotation.x = -Math.PI / 2;
    cloudSea.position.set(0, -14.5, -20);
    this.root.add(cloudSea);

    // 3. Dedicated local hero 3-point key & rim lights so every aircraft & 1-2-3 numeral gleams vividly!
    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.45);
    keyLight.position.set(16, 24, 34);
    this.root.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.05);
    rimLight.position.set(-22, 16, -28);
    this.root.add(rimLight);
  }

  private initFireworkPool(): void {
    const burstCount = 7;
    const outerSparks = 44;
    const innerSparks = 20;
    for (let i = 0; i < burstCount; i++) {
      const group = new THREE.Group();
      const colorHex = FIREWORK_PALETTE[i % FIREWORK_PALETTE.length];
      const innerColorHex = FIREWORK_PALETTE[(i + 3) % FIREWORK_PALETTE.length];
      const outerMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const innerMat = new THREE.MeshBasicMaterial({
        color: innerColorHex,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const sparks: FireworkSpark[] = [];
      for (let s = 0; s < outerSparks + innerSparks; s++) {
        const isInner = s >= outerSparks;
        const mesh = new THREE.Mesh(
          isInner ? this.innerSparkGeo : this.sparkStreakGeo,
          isInner ? innerMat : outerMat
        );
        mesh.visible = false;
        group.add(mesh);
        sparks.push({
          mesh,
          vel: new THREE.Vector3(),
          baseScale: isInner ? 0.72 + (s % 3) * 0.14 : 0.88 + (s % 4) * 0.16,
          drag: isInner ? 1.85 : 1.55,
          gravity: isInner ? 5.2 : 6.6,
          isWillow: i % 2 === 1 && !isInner,
        });
      }

      const tailSparks: THREE.Mesh[] = [];
      const tailMat = new THREE.MeshBasicMaterial({
        color: 0xffdf80,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      for (let t = 0; t < 7; t++) {
        const tm = new THREE.Mesh(this.tailSparkGeo, tailMat);
        tm.visible = false;
        group.add(tm);
        tailSparks.push(tm);
      }

      const flashRing = new THREE.Mesh(
        this.flashRingGeo,
        new THREE.MeshBasicMaterial({
          color: colorHex,
          map: this.fireworkGlowTex,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      flashRing.visible = false;
      group.add(flashRing);

      const comet = new THREE.Mesh(
        this.cometGeo,
        new THREE.MeshBasicMaterial({
          color: 0xfff5c0,
          transparent: true,
          opacity: 0.98,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      comet.visible = false;
      group.add(comet);

      this.root.add(group);
      this.fireworks.push({
        group,
        sparks,
        tailSparks,
        flashRing,
        comet,
        origin: new THREE.Vector3(),
        target: new THREE.Vector3(),
        stage: 'idle',
        age: 0,
        launchDuration: 0.45,
        burstDuration: 2.05,
        cooldown: i * 0.28,
        colorHex,
        innerColorHex,
      });
    }
  }

  private initAirshowSquadron(): void {
    for (let slot = 0; slot < 5; slot++) {
      const colorHex = AIRSHOW_SMOKE_COLORS[slot];
      const { root, afterburner } = createAirshowDemoJet(colorHex);
      root.visible = false;
      this.root.add(root);

      const { geo, positions } = createRibbonGeometry(SMOKE_SEGMENTS);
      const ribbonMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        map: this.smokeTexture,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ribbonMesh = new THREE.Mesh(geo, ribbonMat);
      ribbonMesh.frustumCulled = false;
      ribbonMesh.visible = false;
      this.root.add(ribbonMesh);

      this.demoSquadron.push({
        slot,
        root,
        afterburner,
        ribbonMesh,
        ribbonPositions: positions,
        ribbonGeo: geo,
      });
    }
  }

  /**
   * High-speed slipstream wind streaks whipping past the 3 flying aircraft toward -Z
   * so the formation visibly blasts forward through the sky toward the screen!
   */
  private initSpeedStreaks(): void {
    const streakGeo = new THREE.CylinderGeometry(0.035, 0.035, 9.5, 5);
    streakGeo.rotateX(Math.PI / 2);
    const streakMat = new THREE.MeshBasicMaterial({
      color: 0xe2f1ff,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    for (let i = 0; i < 34; i++) {
      const mesh = new THREE.Mesh(streakGeo, streakMat);
      // Distribute around the flying corridor (keeping center clear enough not to obscure jet noses)
      const angle = (i * 2.39996) % (Math.PI * 2);
      const radius = 8.5 + (i % 7) * 3.8;
      const x = Math.cos(angle) * radius * 1.35;
      const y = 6.5 + Math.sin(angle) * radius * 0.52;
      const z = -42 + ((i * 3.7) % 68);
      mesh.position.set(x, y, z);
      this.root.add(mesh);
      this.speedStreaks.push({
        mesh,
        x,
        y,
        z,
        speed: 78 + (i % 5) * 14,
      });
    }
  }

  public show(
    entries: [PodiumEntry, PodiumEntry, PodiumEntry],
    anchorPos: THREE.Vector3,
    textures: AircraftTextures,
    isSoftwareGl: boolean,
    initialElapsedSec = 0
  ): void {
    this.clearSlots();
    this.elapsed = initialElapsedSec;
    this.airshowClock = 1.75 + initialElapsedSec;
    this.lastPassIndex = Math.floor(this.airshowClock / PASS_INTERVAL_SEC);
    this.active = true;
    this.root.position.copy(anchorPos);
    this.root.visible = true;

    const playerEntry = entries.find((e) => e.isPlayer) ?? entries[0];
    this.playerLayout = playerEntry.layout;

    for (let i = 0; i < entries.length; i++) {
      const entry = entries[i];
      const { layout } = entry;
      const slotGroup = new THREE.Group();
      slotGroup.position.set(layout.x, 0, layout.z);

      // 1. PURE VIRTUAL LEVITATING PLACE NUMERAL ('1', '2', '3') + CALLSIGN PLATE — ZERO SOLID PEDESTAL!
      const markerGroup = new THREE.Group();
      markerGroup.position.set(0, layout.pedestalY, 0.8);

      const digitGeo = createExtrudedDigitGeometry(entry.rank);
      const digitMat = new THREE.MeshStandardMaterial({
        color: layout.accentHex,
        emissive: layout.emissiveHex,
        emissiveIntensity: entry.rank === 1 ? 0.82 : 0.62,
        metalness: 0.92,
        roughness: 0.16,
      });
      const numeralMesh = new THREE.Mesh(digitGeo, digitMat);
      const numScale = entry.rank === 1 ? 1.55 : entry.rank === 2 ? 1.32 : 1.24;
      numeralMesh.scale.setScalar(numScale);
      markerGroup.add(numeralMesh);

      const plateTex = createNameplateTexture(
        entry.rank,
        entry.callsign,
        entry.isPlayer,
        layout.accentCss
      );
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(5.6, 1.38),
        new THREE.MeshBasicMaterial({
          map: plateTex,
          transparent: true,
          depthWrite: false,
        })
      );
      plate.position.set(0, -2.35, 0.25);
      markerGroup.add(plate);

      slotGroup.add(markerGroup);

      // 2. EXACT 3D AIRCRAFT FLYING AT HIGH SPEED STRAIGHT TOWARD THE CAMERA!
      const planeDef = getPlaneById(entry.planeId);
      const rig = buildPlaneFromDef(
        planeDef,
        planeDef.hasMissiles ? Math.min(4, planeDef.baseMissileCapacity) : 0,
        textures,
        isSoftwareGl
      );
      if (rig.landingGearGroup) rig.landingGearGroup.visible = false;
      rig.root.scale.setScalar(layout.planeScale);
      rig.root.position.set(0, layout.planeY, 0);
      // Aircraft models point nose along -Z in local space, so yaw ≈ Math.PI flies directly TOWARD the camera (+Z)!
      const baseYaw = entry.rank === 1 ? Math.PI * 0.96 : entry.rank === 2 ? Math.PI * 1.05 : Math.PI * 0.95;
      rig.root.rotation.set(0.05, baseYaw, entry.rank === 2 ? 0.08 : entry.rank === 3 ? -0.08 : 0.0);
      slotGroup.add(rig.root);

      // 3. Twin high-speed airshow smoke / contrail ribbons whipping backward behind both wingtips!
      const wingRibbons: FlyingRankVisual['wingRibbons'] = [];
      const trailColor = entry.rank === 1 ? 0xffe066 : entry.rank === 2 ? 0x7dd3fc : 0xfdba74;
      for (const side of [-1, 1] as const) {
        const { geo, positions } = createRibbonGeometry(WING_TRAIL_SEGMENTS);
        const mat = new THREE.MeshBasicMaterial({
          color: trailColor,
          map: this.smokeTexture,
          transparent: true,
          opacity: entry.rank === 1 ? 0.85 : 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.frustumCulled = false;
        slotGroup.add(mesh);
        wingRibbons.push({ mesh, positions, geo, side });
      }

      this.root.add(slotGroup);
      this.slots.push({
        entry,
        group: slotGroup,
        rig,
        markerGroup,
        numeralMesh,
        wingRibbons,
        phase: i * 1.45,
      });
    }

    // Pre-detonate 3 staggered sky firework bursts immediately on victory entry!
    const openingBursts: Array<{ x: number; y: number; z: number; color: number; preAge: number }> = [
      { x: -16.5, y: 14.5, z: -14.5, color: 0xff2e63, preAge: 0.34 },
      { x: 1.5, y: 17.5, z: -16.5, color: 0xffd000, preAge: 0.22 },
      { x: 17.0, y: 14.0, z: -14.0, color: 0x00d4ff, preAge: 0.46 },
    ];

    this.fireworks.forEach((fw, idx) => {
      if (idx < openingBursts.length) {
        const ob = openingBursts[idx];
        fw.target.set(ob.x, ob.y, ob.z);
        fw.origin.set(ob.x * 0.7, -3, ob.z);
        fw.colorHex = ob.color;
        (fw.sparks[0].mesh.material as THREE.MeshBasicMaterial).color.setHex(ob.color);
        (fw.flashRing.material as THREE.MeshBasicMaterial).color.setHex(ob.color);
        fw.burstDuration = 1.9;
        this.detonateFirework(fw, true);
        this.advanceBurstPhysics(fw, ob.preAge);
      } else {
        fw.stage = 'idle';
        fw.age = 0;
        fw.cooldown = 0.15 + (idx - openingBursts.length) * 0.32;
        fw.comet.visible = false;
        fw.flashRing.visible = false;
        for (const sp of fw.sparks) sp.mesh.visible = false;
      }
    });

    this.onAirshowFlyby?.();
  }

  public hide(): void {
    this.active = false;
    this.root.visible = false;
    this.clearSlots();
    for (const fw of this.fireworks) {
      fw.stage = 'idle';
      fw.comet.visible = false;
      fw.flashRing.visible = false;
      for (const tm of fw.tailSparks) tm.visible = false;
      for (const sp of fw.sparks) sp.mesh.visible = false;
    }
    for (const unit of this.demoSquadron) {
      unit.root.visible = false;
      unit.ribbonMesh.visible = false;
    }
  }

  private clearSlots(): void {
    for (const slot of this.slots) {
      this.root.remove(slot.group);
    }
    this.slots = [];
  }

  private triggerFireworkLaunch(fw: FireworkBurst, seedOffset: number): void {
    const spreadX = ((Math.sin(this.elapsed * 3.7 + seedOffset * 2.1) * 0.5 + 0.5) * 2 - 1) * 24.0;
    const peakY = 12.5 + ((Math.cos(this.elapsed * 2.3 + seedOffset * 2.7) * 0.5 + 0.5) * 8.0);
    const depthZ = -13.5 - ((Math.sin(this.elapsed * 1.9 + seedOffset * 3.1) * 0.5 + 0.5) * 10.5);
    fw.origin.set(spreadX * 0.62, -4.5, depthZ);
    fw.target.set(spreadX, peakY, depthZ);
    const baseIdx = Math.floor((this.elapsed * 7 + seedOffset * 3) % FIREWORK_PALETTE.length);
    fw.colorHex = FIREWORK_PALETTE[baseIdx];
    fw.innerColorHex = FIREWORK_PALETTE[(baseIdx + 3) % FIREWORK_PALETTE.length];
    (fw.sparks[0].mesh.material as THREE.MeshBasicMaterial).color.setHex(fw.colorHex);
    (fw.sparks[fw.sparks.length - 1].mesh.material as THREE.MeshBasicMaterial).color.setHex(fw.innerColorHex);
    (fw.flashRing.material as THREE.MeshBasicMaterial).color.setHex(fw.colorHex);
    fw.stage = 'launch';
    fw.age = 0;
    fw.launchDuration = 0.42 + (seedOffset % 3) * 0.08;
    fw.burstDuration = 1.95 + (seedOffset % 2) * 0.3;
    fw.comet.position.copy(fw.origin);
    fw.comet.visible = true;
    fw.flashRing.visible = false;
    for (const sp of fw.sparks) sp.mesh.visible = false;
    for (const tm of fw.tailSparks) tm.visible = true;
  }

  private detonateFirework(fw: FireworkBurst, silent = false): void {
    fw.stage = 'burst';
    fw.age = 0;
    fw.comet.visible = false;
    for (const tm of fw.tailSparks) tm.visible = false;

    fw.flashRing.position.copy(fw.target);
    fw.flashRing.scale.setScalar(1.2);
    fw.flashRing.visible = true;
    (fw.flashRing.material as THREE.MeshBasicMaterial).opacity = 0.96;

    const outerCount = 44;
    const count = fw.sparks.length;
    const isRingPattern = (Math.round(fw.target.x * 3) % 4) === 0;
    for (let i = 0; i < count; i++) {
      const isInner = i >= outerCount;
      const localIdx = isInner ? i - outerCount : i;
      const localTotal = isInner ? count - outerCount : outerCount;
      const phi = isRingPattern && !isInner
        ? Math.PI * 0.5 + (Math.random() - 0.5) * 0.28
        : Math.acos(1 - (2 * (localIdx + 0.5)) / localTotal);
      const theta = isRingPattern && !isInner
        ? (localIdx / localTotal) * Math.PI * 2
        : Math.PI * (1 + Math.sqrt(5)) * localIdx;
      const jitter = 0.92 + ((localIdx * 17) % 10) * 0.018;
      const speed = (isInner ? 6.4 + (localIdx % 3) * 1.3 : 13.8 + (localIdx % 4) * 2.4) * jitter;
      const sp = fw.sparks[i];
      sp.drag = sp.isWillow ? 2.15 : isInner ? 1.85 : 1.52;
      sp.gravity = sp.isWillow ? 7.4 : isInner ? 5.0 : 6.2;
      sp.mesh.position.copy(fw.target);
      sp.mesh.scale.setScalar(sp.baseScale);
      sp.mesh.visible = true;
      sp.vel.set(
        Math.sin(phi) * Math.cos(theta) * speed,
        Math.cos(phi) * speed + 1.6,
        Math.sin(phi) * Math.sin(theta) * speed
      );
      _sparkDir.copy(sp.vel).normalize();
      sp.mesh.quaternion.setFromUnitVectors(_sparkUp, _sparkDir);
    }

    if (!silent) {
      this.onFireworkPop?.(Math.max(-0.85, Math.min(0.85, fw.target.x / 26)));
    }
  }

  private advanceBurstPhysics(fw: FireworkBurst, stepDt: number): void {
    const subSteps = Math.max(1, Math.ceil(stepDt / 0.04));
    const dt = stepDt / subSteps;
    for (let k = 0; k < subSteps; k++) {
      fw.age += dt;
      for (let s = 0; s < fw.sparks.length; s++) {
        const sp = fw.sparks[s];
        sp.vel.y -= sp.gravity * dt;
        const damp = Math.max(0.2, 1 - sp.drag * dt);
        sp.vel.multiplyScalar(damp);
        sp.mesh.position.addScaledVector(sp.vel, dt);
        const speedSq = sp.vel.lengthSq();
        if (speedSq > 0.04) {
          _sparkDir.copy(sp.vel).normalize();
          sp.mesh.quaternion.setFromUnitVectors(_sparkUp, _sparkDir);
        }
      }
    }
  }

  private updateAirshowSquadron(camera: THREE.PerspectiveCamera): void {
    const passIndex = Math.floor(this.airshowClock / PASS_INTERVAL_SEC);
    const localTime = this.airshowClock - passIndex * PASS_INTERVAL_SEC;

    if (passIndex !== this.lastPassIndex) {
      this.lastPassIndex = passIndex;
      this.onAirshowFlyby?.();
    }

    const localCamX = camera.position.x - this.root.position.x;
    const localCamY = camera.position.y - this.root.position.y;
    const localCamZ = camera.position.z - this.root.position.z;

    const trailSpanSec = 1.45;
    for (const unit of this.demoSquadron) {
      const headPose = sampleAirshowJetPose(localTime, PASS_DURATION_SEC, passIndex, unit.slot);
      unit.root.visible = headPose.active;

      if (headPose.active) {
        unit.root.position.set(headPose.x, headPose.y, headPose.z);
        _jetForward.set(headPose.dirX, headPose.dirY, headPose.dirZ);
        _jetLookTarget.copy(unit.root.position).add(_jetForward);
        unit.root.lookAt(_jetLookTarget);
        unit.root.rotateZ(headPose.bankRad);
        const abPulse = 0.8 + Math.sin(this.elapsed * 26 + unit.slot * 1.3) * 0.25;
        unit.afterburner.scale.set(1, abPulse, 1);
      }

      const hasAnySmoke = localTime > 0.05 && localTime < PASS_DURATION_SEC + trailSpanSec;
      unit.ribbonMesh.visible = hasAnySmoke;
      if (!hasAnySmoke) continue;

      const pos = unit.ribbonPositions;
      for (let i = 0; i < SMOKE_SEGMENTS; i++) {
        const frac = i / (SMOKE_SEGMENTS - 1);
        const sampleT = Math.max(0.001, Math.min(PASS_DURATION_SEC - 0.001, localTime - frac * trailSpanSec));
        const p = sampleAirshowJetPose(sampleT, PASS_DURATION_SEC, passIndex, unit.slot);
        const billow = Math.sin(this.elapsed * 3.5 + i * 0.45 + unit.slot) * 0.25 * frac;
        _trailP0.set(
          p.x - p.dirX * 1.9,
          p.y - p.dirY * 1.9 + frac * 0.55 + billow,
          p.z - p.dirZ * 1.9
        );
        _trailTan.set(p.dirX, p.dirY, p.dirZ);
        _trailToCam.set(localCamX - _trailP0.x, localCamY - _trailP0.y, localCamZ - _trailP0.z).normalize();
        _trailSide.crossVectors(_trailTan, _trailToCam);
        if (_trailSide.lengthSq() < 1e-4) _trailSide.set(0, 1, 0);
        else _trailSide.normalize();

        const rawT = localTime - frac * trailSpanSec;
        const activeWidth = rawT < 0 || rawT > PASS_DURATION_SEC ? 0.001 : 0.28 + frac * 1.55;

        _trailP1.copy(_trailP0).addScaledVector(_trailSide, activeWidth);
        const idxA = i * 6;
        pos[idxA + 0] = _trailP1.x;
        pos[idxA + 1] = _trailP1.y;
        pos[idxA + 2] = _trailP1.z;

        _trailP1.copy(_trailP0).addScaledVector(_trailSide, -activeWidth);
        pos[idxA + 3] = _trailP1.x;
        pos[idxA + 4] = _trailP1.y;
        pos[idxA + 5] = _trailP1.z;
      }
      (unit.ribbonGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  /**
   * Updates twin rushing airshow contrail/smoke ribbons trailing straight backward (-Z)
   * behind the wingtips of each flying 1-2-3 formation aircraft.
   */
  private updateFormationWingTrails(
    slot: FlyingRankVisual,
    camera: THREE.PerspectiveCamera,
    bankRad: number
  ): void {
    const scale = slot.entry.layout.planeScale;
    const wingSpanX = 3.2 * scale;
    const planeY = slot.rig.root.position.y;
    const localCamX = camera.position.x - (this.root.position.x + slot.entry.layout.x);
    const localCamY = camera.position.y - this.root.position.y;
    const localCamZ = camera.position.z - (this.root.position.z + slot.entry.layout.z);

    for (const ribbon of slot.wingRibbons) {
      const pos = ribbon.positions;
      const tipX = ribbon.side * wingSpanX * Math.cos(bankRad);
      const tipY = planeY + ribbon.side * wingSpanX * Math.sin(bankRad) * 0.72;
      const startZ = -1.3 * scale;
      const trailLength = slot.entry.rank === 1 ? 34 : 26;

      for (let i = 0; i < WING_TRAIL_SEGMENTS; i++) {
        const frac = i / (WING_TRAIL_SEGMENTS - 1);
        const distBack = frac * trailLength;
        // High-speed wave propagating rapidly rearward along -Z so motion reads unmistakably as supersonic flight!
        const wave = Math.sin(this.elapsed * 14.0 - frac * 11.0 + slot.phase + ribbon.side) * 0.28 * frac;
        const lift = Math.cos(this.elapsed * 11.0 - frac * 9.0 + slot.phase) * 0.22 * frac;
        _trailP0.set(tipX + wave, tipY + lift + frac * 0.45, startZ - distBack);
        _trailTan.set(0, 0, -1);
        _trailToCam.set(localCamX - _trailP0.x, localCamY - _trailP0.y, localCamZ - _trailP0.z).normalize();
        _trailSide.crossVectors(_trailTan, _trailToCam);
        if (_trailSide.lengthSq() < 1e-4) _trailSide.set(0, 1, 0);
        else _trailSide.normalize();

        const halfW = (0.14 + frac * 0.78) * scale;
        _trailP1.copy(_trailP0).addScaledVector(_trailSide, halfW);
        const idxA = i * 6;
        pos[idxA + 0] = _trailP1.x;
        pos[idxA + 1] = _trailP1.y;
        pos[idxA + 2] = _trailP1.z;

        _trailP1.copy(_trailP0).addScaledVector(_trailSide, -halfW);
        pos[idxA + 3] = _trailP1.x;
        pos[idxA + 4] = _trailP1.y;
        pos[idxA + 5] = _trailP1.z;
      }
      (ribbon.geo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }
  }

  public update(dt: number, camera: THREE.PerspectiveCamera): void {
    if (!this.active) return;
    this.elapsed += dt;
    this.airshowClock += dt;
    this.cloudSeaTex.offset.y = (this.cloudSeaTex.offset.y + dt * 0.48) % 1;

    // 1. Animate the 3 flying podium aircraft (blasting toward the screen!) + their floating 1, 2, 3 numerals
    for (const slot of this.slots) {
      const t = this.elapsed + slot.phase;
      // High-speed aerodynamic flight sway & turbulence micro-motion (no artificial stand!)
      const flightSwayY = Math.sin(t * 2.4) * 0.36 + Math.sin(t * 5.7) * 0.08;
      const flightSwayX = Math.sin(t * 1.45) * 0.32;

      slot.rig.root.position.set(flightSwayX, slot.entry.layout.planeY + flightSwayY, 0);
      slot.markerGroup.position.set(
        flightSwayX * 0.55,
        slot.entry.layout.pedestalY + Math.sin(t * 2.2) * 0.18,
        0.9
      );
      slot.numeralMesh.rotation.y = Math.sin(t * 1.2) * 0.2;

      // Heroic victory wing-rock salute in flight on the player's own aircraft during the opening close-up!
      let saluteBank = 0;
      let salutePitch = 0;
      if (slot.entry.isPlayer && this.elapsed < 2.5) {
        const saluteEnv = Math.sin(Math.min(1, this.elapsed / 2.5) * Math.PI);
        saluteBank = Math.sin(this.elapsed * 3.8) * 0.28 * saluteEnv;
        salutePitch = 0.07 * saluteEnv;
      }

      // All 3 aircraft fly directly TOWARD the camera (+Z) with slight heroic angle & dynamic bank!
      const baseYaw =
        slot.entry.rank === 1
          ? Math.PI * 0.96
          : slot.entry.rank === 2
          ? Math.PI * 1.05
          : Math.PI * 0.95;
      const bankRad =
        (slot.entry.rank === 2 ? 0.1 : slot.entry.rank === 3 ? -0.1 : 0.0) +
        Math.sin(t * 1.65) * 0.075 +
        saluteBank;

      slot.rig.root.rotation.x = 0.04 + Math.sin(t * 2.1) * 0.03 + salutePitch;
      slot.rig.root.rotation.y = baseYaw + Math.sin(t * 0.8) * 0.05;
      slot.rig.root.rotation.z = bankRad;

      // Full-throttle supersonic afterburner roar & rapid spinning propellers!
      for (const prop of slot.rig.propellers) {
        prop.rotation.z += dt * 28;
      }
      const flamePulse = (slot.entry.isPlayer ? 1.15 : 0.98) + Math.sin(t * 32) * 0.24;
      for (const ab of slot.rig.afterburners) {
        ab.scale.set(1.0, flamePulse, 1.0);
      }

      this.updateFormationWingTrails(slot, camera, bankRad);
    }

    // 2. Rush high-speed slipstream wind streaks backward (-Z) past the flying formation!
    for (const s of this.speedStreaks) {
      s.z -= s.speed * dt;
      if (s.z < -48) {
        s.z += 76;
      }
      s.mesh.position.set(s.x, s.y, s.z);
    }

    // 3. Animate 5-jet Airshow Festival Flypast Squadron + continuous colored smoke ribbons!
    this.updateAirshowSquadron(camera);

    // 4. Animate sky fireworks / salute bursts (multi-stage aerial shells)
    for (let i = 0; i < this.fireworks.length; i++) {
      const fw = this.fireworks[i];
      if (fw.stage === 'idle') {
        fw.cooldown -= dt;
        if (fw.cooldown <= 0) {
          this.triggerFireworkLaunch(fw, i + 1);
        }
      } else if (fw.stage === 'launch') {
        fw.age += dt;
        const frac = Math.min(1, fw.age / fw.launchDuration);
        const eased = 1 - Math.pow(1 - frac, 2);
        fw.comet.position.lerpVectors(fw.origin, fw.target, eased);
        for (let tIdx = 0; tIdx < fw.tailSparks.length; tIdx++) {
          const tailFrac = Math.max(0, frac - (tIdx + 1) * 0.042);
          const tailEase = 1 - Math.pow(1 - tailFrac, 2);
          const tm = fw.tailSparks[tIdx];
          tm.position.lerpVectors(fw.origin, fw.target, tailEase);
          tm.position.x += Math.sin(this.elapsed * 32 + tIdx * 1.9 + i) * 0.16;
          tm.position.y -= tIdx * 0.08;
          const ts = Math.max(0.1, (1 - tIdx / fw.tailSparks.length) * (0.7 + 0.3 * Math.sin(this.elapsed * 45 + tIdx)));
          tm.scale.setScalar(ts);
        }
        if (frac >= 1) {
          this.detonateFirework(fw);
        }
      } else {
        this.advanceBurstPhysics(fw, dt);
        const frac = Math.min(1, fw.age / fw.burstDuration);
        const fade = Math.max(0, 1 - Math.pow(frac, 1.65));
        const outerMat = fw.sparks[0].mesh.material as THREE.MeshBasicMaterial;
        const innerMat = fw.sparks[fw.sparks.length - 1].mesh.material as THREE.MeshBasicMaterial;
        outerMat.opacity = Math.min(1, fade * 1.25);
        innerMat.opacity = Math.min(1, fade * 1.32);

        for (let s = 0; s < fw.sparks.length; s++) {
          const sp = fw.sparks[s];
          const speed = sp.vel.length();
          // High-speed bright radial streaks early -> shimmering ember droplets drifting under gravity!
          const stretchY = Math.max(0.32, Math.min(2.6, speed * 0.145)) * sp.baseScale * (sp.isWillow ? 1.28 : 1.0);
          const width = Math.max(0.18, sp.baseScale * (0.42 + 0.65 * fade));
          const glitter = frac > 0.42
            ? 0.55 + 0.45 * Math.sin(this.elapsed * 34 + s * 2.3)
            : 0.86 + 0.14 * Math.sin(this.elapsed * 22 + s);
          sp.mesh.scale.set(width * glitter, stretchY * glitter, width * glitter);
        }

        const ringFrac = Math.min(1, fw.age / 0.48);
        fw.flashRing.scale.setScalar(1.4 + ringFrac * 8.5);
        fw.flashRing.lookAt(camera.position);
        (fw.flashRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - ringFrac) * 0.82);

        if (frac >= 1) {
          fw.stage = 'idle';
          fw.cooldown = 0.18 + (i % 3) * 0.18;
          fw.flashRing.visible = false;
          for (const tm of fw.tailSparks) tm.visible = false;
          for (const sp of fw.sparks) sp.mesh.visible = false;
        }
      }
    }

    // 5. Air-to-air Camera Choreography (Hero Close-Up -> Full Flying 1-2-3 V-Formation!)
    const pLayout = this.playerLayout ?? this.slots[0]?.entry.layout;
    if (pLayout) {
      const shot = computeAirshowCameraShot(this.elapsed, pLayout);
      _podiumCamPos.set(
        this.root.position.x + shot.camX,
        this.root.position.y + shot.camY,
        this.root.position.z + shot.camZ
      );
      camera.position.lerp(_podiumCamPos, 1 - Math.exp(-4.4 * dt));
      _podiumLookAt.set(
        this.root.position.x + shot.lookX,
        this.root.position.y + shot.lookY,
        this.root.position.z + shot.lookZ
      );
      camera.lookAt(_podiumLookAt);
      if (Math.abs(camera.fov - shot.fov) > 0.08) {
        camera.fov = THREE.MathUtils.damp(camera.fov, shot.fov, 4.5, dt);
        camera.updateProjectionMatrix();
      }
    }
  }
}
