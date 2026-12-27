import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { AIR_ASSETS } from './airAssets';
import { AirAudioEngine } from './airAudio';
import {
  MapDef,
  PlaneDef,
  PlaneId,
  PLANES,
} from './airCatalog';
import {
  applyIncomingDamage,
  ComputedCombatStats,
  evaluateMissionProgress,
  RaceFinishInput,
  tryCollectTrackMissile,
} from './airEconomy';
import {
  AppLang,
  getEngineStrings,
  getLocalizedRivalCallsigns,
} from './airI18n';
import { getMapSurfaceDangerKind } from './courseEncounters';
import {
  AircraftRig,
  AircraftTextures,
  buildAircraftRig,
  buildPlaneFromDef,
} from './aircraftBuilder';
import { createPlaneMatchedMissile } from './models/aircraftGeoUtils';
import { createBespokeBlenderMissile } from './models/shipGlbLoader';
import {
  canEnemyFireForward,
  computeCombatIntensityProfile,
  computeFlightAgility,
  computeHullDamageFxPlan,
  computeRivalBaseSpeedKmh,
  computeRivalTargetSpeedKmh,
  evaluateObstacleInteraction,
  getBoostCombatDefense,
  getDynamicObstacleOffsets,
  getMapDifficultyProfile,
  getTrackSurpriseEvents,
  selectDistinctRivalModelIndices,
} from './obstaclePhysics';
import {
  buildPodiumLineup,
  computeAirshowCameraShot,
  PodiumRank,
  shouldShowPodiumCeremony,
} from './podiumCeremony';
import { PodiumCeremonyController } from './podiumScene';
import { buildRaceWorld, BuiltWorld, WorldTextures } from './worldBuilder';
import { getSpaceWorldProfile } from './spaceEnvironment';
import { animateCargoInterior, ElectricTractorBeam } from './cargoAndPortalVisuals';

export type AirEngineMode = 'hangar' | 'countdown' | 'playing' | 'paused' | 'podium' | 'finished';

export interface UpcomingRouteHint {
  kind:
    | 'rocket_high'
    | 'rocket_water'
    | 'rocket_lava'
    | 'rocket_low'
    | 'tunnel_rocket'
    | 'climb_ridge'
    | 'under_bridge'
    | 'wall_boost'
    | 'knife_edge'
    | 'aurora_weave'
    | 'reef_slalom'
    | 'lantern_switchback'
    | 'fortress_shield'
    | 'root_weave'
    | 'citadel_fan'
    | 'habitat_spokes'
    | 'nova_wreckage'
    | 'bazaar_terraces'
    | 'horizon_shards'
    | 'chronos_gears'
    | 'phantom_beacons';
  dir: 'up' | 'down' | 'left' | 'right';
  label: string;
  tone: 'cyan' | 'red' | 'gold';
}

export interface AirHudSnapshot {
  mode: AirEngineMode;
  mouseCursorX: number; // -1..1 normalized viewport aim
  mouseCursorY: number; // -1..1 normalized viewport aim
  mouseSteerActive: boolean;
  countdownVal: number;
  speedKmh: number;
  maxSpeedKmh: number;
  nitroPct: number;
  boosting: boolean;
  armor: number;
  maxArmor: number;
  hp: number;
  maxHp: number;
  missiles: number;
  maxMissiles: number;
  hasMissiles: boolean;
  salvoSize: 0 | 1 | 2;
  lockedTargetName: string | null;
  lockedTargetDistM: number;
  placement: number;
  totalRacers: number;
  kills: number;
  ringsPassed: number;
  coinsCollected: number;
  coinFlys: number;
  elapsedSec: number;
  progressPct: number; // 0..100 from START to FINISH
  distToFinishKm: number;
  slowMoActive: boolean;
  hitFlash: 'none' | 'armor' | 'hull';
  incomingAlert: boolean;
  sunGlare: number; // 0..1 blinding sunset glare on Map 5
  underwaterMode: boolean; // true inside Map 8 underwater tunnel
  missionCurrent: number;
  missionTarget: number;
  missionCompleted: boolean;
  stuntsPassed: number;
  nearMisses: number;
  barrelRolls: number;
  boostTimeSec: number;
  obstacleHits: number;
  missilesCollected: number;
  eventBanner: string | null;
  eventTone: 'gold' | 'cyan' | 'rose';
  takedownSeq: number;
  takedownBadgeActive: boolean;
  upcomingHint: UpcomingRouteHint | null;
}

export interface AirEngineCallbacks {
  onHudUpdate: (hud: AirHudSnapshot) => void;
  onRaceFinished: (result: RaceFinishInput) => void;
}

interface RivalUnit {
  id: number;
  rankIndex: number;
  planeId: PlaneId;
  name: string;
  rig: AircraftRig;
  splineT: number;
  offsetX: number;
  offsetY: number;
  baseSpeedKmh: number;
  hp: number;
  maxHp: number;
  wobblePhase: number;
  fireCooldown: number;
  boosting: boolean;
  boostTimer: number;
  boostCooldown: number;
  state: 'alive' | 'crashing' | 'dead';
  crashVel: THREE.Vector3;
  crashSpin: THREE.Vector3;
  crashTimer: number;
  finished: boolean;
}

interface TracerBolt {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  fromPlayer: boolean;
  damage: number;
  life: number;
}

interface HomingMissile {
  mesh: THREE.Group;
  target: RivalUnit | null;
  targetDrone?: BuiltWorld['obstacles'][number] | null;
  vel: THREE.Vector3;
  life: number;
  smokeAccum: number;
}

interface EnemyMissile {
  mesh: THREE.Group;
  vel: THREE.Vector3;
  damage: number;
  life: number;
  smokeAccum: number;
  evaded: boolean;
}

interface ExplosionFx {
  group: THREE.Group;
  fireball: THREE.Mesh;
  shockRing: THREE.Mesh;
  shards: { mesh: THREE.Mesh; vel: THREE.Vector3 }[];
  age: number;
  maxAge: number;
}

interface SmokePuff {
  mesh: THREE.Sprite;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  kind: 'smoke' | 'flame' | 'spark';
  isFire?: boolean;
  baseScale: number;
  rotVel: number;
  baseOpacity: number;
  stretchY?: number;
}

interface TrailRibbon {
  mesh: THREE.Mesh;
  positions: Float32Array;
  points: THREE.Vector3[];
}

const TRAIL_SEGMENTS = 18;
const WORLD_UP = new THREE.Vector3(0, 1, 0);

// Zero-GC reusable scratch math objects
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _tangent = new THREE.Vector3();
const _right = new THREE.Vector3();
const _up = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();

function detectSoftwareWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createProceduralBump(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 3) {
    const s = 100 + Math.round(Math.sin(y * 0.14) * 32 + (Math.random() - 0.5) * 28);
    ctx.fillStyle = `rgb(${s},${s},${s})`;
    ctx.fillRect(0, y, 256, 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(3, 3);
  return t;
}

// Organic wispy volumetric billowing smoke texture (eliminates low-poly sphere artifacts!)
function createSmokeCloudTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Overlapping multi-octave Gaussian smoke lobes for natural turbulent curl
  const lobes = [
    { x: 128, y: 128, r: 78, a: 0.56 },
    { x: 96, y: 112, r: 58, a: 0.42 },
    { x: 162, y: 118, r: 54, a: 0.38 },
    { x: 114, y: 158, r: 62, a: 0.44 },
    { x: 156, y: 152, r: 50, a: 0.35 },
    { x: 128, y: 86, r: 46, a: 0.32 },
    { x: 84, y: 144, r: 44, a: 0.28 },
    { x: 174, y: 146, r: 42, a: 0.26 },
  ];
  for (const l of lobes) {
    const g = ctx.createRadialGradient(l.x, l.y, l.r * 0.08, l.x, l.y, l.r);
    g.addColorStop(0, `rgba(255,255,255,${l.a})`);
    g.addColorStop(0.45, `rgba(235,235,235,${l.a * 0.65})`);
    g.addColorStop(0.82, `rgba(195,195,195,${l.a * 0.16})`);
    g.addColorStop(1, 'rgba(180,180,180,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Fiery turbulent combustion plume texture (white-yellow hot core -> amber -> jagged crimson edge)
function createFlameTongueTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  const flameLobes = [
    { x: 64, y: 74, r: 42, c0: 'rgba(255,252,220,0.95)', c1: 'rgba(255,155,35,0.62)' },
    { x: 52, y: 58, r: 30, c0: 'rgba(255,215,90,0.82)', c1: 'rgba(249,68,22,0.38)' },
    { x: 76, y: 54, r: 28, c0: 'rgba(255,195,65,0.78)', c1: 'rgba(220,38,38,0.34)' },
    { x: 64, y: 36, r: 26, c0: 'rgba(255,140,20,0.62)', c1: 'rgba(185,28,28,0.18)' },
  ];
  for (const fl of flameLobes) {
    const g = ctx.createRadialGradient(fl.x, fl.y, 2, fl.x, fl.y, fl.r);
    g.addColorStop(0, fl.c0);
    g.addColorStop(0.5, fl.c1);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(fl.x, fl.y, fl.r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Sharp glowing hot ember streak texture
function createEmberSparkTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 28);
  g.addColorStop(0, 'rgba(255,255,240,1)');
  g.addColorStop(0.35, 'rgba(255,180,45,0.88)');
  g.addColorStop(0.75, 'rgba(249,68,22,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Soft radial golden glow aura used in hangar showcase (ascending intensity: Mirage < Striker < Falcon Gold)
function createGoldenAuraTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 124);
  g.addColorStop(0, 'rgba(255, 248, 200, 0.95)');
  g.addColorStop(0.26, 'rgba(255, 210, 82, 0.72)');
  g.addColorStop(0.58, 'rgba(245, 166, 35, 0.28)');
  g.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class AirRaceEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private spaceEnvironmentTexture: THREE.Texture | null = null;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private audio: AirAudioEngine;
  private callbacks: AirEngineCallbacks;
  private isSoftwareGl: boolean;

  private texLoader = new THREE.TextureLoader();
  private worldTextures: WorldTextures;
  private aircraftTextures: AircraftTextures = {
    metalPanels: null,
    stealthCarbon: null,
  };

  private worldGroup = new THREE.Group();
  private cloudGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private hangarPlatformGroup = new THREE.Group();
  private hangarGoldHalo: THREE.Sprite | null = null;
  private hangarGoldRingOuter: THREE.Mesh | null = null;
  private hangarGoldRingInner: THREE.Mesh | null = null;
  private hangarGoldLight: THREE.PointLight | null = null;
  private goldAuraTex = createGoldenAuraTexture();
  private podiumCeremony!: PodiumCeremonyController;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  private mapDef: MapDef;
  private planeDef: PlaneDef;
  private stats: ComputedCombatStats;
  private world!: BuiltWorld;

  private playerRig: AircraftRig | null = null;
  private leftTrail: TrailRibbon | null = null;
  private rightTrail: TrailRibbon | null = null;
  private trailsPrimed = false;
  private rivals: RivalUnit[] = [];

  // Shared FX geometries, procedural textures & materials
  private playerBoltGeo = new THREE.CylinderGeometry(0.11, 0.11, 4.2, 6);
  private enemyBoltGeo = new THREE.CylinderGeometry(0.24, 0.24, 6.8, 6);
  private playerBoltMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  private enemyBoltMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  private smokeTex = createSmokeCloudTexture();
  private flameTex = createFlameTongueTexture();
  private emberTex = createEmberSparkTexture();

  private tracers: TracerBolt[] = [];
  private missiles: HomingMissile[] = [];
  private enemyMissiles: EnemyMissile[] = [];
  private explosions: ExplosionFx[] = [];
  private smokePuffs: SmokePuff[] = [];

  // Mode & flight/combat state
  private mode: AirEngineMode = 'hangar';
  private countdownSec = 0;
  private lastCountdownInt = 4;
  private elapsedSec = 0;
  private playerT = 0.004;
  private prevPlayerT = 0.004;
  private offsetX = 0;
  private offsetY = 0;
  private velX = 0;
  private velY = 0;
  private bankRoll = 0;
  private pitchAngle = 0;
  private barrelRollTimer = 0;
  private barrelRollDuration = 0.36;
  private barrelRollDir: 1 | -1 = 1;
  private speedKmh = 420;
  private flowBonusKmh = 0;
  private nitroPct = 45;
  private boosting = false;
  private boostLatched = false;
  private rivalFireGlobalCooldown = 0;

  // Combat & survival
  private armor = 80;
  private hp = 100;
  private ammo = 0;
  private startAmmo = 0;
  private raceMissiles = 0;
  private startMissiles = 0;
  private tempPickedMissiles = 0;
  private hangarMissilesFired = 0;
  private missileCooldown = 0;
  private kills = 0;
  private ringsPassed = 0; // collected Flys coins
  private encounterBonusFlys = 0; // bonus Flys from convoy skims & patrol drone takedowns
  private cleanStuntsPassed = 0;
  private nearMissesCount = 0;
  private barrelRollsCount = 0;
  private boostTimeSec = 0;
  private obstacleHitsCount = 0;
  private missilesCollectedCount = 0;
  private coinCombo = 0;
  private coinComboTimer = 0;
  private missionCompleteAnnounced = false;
  private lockedTarget: RivalUnit | null = null;
  private lockedDrone: BuiltWorld['obstacles'][number] | null = null;
  private lockedDistM = 0;

  // Slow-mo kill cam & visual feedback
  private slowMoTimer = 0;
  private slowMoDuration = 1.55;
  private slowMoTargetRival: RivalUnit | null = null;
  private slowMoFocus = new THREE.Vector3();
  private hitFlash: 'none' | 'armor' | 'hull' = 'none';
  private hitFlashTimer = 0;
  private cameraFov = 60;
  private cameraTrauma = 0;
  private camSmoothFollowDist = 8.6;
  private camSmoothBankShift = 0;
  private camSmoothPitchLift = 0;
  private camClock = 0;
  // Short, damped aircraft attitude response after a direct hit; forward speed is untouched.
  private hitWobbleTime = -1;
  private hitWobbleStrength = 0;
  private hitWobbleDirection: 1 | -1 = 1;
  private hangarClock = 0;
  private eventBanner: string | null = null;
  private eventTone: 'gold' | 'cyan' | 'rose' = 'gold';
  private eventBannerTimer = 0;
  private obstacleHitCooldown = 0;
  private enemyRocketCooldown = 6.5;
  private incomingAlertTimer = 0;
  private firedSurpriseIds = new Set<string>();
  private playerWorldVel = new THREE.Vector3();
  private sunGlare = 0;
  private underwaterMode = false;
  private underwaterBannerShown = false;
  private climbWarnShown = false;
  private surfacedBannerShown = false;
  private glareWarnCooldown = 0;
  private fireSeed = 17;
  private damageSmokeAccum = 0;
  private damageFireAccum = 0;
  private surfaceSprayAccum = 0;
  private takedownSeq = 0;
  private takedownBadgeTimer = 0;

  // Mouse Flight Controls
  private mouseSteerActive = false;
  private mouseNormX = 0; // -1..1 right
  private mouseNormY = 0; // -1..1 up
  private tractorBeam = new ElectricTractorBeam();
  private lastPointerClientX: number | null = null;
  private lastPointerClientY: number | null = null;

  // Inputs
  private keys = new Set<string>();
  private touchSteer = { x: 0, y: 0, boost: false };

  // Loop lifecycle
  private frameId = 0;
  private lastMs = 0;
  private hudAccum = 0;
  private disposed = false;
  private resizeObserver: ResizeObserver;
  private lang: AppLang = 'ru';

  constructor(
    container: HTMLElement,
    initialMap: MapDef,
    initialPlane: PlaneDef,
    initialStats: ComputedCombatStats,
    initialAmmo: number,
    initialMissileStock: number,
    audio: AirAudioEngine,
    callbacks: AirEngineCallbacks,
    initialLang: AppLang = 'ru'
  ) {
    this.container = container;
    this.mapDef = initialMap;
    this.planeDef = initialPlane;
    this.stats = initialStats;
    this.ammo = initialAmmo;
    this.startAmmo = initialAmmo;
    this.raceMissiles = initialStats.hasMissiles
      ? Math.min(initialStats.missileCarryCap, initialMissileStock)
      : 0;
    this.startMissiles = this.raceMissiles;
    this.armor = initialStats.maxArmor;
    this.hp = initialStats.maxHp;
    this.audio = audio;
    this.callbacks = callbacks;
    this.lang = initialLang;

    this.playerBoltGeo.rotateX(Math.PI / 2);
    this.enemyBoltGeo.rotateX(Math.PI / 2);

    this.isSoftwareGl = detectSoftwareWebGL();
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      this.renderer = new THREE.WebGLRenderer({
        antialias: false,
        powerPreference: 'default',
      });
    }
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.4, 9500);

    // High-performance devices get a restrained HDR bloom pass for stars, plasma and emissive hulls.
    // Software-rendered / fallback GPUs keep the direct renderer path to avoid stutter.
    if (!this.isSoftwareGl) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.38, 0.78);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }

    // The current map's equirectangular space panorama is assigned as the PBR reflection environment during rebuildWorld().
    this.scene.environment = null;

    // 3-point sunlight + atmospheric hemisphere + silhouette rim light
    this.sunLight = new THREE.DirectionalLight(0xffd59e, 1.85);
    this.sunLight.position.set(240, 380, 220);
    this.scene.add(this.sunLight);

    this.hemiLight = new THREE.HemisphereLight(0x8cc8f8, 0x52647b, 0.9);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.92);
    this.rimLight.position.set(-180, 120, -240);
    this.scene.add(this.rimLight);

    this.scene.add(this.worldGroup);
    this.scene.add(this.cloudGroup);
    this.scene.add(this.fxGroup);
    this.scene.add(this.hangarPlatformGroup);

    this.worldTextures = {
      skyCanyon: null,
      skySunset: null,
      skyDramatic: null,
      skyAurora: null,
      skyVolcano: null,
      skyOrbital: null,
      canyonRock: null,
      alpineRock: null,
      volcanoBasalt: null,
      glacierIce: null,
      desertSandstone: null,
      metalAirbase: null,
      cityFacade: null,
      oceanWaves: null,
      timberLog: null,
      africanMonument: null,
      obsMagma: null,
      obsCyber: null,
      obsCryo: null,
      obsOrbital: null,
      obsStorm: null,
      obsCanyonBronze: null,
      obsFuturistic: null,
      obsSolarBronze: null,
      obsHydroSteel: null,
      obsPagodaGold: null,
      earthOrbit: null,
      satelliteSolarGold: null,
      volcanoCaldera: null,
      orbitalGateHull: null,
      pagodaGateWrap: null,
      bumpTex: createProceduralBump(),
    };

    this.buildHangarShowcaseRig();
    this.podiumCeremony = new PodiumCeremonyController(
      (pan) => this.audio.playFireworkBurst(pan),
      () => this.audio.playAirshowFlyby()
    );
    this.scene.add(this.podiumCeremony.root);
    this.scene.add(this.tractorBeam.group);
    this.rebuildWorld(initialMap);
    this.spawnPlayerAircraft(initialPlane, this.raceMissiles);
    this.spawnRivals(initialMap);
    this.updateHangarShowcasePose(0);
    this.loadStudioTextures();

    this.handleResize();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    window.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerdown', this.onCanvasPointerDown);
    window.addEventListener('pointerup', this.onCanvasPointerUp);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);

    this.lastMs = performance.now();
    this.emitHud();
    this.scheduleNextTick();
  }

  private buildHangarShowcaseRig(): void {
    // Minimalist hairline steel turntable ring softly grounding the aircraft in Hangar Showcase
    const ringOuter = new THREE.Mesh(
      new THREE.RingGeometry(4.95, 5.05, 64),
      new THREE.MeshBasicMaterial({
        color: 0xcbd5e1,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ringOuter.rotation.x = -Math.PI / 2;
    ringOuter.position.y = -2.18;
    this.hangarPlatformGroup.add(ringOuter);

    const ringInner = new THREE.Mesh(
      new THREE.RingGeometry(3.25, 3.31, 48),
      new THREE.MeshBasicMaterial({
        color: 0x94a3b8,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ringInner.rotation.x = -Math.PI / 2;
    ringInner.position.y = -2.16;
    this.hangarPlatformGroup.add(ringInner);

    // Progressive golden aura rig (Mirage < Striker < Falcon Gold); hidden for tiers 1..7
    const haloMat = new THREE.SpriteMaterial({
      map: this.goldAuraTex,
      color: 0xffd24c,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const halo = new THREE.Sprite(haloMat);
    halo.position.set(0, 0.25, 0);
    halo.scale.set(14, 14, 1);
    halo.visible = false;
    this.hangarGoldHalo = halo;
    this.hangarPlatformGroup.add(halo);

    const goldOuter = new THREE.Mesh(
      new THREE.RingGeometry(4.55, 5.25, 64),
      new THREE.MeshBasicMaterial({
        color: 0xffd15c,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    goldOuter.rotation.x = -Math.PI / 2;
    goldOuter.position.y = -2.08;
    goldOuter.visible = false;
    this.hangarGoldRingOuter = goldOuter;
    this.hangarPlatformGroup.add(goldOuter);

    const goldInner = new THREE.Mesh(
      new THREE.RingGeometry(2.65, 3.25, 64),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    goldInner.rotation.x = -Math.PI / 2;
    goldInner.position.y = -2.02;
    goldInner.visible = false;
    this.hangarGoldRingInner = goldInner;
    this.hangarPlatformGroup.add(goldInner);

    const goldLight = new THREE.PointLight(0xffcb45, 0, 22, 1.6);
    goldLight.position.set(0, 1.4, 2.2);
    this.hangarGoldLight = goldLight;
    this.hangarPlatformGroup.add(goldLight);
  }

  private loadStudioTextures(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const loadTex = (url: string, repeat = false, onDone: (t: THREE.Texture) => void) => {
      this.texLoader.load(
        url,
        (tex) => {
          if (this.disposed) {
            tex.dispose();
            return;
          }
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = maxAniso;
          if (repeat) {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
          }
          onDone(tex);
        },
        undefined,
        () => {
          // Ignore single-texture network hiccups without breaking the 3D scene
        }
      );
    };

    let rebuildScheduled = false;
    const matchesCurrentMap = (keys: string[] | 'all') =>
      keys === 'all' || keys.includes(this.mapDef.theme) || keys.includes(this.mapDef.id);
    const scheduleRebuild = (affectedThemes: string[] | 'all') => {
      if (this.disposed) return;
      if (!matchesCurrentMap(affectedThemes)) return;
      if (rebuildScheduled) return;
      rebuildScheduled = true;
      window.setTimeout(() => {
        rebuildScheduled = false;
        if (!this.disposed) this.rebuildWorld(this.mapDef);
      }, 110);
    };

    let aircraftRebuildScheduled = false;
    const scheduleAircraftRebuild = () => {
      if (aircraftRebuildScheduled || this.disposed) return;
      aircraftRebuildScheduled = true;
      window.setTimeout(() => {
        aircraftRebuildScheduled = false;
        if (this.disposed) return;
        const visibleMissiles =
          this.mode === 'hangar'
            ? this.stats.hasMissiles
              ? this.stats.missileCarryCap
              : 0
            : this.raceMissiles;
        this.spawnPlayerAircraft(this.planeDef, visibleMissiles);
        if (this.mode === 'hangar') {
          this.spawnRivals(this.mapDef);
        }
      }, 80);
    };

    // Priority batch: aircraft fuselage textures + active map textures load immediately
    const initialTasks: Array<() => void> = [
      () =>
        loadTex(AIR_ASSETS.texJetFuselage, true, (t) => {
          t.repeat.set(1.35, 1.35);
          this.aircraftTextures.metalPanels = t;
          scheduleAircraftRebuild();
        }),
      () =>
        loadTex(AIR_ASSETS.texJetStealthGold, true, (t) => {
          t.repeat.set(1.25, 1.25);
          this.aircraftTextures.stealthCarbon = t;
          scheduleAircraftRebuild();
        }),
    ];

    const worldSpecs: Array<{
      themes: string[] | 'all';
      url: string;
      repeat: boolean;
      assign: (t: THREE.Texture) => void;
    }> = [
      {
        themes: ['canyon', 'desert'],
        url: AIR_ASSETS.skyCanyonPanorama,
        repeat: false,
        assign: (t) => {
          t.wrapS = THREE.RepeatWrapping;
          this.worldTextures.skyCanyon = t;
        },
      },
      {
        themes: ['canyon'],
        url: AIR_ASSETS.texCanyonRock,
        repeat: true,
        assign: (t) => {
          this.worldTextures.canyonRock = t;
        },
      },
      {
        themes: ['canyon', 'desert'],
        url: AIR_ASSETS.obsCanyonSunBronze,
        repeat: true,
        assign: (t) => {
          this.worldTextures.obsCanyonBronze = t;
        },
      },
      {
        themes: ['emerald_bay', 'sunset_city'],
        url: AIR_ASSETS.skySunsetOcean,
        repeat: false,
        assign: (t) => {
          t.wrapS = THREE.RepeatWrapping;
          this.worldTextures.skySunset = t;
        },
      },
      {
        themes: ['emerald_bay', 'alpine', 'sunset_city'],
        url: AIR_ASSETS.texMetalAirbase,
        repeat: true,
        assign: (t) => {
          this.worldTextures.metalAirbase = t;
        },
      },
      {
        themes: ['emerald_bay', 'sunset_city', 'storm_sea', 'alpine'],
        url: AIR_ASSETS.texOceanWaves,
        repeat: true,
        assign: (t) => {
          this.worldTextures.oceanWaves = t;
        },
      },
      {
        themes: ['alpine', 'storm_sea', 'neon_city'],
        url: AIR_ASSETS.skyDramaticHd,
        repeat: false,
        assign: (t) => {
          t.wrapS = THREE.RepeatWrapping;
          this.worldTextures.skyDramatic = t;
        },
      },
      {
        themes: ['alpine'],
        url: AIR_ASSETS.texAlpineMountain,
        repeat: true,
        assign: (t) => {
          this.worldTextures.alpineRock = t;
        },
      },
      {
        themes: ['alpine', 'sunset_city'],
        url: AIR_ASSETS.texTimberLog,
        repeat: true,
        assign: (t) => {
          this.worldTextures.timberLog = t;
        },
      },
      {
        themes: ['glacier'],
        url: AIR_ASSETS.skyAuroraArctic,
        repeat: false,
        assign: (t) => {
          t.wrapS = THREE.RepeatWrapping;
          this.worldTextures.skyAurora = t;
        },
      },
      {
        themes: ['glacier'],
        url: AIR_ASSETS.texGlacierIce,
        repeat: true,
        assign: (t) => {
          this.worldTextures.glacierIce = t;
        },
      },
      {
        themes: ['glacier', 'alpine'],
        url: AIR_ASSETS.obsCryoPrisma,
        repeat: true,
        assign: (t) => {
          this.worldTextures.obsCryo = t;
        },
      },
      {
        themes: ['desert'],
        url: AIR_ASSETS.texDesertSandstone,
        repeat: true,
        assign: (t) => {
          this.worldTextures.desertSandstone = t;
        },
      },
      {
        themes: ['desert'],
        url: AIR_ASSETS.texAfricanMonument,
        repeat: true,
        assign: (t) => {
          this.worldTextures.africanMonument = t;
        },
      },
      {
        themes: ['neon_city', 'sunset_city'],
        url: AIR_ASSETS.texCityFacade,
        repeat: true,
        assign: (t) => {
          this.worldTextures.cityFacade = t;
        },
      },
      {
        themes: ['neon_city', 'sunset_city'],
        url: AIR_ASSETS.obsCyberHologrid,
        repeat: true,
        assign: (t) => {
          this.worldTextures.obsCyber = t;
        },
      },
      {
        themes: ['storm_sea', 'emerald_bay'],
        url: AIR_ASSETS.obsStormZeppArmor,
        repeat: true,
        assign: (t) => {
          this.worldTextures.obsStorm = t;
        },
      },
      {
        themes: ['volcano'],
        url: AIR_ASSETS.skyVolcanoAsh,
        repeat: false,
        assign: (t) => {
          t.wrapS = THREE.RepeatWrapping;
          this.worldTextures.skyVolcano = t;
        },
      },
      {
        themes: ['volcano'],
        url: AIR_ASSETS.texVolcanoBasalt,
        repeat: true,
        assign: (t) => {
          this.worldTextures.volcanoBasalt = t;
        },
      },
      {
        themes: ['volcano'],
        url: AIR_ASSETS.obsMagmaTurbinePanel,
        repeat: true,
        assign: (t) => {
          this.worldTextures.obsMagma = t;
        },
      },
      {
        themes: 'all',
        url: AIR_ASSETS.skyOrbitalSpace,
        repeat: false,
        assign: (t) => {
          t.wrapS = THREE.RepeatWrapping;
          this.worldTextures.skyOrbital = t;
        },
      },
      {
        themes: 'all',
        url: AIR_ASSETS.obsOrbitalCarbonGold,
        repeat: true,
        assign: (t) => {
          this.worldTextures.obsOrbital = t;
        },
      },
      {
        themes: 'all',
        url: AIR_ASSETS.obsFuturisticGatePanel,
        repeat: true,
        assign: (t) => {
          this.worldTextures.obsFuturistic = t;
        },
      },
      {
        themes: 'all',
        url: AIR_ASSETS.obsSolarBronzePanel,
        repeat: true,
        assign: (t) => {
          this.worldTextures.obsSolarBronze = t;
        },
      },
      {
        themes: 'all',
        url: AIR_ASSETS.obsHydroTurbineSteel,
        repeat: true,
        assign: (t) => {
          this.worldTextures.obsHydroSteel = t;
        },
      },
      {
        themes: ['sunset_city', 'city_sunset'],
        url: AIR_ASSETS.obsPagodaGoldLacquer,
        repeat: true,
        assign: (t) => {
          this.worldTextures.obsPagodaGold = t;
        },
      },
      {
        themes: 'all',
        url: AIR_ASSETS.texEarthOrbitWrap,
        repeat: false,
        assign: (t) => {
          this.worldTextures.earthOrbit = t;
        },
      },
      {
        themes: 'all',
        url: AIR_ASSETS.texSatelliteSolarGold,
        repeat: true,
        assign: (t) => {
          this.worldTextures.satelliteSolarGold = t;
        },
      },
      {
        themes: ['volcano'],
        url: AIR_ASSETS.texVolcanoCalderaWrap,
        repeat: true,
        assign: (t) => {
          this.worldTextures.volcanoCaldera = t;
        },
      },
      {
        themes: 'all',
        url: AIR_ASSETS.texOrbitalGateHull,
        repeat: true,
        assign: (t) => {
          this.worldTextures.orbitalGateHull = t;
        },
      },
      {
        themes: ['sunset_city', 'city_sunset'],
        url: AIR_ASSETS.texPagodaGateWrap,
        repeat: true,
        assign: (t) => {
          this.worldTextures.pagodaGateWrap = t;
        },
      },
    ];

    const deferredTasks: Array<() => void> = [];
    for (const spec of worldSpecs) {
      const run = () =>
        loadTex(spec.url, spec.repeat, (t) => {
          spec.assign(t);
          scheduleRebuild(spec.themes);
        });
      if (matchesCurrentMap(spec.themes)) {
        initialTasks.push(run);
      } else {
        deferredTasks.push(run);
      }
    }

    for (const run of initialTasks) run();

    // Gently stagger background biome textures after initial first paint settles
    deferredTasks.forEach((run, idx) => {
      window.setTimeout(() => {
        if (!this.disposed) run();
      }, 450 + idx * 80);
    });
  }

  private clearGroup(group: THREE.Group): void {
    const generatedTextures = group.userData.spaceGeneratedTextures as THREE.Texture[] | undefined;
    if (generatedTextures) {
      generatedTextures.forEach((texture) => texture.dispose());
      delete group.userData.spaceGeneratedTextures;
    }
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          const mat = obj.material;
          if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
          else mat?.dispose();
        }
      });
    }
  }

  private rebuildWorld(map: MapDef): void {
    this.spaceEnvironmentTexture?.dispose();
    this.spaceEnvironmentTexture = null;
    this.scene.environment = null;
    this.clearGroup(this.worldGroup);
    this.clearGroup(this.cloudGroup);
    const p = map.palette;
    this.scene.background = new THREE.Color(p.fogColor);
    this.scene.fog = new THREE.FogExp2(p.fogColor, 0.000045);
    const spaceProfile = getSpaceWorldProfile(map.index);
    const stellarWorld = spaceProfile.body === 'star';
    const blackHoleWorld = spaceProfile.body === 'blackhole';
    // Vibrant atmospheric cosmic lighting from 2cf111c/717584a (luminous sapphire space + crisp contrast, zero sky squares)
    this.renderer.toneMappingExposure = blackHoleWorld ? 1.22 : stellarWorld ? 1.14 : 1.18;
    if (this.bloomPass) {
      this.bloomPass.strength = blackHoleWorld ? 0.38
        : stellarWorld ? 0.34
        : 0.28;
      this.bloomPass.radius = 0.38;
      this.bloomPass.threshold = 0.78;
    }

    const keyColor = new THREE.Color(stellarWorld ? spaceProfile.accent : 0xeef5ff).lerp(new THREE.Color(0xffffff), 0.35);
    const skyFillColor = new THREE.Color(spaceProfile.atmosphere).lerp(new THREE.Color(0x9ad0ff), 0.35);
    const bounceColor = new THREE.Color(spaceProfile.primary).lerp(new THREE.Color(0x2b4266), 0.45);
    const rimColor = new THREE.Color(spaceProfile.accent).lerp(new THREE.Color(0xffffff), 0.25);
    this.sunLight.color.copy(keyColor);
    this.sunLight.intensity = stellarWorld ? 2.55 : blackHoleWorld ? 2.15 : 2.35;
    this.sunLight.position.set(
      260 + (map.index % 3) * 55,
      340 + (map.index % 4) * 24,
      210 - (map.index % 5) * 38
    );
    this.hemiLight.color.copy(skyFillColor);
    this.hemiLight.groundColor.copy(bounceColor);
    this.hemiLight.intensity = 1.05;
    this.rimLight.color.copy(rimColor);
    this.rimLight.intensity = 1.25;
    this.rimLight.position.set(-210, 135, -280);
    this.scene.environmentIntensity = 1.15;
    this.world = buildRaceWorld(map, this.worldTextures, this.worldGroup, this.cloudGroup, this.lang);
    const skyMaterial = this.world.skyMesh.material as THREE.MeshBasicMaterial;
    const skyTexture = skyMaterial.map;
    if (skyTexture) {
      // Clone the exact current map sky for reflections; the visible sky sphere keeps its UV-mapped original.
      const environmentTexture = skyTexture.clone();
      environmentTexture.mapping = THREE.EquirectangularReflectionMapping;
      environmentTexture.colorSpace = THREE.SRGBColorSpace;
      environmentTexture.needsUpdate = true;
      this.spaceEnvironmentTexture = environmentTexture;
      this.scene.environment = environmentTexture;
    }
  }

  private createSoftContrailTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(64, 128);
    for (let y = 0; y < 128; y++) {
      // v=0 at wingtip (smoothly ramps in), fades organically to 0 at tail (y=127)
      const v = y / 127;
      const along = Math.min(1, v * 5.5) * Math.pow(1 - v, 1.85);
      for (let x = 0; x < 64; x++) {
        // u=0..1 across width: soft feathered Gaussian bell (zero harsh edges!)
        const u = (x / 63) * 2 - 1;
        const across = Math.exp(-u * u * 3.8);
        const alpha = Math.round(Math.max(0, Math.min(1, along * across)) * 255);
        const idx = (y * 64 + x) * 4;
        img.data[idx] = 255;
        img.data[idx + 1] = 255;
        img.data[idx + 2] = 255;
        img.data[idx + 3] = alpha;
      }
    }
    ctx.putImageData(img, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createTrailRibbon(colorHex: number): TrailRibbon {
    const positions = new Float32Array(TRAIL_SEGMENTS * 2 * 3);
    const uvs = new Float32Array(TRAIL_SEGMENTS * 2 * 2);
    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const v = i / Math.max(1, TRAIL_SEGMENTS - 1);
      uvs[i * 4] = 0;
      uvs[i * 4 + 1] = 1 - v;
      uvs[i * 4 + 2] = 1;
      uvs[i * 4 + 3] = 1 - v;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    const indices: number[] = [];
    for (let i = 0; i < TRAIL_SEGMENTS - 1; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setIndex(indices);
    const contrailTex = this.createSoftContrailTexture();
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      map: contrailTex,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    return {
      mesh,
      positions,
      points: Array.from({ length: TRAIL_SEGMENTS }, () => new THREE.Vector3()),
    };
  }

  private disposeTrail(t: TrailRibbon | null): void {
    if (!t) return;
    this.scene.remove(t.mesh);
    t.mesh.geometry.dispose();
    const mat = t.mesh.material as THREE.MeshBasicMaterial;
    mat.map?.dispose();
    mat.dispose();
  }

  private resetTrail(t: TrailRibbon | null, pos: THREE.Vector3): void {
    if (!t) return;
    for (const p of t.points) p.copy(pos);
  }

  private updateTrail(t: TrailRibbon | null, worldPos: THREE.Vector3, width: number): void {
    if (!t) return;
    for (let i = TRAIL_SEGMENTS - 1; i > 0; i--) {
      t.points[i].copy(t.points[i - 1]);
    }
    t.points[0].copy(worldPos);
    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const pt = t.points[i];
      const frac = i / Math.max(1, TRAIL_SEGMENTS - 1);
      // Softly tapered vapor ribbon (starts delicate at wingtip and wisps away cleanly)
      const w = width * 0.62 * Math.pow(1 - frac, 0.85);
      const base = i * 6;
      t.positions[base] = pt.x;
      t.positions[base + 1] = pt.y - w;
      t.positions[base + 2] = pt.z;
      t.positions[base + 3] = pt.x;
      t.positions[base + 4] = pt.y + w;
      t.positions[base + 5] = pt.z;
    }
    t.mesh.geometry.attributes.position.needsUpdate = true;
  }

  private spawnPlayerAircraft(plane: PlaneDef, visibleMissiles: number): void {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
    }
    this.disposeTrail(this.leftTrail);
    this.disposeTrail(this.rightTrail);

    this.playerRig = buildPlaneFromDef(
      plane,
      visibleMissiles,
      this.aircraftTextures,
      this.isSoftwareGl
    );
    this.playerRig.root.scale.setScalar(1.32);

    // Dedicated localized 3-point hero light rig attached strictly to the player aircraft:
    // gives the ship its own crisp warm-key / cool-rim separation independent of world lighting!
    const heroKey = new THREE.PointLight(0xfff6e8, 3.8, 24, 1.35);
    heroKey.position.set(4.5, 6.4, -3.2);
    const heroCoolRim = new THREE.PointLight(0x52e8ff, 3.0, 22, 1.4);
    heroCoolRim.position.set(-6.2, 1.6, 4.4);
    const heroWarmRim = new THREE.PointLight(0xffb86c, 2.4, 22, 1.4);
    heroWarmRim.position.set(5.4, -2.4, 5.2);
    this.playerRig.root.add(heroKey, heroCoolRim, heroWarmRim);

    this.syncCockpitMeshVisibility();
    this.scene.add(this.playerRig.root);

    this.leftTrail = this.createTrailRibbon(plane.trailColor);
    this.rightTrail = this.createTrailRibbon(plane.trailColor);
    this.trailsPrimed = false;
    this.audio.setAircraftProfile(plane.id, plane.silhouette, plane.index);

    if (this.mode === 'hangar' && this.world) {
      this.updateHangarShowcasePose(0);
    }
  }

  private updateHangarShowcasePose(rawDt: number): void {
    const anchor = this.world.spline.getPointAt(0.06);
    anchor.y += 96;
    this.hangarPlatformGroup.position.copy(anchor);
    this.hangarPlatformGroup.rotation.y = this.hangarClock * 0.25;

    if (this.playerRig) {
      this.playerRig.root.position.copy(anchor);
      this.playerRig.root.position.y += Math.sin(this.hangarClock * 1.8) * 0.24;
      this.playerRig.root.rotation.set(
        Math.sin(this.hangarClock * 0.9) * 0.05,
        this.hangarClock * 0.55 + Math.PI * 0.78,
        Math.cos(this.hangarClock * 1.1) * 0.07
      );
      if (rawDt > 0) {
        this.animateAircraftParts(this.playerRig, rawDt, 0.55, false);
      }

      // Ascending golden showcase aura: Mirage (8) < Striker (9) < Falcon Gold (10)
      const glowLevel =
        this.planeDef.index === 10
          ? 3
          : this.planeDef.index === 9
          ? 2
          : this.planeDef.index === 8
          ? 1
          : 0;
      const pulse = 0.88 + 0.12 * Math.sin(this.hangarClock * (glowLevel === 3 ? 3.2 : 2.3));
      if (this.hangarGoldHalo) {
        this.hangarGoldHalo.visible = glowLevel > 0;
        if (glowLevel > 0) {
          const baseScale = glowLevel === 3 ? 21.5 : glowLevel === 2 ? 16.5 : 12.6;
          const baseOpacity = glowLevel === 3 ? 0.56 : glowLevel === 2 ? 0.34 : 0.19;
          this.hangarGoldHalo.scale.set(baseScale * pulse, baseScale * pulse, 1);
          (this.hangarGoldHalo.material as THREE.SpriteMaterial).opacity = baseOpacity * pulse;
        }
      }
      if (this.hangarGoldRingOuter) {
        this.hangarGoldRingOuter.visible = glowLevel > 0;
        if (glowLevel > 0) {
          const ringScale = glowLevel === 3 ? 1.18 : glowLevel === 2 ? 1.07 : 1.0;
          this.hangarGoldRingOuter.scale.setScalar(ringScale * (0.96 + 0.04 * pulse));
          (this.hangarGoldRingOuter.material as THREE.MeshBasicMaterial).opacity =
            (glowLevel === 3 ? 0.62 : glowLevel === 2 ? 0.38 : 0.2) * pulse;
        }
      }
      if (this.hangarGoldRingInner) {
        this.hangarGoldRingInner.visible = glowLevel >= 2;
        if (glowLevel >= 2) {
          (this.hangarGoldRingInner.material as THREE.MeshBasicMaterial).opacity =
            (glowLevel === 3 ? 0.72 : 0.32) * pulse;
        }
      }
      if (this.hangarGoldLight) {
        this.hangarGoldLight.intensity =
          glowLevel === 3 ? 6.2 * pulse : glowLevel === 2 ? 3.2 * pulse : glowLevel === 1 ? 1.45 * pulse : 0;
      }

      // Elevated hero 3/4 showcase camera angled gently downward (~18 deg) so top hull, cockpit, wings & missiles read clearly!
      this.camera.position.set(anchor.x + 8.6, anchor.y + 3.45, anchor.z + 10.6);
      this.camera.lookAt(anchor.x, anchor.y - 0.15, anchor.z);
      if (Math.abs(this.camera.fov - 42) > 0.2) {
        this.camera.fov = 42;
        this.camera.updateProjectionMatrix();
      }
    }
    if (this.leftTrail) this.leftTrail.mesh.visible = false;
    if (this.rightTrail) this.rightTrail.mesh.visible = false;
  }

  private syncCockpitMeshVisibility(): void {
    if (!this.playerRig) return;
    this.playerRig.canopyMesh.visible = true;
    this.playerRig.cockpitFrame.visible = false;
    if (this.playerRig.landingGearGroup) {
      this.playerRig.landingGearGroup.visible = this.mode === 'hangar';
    }
  }

  public setLang(lang: AppLang): void {
    if (this.lang === lang) return;
    this.lang = lang;
    const callsigns = getLocalizedRivalCallsigns(this.lang);
    this.rivals.forEach((r, idx) => {
      r.name = callsigns[idx % callsigns.length];
    });
    if (this.mode === 'hangar') {
      this.rebuildWorld(this.mapDef);
    }
    this.emitHud();
  }

  private spawnRivals(map: MapDef): void {
    for (const r of this.rivals) {
      this.scene.remove(r.rig.root);
    }
    this.rivals = [];

    // Spread rivals across 5 strictly distinct aircraft models calibrated to plane tier & map difficulty
    const tier = map.difficultyTier ?? Math.min(10, map.index);
    const effectiveTier = Math.max(tier, this.planeDef.index);
    const rivalModelIndices = selectDistinctRivalModelIndices(
      this.planeDef.index,
      tier,
      PLANES.length
    );

    getLocalizedRivalCallsigns(this.lang).forEach((name, idx) => {
      const refPlane = PLANES[rivalModelIndices[idx]];
      void buildAircraftRig;
      const rig = buildPlaneFromDef(
        refPlane,
        refPlane.hasMissiles ? refPlane.baseMissileCapacity : 0,
        this.aircraftTextures,
        this.isSoftwareGl
      );
      rig.root.scale.setScalar(1.22);
      this.scene.add(rig.root);

      const baseSpeedKmh = computeRivalBaseSpeedKmh(
        this.stats.topSpeedKmh,
        this.planeDef.index,
        tier,
        idx
      );
      const maxHp = 85 + effectiveTier * 20;

      this.rivals.push({
        id: idx + 1,
        rankIndex: idx,
        planeId: refPlane.id,
        name,
        rig,
        splineT: 0.0044 + (4 - idx) * 0.0005,
        offsetX: (idx % 2 === 0 ? -1 : 1) * (8 + idx * 2.4),
        offsetY: ((idx % 3) - 1) * 3.8,
        baseSpeedKmh,
        hp: maxHp,
        maxHp,
        wobblePhase: idx * 1.4,
        fireCooldown: 2.2 + idx * 0.65,
        boosting: false,
        boostTimer: 0,
        boostCooldown: idx <= 1 ? 2.6 + idx * 1.8 : 6.0 + idx * 1.8,
        state: 'alive',
        crashVel: new THREE.Vector3(),
        crashSpin: new THREE.Vector3(),
        crashTimer: 0,
        finished: false,
      });
    });
  }

  private clearCombatFx(): void {
    for (const b of this.tracers) this.fxGroup.remove(b.mesh);
    this.tracers = [];
    for (const m of this.missiles) this.fxGroup.remove(m.mesh);
    this.missiles = [];
    for (const em of this.enemyMissiles) this.fxGroup.remove(em.mesh);
    this.enemyMissiles = [];
    for (const e of this.explosions) this.fxGroup.remove(e.group);
    this.explosions = [];
    for (const s of this.smokePuffs) {
      this.fxGroup.remove(s.mesh);
      s.mesh.material.dispose();
    }
    this.smokePuffs = [];
  }

  // PUBLIC API FOR REACT UI
  public configurePreview(
    map: MapDef,
    plane: PlaneDef,
    stats: ComputedCombatStats,
    ammoReserve: number,
    missileStock: number
  ): void {
    if (this.mode === 'podium') return;
    const mapChanged = map.id !== this.mapDef.id;
    const desiredVisibleMissiles = stats.hasMissiles
      ? Math.min(stats.missileCarryCap, Math.max(stats.missileCarryCap, missileStock > 0 ? Math.min(stats.missileCarryCap, missileStock) : stats.missileCarryCap))
      : 0;
    const planeChanged =
      plane.id !== this.planeDef.id ||
      (this.playerRig?.missileMeshes.length ?? -1) !== desiredVisibleMissiles;

    this.mapDef = map;
    this.planeDef = plane;
    this.stats = stats;
    this.ammo = ammoReserve;
    this.raceMissiles = stats.hasMissiles ? Math.min(stats.missileCarryCap, missileStock) : 0;
    this.armor = stats.maxArmor;
    this.hp = stats.maxHp;

    if (mapChanged) {
      this.rebuildWorld(map);
      this.spawnRivals(map);
    }
    if (planeChanged) {
      this.spawnPlayerAircraft(plane, desiredVisibleMissiles);
      if (!mapChanged) {
        this.spawnRivals(map);
      }
    }
    this.emitHud();
  }

  public startRace(ammoReserve: number, missileStock: number): void {
    this.clearCombatFx();
    this.podiumCeremony.hide();
    this.worldGroup.visible = true;
    this.cloudGroup.visible = true;
    this.mode = 'countdown';
    this.countdownSec = 1.85;
    this.lastCountdownInt = 4;
    this.elapsedSec = 0;
    this.playerT = 0.004;
    this.prevPlayerT = 0.004;
    this.offsetX = 0;
    this.offsetY = 0;
    this.velX = 0;
    this.velY = 0;
    this.bankRoll = 0;
    this.pitchAngle = 0;
    this.barrelRollTimer = 0;
    this.speedKmh = this.stats.topSpeedKmh * 0.9;
    this.flowBonusKmh = 0;
    this.nitroPct = 45;
    this.boosting = false;
    this.boostLatched = false;
    this.rivalFireGlobalCooldown = 0;

    this.armor = this.stats.maxArmor;
    this.hp = this.stats.maxHp;
    this.ammo = ammoReserve;
    this.startAmmo = ammoReserve;
    this.raceMissiles = this.stats.hasMissiles
      ? Math.min(this.stats.missileCarryCap, missileStock)
      : 0;
    this.startMissiles = this.raceMissiles;
    this.tempPickedMissiles = 0;
    this.hangarMissilesFired = 0;
    this.missileCooldown = 0;
    this.kills = 0;
    this.ringsPassed = 0;
    this.encounterBonusFlys = 0;
    this.cleanStuntsPassed = 0;
    this.nearMissesCount = 0;
    this.barrelRollsCount = 0;
    this.boostTimeSec = 0;
    this.obstacleHitsCount = 0;
    this.missilesCollectedCount = 0;
    this.coinCombo = 0;
    this.coinComboTimer = 0;
    this.missionCompleteAnnounced = false;
    this.lockedTarget = null;
    this.lockedDrone = null;
    this.slowMoTimer = 0;
    this.slowMoTargetRival = null;
    this.hitFlash = 'none';
    this.hitFlashTimer = 0;
    this.cameraTrauma = 0;
    this.eventBanner = getEngineStrings(this.lang).countdownIntro;
    this.eventTone = 'gold';
    this.eventBannerTimer = 1.6;
    this.keys.clear();
    this.touchSteer = { x: 0, y: 0, boost: false };

    // Rebuild player aircraft showing EXACT loaded missile count for this race!
    this.spawnPlayerAircraft(this.planeDef, this.raceMissiles);
    this.spawnRivals(this.mapDef);
    this.obstacleHitCooldown = 0;
    this.firedSurpriseIds.clear();
    this.sunGlare = 0;
    this.underwaterMode = false;
    this.underwaterBannerShown = false;
    this.climbWarnShown = false;
    this.surfacedBannerShown = false;
    this.glareWarnCooldown = 0;
    this.fireSeed = 17 + Math.floor(Math.random() * 900);
    this.damageSmokeAccum = 0;
    this.damageFireAccum = 0;
    this.takedownSeq = 0;
    this.takedownBadgeTimer = 0;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(this.mapDef.palette.fogColor);
      this.scene.fog.density = this.mapDef.palette.fogDensity;
    }
    this.scene.background = new THREE.Color(this.mapDef.palette.fogColor);

    const diffProfile = getMapDifficultyProfile(this.mapDef.difficultyTier);
    this.enemyRocketCooldown =
      diffProfile.enemyRocketIntervalSec > 0 ? Math.max(6.0, diffProfile.enemyRocketIntervalSec * 0.68) : 999;
    this.incomingAlertTimer = 0;
    for (const g of this.world.gates) {
      g.passed = false;
      g.group.visible = true;
    }
    for (const o of this.world.obstacles) {
      o.spec.resolved = false;
      o.group.visible = true;
      if (o.bonusVisual) o.bonusVisual.visible = true;
    }
    for (const t of this.world.turrets) {
      t.cooldown = 0.45;
    }
    for (const ev of this.world.militaryBlastEvents) {
      ev.triggered = false;
    }
    const cn = this.world.cargoNode;
    if (cn) {
      cn.state = 'waiting';
      cn.pullProgress = 0;
      cn.crateGroup.visible = true;
      cn.crateGroup.scale.setScalar(1);
      cn.crateGroup.position.copy(cn.baseCrateWorldPos);
    }
    this.tractorBeam.hide();

    // Set start gantry lights RED
    this.world.startLights.forEach((m) => m.color.setHex(0xef4444));

    this.hangarPlatformGroup.visible = false;
    this.mouseSteerActive = false;
    this.mouseNormX = 0;
    this.mouseNormY = 0;
    this.lastPointerClientX = null;
    this.lastPointerClientY = null;
    this.syncCockpitMeshVisibility();
    this.placeAircraftOnSpline(0.004, 0, 0);
    if (this.playerRig) {
      this.playerRig.root.updateMatrixWorld(true);
      this.playerRig.wingtipLeft.getWorldPosition(_v1);
      this.playerRig.wingtipRight.getWorldPosition(_v2);
      this.resetTrail(this.leftTrail, _v1);
      this.resetTrail(this.rightTrail, _v2);
      this.trailsPrimed = true;
    }
    // Snap camera immediately into cockpit/chase rig so frame 1 is NEVER stuck back at Hangar!
    this.snapFlightCamera();
    this.renderFrame();

    this.audio.setAircraftProfile(this.planeDef.id, this.planeDef.silhouette, this.planeDef.index);
    this.audio.startEngine();
    this.emitHud();
  }

  public setMode(mode: AirEngineMode): void {
    this.mode = mode;
    if (mode === 'hangar') {
      this.clearCombatFx();
      this.podiumCeremony.hide();
      this.worldGroup.visible = true;
      this.cloudGroup.visible = true;
      if (this.playerRig) this.playerRig.root.visible = true;
      for (const r of this.rivals) r.rig.root.visible = true;
      this.hangarPlatformGroup.visible = true;
      this.sunGlare = 0;
      this.underwaterMode = false;
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(this.mapDef.palette.fogColor);
        this.scene.fog.density = this.mapDef.palette.fogDensity;
      }
      this.scene.background = new THREE.Color(this.mapDef.palette.fogColor);
      this.audio.stopEngine();
      this.keys.clear();
      this.mouseSteerActive = false;
      this.touchSteer = { x: 0, y: 0, boost: false };
      this.boostLatched = false;
      this.boosting = false;
    } else if (mode === 'paused' || mode === 'finished' || mode === 'podium') {
      this.audio.stopEngine();
      this.keys.clear();
      this.boostLatched = false;
      this.boosting = false;
    } else {
      this.podiumCeremony.hide();
      this.worldGroup.visible = true;
      this.cloudGroup.visible = true;
      if (this.playerRig) this.playerRig.root.visible = true;
      for (const r of this.rivals) r.rig.root.visible = true;
      this.hangarPlatformGroup.visible = false;
      this.audio.startEngine();
    }
    this.syncCockpitMeshVisibility();
    this.emitHud();
  }

  public showPodiumPreview(placement: PodiumRank, initialElapsedSec = 0): void {
    this.enterPodiumCeremony(placement, initialElapsedSec);
    this.emitHud();
  }

  private enterPodiumCeremony(placement: PodiumRank, initialElapsedSec = 0): void {
    this.clearCombatFx();
    this.mode = 'podium';
    this.hangarPlatformGroup.visible = false;
    // Isolate the victory airshow from busy race track geometry so the flying jets, 1-2-3 numerals, smoke & fireworks pop!
    this.worldGroup.visible = false;
    this.cloudGroup.visible = false;
    this.sunGlare = 0;
    this.underwaterMode = false;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(0x0b1630);
      this.scene.fog.density = 0.0022;
    }
    this.scene.background = new THREE.Color(0x070d1e);

    if (this.playerRig) this.playerRig.root.visible = false;
    if (this.leftTrail) this.leftTrail.mesh.visible = false;
    if (this.rightTrail) this.rightTrail.mesh.visible = false;
    for (const r of this.rivals) r.rig.root.visible = false;

    const anchor = this.world.spline.getPointAt(0.06);
    anchor.y += 168;

    const playerCallsign = this.lang === 'ru' ? 'ВЫ' : 'YOU';
    const lineup = buildPodiumLineup(
      placement,
      this.planeDef.id,
      playerCallsign,
      this.rivals.map((r) => ({
        planeId: r.planeId,
        name: r.name,
        finished: r.finished,
        splineT: r.splineT,
        state: r.state,
        rankIndex: r.rankIndex,
      }))
    );

    this.podiumCeremony.show(
      lineup,
      anchor,
      this.aircraftTextures,
      this.isSoftwareGl,
      initialElapsedSec
    );
    const playerEntry = lineup.find((e) => e.isPlayer) ?? lineup[0];
    const initShot = computeAirshowCameraShot(initialElapsedSec, playerEntry.layout);
    this.camera.position.set(
      anchor.x + initShot.camX,
      anchor.y + initShot.camY,
      anchor.z + initShot.camZ
    );
    this.camera.lookAt(
      anchor.x + initShot.lookX,
      anchor.y + initShot.lookY,
      anchor.z + initShot.lookZ
    );
    this.camera.fov = initShot.fov;
    this.camera.updateProjectionMatrix();
    if (initialElapsedSec <= 0.1) {
      this.audio.playVictoryMelody(placement);
    }
  }

  public setTouchSteer(x: number, y: number): void {
    this.touchSteer.x = Math.max(-1, Math.min(1, x));
    this.touchSteer.y = Math.max(-1, Math.min(1, y));
  }

  public triggerBoostAction(): void {
    if (this.mode !== 'playing') return;
    if (this.boostLatched) return;
    const t = getEngineStrings(this.lang);
    if (this.nitroPct < 25) {
      if (this.eventBannerTimer <= 0) {
        this.showBanner(t.boostCharging, 'cyan', 0.9);
      }
      return;
    }
    this.boostLatched = true;
    this.boosting = true;
    this.audio.playAfterburnerIgnite();
    this.showBanner(t.boostActive, 'gold', 1.0);
    this.emitHud();
  }

  public setTouchBoost(active: boolean): void {
    if (active) {
      this.triggerBoostAction();
    }
    this.touchSteer.boost = active;
  }

  public triggerBarrelRoll(dir: 1 | -1 = 1): void {
    if (this.mode !== 'playing' || this.barrelRollTimer > 0) return;
    const agility = computeFlightAgility(this.planeDef.index, this.stats.handling);
    this.barrelRollDuration = agility.barrelRollDurationSec;
    this.barrelRollTimer = agility.barrelRollDurationSec;
    this.barrelRollDir = dir;
    this.barrelRollsCount++;
    this.velX += dir * agility.barrelEvadeBurst;
  }

  public fireMissileAction(): void {
    if (this.mode !== 'playing') return;
    const t = getEngineStrings(this.lang);
    if (this.raceMissiles <= 0) {
      this.showBanner(
        !this.stats.hasMissiles ? t.missilesFromTyphoon : t.missilesEmpty,
        'rose',
        1.4
      );
      return;
    }
    if (this.missileCooldown > 0) return;

    // Planes 1-2 fire collected track missiles ×1; Planes 3-5 fire ×1; Planes 6-10 launch TWIN SALVO ×2!
    const effectiveSalvo = Math.max(1, this.stats.salvoSize);
    const launchCount = Math.min(effectiveSalvo, this.raceMissiles);
    this.missileCooldown = launchCount >= 2 ? 0.85 : 0.7;
    this.audio.playMissileLaunch();

    const aliveTargets = this.findRankedLockTargets();
    const primaryTarget = this.lockedTarget || aliveTargets[0] || null;
    const secondaryTarget =
      aliveTargets.find((r) => r !== primaryTarget) || primaryTarget;
    const fallbackDrone =
      !primaryTarget ? this.lockedDrone || this.findBestForwardDrone().drone : null;

    const lateralOffsets = launchCount >= 2 ? [-1.95, 1.95] : [0];

    for (let s = 0; s < launchCount; s++) {
      this.raceMissiles--;
      if (this.tempPickedMissiles > 0) {
        this.tempPickedMissiles--;
      } else {
        this.hangarMissilesFired++;
      }

      // Launch directly from an actual visible hardpoint rack mesh & hide it so the rail visually empties!
      let launchedSlotMesh: THREE.Object3D | null = null;
      if (this.playerRig && this.playerRig.missileMeshes.length > 0) {
        const meshes = this.playerRig.missileMeshes;
        const slotIdx = Math.min(meshes.length - 1, Math.max(0, this.raceMissiles));
        // Find the highest currently visible missile mesh to detach on launch
        for (let k = meshes.length - 1; k >= 0; k--) {
          if (meshes[k].visible) {
            launchedSlotMesh = meshes[k];
            break;
          }
        }
        if (this.raceMissiles < meshes.length) {
          meshes[slotIdx].visible = false;
        }
        // Sync all rack slots strictly to remaining raceMissiles
        for (let k = 0; k < meshes.length; k++) {
          meshes[k].visible = k < this.raceMissiles;
        }
      }

      const rocket = createBespokeBlenderMissile(this.planeDef.id, 1.38);

      // Punchy twin-layer plasma ignition plume on the launched futuristic rocket
      const plumeColor =
        this.planeDef.id === 'sokol_x_gold' || this.planeDef.id === 'thunder_s'
          ? 0xfbbf24
          : this.planeDef.id === 'typhoon_s' || this.planeDef.id === 'yastreb_m'
          ? 0x38e8ff
          : 0xff6a24;
      const plume = new THREE.Mesh(
        new THREE.ConeGeometry(0.26, 1.85, 10),
        new THREE.MeshBasicMaterial({
          color: plumeColor,
          transparent: true,
          opacity: 0.88,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      plume.rotation.x = Math.PI / 2;
      plume.position.z = 2.05;
      const innerPlume = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 1.05, 8),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 })
      );
      innerPlume.position.y = 0.28;
      plume.add(innerPlume);
      rocket.add(plume);

      if (this.playerRig) {
        this.playerRig.root.updateMatrixWorld(true);
        if (launchedSlotMesh) {
          launchedSlotMesh.getWorldPosition(rocket.position);
        } else {
          rocket.position.copy(this.playerRig.root.position);
        }
        rocket.quaternion.copy(this.playerRig.root.quaternion);
      }

      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(rocket.quaternion).normalize();
      const rightVec = new THREE.Vector3(1, 0, 0).applyQuaternion(rocket.quaternion).normalize();
      if (!launchedSlotMesh) {
        rocket.position.addScaledVector(rightVec, lateralOffsets[s] || 0);
        rocket.position.addScaledVector(forward, 3.4);
      } else {
        rocket.position.addScaledVector(forward, 0.9);
      }

      // Crisp launch ignition burst & subtle recoil kick so firing missiles feels visceral & distinct!
      this.spawnSmokePuff(rocket.position.clone(), false, 1.55, forward.clone().multiplyScalar(-18));
      this.cameraTrauma = Math.min(0.65, this.cameraTrauma + 0.14);
      this.fxGroup.add(rocket);

      const target = s === 0 ? primaryTarget : secondaryTarget;
      this.missiles.push({
        mesh: rocket,
        target,
        targetDrone: target ? null : fallbackDrone,
        vel: forward.multiplyScalar(335),
        life: 4.2,
        smokeAccum: 0,
      });
    }

    const lockedLabel = primaryTarget
      ? primaryTarget.name
      : fallbackDrone
      ? t.droneLockLabel
      : null;

    if (launchCount >= 2) {
      this.showBanner(
        lockedLabel ? t.salvoTwinTarget(lockedLabel) : t.salvoTwin,
        'gold',
        1.2
      );
    } else {
      this.showBanner(
        lockedLabel ? t.salvoSingleTarget(lockedLabel) : t.salvoSingle,
        'gold',
        1.1
      );
    }
    this.emitHud();
  }

  // EVENT LISTENERS
  private onKeyDown = (e: KeyboardEvent): void => {
    this.keys.add(e.code);
    if (
      e.code === 'KeyA' ||
      e.code === 'KeyD' ||
      e.code === 'KeyW' ||
      e.code === 'KeyS' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown'
    ) {
      // Yield phantom cursor lock immediately when keyboard flight controls are used
      this.mouseSteerActive = false;
    }
    if (this.mode !== 'playing' && this.mode !== 'countdown') return;
    if (e.repeat) return;
    if (this.mode !== 'playing') return;
    if (
      e.code === 'ShiftLeft' ||
      e.code === 'ShiftRight' ||
      e.code === 'KeyB'
    ) {
      e.preventDefault();
      this.triggerBoostAction();
    } else if (e.code === 'KeyR' || e.code === 'KeyE' || e.code === 'KeyF') {
      this.fireMissileAction();
    } else if (e.code === 'KeyQ') {
      this.triggerBarrelRoll(-1);
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onWindowBlur = (): void => {
    this.keys.clear();
    this.mouseSteerActive = false;
    this.mouseNormX = 0;
    this.mouseNormY = 0;
    this.lastPointerClientX = null;
    this.lastPointerClientY = null;
    this.touchSteer = { x: 0, y: 0, boost: false };
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    if (this.mode !== 'playing' && this.mode !== 'countdown') return;
    if (e.target instanceof HTMLElement && e.target.closest('button')) return;
    const prevX = this.lastPointerClientX;
    const prevY = this.lastPointerClientY;
    this.lastPointerClientX = e.clientX;
    this.lastPointerClientY = e.clientY;
    if (prevX === null || prevY === null) return;
    if (Math.hypot(e.clientX - prevX, e.clientY - prevY) < 6) return;

    const rect = this.container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    this.mouseNormX = THREE.MathUtils.clamp(nx, -1, 1);
    this.mouseNormY = THREE.MathUtils.clamp(ny, -1, 1);
    this.mouseSteerActive = true;
  };

  private onCanvasPointerDown = (e: PointerEvent): void => {
    if (this.mode !== 'playing') return;
    if (e.pointerType === 'touch') return;
    if (e.button === 0) {
      this.fireMissileAction();
    } else if (e.button === 2) {
      this.triggerBoostAction();
    }
  };

  private onCanvasPointerUp = (): void => {
    // No held autocannon fire
  };

  private onContextMenu = (e: MouseEvent): void => {
    if (this.mode === 'playing') e.preventDefault();
  };

  private onContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private animateSpaceWorld(dt: number): void {
    if (!this.worldGroup.visible || dt <= 0) return;
    const nowSec = performance.now() * 0.001;
    this.worldGroup.traverse((object) => {
      const spinRate = object.userData.spinRate;
      if (typeof spinRate === 'number' && spinRate !== 0) {
        object.rotation.y += spinRate * dt;
      }
      const driftRate = object.userData.driftRate;
      if (typeof driftRate === 'number' && driftRate !== 0) {
        object.position.x += driftRate * dt;
      }
      const orbit = object.userData.orbitAsteroid as
        | {
            baseX: number;
            baseY: number;
            baseZ: number;
            ampX: number;
            ampY: number;
            ampZ: number;
            speed: number;
            phase: number;
            rotX: number;
            rotY: number;
            rotZ: number;
          }
        | undefined;
      if (orbit) {
        const theta = nowSec * orbit.speed + orbit.phase;
        object.position.set(
          orbit.baseX + Math.sin(theta) * orbit.ampX,
          orbit.baseY + Math.cos(theta * 0.82 + 0.5) * orbit.ampY,
          orbit.baseZ + Math.sin(theta * 0.63 + 1.2) * orbit.ampZ
        );
        object.rotation.x += orbit.rotX * dt;
        object.rotation.y += orbit.rotY * dt;
        object.rotation.z += orbit.rotZ * dt;
      }
    });
  }

  private renderFrame(): void {
    if (this.composer) this.composer.render();
    else this.renderer.render(this.scene, this.camera);
  }

  private handleResize(): void {
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.composer?.setSize(w, h);
    this.renderFrame();
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (st === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 75);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const maxDt = this.isSoftwareGl ? 0.14 : 0.05;
    const rawDt = Math.min(maxDt, Math.max(0.001, (now - this.lastMs) / 1000));
    this.lastMs = now;

    this.update(rawDt);
    this.animateSpaceWorld(rawDt);
    this.renderFrame();
    this.scheduleNextTick();
  }

  private showBanner(text: string, tone: 'gold' | 'cyan' | 'rose', duration = 1.4): void {
    this.eventBanner = text;
    this.eventTone = tone;
    this.eventBannerTimer = duration;
  }

  private placeAircraftOnSpline(t: number, offX: number, offY: number): void {
    if (!this.playerRig) return;
    const clampedT = Math.min(0.999, Math.max(0.0005, t));
    this.world.spline.getPointAt(clampedT, _v1);
    this.world.spline.getTangentAt(clampedT, _tangent).normalize();
    _right.crossVectors(_tangent, WORLD_UP).normalize();
    _up.crossVectors(_right, _tangent).normalize();

    _v1.addScaledVector(_right, offX);
    _v1.addScaledVector(_up, offY);
    this.playerRig.root.position.copy(_v1);

    _v2.copy(_v1).add(_tangent);
    _mat4.lookAt(_v1, _v2, _up);
    _quat.setFromRotationMatrix(_mat4);
    this.playerRig.root.quaternion.copy(_quat);

    const wobbleActive = this.hitWobbleTime >= 0;
    const wobbleFade = wobbleActive ? Math.exp(-this.hitWobbleTime * 3.1) : 0;
    const wobblePhase = wobbleActive ? this.hitWobbleTime : 0;
    const impactRoll = wobbleActive
      ? this.hitWobbleDirection * this.hitWobbleStrength * Math.sin(wobblePhase * 17.5) * wobbleFade
      : 0;
    const impactYaw = wobbleActive
      ? this.hitWobbleDirection * 0.028 * Math.sin(wobblePhase * 11.5) * Math.exp(-wobblePhase * 3.7)
      : 0;
    const impactPitch = wobbleActive
      ? 0.018 * Math.cos(wobblePhase * 13.0) * Math.exp(-wobblePhase * 3.4)
      : 0;
    this.playerRig.root.rotateY(impactYaw);

    let extraRoll = this.bankRoll + impactRoll;
    if (this.barrelRollTimer > 0) {
      const p = 1 - this.barrelRollTimer / Math.max(0.15, this.barrelRollDuration);
      extraRoll += this.barrelRollDir * p * Math.PI * 2;
    }
    this.playerRig.root.rotateZ(-extraRoll);
    this.playerRig.root.rotateX(this.pitchAngle + impactPitch);
  }

  private animateAircraftParts(
    rig: AircraftRig | null,
    dt: number,
    speedNorm: number,
    boosting: boolean,
    bankInput = 0
  ): void {
    if (!rig) return;
    const roll = THREE.MathUtils.clamp(bankInput, -0.8, 0.8);
    rig.ailerons?.forEach((surface, index) => {
      const side = index === 0 ? -1 : 1;
      const target = side * roll * 0.34;
      surface.rotation.x = THREE.MathUtils.damp(surface.rotation.x, target, 9, dt);
    });
    const propSpin = this.mode === 'hangar' ? 2.4 : 28 + speedNorm * 24;
    for (const prop of rig.propellers) {
      prop.rotation.z += dt * propSpin;
    }
    const flicker = 0.85 + Math.sin(this.hangarClock * 42) * 0.18;
    const lenScale = (boosting ? 1.75 : 0.72 + speedNorm * 0.42) * flicker;
    for (const flame of rig.afterburners) {
      flame.scale.set(boosting ? 1.2 : 0.9, lenScale, boosting ? 1.2 : 0.9);
      const flameMaterial = flame.material as THREE.MeshBasicMaterial;
      flameMaterial.opacity = boosting
        ? 0.98
        : THREE.MathUtils.clamp(0.42 + Math.max(0, speedNorm) * 0.22, 0.38, 0.74);
    }
  }

  private spawnExplosion(pos: THREE.Vector3, huge: boolean): void {
    const group = new THREE.Group();
    group.position.copy(pos);

    // Multi-layered cinematic impact / takedown blast: blinding flash core + fiery plasma sphere + dual shock rings + hot shards + dark smoke!
    const fireball = new THREE.Mesh(
      new THREE.SphereGeometry(huge ? 2.9 : 1.75, 16, 12),
      new THREE.MeshBasicMaterial({
        color: huge ? 0xff6a1a : 0xf97316,
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const whiteFlash = new THREE.Mesh(
      new THREE.SphereGeometry(huge ? 1.55 : 0.95, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xfff8dc,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    fireball.add(whiteFlash);
    group.add(fireball);

    const shockRing = new THREE.Mesh(
      new THREE.TorusGeometry(huge ? 3.2 : 1.85, huge ? 0.42 : 0.28, 10, 28),
      new THREE.MeshBasicMaterial({
        color: huge ? 0x7dd3fc : 0xfef08a,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    shockRing.lookAt(this.camera.position);
    if (huge) {
      const innerRing = new THREE.Mesh(
        new THREE.TorusGeometry(2.1, 0.24, 8, 24),
        new THREE.MeshBasicMaterial({
          color: 0xfde047,
          transparent: true,
          opacity: 0.82,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      innerRing.rotation.x = Math.PI * 0.42;
      shockRing.add(innerRing);
    }
    group.add(shockRing);

    const shards: { mesh: THREE.Mesh; vel: THREE.Vector3 }[] = [];
    const shardGeo = new THREE.BoxGeometry(0.72, 0.34, 1.25);
    const hotShardMat = new THREE.MeshBasicMaterial({ color: 0xffb347 });
    const darkShardMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.82, roughness: 0.32 });
    const count = huge ? 18 : 8;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(shardGeo, i % 3 === 0 ? hotShardMat : darkShardMat);
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      group.add(m);
      const speed = huge ? 62 : 42;
      shards.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed,
          (Math.random() - 0.25) * speed * 0.8,
          (Math.random() - 0.5) * speed
        ),
      });
    }

    // Immediate billowing dark smoke burst for tactile impact weight
    const smokeCount = huge ? 4 : 2;
    for (let k = 0; k < smokeCount; k++) {
      this.spawnSmokePuff(
        pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 4)),
        true,
        huge ? 2.4 : 1.45
      );
    }

    this.fxGroup.add(group);
    this.explosions.push({ group, fireball, shockRing, shards, age: 0, maxAge: huge ? 0.86 : 0.52 });
  }

  private spawnSmokePuff(
    pos: THREE.Vector3,
    dark: boolean,
    scale = 1.0,
    windBack?: THREE.Vector3
  ): void {
    if (this.smokePuffs.length > 120) return;
    const shade = dark
      ? Math.random() < 0.55
        ? 0x181b22
        : 0x333b48
      : 0xe2e8f0;
    const baseOpacity = dark ? 0.68 : 0.42;
    const mat = new THREE.SpriteMaterial({
      map: this.smokeTex,
      color: shade,
      transparent: true,
      opacity: baseOpacity,
      depthWrite: false,
      rotation: Math.random() * Math.PI * 2,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.copy(pos);
    const startSize = (dark ? 2.6 : 1.9) * scale;
    sp.scale.set(startSize, startSize, 1);
    this.fxGroup.add(sp);

    const drift = new THREE.Vector3(
      (Math.random() - 0.5) * 4.5,
      2.2 + Math.random() * 4.2,
      (Math.random() - 0.5) * 4.5
    );
    if (windBack) drift.addScaledVector(windBack, -1);

    this.smokePuffs.push({
      mesh: sp,
      vel: drift,
      age: 0,
      maxAge: dark ? 1.05 + Math.random() * 0.35 : 0.58 + Math.random() * 0.2,
      kind: 'smoke',
      isFire: false,
      baseScale: startSize,
      rotVel: (Math.random() - 0.5) * 1.9,
      baseOpacity,
    });
  }

  private spawnFireBurstPuff(
    pos: THREE.Vector3,
    intensity: number,
    windBack?: THREE.Vector3
  ): void {
    if (this.smokePuffs.length > 135) return;

    // 1. Multi-layer volumetric flickering combustion tongue
    const isWhiteHot = Math.random() < 0.35;
    const flameOpacity = Math.min(0.95, 0.72 + intensity * 0.24);
    const flameMat = new THREE.SpriteMaterial({
      map: this.flameTex,
      color: isWhiteHot ? 0xfff5c0 : 0xff7b22,
      transparent: true,
      opacity: flameOpacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      rotation: (Math.random() - 0.5) * 0.85,
    });
    const sp = new THREE.Sprite(flameMat);
    sp.position.copy(pos);
    const baseScale = (1.9 + Math.random() * 0.95) * (0.75 + intensity * 0.62);
    sp.scale.set(baseScale, baseScale * 1.38, 1);
    this.fxGroup.add(sp);

    const fVel = new THREE.Vector3(
      (Math.random() - 0.5) * 3.8,
      1.6 + Math.random() * 3.5,
      (Math.random() - 0.5) * 3.8
    );
    if (windBack) fVel.addScaledVector(windBack, -1);

    this.smokePuffs.push({
      mesh: sp,
      vel: fVel,
      age: 0,
      maxAge: 0.2 + Math.random() * 0.14,
      kind: 'flame',
      isFire: true,
      baseScale,
      rotVel: (Math.random() - 0.5) * 3.4,
      baseOpacity: flameOpacity,
      stretchY: 1.38,
    });

    // 2. Whipping incandescent ember sparks!
    if (Math.random() < 0.55 + intensity * 0.35 && this.smokePuffs.length < 138) {
      const sparkMat = new THREE.SpriteMaterial({
        map: this.emberTex,
        color: Math.random() < 0.5 ? 0xfef08a : 0xf97316,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const spark = new THREE.Sprite(sparkMat);
      spark.position.copy(pos);
      const sSize = 0.72 + Math.random() * 0.55;
      spark.scale.set(sSize, sSize, 1);
      this.fxGroup.add(spark);
      const sVel = new THREE.Vector3(
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.35) * 11,
        (Math.random() - 0.5) * 14
      );
      if (windBack) sVel.addScaledVector(windBack, -1.45);
      this.smokePuffs.push({
        mesh: spark,
        vel: sVel,
        age: 0,
        maxAge: 0.26 + Math.random() * 0.18,
        kind: 'spark',
        isFire: true,
        baseScale: sSize,
        rotVel: 0,
        baseOpacity: 0.95,
      });
    }
  }

  private spawnPlayerHullDamageFx(dt: number): void {
    if (!this.playerRig || this.mode !== 'playing') return;
    const plan = computeHullDamageFxPlan(
      this.armor,
      this.hp,
      this.stats.maxHp,
      this.elapsedSec,
      this.fireSeed
    );
    if (!plan.emitSmoke && !plan.fireActive) return;

    const pPos = this.playerRig.root.position;
    const q = this.playerRig.root.quaternion;
    const backWash = _v2.set(0, 0, 26).applyQuaternion(q); // Whipping slipstream pushes soot & flames smoothly aft!

    if (plan.emitSmoke) {
      this.damageSmokeAccum += dt;
      if (this.damageSmokeAccum >= plan.smokeIntervalSec) {
        this.damageSmokeAccum = 0;
        _v1
          .set((Math.random() - 0.5) * 1.1, 0.2 + Math.random() * 0.3, 2.5)
          .applyQuaternion(q)
          .add(pPos);
        this.spawnSmokePuff(
          _v1,
          true,
          0.95 + (1 - this.hp / Math.max(1, this.stats.maxHp)) * 0.48,
          backWash
        );
      }
    }

    if (plan.fireActive && plan.fireIntensity > 0.05) {
      this.damageFireAccum += dt;
      if (this.damageFireAccum >= plan.fireIntervalSec) {
        this.damageFireAccum = 0;
        let lx = 0;
        let ly = 0.25;
        let lz = 1.9;
        if (plan.activeZone === 'left_wing') {
          lx = -2.1;
          ly = 0.1;
          lz = 0.6;
        } else if (plan.activeZone === 'right_wing') {
          lx = 2.1;
          ly = 0.1;
          lz = 0.6;
        } else if (plan.activeZone === 'tail_root') {
          lx = (Math.random() - 0.5) * 0.4;
          ly = 0.45;
          lz = 2.6;
        } else {
          lx = (Math.random() - 0.5) * 0.5;
          ly = 0.18;
          lz = 1.8;
        }
        _v1
          .set(lx + (Math.random() - 0.5) * 0.35, ly, lz)
          .applyQuaternion(q)
          .add(pPos);
        // Burning hardpoints shed their own soot plume as well as flame, rather than
        // concentrating every damage trail at the center of the tail.
        this.spawnSmokePuff(_v1, true, 0.72 + plan.fireIntensity * 0.42, backWash);
        this.spawnFireBurstPuff(_v1, plan.fireIntensity, backWash);
      }
    }
  }

  private findRankedLockTargets(): RivalUnit[] {
    if (!this.playerRig) return [];
    const pPos = this.playerRig.root.position;
    const pFwd = _v4.set(0, 0, -1).applyQuaternion(this.playerRig.root.quaternion).normalize();
    const candidates: { rival: RivalUnit; score: number }[] = [];

    for (const r of this.rivals) {
      if (r.state !== 'alive') continue;
      _v3.subVectors(r.rig.root.position, pPos);
      const dist = _v3.length();
      if (dist < 10 || dist > 460) continue;
      const dot = _v3.normalize().dot(pFwd);
      if (dot < 0.78) continue;
      candidates.push({ rival: r, score: dist * (1.25 - dot) });
    }
    candidates.sort((a, b) => a.score - b.score);
    return candidates.map((c) => c.rival);
  }

  private damageRival(rival: RivalUnit, dmg: number, fromMissile: boolean): void {
    if (rival.state !== 'alive') return;
    rival.hp -= dmg;

    let pan = 0;
    let distNorm = 0.35;
    if (this.playerRig) {
      const pPos = this.playerRig.root.position;
      _v3.subVectors(rival.rig.root.position, pPos);
      const dist = _v3.length();
      distNorm = THREE.MathUtils.clamp(dist / 420, 0, 1);
      _right.set(1, 0, 0).applyQuaternion(this.playerRig.root.quaternion);
      pan = THREE.MathUtils.clamp(_v3.dot(_right) / Math.max(24, dist * 0.45), -0.9, 0.9);
    }

    this.audio.playRivalHitImpact(pan, distNorm, rival.hp <= 0);

    if (rival.hp <= 0) {
      rival.state = 'crashing';
      rival.crashTimer = 4.2;
      rival.crashVel.set((Math.random() - 0.5) * 28, -22, -45);
      rival.crashSpin.set(2.4, 1.2, (Math.random() > 0.5 ? 1 : -1) * 5.8);
      this.kills++;
      this.takedownSeq++;
      this.takedownBadgeTimer = 1.65;

      const pos = rival.rig.root.position;
      this.spawnExplosion(pos, true);
      this.audio.playExplosion(fromMissile, pan);
      this.audio.playKillConfirm(pan);
      this.cameraTrauma = Math.min(1, this.cameraTrauma + (fromMissile ? 0.65 : 0.38));

      const t = getEngineStrings(this.lang);
      // TRUE CLOSE-UP CINEMATIC SLOW-MO TAKEDOWN on missile hit!
      if (fromMissile) {
        this.slowMoTimer = this.slowMoDuration;
        this.slowMoTargetRival = rival;
        this.slowMoFocus.copy(pos);
        for (let k = 0; k < 5; k++) {
          this.spawnSmokePuff(pos, true);
        }
        this.showBanner(t.missileHitKill(rival.name), 'gold', 2.2);
      } else {
        this.showBanner(t.targetDestroyed(rival.name), 'gold', 1.6);
      }
      this.emitHud();
    } else {
      this.spawnExplosion(rival.rig.root.position, false);
    }
  }

  private findBestLockTarget(): { rival: RivalUnit | null; distM: number } {
    if (!this.playerRig) return { rival: null, distM: 0 };
    const pPos = this.playerRig.root.position;
    const pFwd = _v4.set(0, 0, -1).applyQuaternion(this.playerRig.root.quaternion).normalize();

    let best: RivalUnit | null = null;
    let bestScore = Infinity;
    let bestDist = 0;

    for (const r of this.rivals) {
      if (r.state !== 'alive') continue;
      _v3.subVectors(r.rig.root.position, pPos);
      const dist = _v3.length();
      if (dist < 10 || dist > 460) continue;
      const dot = _v3.normalize().dot(pFwd);
      if (dot < 0.8) continue;
      const score = dist * (1.2 - dot);
      if (score < bestScore) {
        bestScore = score;
        best = r;
        bestDist = Math.round(dist);
      }
    }
    return { rival: best, distM: bestDist };
  }

  private findBestForwardDrone(): {
    drone: BuiltWorld['obstacles'][number] | null;
    distM: number;
  } {
    if (!this.playerRig) return { drone: null, distM: 0 };
    const pPos = this.playerRig.root.position;
    const pFwd = _v4.set(0, 0, -1).applyQuaternion(this.playerRig.root.quaternion).normalize();

    let best: BuiltWorld['obstacles'][number] | null = null;
    let bestScore = Infinity;
    let bestDist = 0;

    for (const obs of this.world.obstacles) {
      if (
        (obs.spec.kind !== 'drone_wave' && obs.spec.kind !== 'aa_flak_curtain') ||
        obs.spec.resolved ||
        !obs.group.visible
      )
        continue;
      _v3.subVectors(obs.group.position, pPos);
      const dist = _v3.length();
      if (dist < 14 || dist > 380) continue;
      const dot = _v3.normalize().dot(pFwd);
      if (dot < 0.82) continue;
      const score = dist * (1.2 - dot);
      if (score < bestScore) {
        bestScore = score;
        best = obs;
        bestDist = Math.round(dist);
      }
    }
    return { drone: best, distM: bestDist };
  }

  private update(rawDt: number): void {
    this.hangarClock += rawDt;
    if (this.hitWobbleTime >= 0) {
      this.hitWobbleTime += rawDt;
      if (this.hitWobbleTime > 1.05) {
        this.hitWobbleTime = -1;
        this.hitWobbleStrength = 0;
      }
    }
    if (this.eventBannerTimer > 0) {
      this.eventBannerTimer -= rawDt;
      if (this.eventBannerTimer <= 0) this.eventBanner = null;
    }
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= rawDt;
      if (this.hitFlashTimer <= 0) this.hitFlash = 'none';
    }
    if (this.takedownBadgeTimer > 0) {
      this.takedownBadgeTimer = Math.max(0, this.takedownBadgeTimer - rawDt);
    }

    // Slow-motion time dilation during dramatic close-up missile takedowns!
    let timeScale = 1.0;
    if (this.slowMoTimer > 0 && this.mode === 'playing') {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      timeScale = 0.22;
      if (this.slowMoTimer <= 0) {
        this.slowMoTargetRival = null;
      }
    }
    const dt = rawDt * timeScale;

    // Animated water ripples
    if (this.world.waterTex) {
      this.world.waterTex.offset.y = (this.world.waterTex.offset.y + dt * 0.14) % 1;
      this.world.waterTex.offset.x = (this.world.waterTex.offset.x + dt * 0.04) % 1;
    }

    if (this.coinComboTimer > 0) {
      this.coinComboTimer = Math.max(0, this.coinComboTimer - rawDt);
      if (this.coinComboTimer === 0) this.coinCombo = 0;
    }

    // Spin 3D Flys Coin medallions + animate realistic portal wormhole vortices & cargo interiors
    for (const u of this.world.portalVortexUniforms) {
      u.uTime.value = this.hangarClock;
    }
    if (this.world.cargoNode) {
      animateCargoInterior(this.world.cargoNode, this.hangarClock, rawDt);
    }
    for (const g of this.world.gates) {
      if (!g.passed) {
        g.innerMesh.rotation.y += dt * (g.kind === 'missile' ? 2.1 : 2.65);
      }
    }
    for (const obs of this.world.obstacles) {
      if (obs.spec.spinSpeed) {
        for (const pivot of obs.spinPivots) {
          pivot.rotation.z += dt * obs.spec.spinSpeed;
        }
      }
      if (
        obs.spec.kind === 'closing_blast_doors' &&
        obs.doorLeft &&
        obs.doorRight &&
        obs.doorBaseHalfGap
      ) {
        const amp = obs.spec.motionAmp ?? 6.2;
        const speed = obs.spec.motionSpeed ?? 2.2;
        const phase = obs.spec.motionPhase ?? 0;
        const jawClosure = Math.abs(Math.sin(this.elapsedSec * speed + phase)) * amp;
        const curHalfGap = Math.max(5.2, obs.doorBaseHalfGap - jawClosure);
        obs.doorLeft.position.x = -(curHalfGap + 8);
        obs.doorRight.position.x = curHalfGap + 8;
      }
      if (obs.spec.motionType && obs.spec.motionType !== 'static' && obs.spec.motionAmp) {
        const dyn = getDynamicObstacleOffsets(obs.spec, this.elapsedSec);
        const dx = dyn.offsetX - obs.spec.offsetX;
        const dy = dyn.offsetY - obs.spec.offsetY;
        obs.group.position
          .copy(obs.basePos)
          .addScaledVector(obs.rightVec, dx)
          .addScaledVector(obs.upVec, dy);
      }
    }
    for (const arr of this.world.animatedArrows) {
      const wave = (this.hangarClock * 1.9 + arr.phase) % 1;
      const shift = (wave - 0.5) * 2.2 * arr.dir;
      if (arr.axis === 'x') arr.obj.position.x = arr.basePos + shift;
      else if (arr.axis === 'y') arr.obj.position.y = arr.basePos + shift;
      else arr.obj.position.z = arr.basePos + shift;
      arr.mat.opacity = arr.baseOpacity * (0.55 + Math.sin(wave * Math.PI) * 0.45);
    }

    // =========================================================================
    // MODE 1: LIVE 3D HANGAR SHOWCASE (100% IDENTICAL AIRCRAFT PREVIEW!)
    // =========================================================================
    if (this.mode === 'hangar') {
      this.updateHangarShowcasePose(rawDt);
      return;
    }

    if (this.mode === 'podium') {
      this.podiumCeremony.update(rawDt, this.camera);
      return;
    }

    if (this.leftTrail) this.leftTrail.mesh.visible = true;
    if (this.rightTrail) this.rightTrail.mesh.visible = true;

    if (this.mode === 'paused' || this.mode === 'finished') {
      return;
    }

    // =========================================================================
    // MODE 2: EXPLICIT START GRID COUNTDOWN (3 - 2 - 1 - СТАРТ!)
    // =========================================================================
    if (this.mode === 'countdown') {
      this.countdownSec -= rawDt;
      const curInt = Math.ceil(this.countdownSec);
      if (curInt !== this.lastCountdownInt && curInt > 0 && curInt <= 3) {
        this.lastCountdownInt = curInt;
        this.audio.playCountdownPip(false);
        // Light up gantry pods sequentially!
        this.world.startLights.forEach((mat, i) => {
          mat.color.setHex(i < 4 - curInt ? 0xf59e0b : 0xef4444);
        });
        this.emitHud();
      }
      this.placeAircraftOnSpline(this.playerT, this.offsetX, this.offsetY);
      this.animateAircraftParts(this.playerRig, rawDt, 0.85, false, this.bankRoll);
      this.updateRivals(0.0001, true);
      this.updateChaseCamera(rawDt, 58);

      if (this.countdownSec <= 0) {
        this.mode = 'playing';
        this.world.startLights.forEach((mat) => mat.color.setHex(0x22c55e));
        this.audio.playCountdownPip(true);
        this.showBanner(getEngineStrings(this.lang).raceStart, 'gold', 1.8);
        this.emitHud();
      }
      return;
    }

    // =========================================================================
    // MODE 3: ACTIVE COMBAT AIR RACE (START -> FINISH + WEAPONS + SLOW-MO)
    // =========================================================================
    this.elapsedSec += dt;
    this.cameraTrauma = Math.max(0, this.cameraTrauma - rawDt * 1.8);
    if (this.barrelRollTimer > 0) this.barrelRollTimer = Math.max(0, this.barrelRollTimer - dt);
    if (this.missileCooldown > 0) this.missileCooldown = Math.max(0, this.missileCooldown - dt);
    if (this.obstacleHitCooldown > 0) {
      this.obstacleHitCooldown = Math.max(0, this.obstacleHitCooldown - rawDt);
    }

    // 1. Flight controls: DIRECT RESPONSIVE MOUSE CURSOR TRACKING + WASD / Arrows + Touch!
    const steerRight =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    const steerUp =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);

    const hasKeyboardOrTouch =
      steerRight !== 0 || steerUp !== 0 || this.touchSteer.x !== 0 || this.touchSteer.y !== 0;

    // One-tap latching afterburner: tactical burst drains at 35%/s and recharges slowly at 9.5%/s!
    if (this.boostLatched) {
      this.boosting = true;
      this.boostTimeSec += rawDt;
      this.nitroPct = Math.max(0, this.nitroPct - 35 * dt);
      if (this.nitroPct <= 0.5) {
        this.nitroPct = 0;
        this.boostLatched = false;
        this.boosting = false;
      }
    } else {
      this.boosting = false;
      this.nitroPct = Math.min(100, this.nitroPct + 7.5 * dt);
    }

    // 2. Speed & Skill Flow Bonus + Climb Airspeed Gamble vs Downhill "Горки" Dive Momentum + Water/Lava Skim Drag!
    this.flowBonusKmh = Math.max(0, this.flowBonusKmh - 6.0 * dt);
    const climbEffort =
      Math.max(0, this.velY * 0.42) + Math.max(0, (this.offsetY - 9) * 2.1);
    const offLineDrag = Math.max(0, (Math.abs(this.offsetX) - 24) * 0.8);
    const dangerSurface = getMapSurfaceDangerKind(this.mapDef);
    const surfaceSkimDrag =
      dangerSurface !== 'none' && this.offsetY < -10.5
        ? Math.min(38, (-10.5 - this.offsetY) * 4.5)
        : 0;
    const maneuverSpeedTax = Math.min(82, climbEffort + offLineDrag + surfaceSkimDrag);
    const diveMomentum = Math.min(36, Math.max(0, -this.velY * 0.46));
    const targetSpeed =
      (this.boosting
        ? this.stats.boostSpeedKmh + Math.min(14, this.flowBonusKmh * 0.3)
        : this.stats.topSpeedKmh + this.flowBonusKmh) +
      diveMomentum -
      maneuverSpeedTax;
    this.speedKmh = THREE.MathUtils.damp(this.speedKmh, targetSpeed, 2.8, dt);

    if (surfaceSkimDrag > 2 && this.playerRig) {
      this.surfaceSprayAccum += dt;
      if (this.surfaceSprayAccum >= 0.055) {
        this.surfaceSprayAccum = 0;
        const sprayPos = this.playerRig.root.position.clone();
        sprayPos.y -= 2.2;
        sprayPos.x += (Math.random() - 0.5) * 3.0;
        if (dangerSurface === 'lava') {
          this.spawnFireBurstPuff(sprayPos, 0.72);
        } else {
          this.spawnSmokePuff(sprayPos, false, 1.35);
        }
      }
    } else {
      this.surfaceSprayAccum = 0;
    }

    const agility = computeFlightAgility(this.planeDef.index, this.stats.handling);
    // Bespoke aerodynamic weight, inertia & roll feel per ship silhouette so every starship flies distinctly!
    const shipFeelById: Record<string, { latMult: number; vertMult: number; dampMult: number; rollDamp: number; bankMult: number }> = {
      strizh_1:     { latMult: 0.90, vertMult: 0.88, dampMult: 0.76, rollDamp: 7.5,  bankMult: 0.86 }, // Heavy Starfleet cruiser: stately smooth glide
      korsar_2:     { latMult: 0.96, vertMult: 0.92, dampMult: 0.84, rollDamp: 9.2,  bankMult: 0.92 }, // SR-71 Blackbird: high-speed straight stability
      typhoon_s:    { latMult: 1.08, vertMult: 1.06, dampMult: 1.12, rollDamp: 14.5, bankMult: 1.12 }, // Crimson Racer: snappy racing carve
      yastreb_m:    { latMult: 1.05, vertMult: 1.08, dampMult: 1.08, rollDamp: 13.8, bankMult: 1.08 }, // X-Wing: agile dogfighter pitch/roll
      valkyrie_gt:  { latMult: 1.12, vertMult: 1.10, dampMult: 1.18, rollDamp: 16.0, bankMult: 1.16 }, // Stealth Twin-Boom: featherweight razor reflexes
      buran_9:      { latMult: 0.94, vertMult: 0.95, dampMult: 0.82, rollDamp: 8.6,  bankMult: 0.90 }, // Armored Corvette: weighty confident inertia
      phantom_x:    { latMult: 0.98, vertMult: 1.00, dampMult: 0.90, rollDamp: 10.2, bankMult: 0.95 }, // Heavy Gunship: rock-steady weapons platform
      mirage_v:     { latMult: 1.10, vertMult: 1.06, dampMult: 1.15, rollDamp: 16.5, bankMult: 1.18 }, // Glossy Needle Interceptor: ultra-low-drag snap roll
      thunder_s:    { latMult: 1.12, vertMult: 1.12, dampMult: 1.14, rollDamp: 15.2, bankMult: 1.12 }, // SR-72 Darkstar: hypersonic precision sweep
      sokol_x_gold: { latMult: 1.14, vertMult: 1.14, dampMult: 1.22, rollDamp: 15.8, bankMult: 1.10 }, // Flagship Zenith: effortless apex control
    };
    const feel = shipFeelById[this.planeDef.id] ?? { latMult: 1, vertMult: 1, dampMult: 1, rollDamp: 12, bankMult: 1 };
    const latSpeed = agility.lateralSpeed * feel.latMult;
    const vertSpeed = agility.verticalSpeed * feel.vertMult;
    const responseDamp = agility.responseDamping * feel.dampMult;
    let visualRollInput = 0;
    let visualPitchInput = 0;

    if (hasKeyboardOrTouch) {
      this.mouseSteerActive = false;
    }

    if (this.mouseSteerActive && !hasKeyboardOrTouch) {
      const targetOffX = THREE.MathUtils.clamp(this.mouseNormX * 38, -38, 38);
      const targetOffY = THREE.MathUtils.clamp(this.mouseNormY * 22, -18, 24);
      const desiredVelX = THREE.MathUtils.clamp(
        (targetOffX - this.offsetX) * agility.mouseGain,
        -latSpeed,
        latSpeed
      );
      const desiredVelY = THREE.MathUtils.clamp(
        (targetOffY - this.offsetY) * agility.mouseGain,
        -vertSpeed,
        vertSpeed
      );
      this.velX = THREE.MathUtils.damp(this.velX, desiredVelX, responseDamp, dt);
      this.velY = THREE.MathUtils.damp(this.velY, desiredVelY, responseDamp, dt);
      visualRollInput = THREE.MathUtils.clamp(this.velX / (latSpeed * 0.62), -1, 1);
      visualPitchInput = THREE.MathUtils.clamp(this.velY / (vertSpeed * 0.6), -1, 1);
    } else {
      const inputX = THREE.MathUtils.clamp(steerRight + this.touchSteer.x, -1, 1);
      const inputY = THREE.MathUtils.clamp(steerUp + this.touchSteer.y, -1, 1);
      this.velX = THREE.MathUtils.damp(this.velX, inputX * latSpeed, responseDamp, dt);
      this.velY = THREE.MathUtils.damp(this.velY, inputY * vertSpeed, responseDamp, dt);
      visualRollInput = inputX;
      visualPitchInput = inputY;
    }

    // Unexpected mid-flight wind gusts, thermal updrafts & storm turbulence moments!
    for (const ev of getTrackSurpriseEvents(this.mapDef.difficultyTier, this.lang)) {
      if (!this.firedSurpriseIds.has(ev.id) && this.playerT >= ev.triggerT) {
        this.firedSurpriseIds.add(ev.id);
        this.velX += ev.impulseX;
        this.velY += ev.impulseY;
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.42);
        this.showBanner(ev.banner, ev.tone, 1.8);
      }
    }

    this.offsetX = THREE.MathUtils.clamp(this.offsetX + this.velX * dt, -38, 38);
    this.offsetY = THREE.MathUtils.clamp(this.offsetY + this.velY * dt, -18, 24);

    this.bankRoll = THREE.MathUtils.damp(this.bankRoll, visualRollInput * agility.maxBankRad * feel.bankMult, feel.rollDamp, dt);
    this.pitchAngle = THREE.MathUtils.damp(this.pitchAngle, visualPitchInput * agility.maxPitchRad, feel.rollDamp * 0.92, dt);

    // Advance along Start -> Finish spline (speedKmh * 0.32 units/sec gives crisp 45..60s)
    const worldSpeedUnits = this.speedKmh * 0.32;
    this.prevPlayerT = this.playerT;
    this.playerT += (worldSpeedUnits * dt) / this.world.splineLength;

    // 3. Explicit FINISH LINE check (ONLY crossing the real Finish Gantry ends a winning race!)
    if (this.playerT >= 0.992) {
      this.playerT = 0.992;
      this.finishRace(true, true);
      return;
    }

    this.placeAircraftOnSpline(this.playerT, this.offsetX, this.offsetY);
    this.animateAircraftParts(this.playerRig, dt, this.speedKmh / 450, this.boosting, this.bankRoll);

    // Keep only the infinitely distant sky dome centered around the player.
    // The production ambient particle layer now contains fixed world-space stars and must not follow the aircraft.
    if (this.playerRig) {
      this.world.skyMesh.position.copy(this.playerRig.root.position);
      this.playerRig.root.updateMatrixWorld(true);
      this.playerRig.wingtipLeft.getWorldPosition(_v3);
      this.playerRig.wingtipRight.getWorldPosition(_v4);
      if (!this.trailsPrimed) {
        this.resetTrail(this.leftTrail, _v3);
        this.resetTrail(this.rightTrail, _v4);
        this.trailsPrimed = true;
      }
      const w = this.boosting ? 0.36 : 0.2;
      this.updateTrail(this.leftTrail, _v3, w);
      this.updateTrail(this.rightTrail, _v4, w);

      // Update per-map square cargo capture & jagged electric plasma discharge tractor beam (no stunt required!)
      const cn = this.world.cargoNode;
      if (cn && cn.state !== 'collected') {
        const shipPos = this.playerRig.root.position;
        if (cn.state === 'waiting') {
          const dist = shipPos.distanceTo(cn.crateGroup.position);
          if (dist <= cn.captureRadius) {
            cn.state = 'pulling';
            cn.pullProgress = 0;
            cn.pullStartPos.copy(cn.crateGroup.position);
            this.audio.playCoinPickup(2);
          }
        }
        if (cn.state === 'pulling') {
          cn.pullProgress = Math.min(1, cn.pullProgress + dt / 0.56);
          const ease = cn.pullProgress * cn.pullProgress * (3 - 2 * cn.pullProgress);
          cn.crateGroup.position.lerpVectors(cn.pullStartPos, shipPos, ease);
          cn.crateGroup.rotation.y += dt * 7.5;
          cn.crateGroup.rotation.x += dt * 4.2;
          cn.crateGroup.scale.setScalar(Math.max(0.18, 1 - ease * 0.78));
          this.tractorBeam.update(shipPos, cn.crateGroup.position, this.hangarClock);

          if (cn.pullProgress >= 1) {
            cn.state = 'collected';
            cn.crateGroup.visible = false;
            this.tractorBeam.hide();
            this.encounterBonusFlys += cn.manifest.bonusFlys;
            this.nitroPct = Math.min(100, this.nitroPct + 18);
            this.audio.playMissilePickup();
            const label =
              this.lang === 'en'
                ? `CARGO COLLECTED · ${cn.manifest.nameEn}`
                : `ГРУЗ СОБРАН · ${cn.manifest.nameRu}`;
            this.showBanner(label, 'cyan', 1.35);
            this.emitHud();
          }
        }
      } else {
        this.tractorBeam.hide();
      }
    }

    // BIOME-SPECIFIC LIVE EFFECTS:
    const bannerStr = getEngineStrings(this.lang);
    // Map 2 (Военная База): live ground explosions & upward air-defense rocket launches ("кипиш")
    if (this.mapDef.theme === 'abandoned_base') {
      for (const ev of this.world.militaryBlastEvents) {
        if (!ev.triggered && this.playerT >= ev.t - 0.045) {
          ev.triggered = true;
          if (ev.kind === 'explosion') {
            this.spawnExplosion(ev.pos, true);
            this.spawnExplosion(ev.pos.clone().add(new THREE.Vector3(12, 4, -10)), true);
            for (let k = 0; k < 4; k++) {
              this.spawnSmokePuff(ev.pos, true);
            }
            this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.26);
            this.audio.playExplosion(false);
            this.showBanner(bannerStr.baseExplosion, 'rose', 1.3);
          } else {
            // Live skyward barrage rocket plume + bright tracer soaring upward!
            this.spawnExplosion(ev.pos, false);
            for (let k = 0; k < 5; k++) {
              this.spawnSmokePuff(ev.pos.clone().add(new THREE.Vector3(0, k * 6, 0)), false);
            }
            const bolt = new THREE.Mesh(this.enemyBoltGeo, this.enemyBoltMat);
            bolt.position.copy(ev.pos);
            bolt.scale.set(2.2, 2.2, 2.2);
            bolt.lookAt(ev.pos.clone().add(new THREE.Vector3(0, 1, 0)));
            this.fxGroup.add(bolt);
            this.tracers.push({
              mesh: bolt,
              vel: new THREE.Vector3(0, 165, -25),
              fromPlayer: false,
              damage: 0,
              life: 2.0,
            });
            this.showBanner(bannerStr.baseAaLaunch, 'gold', 1.25);
          }
        }
      }
    }

    // Map 5 (Мегаполис Заката): dramatic blinding solar horizon glare waves!
    if (this.mapDef.theme === 'city_sunset') {
      if (this.glareWarnCooldown > 0) this.glareWarnCooldown = Math.max(0, this.glareWarnCooldown - rawDt);
      const pulse = 0.28 + 0.65 * Math.pow(Math.max(0, Math.sin(this.elapsedSec * 0.95 + this.playerT * 11)), 2);
      this.sunGlare = THREE.MathUtils.clamp(pulse, 0, 0.92);
      if (this.sunGlare > 0.72 && this.glareWarnCooldown <= 0) {
        this.glareWarnCooldown = 7.5;
        this.showBanner(bannerStr.sunsetGlare, 'gold', 1.3);
      }
    } else {
      this.sunGlare = 0;
    }

    // Map 8 (Штормовые Дирижабли): Underwater Hydro-Tunnel dive & climb-out fog/alerts
    if (this.mapDef.theme === 'storm' && this.playerRig) {
      const py = this.playerRig.root.position.y;
      const nowUnderwater = py < 52;
      if (nowUnderwater !== this.underwaterMode) {
        this.underwaterMode = nowUnderwater;
        if (this.scene.fog instanceof THREE.FogExp2) {
          if (nowUnderwater) {
            this.scene.fog.color.setHex(0x062f42);
            this.scene.fog.density = 0.00105;
            this.scene.background = new THREE.Color(0x062f42);
            if (!this.underwaterBannerShown) {
              this.underwaterBannerShown = true;
              this.showBanner(bannerStr.underwaterDive, 'cyan', 1.7);
            }
          } else {
            this.scene.fog.color.setHex(this.mapDef.palette.fogColor);
            this.scene.fog.density = this.mapDef.palette.fogDensity;
            this.scene.background = new THREE.Color(this.mapDef.palette.fogColor);
            if (this.playerT > 0.63 && !this.surfacedBannerShown) {
              this.surfacedBannerShown = true;
              this.showBanner(bannerStr.underwaterSurface, 'cyan', 1.7);
            }
          }
        }
      }
      if (nowUnderwater && this.playerT >= 0.54 && this.playerT <= 0.64 && !this.climbWarnShown) {
        this.climbWarnShown = true;
        this.showBanner(bannerStr.bulkheadWarn, 'rose', 2.0);
      }
    } else {
      this.underwaterMode = false;
    }

    // 4. Missile Target Lock (Zero autocannon — missiles only on planes 3..10, can also lock patrol drones!)
    const prevLockKey = this.lockedTarget
      ? `r:${this.lockedTarget.id}`
      : this.lockedDrone
      ? `d:${this.lockedDrone.spec.id}`
      : null;
    const canLock = this.stats.hasMissiles || this.raceMissiles > 0;
    const lockRes = canLock ? this.findBestLockTarget() : { rival: null, distM: 0 };
    this.lockedTarget = lockRes.rival;
    if (!this.lockedTarget && canLock) {
      const droneRes = this.findBestForwardDrone();
      this.lockedDrone = droneRes.drone;
      this.lockedDistM = droneRes.distM;
    } else {
      this.lockedDrone = null;
      this.lockedDistM = canLock ? lockRes.distM : 0;
    }
    const nextLockKey = this.lockedTarget
      ? `r:${this.lockedTarget.id}`
      : this.lockedDrone
      ? `d:${this.lockedDrone.spec.id}`
      : null;
    if (nextLockKey && nextLockKey !== prevLockKey) {
      this.audio.playTargetLock();
    }

    // 5. Collect Spinning 3D Flys Coins (+10 Flys + Nitro boost on pickup!) & Check Obstacles!
    this.checkBonusRings();
    if (this.checkObstacles()) {
      return;
    }

    // Track player's actual world velocity vector so rival guns & AA turrets can lead moving targets!
    const clampedTForVel = Math.min(0.999, Math.max(0.0005, this.playerT));
    this.world.spline.getTangentAt(clampedTForVel, _tangent).normalize();
    _right.crossVectors(_tangent, WORLD_UP).normalize();
    _up.crossVectors(_right, _tangent).normalize();
    this.playerWorldVel
      .copy(_tangent)
      .multiplyScalar(worldSpeedUnits)
      .addScaledVector(_right, this.velX)
      .addScaledVector(_up, this.velY);

    if (this.incomingAlertTimer > 0) {
      this.incomingAlertTimer = Math.max(0, this.incomingAlertTimer - rawDt);
    }

    // 6. Update Rivals, AA Defense Turrets, Enemy Missiles, Projectiles, Damage Smoke/Fire & Explosions
    this.updateRivals(dt, false);
    this.updateTurrets(dt);
    this.updateCombatProjectiles(dt);
    this.spawnPlayerHullDamageFx(dt);
    this.updateExplosionsAndSmoke(dt);

    // 7. Dynamic Camera (with subtle slow-mo focus pull on missile takedowns!)
    const targetFov = this.slowMoTimer > 0 ? 50 : this.boosting ? 65 : 58;
    this.updateChaseCamera(rawDt, targetFov);
    this.audio.updateEngine(
      this.speedKmh / 420,
      this.boosting,
      this.slowMoTimer > 0,
      THREE.MathUtils.clamp(this.bankRoll * 0.85, -0.5, 0.5)
    );

    this.hudAccum += rawDt;
    if (this.hudAccum >= 0.08) {
      this.hudAccum = 0;
      this.emitHud();
    }
  }

  private checkBonusRings(): void {
    if (!this.playerRig) return;
    const pPos = this.playerRig.root.position;
    for (const g of this.world.gates) {
      if (g.passed) continue;
      const nearAlongSpline = Math.abs(this.playerT - g.t) < 0.008;
      if (nearAlongSpline) {
        const dist = pPos.distanceTo(g.center);
        if (dist <= g.radius * 1.45) {
          g.passed = true;
          g.group.visible = false;
          if (g.kind === 'missile') {
            const pickupRes = tryCollectTrackMissile(this.raceMissiles, this.stats.missileCarryCap);
            if (pickupRes.collected) {
              this.missilesCollectedCount++;
              this.raceMissiles = pickupRes.nextMissiles;
              this.tempPickedMissiles++;
              if (this.playerRig && this.playerRig.missileMeshes[this.raceMissiles - 1]) {
                this.playerRig.missileMeshes[this.raceMissiles - 1].visible = true;
              }
              this.showBanner(getEngineStrings(this.lang).missilePickup, 'gold', 1.25);
            } else if (this.stats.hasMissiles) {
              this.showBanner(
                getEngineStrings(this.lang).missileRackFull(this.stats.missileCarryCap),
                'cyan',
                1.1
              );
            }
            this.nitroPct = Math.min(100, this.nitroPct + 12);
            this.audio.playMissilePickup();
            this.emitHud();
          } else {
            this.ringsPassed++;
            this.coinComboTimer = 3.2;
            this.audio.playCoinPickup(this.coinCombo);
            this.coinCombo++;
            this.nitroPct = Math.min(100, this.nitroPct + 10);
            this.flowBonusKmh = Math.min(36, this.flowBonusKmh + 9);
            this.speedKmh = Math.min(this.stats.boostSpeedKmh + 14, this.speedKmh + 16);
            this.showBanner(getEngineStrings(this.lang).coinPickup, 'gold', 0.85);
            this.emitHud();
          }
        }
      } else if (this.playerT > g.t + 0.012) {
        g.passed = true;
      }
    }
  }

  private checkObstacles(): boolean {
    if (!this.playerRig || this.mode !== 'playing') return false;
    const t = getEngineStrings(this.lang);
    for (const obs of this.world.obstacles) {
      const effectiveBankRoll = this.barrelRollTimer > 0 ? 0.85 : this.bankRoll;
      const res = evaluateObstacleInteraction(
        this.playerT,
        this.prevPlayerT,
        this.offsetX,
        this.offsetY,
        obs.spec,
        this.elapsedSec,
        effectiveBankRoll
      );
      if (res.outcome === 'none') continue;

      obs.spec.resolved = true;

      if (res.outcome === 'clean_pass') {
        this.cleanStuntsPassed++;
        this.nitroPct = Math.min(100, this.nitroPct + (res.nitroBonus ?? 9));
        const surge = res.speedImpulseKmh ?? 16;
        this.flowBonusKmh = Math.min(48, this.flowBonusKmh + surge * 0.65);
        this.speedKmh = Math.min(this.stats.boostSpeedKmh + 26, this.speedKmh + surge);
        if (res.liftVelY) {
          this.velY = THREE.MathUtils.clamp(this.velY + res.liftVelY, -54, 58);
        }
        if (res.flysBonus) {
          this.encounterBonusFlys += res.flysBonus;
        }
        if (res.missileBonus) {
          if (obs.bonusVisual) obs.bonusVisual.visible = false;
          const pickupRes = tryCollectTrackMissile(this.raceMissiles, this.stats.missileCarryCap);
          if (pickupRes.collected) {
            this.missilesCollectedCount++;
            this.raceMissiles = pickupRes.nextMissiles;
            this.tempPickedMissiles++;
            if (this.playerRig && this.playerRig.missileMeshes[this.raceMissiles - 1]) {
              this.playerRig.missileMeshes[this.raceMissiles - 1].visible = true;
            }
          }
          this.audio.playMissilePickup();
        }

        if (res.rewardKind === 'tunnel_missile') {
          this.showBanner(t.tunnelMissileReward, 'gold', 1.45);
        } else if (res.rewardKind === 'underpass_skim') {
          this.audio.playConvoySkim();
          this.showBanner(t.underpassSkimReward, 'gold', 1.35);
        } else if (res.rewardKind === 'aurora_weave') {
          this.audio.playLaserClear();
          this.showBanner(t.auroraWeaveClear, 'cyan', 1.35);
        } else if (res.rewardKind === 'climb_ridge') {
          this.audio.playRingPass();
          this.showBanner(t.climbRidgeClear, 'cyan', 1.25);
        } else if (res.rewardKind === 'roller_crest') {
          this.audio.playRingPass();
          this.showBanner(t.rollerCrestBoost, 'cyan', 1.25);
        } else if (res.rewardKind === 'knife_edge') {
          this.audio.playLaserClear();
          this.showBanner(t.knifeEdgeReward, 'gold', 1.35);
        } else if (res.rewardKind === 'wall_boost') {
          this.audio.playThermalUpdraft();
          this.showBanner(t.wallBoostReward, 'cyan', 1.35);
        } else if (res.rewardKind === 'razor_slot') {
          this.audio.playLaserClear();
          this.showBanner(t.razorSlotClear, 'cyan', 1.2);
        } else if (res.rewardKind === 'blast_doors') {
          this.audio.playLaserClear();
          this.showBanner(t.blastDoorsClear, 'cyan', 1.2);
        } else if (res.rewardKind === 'jetstream') {
          this.audio.playThermalUpdraft();
          this.showBanner(t.jetstreamBoost, 'cyan', 1.3);
        } else if (res.rewardKind === 'thermal') {
          this.audio.playThermalUpdraft();
          this.showBanner(t.thermalUpdraft, 'cyan', 1.25);
        } else if (res.rewardKind === 'convoy_skim') {
          this.audio.playConvoySkim();
          this.showBanner(t.convoySkim, 'gold', 1.35);
        } else if (res.rewardKind === 'laser') {
          this.audio.playLaserClear();
          this.showBanner(t.laserClear, 'cyan', 1.15);
        } else if (res.rewardKind === 'chevron') {
          this.audio.playRingPass();
          this.showBanner(t.chevronBoost, 'cyan', 1.15);
        } else if (res.rewardKind === 'reef_slalom') {
          this.audio.playLaserClear();
          this.showBanner(t.reefSlalomClear, 'cyan', 1.3);
        } else if (res.rewardKind === 'lantern_switchback') {
          this.audio.playRingPass();
          this.showBanner(t.lanternSwitchbackClear, 'gold', 1.3);
        } else if (res.rewardKind === 'fortress_shield') {
          this.audio.playLaserClear();
          this.showBanner(t.fortressShieldClear, 'cyan', 1.3);
        } else if (res.rewardKind === 'root_weave') {
          this.audio.playThermalUpdraft();
          this.showBanner(t.rootWeaveClear, 'cyan', 1.25);
        } else if (res.rewardKind === 'citadel_fan') {
          this.audio.playLaserClear();
          this.showBanner(t.citadelFanClear, 'cyan', 1.25);
        } else if (res.rewardKind === 'habitat_spokes') {
          this.audio.playRingPass();
          this.showBanner(t.habitatSpokesClear, 'gold', 1.25);
        } else if (res.rewardKind === 'nova_wreckage') {
          this.audio.playThermalUpdraft();
          this.showBanner(t.novaWreckageClear, 'cyan', 1.2);
        } else if (res.rewardKind === 'bazaar_terraces') {
          this.audio.playRingPass();
          this.showBanner(t.bazaarTerracesClear, 'gold', 1.25);
        } else if (res.rewardKind === 'horizon_shards') {
          this.audio.playLaserClear();
          this.showBanner(t.horizonShardsClear, 'cyan', 1.3);
        } else if (res.rewardKind === 'chronos_gears') {
          this.audio.playLaserClear();
          this.showBanner(t.chronosGearsClear, 'gold', 1.25);
        } else if (res.rewardKind === 'phantom_beacons') {
          this.audio.playThermalUpdraft();
          this.showBanner(t.phantomBeaconsClear, 'cyan', 1.25);
        } else {
          this.audio.playRingPass();
          this.showBanner(t.cleanPass, 'cyan', 1.15);
        }
        this.emitHud();
      } else if (res.outcome === 'near_miss') {
        this.nearMissesCount++;
        this.nitroPct = Math.min(100, this.nitroPct + (res.nitroBonus ?? 8));
        const surge = res.speedImpulseKmh ?? 8;
        this.flowBonusKmh = Math.min(40, this.flowBonusKmh + Math.max(5, surge * 0.55));
        if (res.liftVelY) {
          this.velY = THREE.MathUtils.clamp(this.velY + res.liftVelY, -50, 52);
        }
        if (res.rewardKind === 'drone_dodge' || res.rewardKind === 'flak_dodge') {
          this.audio.playLaserClear();
          this.showBanner(t.droneEvaded, 'cyan', 1.1);
        } else if (res.rewardKind === 'thermal' || res.rewardKind === 'jetstream') {
          this.audio.playThermalUpdraft();
          this.showBanner(t.jetstreamBoost, 'cyan', 1.05);
        } else if (res.rewardKind === 'reef_slalom') {
          this.audio.playLaserClear();
          this.showBanner(t.reefSlalomNear, 'cyan', 1.05);
        } else if (res.rewardKind === 'lantern_switchback') {
          this.audio.playRingPass();
          this.showBanner(t.lanternSwitchbackNear, 'gold', 1.05);
        } else if (res.rewardKind === 'fortress_shield') {
          this.audio.playLaserClear();
          this.showBanner(t.fortressShieldNear, 'cyan', 1.05);
        } else if (res.rewardKind === 'root_weave') {
          this.audio.playThermalUpdraft();
          this.showBanner(t.rootWeaveNear, 'cyan', 1.0);
        } else if (res.rewardKind === 'citadel_fan') {
          this.audio.playLaserClear();
          this.showBanner(t.citadelFanNear, 'cyan', 1.0);
        } else if (res.rewardKind === 'habitat_spokes') {
          this.audio.playRingPass();
          this.showBanner(t.habitatSpokesNear, 'gold', 1.0);
        } else if (res.rewardKind === 'nova_wreckage') {
          this.audio.playThermalUpdraft();
          this.showBanner(t.novaWreckageNear, 'cyan', 1.0);
        } else if (res.rewardKind === 'bazaar_terraces') {
          this.audio.playRingPass();
          this.showBanner(t.bazaarTerracesNear, 'gold', 1.0);
        } else if (res.rewardKind === 'horizon_shards') {
          this.audio.playLaserClear();
          this.showBanner(t.horizonShardsNear, 'cyan', 1.0);
        } else if (res.rewardKind === 'chronos_gears') {
          this.audio.playLaserClear();
          this.showBanner(t.chronosGearsNear, 'gold', 1.0);
        } else if (res.rewardKind === 'phantom_beacons') {
          this.audio.playThermalUpdraft();
          this.showBanner(t.phantomBeaconsNear, 'cyan', 1.0);
        } else {
          this.showBanner(t.nearMiss, 'cyan', 0.95);
        }
        this.emitHud();
      } else if (res.outcome === 'hit' && (obs.spec.lethal || this.obstacleHitCooldown <= 0)) {
        if (obs.spec.kind === 'drone_wave' || obs.spec.kind === 'aa_flak_curtain') {
          obs.group.visible = false;
          this.spawnExplosion(obs.group.position, false);
        }
        if (obs.spec.lethal || res.damage >= 999) {
          this.armor = 0;
          this.hp = 0;
          this.hitFlash = 'hull';
          this.hitFlashTimer = 0.45;
          this.cameraTrauma = 1;
          this.spawnExplosion(this.playerRig.root.position, true);
          this.audio.playExplosion(true);
          this.showBanner(t.lavaFatal, 'rose', 2.0);
          this.emitHud();
          this.finishRace(false, false);
          return true;
        }
        this.obstacleHitsCount++;
        this.obstacleHitCooldown = 1.05;
        this.offsetX = THREE.MathUtils.clamp(this.offsetX + res.pushX * 0.45, -37, 37);
        this.offsetY = THREE.MathUtils.clamp(this.offsetY + res.pushY * 0.35, -17, 23);
        this.velX += res.pushX * 1.4;
        this.velY += res.pushY;
        // Keep forward flight momentum on hit — subtle speed dip & crisp wobble instead of stalling!
        this.flowBonusKmh *= 0.65;
        this.speedKmh = Math.max(this.stats.topSpeedKmh * 0.88, this.speedKmh * 0.94);
        this.hitWobbleTime = 0;
        this.hitWobbleStrength = 0.165;
        this.hitWobbleDirection = res.pushX >= 0 ? 1 : -1;

        const prevObsArmor = this.armor;
        const dmgRes = applyIncomingDamage(this.armor, this.hp, res.damage);
        this.armor = dmgRes.nextArmor;
        this.hp = dmgRes.nextHp;
        if (dmgRes.hpLost > 0) {
          this.fireSeed = (this.fireSeed * 1664525 + 1013904223) & 0xffff;
        }
        const obsPan = THREE.MathUtils.clamp(
          Math.sign(obs.spec.offsetX - this.offsetX) * 0.55,
          -0.85,
          0.85
        );
        this.hitFlash = dmgRes.armorLost > 0 ? 'armor' : 'hull';
        this.hitFlashTimer = 0.28;
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.65);
        if (prevObsArmor > 0 && dmgRes.nextArmor === 0) {
          this.audio.playArmorBreak(obsPan);
          this.showBanner(t.armorBroken, 'rose', 1.5);
        } else {
          this.audio.playArmorHit(dmgRes.nextArmor > 0, obsPan, true);
          this.showBanner(t.obstacleHit, 'rose', 1.25);
        }
        this.spawnExplosion(this.playerRig.root.position, false);
        this.emitHud();

        if (dmgRes.destroyed) {
          this.spawnExplosion(this.playerRig.root.position, true);
          this.audio.playExplosion(true);
          this.finishRace(false, false);
          return true;
        }
      }
    }
    return false;
  }

  private updateRivals(dt: number, freezeAtStart: boolean): void {
    const pPos = this.playerRig?.root.position;
    if (!freezeAtStart && this.rivalFireGlobalCooldown > 0) {
      this.rivalFireGlobalCooldown = Math.max(0, this.rivalFireGlobalCooldown - dt);
    }

    for (const r of this.rivals) {
      if (r.state === 'dead') continue;

      if (r.state === 'crashing') {
        r.crashTimer -= dt;
        r.crashVel.y -= 28 * dt; // Gravity pulls burning rival down!
        r.rig.root.position.addScaledVector(r.crashVel, dt);
        r.rig.root.rotation.x += r.crashSpin.x * dt;
        r.rig.root.rotation.z += r.crashSpin.z * dt;
        this.spawnSmokePuff(r.rig.root.position, true);

        if (r.rig.root.position.y <= 3 || r.crashTimer <= 0) {
          this.spawnExplosion(r.rig.root.position, true);
          r.state = 'dead';
          r.rig.root.visible = false;
        }
        continue;
      }

      let targetKmh = r.baseSpeedKmh;
      if (!freezeAtStart) {
        const effectiveAggression = Math.max(
          this.mapDef.rivalAggression,
          Math.min(0.95, 0.34 + this.planeDef.index * 0.064)
        );
        r.wobblePhase += dt * (1.65 + effectiveAggression * 0.55);

        // Top aces surge periodically to challenge P1/P2; backmarkers surge rarely
        if (r.boosting) {
          r.boostTimer -= dt;
          if (r.boostTimer <= 0) {
            r.boosting = false;
            r.boostCooldown =
              r.rankIndex <= 1 ? 5.2 + ((r.id * 1.37) % 2.8) : 9.5 + ((r.id * 1.6) % 3.5);
          }
        } else {
          r.boostCooldown -= dt;
          if (r.boostCooldown <= 0 && this.mode === 'playing') {
            r.boosting = true;
            r.boostTimer = r.rankIndex <= 1 ? 2.4 + (r.id % 2) * 0.65 : 1.5;
          }
        }

        targetKmh = computeRivalTargetSpeedKmh({
          rivalBaseSpeedKmh: r.baseSpeedKmh,
          rivalT: r.splineT,
          playerT: this.playerT,
          playerSpeedKmh: this.speedKmh,
          playerTopSpeedKmh: this.stats.topSpeedKmh,
          playerBoostSpeedKmh: this.stats.boostSpeedKmh,
          playerBoosting: this.boosting,
          rivalBoosting: r.boosting,
          aggression: effectiveAggression,
          rankIndex: r.rankIndex,
        });
        const units = targetKmh * 0.32;
        r.splineT = Math.min(0.996, r.splineT + (units * dt) / this.world.splineLength);
        if (r.splineT >= 0.992) r.finished = true;

        // Rival AI fires ONLY FORWARD when chasing behind the player (calibrated intensity across all 10 tracks)
        const profile = getMapDifficultyProfile(this.mapDef.difficultyTier);
        const combat = computeCombatIntensityProfile(this.planeDef.index, this.mapDef.difficultyTier);
        const startGraceClear = this.elapsedSec >= 6.5 && this.playerT >= 0.1;
        r.fireCooldown -= dt;
        if (
          r.fireCooldown <= 0 &&
          this.rivalFireGlobalCooldown <= 0 &&
          pPos &&
          this.mode === 'playing' &&
          startGraceClear
        ) {
          this.world.spline.getTangentAt(Math.min(0.999, Math.max(0.001, r.splineT)), _tangent);
          if (
            canEnemyFireForward(
              r.splineT,
              this.playerT,
              r.rig.root.position,
              _tangent,
              pPos,
              28,
              340
            )
          ) {
            const dist = r.rig.root.position.distanceTo(pPos);
            r.fireCooldown = Math.max(
              1.35,
              ((2.45 - effectiveAggression * 0.55) * profile.enemyFireIntervalMul + Math.random() * 0.55) *
                combat.rivalCooldownMul
            );
            this.rivalFireGlobalCooldown = combat.globalFireGapSec;
            const boltSpeed = combat.boltSpeed;
            const tof = dist / boltSpeed;
            const isManeuvering = Math.hypot(this.velX, this.velY) >= 16 || this.barrelRollTimer > 0;
            const spread = combat.aimSpread * (isManeuvering ? 1.32 : 1.0);
            const aimTarget = _v1
              .copy(pPos)
              .addScaledVector(this.playerWorldVel, tof * (isManeuvering ? 0.68 : 0.90));
            aimTarget.x += (Math.random() - 0.5) * spread;
            aimTarget.y += (Math.random() - 0.5) * spread * 0.72;
            aimTarget.z += (Math.random() - 0.5) * spread;
            const dir = aimTarget.sub(r.rig.root.position).normalize();

            for (let bIdx = 0; bIdx < combat.burstCount; bIdx++) {
              const bolt = new THREE.Mesh(this.enemyBoltGeo, this.enemyBoltMat);
              bolt.position.copy(r.rig.root.position).addScaledVector(dir, bIdx * 11);
              bolt.lookAt(bolt.position.clone().add(dir));
              this.fxGroup.add(bolt);
              this.tracers.push({
                mesh: bolt,
                vel: dir.clone().multiplyScalar(boltSpeed),
                fromPlayer: false,
                damage: profile.enemyBurstDamage * combat.tierDamageMul,
                life: 1.55,
              });
            }
          } else {
            r.fireCooldown = 0.42;
          }
        }
      }

      const waveX = freezeAtStart ? r.offsetX : Math.sin(r.wobblePhase) * 16 + (r.offsetX > 0 ? 6 : -6);
      const waveY = freezeAtStart ? r.offsetY : Math.cos(r.wobblePhase * 0.85) * 7;
      const clampedT = Math.min(0.999, Math.max(0.001, r.splineT));
      this.world.spline.getPointAt(clampedT, _v1);
      this.world.spline.getTangentAt(clampedT, _tangent).normalize();
      _right.crossVectors(_tangent, WORLD_UP).normalize();
      _up.crossVectors(_right, _tangent).normalize();

      _v1.addScaledVector(_right, waveX);
      _v1.addScaledVector(_up, waveY);
      r.rig.root.position.copy(_v1);

      _v2.copy(_v1).add(_tangent);
      _mat4.lookAt(_v1, _v2, _up);
      _quat.setFromRotationMatrix(_mat4);
      r.rig.root.quaternion.copy(_quat);
      if (!freezeAtStart) {
        r.rig.root.rotateZ(-Math.cos(r.wobblePhase) * 0.32);
      }
      this.animateAircraftParts(r.rig, dt, targetKmh / 440, r.boosting, r.rig.root.rotation.z);
    }

    // Telegraphed Enemy Homing Missile Attacks (Maps 1..10): chasing rivals OR forward AA defense turrets lock on!
    if (!freezeAtStart && pPos && this.mode === 'playing' && this.elapsedSec >= 9.0 && this.playerT >= 0.14) {
      const profile = getMapDifficultyProfile(this.mapDef.difficultyTier);
      const combat = computeCombatIntensityProfile(this.planeDef.index, this.mapDef.difficultyTier);
      if (profile.enemyRocketIntervalSec > 0) {
        this.enemyRocketCooldown -= dt;
        if (this.enemyRocketCooldown <= 0) {
          this.enemyRocketCooldown =
            profile.enemyRocketIntervalSec * (0.88 + Math.random() * 0.22) * combat.rocketCooldownMul;
          const shooter = this.rivals.find((r) => {
            if (r.state !== 'alive') return false;
            this.world.spline.getTangentAt(Math.min(0.999, Math.max(0.001, r.splineT)), _tangent);
            return canEnemyFireForward(
              r.splineT,
              this.playerT,
              r.rig.root.position,
              _tangent,
              pPos,
              36,
              390
            );
          });
          const rocketDmg = profile.enemyRocketDamage * combat.tierDamageMul;
          if (shooter) {
            this.spawnEnemyHomingMissile(shooter.rig.root.position, pPos, rocketDmg);
          } else if (this.playerT >= 0.18) {
            // Forward AA turrets intercept leaders across all 10 tracks!
            const forwardTurret = this.world.turrets.find((turret) => {
              const aheadT = turret.t - this.playerT;
              return aheadT > 0.016 && aheadT < 0.09 && turret.pos.distanceTo(pPos) <= 440;
            });
            if (forwardTurret) {
              this.spawnEnemyHomingMissile(forwardTurret.pos, pPos, rocketDmg);
            } else {
              this.enemyRocketCooldown = 1.2;
            }
          } else {
            this.enemyRocketCooldown = 1.2;
          }
        }
      }
    }
  }

  private spawnEnemyHomingMissile(origin: THREE.Vector3, pPos: THREE.Vector3, damage: number): void {
    const rocket = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 3.0, 8),
      new THREE.MeshBasicMaterial({ color: 0xff3b30 })
    );
    body.rotation.x = Math.PI / 2;
    rocket.add(body);

    const plume = new THREE.Mesh(
      new THREE.ConeGeometry(0.45, 2.4, 8),
      new THREE.MeshBasicMaterial({ color: 0xffae00 })
    );
    plume.rotation.x = Math.PI / 2;
    plume.position.z = 2.4;
    rocket.add(plume);

    rocket.position.copy(origin);
    const dir = _v1.subVectors(pPos, origin).normalize();
    rocket.lookAt(origin.clone().add(dir));
    this.fxGroup.add(rocket);

    this.enemyMissiles.push({
      mesh: rocket,
      vel: dir.clone().multiplyScalar(340),
      damage,
      life: 2.55,
      smokeAccum: 0,
      evaded: false,
    });
    this.incomingAlertTimer = 2.0;
    this.showBanner(getEngineStrings(this.lang).incomingMissile, 'rose', 1.4);
    this.emitHud();
  }

  private updateTurrets(dt: number): void {
    if (!this.playerRig || this.mode !== 'playing') return;
    if (this.elapsedSec < 6.5 || this.playerT < 0.1) return;
    const pPos = this.playerRig.root.position;
    const profile = getMapDifficultyProfile(this.mapDef.difficultyTier);
    const combat = computeCombatIntensityProfile(this.planeDef.index, this.mapDef.difficultyTier);
    const isManeuvering = Math.hypot(this.velX, this.velY) >= 16 || this.barrelRollTimer > 0;

    for (const turret of this.world.turrets) {
      const aheadT = turret.t - this.playerT;
      if (aheadT <= 0.005 || aheadT > 0.068) continue;

      turret.cooldown -= dt;
      if (turret.cooldown > 0) continue;

      const dist = turret.pos.distanceTo(pPos);
      if (dist < 62 || dist > 380) continue;

      turret.cooldown = Math.max(1.2, 1.75 * profile.enemyFireIntervalMul * combat.turretCooldownMul);
      const boltSpeed = combat.boltSpeed;
      const tof = dist / boltSpeed;
      const aimPos = _v1
        .copy(pPos)
        .addScaledVector(this.playerWorldVel, tof * (isManeuvering ? 0.68 : 0.90));
      const spread = combat.aimSpread * (isManeuvering ? 1.32 : 1.05);
      aimPos.x += (Math.random() - 0.5) * spread;
      aimPos.y += (Math.random() - 0.5) * spread * 0.72;

      const dir = aimPos.sub(turret.pos).normalize();
      for (let bIdx = 0; bIdx < combat.burstCount; bIdx++) {
        const bolt = new THREE.Mesh(this.enemyBoltGeo, this.enemyBoltMat);
        bolt.position.copy(turret.pos).addScaledVector(dir, bIdx * 10);
        bolt.lookAt(bolt.position.clone().add(dir));
        this.fxGroup.add(bolt);
        this.tracers.push({
          mesh: bolt,
          vel: dir.clone().multiplyScalar(boltSpeed),
          fromPlayer: false,
          damage: profile.enemyBurstDamage * 0.86 * combat.tierDamageMul,
          life: 1.55,
        });
      }
    }
  }

  private applyPlayerCombatHit(
    rawDamage: number,
    pPos: THREE.Vector3,
    heavy: boolean,
    sourcePos?: THREE.Vector3
  ): boolean {
    const prevArmor = this.armor;
    const isManeuvering = Math.hypot(this.velX, this.velY) >= 16 || this.barrelRollTimer > 0;
    const defense = getBoostCombatDefense(this.boosting, this.speedKmh, isManeuvering);
    const effectiveDamage = rawDamage * defense.damageMultiplier;
    const res = applyIncomingDamage(this.armor, this.hp, effectiveDamage);
    this.armor = res.nextArmor;
    this.hp = res.nextHp;
    if (res.hpLost > 0) {
      this.fireSeed = (this.fireSeed * 1664525 + 1013904223) & 0xffff;
    }

    let pan = 0;
    if (sourcePos && this.playerRig) {
      _right.set(1, 0, 0).applyQuaternion(this.playerRig.root.quaternion);
      _v3.subVectors(sourcePos, pPos);
      pan = THREE.MathUtils.clamp(_v3.dot(_right) / 36, -0.9, 0.9);
    }

    // Impact feedback deliberately does not modify speedKmh, velX/velY or playerWorldVel.
    // Enemy rocket hits may briefly time-dilate, but never zero or reset the aircraft's momentum.
    this.hitWobbleTime = 0;
    this.hitWobbleStrength = heavy ? 0.18 : 0.105;
    this.hitWobbleDirection = pan >= 0 ? -1 : 1;
    this.hitFlash = res.armorLost > 0 ? 'armor' : 'hull';
    this.hitFlashTimer = heavy ? 0.38 : 0.26;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + (heavy ? 0.65 : 0.4));
    this.audio.playArmorHit(res.nextArmor > 0, pan, heavy);
    if (heavy) {
      // Enemy homing missile strike: brief impact time-dilation and a dedicated
      // close, directional pressure/metal tearing sound. This is not a kill-cam.
      this.audio.playIncomingMissileImpact(pan);
      this.slowMoTimer = Math.max(this.slowMoTimer, 0.42);
      this.slowMoTargetRival = null;
      this.slowMoFocus.copy(pPos);
      this.spawnExplosion(pPos, false);
    } else {
      // Crisp plasma spark/fire burst on light hits so every impact looks visceral without stopping the jet
      this.spawnFireBurstPuff(pPos, 0.75, _v2.set(pan * 10, 2, 18));
    }

    const t = getEngineStrings(this.lang);
    if (prevArmor > 0 && res.nextArmor === 0) {
      this.audio.playArmorBreak(pan);
      this.showBanner(t.armorBroken, 'rose', 1.6);
    } else if (heavy) {
      this.showBanner(
        res.armorLost > 0
          ? t.armorAbsorbed(Math.round(res.armorLost))
          : t.hullDirectHit,
        res.armorLost > 0 ? 'cyan' : 'rose',
        1.2
      );
    }
    this.emitHud();

    if (res.destroyed) {
      this.spawnExplosion(pPos, true);
      this.audio.playExplosion(true, pan);
      this.finishRace(false, false);
      return true;
    }
    return false;
  }

  private updateCombatProjectiles(dt: number): void {
    const pPos = this.playerRig?.root.position;
    const isManeuvering = Math.hypot(this.velX, this.velY) >= 16 || this.barrelRollTimer > 0;
    const boostDef = getBoostCombatDefense(this.boosting, this.speedKmh, isManeuvering);

    // 1. Update Enemy Flak & Rival Plasma Bolts
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const b = this.tracers[i];
      b.life -= dt;
      b.mesh.position.addScaledVector(b.vel, dt);

      let remove = b.life <= 0;
      if (!remove && b.fromPlayer) {
        for (const r of this.rivals) {
          if (r.state !== 'alive') continue;
          if (b.mesh.position.distanceToSquared(r.rig.root.position) < 62) {
            this.damageRival(r, b.damage, false);
            remove = true;
            break;
          }
        }
      } else if (!remove && !b.fromPlayer && pPos && this.barrelRollTimer <= 0 && this.slowMoTimer <= 0) {
        if (b.mesh.position.distanceToSquared(pPos) < boostDef.enemyBoltHitDistSq) {
          remove = true;
          if (this.applyPlayerCombatHit(b.damage, pPos, false, b.mesh.position)) {
            return;
          }
        }
      }

      if (remove) {
        this.fxGroup.remove(b.mesh);
        this.tracers.splice(i, 1);
      }
    }

    // 1b. Update Enemy Homing Missiles (can be dodged with [Q] barrel roll OR outrun with Afterburner!)
    for (let i = this.enemyMissiles.length - 1; i >= 0; i--) {
      const em = this.enemyMissiles[i];
      em.life -= dt;
      em.smokeAccum += dt;
      if (em.smokeAccum >= 0.045) {
        em.smokeAccum = 0;
        this.spawnSmokePuff(em.mesh.position, true);
      }

      if (pPos && !em.evaded) {
        if (this.barrelRollTimer > 0) {
          em.evaded = true;
          this.showBanner(getEngineStrings(this.lang).missileEvaded, 'cyan', 1.15);
        } else {
          const toPlayer = _v1.subVectors(pPos, em.mesh.position);
          if (this.boosting && toPlayer.dot(em.vel) < 0) {
            em.evaded = true;
            this.incomingAlertTimer = Math.min(this.incomingAlertTimer, 0.2);
            this.showBanner(getEngineStrings(this.lang).missileOutrun, 'cyan', 1.15);
          } else {
            const desired = toPlayer.normalize();
            const curDir = em.vel.clone().normalize();
            curDir.lerp(desired, Math.min(1, dt * boostDef.enemyMissileTurnRate)).normalize();
            em.vel.copy(curDir).multiplyScalar(boostDef.enemyMissileSpeedUnits);
            em.mesh.lookAt(em.mesh.position.clone().add(curDir));
          }
        }
      }

      em.mesh.position.addScaledVector(em.vel, dt);

      let remove = em.life <= 0;
      if (!remove && !em.evaded && pPos && this.slowMoTimer <= 0) {
        if (em.mesh.position.distanceToSquared(pPos) < boostDef.enemyMissileHitDistSq) {
          remove = true;
          this.incomingAlertTimer = 0;
          if (this.applyPlayerCombatHit(em.damage, pPos, true, em.mesh.position)) {
            return;
          }
        }
      }

      if (remove) {
        this.fxGroup.remove(em.mesh);
        this.enemyMissiles.splice(i, 1);
      }
    }

    // 2. Update Homing Missiles (tracks rivals or patrol drones actively + leaves white smoke trail!)
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      m.life -= dt;
      m.smokeAccum += dt;
      if (m.smokeAccum >= 0.03) {
        m.smokeAccum = 0;
        this.spawnSmokePuff(m.mesh.position, false);
      }

      if (m.target && m.target.state === 'alive') {
        const desired = _v1.subVectors(m.target.rig.root.position, m.mesh.position).normalize();
        const curDir = m.vel.clone().normalize();
        curDir.lerp(desired, Math.min(1, dt * 8.5)).normalize();
        m.vel.copy(curDir).multiplyScalar(365);
        m.mesh.lookAt(m.mesh.position.clone().add(curDir));
      } else if (m.targetDrone && !m.targetDrone.spec.resolved && m.targetDrone.group.visible) {
        const desired = _v1.subVectors(m.targetDrone.group.position, m.mesh.position).normalize();
        const curDir = m.vel.clone().normalize();
        curDir.lerp(desired, Math.min(1, dt * 8.0)).normalize();
        m.vel.copy(curDir).multiplyScalar(365);
        m.mesh.lookAt(m.mesh.position.clone().add(curDir));
      }

      m.mesh.position.addScaledVector(m.vel, dt);

      let detonated = m.life <= 0;
      if (!detonated) {
        for (const r of this.rivals) {
          if (r.state !== 'alive') continue;
          if (m.mesh.position.distanceToSquared(r.rig.root.position) < 120) {
            this.damageRival(r, 999, true); // Instant dramatic missile kill + Slow-Mo!
            detonated = true;
            break;
          }
        }
      }
      if (!detonated) {
        for (const obs of this.world.obstacles) {
          if (
            (obs.spec.kind !== 'drone_wave' && obs.spec.kind !== 'aa_flak_curtain') ||
            obs.spec.resolved ||
            !obs.group.visible
          )
            continue;
          if (m.mesh.position.distanceToSquared(obs.group.position) < 130) {
            obs.spec.resolved = true;
            obs.group.visible = false;
            this.encounterBonusFlys += 15;
            this.spawnExplosion(obs.group.position, false);
            this.audio.playExplosion(false);
            this.showBanner(getEngineStrings(this.lang).droneDestroyed, 'gold', 1.35);
            this.emitHud();
            detonated = true;
            break;
          }
        }
      }

      if (detonated) {
        this.fxGroup.remove(m.mesh);
        this.missiles.splice(i, 1);
      }
    }
  }

  private updateExplosionsAndSmoke(dt: number): void {
    for (let i = this.explosions.length - 1; i >= 0; i--) {
      const e = this.explosions[i];
      e.age += dt;
      const p = Math.min(1, e.age / e.maxAge);
      e.fireball.scale.setScalar(1 + p * 2.1);
      (e.fireball.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.64 * Math.pow(1 - p, 1.8));
      e.shockRing.scale.setScalar(1 + p * 4.6);
      (e.shockRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.72 * Math.pow(1 - p, 1.4));
      for (const s of e.shards) {
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.rotation.x += dt * 6;
        s.mesh.rotation.y += dt * 4;
      }
      if (e.age >= e.maxAge) {
        this.fxGroup.remove(e.group);
        this.explosions.splice(i, 1);
      }
    }

    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const s = this.smokePuffs[i];
      s.age += dt;
      const p = Math.min(1, s.age / s.maxAge);
      s.mesh.position.addScaledVector(s.vel, dt);
      const mat = s.mesh.material;
      if (s.rotVel !== 0) {
        mat.rotation += s.rotVel * dt;
      }
      if (s.kind === 'flame') {
        const stretch = s.stretchY ?? 1.35;
        const w = s.baseScale * (1 + p * 0.45) * (1 - p * 0.55);
        s.mesh.scale.set(w, w * stretch, 1);
        mat.opacity = Math.max(0, (1 - p) * s.baseOpacity);
      } else if (s.kind === 'spark') {
        const w = s.baseScale * (1 - p * 0.65);
        s.mesh.scale.set(w, w, 1);
        mat.opacity = Math.max(0, (1 - p * p) * s.baseOpacity);
      } else {
        const w = s.baseScale * (1 + p * 2.45);
        s.mesh.scale.set(w, w, 1);
        mat.opacity = Math.max(0, Math.pow(1 - p, 1.25) * s.baseOpacity);
      }
      if (s.age >= s.maxAge) {
        this.fxGroup.remove(s.mesh);
        mat.dispose();
        this.smokePuffs.splice(i, 1);
      }
    }
  }

  private snapFlightCamera(): void {
    if (!this.playerRig) return;
    this.playerRig.root.updateMatrixWorld(true);
    const pPos = this.playerRig.root.position;
    const clampedT = Math.min(0.999, Math.max(0.0005, this.playerT));
    this.world.spline.getTangentAt(clampedT, _tangent).normalize();
    _right.crossVectors(_tangent, WORLD_UP).normalize();
    _up.crossVectors(_right, _tangent).normalize();

    // Heroic over-the-tail chase camera framing
    const isPortrait = this.camera.aspect < 0.9;
    const followDist = isPortrait ? 11.4 : 8.6;
    const camUp = isPortrait ? 3.2 : 2.55;
    _v1.copy(pPos).addScaledVector(_tangent, -followDist).addScaledVector(_up, camUp);
    this.camera.position.copy(_v1);
    _v2.copy(pPos).addScaledVector(_tangent, 24).addScaledVector(_up, 0.9);
    this.camera.lookAt(_v2);
    this.cameraFov = isPortrait ? 64 : 58;
    this.camera.fov = this.cameraFov;
    this.camera.updateProjectionMatrix();
  }

  private updateChaseCamera(dt: number, targetFov: number): void {
    if (!this.playerRig) return;
    this.playerRig.root.updateMatrixWorld(true);
    const pPos = this.playerRig.root.position;
    const clampedT = Math.min(0.999, Math.max(0.0005, this.playerT));
    this.world.spline.getTangentAt(clampedT, _tangent).normalize();
    _right.crossVectors(_tangent, WORLD_UP).normalize();
    _up.crossVectors(_right, _tangent).normalize();

    // CINEMATIC CLOSE-UP SLOW-MO MISSILE KILL CAM!
    if (
      this.slowMoTimer > 0 &&
      this.slowMoTargetRival &&
      this.slowMoTargetRival.state !== 'dead'
    ) {
      const rivalPos = this.slowMoTargetRival.rig.root.position;
      this.slowMoFocus.copy(rivalPos);

      // Blend smoothly back behind the player over the last 0.35s of slow-mo
      const blendOut = this.slowMoTimer < 0.35 ? this.slowMoTimer / 0.35 : 1;
      const orbitPhase = (this.slowMoDuration - this.slowMoTimer) * 0.85;
      const sideSign = this.slowMoTargetRival.id % 2 === 0 ? 1 : -1;

      _v3
        .copy(rivalPos)
        .addScaledVector(_right, sideSign * (10.5 - orbitPhase * 2.2))
        .addScaledVector(_up, 3.6 + Math.sin(orbitPhase * 1.4) * 1.1)
        .addScaledVector(_tangent, -9.2 + orbitPhase * 3.5);

      const followDist = this.boosting ? 10.2 : 8.8;
      _v1
        .copy(pPos)
        .addScaledVector(_tangent, -followDist)
        .addScaledVector(_up, 2.65);

      _v4.copy(_v1).lerp(_v3, blendOut);
      const camLerp = 1 - Math.exp(-11.0 * dt);
      this.camera.position.lerp(_v4, camLerp);

      if (this.cameraTrauma > 0.01) {
        const sh = this.cameraTrauma * this.cameraTrauma * 0.45;
        this.camera.position.x += (Math.random() - 0.5) * sh;
        this.camera.position.y += (Math.random() - 0.5) * sh;
      }

      _v2.copy(pPos).addScaledVector(_tangent, 24).addScaledVector(_up, 1.05);
      _v2.lerp(rivalPos, blendOut);
      this.camera.lookAt(_v2);

      const killFov = THREE.MathUtils.lerp(64, 44, blendOut);
      this.cameraFov = THREE.MathUtils.damp(this.cameraFov, killFov, 8.5, dt);
      if (Math.abs(this.camera.fov - this.cameraFov) > 0.05) {
        this.camera.fov = this.cameraFov;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    // SILKY-SMOOTH ZERO-JITTER OVER-THE-TAIL CHASE CAM:
    // Lock longitudinal position strictly to pPos along _tangent (eliminates 100% of dt-lag ship jitter!),
    // while smoothly damping ONLY local follow distance, lateral bank swing, and vertical pitch lift!
    this.camClock += dt;
    const isPortrait = this.camera.aspect < 0.9;
    const baseDist = isPortrait ? 11.4 : 8.8;
    const targetDist = this.boosting ? baseDist + 1.15 : baseDist;
    const camUp = isPortrait ? 3.2 : 2.65;

    this.camSmoothFollowDist = THREE.MathUtils.damp(this.camSmoothFollowDist, targetDist, 7.5, dt);
    this.camSmoothBankShift = THREE.MathUtils.damp(this.camSmoothBankShift, -this.bankRoll * 1.15, 9.5, dt);
    this.camSmoothPitchLift = THREE.MathUtils.damp(this.camSmoothPitchLift, -this.pitchAngle * 0.85, 9.5, dt);

    this.camera.position
      .copy(pPos)
      .addScaledVector(_tangent, -this.camSmoothFollowDist)
      .addScaledVector(_up, camUp + this.camSmoothPitchLift)
      .addScaledVector(_right, this.camSmoothBankShift);

    // Smooth sinusoidal damped impact camera kick ONLY on real hits/launches (ZERO random frame-to-frame jitter!)
    if (this.cameraTrauma > 0.01) {
      const sh = this.cameraTrauma * this.cameraTrauma * 0.42;
      this.camera.position.addScaledVector(_right, Math.sin(this.camClock * 38.0) * sh);
      this.camera.position.addScaledVector(_up, Math.cos(this.camClock * 44.0) * sh * 0.72);
    }

    _v2.copy(pPos).addScaledVector(_tangent, 24).addScaledVector(_up, 0.85);
    if (this.slowMoTimer > 0) {
      _v2.lerp(this.slowMoFocus, 0.55);
    }
    this.camera.lookAt(_v2);

    const baseFov = isPortrait ? 64 : 58;
    const chaseTargetFov = this.slowMoTimer > 0 ? 50 : this.boosting ? baseFov + 7 : Math.max(baseFov, targetFov);
    this.cameraFov = THREE.MathUtils.damp(this.cameraFov, chaseTargetFov, 6.5, dt);
    if (Math.abs(this.camera.fov - this.cameraFov) > 0.05) {
      this.camera.fov = this.cameraFov;
      this.camera.updateProjectionMatrix();
    }
  }

  private computePlacement(): number {
    let ahead = 0;
    for (const r of this.rivals) {
      if (r.state === 'alive' && r.splineT > this.playerT) ahead++;
      else if (r.finished) ahead++;
    }
    return 1 + ahead;
  }

  private finishRace(survived: boolean, reachedFinish: boolean): void {
    this.audio.stopEngine();
    const placement = survived && reachedFinish ? this.computePlacement() : 6;
    const isPodium = shouldShowPodiumCeremony(survived, reachedFinish, placement);
    this.audio.playFinishFanfare(isPodium);

    if (isPodium) {
      this.enterPodiumCeremony(placement as PodiumRank);
    } else {
      this.mode = 'finished';
    }
    this.emitHud();

    const finalArmorPct = this.stats.maxArmor > 0 ? Math.round((this.armor / this.stats.maxArmor) * 100) : 0;
    const missionEval = evaluateMissionProgress(this.mapDef.id, {
      survived,
      reachedFinish,
      placement,
      kills: this.kills,
      ringsPassed: this.ringsPassed,
      coinsCollected: this.ringsPassed,
      stuntsPassed: this.cleanStuntsPassed,
      nearMisses: this.nearMissesCount,
      barrelRolls: this.barrelRollsCount,
      finalArmorPct,
      boostTimeSec: this.boostTimeSec,
      obstacleHits: this.obstacleHitsCount,
      missilesCollected: this.missilesCollectedCount,
    });
    if (missionEval.completed) {
      this.audio.playMissionComplete();
    }

    this.callbacks.onRaceFinished({
      mapId: this.mapDef.id,
      planeId: this.planeDef.id,
      placement,
      finishTimeSec: Number(this.elapsedSec.toFixed(1)),
      survived,
      reachedFinish,
      kills: this.kills,
      ringsPassed: this.ringsPassed,
      coinsCollected: this.ringsPassed,
      encounterFlys: this.encounterBonusFlys,
      stuntsPassed: this.cleanStuntsPassed,
      nearMisses: this.nearMissesCount,
      barrelRolls: this.barrelRollsCount,
      finalArmorPct,
      boostTimeSec: Number(this.boostTimeSec.toFixed(1)),
      obstacleHits: this.obstacleHitsCount,
      missilesCollected: this.missilesCollectedCount,
      ammoUsed: 0,
      missilesUsed: Math.min(this.startMissiles, this.hangarMissilesFired),
    });
  }

  private computeUpcomingRouteHint(): UpcomingRouteHint | null {
    if (this.mode !== 'playing') return null;
    const str = getEngineStrings(this.lang);
    const dangerSurface = getMapSurfaceDangerKind(this.mapDef);

    // 1. High-priority risk/reward Missile Pickups approaching ahead
    for (const g of this.world.gates) {
      if (g.passed || g.kind !== 'missile') continue;
      const dt = g.t - this.playerT;
      if (dt < 0.004 || dt > 0.075) continue;
      if (g.challengeKind === 'high_climb') {
        return { kind: 'rocket_high', dir: 'up', label: str.hintRocketHigh, tone: 'cyan' };
      }
      if (g.challengeKind === 'low_dive') {
        if (dangerSurface === 'lava') {
          return { kind: 'rocket_lava', dir: 'down', label: str.hintRocketLava, tone: 'red' };
        }
        if (dangerSurface === 'water') {
          return { kind: 'rocket_water', dir: 'down', label: str.hintRocketWater, tone: 'red' };
        }
        return { kind: 'rocket_low', dir: 'down', label: str.hintRocketLow, tone: 'gold' };
      }
      return {
        kind: 'tunnel_rocket',
        dir: g.center.x >= (this.playerRig?.root.position.x ?? 0) ? 'right' : 'left',
        label: str.hintTunnelRocket,
        tone: 'gold',
      };
    }

    // 2. Signature set-piece directional cues approaching ahead (blocked ridges, secret tunnels, bridge underpasses)
    for (const o of this.world.obstacles) {
      if (o.spec.resolved) continue;
      const dt = o.spec.t - this.playerT;
      if (dt < 0.003 || dt > 0.062) continue;
      if (o.spec.kind === 'blocked_climb_ridge') {
        return { kind: 'climb_ridge', dir: 'up', label: str.hintClimbRidge, tone: 'cyan' };
      }
      if (o.spec.kind === 'tunnel_shortcut_missile') {
        return {
          kind: 'tunnel_rocket',
          dir: o.spec.offsetX >= 0 ? 'right' : 'left',
          label: str.hintTunnelRocket,
          tone: 'gold',
        };
      }
      if (o.spec.kind === 'bridge_underpass_skim') {
        return { kind: 'under_bridge', dir: 'down', label: str.hintUnderBridge, tone: 'gold' };
      }
      if (o.spec.kind === 'aurora_shear_weave') {
        return {
          kind: 'aurora_weave',
          dir: o.spec.offsetX >= 0 ? 'right' : 'left',
          label: str.hintAuroraWeave,
          tone: 'cyan',
        };
      }
      if (o.spec.kind === 'obsidian_reef_slalom') {
        return {
          kind: 'reef_slalom',
          dir: o.spec.offsetX >= 0 ? 'right' : 'left',
          label: str.hintReefSlalom,
          tone: 'cyan',
        };
      }
      if (o.spec.kind === 'pagoda_lantern_switchback') {
        return {
          kind: 'lantern_switchback',
          dir: o.spec.offsetX >= 0 ? 'right' : 'left',
          label: str.hintLanternSwitchback,
          tone: 'gold',
        };
      }
      if (o.spec.kind === 'fortress_shield_sweep') {
        return {
          kind: 'fortress_shield',
          dir: o.spec.offsetX >= 0 ? 'right' : 'left',
          label: str.hintFortressShield,
          tone: 'cyan',
        };
      }
      if (o.spec.kind === 'mycelial_root_weave') {
        return {
          kind: 'root_weave',
          dir: o.spec.offsetX >= 0 ? 'right' : 'left',
          label: str.hintRootWeave,
          tone: 'cyan',
        };
      }
      if (o.spec.kind === 'citadel_fan_blades') {
        return { kind: 'citadel_fan', dir: o.spec.offsetX >= 0 ? 'right' : 'left', label: str.hintCitadelFan, tone: 'cyan' };
      }
      if (o.spec.kind === 'habitat_spoke_weave') {
        return { kind: 'habitat_spokes', dir: o.spec.offsetX >= 0 ? 'right' : 'left', label: str.hintHabitatSpokes, tone: 'gold' };
      }
      if (o.spec.kind === 'nova_wreckage_drift') {
        return { kind: 'nova_wreckage', dir: o.spec.offsetX >= 0 ? 'right' : 'left', label: str.hintNovaWreckage, tone: 'cyan' };
      }
      if (o.spec.kind === 'bazaar_terrace_shear') {
        return { kind: 'bazaar_terraces', dir: o.spec.offsetX >= 0 ? 'right' : 'left', label: str.hintBazaarTerraces, tone: 'gold' };
      }
      if (o.spec.kind === 'event_horizon_shards') {
        return { kind: 'horizon_shards', dir: o.spec.offsetX >= 0 ? 'right' : 'left', label: str.hintHorizonShards, tone: 'cyan' };
      }
      if (o.spec.kind === 'chronos_gear_planes') {
        return { kind: 'chronos_gears', dir: o.spec.offsetX >= 0 ? 'right' : 'left', label: str.hintChronosGears, tone: 'gold' };
      }
      if (o.spec.kind === 'phantom_beacon_lattice') {
        return { kind: 'phantom_beacons', dir: o.spec.offsetX >= 0 ? 'right' : 'left', label: str.hintPhantomBeacons, tone: 'cyan' };
      }
      if (o.spec.kind === 'wall_boost_bank') {
        return {
          kind: 'wall_boost',
          dir: o.spec.offsetX >= 0 ? 'right' : 'left',
          label: str.hintWallBoost,
          tone: 'cyan',
        };
      }
      if (o.spec.kind === 'razor_canyon_slot' && Math.abs(o.spec.tiltAngle ?? 0) >= 0.25) {
        return {
          kind: 'knife_edge',
          dir: (o.spec.tiltAngle ?? 0) >= 0 ? 'right' : 'left',
          label: str.hintKnifeEdge,
          tone: 'gold',
        };
      }
    }
    return null;
  }

  public emitHud(): void {
    const progressPct = Math.min(100, Math.max(0, Math.round((this.playerT / 0.992) * 100)));
    const distToFinishKm = Number(
      (((1 - Math.min(1, this.playerT / 0.992)) * this.mapDef.courseLengthMeters) / 1000).toFixed(1)
    );
    const placement = this.computePlacement();
    const curArmorPct = this.stats.maxArmor > 0 ? Math.round((this.armor / this.stats.maxArmor) * 100) : 0;
    const mEval = evaluateMissionProgress(this.mapDef.id, {
      survived: this.hp > 0,
      reachedFinish: true,
      placement,
      kills: this.kills,
      ringsPassed: this.ringsPassed,
      coinsCollected: this.ringsPassed,
      stuntsPassed: this.cleanStuntsPassed,
      nearMisses: this.nearMissesCount,
      barrelRolls: this.barrelRollsCount,
      finalArmorPct: curArmorPct,
      boostTimeSec: this.boostTimeSec,
      obstacleHits: this.obstacleHitsCount,
      missilesCollected: this.missilesCollectedCount,
    });
    if (
      this.mode === 'playing' &&
      !this.missionCompleteAnnounced &&
      mEval.completed &&
      this.mapDef.mission.type !== 'finish_top' &&
      this.mapDef.mission.type !== 'survive_armor' &&
      this.mapDef.mission.type !== 'clean_finish'
    ) {
      this.missionCompleteAnnounced = true;
      this.audio.playMissionComplete();
    }

    const hudTargetName = this.lockedTarget
      ? this.lockedTarget.name
      : this.lockedDrone
      ? getEngineStrings(this.lang).droneLockLabel
      : null;

    this.callbacks.onHudUpdate({
      mode: this.mode,
      mouseCursorX: this.mouseNormX,
      mouseCursorY: this.mouseNormY,
      mouseSteerActive: this.mouseSteerActive,
      countdownVal: Math.max(0, Math.ceil(this.countdownSec)),
      speedKmh: Math.round(this.speedKmh),
      maxSpeedKmh: this.stats.boostSpeedKmh,
      nitroPct: Math.round(this.nitroPct),
      boosting: this.boosting,
      armor: Math.round(this.armor),
      maxArmor: this.stats.maxArmor,
      hp: Math.round(this.hp),
      maxHp: this.stats.maxHp,
      missiles: this.raceMissiles,
      maxMissiles: this.stats.missileCarryCap,
      hasMissiles: this.stats.hasMissiles,
      salvoSize: this.stats.salvoSize,
      lockedTargetName: hudTargetName,
      lockedTargetDistM: this.lockedDistM,
      placement,
      totalRacers: this.rivals.length + 1,
      kills: this.kills,
      ringsPassed: this.ringsPassed,
      coinsCollected: this.ringsPassed,
      coinFlys: this.ringsPassed * 10 + this.encounterBonusFlys,
      elapsedSec: this.elapsedSec,
      progressPct,
      distToFinishKm,
      slowMoActive: this.slowMoTimer > 0,
      hitFlash: this.hitFlash,
      incomingAlert: this.incomingAlertTimer > 0 || this.enemyMissiles.some((m) => !m.evaded),
      sunGlare: Number(this.sunGlare.toFixed(2)),
      underwaterMode: this.underwaterMode,
      missionCurrent: mEval.current,
      missionTarget: mEval.target,
      missionCompleted: mEval.completed,
      stuntsPassed: this.cleanStuntsPassed,
      nearMisses: this.nearMissesCount,
      barrelRolls: this.barrelRollsCount,
      boostTimeSec: Number(this.boostTimeSec.toFixed(1)),
      obstacleHits: this.obstacleHitsCount,
      missilesCollected: this.missilesCollectedCount,
      eventBanner: this.eventBanner,
      eventTone: this.eventTone,
      takedownSeq: this.takedownSeq,
      takedownBadgeActive: this.takedownBadgeTimer > 0,
      upcomingHint: this.computeUpcomingRouteHint(),
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    window.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerdown', this.onCanvasPointerDown);
    window.removeEventListener('pointerup', this.onCanvasPointerUp);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenu);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);

    this.audio.stopEngine();
    this.disposeTrail(this.leftTrail);
    this.disposeTrail(this.rightTrail);
    this.tractorBeam.dispose();
    this.scene.remove(this.tractorBeam.group);
    this.clearCombatFx();
    this.clearGroup(this.worldGroup);
    this.clearGroup(this.cloudGroup);
    this.podiumCeremony.hide();
    this.clearGroup(this.podiumCeremony.root);
    this.clearGroup(this.hangarPlatformGroup);
    if (this.hangarGoldHalo) {
      (this.hangarGoldHalo.material as THREE.SpriteMaterial).dispose();
      this.hangarGoldHalo = null;
    }
    this.hangarGoldRingOuter = null;
    this.hangarGoldRingInner = null;
    this.hangarGoldLight = null;
    this.playerBoltGeo.dispose();
    this.enemyBoltGeo.dispose();
    this.playerBoltMat.dispose();
    this.enemyBoltMat.dispose();
    this.smokeTex.dispose();
    this.flameTex.dispose();
    this.emberTex.dispose();
    this.goldAuraTex.dispose();
    this.worldTextures.skyCanyon?.dispose();
    this.worldTextures.skySunset?.dispose();
    this.worldTextures.skyDramatic?.dispose();
    this.worldTextures.skyAurora?.dispose();
    this.worldTextures.skyVolcano?.dispose();
    this.worldTextures.skyOrbital?.dispose();
    this.worldTextures.canyonRock?.dispose();
    this.worldTextures.alpineRock?.dispose();
    this.worldTextures.volcanoBasalt?.dispose();
    this.worldTextures.glacierIce?.dispose();
    this.worldTextures.desertSandstone?.dispose();
    this.worldTextures.metalAirbase?.dispose();
    this.worldTextures.cityFacade?.dispose();
    this.worldTextures.oceanWaves?.dispose();
    this.worldTextures.timberLog?.dispose();
    this.worldTextures.africanMonument?.dispose();
    this.worldTextures.obsMagma?.dispose();
    this.worldTextures.obsCyber?.dispose();
    this.worldTextures.obsCryo?.dispose();
    this.worldTextures.obsOrbital?.dispose();
    this.worldTextures.obsStorm?.dispose();
    this.worldTextures.obsCanyonBronze?.dispose();
    this.worldTextures.obsFuturistic?.dispose();
    this.worldTextures.obsSolarBronze?.dispose();
    this.worldTextures.obsHydroSteel?.dispose();
    this.worldTextures.obsPagodaGold?.dispose();
    this.worldTextures.bumpTex.dispose();
    this.aircraftTextures.metalPanels?.dispose();
    this.aircraftTextures.stealthCarbon?.dispose();
    this.spaceEnvironmentTexture?.dispose();
    this.spaceEnvironmentTexture = null;
    this.composer?.dispose();
    this.composer = null;
    this.bloomPass = null;
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
