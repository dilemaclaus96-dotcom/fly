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
  updateGasMeteoriteAssembly,
  updateVolumetricCloudCluster,
  type GasMeteoriteRuntime,
  type VolumetricCloudRuntime,
} from './mapMeteoriteVisuals';
import {
  updateElectricChargeOrb,
  updateElectricPlanetCoronaArcs,
  updateSpaceMine,
  type ElectricChargeOrbRuntime,
  type ElectricPlanetCoronaRuntime,
  type SpaceMineRuntime,
} from './map678Visuals';
import {
  createHeavyRainSystem,
  disposeHeavyRainSystem,
  updateHeavyRainSystem,
  updateMoltenLavaMass,
  type HeavyRainSystem,
  type MoltenLavaMassRuntime,
} from './map910Visuals';
import {
  updateJellyfish,
  type JellyfishRuntime,
} from './map5Jellyfish';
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
  resolveSolidAsteroidCollision,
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
import {
  animateCargoInterior,
  CARGO_PLATFORM_CRATE_SCALE,
  ElectricTractorBeam,
  ShipElectricShockArcs,
} from './cargoAndPortalVisuals';
import {
  applyCargoCatchUpLock,
  CARGO_RAIDER_VARIATIONS,
  CargoInterceptionState,
  CargoRaiderVariation,
  clampRivalDuringPlayerFinalCargoSprint,
  computeCargoCarrierRivalSpeedKmh,
  computeCargoHunterSpeedBonusKmh,
  computePlayerInterceptPaceFactor,
  computeRivalCargoLiftState,
  computeRivalPlatformFlyoverOffset,
  computeRivalStealBreakawayState,
  computeSmoothCargoCatchUpSpeedKmh,
  createInitialCargoInterceptionState,
  enforceCargoCarrierAheadOfPlayer,
  evaluateCargoInterceptPrompt,
  isPlayerInFinalCargoSprint,
  resolveCargoFormationSideSign,
  RIVAL_CARGO_TOW_SCALE,
  RIVAL_PLATFORM_FLYOVER_CLEARANCE_Y,
  RIVAL_POST_GRAB_CLIMBOUT_SEC,
  RIVAL_PREHOOK_BEAM_RADIUS,
  selectCargoRaiderVariation,
  stepCargoTowInterception,
} from './cargoTowInterception';
import {
  computeElectricShockShudder,
  computePlanetDayNightSunDir,
  computeStormRainAerodynamics,
  evaluateAsteroidMotion,
  stepElectricOrbRepulsion,
  type ElectricOrbRepulsionNode,
  type OrbitAsteroidSpec,
} from './asteroidMotion';
import { createMeteorShowerRig, type MeteorShowerRig } from './meteorShower';
import {
  applyCloudDragSpeed,
  applyJellyfishSlowSpeed,
  JELLYFISH_SLOW_DURATION_SEC,
  computeForwardFromYawPitch,
  computeHullControlModifier,
  computeRelativeTargetDirection,
  FREE_FLIGHT_ENVELOPE,
  getShipHandlingProfile,
  hasReachedFreeFlightFinish,
  stepGuidedFreeFlightState,
  yawPitchFromForward,
} from './flightControlLogic';
import {
  computeCoinFarmPlacement,
  computeRiskRunWaveHaul,
  GameMode,
  getCoinFarmConfigByMapId,
  getLocalizedMissionContract,
  getMissionContractByMapId,
  getMissionDifficultyEase,
  getRiskRunWaveConfig,
} from './missionModes';
import {
  createCargoCrateMesh,
  createLaserGateBarrierMesh,
  createReactorRingMesh,
  createRiskTwinPortalsNode,
  HoloCardCapsuleNode,
  MissionPropNode,
  RiskTwinPortalsNode,
} from './missionProps3d';
import {
  attachTargetRedRimHighlight,
  computeMissionTargetPacingSpeedKmh,
  createTargetRimMaterialSet,
  setTargetRimHighlightVisible,
  TargetRimMaterialSet,
  updateTargetRimMaterialTime,
} from './targetHighlight';

export type AirEngineMode = 'hangar' | 'countdown' | 'playing' | 'paused' | 'podium' | 'finished';

export interface UpcomingRouteHint {
  kind:
    | 'component_pickup'
    | 'core_pickup'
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
  distM?: number;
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
  lockedTargetKind?: 'rival' | 'turret' | 'drone' | null;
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
  cargoGrabPrompt: 'none' | 'rival';
  cargoGrabDistM: number;
  // 3 Modes, 10 Distinct Missions, Holo-Card Capsules & Risk Run
  gameMode: GameMode;
  missionContractId: string;
  missionBadge: string;
  missionObjectiveText: string;
  cardsCollectedInFlight: number;
  energyShieldActive: boolean;
  bossName: string | null;
  bossHp: number;
  bossMaxHp: number;
  bossHpPct: number;
  reactorTimerSec: number;
  eliminationTimerSec: number;
  riskRunWave: number;
  riskRunMultiplier: number;
  riskRunBankFlys: number;
  riskRunBankCards: number;
  riskRunForkActive: boolean;
  // Coin Farm timed harvest telemetry
  coinFarmRemainingSec: number;
  coinFarmDurationSec: number;
  coinFarmEarnedFlys: number;
  coinFarmMaxFlys: number;
  // Live 2D projected HUD markers for mission-target enemy spacecraft
  missionTargetMarkers: MissionTargetHudMarker[];
  // Clean top-center boss HP bars (1 bar for Map 3 Spectre, 2 side-by-side Armor+Hull bars for Map 10 Twin Helios)
  bossHudList: BossHudEntry[];
  // Compact live progress pill for Maps 6, 7, 8
  missionProgressPill: string | null;
}

export interface BossHudEntry {
  id: number;
  name: string;
  hp: number;
  maxHp: number;
  hpPct: number;
  armorBroken: boolean;
  alive: boolean;
  segments: number;
  hasArmorHalf: boolean;
}

export interface MissionTargetHudMarker {
  id: number;
  name: string;
  xPct: number; // 4..96 viewport %
  yPct: number; // 8..88 viewport %
  distM: number;
  inFront: boolean;
  onScreen: boolean;
  edgeAngleDeg: number; // arrow angle when off-screen
  isBoss: boolean;
  hpPct: number;
  locked: boolean;
}

export interface AirEngineCallbacks {
  onHudUpdate: (hud: AirHudSnapshot) => void;
  onRaceFinished: (result: RaceFinishInput) => void;
  onPurchasedMissileSpent?: (planeId: PlaneId, remainingPurchasedMissiles: number) => void;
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
  cloudDragTimer: number;
  prevWorldPos: THREE.Vector3;
  smoothDir: THREE.Vector3;
  hasPrevWorldPos: boolean;
  isMissionTarget?: boolean;
  targetRimMeshes?: THREE.Object3D[];
}

interface TracerBolt {
  mesh: THREE.Object3D;
  vel: THREE.Vector3;
  fromPlayer: boolean;
  damage: number;
  life: number;
}

interface HomingMissile {
  mesh: THREE.Group;
  target: RivalUnit | null;
  targetDrone?: BuiltWorld['obstacles'][number] | null;
  targetTurret?: BuiltWorld['turrets'][number] | null;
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
  flash: THREE.Sprite;
  firePuffs: Array<{ sprite: THREE.Sprite; vel: THREE.Vector3; baseScale: number; rotVel: number }>;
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
const _v5 = new THREE.Vector3();
const _v6 = new THREE.Vector3();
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
  private loadedTextureUrls = new Set<string>();
  private textureRebuildTimer: number | null = null;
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
  private heroKeyLight: THREE.PointLight | null = null;
  private heroCoolRimLight: THREE.PointLight | null = null;
  private heroWarmRimLight: THREE.PointLight | null = null;
  private baseSunIntensity = 2.35;
  private baseBloomStrength = 0.28;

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
  private turretBoltCoreGeo = new THREE.CylinderGeometry(0.14, 0.14, 15.5, 8);
  private turretBoltGlowGeo = new THREE.CylinderGeometry(0.42, 0.42, 18.0, 10);
  private turretBoltTailGeo = new THREE.ConeGeometry(0.36, 11.5, 8);
  private turretMuzzleRingGeo = new THREE.RingGeometry(0.48, 1.45, 16);
  private iceShardOuterGeo = new THREE.ConeGeometry(0.56, 14.5, 5);
  private iceShardCoreGeo = new THREE.ConeGeometry(0.26, 11.8, 5);
  private iceShardFinGeo = new THREE.ConeGeometry(0.32, 4.6, 4);
  private playerBoltMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  private enemyBoltMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  private turretBoltCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff7ed, toneMapped: false });
  private turretBoltGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff2a3c,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  private turretBoltTailMat = new THREE.MeshBasicMaterial({
    color: 0xff7b29,
    transparent: true,
    opacity: 0.62,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  private iceShardOuterMat = new THREE.MeshPhysicalMaterial({
    color: 0xa5f3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.95,
    metalness: 0.08,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    iridescence: 0.55,
    transparent: true,
    opacity: 0.92,
  });
  private iceShardCoreMat = new THREE.MeshBasicMaterial({ color: 0xf0fbff, toneMapped: false });
  private iceShardFinMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 0.85,
    metalness: 0.1,
    roughness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });
  private smokeTex = createSmokeCloudTexture();
  private flameTex = createFlameTongueTexture();
  private emberTex = createEmberSparkTexture();

  private tracers: TracerBolt[] = [];
  private missiles: HomingMissile[] = [];
  private enemyMissiles: EnemyMissile[] = [];
  private explosions: ExplosionFx[] = [];
  private smokePuffs: SmokePuff[] = [];
  private muzzleBursts: Array<{
    group: THREE.Group;
    ring: THREE.Mesh;
    ringMat: THREE.MeshBasicMaterial;
    flash: THREE.Sprite;
    flashMat: THREE.SpriteMaterial;
    age: number;
    maxAge: number;
  }> = [];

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
  private lockedTurret: BuiltWorld['turrets'][number] | null = null;
  private lockedDistM = 0;

  // 3 Modes, 10 Distinct Missions, Modules, Holo-Card Capsules & Risk Run
  private gameMode: GameMode = 'missions';
  private missionGroup = new THREE.Group();
  private holoCapsules: HoloCardCapsuleNode[] = [];
  private missionProps: MissionPropNode[] = [];
  private riskTwinPortals: RiskTwinPortalsNode | null = null;
  private cardsCollectedInFlight = 0;
  private energyShieldReady = false;
  private reviveInvulnTimer = 0;
  private generatorsDestroyed = 0;
  private coresCollected = 0;
  private reactorTimerSec = 0;
  private eliminationTimerSec = 0;
  private laserGatesCleared = 0;
  private bossRivalId: number | null = null;
  private bossRivalIds: number[] = [];
  private bossArmorBrokenIds = new Set<number>();
  private missionFlysCollected = 0;
  private bossMaxHp = 0;
  private bossDefeated = false;
  private bossDamageDealt = 0;
  private bossVictoryDelayTimer = 0;
  private markedTargetsDestroyed = 0;
  private targetRimMats: TargetRimMaterialSet = createTargetRimMaterialSet();
  private meteorShower: MeteorShowerRig | null = null;
  private riskRunWave = 1;
  private riskRunAccumulatedFlys = 0;
  private riskRunAccumulatedCards = 0;
  private riskRunForkActive = false;
  private freeFlightOrigin = new THREE.Vector3();
  private freeFlightDir = new THREE.Vector3(0, 0, 1);
  private freeFlightRight = new THREE.Vector3(1, 0, 0);
  private freeFlightUp = new THREE.Vector3(0, 1, 0);
  private freeFlightGuideYaw = 0;
  private freeFlightGuidePitch = 0;
  private freeFlightTravelDist = 0;
  private freeFlightSavedPlanet: {
    obj: THREE.Object3D;
    origPos: THREE.Vector3;
    relForward: number;
    relRight: number;
    relUp: number;
  } | null = null;
  private freeFlightSavedBackdrop: Array<{
    obj: THREE.Object3D;
    origPos: THREE.Vector3;
    parallax: number;
  }> = [];
  private freeFlightSavedAsteroids: Array<{
    obj: THREE.Object3D;
    origBaseX: number;
    origBaseY: number;
    origBaseZ: number;
    isCorridorLane: boolean;
    hitCooldown: number;
    approxRadius: number;
    realRadius: number;
  }> = [];
  // Timed Coin Farm (3D spinning golden Flys coin pool + countdown)
  private coinFarmGroup = new THREE.Group();
  private coinFarmDurationSec = 60;
  private coinFarmRemainingSec = 60;
  private coinFarmEarnedFlys = 0;
  private coinFarmMaxFlys = 250;
  private coinFarmCoinValue = 1;
  private coinFarmSpacing = 52;
  private coinFarmNextSpawnDist = 110;
  private coinFarmRibbonIndex = 0;
  private coinFarmRibbonLat = 0;
  private coinFarmRibbonVert = 0;
  private coinFarmCoins: Array<{
    group: THREE.Group;
    basePos: THREE.Vector3;
    spinPhase: number;
    collected: boolean;
  }> = [];
  private coinFarmFaceTex: THREE.CanvasTexture | null = null;
  private coinFarmBodyGeo: THREE.CylinderGeometry | null = null;
  private coinFarmFaceGeo: THREE.PlaneGeometry | null = null;
  private coinFarmHaloGeo: THREE.TorusGeometry | null = null;
  private coinFarmRimMat: THREE.MeshStandardMaterial | null = null;
  private coinFarmFaceMat: THREE.MeshStandardMaterial | null = null;
  private coinFarmHaloMat: THREE.MeshBasicMaterial | null = null;

  // Slow-mo kill cam & visual feedback
  private slowMoTimer = 0;
  private slowMoDuration = 1.55;
  private slowMoTargetRival: RivalUnit | null = null;
  private slowMoFocus = new THREE.Vector3();
  private hitFlash: 'none' | 'armor' | 'hull' = 'none';
  private hitFlashTimer = 0;
  private cameraFov = 60;
  private cameraTrauma = 0;
  private camSmoothFollowDist = 17.6;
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
  private cloudDragTimer = 0;
  private cloudBannerCooldown = 0;
  private electricShockTimer = 0;
  private electricShockDuration = 0.85;
  private electricShockBannerCooldown = 0;
  private electricShockSourcePos: THREE.Vector3 | null = null;
  private jellyfishSlowTimer = 0;
  private jellyfishShockHitCooldown = 0;
  private shipElectricShockArcs = new ShipElectricShockArcs();
  private cargoFormationSideSign: -1 | 1 = 1;
  private repulsionArcRibbons: Array<{
    mesh: THREE.Mesh;
    posAttr: THREE.BufferAttribute;
    mat: THREE.ShaderMaterial;
    pts: Float32Array;
    lastSnap: number;
  }> = [];
  private map9Rain: HeavyRainSystem | null = null;
  private stormRollRad = 0;
  private stormPitchRad = 0;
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

  // True 3D Free-Flight State (unrestricted flight in any direction)
  private playerFreePos = new THREE.Vector3();
  private prevPlayerFreePos = new THREE.Vector3();
  private playerYaw = 0;
  private playerPitch = 0;
  private playerYawVel = 0;
  private playerPitchVel = 0;
  private playerForward = new THREE.Vector3(0, 0, -1);
  private camSmoothForward = new THREE.Vector3(0, 0, -1);
  private finishWorldPos = new THREE.Vector3();
  private hullShudderAmp = 0;
  private cargoTowTailPos = new THREE.Vector3();
  private cargoTowTargetPos = new THREE.Vector3();
  private rivalTowTailPos = new THREE.Vector3();

  // Mouse Flight Controls
  private mouseSteerActive = false;
  private mouseNormX = 0; // -1..1 right (smoothed)
  private mouseNormY = 0; // -1..1 up (smoothed)
  private mouseTargetX = 0; // raw input target X
  private mouseTargetY = 0; // raw input target Y
  private tractorBeam = new ElectricTractorBeam();
  private rivalTractorBeam = new ElectricTractorBeam();
  private cargoInterception: CargoInterceptionState = createInitialCargoInterceptionState();
  private cargoFormationLocked = false;
  private cargoCarrierSmoothedSpeedKmh = 0;
  private cargoRaiderVariation: CargoRaiderVariation = CARGO_RAIDER_VARIATIONS[0];
  private rivalPostGrabClimbTimer = -1;
  private rivalGrabOffsetX = 0;
  private rivalGrabOffsetY = 0;
  private cargoRunCounter = 0;
  private cargoGrabBufferTimer = 0;
  private cargoGrabPrompt: 'none' | 'rival' = 'none';
  private cargoGrabDistM = 0;
  private pendingCarrierHit = false;
  private pendingCloseRivalHitId: number | null = null;
  private stealWarnBannerCooldown = 0;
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
    this.turretBoltCoreGeo.rotateX(Math.PI / 2);
    this.turretBoltGlowGeo.rotateX(Math.PI / 2);
    this.turretBoltTailGeo.rotateX(-Math.PI / 2);
    this.turretBoltTailGeo.translate(0, 0, -10.5);
    this.iceShardOuterGeo.rotateX(Math.PI / 2);
    this.iceShardCoreGeo.rotateX(Math.PI / 2);
    this.iceShardCoreGeo.translate(0, 0, -0.35);
    this.iceShardFinGeo.rotateX(Math.PI / 2);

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
    this.camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.4, 28000);

    // High-performance devices get a restrained HDR bloom pass for stars, plasma and emissive hulls.
    // Software-rendered / fallback GPUs keep the direct renderer path to avoid stutter.
    if (!this.isSoftwareGl) {
      try {
        this.composer = new EffectComposer(this.renderer);
        this.composer.addPass(new RenderPass(this.scene, this.camera));
        this.bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.3, 0.38, 0.78);
        this.composer.addPass(this.bloomPass);
        this.composer.addPass(new OutputPass());
      } catch {
        this.composer?.dispose();
        this.composer = null;
        this.bloomPass = null;
      }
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
    this.scene.add(this.missionGroup);
    this.scene.add(this.hangarPlatformGroup);

    this.worldTextures = {
      skyCanyon: null,
      skySunset: null,
      skyDramatic: null,
      skyAurora: null,
      skyVolcano: null,
      skyOrbital: null,
      canyonRock: null,
      asteroidRegolith: null,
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
    this.rivalTractorBeam.setTint('player');
    this.rivalTractorBeam.setCrateWrapVisible(false);
    this.rivalTractorBeam.hide();
    this.scene.add(this.rivalTractorBeam.group);
    this.shipElectricShockArcs.hide();
    this.scene.add(this.shipElectricShockArcs.group);
    this.rebuildWorld(initialMap);
    this.spawnPlayerAircraft(initialPlane, this.raceMissiles);
    this.updateHangarShowcasePose(0);
    this.loadStudioTexturesForMap(initialMap);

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
    document.addEventListener('pointerlockchange', this.onPointerLockChange);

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

  private loadStudioTexturesForMap(map: MapDef): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const scheduleRebuild = () => {
      if (this.disposed) return;
      // Avoid tearing down the active race scene if a late texture arrives mid-flight.
      if (this.mode === 'playing' || this.mode === 'countdown') return;
      if (this.textureRebuildTimer !== null) window.clearTimeout(this.textureRebuildTimer);
      this.textureRebuildTimer = window.setTimeout(() => {
        this.textureRebuildTimer = null;
        if (!this.disposed && this.mode !== 'playing' && this.mode !== 'countdown') {
          this.rebuildWorld(this.mapDef);
        }
      }, 220);
    };

    const loadTex = (url: string, repeat: boolean, assign: (t: THREE.Texture) => void) => {
      if (this.loadedTextureUrls.has(url)) return;
      this.loadedTextureUrls.add(url);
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
          assign(tex);
          scheduleRebuild();
        },
        undefined,
        () => {
          // Allow retry later if a transient network error occurred
          this.loadedTextureUrls.delete(url);
        }
      );
    };

    // Core orbital textures shared across space maps (loaded once, never refetched)
    loadTex(AIR_ASSETS.skyOrbitalSpace, false, (t) => {
      t.wrapS = THREE.RepeatWrapping;
      this.worldTextures.skyOrbital = t;
    });
    loadTex(AIR_ASSETS.texCanyonRock, true, (t) => {
      this.worldTextures.canyonRock = t;
    });
    loadTex(AIR_ASSETS.texOrbitalGateHull, true, (t) => {
      this.worldTextures.orbitalGateHull = t;
    });
    loadTex(AIR_ASSETS.texSatelliteSolarGold, true, (t) => {
      this.worldTextures.satelliteSolarGold = t;
    });
    loadTex(AIR_ASSETS.obsHydroTurbineSteel, true, (t) => {
      this.worldTextures.obsHydroSteel = t;
    });

    // Map-specific textures loaded strictly on demand for the active map
    if (map.index === 1) {
      loadTex(AIR_ASSETS.texGlacierIce, true, (t) => {
        this.worldTextures.glacierIce = t;
      });
    } else if (map.index === 2) {
      loadTex(AIR_ASSETS.texAsteroidRegolith, true, (t) => {
        this.worldTextures.asteroidRegolith = t;
      });
      loadTex(AIR_ASSETS.texVolcanoBasalt, true, (t) => {
        this.worldTextures.volcanoBasalt = t;
      });
    } else if (map.index >= 5) {
      loadTex(AIR_ASSETS.texGlacierIce, true, (t) => {
        this.worldTextures.glacierIce = t;
      });
      loadTex(AIR_ASSETS.texVolcanoBasalt, true, (t) => {
        this.worldTextures.volcanoBasalt = t;
      });
    }

    if (map.theme === 'volcano') {
      loadTex(AIR_ASSETS.texVolcanoCalderaWrap, true, (t) => {
        this.worldTextures.volcanoCaldera = t;
      });
    } else if (map.theme === 'city_night') {
      loadTex(AIR_ASSETS.obsCyberHologrid, true, (t) => {
        this.worldTextures.obsCyber = t;
      });
    } else if (map.theme === 'city_sunset') {
      loadTex(AIR_ASSETS.obsPagodaGoldLacquer, true, (t) => {
        this.worldTextures.obsPagodaGold = t;
      });
    } else if (map.theme === 'storm') {
      loadTex(AIR_ASSETS.obsStormZeppArmor, true, (t) => {
        this.worldTextures.obsStorm = t;
      });
    } else if (map.theme === 'desert') {
      loadTex(AIR_ASSETS.texDesertSandstone, true, (t) => {
        this.worldTextures.desertSandstone = t;
      });
    }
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
    this.freeFlightSavedPlanet = null;
    this.freeFlightSavedBackdrop = [];
    this.freeFlightSavedAsteroids = [];
    this.freeFlightTravelDist = 0;
    this.clearGroup(this.worldGroup);
    this.repulsionArcRibbons = [];
    this.clearGroup(this.cloudGroup);
    if (this.map9Rain) {
      this.scene.remove(this.map9Rain.group);
      disposeHeavyRainSystem(this.map9Rain);
      this.map9Rain = null;
    }
    this.stormRollRad = 0;
    this.stormPitchRad = 0;
    const p = map.palette;
    const fogHex = map.index === 9 ? 0x456b8e : p.fogColor;
    this.scene.background = new THREE.Color(fogHex);
    const baseFogDensity = map.index === 9 ? 0.00026 : 0.000045;
    this.scene.fog = new THREE.FogExp2(fogHex, baseFogDensity);
    if (map.index === 9) {
      this.map9Rain = createHeavyRainSystem(1950);
      this.scene.add(this.map9Rain.group);
    }
    const spaceProfile = getSpaceWorldProfile(map.index);
    const stellarWorld = spaceProfile.body === 'star';
    const blackHoleWorld = spaceProfile.body === 'blackhole';
    // Vibrant atmospheric cosmic lighting from 2cf111c/717584a (luminous sapphire space + crisp contrast, zero sky squares)
    this.renderer.toneMappingExposure = blackHoleWorld ? 1.22 : stellarWorld ? 1.14 : 1.18;
    this.baseBloomStrength = blackHoleWorld ? 0.38 : stellarWorld ? 0.34 : 0.28;
    const keyColor = new THREE.Color(stellarWorld ? spaceProfile.accent : 0xeef5ff).lerp(new THREE.Color(0xffffff), 0.35);
    const skyFillColor = new THREE.Color(spaceProfile.atmosphere).lerp(new THREE.Color(0x9ad0ff), 0.35);
    const bounceColor = new THREE.Color(spaceProfile.primary).lerp(new THREE.Color(0x2b4266), 0.45);
    const rimColor = new THREE.Color(spaceProfile.accent).lerp(new THREE.Color(0xffffff), 0.25);
    this.sunLight.color.copy(keyColor);
    this.baseSunIntensity = stellarWorld ? 2.55 : blackHoleWorld ? 2.15 : 2.35;
    this.sunLight.position.set(
      260 + (map.index % 3) * 55,
      340 + (map.index % 4) * 24,
      210 - (map.index % 5) * 38
    );
    this.hemiLight.color.copy(skyFillColor);
    this.hemiLight.groundColor.copy(bounceColor);
    this.rimLight.color.copy(rimColor);
    this.rimLight.position.set(-210, 135, -280);
    this.applyLightingForMode();
    this.world = buildRaceWorld(map, this.worldTextures, this.worldGroup, this.cloudGroup, this.lang);
    const previewAllowCargo = getMissionContractByMapId(map.id).enableCargoHeist;
    if (this.world.cargoNode) {
      this.world.cargoNode.platformGroup.visible = previewAllowCargo;
      this.world.cargoNode.crateGroup.visible = previewAllowCargo;
      this.world.cargoNode.pointerArrowGroup.visible = previewAllowCargo;
    }
    this.world.spline.getPointAt(0.992, this.finishWorldPos);
    const skyMaterial = this.world.skyMesh.material as THREE.MeshBasicMaterial | THREE.ShaderMaterial;
    const skyTexture =
      ('map' in skyMaterial ? skyMaterial.map : null) ??
      (this.world.skyMesh.userData.envReflectionTex as THREE.Texture | undefined) ??
      null;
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
    // If wingtip anchor jumped (e.g. GLB finished loading or flight reset), re-prime cleanly
    if (t.points[0].distanceToSquared(worldPos) > 900) {
      this.resetTrail(t, worldPos);
    }
    const fx = this.playerForward.x;
    const fy = this.playerForward.y;
    const fz = this.playerForward.z;
    for (let i = TRAIL_SEGMENTS - 1; i > 0; i--) {
      t.points[i].copy(t.points[i - 1]);
    }
    t.points[0].copy(worldPos);
    // Guarantee no historical ribbon vertex ever sits forward of the current wingtip plane
    for (let i = 1; i < TRAIL_SEGMENTS; i++) {
      const pt = t.points[i];
      const ahead =
        (pt.x - worldPos.x) * fx + (pt.y - worldPos.y) * fy + (pt.z - worldPos.z) * fz;
      if (ahead > 0) {
        pt.x -= fx * ahead;
        pt.y -= fy * ahead;
        pt.z -= fz * ahead;
      }
    }
    for (let i = 0; i < TRAIL_SEGMENTS; i++) {
      const pt = t.points[i];
      const frac = i / Math.max(1, TRAIL_SEGMENTS - 1);
      // Softly tapered vapor ribbon (starts delicate at wingtip and wisps away cleanly)
      const w = width * 0.54 * Math.pow(1 - frac, 0.85);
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

    // Store localized 3-point hero light rig so hangar menu uses balanced showcase reflections
    // while active flight keeps the exact original full-intensity rig.
    const heroKey = new THREE.PointLight(0xfff6e8, 3.8, 24, 1.35);
    heroKey.position.set(4.5, 6.4, -3.2);
    const heroCoolRim = new THREE.PointLight(0x52e8ff, 3.0, 22, 1.4);
    heroCoolRim.position.set(-6.2, 1.6, 4.4);
    const heroWarmRim = new THREE.PointLight(0xffb86c, 2.4, 22, 1.4);
    heroWarmRim.position.set(5.4, -2.4, 5.2);
    this.heroKeyLight = heroKey;
    this.heroCoolRimLight = heroCoolRim;
    this.heroWarmRimLight = heroWarmRim;
    this.playerRig.root.add(heroKey, heroCoolRim, heroWarmRim);
    this.applyLightingForMode();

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

      // Planes 8, 9, and 10 share the exact same clean steel hangar lighting and subtle turntable rings as all other models
      if (this.hangarGoldHalo) this.hangarGoldHalo.visible = false;
      if (this.hangarGoldRingOuter) this.hangarGoldRingOuter.visible = false;
      if (this.hangarGoldRingInner) this.hangarGoldRingInner.visible = false;
      if (this.hangarGoldLight) this.hangarGoldLight.intensity = 0;

      // Elevated hero 3/4 showcase camera with generous breathing room so full hull, wings, nacelles & flames fit cleanly
      const isPortrait = this.camera.aspect < 0.9;
      const hangarDistScale = isPortrait ? 1.55 : 1.38;
      this.camera.position.set(
        anchor.x + 8.6 * hangarDistScale,
        anchor.y + 3.45 * hangarDistScale,
        anchor.z + 10.6 * hangarDistScale
      );
      this.camera.lookAt(anchor.x, anchor.y - 0.65, anchor.z);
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
    if (this.gameMode === 'free_flight') {
      this.bossRivalId = null;
      this.bossRivalIds = [];
      this.bossMaxHp = 0;
      return;
    }

    // Spread rivals across 5 strictly distinct aircraft models calibrated to plane tier & map difficulty
    const tier = map.difficultyTier ?? Math.min(10, map.index);
    const effectiveTier = Math.max(tier, this.planeDef.index);
    const rivalModelIndices = selectDistinctRivalModelIndices(
      this.planeDef.index,
      tier,
      PLANES.length
    );
    const contract = getMissionContractByMapId(map.id);
    const isAceHuntMission =
      this.gameMode === 'missions' && contract.contractId === 'shield_breach';
    const isConvoyHuntMission =
      this.gameMode === 'missions' && contract.contractId === 'fugitive_hunt';
    const isPermaBoostMission =
      this.gameMode === 'missions' && contract.contractId === 'core_evac';
    const isHeliosDuel =
      this.gameMode === 'missions' && contract.contractId === 'boss_helios';
    const riskWaveScale =
      this.gameMode === 'risk_run' ? getRiskRunWaveConfig(this.riskRunWave).enemySpeedScale : 1;

    const isDuelMission = isHeliosDuel || isAceHuntMission;
    const raiderSlot = isDuelMission ? 0 : this.cargoRaiderVariation.rivalSlotIndex % 5;
    if (!isDuelMission) {
      rivalModelIndices[raiderSlot] = this.cargoRaiderVariation.raiderPlaneIndex % PLANES.length;
    }
    const spectreIdx = Math.max(0, PLANES.findIndex((p) => p.id === 'phantom_x'));
    const redKestrelIdx = PLANES.findIndex((p) => p.id === 'typhoon_s');
    const safeEscortPool = PLANES.map((p, idx) => idx).filter(
      (idx) => idx !== spectreIdx && idx !== redKestrelIdx
    );
    if (isHeliosDuel) {
      // Map 10 Finale: TWO flagship #10 Helios bosses!
      rivalModelIndices[0] = PLANES.length - 1;
      rivalModelIndices[1] = PLANES.length - 1;
    } else if (isAceHuntMission) {
      // Map 3: 1v1 Duel against heavy dark stealth Spectre (#7)
      rivalModelIndices[0] = spectreIdx;
    } else if (isConvoyHuntMission) {
      // Force dark stealth Spectre (#7) for both convoy targets so they stand out unmistakably from rivals!
      rivalModelIndices[0] = spectreIdx;
      rivalModelIndices[1] = spectreIdx;
      for (let i = 2; i < rivalModelIndices.length; i++) {
        if (rivalModelIndices[i] === spectreIdx || rivalModelIndices[i] === redKestrelIdx) {
          rivalModelIndices[i] = safeEscortPool[(i + 2) % safeEscortPool.length] ?? 0;
        }
      }
    }

    this.bossRivalId = null;
    this.bossRivalIds = [];
    this.bossMaxHp = 0;

    getLocalizedRivalCallsigns(this.lang).forEach((name, idx) => {
      if (isAceHuntMission && idx > 0) return;
      if (isHeliosDuel && idx > 1) return;
      const isBossUnit =
        (isAceHuntMission && idx === 0) || (isHeliosDuel && (idx === 0 || idx === 1));
      const isMissionTarget =
        isBossUnit || (isConvoyHuntMission && (idx === 0 || idx === 1));
      const refPlane = PLANES[rivalModelIndices[idx]];
      void buildAircraftRig;
      const rig = buildPlaneFromDef(
        refPlane,
        refPlane.hasMissiles ? refPlane.baseMissileCapacity : 0,
        this.aircraftTextures,
        this.isSoftwareGl
      );
      rig.root.scale.setScalar(isHeliosDuel ? 1.92 : isMissionTarget ? 1.82 : 1.56);
      const targetRimMeshes = isMissionTarget
        ? attachTargetRedRimHighlight(rig.root, this.targetRimMats)
        : undefined;
      this.scene.add(rig.root);

      const baseSpeedKmh = Math.round(
        computeRivalBaseSpeedKmh(
          this.stats.topSpeedKmh,
          this.planeDef.index,
          tier,
          idx
        ) *
          riskWaveScale *
          (this.gameMode === 'free_flight'
            ? 0.86
            : isHeliosDuel
            ? 1.03
            : isAceHuntMission
            ? 1.04
            : isPermaBoostMission
            ? 1.13
            : isMissionTarget
            ? 1.02
            : 1)
      );
      const maxHp = isBossUnit ? contract.bossHp : 85 + effectiveTier * 20;
      const displayName = isHeliosDuel
        ? idx === 0
          ? this.lang === 'en'
            ? 'HELIOS I'
            : 'ГЕЛИОС I'
          : this.lang === 'en'
          ? 'HELIOS II'
          : 'ГЕЛИОС II'
        : isAceHuntMission && isBossUnit
        ? this.lang === 'en'
          ? 'SPECTRE'
          : 'СПЕКТР'
        : isConvoyHuntMission && isMissionTarget
        ? idx === 0
          ? this.lang === 'en'
            ? 'TARGET ALPHA'
            : 'ЦЕЛЬ «АЛЬФА»'
          : this.lang === 'en'
          ? 'TARGET OMEGA'
          : 'ЦЕЛЬ «ОМЕГА»'
        : name;

      if (isBossUnit) {
        this.bossRivalIds.push(idx + 1);
        if (this.bossRivalId === null) {
          this.bossRivalId = idx + 1;
        }
        this.bossMaxHp = maxHp;
      }

      const spawnSplineT = isHeliosDuel
        ? idx === 0
          ? 0.0108
          : 0.0148
        : isAceHuntMission
        ? 0.0125
        : isPermaBoostMission
        ? 0.0085 + (4 - idx) * 0.0022
        : isConvoyHuntMission && isMissionTarget
        ? idx === 0
          ? 0.0082
          : 0.0114
        : 0.0044 + (4 - idx) * 0.0005;

      const spawnOffsetX = isHeliosDuel
        ? idx === 0
          ? -11.5
          : 11.5
        : isConvoyHuntMission && isMissionTarget
        ? idx === 0
          ? -9.5
          : 9.5
        : isAceHuntMission
        ? 0
        : (idx % 2 === 0 ? -1 : 1) * (8 + idx * 2.4);

      this.rivals.push({
        id: idx + 1,
        rankIndex: idx,
        planeId: refPlane.id,
        name: displayName,
        rig,
        splineT: spawnSplineT,
        offsetX: spawnOffsetX,
        offsetY: isHeliosDuel ? (idx === 0 ? 1.8 : -1.8) : ((idx % 3) - 1) * 3.8,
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
        cloudDragTimer: 0,
        prevWorldPos: new THREE.Vector3(),
        smoothDir: new THREE.Vector3(0, 0, -1),
        hasPrevWorldPos: false,
        isMissionTarget,
        targetRimMeshes,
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
    for (const mb of this.muzzleBursts) {
      this.fxGroup.remove(mb.group);
      mb.ringMat.dispose();
      mb.flashMat.dispose();
    }
    this.muzzleBursts = [];
  }

  private getActiveCargoRaiderSlot(): number {
    return this.rivals.length <= 1 ? 0 : this.cargoRaiderVariation.rivalSlotIndex % 5;
  }

  private clearMissionObjects(): void {
    if (this.meteorShower) {
      this.missionGroup.remove(this.meteorShower.group);
      this.meteorShower.dispose();
      this.meteorShower = null;
    }
    this.clearGroup(this.missionGroup);
    this.holoCapsules = [];
    this.missionProps = [];
    this.riskTwinPortals = null;
  }

  private spawnMissionPropsForMode(): void {
    this.clearMissionObjects();
    const spline = this.world.spline;
    const contract = getMissionContractByMapId(this.mapDef.id);

    const placeAt = (t: number, offX: number, offY: number): { pos: THREE.Vector3; tangent: THREE.Vector3 } => {
      const clampedT = THREE.MathUtils.clamp(t, 0.022, 0.96);
      const p = spline.getPointAt(clampedT);
      const tan = spline.getTangentAt(clampedT).normalize();
      const r = new THREE.Vector3().crossVectors(tan, WORLD_UP);
      if (r.lengthSq() < 1e-4) r.set(1, 0, 0);
      r.normalize();
      const u = new THREE.Vector3().crossVectors(r, tan).normalize();
      p.addScaledVector(r, offX).addScaledVector(u, offY);
      return { pos: p, tangent: tan };
    };

    // 1. Zero free floating crystals/module crates in flight (modules are bought with Flys in Hangar!)

    // 2. Mission-Specific Distinct 3D Objectives (Missions Mode Only)
    if (this.gameMode === 'missions') {
      if (contract.contractId === 'reactor_drain') {
        // Map 6 ("Erebus Rift"): 3 collectible armored cargo crates along the rift!
        const crateSpecs: Array<{ t: number; ox: number; oy: number }> = [
          { t: 0.21, ox: -11, oy: 2 },
          { t: 0.50, ox: 13, oy: -2 },
          { t: 0.78, ox: -10, oy: 3 },
        ];
        crateSpecs.forEach((spec, idx) => {
          const { pos, tangent } = placeAt(spec.t, spec.ox, spec.oy);
          const { group, spinner } = createCargoCrateMesh();
          group.position.copy(pos);
          group.lookAt(pos.clone().add(tangent));
          this.missionGroup.add(group);
          this.missionProps.push({
            id: 100 + idx,
            kind: 'cargo_crate',
            t: spec.t,
            offsetX: spec.ox,
            offsetY: spec.oy,
            pos: pos.clone(),
            radius: 19.5,
            group,
            spinner,
            resolved: false,
          });
        });
      } else if (contract.contractId === 'elimination') {
        // Map 8 ("Kessler Belt"): 42 shimmering golden 3D Flys coins (10 Flys each = 420 Flys total!)
        this.ensureCoinFarmAssets();
        if (
          this.coinFarmBodyGeo &&
          this.coinFarmFaceGeo &&
          this.coinFarmRimMat &&
          this.coinFarmFaceMat &&
          this.coinFarmHaloGeo &&
          this.coinFarmHaloMat
        ) {
          const coinCount = 42;
          for (let idx = 0; idx < coinCount; idx++) {
            const frac = idx / (coinCount - 1);
            const t = 0.026 + frac * 0.90;
            const ox = Math.sin(idx * 0.58) * 14.5;
            const oy = Math.cos(idx * 0.44) * 5.2;
            const { pos } = placeAt(t, ox, oy);
            const group = new THREE.Group();
            const spinner = new THREE.Group();
            const rim = new THREE.Mesh(this.coinFarmBodyGeo, this.coinFarmRimMat);
            rim.rotation.x = Math.PI / 2;
            spinner.add(rim);
            const frontFace = new THREE.Mesh(this.coinFarmFaceGeo, this.coinFarmFaceMat);
            frontFace.position.z = 0.56;
            spinner.add(frontFace);
            const backFace = new THREE.Mesh(this.coinFarmFaceGeo, this.coinFarmFaceMat);
            backFace.position.z = -0.56;
            backFace.rotation.y = Math.PI;
            spinner.add(backFace);
            const halo = new THREE.Mesh(this.coinFarmHaloGeo, this.coinFarmHaloMat);
            spinner.add(halo);
            spinner.rotation.y = idx * 0.45;
            group.add(spinner);
            group.position.copy(pos);
            this.missionGroup.add(group);
            this.missionProps.push({
              id: 200 + idx,
              kind: 'mission_coin',
              t,
              offsetX: ox,
              offsetY: oy,
              pos: pos.clone(),
              radius: 14.5,
              group,
              spinner,
              resolved: false,
            });
          }
        }
      } else if (contract.contractId === 'laser_grid') {
        const gateTs = [0.18, 0.31, 0.44, 0.57, 0.70, 0.83];
        gateTs.forEach((t, idx) => {
          const ox = (idx % 2 === 0 ? -1 : 1) * 8;
          const oy = ((idx % 3) - 1) * 4;
          const { pos, tangent } = placeAt(t, ox, oy);
          const { group, spinner } = createLaserGateBarrierMesh();
          group.position.copy(pos);
          group.lookAt(pos.clone().add(tangent));
          this.missionGroup.add(group);
          this.missionProps.push({
            id: 300 + idx,
            kind: 'laser_gate',
            t,
            offsetX: ox,
            offsetY: oy,
            pos: pos.clone(),
            radius: 13.5,
            group,
            spinner,
            resolved: false,
          });
        });
      } else if (contract.contractId === 'meteor_storm') {
        const startPos = spline.getPointAt(0.008);
        const startTan = spline.getTangentAt(0.008).normalize();
        const startRight = new THREE.Vector3().crossVectors(startTan, WORLD_UP);
        if (startRight.lengthSq() < 1e-4) startRight.set(1, 0, 0);
        startRight.normalize();
        const startUp = new THREE.Vector3().crossVectors(startRight, startTan).normalize();
        this.meteorShower = createMeteorShowerRig(
          {
            playerPos: { x: startPos.x, y: startPos.y, z: startPos.z },
            forward: { x: startTan.x, y: startTan.y, z: startTan.z },
            right: { x: startRight.x, y: startRight.y, z: startRight.z },
            up: { x: startUp.x, y: startUp.y, z: startUp.z },
            playerSpeedUnitsPerSec: this.stats.topSpeedKmh * 0.32,
          },
          8,
          12
        );
        this.missionGroup.add(this.meteorShower.group);
      }
    }

    // 3. Risk Run Twin Portal Fork disabled (mode removed)
  }

  private restoreFreeFlightWorldState(): void {
    if (this.freeFlightSavedPlanet) {
      this.freeFlightSavedPlanet.obj.position.copy(this.freeFlightSavedPlanet.origPos);
      this.freeFlightSavedPlanet = null;
    }
    for (const item of this.freeFlightSavedBackdrop) {
      item.obj.position.copy(item.origPos);
    }
    this.freeFlightSavedBackdrop = [];
    for (const ast of this.freeFlightSavedAsteroids) {
      const orbit = ast.obj.userData.orbitAsteroid as OrbitAsteroidSpec | undefined;
      if (orbit) {
        orbit.baseX = ast.origBaseX;
        orbit.baseY = ast.origBaseY;
        orbit.baseZ = ast.origBaseZ;
      }
      ast.obj.position.set(ast.origBaseX, ast.origBaseY, ast.origBaseZ);
    }
    this.freeFlightSavedAsteroids = [];
    this.freeFlightTravelDist = 0;
    this.clearCoinFarmCoins();
  }

  private ensureCoinFarmAssets(): void {
    if (this.coinFarmBodyGeo) return;
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d');
      if (ctx) {
        // Transparent background so the hexagonal coin face clips seamlessly inside the 3D beveled hex rim
        ctx.clearRect(0, 0, 256, 256);
        const s = 256 / 24;
        const hexPath = (pts: Array<[number, number]>) => {
          ctx.beginPath();
          pts.forEach(([x, y], i) => {
            if (i === 0) ctx.moveTo(x * s, y * s);
            else ctx.lineTo(x * s, y * s);
          });
          ctx.closePath();
        };

        // Exact vertical-pointy FlysCoin outer beveled metallic gold hexagon
        const outerHex: Array<[number, number]> = [
          [12, 1.4],
          [21.1, 6.7],
          [21.1, 17.3],
          [12, 22.6],
          [2.9, 17.3],
          [2.9, 6.7],
        ];
        const rimGrad = ctx.createLinearGradient(3 * s, 2 * s, 21 * s, 22 * s);
        rimGrad.addColorStop(0, '#fff3b0');
        rimGrad.addColorStop(0.42, '#f5b832');
        rimGrad.addColorStop(1, '#9a5607');
        hexPath(outerHex);
        ctx.fillStyle = rimGrad;
        ctx.fill();

        // Recessed dark metallic inner honeycomb chamber
        const innerHex: Array<[number, number]> = [
          [12, 3.7],
          [19.1, 7.8],
          [19.1, 16.2],
          [12, 20.3],
          [4.9, 16.2],
          [4.9, 7.8],
        ];
        const coreGrad = ctx.createLinearGradient(5 * s, 4 * s, 19 * s, 20 * s);
        coreGrad.addColorStop(0, '#462806');
        coreGrad.addColorStop(1, '#1e1103');
        hexPath(innerHex);
        ctx.fillStyle = coreGrad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(253, 230, 138, 0.55)';
        ctx.lineWidth = 0.65 * s;
        ctx.stroke();

        // Aerospace winged-diamond Flys credit insignia (upper + lower chevron)
        const wingGrad = ctx.createLinearGradient(7 * s, 6 * s, 17 * s, 18 * s);
        wingGrad.addColorStop(0, '#fff9d6');
        wingGrad.addColorStop(0.55, '#fbbf24');
        wingGrad.addColorStop(1, '#d97706');
        ctx.fillStyle = wingGrad;

        ctx.beginPath();
        ctx.moveTo(12 * s, 5.9 * s);
        ctx.lineTo(16.8 * s, 12.1 * s);
        ctx.lineTo(12 * s, 10.6 * s);
        ctx.lineTo(7.2 * s, 12.1 * s);
        ctx.closePath();
        ctx.fill();

        ctx.globalAlpha = 0.92;
        ctx.beginPath();
        ctx.moveTo(12 * s, 12.4 * s);
        ctx.lineTo(15.1 * s, 13.4 * s);
        ctx.lineTo(12 * s, 18.1 * s);
        ctx.lineTo(8.9 * s, 13.4 * s);
        ctx.closePath();
        ctx.fill();
        ctx.globalAlpha = 1;

        this.coinFarmFaceTex = new THREE.CanvasTexture(c);
        this.coinFarmFaceTex.colorSpace = THREE.SRGBColorSpace;
      }
    }
    // 6-sided vertical-pointy hexagonal gold coin body + upright dual emblem planes + hex halo ring
    this.coinFarmBodyGeo = new THREE.CylinderGeometry(4.2, 4.2, 1.08, 6);
    this.coinFarmFaceGeo = new THREE.PlaneGeometry(8.5, 8.5);
    this.coinFarmHaloGeo = new THREE.TorusGeometry(5.1, 0.24, 6, 6);
    this.coinFarmRimMat = new THREE.MeshStandardMaterial({
      color: 0xf5b832,
      emissive: 0xd97706,
      emissiveIntensity: 0.62,
      metalness: 0.88,
      roughness: 0.2,
    });
    this.coinFarmFaceMat = new THREE.MeshStandardMaterial({
      map: this.coinFarmFaceTex ?? undefined,
      color: 0xffffff,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.34,
      metalness: 0.55,
      roughness: 0.28,
      transparent: true,
      alphaTest: 0.25,
    });
    this.coinFarmHaloMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
  }

  private clearCoinFarmCoins(): void {
    while (this.coinFarmGroup.children.length > 0) {
      this.coinFarmGroup.remove(this.coinFarmGroup.children[0]);
    }
    if (this.coinFarmGroup.parent) {
      this.coinFarmGroup.parent.remove(this.coinFarmGroup);
    }
    this.coinFarmCoins = [];
  }

  private placeCoinFarmNodeAtDist(
    node: { group: THREE.Group; basePos: THREE.Vector3; spinPhase: number; collected: boolean },
    alongDist: number
  ): void {
    // Balanced, flowing 3D exploration slalom — exciting to carve among meteorites,
    // without impossible ±84 unit teleports between consecutive coins!
    const placed = computeCoinFarmPlacement({
      mapIndex: this.mapDef.index,
      coinIndex: this.coinFarmRibbonIndex,
      prevLat: this.coinFarmRibbonLat,
      prevVert: this.coinFarmRibbonVert,
    });
    this.coinFarmRibbonLat = placed.nextAnchorLat;
    this.coinFarmRibbonVert = placed.nextAnchorVert;
    this.coinFarmRibbonIndex++;

    node.basePos
      .copy(this.freeFlightOrigin)
      .addScaledVector(this.freeFlightDir, alongDist)
      .addScaledVector(this.freeFlightRight, placed.lat)
      .addScaledVector(this.freeFlightUp, placed.vert);
    node.group.position.copy(node.basePos);
    node.collected = false;
    node.group.visible = this.coinFarmEarnedFlys < this.coinFarmMaxFlys;
  }

  private initCoinFarmCoins(): void {
    this.clearCoinFarmCoins();
    this.ensureCoinFarmAssets();
    if (
      !this.coinFarmBodyGeo ||
      !this.coinFarmFaceGeo ||
      !this.coinFarmRimMat ||
      !this.coinFarmFaceMat ||
      !this.coinFarmHaloGeo ||
      !this.coinFarmHaloMat
    ) {
      return;
    }

    const cfg = getCoinFarmConfigByMapId(this.mapDef.id);
    const searchParams =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const overrideSec = Number(searchParams?.get('testCoinFarmSec') ?? '0');
    this.coinFarmDurationSec =
      Number.isFinite(overrideSec) && overrideSec > 0 ? overrideSec : cfg.durationSec;
    this.coinFarmRemainingSec = this.coinFarmDurationSec;
    this.coinFarmEarnedFlys = 0;
    this.coinFarmMaxFlys = cfg.maxFlys;
    this.coinFarmCoinValue = cfg.coinValueFlys;
    this.coinFarmSpacing = cfg.coinSpacingUnits;
    this.coinFarmNextSpawnDist = 115;
    this.coinFarmRibbonIndex = 0;
    this.coinFarmRibbonLat = 0;
    this.coinFarmRibbonVert = 0;

    this.scene.add(this.coinFarmGroup);
    const poolCount = 48;
    for (let i = 0; i < poolCount; i++) {
      const g = new THREE.Group();
      const rim = new THREE.Mesh(this.coinFarmBodyGeo, this.coinFarmRimMat);
      rim.rotation.x = Math.PI / 2;
      g.add(rim);
      const frontFace = new THREE.Mesh(this.coinFarmFaceGeo, this.coinFarmFaceMat);
      frontFace.position.z = 0.56;
      g.add(frontFace);
      const backFace = new THREE.Mesh(this.coinFarmFaceGeo, this.coinFarmFaceMat);
      backFace.position.z = -0.56;
      backFace.rotation.y = Math.PI;
      g.add(backFace);
      const halo = new THREE.Mesh(this.coinFarmHaloGeo, this.coinFarmHaloMat);
      halo.rotation.z = Math.PI / 6;
      g.add(halo);
      const node = {
        group: g,
        basePos: new THREE.Vector3(),
        spinPhase: i * 0.53,
        collected: false,
      };
      this.placeCoinFarmNodeAtDist(node, this.coinFarmNextSpawnDist);
      this.coinFarmNextSpawnDist += this.coinFarmSpacing * (0.78 + ((i * 37) % 10) * 0.055);
      this.coinFarmGroup.add(g);
      this.coinFarmCoins.push(node);
    }
  }

  private initSeamlessFreeFlightWorld(): void {
    this.restoreFreeFlightWorldState();
    this.freeFlightOrigin.copy(this.playerFreePos);
    this.freeFlightDir.copy(this.playerForward).normalize();
    this.freeFlightRight.crossVectors(this.freeFlightDir, WORLD_UP);
    if (this.freeFlightRight.lengthSq() < 1e-4) this.freeFlightRight.set(1, 0, 0);
    this.freeFlightRight.normalize();
    this.freeFlightUp.crossVectors(this.freeFlightRight, this.freeFlightDir).normalize();
    const { yaw, pitch } = yawPitchFromForward(this.freeFlightDir);
    this.freeFlightGuideYaw = yaw;
    this.freeFlightGuidePitch = pitch;
    this.freeFlightTravelDist = 0;

    let seed = this.mapDef.index * 7919 + 421;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const rawAsteroids: THREE.Object3D[] = [];
    const tmpRel = new THREE.Vector3();
    const tmpBox = new THREE.Box3();
    const tmpSphere = new THREE.Sphere();

    for (const child of this.worldGroup.children) {
      const name = child.name || '';
      if (name.startsWith('space-body-')) {
        tmpRel.subVectors(child.position, this.freeFlightOrigin);
        let relF = tmpRel.dot(this.freeFlightDir);
        let relR = tmpRel.dot(this.freeFlightRight);
        let relU = tmpRel.dot(this.freeFlightUp);
        if (relF < 1500) relF = 2450;
        else if (relF > 4400) relF = 4000;
        relR = THREE.MathUtils.clamp(relR, -2100, 2100);
        relU = THREE.MathUtils.clamp(relU, -550, 1250);
        this.freeFlightSavedPlanet = {
          obj: child,
          origPos: child.position.clone(),
          relForward: relF,
          relRight: relR,
          relUp: relU,
        };
        child.position
          .copy(this.freeFlightOrigin)
          .addScaledVector(this.freeFlightDir, relF)
          .addScaledVector(this.freeFlightRight, relR)
          .addScaledVector(this.freeFlightUp, relU);
      } else if (
        name.startsWith('deep-space-star-layer-') ||
        name.startsWith('distant-star-clusters-') ||
        name.startsWith('distant-spiral-galaxy-') ||
        name.startsWith('volumetric-nebula-') ||
        Boolean(child.userData.volumetricCloud)
      ) {
        this.freeFlightSavedBackdrop.push({
          obj: child,
          origPos: child.position.clone(),
          parallax: 1.0,
        });
      } else if (name.startsWith('orbital-moon-')) {
        this.freeFlightSavedBackdrop.push({
          obj: child,
          origPos: child.position.clone(),
          parallax: 0.985,
        });
      } else if (name.startsWith('space-structure-') || name.startsWith('space-hero-')) {
        this.freeFlightSavedBackdrop.push({
          obj: child,
          origPos: child.position.clone(),
          parallax: 0.94,
        });
      } else if (child.userData.orbitAsteroid) {
        rawAsteroids.push(child);
      }
    }

    const total = rawAsteroids.length;
    for (let i = 0; i < total; i++) {
      const child = rawAsteroids[i];
      const orbit = child.userData.orbitAsteroid as OrbitAsteroidSpec;
      tmpBox.setFromObject(child);
      const realRadius = tmpBox.isEmpty()
        ? Math.max(child.scale.x, child.scale.y, child.scale.z) * 1.4
        : tmpBox.getBoundingSphere(tmpSphere).radius;
      const approxRadius = THREE.MathUtils.clamp(realRadius, 3.0, 14);
      // Strictly keep ONLY small nimble meteorites inside the weaveable corridor;
      // medium & giant far-belt rocks keep their authentic Mission flanking/deep-space distances!
      const isCorridorLane = realRadius <= 11.5 && i % 2 === 0;

      const along = 280 + (i / Math.max(1, total)) * 3200 + (rand() - 0.5) * 90;
      let lat: number;
      let vert: number;
      if (isCorridorLane) {
        lat = (rand() * 2 - 1) * 44;
        vert = (rand() * 2 - 1) * 18;
        // Keep the immediate spawn sightline clear so frame 1 is open and scenic
        if (along < 440 && Math.abs(lat) < 18) {
          lat = lat < 0 ? -26 : 26;
        }
      } else if (realRadius > 28) {
        // Giant distant asteroid belt monoliths stay WAY out in deep space just like Missions
        const side = rand() < 0.5 ? -1 : 1;
        lat = side * (440 + realRadius * 2.4 + rand() * 900);
        vert = (rand() * 2 - 1) * 420;
      } else {
        // Normal/medium flanking asteroids stay at authentic Mission corridor margin
        const side = rand() < 0.5 ? -1 : 1;
        lat = side * (105 + realRadius * 1.85 + rand() * 250);
        vert = (rand() * 2 - 1) * 175;
      }

      const newX =
        this.freeFlightOrigin.x +
        this.freeFlightDir.x * along +
        this.freeFlightRight.x * lat +
        this.freeFlightUp.x * vert;
      const newY =
        this.freeFlightOrigin.y +
        this.freeFlightDir.y * along +
        this.freeFlightRight.y * lat +
        this.freeFlightUp.y * vert;
      const newZ =
        this.freeFlightOrigin.z +
        this.freeFlightDir.z * along +
        this.freeFlightRight.z * lat +
        this.freeFlightUp.z * vert;

      this.freeFlightSavedAsteroids.push({
        obj: child,
        origBaseX: orbit.baseX,
        origBaseY: orbit.baseY,
        origBaseZ: orbit.baseZ,
        isCorridorLane,
        hitCooldown: 0,
        approxRadius,
        realRadius,
      });

      orbit.baseX = newX;
      orbit.baseY = newY;
      orbit.baseZ = newZ;
      child.position.set(newX, newY, newZ);
    }

    this.initCoinFarmCoins();
  }

  private updateSeamlessFreeFlightWorld(dt: number): boolean {
    const px = this.playerFreePos.x;
    const py = this.playerFreePos.y;
    const pz = this.playerFreePos.z;
    const dx = px - this.freeFlightOrigin.x;
    const dy = py - this.freeFlightOrigin.y;
    const dz = pz - this.freeFlightOrigin.z;
    const travel =
      dx * this.freeFlightDir.x + dy * this.freeFlightDir.y + dz * this.freeFlightDir.z;
    this.freeFlightTravelDist = travel;

    // 1. Keep the colossal hero planet gliding majestically forever with subtle orbital wave
    if (this.freeFlightSavedPlanet) {
      const p = this.freeFlightSavedPlanet;
      const waveR = Math.sin(travel * 0.00014) * 320;
      const waveU = Math.cos(travel * 0.00011) * 110;
      p.obj.position
        .copy(this.playerFreePos)
        .addScaledVector(this.freeFlightDir, p.relForward)
        .addScaledVector(this.freeFlightRight, p.relRight + waveR)
        .addScaledVector(this.freeFlightUp, p.relUp + waveU);
    }

    // 2. Co-move deep-space stars, galaxies, nebulae, and moons so space is truly infinite
    for (const item of this.freeFlightSavedBackdrop) {
      item.obj.position
        .copy(item.origPos)
        .addScaledVector(this.freeFlightDir, travel * item.parallax);
    }

    // 3. Silently recycle the map's real authentic meteorites ahead of the ship
    const shipPos = this.playerFreePos;
    for (const ast of this.freeFlightSavedAsteroids) {
      if (ast.hitCooldown > 0) ast.hitCooldown = Math.max(0, ast.hitCooldown - dt);
      const orbit = ast.obj.userData.orbitAsteroid as OrbitAsteroidSpec | undefined;
      if (!orbit) continue;

      const along =
        (orbit.baseX - px) * this.freeFlightDir.x +
        (orbit.baseY - py) * this.freeFlightDir.y +
        (orbit.baseZ - pz) * this.freeFlightDir.z;

      if (along < -170) {
        const ahead = 2200 + Math.random() * 1450;
        let lat: number;
        let vert: number;
        if (ast.isCorridorLane) {
          lat = (Math.random() * 2 - 1) * 44;
          vert = (Math.random() * 2 - 1) * 18;
        } else if (ast.realRadius > 28) {
          const side = Math.random() < 0.5 ? -1 : 1;
          lat = side * (440 + ast.realRadius * 2.4 + Math.random() * 900);
          vert = (Math.random() * 2 - 1) * 420;
        } else {
          const side = Math.random() < 0.5 ? -1 : 1;
          lat = side * (105 + ast.realRadius * 1.85 + Math.random() * 250);
          vert = (Math.random() * 2 - 1) * 175;
        }
        orbit.baseX =
          px +
          this.freeFlightDir.x * ahead +
          this.freeFlightRight.x * lat +
          this.freeFlightUp.x * vert;
        orbit.baseY =
          py +
          this.freeFlightDir.y * ahead +
          this.freeFlightRight.y * lat +
          this.freeFlightUp.y * vert;
        orbit.baseZ =
          pz +
          this.freeFlightDir.z * ahead +
          this.freeFlightRight.z * lat +
          this.freeFlightUp.z * vert;
      }

      if (ast.isCorridorLane && ast.hitCooldown <= 0 && shipPos) {
        const hitDist = ast.approxRadius + 4.0;
        if (shipPos.distanceToSquared(ast.obj.position) <= hitDist * hitDist) {
          ast.hitCooldown = 1.4;
          this.cameraTrauma = Math.min(0.58, this.cameraTrauma + 0.36);
          this.hitFlash = 'armor';
          this.hitFlashTimer = 0.2;
          this.speedKmh = Math.max(this.stats.topSpeedKmh * 0.72, this.speedKmh * 0.86);
          this.spawnExplosion(ast.obj.position, false);
          this.audio.playExplosion(false);
          this.hitWobbleTime = 0;
          this.hitWobbleStrength = 0.13;
          const relLat =
            (ast.obj.position.x - px) * this.freeFlightRight.x +
            (ast.obj.position.y - py) * this.freeFlightRight.y +
            (ast.obj.position.z - pz) * this.freeFlightRight.z;
          this.hitWobbleDirection = relLat >= 0 ? -1 : 1;
        }
      }
    }

    // 4. Timed Coin Farm: tick countdown, animate & magnetically collect 3D golden Flys coins!
    this.coinFarmRemainingSec = Math.max(0, this.coinFarmRemainingSec - dt);
    // Crisp pickup magnet: rewarding when banking toward scattered coins, without vacuuming off-line coins when flying straight!
    const magnetRadius =
      (this.stats.moduleBonuses?.pickupRadiusMul ?? 1) > 1 ? 27 : 20;
    const magnetSq = magnetRadius * magnetRadius;
    const collectSq = 12.0 * 12.0;

    for (const coin of this.coinFarmCoins) {
      const along =
        (coin.basePos.x - px) * this.freeFlightDir.x +
        (coin.basePos.y - py) * this.freeFlightDir.y +
        (coin.basePos.z - pz) * this.freeFlightDir.z;

      if (coin.collected || along < -65) {
        if (this.coinFarmEarnedFlys < this.coinFarmMaxFlys) {
          const targetAlong = Math.max(
            this.coinFarmNextSpawnDist,
            travel + 2200
          );
          this.placeCoinFarmNodeAtDist(coin, targetAlong);
          this.coinFarmNextSpawnDist = targetAlong + this.coinFarmSpacing;
        } else {
          coin.group.visible = false;
        }
        continue;
      }

      if (!coin.group.visible) continue;
      coin.spinPhase += dt * 2.6;
      coin.group.rotation.y = coin.spinPhase;

      if (shipPos) {
        let dSq = coin.group.position.distanceToSquared(shipPos);
        if (dSq > collectSq && dSq <= magnetSq) {
          coin.group.position.lerp(shipPos, Math.min(1, dt * 11.5));
          dSq = coin.group.position.distanceToSquared(shipPos);
        } else if (dSq > magnetSq) {
          const bob = Math.sin(coin.spinPhase * 1.4) * 1.25;
          coin.group.position
            .copy(coin.basePos)
            .addScaledVector(this.freeFlightUp, bob);
          dSq = coin.group.position.distanceToSquared(shipPos);
        }

        if (dSq <= collectSq) {
          coin.collected = true;
          coin.group.visible = false;
          this.ringsPassed++;
          this.coinComboTimer = 2.8;
          this.audio.playCoinPickup(this.coinCombo);
          this.coinCombo++;
          this.coinFarmEarnedFlys = Math.min(
            this.coinFarmMaxFlys,
            this.coinFarmEarnedFlys + this.coinFarmCoinValue
          );
        }
      }
    }

    if (
      this.coinFarmRemainingSec <= 0 ||
      this.coinFarmEarnedFlys >= this.coinFarmMaxFlys
    ) {
      return true;
    }
    return false;
  }

  // PUBLIC API FOR REACT UI
  public configurePreview(
    map: MapDef,
    plane: PlaneDef,
    stats: ComputedCombatStats,
    ammoReserve: number,
    missileStock: number,
    startingArmor?: number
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
    this.armor =
      startingArmor !== undefined
        ? Math.max(0, Math.min(stats.maxArmor, Math.round(startingArmor)))
        : stats.maxArmor;
    this.hp = stats.maxHp;

    if (mapChanged) {
      this.rebuildWorld(map);
      this.loadStudioTexturesForMap(map);
      if (this.mode !== 'hangar') {
        this.spawnRivals(map);
      }
    }
    if (planeChanged) {
      this.spawnPlayerAircraft(plane, desiredVisibleMissiles);
      if (!mapChanged && this.mode !== 'hangar') {
        this.spawnRivals(map);
      }
    }
    if (this.playerRig && this.playerRig.missileMeshes.length > 0) {
      this.playerRig.missileMeshes.forEach((m, idx) => {
        m.visible = idx < this.raceMissiles;
      });
    }
    this.emitHud();
  }

  public startRace(
    ammoReserve: number,
    missileStock: number,
    gameMode: GameMode = 'missions',
    startingArmor?: number
  ): void {
    this.restoreFreeFlightWorldState();
    this.clearCombatFx();
    this.podiumCeremony.hide();
    this.worldGroup.visible = true;
    this.cloudGroup.visible = true;
    const isFreeFlight = gameMode === 'free_flight';
    this.gameMode = gameMode;
    this.mode = isFreeFlight ? 'playing' : 'countdown';
    const contract = getMissionContractByMapId(this.mapDef.id);
    const searchParams =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const isMissileTurretTest = searchParams?.get('testMissileTurret') === '1';
    const isFinishViewTest = searchParams?.get('testFinishView') === '1';
    const skipCountdownForTest = Boolean(
      searchParams &&
        (searchParams.get('testNoCountdown') === '1' ||
          searchParams.get('testCargoView') === '1' ||
          searchParams.get('testCargoTow') === '1' ||
          searchParams.get('testCargoIntercept') === '1' ||
          searchParams.get('testTurretFire') === '1' ||
          isFinishViewTest ||
          isMissileTurretTest)
    );
    this.countdownSec = isFreeFlight ? 0 : skipCountdownForTest ? 0.05 : 1.85;
    this.lastCountdownInt = 4;
    this.elapsedSec = isMissileTurretTest ? 3.0 : 0;
    this.playerT = isFinishViewTest ? 0.945 : 0.004;
    this.prevPlayerT = this.playerT;
    this.offsetX = 0;
    this.offsetY = 0;
    this.velX = 0;
    this.velY = 0;
    this.bankRoll = 0;
    this.pitchAngle = 0;
    this.barrelRollTimer = 0;
    this.speedKmh = this.stats.topSpeedKmh * 0.9;
    this.flowBonusKmh = 0;
    const isPermaBoostStart = gameMode === 'missions' && contract.contractId === 'core_evac';
    this.nitroPct = isPermaBoostStart ? 100 : 50;
    this.boosting = isPermaBoostStart;
    this.boostLatched = isPermaBoostStart;
    this.rivalFireGlobalCooldown = 0;

    this.armor =
      startingArmor !== undefined
        ? Math.max(0, Math.min(this.stats.maxArmor, Math.round(startingArmor)))
        : this.stats.maxArmor;
    this.hp = this.stats.maxHp;
    this.ammo = ammoReserve;
    this.startAmmo = ammoReserve;
    const planeBayCap = Math.max(0, this.planeDef.baseMissileCapacity);
    const hangarLoaded = Math.min(planeBayCap, Math.max(0, missileStock));
    const bonusModMissiles = isFreeFlight ? 0 : this.stats.moduleBonuses?.extraStartingMissiles ?? 0;
    this.raceMissiles =
      !isFreeFlight && this.stats.hasMissiles
        ? Math.min(this.stats.missileCarryCap, hangarLoaded + bonusModMissiles)
        : 0;
    this.startMissiles = hangarLoaded;
    this.tempPickedMissiles = bonusModMissiles;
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
    this.lockedTurret = null;
    this.cardsCollectedInFlight = 0;
    this.energyShieldReady = Boolean(this.stats.moduleBonuses?.firstHitShield);
    this.reviveInvulnTimer = 0;
    this.generatorsDestroyed = 0;
    this.coresCollected = 0;
    this.reactorTimerSec = 0;
    this.eliminationTimerSec = 0;
    this.laserGatesCleared = 0;
    this.bossRivalIds = [];
    this.bossArmorBrokenIds.clear();
    this.missionFlysCollected = 0;
    this.bossDefeated = false;
    this.bossDamageDealt = 0;
    this.bossVictoryDelayTimer = 0;
    this.markedTargetsDestroyed = 0;
    this.riskRunWave = 1;
    this.riskRunAccumulatedFlys = 0;
    this.riskRunAccumulatedCards = 0;
    this.riskRunForkActive = false;
    this.slowMoTimer = 0;
    this.slowMoTargetRival = null;
    this.hitFlash = 'none';
    this.hitFlashTimer = 0;
    this.cameraTrauma = 0;
    const locContract = getLocalizedMissionContract(contract, this.lang);
    const farmCfg = getCoinFarmConfigByMapId(this.mapDef.id);
    this.eventBanner = isFreeFlight
      ? this.lang === 'en'
        ? `COIN FARM · ${farmCfg.durationMin} MIN · UP TO ${farmCfg.maxFlys.toLocaleString('en-US')} FLYS`
        : `ФАРМ МОНЕТ · ${farmCfg.durationMin} МИН · ДО ${farmCfg.maxFlys.toLocaleString('ru-RU')} FLYS`
      : `${locContract.badge} · ${locContract.title.toUpperCase()}`;
    this.eventTone = 'gold';
    this.eventBannerTimer = 2.2;
    this.keys.clear();
    this.touchSteer = { x: 0, y: 0, boost: false };

    // Pick one of 15 distinct Cargo Raider variations for this flight BEFORE spawning rivals!
    this.cargoRaiderVariation = selectCargoRaiderVariation(
      this.mapDef.index,
      this.cargoRunCounter++
    );
    // Rebuild player aircraft showing EXACT loaded missile count for this race!
    this.spawnPlayerAircraft(this.planeDef, this.raceMissiles);
    this.spawnMissionPropsForMode();
    this.spawnRivals(this.mapDef);
    this.obstacleHitCooldown = 0;
    this.firedSurpriseIds.clear();
    this.sunGlare = 0;
    this.cloudDragTimer = 0;
    this.cloudBannerCooldown = 0;
    this.electricShockTimer = 0;
    this.electricShockBannerCooldown = 0;
    this.electricShockSourcePos = null;
    this.jellyfishSlowTimer = 0;
    this.jellyfishShockHitCooldown = 0;
    this.shipElectricShockArcs.hide();
    this.cargoFormationSideSign = 1;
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
      diffProfile.enemyRocketIntervalSec > 0 ? Math.max(2.6, diffProfile.enemyRocketIntervalSec * 0.34) : 999;
    this.incomingAlertTimer = 0;
    for (const g of this.world.gates) {
      const hideGate = isFreeFlight;
      g.passed = hideGate;
      g.group.visible = !hideGate;
    }
    for (const o of this.world.obstacles) {
      const hideObs = isFreeFlight;
      o.spec.resolved = hideObs;
      o.group.visible = !hideObs;
      if (o.bonusVisual) o.bonusVisual.visible = !isFreeFlight;
    }
    for (const t of this.world.turrets) {
      t.cooldown = isMissileTurretTest ? 0.08 : 0.45;
      t.burstShotsRemaining = 0;
      t.burstShotTimer = 0;
      t.laserFlashTimer = 0;
      t.barrelRecoil[0] = 0;
      t.barrelRecoil[1] = 0;
      t.barrelMeshes[0].position.z = 5.5;
      t.barrelMeshes[1].position.z = 5.5;
      t.laserBeam.visible = false;
      t.laserCore.visible = false;
      t.laserBeamMat.opacity = 0;
      t.laserCoreMat.opacity = 0;
      t.muzzleFlashMats[0].color.setHex(0xff2d48);
      t.muzzleFlashMats[1].color.setHex(0xff2d48);
      t.hp = t.maxHp;
      t.alive = !isFreeFlight;
      t.group.visible = !isFreeFlight;
    }
    if (this.world.finishLandmark) {
      this.world.finishLandmark.group.visible = !isFreeFlight;
    }
    for (const ev of this.world.militaryBlastEvents) {
      ev.triggered = false;
    }
    this.cargoInterception = createInitialCargoInterceptionState();
    this.cargoFormationLocked = false;
    this.cargoCarrierSmoothedSpeedKmh = 0;
    this.rivalPostGrabClimbTimer = -1;
    this.rivalGrabOffsetX = 0;
    this.rivalGrabOffsetY = 0;
    this.cargoGrabBufferTimer = 0;
    this.cargoGrabPrompt = 'none';
    this.cargoGrabDistM = 0;
    this.pendingCarrierHit = false;
    this.pendingCloseRivalHitId = null;
    this.stealWarnBannerCooldown = 0;
    const cn = this.world.cargoNode;
    const allowCargo =
      this.gameMode === 'missions' &&
      getMissionContractByMapId(this.mapDef.id).enableCargoHeist;
    if (cn) {
      cn.state = allowCargo ? 'waiting' : 'collected';
      cn.pullProgress = 0;
      cn.platformGroup.visible = allowCargo;
      cn.crateGroup.visible = allowCargo;
      cn.pointerArrowGroup.visible = allowCargo;
      cn.crateGroup.scale.setScalar(CARGO_PLATFORM_CRATE_SCALE);
      cn.crateGroup.position.copy(cn.baseCrateWorldPos);
      cn.rivalAnchorPos.copy(cn.baseCrateWorldPos);
    }
    this.tractorBeam.setTint('player');
    this.tractorBeam.setCrateWrapVisible(true);
    this.tractorBeam.hide();
    this.rivalTractorBeam.setTint('player');
    this.rivalTractorBeam.setCrateWrapVisible(false);
    this.rivalTractorBeam.hide();

    // Set start gantry lights RED
    this.world.startLights.forEach((m) => m.color.setHex(0xef4444));

    this.hangarPlatformGroup.visible = false;
    this.mouseSteerActive = false;
    this.mouseNormX = 0;
    this.mouseNormY = 0;
    this.mouseTargetX = 0;
    this.mouseTargetY = 0;
    this.lastPointerClientX = null;
    this.lastPointerClientY = null;
    this.syncCockpitMeshVisibility();
    this.resetFreeFlightStartPose();
    this.applyFreeFlightTransform();
    if (isFreeFlight) {
      this.initSeamlessFreeFlightWorld();
    }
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
    this.requestFlightPointerLock();
    this.updateFlightCursorStyle();
    this.emitHud();
  }

  public setMode(mode: AirEngineMode): void {
    this.mode = mode;
    if (mode === 'hangar') {
      this.releaseFlightPointerLock();
      this.clearCombatFx();
      this.clearMissionObjects();
      this.restoreFreeFlightWorldState();
      if (this.world?.finishLandmark) this.world.finishLandmark.group.visible = true;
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
      this.releaseFlightPointerLock();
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
    this.applyLightingForMode();
    this.updateFlightCursorStyle();
    this.syncCockpitMeshVisibility();
    this.emitHud();
  }

  private applyLightingForMode(): void {
    const isHangar = this.mode === 'hangar';
    if (isHangar) {
      // Main menu showcase: balanced metallic sheen without blinding hotspots or flat matte look
      this.sunLight.intensity = this.baseSunIntensity * 0.78;
      this.hemiLight.intensity = 1.1;
      this.rimLight.intensity = 0.92;
      this.scene.environmentIntensity = 0.82;
      if (this.bloomPass) {
        this.bloomPass.strength = 0.24;
        this.bloomPass.radius = 0.36;
        this.bloomPass.threshold = 0.85;
      }
      if (this.heroKeyLight) {
        this.heroKeyLight.intensity = 2.45;
      }
      if (this.heroCoolRimLight) {
        this.heroCoolRimLight.color.setHex(0x7bd8ff);
        this.heroCoolRimLight.intensity = 1.75;
      }
      if (this.heroWarmRimLight) {
        this.heroWarmRimLight.color.setHex(0xffc888);
        this.heroWarmRimLight.intensity = 1.45;
      }
    } else {
      // Active flight / game: 100% original untouched lighting
      this.sunLight.intensity = this.baseSunIntensity;
      this.hemiLight.intensity = 1.05;
      this.rimLight.intensity = 1.25;
      this.scene.environmentIntensity = 1.15;
      if (this.bloomPass) {
        this.bloomPass.strength = this.baseBloomStrength;
        this.bloomPass.radius = 0.38;
        this.bloomPass.threshold = 0.78;
      }
      if (this.heroKeyLight) {
        this.heroKeyLight.intensity = 3.8;
      }
      if (this.heroCoolRimLight) {
        this.heroCoolRimLight.color.setHex(0x52e8ff);
        this.heroCoolRimLight.intensity = 3.0;
      }
      if (this.heroWarmRimLight) {
        this.heroWarmRimLight.color.setHex(0xffb86c);
        this.heroWarmRimLight.intensity = 2.4;
      }
    }
  }

  public showPodiumPreview(_placement: PodiumRank, _initialElapsedSec = 0): void {
    // Clean map backdrop preview with ZERO fireworks or podium void: frame the real played map!
    this.clearCombatFx();
    this.podiumCeremony.hide();
    this.riskRunForkActive = false;
    this.hangarPlatformGroup.visible = false;
    this.worldGroup.visible = true;
    this.cloudGroup.visible = true;
    this.sunGlare = 0;
    this.underwaterMode = false;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(this.mapDef.palette.fogColor);
      this.scene.fog.density = this.mapDef.palette.fogDensity;
    }
    this.scene.background = new THREE.Color(this.mapDef.palette.fogColor);
    if (this.playerRig && this.world) {
      this.playerRig.root.visible = true;
      const previewT = 0.34;
      this.playerT = previewT;
      this.world.spline.getPointAt(previewT, this.playerFreePos);
      this.world.spline.getTangentAt(previewT, this.playerForward).normalize();
      this.playerFreePos.y += 4.5;
      this.bankRoll = 0.08;
      this.pitchAngle = 0.02;
      this.applyFreeFlightTransform();
      this.snapFlightCamera();
    }
    this.mode = 'finished';
    this.applyLightingForMode();
    this.renderFrame();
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

  /**
   * Rewarded Ad Hook #3: Emergency Shield Revive — restores hull & resumes flight right where the pilot fell!
   */
  public reviveWithEmergencyShield(): void {
    if (this.mode !== 'finished') return;
    this.armor = Math.round(this.stats.maxArmor * 0.65);
    this.hp = this.stats.maxHp;
    this.reviveInvulnTimer = 3.2;
    this.energyShieldReady = true;
    this.hitFlash = 'armor';
    this.hitFlashTimer = 0.45;
    if (this.reactorTimerSec <= 3 && getMissionContractByMapId(this.mapDef.id).contractId === 'reactor_drain') {
      this.reactorTimerSec = 10;
    }
    this.mode = 'playing';
    this.worldGroup.visible = true;
    this.cloudGroup.visible = true;
    if (this.playerRig) this.playerRig.root.visible = true;
    for (const r of this.rivals) {
      if (r.state === 'alive') r.rig.root.visible = true;
    }
    this.audio.startEngine();
    this.requestFlightPointerLock();
    this.showBanner(
      this.lang === 'en' ? 'EMERGENCY SHIELD ONLINE!' : 'АВАРИЙНЫЙ ЩИТ АКТИВИРОВАН!',
      'cyan',
      2.0
    );
    this.emitHud();
  }

  /**
   * Risk Run («Куш-забег») Twin Portal Fork choice:
   * - 'cashout': Green Portal — bank 100% of accumulated Flys & Holo-Cards safely!
   * - 'continue': Red Portal — repair +35% armor, +1 missile, escalate to next wave ×2!
   */
  public chooseRiskRunDecision(choice: 'cashout' | 'continue'): void {
    if (this.gameMode !== 'risk_run' || this.mode !== 'playing') return;
    const haul = computeRiskRunWaveHaul(
      this.riskRunAccumulatedFlys,
      this.riskRunAccumulatedCards,
      this.riskRunWave
    );
    this.riskRunAccumulatedFlys = haul.nextTotalFlys;
    this.riskRunAccumulatedCards = haul.nextCardsCount;
    this.riskRunForkActive = false;

    if (choice === 'cashout') {
      this.audio.playPurchaseFanfare();
      this.finishRace(true, true, true);
      return;
    }

    // Push luck to next wave!
    this.riskRunWave += 1;
    const nextCfg = getRiskRunWaveConfig(this.riskRunWave);
    this.armor = Math.min(
      this.stats.maxArmor,
      this.armor + Math.round(this.stats.maxArmor * nextCfg.armorRepairOnContinuePct)
    );
    if (this.stats.hasMissiles) {
      const mRes = tryCollectTrackMissile(this.raceMissiles, this.stats.missileCarryCap);
      if (mRes.collected) {
        this.raceMissiles = mRes.nextMissiles;
        this.tempPickedMissiles++;
        if (this.playerRig) {
          this.playerRig.missileMeshes.forEach((m, i) => {
            m.visible = i < this.raceMissiles;
          });
        }
      }
    }
    this.reviveInvulnTimer = 2.0;
    this.clearCombatFx();
    this.resetFreeFlightStartPose();
    this.spawnRivals(this.mapDef);
    for (const g of this.world.gates) {
      g.passed = false;
      g.group.visible = true;
    }
    for (const o of this.world.obstacles) {
      o.spec.resolved = false;
      o.group.visible = true;
    }
    for (const t of this.world.turrets) {
      t.alive = true;
      t.group.visible = true;
    }
    this.spawnMissionPropsForMode();
    this.audio.playAfterburnerIgnite();
    this.showBanner(
      this.lang === 'en'
        ? `WAVE ${this.riskRunWave} · MULTIPLIER ×${nextCfg.multiplier}!`
        : `ВОЛНА ${this.riskRunWave} · МНОЖИТЕЛЬ ×${nextCfg.multiplier}!`,
      'rose',
      2.2
    );
    this.emitHud();
  }

  public fireMissileAction(): void {
    if (this.mode !== 'playing' || this.gameMode === 'free_flight') return;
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
    const cdMul = this.stats.moduleBonuses?.missileCooldownMul ?? 1;
    this.missileCooldown = (launchCount >= 2 ? 0.85 : 0.7) * cdMul;
    this.audio.playMissileLaunch();

    const aliveTargets = this.findRankedLockTargets();
    const primaryTarget = this.lockedTarget || aliveTargets[0] || null;
    const secondaryTarget =
      aliveTargets.find((r) => r !== primaryTarget) || primaryTarget;
    const turretLookup = this.findBestForwardTurret();
    const fallbackTurret = this.lockedTurret || turretLookup.turret;
    const fallbackDrone =
      !primaryTarget && !fallbackTurret
        ? this.lockedDrone || this.findBestForwardDrone().drone
        : null;
    // Enemy rival ships ALWAYS take #1 priority; only fire at turrets when no rival target is locked/in range!
    const prioritizeTurret = Boolean(this.lockedTurret) && !primaryTarget;

    const lateralOffsets = launchCount >= 2 ? [-1.95, 1.95] : [0];

    for (let s = 0; s < launchCount; s++) {
      this.raceMissiles--;
      // Purchased hangar missiles are ALWAYS consumed FIRST and persisted immediately!
      // Track-picked missiles are temporary in-flight pickups only and never protect or refill hangar stock.
      if (this.hangarMissilesFired < this.startMissiles) {
        this.hangarMissilesFired++;
        const remainingPurchased = Math.max(0, this.startMissiles - this.hangarMissilesFired);
        this.callbacks.onPurchasedMissileSpent?.(this.planeDef.id, remainingPurchased);
      } else if (this.tempPickedMissiles > 0) {
        this.tempPickedMissiles--;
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

      const target = prioritizeTurret ? null : s === 0 ? primaryTarget : secondaryTarget;
      const targetTurret = prioritizeTurret
        ? fallbackTurret
        : target
        ? null
        : fallbackTurret;
      this.missiles.push({
        mesh: rocket,
        target,
        targetTurret,
        targetDrone: target || targetTurret ? null : fallbackDrone,
        vel: forward.multiplyScalar(435),
        life: 18.0,
        smokeAccum: 0,
      });
    }

    const lockedLabel = prioritizeTurret
      ? t.turretLockLabel
      : primaryTarget
      ? primaryTarget.name
      : fallbackTurret
      ? t.turretLockLabel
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
    if (this.riskRunForkActive) {
      if (e.code === 'Digit1') {
        e.preventDefault();
        this.chooseRiskRunDecision('cashout');
        return;
      }
      if (e.code === 'Digit2') {
        e.preventDefault();
        this.chooseRiskRunDecision('continue');
        return;
      }
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      e.preventDefault();
      if (this.cargoGrabPrompt === 'rival') {
        this.triggerCargoGrabAction();
      } else {
        this.triggerBoostAction();
      }
    } else if (e.code === 'KeyB') {
      e.preventDefault();
      this.triggerBoostAction();
    } else if (e.code === 'KeyR' || e.code === 'KeyE' || e.code === 'KeyF') {
      this.fireMissileAction();
    } else if (e.code === 'KeyQ') {
      this.triggerBarrelRoll(-1);
    }
  };

  public triggerCargoGrabAction(): void {
    if (this.mode !== 'playing') return;
    this.cargoGrabBufferTimer = 0.25;
  }

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onWindowBlur = (): void => {
    this.keys.clear();
    this.mouseSteerActive = false;
    this.mouseNormX = 0;
    this.mouseNormY = 0;
    this.mouseTargetX = 0;
    this.mouseTargetY = 0;
    this.lastPointerClientX = null;
    this.lastPointerClientY = null;
    this.touchSteer = { x: 0, y: 0, boost: false };
    this.releaseFlightPointerLock();
  };

  private isFlightPointerLocked(): boolean {
    return typeof document !== 'undefined' && document.pointerLockElement === this.renderer.domElement;
  }

  private requestFlightPointerLock(): void {
    if (this.mode !== 'playing' && this.mode !== 'countdown') return;
    if (this.isFlightPointerLocked()) return;
    const el = this.renderer.domElement;
    if (typeof el.requestPointerLock !== 'function') return;
    try {
      const maybePromise = el.requestPointerLock() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {
          // Iframe/browser policy may decline Pointer Lock; clamped viewport tracking stays active.
        });
      }
    } catch {
      // Ignore if pointer lock is unavailable in embedded preview frames.
    }
  }

  private releaseFlightPointerLock(): void {
    if (this.isFlightPointerLocked() && typeof document.exitPointerLock === 'function') {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore
      }
    }
    this.renderer.domElement.style.cursor = '';
  }

  private updateFlightCursorStyle(): void {
    if (this.mode === 'playing' || this.mode === 'countdown') {
      this.renderer.domElement.style.cursor = this.isFlightPointerLocked() ? 'none' : 'crosshair';
    } else {
      this.renderer.domElement.style.cursor = '';
    }
  }

  private onPointerLockChange = (): void => {
    this.updateFlightCursorStyle();
  };

  private computeSoftCourseGuide(): { yaw: number; pitch: number } {
    const tClamped = THREE.MathUtils.clamp(this.playerT, 0.0005, 0.992);
    // Look FAR ahead (~16% of the track) so local S-bend detours NEVER forcibly yank the ship sideways!
    const lookAheadT = Math.min(0.992, tClamped + 0.16);
    this.world.spline.getPointAt(lookAheadT, _v1);

    // In the final stretch (t >= 0.72), blend straight toward the Finish Portal itself so the pilot
    // can fly directly to the finish without any forced detour curve!
    if (tClamped >= 0.72) {
      const finishBlend = THREE.MathUtils.clamp((tClamped - 0.72) / 0.12, 0, 1);
      _v1.lerp(this.finishWorldPos, finishBlend);
    }

    _v2.subVectors(_v1, this.playerFreePos);
    if (_v2.lengthSq() < 900) {
      this.world.spline.getTangentAt(0.992, _v2);
    }
    return yawPitchFromForward(_v2);
  }

  private syncMouseNormFromCorridor(): void {
    const guide = this.computeSoftCourseGuide();
    let relYaw = this.playerYaw - guide.yaw;
    while (relYaw > Math.PI) relYaw -= Math.PI * 2;
    while (relYaw < -Math.PI) relYaw += Math.PI * 2;
    const relPitch = this.playerPitch - guide.pitch;

    const rx = THREE.MathUtils.clamp(-relYaw / FREE_FLIGHT_ENVELOPE.maxMouseYawRad, -1, 1);
    const ry = THREE.MathUtils.clamp(relPitch / FREE_FLIGHT_ENVELOPE.maxMousePitchRad, -1, 1);
    const invPow = 1 / 1.15;
    this.mouseNormX = Math.sign(rx) * Math.pow(Math.abs(rx), invPow);
    this.mouseNormY = Math.sign(ry) * Math.pow(Math.abs(ry), invPow);
    this.mouseTargetX = this.mouseNormX;
    this.mouseTargetY = this.mouseNormY;
  }

  private onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    if (this.mode !== 'playing' && this.mode !== 'countdown') return;

    const rect = this.container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    if (this.isFlightPointerLocked()) {
      // Calm, spacious locked relative steering — zero cursor escape and zero high-DPI twitch
      const dx = Number.isFinite(e.movementX) ? e.movementX : 0;
      const dy = Number.isFinite(e.movementY) ? e.movementY : 0;
      if (Math.abs(dx) > 360 || Math.abs(dy) > 360) return;
      if (dx === 0 && dy === 0) return;
      const sensX = 1.55 / Math.max(420, rect.width * 0.85);
      const sensY = 1.55 / Math.max(320, rect.height * 0.85);
      this.mouseTargetX = THREE.MathUtils.clamp(this.mouseTargetX + dx * sensX, -1, 1);
      this.mouseTargetY = THREE.MathUtils.clamp(this.mouseTargetY - dy * sensY, -1, 1);
      this.mouseSteerActive = true;
      return;
    }

    if (e.target instanceof HTMLElement && e.target.closest('button')) return;
    if (!this.mouseSteerActive) {
      if (this.lastPointerClientX === null || this.lastPointerClientY === null) {
        this.lastPointerClientX = e.clientX;
        this.lastPointerClientY = e.clientY;
        return;
      }
      const movedSq =
        (e.clientX - this.lastPointerClientX) * (e.clientX - this.lastPointerClientX) +
        (e.clientY - this.lastPointerClientY) * (e.clientY - this.lastPointerClientY);
      if (movedSq < 64) {
        return;
      }
    }
    this.lastPointerClientX = e.clientX;
    this.lastPointerClientY = e.clientY;

    // Clamped viewport tracking with gentle 1.04x margin so full corridor range is reachable smoothly
    const rawNx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const rawNy = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    this.mouseTargetX = THREE.MathUtils.clamp(rawNx * 1.04, -1, 1);
    this.mouseTargetY = THREE.MathUtils.clamp(rawNy * 1.04, -1, 1);
    this.mouseSteerActive = true;
  };

  private onCanvasPointerDown = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    if (this.mode !== 'playing' && this.mode !== 'countdown') return;
    if (!this.isFlightPointerLocked()) {
      this.requestFlightPointerLock();
    }
    if (this.mode !== 'playing') return;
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

  private readonly asteroidPosScratch = { x: 0, y: 0, z: 0 };
  private readonly planetSunScratch = { x: 0, y: 0, z: 0 };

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
      const earthTime = object.userData.earthTimeUniform as { value: number } | undefined;
      if (earthTime) {
        earthTime.value = this.hangarClock;
      }
      const sunUniform = object.userData.dayNightSunUniform as THREE.Vector3 | undefined;
      if (sunUniform) {
        const mapIdx = (object.userData.dayNightMapIndex as number | undefined) ?? 1;
        const seedMs = (object.userData.dayNightSeedMs as number | undefined) ?? 0;
        computePlanetDayNightSunDir(mapIdx, seedMs, this.hangarClock, this.planetSunScratch);
        sunUniform.set(this.planetSunScratch.x, this.planetSunScratch.y, this.planetSunScratch.z);
      }
      const orbit = object.userData.orbitAsteroid as OrbitAsteroidSpec | undefined;
      if (orbit) {
        evaluateAsteroidMotion(
          orbit.presetIndex ?? 0,
          orbit.baseX,
          orbit.baseY,
          orbit.baseZ,
          orbit.ampX,
          orbit.ampY,
          orbit.ampZ,
          nowSec,
          orbit.speed,
          orbit.phase,
          this.asteroidPosScratch
        );
        object.position.set(
          this.asteroidPosScratch.x,
          this.asteroidPosScratch.y,
          this.asteroidPosScratch.z
        );
        object.rotation.x += orbit.rotX * dt;
        object.rotation.y += orbit.rotY * dt;
        object.rotation.z += orbit.rotZ * dt;
      }
      const gasMeteorite = object.userData.gasMeteorite as GasMeteoriteRuntime | undefined;
      if (gasMeteorite) {
        updateGasMeteoriteAssembly(gasMeteorite, nowSec);
      }
      const volCloud = object.userData.volumetricCloud as VolumetricCloudRuntime | undefined;
      if (volCloud) {
        updateVolumetricCloudCluster(volCloud, nowSec);
      }
      const spaceMine = object.userData.spaceMine as SpaceMineRuntime | undefined;
      if (spaceMine) {
        updateSpaceMine(spaceMine, nowSec);
      }
      const electricOrb = object.userData.electricChargeOrb as ElectricChargeOrbRuntime | undefined;
      if (electricOrb) {
        updateElectricChargeOrb(electricOrb, nowSec, this.camera.position);
      }
      const planetCorona = object.userData.electricPlanetCorona as ElectricPlanetCoronaRuntime | undefined;
      if (planetCorona) {
        updateElectricPlanetCoronaArcs(planetCorona, nowSec, this.camera.position);
      }
      const moltenLava = object.userData.moltenLavaMass as MoltenLavaMassRuntime | undefined;
      if (moltenLava) {
        updateMoltenLavaMass(moltenLava, nowSec);
      }
      const jellyfish = object.userData.jellyfish as JellyfishRuntime | undefined;
      if (jellyfish) {
        updateJellyfish(jellyfish, nowSec);
      }
    });

    // Advance procedural snowstorm sky shader time on Map 9
    const skyMat = this.world?.skyMesh?.material as THREE.ShaderMaterial | undefined;
    if (skyMat && skyMat.uniforms && skyMat.uniforms.uTime) {
      skyMat.uniforms.uTime.value = nowSec;
    }

    // Map 9: Update serene world-space drifting crystalline snowfall (zero splashes/canopy blobs/lightning flashes)
    if (this.mapDef.index === 9 && this.map9Rain) {
      const storm = computeStormRainAerodynamics(nowSec, this.playerT, 1.0);
      const jetWorldSpeed = this.speedKmh * 0.32 * storm.speedDragMult;
      _v2.copy(this.playerForward).multiplyScalar(jetWorldSpeed);
      updateHeavyRainSystem(
        this.map9Rain,
        this.camera.position,
        this.camera.quaternion,
        dt,
        nowSec,
        storm.gustVelX / 22,
        0,
        this.playerRig?.root.position,
        this.playerRig?.root.quaternion,
        _v2
      );
      if (this.scene.fog instanceof THREE.FogExp2) {
        this.scene.fog.color.setHex(0x456b8e);
        this.scene.fog.density = 0.00026 * (0.95 + Math.sin(nowSec * 0.32) * 0.06);
      }
      this.hemiLight.intensity = 1.48;
    }

    // Map 7: Live electrostatic mutual repulsion & crackling discharge arcs between nearby Electric Charge Orbs!
    if (this.mapDef.index === 7) {
      const beltOrbs = this.worldGroup.userData.electricOrbs as
        | Array<{ obj: THREE.Object3D; node: ElectricOrbRepulsionNode }>
        | undefined;
      if (beltOrbs && beltOrbs.length > 0) {
        const nodes: ElectricOrbRepulsionNode[] = [];
        for (let i = 0; i < beltOrbs.length; i++) {
          const entry = beltOrbs[i];
          entry.node.x = entry.obj.position.x;
          entry.node.y = entry.obj.position.y;
          entry.node.z = entry.obj.position.z;
          nodes.push(entry.node);
        }
        const arcs = stepElectricOrbRepulsion(nodes, dt, 26, 62, 28);
        for (let i = 0; i < beltOrbs.length; i++) {
          const entry = beltOrbs[i];
          entry.obj.position.x += entry.node.repelX;
          entry.obj.position.y += entry.node.repelY;
          entry.obj.position.z += entry.node.repelZ;
          const orbRt = entry.obj.userData.electricChargeOrb as ElectricChargeOrbRuntime | undefined;
          if (orbRt) {
            orbRt.sparkBoost = entry.node.sparkTimer > 0 ? Math.min(1, entry.node.sparkTimer / 0.34) : 0;
          }
        }
        this.updateRepulsionArcLines(arcs, nowSec);
      }
    } else if (this.repulsionArcRibbons.length > 0) {
      for (const rib of this.repulsionArcRibbons) {
        rib.mesh.visible = false;
      }
    }
  }

  private updateRepulsionArcLines(
    arcs: Array<{ ax: number; ay: number; az: number; bx: number; by: number; bz: number; intensity: number }>,
    nowSec: number
  ): void {
    const levels = 4;
    const segs = 1 << levels;
    const snap = Math.floor(nowSec * 15);
    while (this.repulsionArcRibbons.length < arcs.length) {
      const geo = new THREE.BufferGeometry();
      const verts = new Float32Array((segs + 1) * 2 * 3);
      const uvs = new Float32Array((segs + 1) * 2 * 2);
      const indices: number[] = [];
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        uvs[i * 4] = u;
        uvs[i * 4 + 1] = 0;
        uvs[i * 4 + 2] = u;
        uvs[i * 4 + 3] = 1;
        if (i < segs) {
          const a = i * 2;
          const b = a + 1;
          const c = a + 2;
          const d = a + 3;
          indices.push(a, c, b, b, c, d);
        }
      }
      const posAttr = new THREE.BufferAttribute(verts, 3);
      geo.setAttribute('position', posAttr);
      geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      geo.setIndex(indices);
      const mat = new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: 0.9 },
          uColorCore: { value: new THREE.Color(0xffffff) },
          uColorOuter: { value: new THREE.Color(0x38e8ff) },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uIntensity;
          uniform vec3 uColorCore;
          uniform vec3 uColorOuter;
          varying vec2 vUv;
          void main() {
            float d = abs(vUv.y - 0.5) * 2.0;
            float core = exp(-d * d * 18.0);
            float innerGlow = exp(-d * d * 5.2);
            float outerAura = exp(-d * d * 1.9);
            float pulse = 0.8 + 0.2 * sin(vUv.x * 26.0 - uTime * 38.0);
            float endFade = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
            float alpha = (core * 1.15 + innerGlow * 0.65 + outerAura * 0.28) * uIntensity * pulse * endFade;
            vec3 col = mix(uColorOuter, uColorCore, clamp(core * 1.25 + innerGlow * 0.25, 0.0, 1.0));
            gl_FragColor = vec4(col * (0.95 + core * 0.95), clamp(alpha, 0.0, 1.0));
          }
        `,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      this.worldGroup.add(mesh);
      this.repulsionArcRibbons.push({
        mesh,
        posAttr,
        mat,
        pts: new Float32Array((segs + 1) * 3),
        lastSnap: -1,
      });
    }

    const camPos = this.camera.position;
    for (let i = 0; i < this.repulsionArcRibbons.length; i++) {
      const rib = this.repulsionArcRibbons[i];
      if (!rib.mesh.parent) {
        this.worldGroup.add(rib.mesh);
      }
      if (i >= arcs.length) {
        rib.mesh.visible = false;
        continue;
      }
      const arc = arcs[i];
      rib.mesh.visible = true;
      rib.mat.uniforms.uTime.value = nowSec;
      rib.mat.uniforms.uIntensity.value = Math.min(1.25, 0.68 + arc.intensity * 0.6);

      const dx = arc.bx - arc.ax;
      const dy = arc.by - arc.ay;
      const dz = arc.bz - arc.az;
      const span = Math.max(1e-3, Math.hypot(dx, dy, dz));
      _v1.set(dx / span, dy / span, dz / span);
      if (Math.abs(_v1.y) > 0.9) _v2.set(1, 0, 0);
      else _v2.set(0, 1, 0);
      _v3.crossVectors(_v1, _v2).normalize();
      _v4.crossVectors(_v1, _v3).normalize();

      const pts = rib.pts;
      pts[0] = arc.ax;
      pts[1] = arc.ay;
      pts[2] = arc.az;
      pts[segs * 3] = arc.bx;
      pts[segs * 3 + 1] = arc.by;
      pts[segs * 3 + 2] = arc.bz;

      let step = segs;
      let amp = span * 0.14;
      let seed = snap * 47 + i * 193;
      const rand = () => {
        const s = Math.sin(seed++ * 127.1 + 311.7) * 43758.5453123;
        return s - Math.floor(s);
      };
      for (let lv = 0; lv < levels; lv++) {
        const half = step >> 1;
        for (let k = 0; k < segs; k += step) {
          const k0 = k * 3;
          const k1 = (k + step) * 3;
          const km = (k + half) * 3;
          const j1 = (rand() - 0.5) * 2 * amp;
          const j2 = (rand() - 0.5) * 2 * amp;
          pts[km] = (pts[k0] + pts[k1]) * 0.5 + _v3.x * j1 + _v4.x * j2;
          pts[km + 1] = (pts[k0 + 1] + pts[k1 + 1]) * 0.5 + _v3.y * j1 + _v4.y * j2;
          pts[km + 2] = (pts[k0 + 2] + pts[k1 + 2]) * 0.5 + _v3.z * j1 + _v4.z * j2;
        }
        step = half;
        amp *= 0.52;
      }

      const halfW = THREE.MathUtils.clamp(span * 0.022, 0.32, 0.92);
      for (let s = 0; s <= segs; s++) {
        const px = pts[s * 3];
        const py = pts[s * 3 + 1];
        const pz = pts[s * 3 + 2];
        const pPrev = Math.max(0, s - 1) * 3;
        const pNext = Math.min(segs, s + 1) * 3;
        _v1.set(pts[pNext] - pts[pPrev], pts[pNext + 1] - pts[pPrev + 1], pts[pNext + 2] - pts[pPrev + 2]);
        _v2.set(camPos.x - px, camPos.y - py, camPos.z - pz);
        _v3.crossVectors(_v1, _v2);
        if (_v3.lengthSq() < 1e-6) _v3.set(0, 1, 0);
        else _v3.normalize();
        const taper = 0.52 + 0.58 * Math.sin((s / segs) * Math.PI);
        const w = halfW * taper;
        rib.posAttr.setXYZ(s * 2, px - _v3.x * w, py - _v3.y * w, pz - _v3.z * w);
        rib.posAttr.setXYZ(s * 2 + 1, px + _v3.x * w, py + _v3.y * w, pz + _v3.z * w);
      }
      rib.posAttr.needsUpdate = true;
    }
  }

  private triggerElectricShock(sourcePos?: THREE.Vector3, durationSec = 0.85, briefZap = false): void {
    this.electricShockDuration = Math.max(0.2, durationSec);
    this.electricShockTimer = durationSec;
    if (sourcePos) {
      if (!this.electricShockSourcePos) this.electricShockSourcePos = sourcePos.clone();
      else this.electricShockSourcePos.copy(sourcePos);
    } else {
      this.electricShockSourcePos = null;
    }
    this.hitFlash = 'armor';
    this.hitFlashTimer = Math.max(this.hitFlashTimer, briefZap ? 0.14 : 0.30);
    this.cameraTrauma = Math.min(1, Math.max(this.cameraTrauma, briefZap ? 0.22 : 0.46));
    if (this.electricShockBannerCooldown <= 0) {
      this.electricShockBannerCooldown = briefZap ? 1.85 : 1.6;
      this.audio.playLaserClear();
      this.showBanner(
        this.lang === 'en' ? 'ELECTRIC SHOCK!' : 'ЭЛЕКТРИЧЕСКИЙ РАЗРЯД!',
        'cyan',
        briefZap ? 0.72 : 1.2
      );
    }
  }

  private renderFrame(): void {
    if (this.composer) {
      try {
        this.composer.render();
        return;
      } catch {
        this.composer.dispose();
        this.composer = null;
        this.bloomPass = null;
      }
    }
    this.renderer.render(this.scene, this.camera);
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

  private resetFreeFlightStartPose(): void {
    this.world.spline.getPointAt(0.992, this.finishWorldPos);
    let startT = 0.004;
    let startOffX = 0;
    let startOffY = 0;

    // Invisible verification query hooks for inspecting the cargo platform, electric tow tether, & rockets/turrets
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const cn = this.world.cargoNode;
      if (params.get('testFinishView') === '1') {
        startT = 0.942;
        startOffX = 0;
        startOffY = 0;
      } else if (cn && (params.get('testCargoView') === '1' || params.get('testCargoTow') === '1')) {
        const approachDist = params.get('testCargoTow') === '1' ? 52 : 112;
        const approachLift = params.get('testCargoTow') === '1' ? 3 : 14;
        this.world.spline.getTangentAt(cn.t, _tangent).normalize();
        this.playerFreePos
          .copy(cn.baseCrateWorldPos)
          .addScaledVector(_tangent, -approachDist);
        this.playerFreePos.y += approachLift;
        this.playerT = Math.max(0.01, cn.t - 0.02);
        this.projectFreePosToSpline();
        startT = this.playerT;
        startOffX = this.offsetX;
        startOffY = this.offsetY;
      } else if (params.get('testCargoIntercept') === '1' && cn && this.rivals.length > 0) {
        const thief = this.rivals[0];
        const testT = Math.min(0.75, cn.t + 0.14);
        thief.splineT = testT;
        thief.offsetX = 11;
        thief.offsetY = 1.5;
        thief.wobblePhase = 0;
        const thiefPos = this.world.spline.getPointAt(testT);
        this.world.spline.getTangentAt(testT, _tangent).normalize();
        _right.crossVectors(_tangent, WORLD_UP).normalize();
        thiefPos.addScaledVector(_right, 11);
        thiefPos.y += 1.5;
        thief.rig.root.position.copy(thiefPos);
        this.cargoInterception = {
          carrier: 'rival',
          carrierRivalId: thief.id,
          stealPressure: 0,
          stealCooldownSec: 0,
          stealsSuffered: 1,
          recapturesCount: 0,
        };
        this.cargoFormationLocked = true;
        cn.state = 'rival_towing';
        cn.pullProgress = 1;
        cn.rivalAnchorPos.copy(thiefPos);
        cn.towPos.copy(thiefPos).addScaledVector(_tangent, -11.2);
        cn.towPos.y -= 0.65;
        cn.crateGroup.position.copy(cn.towPos);
        cn.crateGroup.scale.setScalar(RIVAL_CARGO_TOW_SCALE);
        this.tractorBeam.hide();
        this.rivalTowTailPos
          .copy(thiefPos)
          .addScaledVector(_tangent, -4.0)
          .addScaledVector(WORLD_UP, -0.2);
        this.rivalTractorBeam.setTint('player');
        this.rivalTractorBeam.setCrateWrapVisible(false);
        this.rivalTractorBeam.update(this.rivalTowTailPos, cn.towPos, this.hangarClock, this.camera.position);
        this.playerT = Math.max(0.02, testT - 0.0028);
        startT = this.playerT;
        startOffX = -7;
        startOffY = 0;
      } else if (params.get('testRivalRaid') === '1' && cn && this.rivals.length > 0) {
        // Position player ~125m behind the cargo platform right as the raider swoops directly over the deck!
        const raiderSlot = this.cargoRaiderVariation.rivalSlotIndex % 5;
        const raider = this.rivals.find((r) => r.rankIndex === raiderSlot) ?? this.rivals[0];
        this.world.spline.getPointAt(cn.t, _v1);
        this.world.spline.getTangentAt(cn.t, _tangent).normalize();
        _right.crossVectors(_tangent, WORLD_UP).normalize();
        _up.crossVectors(_right, _tangent).normalize();
        const padDelta = _v2.copy(cn.baseCrateWorldPos).sub(_v1);
        const padOffX = padDelta.dot(_right);
        const padOffY = padDelta.dot(_up);
        raider.splineT = Math.max(0.02, cn.t - 0.011);
        raider.offsetX = padOffX;
        raider.offsetY = padOffY + 12;
        raider.hasPrevWorldPos = false;
        this.playerT = Math.max(0.015, cn.t - 0.0185);
        startT = this.playerT;
        startOffX = padOffX * 0.62;
        startOffY = padOffY + 6;
      } else if (params.get('testTurretFire') === '1' && this.world.turrets.length > 0) {
        const firstTurret = this.world.turrets[0];
        firstTurret.cooldown = 0.05;
        this.world.spline.getTangentAt(firstTurret.t, _tangent).normalize();
        this.playerFreePos
          .copy(firstTurret.pos)
          .addScaledVector(_tangent, -175);
        this.playerFreePos.y += 2;
        this.playerT = Math.max(0.01, firstTurret.t - 0.022);
        this.projectFreePosToSpline();
        startT = this.playerT;
        startOffX = this.offsetX;
        startOffY = this.offsetY;
      } else if (params.get('testMissileTurret') === '1' && this.world.gates.length > 0) {
        const firstGate = this.world.gates[0];
        this.world.spline.getTangentAt(firstGate.t, _tangent).normalize();
        this.playerFreePos
          .copy(firstGate.center)
          .addScaledVector(_tangent, -95);
        this.playerFreePos.y += 4;
        this.playerT = Math.max(0.01, firstGate.t - 0.015);
        this.projectFreePosToSpline();
        startT = this.playerT;
        startOffX = this.offsetX;
        startOffY = this.offsetY;
      }
    }

    this.playerYawVel = 0;
    this.playerPitchVel = 0;
    this.hullShudderAmp = 0;
    this.playerT = startT;
    this.prevPlayerT = startT;
    this.offsetX = startOffX;
    this.offsetY = startOffY;
    this.velX = 0;
    this.velY = 0;
    this.syncPlayerFromCorridor(150);
    const startAngles = yawPitchFromForward(this.playerForward);
    this.playerYaw = startAngles.yaw;
    this.playerPitch = startAngles.pitch;
    const startFwd = computeForwardFromYawPitch(this.playerYaw, this.playerPitch);
    this.playerForward.set(startFwd.x, startFwd.y, startFwd.z).normalize();
    this.camSmoothForward.copy(this.playerForward);
    this.prevPlayerFreePos.copy(this.playerFreePos);
  }

  private syncPlayerFromCorridor(worldSpeedUnits = 150): void {
    const t = THREE.MathUtils.clamp(this.playerT, 0.0005, 0.996);
    this.world.spline.getPointAt(t, _v1);
    this.world.spline.getTangentAt(t, _tangent).normalize();
    _right.crossVectors(_tangent, WORLD_UP);
    if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
    _right.normalize();
    _up.crossVectors(_right, _tangent).normalize();

    this.playerFreePos
      .copy(_v1)
      .addScaledVector(_right, this.offsetX)
      .addScaledVector(_up, this.offsetY);

    // Subtle nose-lead into climbs/dives & lateral sweeps — levels back cleanly when steady!
    const safeSpeed = Math.max(90, worldSpeedUnits);
    const latLead = THREE.MathUtils.clamp(this.velX / safeSpeed, -0.24, 0.24);
    const vertLead = THREE.MathUtils.clamp(this.velY / safeSpeed, -0.22, 0.22);
    this.playerForward
      .copy(_tangent)
      .addScaledVector(_right, latLead)
      .addScaledVector(_up, vertLead)
      .normalize();
  }

  private projectFreePosToSpline(): void {
    const spline = this.world.spline;
    const minT = Math.max(0.0005, this.playerT - 0.14);
    const maxT = Math.min(0.996, this.playerT + 0.16);
    let bestT = this.playerT;
    let bestDistSq = Infinity;

    const samples = 28;
    for (let i = 0; i <= samples; i++) {
      const t = minT + ((maxT - minT) * i) / samples;
      spline.getPointAt(t, _v1);
      const dSq = _v1.distanceToSquared(this.playerFreePos);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestT = t;
      }
    }
    const fineSpan = 0.014;
    const fineMin = Math.max(0.0005, bestT - fineSpan);
    const fineMax = Math.min(0.996, bestT + fineSpan);
    for (let i = 0; i <= 8; i++) {
      const t = fineMin + ((fineMax - fineMin) * i) / 8;
      spline.getPointAt(t, _v1);
      const dSq = _v1.distanceToSquared(this.playerFreePos);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestT = t;
      }
    }

    // Continuous sub-millimeter analytical tangent projection eliminates discrete 31m playerT staircase jumps!
    const safeLen = Math.max(100, this.world.splineLength);
    for (let iter = 0; iter < 3; iter++) {
      spline.getPointAt(bestT, _v1);
      spline.getTangentAt(bestT, _tangent).normalize();
      _v2.subVectors(this.playerFreePos, _v1);
      const along = _v2.dot(_tangent);
      bestT = THREE.MathUtils.clamp(bestT + along / safeLen, 0.0005, 0.996);
    }

    spline.getPointAt(bestT, _v1);
    spline.getTangentAt(bestT, _tangent).normalize();
    _right.crossVectors(_tangent, WORLD_UP);
    if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
    _right.normalize();
    _up.crossVectors(_right, _tangent).normalize();

    _v2.subVectors(this.playerFreePos, _v1);
    this.prevPlayerT = this.playerT;
    this.playerT = bestT;
    this.offsetX = _v2.dot(_right);
    this.offsetY = _v2.dot(_up);
  }

  private applyFreeFlightTransform(): void {
    if (!this.playerRig) return;
    this.playerRig.root.position.copy(this.playerFreePos);

    _right.crossVectors(this.playerForward, WORLD_UP);
    if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
    _right.normalize();
    _up.crossVectors(_right, this.playerForward).normalize();

    _v2.copy(this.playerFreePos).add(this.playerForward);
    _mat4.lookAt(this.playerFreePos, _v2, _up);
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

    // Structural hull shudder triggers STRICTLY below 20% HP (hullShudderAmp === 0 when HP >= 20% or armor === 0)
    const shudderRoll =
      this.hullShudderAmp > 0
        ? Math.sin(this.elapsedSec * 29.0) * this.hullShudderAmp
        : 0;
    const shudderPitch =
      this.hullShudderAmp > 0
        ? Math.cos(this.elapsedSec * 23.0) * this.hullShudderAmp * 0.6
        : 0;

    // High-frequency aircraft shock shudder normalized to the exact shock duration (brief ~0.48s zap on Map 5!)
    const shockShudder = computeElectricShockShudder(
      this.electricShockTimer,
      this.hangarClock,
      this.electricShockDuration
    );
    if (shockShudder.intensity > 0) {
      const briefScale = this.electricShockDuration <= 0.55 ? 0.55 : 1.0;
      this.playerRig.root.position
        .addScaledVector(_right, shockShudder.jitterX * briefScale)
        .addScaledVector(_up, shockShudder.jitterY * briefScale);
    }

    this.playerRig.root.rotateY(impactYaw + shockShudder.yawRad);

    let extraRoll = this.bankRoll + impactRoll + shudderRoll + shockShudder.rollRad + this.stormRollRad;
    if (this.barrelRollTimer > 0) {
      const p = 1 - this.barrelRollTimer / Math.max(0.15, this.barrelRollDuration);
      extraRoll += this.barrelRollDir * p * Math.PI * 2;
    }
    this.playerRig.root.rotateZ(-extraRoll);
    this.playerRig.root.rotateX(
      this.pitchAngle * 0.36 + impactPitch + shudderPitch + shockShudder.pitchRad + this.stormPitchRad
    );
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
    const flicker = 0.9 + Math.sin(this.hangarClock * 28) * 0.08;
    const lenScale = (boosting ? 1.55 : 0.86 + speedNorm * 0.34) * flicker;
    for (const flame of rig.afterburners) {
      const plasmaUniforms = flame.userData?.plasmaUniforms as
        | Array<{ uTime: { value: number }; uIntensity: { value: number } }>
        | undefined;
      if (plasmaUniforms) {
        const baseX = (flame.userData.baseScaleX as number) ?? 1;
        const baseY = (flame.userData.baseScaleY as number) ?? 1;
        const widthMul = boosting ? 1.18 : 0.96 + Math.max(0, speedNorm) * 0.1;
        flame.scale.set(baseX * widthMul, baseY * widthMul, lenScale);
        const intensity = boosting
          ? 1.38
          : THREE.MathUtils.clamp(0.78 + Math.max(0, speedNorm) * 0.36, 0.72, 1.12);
        for (const u of plasmaUniforms) {
          u.uTime.value = this.hangarClock;
          u.uIntensity.value = intensity;
        }
      } else {
        flame.scale.set(boosting ? 1.2 : 0.9, lenScale, boosting ? 1.2 : 0.9);
        const flameMaterial = flame.material as THREE.MeshBasicMaterial;
        flameMaterial.opacity = boosting
          ? 0.98
          : THREE.MathUtils.clamp(0.42 + Math.max(0, speedNorm) * 0.22, 0.38, 0.74);
      }
    }
  }

  private spawnExplosion(pos: THREE.Vector3, huge: boolean): void {
    const group = new THREE.Group();
    group.position.copy(pos);

    // Authentic volumetric aerospace detonation (ZERO sphere+ring Saturn-planet geometry!):
    // 1. Brief incandescent core flash sprite (dissolves cleanly in <0.22s)
    const flashMat = new THREE.SpriteMaterial({
      map: this.emberTex,
      color: 0xfff5d6,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const flash = new THREE.Sprite(flashMat);
    const flashSize = huge ? 12.5 : 7.2;
    flash.scale.set(flashSize, flashSize, 1);
    group.add(flash);

    // 2. Multi-layered irregular volumetric combustion flame clouds curling organically outward
    const firePuffs: Array<{ sprite: THREE.Sprite; vel: THREE.Vector3; baseScale: number; rotVel: number }> = [];
    const puffCount = huge ? 8 : 4;
    for (let p = 0; p < puffCount; p++) {
      const isHotCore = p < 2;
      const mat = new THREE.SpriteMaterial({
        map: this.flameTex,
        color: isHotCore ? 0xffe4a0 : p % 2 === 0 ? 0xff7a1a : 0xef4422,
        transparent: true,
        opacity: isHotCore ? 0.92 : 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        rotation: Math.random() * Math.PI * 2,
      });
      const sp = new THREE.Sprite(mat);
      sp.position.set(
        (Math.random() - 0.5) * (huge ? 3.2 : 1.6),
        (Math.random() - 0.5) * (huge ? 2.6 : 1.4),
        (Math.random() - 0.5) * (huge ? 3.2 : 1.6)
      );
      const baseScale = (huge ? 5.2 : 3.1) + Math.random() * (huge ? 3.4 : 1.8);
      sp.scale.set(baseScale, baseScale * (0.9 + Math.random() * 0.35), 1);
      group.add(sp);
      const puffSpeed = huge ? 22 : 14;
      firePuffs.push({
        sprite: sp,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * puffSpeed,
          (Math.random() - 0.3) * puffSpeed * 0.85,
          (Math.random() - 0.5) * puffSpeed
        ),
        baseScale,
        rotVel: (Math.random() - 0.5) * 3.8,
      });
    }

    // 3. Tumbling blackened scorched hull armor shards & white-hot sparks flying in 3D
    const shards: { mesh: THREE.Mesh; vel: THREE.Vector3 }[] = [];
    const shardGeo = new THREE.BoxGeometry(0.76, 0.32, 1.35);
    const hotShardMat = new THREE.MeshBasicMaterial({ color: 0xffb347, toneMapped: false });
    const darkShardMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.84, roughness: 0.3 });
    const count = huge ? 20 : 9;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(shardGeo, i % 3 === 0 ? hotShardMat : darkShardMat);
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      group.add(m);
      const speed = huge ? 68 : 44;
      shards.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * speed,
          (Math.random() - 0.25) * speed * 0.8,
          (Math.random() - 0.5) * speed
        ),
      });
    }

    // 4. High-speed incandescent ember burst + billowing dark soot smoke clouds
    const smokeCount = huge ? 5 : 2;
    for (let k = 0; k < smokeCount; k++) {
      this.spawnSmokePuff(
        pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 4)),
        true,
        huge ? 2.5 : 1.45
      );
    }
    const sparkCount = huge ? 6 : 3;
    for (let s = 0; s < sparkCount; s++) {
      this.spawnFireBurstPuff(
        pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.5, (Math.random() - 0.5) * 2.0, (Math.random() - 0.5) * 2.5)),
        huge ? 1.15 : 0.8
      );
    }

    this.fxGroup.add(group);
    this.explosions.push({ group, flash, firePuffs, shards, age: 0, maxAge: huge ? 0.82 : 0.48 });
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
    const activeContract = getMissionContractByMapId(this.mapDef.id);
    const isSpectreCargoDuel =
      this.gameMode === 'missions' && activeContract.contractId === 'shield_breach';
    // On Map 2 (Contraband), a direct hit immediately knocks cargo loose; on Map 3 (Spectre 1v1),
    // Spectre carries the cargo through missile hits until destroyed (auto-capture) or [SHIFT]-intercepted!
    if (
      !isSpectreCargoDuel &&
      this.cargoInterception.carrier === 'rival' &&
      this.cargoInterception.carrierRivalId === rival.id
    ) {
      this.pendingCarrierHit = true;
    }
    const isBoss = this.bossRivalIds.includes(rival.id);
    const isHeliosBoss =
      this.gameMode === 'missions' && activeContract.contractId === 'boss_helios' && isBoss;
    const bossMul = this.stats.moduleBonuses?.bossDamageMul ?? 1;
    // Map 3 (Spectre 200 HP): 40 HP per missile -> exact 5-missile takedown!
    // Map 10 (Twin Helios 200 HP each = 100 Armor + 100 Hull): 50 HP per missile -> 2 hits crack armor, 4 hits destroy!
    const appliedDmg =
      isBoss && fromMissile
        ? Math.round((isSpectreCargoDuel ? 40 : isHeliosBoss ? 50 : 105) * bossMul)
        : dmg;
    rival.hp -= appliedDmg;
    if (isBoss) {
      this.bossDamageDealt += appliedDmg;
      if (isHeliosBoss && rival.hp <= rival.maxHp * 0.5 && !this.bossArmorBrokenIds.has(rival.id)) {
        this.bossArmorBrokenIds.add(rival.id);
        if (rival.hp > 0) {
          this.showBanner(
            this.lang === 'en'
              ? `${rival.name} ARMOR BROKEN! (${this.bossArmorBrokenIds.size}/2)`
              : `БРОНЯ ${rival.name} ПРОБИТА! (${this.bossArmorBrokenIds.size}/2)`,
            'cyan',
            1.8
          );
        }
      }
    }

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
      if (rival.isMissionTarget) {
        setTargetRimHighlightVisible(rival.targetRimMeshes, false);
        this.markedTargetsDestroyed++;
        if (isSpectreCargoDuel) {
          this.showBanner(
            this.lang === 'en'
              ? 'SPECTRE DESTROYED! DELIVER CARGO TO FINISH!'
              : 'СПЕКТР СБИТ! ДОСТАВЬ ГРУЗ К ФИНИШУ!',
            'gold',
            2.3
          );
        } else if (this.gameMode === 'missions' && activeContract.contractId === 'fugitive_hunt') {
          if (this.markedTargetsDestroyed >= 2) {
            this.bossDefeated = true;
            this.showBanner(
              this.lang === 'en'
                ? 'BOTH TARGETS DESTROYED! RACE TO FINISH!'
                : 'ОБЕ ЦЕЛИ УНИЧТОЖЕНЫ! К ФИНИШУ!',
              'gold',
              2.2
            );
          } else {
            this.showBanner(
              this.lang === 'en' ? 'TARGET DOWN (1/2)!' : 'ЦЕЛЬ СБИТА (1/2)!',
              'gold',
              1.9
            );
          }
        }
      }
      if (isBoss) {
        if (isHeliosBoss) {
          if (this.markedTargetsDestroyed >= 2) {
            this.bossDefeated = true;
            if (this.bossVictoryDelayTimer <= 0) {
              this.bossVictoryDelayTimer = 1.45;
            }
            this.showBanner(
              this.lang === 'en'
                ? 'BOTH HELIOS DESTROYED! VICTORY!'
                : 'ОБА «ГЕЛИОСА» УНИЧТОЖЕНЫ! ПОБЕДА!',
              'gold',
              2.3
            );
          } else {
            this.showBanner(
              this.lang === 'en'
                ? `${rival.name} DESTROYED (1/2)! ONE LEFT!`
                : `${rival.name} СБИТ (1/2)! ОСТАЛСЯ ВТОРОЙ!`,
              'gold',
              2.1
            );
          }
        } else {
          this.bossDefeated = true;
        }
      }
      // Module: Hunter Surge (+35% nitro & speed impulse on kill!)
      const killNitro = this.stats.moduleBonuses?.killNitroBonus ?? 0;
      if (killNitro > 0) {
        this.nitroPct = Math.min(100, this.nitroPct + killNitro);
        this.flowBonusKmh = Math.min(54, this.flowBonusKmh + 22);
      }
      // Module: Nano-Repair (+25 armor restored per enemy takedown!)
      const killArmor = this.stats.moduleBonuses?.killArmorRepair ?? 0;
      if (killArmor > 0 && this.hp > 0) {
        this.armor = Math.min(this.stats.maxArmor, this.armor + killArmor);
      }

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
      // Strongly prefer red-outlined mission targets when locking missiles
      const score = dist * (1.2 - dot) * (r.isMissionTarget ? 0.45 : 1.0);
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

  private findBestForwardTurret(minDot = 0.78, maxRange = 520): {
    turret: BuiltWorld['turrets'][number] | null;
    distM: number;
  } {
    if (!this.playerRig) return { turret: null, distM: 0 };
    const pPos = this.playerRig.root.position;
    const pFwd = _v4.set(0, 0, -1).applyQuaternion(this.playerRig.root.quaternion).normalize();

    let best: BuiltWorld['turrets'][number] | null = null;
    let bestScore = Infinity;
    let bestDist = 0;

    for (const turret of this.world.turrets) {
      if (!turret.alive || !turret.group.visible) continue;
      _v3.subVectors(turret.pos, pPos);
      const dist = _v3.length();
      if (dist < 14 || dist > maxRange) continue;
      const dot = _v3.normalize().dot(pFwd);
      if (dot < minDot) continue;
      const score = dist * (1.22 - dot);
      if (score < bestScore) {
        bestScore = score;
        best = turret;
        bestDist = Math.round(dist);
      }
    }
    return { turret: best, distM: bestDist };
  }

  private updateMissionMechanics(dt: number, rawDt: number): boolean {
    if (!this.playerRig || this.mode !== 'playing') return false;
    const pPos = this.playerRig.root.position;
    const magnetMul = this.stats.moduleBonuses?.pickupRadiusMul ?? 1;
    const contract = getMissionContractByMapId(this.mapDef.id);

    if (this.reviveInvulnTimer > 0) {
      this.reviveInvulnTimer = Math.max(0, this.reviveInvulnTimer - rawDt);
    }

    // 2. Mission-Specific 3D Props (Maps 6, 8, 9)
    if (this.gameMode === 'missions') {
      for (const prop of this.missionProps) {
        if (prop.resolved) continue;
        if (prop.kind === 'cargo_crate') {
          prop.spinner.rotation.y += rawDt * 1.85;
          prop.group.position.y = prop.pos.y + Math.sin(this.elapsedSec * 2.6 + prop.id) * 1.25;
          if (pPos.distanceTo(prop.group.position) <= prop.radius * magnetMul) {
            prop.resolved = true;
            prop.group.visible = false;
            this.coresCollected += 1;
            this.encounterBonusFlys += 50;
            this.nitroPct = Math.min(100, this.nitroPct + 24);
            this.audio.playMissionComplete();
            this.showBanner(
              this.lang === 'en'
                ? `CARGO COLLECTED (${this.coresCollected}/3) +50 FLYS`
                : `ГРУЗ СОБРАН (${this.coresCollected}/3) +50 FLYS`,
              'gold',
              1.6
            );
            this.emitHud();
          }
        } else if (prop.kind === 'mission_coin') {
          prop.spinner.rotation.y += rawDt * 2.85;
          if (pPos.distanceTo(prop.pos) <= prop.radius * magnetMul) {
            prop.resolved = true;
            prop.group.visible = false;
            this.missionFlysCollected += 10;
            this.encounterBonusFlys += 10;
            this.ringsPassed += 1;
            this.coinComboTimer = 3.0;
            this.audio.playCoinPickup(this.coinCombo);
            this.coinCombo += 1;
            this.nitroPct = Math.min(100, this.nitroPct + 5);
            this.emitHud();
          }
        } else if (prop.kind === 'reactor_ring') {
          prop.spinner.rotation.z += rawDt * 1.6;
          if (pPos.distanceTo(prop.pos) <= prop.radius * magnetMul) {
            prop.resolved = true;
            prop.group.visible = false;
            this.audio.playRingPass();
            this.nitroPct = Math.min(100, this.nitroPct + 24);
            this.emitHud();
          }
        } else if (prop.kind === 'laser_gate') {
          prop.spinner.rotation.z += rawDt * 1.75;
          const crossed =
            (this.prevPlayerT <= prop.t && this.playerT >= prop.t) ||
            Math.abs(this.playerT - prop.t) <= 0.0045;
          if (crossed) {
            prop.resolved = true;
            const dCenter = Math.hypot(this.offsetX - prop.offsetX, this.offsetY - prop.offsetY);
            const laserEase = getMissionDifficultyEase(this.gameMode, this.mapDef.index);
            if (dCenter <= prop.radius * laserEase.laserGateRadiusMul) {
              this.laserGatesCleared += 1;
              this.cleanStuntsPassed += 1;
              this.nitroPct = Math.min(100, this.nitroPct + 14);
              this.audio.playLaserClear();
              this.showBanner(
                this.lang === 'en'
                  ? `LASER RING CLEARED (${this.laserGatesCleared}/${contract.laserGatesTarget})`
                  : `ЛАЗЕРНОЕ КОЛЬЦО ПРОЙДЕНО (${this.laserGatesCleared}/${contract.laserGatesTarget})`,
                'cyan',
                1.15
              );
              this.emitHud();
            } else if (dCenter <= prop.radius + 9.5 && this.barrelRollTimer <= 0) {
              this.obstacleHitsCount += 1;
              if (this.applyPlayerCombatHit(24, pPos, false, prop.pos)) {
                return true;
              }
            }
          }
        }
      }

      // Map 4 ("Selena Rift"): Live 3D Falling Meteor Shower plunging diagonally from the lunar sky!
      if (this.meteorShower && this.playerRig) {
        const rightVec = _right.crossVectors(this.playerForward, WORLD_UP);
        if (rightVec.lengthSq() < 1e-4) rightVec.set(1, 0, 0);
        rightVec.normalize();
        const upVec = _up.crossVectors(rightVec, this.playerForward).normalize();
        let meteorCrashed = false;
        this.meteorShower.update(
          rawDt,
          {
            playerPos: { x: pPos.x, y: pPos.y, z: pPos.z },
            forward: { x: this.playerForward.x, y: this.playerForward.y, z: this.playerForward.z },
            right: { x: rightVec.x, y: rightVec.y, z: rightVec.z },
            up: { x: upVec.x, y: upVec.y, z: upVec.z },
            playerSpeedUnitsPerSec: this.speedKmh * 0.32,
          },
          this.mode !== 'playing' || this.barrelRollTimer > 0 || this.reviveInvulnTimer > 0,
          (impactPos) => {
            if (meteorCrashed) return;
            this.obstacleHitsCount += 1;
            this.spawnExplosion(impactPos, false);
            this.speedKmh = Math.max(this.stats.topSpeedKmh * 0.72, this.speedKmh * 0.84);
            this.velX = THREE.MathUtils.clamp(
              this.velX + (pPos.x >= impactPos.x ? 26 : -26),
              -62,
              62
            );
            this.velY = THREE.MathUtils.clamp(this.velY - 14, -52, 52);
            this.showBanner(
              this.lang === 'en' ? 'METEOR IMPACT!' : 'УДАР МЕТЕОРИТА!',
              'rose',
              1.15
            );
            if (this.applyPlayerCombatHit(24, pPos, false, impactPos)) {
              meteorCrashed = true;
            }
          }
        );
        if (meteorCrashed) return true;
      }
    }

    // 3. Risk Run («Куш-забег») Twin Portal Fork
    if (this.gameMode === 'risk_run' && this.riskTwinPortals) {
      this.riskTwinPortals.greenRing.rotation.z += rawDt * 1.9;
      this.riskTwinPortals.redRing.rotation.z -= rawDt * 2.4;

      if (this.playerT >= 0.85 && !this.riskRunForkActive) {
        this.riskRunForkActive = true;
        this.showBanner(
          this.lang === 'en'
            ? 'PORTAL FORK! [1] GREEN: CASH OUT · [2] RED: PUSH ×2!'
            : 'РАЗВИЛКА! [1] ЗЕЛЁНЫЙ: ЗАБРАТЬ КУШ · [2] КРАСНЫЙ: ДАЛЬШЕ ×2!',
          'gold',
          4.0
        );
        this.emitHud();
      }

      if (this.riskRunForkActive) {
        const distGreen = pPos.distanceTo(this.riskTwinPortals.greenCenter);
        const distRed = pPos.distanceTo(this.riskTwinPortals.redCenter);
        if (distGreen <= 24) {
          this.chooseRiskRunDecision('cashout');
          return true;
        }
        if (distRed <= 24) {
          this.chooseRiskRunDecision('continue');
          return true;
        }
      }
    }

    return false;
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

    // Animate unique map-specific 3D Finish Landmarks (Stadium, Cargo Dock, Force-Field Wall, Closing Citadel Doors...)
    for (const u of this.world.portalVortexUniforms) {
      u.uTime.value = this.hangarClock;
    }
    updateTargetRimMaterialTime(this.targetRimMats, this.hangarClock);
    if (this.world.finishLandmark) {
      const finContract = getMissionContractByMapId(this.mapDef.id);
      this.world.finishLandmark.update(this.hangarClock, this.playerT, {
        generatorsDestroyed:
          finContract.contractId === 'shield_breach'
            ? this.markedTargetsDestroyed
            : this.generatorsDestroyed,
        generatorsRequired: finContract.generatorsRequired,
      });
    }
    if (this.mode === 'playing' && this.bossVictoryDelayTimer > 0) {
      this.bossVictoryDelayTimer -= rawDt;
      if (this.bossVictoryDelayTimer <= 0) {
        this.bossVictoryDelayTimer = 0;
        this.finishRace(true, true);
        return;
      }
    }
    if (this.world.cargoNode && (this.mode !== 'playing' || this.cargoInterception.carrier !== 'rival')) {
      animateCargoInterior(this.world.cargoNode, this.hangarClock, rawDt, this.camera.position);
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
      this.applyFreeFlightTransform();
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

    // Map 7 ("Volta Storm"): Permanent Overdrive Boost locked ON from launch to finish!
    const isPermaBoostMission =
      this.gameMode === 'missions' &&
      getMissionContractByMapId(this.mapDef.id).contractId === 'core_evac';
    if (isPermaBoostMission) {
      this.boosting = true;
      this.boostLatched = true;
      this.nitroPct = 100;
      this.boostTimeSec += rawDt;
    } else if (this.boostLatched) {
      // One-tap latching afterburner: tactical burst drains at 35%/s and recharges slowly at 7.5%/s!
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
      const regenMul = this.stats.moduleBonuses?.nitroRegenMul ?? 1;
      this.nitroPct = Math.min(100, this.nitroPct + 7.5 * regenMul * dt);
    }

    // 2. Speed & Skill Flow Bonus — ZERO offLineDrag penalty so players have true freedom to fly any route!
    this.flowBonusKmh = Math.max(0, this.flowBonusKmh - 6.0 * dt);
    const climbEffort = Math.max(0, this.playerForward.y * 28);
    const dangerSurface = getMapSurfaceDangerKind(this.mapDef);
    const surfaceSkimDrag =
      dangerSurface !== 'none' && this.offsetY < -10.5
        ? Math.min(34, (-10.5 - this.offsetY) * 4.0)
        : 0;
    const maneuverSpeedTax = Math.min(54, climbEffort + surfaceSkimDrag);
    const diveMomentum = Math.min(36, Math.max(0, -this.playerForward.y * 42));
    let interceptPaceFactor = 1.0;
    if (
      this.cargoInterception.carrier === 'rival' &&
      this.cargoInterception.carrierRivalId !== null &&
      this.playerRig
    ) {
      const liveCarrier = this.rivals.find(
        (r) => r.id === this.cargoInterception.carrierRivalId && r.state === 'alive'
      );
      if (liveCarrier) {
        interceptPaceFactor = computePlayerInterceptPaceFactor({
          carrier: 'rival',
          playerBoosting: this.boosting,
          distToCarrierRival: this.playerRig.root.position.distanceTo(liveCarrier.rig.root.position),
          rivalAheadOfPlayer: liveCarrier.splineT >= this.playerT - 0.004,
        });
      }
    }
    if (this.cloudDragTimer > 0) {
      this.cloudDragTimer = Math.max(0, this.cloudDragTimer - dt);
    }
    if (this.cloudBannerCooldown > 0) {
      this.cloudBannerCooldown = Math.max(0, this.cloudBannerCooldown - rawDt);
    }
    // Map 5 has ZERO clouds — keep cloud drag inactive so only jellyfish remain.
    this.cloudDragTimer = 0;
    if (this.electricShockTimer > 0) {
      this.electricShockTimer = Math.max(0, this.electricShockTimer - rawDt);
      if (this.electricShockTimer <= 0) {
        this.electricShockSourcePos = null;
      }
    }
    if (this.electricShockBannerCooldown > 0) {
      this.electricShockBannerCooldown = Math.max(0, this.electricShockBannerCooldown - rawDt);
    }
    if (this.jellyfishSlowTimer > 0) {
      this.jellyfishSlowTimer = Math.max(0, this.jellyfishSlowTimer - rawDt);
    }
    if (this.jellyfishShockHitCooldown > 0) {
      this.jellyfishShockHitCooldown = Math.max(0, this.jellyfishShockHitCooldown - rawDt);
    }
    // Map 5: Touching ANY floating jellyfish gives a brief ~10% speed slowdown for a fraction of a second (NO electric shock, NO damage!)
    if (this.mapDef.index === 5 && this.playerRig) {
      const pPosJ = this.playerRig.root.position;
      const jellyHazards = this.worldGroup.userData.jellyfishHazards as
        | Array<{ obj: THREE.Object3D; radius: number }>
        | undefined;
      if (jellyHazards) {
        for (let ji = 0; ji < jellyHazards.length; ji++) {
          const jf = jellyHazards[ji];
          const jPos = jf.obj.position;
          const dx = pPosJ.x - jPos.x;
          const dy = pPosJ.y - jPos.y;
          const dz = pPosJ.z - jPos.z;
          const horizR = jf.radius * 1.05 + 5.2;
          const horizSq = dx * dx + dz * dz;
          if (horizSq <= horizR * horizR && dy >= -jf.radius * 1.65 - 4.0 && dy <= jf.radius * 0.85 + 4.5) {
            if (this.jellyfishShockHitCooldown <= 0) {
              this.jellyfishShockHitCooldown = 0.65;
              this.jellyfishSlowTimer = JELLYFISH_SLOW_DURATION_SEC;
              this.speedKmh *= 0.90;
            }
            break;
          }
        }
      }
    }
    // Map 7: Electric shock & aircraft shudder when touching or skimming an Electric Charge Orb!
    if (this.mapDef.index === 7 && this.playerRig) {
      const pPosShock = this.playerRig.root.position;
      let touchedOrbPos: THREE.Vector3 | null = null;
      const beltOrbs = this.worldGroup.userData.electricOrbs as
        | Array<{ obj: THREE.Object3D; node: ElectricOrbRepulsionNode }>
        | undefined;
      if (beltOrbs) {
        for (let ei = 0; ei < beltOrbs.length; ei++) {
          const bo = beltOrbs[ei];
          if (pPosShock.distanceTo(bo.obj.position) <= bo.node.radius + 7.5) {
            touchedOrbPos = bo.obj.position;
            bo.node.sparkTimer = Math.max(bo.node.sparkTimer, 0.45);
            break;
          }
        }
      }
      if (touchedOrbPos && this.electricShockTimer <= 0.18) {
        this.triggerElectricShock(touchedOrbPos);
      }
    }
    // Update live 3D crackling lightning arcs wrapping the player's spacecraft whenever shocked!
    if (this.playerRig) {
      if (this.electricShockTimer > 0) {
        this.shipElectricShockArcs.update(
          this.playerRig.root.position,
          this.playerRig.root.quaternion,
          Math.min(1, this.electricShockTimer / this.electricShockDuration),
          this.hangarClock,
          this.camera.position,
          this.electricShockSourcePos
        );
      } else {
        this.shipElectricShockArcs.hide();
      }
    }

    const baseTargetSpeed =
      ((this.boosting
        ? this.stats.boostSpeedKmh + Math.min(14, this.flowBonusKmh * 0.3)
        : this.stats.topSpeedKmh + this.flowBonusKmh) +
        diveMomentum -
        maneuverSpeedTax) *
      interceptPaceFactor;
    const targetSpeed = applyJellyfishSlowSpeed(
      applyCloudDragSpeed(baseTargetSpeed, this.cloudDragTimer),
      this.jellyfishSlowTimer
    );
    this.speedKmh = THREE.MathUtils.damp(
      this.speedKmh,
      targetSpeed,
      this.jellyfishSlowTimer > 0 ? 9.5 : this.cloudDragTimer > 0 ? 4.4 : 2.8,
      dt
    );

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

    // Balanced, responsive free-flight handling per ship + degradation STRICTLY when HP < 20% (losing armor has ZERO penalty!)
    const hullMod = computeHullControlModifier(this.hp, this.stats.maxHp, this.armor);
    this.hullShudderAmp = hullMod.shudderAmp;
    const handlingProfile = getShipHandlingProfile(
      this.planeDef.id,
      this.planeDef.index,
      this.stats.handling
    );

    if (hasKeyboardOrTouch) {
      this.mouseSteerActive = false;
      this.syncMouseNormFromCorridor();
    } else if (this.mouseSteerActive) {
      // Light micro-smoothing removes raw mouse/trackpad polling staircase while keeping instant feel
      this.mouseNormX = THREE.MathUtils.damp(this.mouseNormX, this.mouseTargetX, 18, rawDt);
      this.mouseNormY = THREE.MathUtils.damp(this.mouseNormY, this.mouseTargetY, 18, rawDt);
    }

    // Unexpected mid-flight space turbulence moments (gentle lateral/vertical gust, never throws ship off course)
    for (const ev of getTrackSurpriseEvents(this.mapDef.difficultyTier, this.lang)) {
      if (!this.firedSurpriseIds.has(ev.id) && this.playerT >= ev.triggerT) {
        this.firedSurpriseIds.add(ev.id);
        this.playerYawVel += THREE.MathUtils.clamp(-ev.impulseX * 0.008, -0.18, 0.18);
        this.playerPitchVel += THREE.MathUtils.clamp(ev.impulseY * 0.006, -0.14, 0.14);
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.28);
        this.showBanner(ev.banner, ev.tone, 1.8);
      }
    }

    // True Free-Will 3D Flight with ultra-soft far-horizon guidance (zero forced S-bend detours!)
    const stormAero =
      this.mapDef.index === 9
        ? computeStormRainAerodynamics(performance.now() * 0.001, this.playerT, 1.0)
        : null;
    if (stormAero) {
      this.stormRollRad = stormAero.turbulenceRollRad;
      this.stormPitchRad = stormAero.turbulencePitchRad;
    } else {
      this.stormRollRad = 0;
      this.stormPitchRad = 0;
    }

    const isFreeFlight = this.gameMode === 'free_flight';
    const worldSpeedUnits =
      this.speedKmh * (isFreeFlight ? 0.24 : 0.32) * (stormAero ? stormAero.speedDragMult : 1);

    // Free Flight uses the EXACT SAME Mission corridor steering, bounds, camera & feel 1-to-1,
    // gliding along an infinite straight orbital corridor with zero teleport/reload!
    if (isFreeFlight && !this.boostLatched) {
      this.nitroPct = Math.min(100, this.nitroPct + 14 * dt);
    }

    const guide = isFreeFlight
      ? { yaw: this.freeFlightGuideYaw, pitch: this.freeFlightGuidePitch }
      : this.computeSoftCourseGuide();

    const { next: nextFlight, forward: nextFwd, bankNorm, pitchNorm } = stepGuidedFreeFlightState({
      state: {
        x: this.playerFreePos.x,
        y: this.playerFreePos.y,
        z: this.playerFreePos.z,
        yaw: this.playerYaw,
        pitch: this.playerPitch,
        yawVel: this.playerYawVel,
        pitchVel: this.playerPitchVel,
      },
      guideYaw: guide.yaw,
      guidePitch: guide.pitch,
      lateralFromTrack: this.offsetX,
      verticalFromTrack: this.offsetY,
      mouseActive: this.mouseSteerActive && !hasKeyboardOrTouch,
      mouseNormX: this.mouseNormX,
      mouseNormY: this.mouseNormY,
      keyRight: THREE.MathUtils.clamp(steerRight + this.touchSteer.x, -1, 1),
      keyUp: THREE.MathUtils.clamp(steerUp + this.touchSteer.y, -1, 1),
      forwardSpeedUnits: worldSpeedUnits,
      profile: handlingProfile,
      damageMod: hullMod,
      dt,
    });

    this.prevPlayerFreePos.copy(this.playerFreePos);
    this.playerFreePos.set(nextFlight.x, nextFlight.y, nextFlight.z);
    if (stormAero) {
      this.playerFreePos.x += stormAero.gustVelX * dt * 0.12;
      this.playerFreePos.y += stormAero.gustVelY * dt * 0.12;
    }
    this.playerYaw = nextFlight.yaw;
    this.playerPitch = nextFlight.pitch;
    this.playerYawVel = nextFlight.yawVel;
    this.playerPitchVel = nextFlight.pitchVel;
    this.playerForward.set(nextFwd.x, nextFwd.y, nextFwd.z).normalize();

    if (isFreeFlight) {
      const dx = this.playerFreePos.x - this.freeFlightOrigin.x;
      const dy = this.playerFreePos.y - this.freeFlightOrigin.y;
      const dz = this.playerFreePos.z - this.freeFlightOrigin.z;
      this.offsetX =
        dx * this.freeFlightRight.x + dy * this.freeFlightRight.y + dz * this.freeFlightRight.z;
      this.offsetY =
        dx * this.freeFlightUp.x + dy * this.freeFlightUp.y + dz * this.freeFlightUp.z;
      this.playerT = 0.05;
      this.prevPlayerT = 0.05;
      if (this.updateSeamlessFreeFlightWorld(dt)) {
        this.finishRace(true, true);
        return;
      }
    } else {
      this.projectFreePosToSpline();
    }

    // Silky spacious banking & nose attitude matching true 3D flight
    const stormDamp = stormAero ? stormAero.controlDampMult : 1;
    this.bankRoll = THREE.MathUtils.damp(
      this.bankRoll,
      bankNorm * handlingProfile.maxBankRad,
      handlingProfile.rollDamp * hullMod.dampMult * stormDamp,
      dt
    );
    this.pitchAngle = THREE.MathUtils.damp(
      this.pitchAngle,
      pitchNorm * 0.18,
      handlingProfile.rollDamp * 0.85 * hullMod.dampMult * stormDamp,
      dt
    );

    // 3. Finish Portal Arrival Check (Missions only — Free Flight is seamlessly infinite!)
    if (
      !isFreeFlight &&
      (this.playerT >= 0.992 ||
        hasReachedFreeFlightFinish(this.playerFreePos, this.finishWorldPos, this.playerT, 148))
    ) {
      this.playerT = 0.992;
      if (this.gameMode === 'risk_run') {
        // Default by horizontal side if player flew past fork without pressing [1]/[2]
        this.chooseRiskRunDecision(this.offsetX > 6 ? 'continue' : 'cashout');
        return;
      }
      this.finishRace(true, true);
      return;
    }

    // 3b. Active Mission Props, Holo-Card Capsules, Reactor/Elimination Timers & Risk Run Portals
    if (this.updateMissionMechanics(dt, rawDt)) {
      return;
    }

    // 3c. Swept 3D Solid Asteroid & Rock Collision — physically deflects ship outside EVERY rock mesh!
    if (this.checkSolidAsteroidCollisions()) {
      return;
    }

    this.applyFreeFlightTransform();
    this.animateAircraftParts(this.playerRig, dt, this.speedKmh / 450, this.boosting, this.bankRoll);

    // Keep only the infinitely distant sky dome centered around the player.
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

      // Cargo pickup, visible rival platform raids, automatic pickup on rival takedown, Shift interception & cyan electric discharge!
      const cn = this.world.cargoNode;
      if (cn && cn.state !== 'collected') {
        const shipPos = this.playerRig.root.position;
        if (this.stealWarnBannerCooldown > 0) {
          this.stealWarnBannerCooldown = Math.max(0, this.stealWarnBannerCooldown - dt);
        }
        if (this.cargoGrabBufferTimer > 0) {
          this.cargoGrabBufferTimer = Math.max(0, this.cargoGrabBufferTimer - rawDt);
        }

        const carrierRival =
          this.cargoInterception.carrier === 'rival' && this.cargoInterception.carrierRivalId !== null
            ? this.rivals.find((r) => r.id === this.cargoInterception.carrierRivalId) ?? null
            : null;
        const carrierRivalDowned = Boolean(carrierRival && carrierRival.state !== 'alive');
        const carrierRivalAhead = Boolean(
          carrierRival &&
            carrierRival.state === 'alive' &&
            carrierRival.splineT >= this.playerT + 0.0016
        );
        let cargoVisibleOnScreen = false;
        if (carrierRivalAhead && cn.crateGroup.visible) {
          _v3.copy(cn.crateGroup.position).project(this.camera);
          cargoVisibleOnScreen =
            _v3.z >= -1 &&
            _v3.z <= 1 &&
            Math.abs(_v3.x) <= 0.9 &&
            Math.abs(_v3.y) <= 0.88;
        }
        const distToCarrierRival =
          carrierRival && carrierRival.state === 'alive'
            ? shipPos.distanceTo(carrierRival.rig.root.position)
            : Infinity;
        const playerDistToPlatform = shipPos.distanceTo(cn.baseCrateWorldPos);

        const rivalSamples = this.rivals.map((r) => ({
          id: r.id,
          alive: r.state === 'alive',
          splineT: r.splineT,
          distToPlayer: shipPos.distanceTo(r.rig.root.position),
          distToPlatform:
            playerDistToPlatform <= 380
              ? r.rig.root.position.distanceTo(cn.baseCrateWorldPos)
              : Infinity,
        }));

        const stepRes = stepCargoTowInterception(this.cargoInterception, {
          dt,
          playerT: this.playerT,
          platformT: cn.t,
          playerDistToPlatform,
          platformCaptureRadius: cn.captureRadius,
          playerInterceptPressed: this.cargoGrabBufferTimer > 0,
          playerBoosting: this.boosting,
          rivalHitPlayerClose: this.pendingCloseRivalHitId !== null,
          closestThreatRivalId: this.pendingCloseRivalHitId,
          playerHitCarrierRival: this.pendingCarrierHit,
          distToCarrierRival,
          carrierRivalDowned,
          formationLocked: this.cargoFormationLocked,
          rivalAheadOfPlayer: carrierRivalAhead,
          cargoVisibleOnScreen,
          rivals: rivalSamples,
        });
        this.cargoInterception = stepRes.state;
        this.pendingCarrierHit = false;
        this.pendingCloseRivalHitId = null;

        if (
          stepRes.events.playerGrabbedFromPlatform ||
          stepRes.events.playerRecapturedFromRival
        ) {
          this.cargoGrabBufferTimer = 0;
          this.cargoFormationLocked = false;
          this.rivalTractorBeam.hide();
          cn.state = 'towing';
          cn.pointerArrowGroup.visible = false;
          cn.pullProgress = 0.35;
          cn.pullStartPos.copy(cn.crateGroup.position);
          _right.crossVectors(this.playerForward, WORLD_UP);
          if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
          _right.normalize();
          _up.crossVectors(_right, this.playerForward).normalize();
          cn.towPos
            .copy(shipPos)
            .addScaledVector(this.playerForward, -9.6)
            .addScaledVector(_right, 2.45)
            .addScaledVector(_up, -0.55);
          if (stepRes.events.playerGrabbedFromPlatform) {
            this.encounterBonusFlys += cn.manifest.bonusFlys;
          } else {
            // Crisp forward surge after Shift interception so the player pulls cleanly ahead with the cargo!
            this.speedKmh = Math.max(this.speedKmh + 62, this.stats.topSpeedKmh * 1.15);
          }
          this.nitroPct = Math.min(100, this.nitroPct + 18);
          this.audio.playCoinPickup(2);
          this.audio.playMissilePickup();
          const label = stepRes.events.playerGrabbedFromPlatform
            ? this.lang === 'en'
              ? `CARGO LOCKED · ${cn.manifest.nameEn}`
              : `ГРУЗ ЗАХВАЧЕН · ${cn.manifest.nameRu}`
            : this.lang === 'en'
            ? `CARGO INTERCEPTED!`
            : `ГРУЗ ПЕРЕХВАЧЕН!`;
          this.showBanner(label, 'cyan', 1.9);
          this.emitHud();
        } else if (stepRes.events.rivalGrabbedFromPlatform) {
          cn.state = 'rival_towing';
          cn.pullProgress = 0;
          cn.pullStartPos.copy(cn.crateGroup.position);
          this.tractorBeam.hide();
          const thief = this.rivals.find((r) => r.id === this.cargoInterception.carrierRivalId);
          if (thief) {
            const rT = Math.min(0.999, Math.max(0.001, thief.splineT));
            this.world.spline.getPointAt(rT, _v1);
            this.world.spline.getTangentAt(rT, _tangent).normalize();
            _right.crossVectors(_tangent, WORLD_UP);
            if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
            _right.normalize();
            _up.crossVectors(_right, _tangent).normalize();
            // Lock rival corridor offsets to its EXACT current physical fly-over coordinates so there is ZERO sideways snap!
            const liveDelta = _v2.copy(thief.rig.root.position).sub(_v1);
            thief.offsetX = liveDelta.dot(_right);
            thief.offsetY = liveDelta.dot(_up);
            this.rivalGrabOffsetX = thief.offsetX;
            this.rivalGrabOffsetY = thief.offsetY;
            this.rivalPostGrabClimbTimer = 0;
            thief.boosting = true;
            thief.boostTimer = Math.max(thief.boostTimer, 1.5);
            cn.rivalAnchorPos.copy(thief.rig.root.position);
            cn.towPos.copy(cn.crateGroup.position);
          }
          this.audio.playCargoInterceptAlert(true);
          const thiefLabel = thief ? thief.name : this.lang === 'en' ? 'RIVAL' : 'СОПЕРНИК';
          const label =
            this.lang === 'en'
              ? `${thiefLabel} TOOK THE CARGO! SHOOT DOWN OR CATCH UP & PRESS [SHIFT]!`
              : `${thiefLabel} ЗАБРАЛ ГРУЗ! СБЕЙ ЕГО ИЛИ ДОГОНИ И НАЖМИ [SHIFT]!`;
          this.showBanner(label, 'rose', 2.6);
          this.emitHud();
        } else if (stepRes.events.rivalStoleFromPlayer) {
          cn.state = 'rival_towing';
          cn.pullProgress = 0.25;
          cn.pullStartPos.copy(cn.crateGroup.position);
          this.tractorBeam.hide();
          const thief = this.rivals.find((r) => r.id === this.cargoInterception.carrierRivalId);
          if (thief) {
            this.cargoFormationSideSign = resolveCargoFormationSideSign(
              this.offsetX,
              this.cargoFormationSideSign
            );
            const breakaway = computeRivalStealBreakawayState({
              playerT: this.playerT,
              playerOffsetX: this.offsetX,
              playerOffsetY: this.offsetY,
              playerSpeedKmh: this.speedKmh,
              rivalT: thief.splineT,
              sideSign: this.cargoFormationSideSign,
            });
            thief.splineT = breakaway.targetT;
            thief.offsetX = breakaway.targetOffsetX;
            thief.offsetY = breakaway.targetOffsetY;
            this.cargoCarrierSmoothedSpeedKmh = breakaway.breakawaySpeedKmh;
            const rT = Math.min(0.999, Math.max(0.001, thief.splineT));
            this.world.spline.getPointAt(rT, _v1);
            this.world.spline.getTangentAt(rT, _tangent).normalize();
            _right.crossVectors(_tangent, WORLD_UP).normalize();
            _up.crossVectors(_right, _tangent).normalize();
            _v1.addScaledVector(_right, thief.offsetX).addScaledVector(_up, thief.offsetY);
            thief.rig.root.position.copy(_v1);
            cn.rivalAnchorPos.copy(thief.rig.root.position);
            cn.towPos.copy(cn.crateGroup.position);
          }
          this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.35);
          this.audio.playCargoInterceptAlert(true);
          const label =
            this.lang === 'en'
              ? `CARGO INTERCEPTED BY ${thief ? thief.name : 'RIVAL'}! CATCH UP & PRESS [SHIFT]!`
              : `ГРУЗ ПЕРЕХВАЧЕН! ДОГОНИ СОПЕРНИКА И НАЖМИ [SHIFT]!`;
          this.showBanner(label, 'rose', 2.5);
          this.emitHud();
        }

        // Fair early warning when a hunter rival is actively contesting player's cargo tether
        if (
          this.cargoInterception.carrier === 'player' &&
          this.cargoInterception.stealPressure >= 38 &&
          this.stealWarnBannerCooldown <= 0
        ) {
          this.stealWarnBannerCooldown = 3.2;
          const warn =
            this.lang === 'en'
              ? `RIVAL INTERCEPTING CARGO — BOOST AWAY!`
              : `СОПЕРНИК ПЕРЕХВАТЫВАЕТ ГРУЗ — УХОДИ!`;
          this.showBanner(warn, 'rose', 1.45);
        }

        // Update live [SHIFT] cargo intercept prompt state cleanly for HUD — ONLY when rival & cargo are visibly ahead AND on-screen!
        const promptEval = evaluateCargoInterceptPrompt({
          carrier: this.cargoInterception.carrier,
          collected: false,
          stealCooldownSec: this.cargoInterception.stealCooldownSec,
          distToCarrierRival,
          formationLocked: this.cargoFormationLocked,
          rivalAheadOfPlayer: carrierRivalAhead,
          cargoVisibleOnScreen,
        });
        const prevPrompt = this.cargoGrabPrompt;
        this.cargoGrabPrompt = promptEval.canIntercept ? 'rival' : 'none';
        this.cargoGrabDistM = Number.isFinite(promptEval.distM) ? promptEval.distM : 0;
        if (this.cargoGrabPrompt !== prevPrompt) {
          this.emitHud();
        }

        if (this.cargoInterception.carrier === 'platform') {
          cn.state = 'waiting';
          this.tractorBeam.hide();
          this.cargoFormationLocked = false;
        } else if (this.cargoInterception.carrier === 'player') {
          cn.state = 'towing';
          cn.pointerArrowGroup.visible = false;
          this.rivalTractorBeam.hide();
          this.cargoFormationLocked = false;
          cn.pullProgress = Math.min(1, cn.pullProgress + dt / 0.14);
          const targetScale = THREE.MathUtils.lerp(CARGO_PLATFORM_CRATE_SCALE, 0.165, cn.pullProgress);
          cn.crateGroup.scale.setScalar(targetScale);
          cn.crateGroup.visible = true;

          // Ship stern electric discharge emitter node (cyan-blue for player!)
          this.cargoTowTailPos
            .copy(shipPos)
            .addScaledVector(this.playerForward, -3.75)
            .addScaledVector(WORLD_UP, -0.2);

          _right.crossVectors(this.playerForward, WORLD_UP);
          if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
          _right.normalize();
          _up.crossVectors(_right, this.playerForward).normalize();
          const swayX = 2.45 + Math.sin(this.hangarClock * 2.1) * 0.4 - this.bankRoll * 1.1;
          const swayY = -0.55 + Math.cos(this.hangarClock * 2.5) * 0.2;
          this.cargoTowTargetPos
            .copy(shipPos)
            .addScaledVector(this.playerForward, -9.6)
            .addScaledVector(_right, swayX)
            .addScaledVector(_up, swayY);

          const towDamp = 1 - Math.exp(-16.0 * dt);
          cn.towPos.lerp(this.cargoTowTargetPos, towDamp);
          cn.crateGroup.position.copy(cn.towPos);
          cn.crateGroup.rotation.y += dt * 0.95;
          cn.crateGroup.rotation.x = Math.sin(this.hangarClock * 1.6) * 0.14;
          cn.crateGroup.rotation.z = -this.bankRoll * 0.35;

          this.tractorBeam.setTint('player');
          this.tractorBeam.setCrateWrapVisible(true);
          this.tractorBeam.update(
            this.cargoTowTailPos,
            cn.crateGroup.position,
            this.hangarClock,
            this.camera.position
          );
        } else if (this.cargoInterception.carrier === 'rival') {
          this.tractorBeam.hide();
          const activeThief = this.rivals.find(
            (r) => r.id === this.cargoInterception.carrierRivalId && r.state === 'alive'
          );
          if (activeThief) {
            cn.state = 'rival_towing';
            // Advance pullProgress ONCE here; final world position & arrow sync happen strictly ONCE after updateRivals!
            cn.pullProgress = Math.min(1, cn.pullProgress + dt / 1.15);
            cn.crateGroup.visible = true;
            cn.crateGroup.rotation.y += dt * 0.88;
            cn.crateGroup.rotation.x = Math.sin(this.hangarClock * 1.45) * 0.12;
          } else {
            this.rivalTractorBeam.hide();
          }
        }
      } else {
        this.tractorBeam.hide();
        this.rivalTractorBeam.hide();
        this.cargoFormationLocked = false;
        this.cargoGrabPrompt = 'none';
        this.cargoGrabDistM = 0;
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

    // Solar horizon glare waves (disabled on Map 5 Ocean Planet & Map 7 Plasma Globe so scenes stay razor-sharp!)
    if (this.mapDef.theme === 'city_sunset' && this.mapDef.index !== 5 && this.mapDef.index !== 7) {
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

    // Underwater Hydro-Tunnel dive & climb-out fog/alerts (disabled on Map 8 Trash/Recycling Space World!)
    if (this.mapDef.theme === 'storm' && this.mapDef.index !== 8 && this.playerRig) {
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
      : this.lockedTurret
      ? `t:${this.lockedTurret.t}`
      : this.lockedDrone
      ? `d:${this.lockedDrone.spec.id}`
      : null;
    const canLock = this.gameMode !== 'free_flight' && (this.stats.hasMissiles || this.raceMissiles > 0);
    // Enemy rival ships ALWAYS take #1 missile lock priority over static turrets!
    const lockRes = canLock ? this.findBestLockTarget() : { rival: null, distM: 0 };
    const turretRes = canLock && !lockRes.rival ? this.findBestForwardTurret(0.84, 480) : { turret: null, distM: 0 };
    if (lockRes.rival) {
      this.lockedTarget = lockRes.rival;
      this.lockedTurret = null;
      this.lockedDrone = null;
      this.lockedDistM = lockRes.distM;
    } else if (turretRes.turret) {
      this.lockedTarget = null;
      this.lockedTurret = turretRes.turret;
      this.lockedDrone = null;
      this.lockedDistM = turretRes.distM;
    } else if (canLock) {
      this.lockedTarget = null;
      this.lockedTurret = null;
      const droneRes = this.findBestForwardDrone();
      this.lockedDrone = droneRes.drone;
      this.lockedDistM = droneRes.distM;
    } else {
      this.lockedTarget = null;
      this.lockedTurret = null;
      this.lockedDrone = null;
      this.lockedDistM = 0;
    }
    const nextLockKey = this.lockedTarget
      ? `r:${this.lockedTarget.id}`
      : this.lockedTurret
      ? `t:${this.lockedTurret.t}`
      : this.lockedDrone
      ? `d:${this.lockedDrone.spec.id}`
      : null;
    if (nextLockKey && nextLockKey !== prevLockKey) {
      this.audio.playTargetLock();
    }

    // 5. Collect Spinning 3D Flys Coins & Check Obstacles (Missions only)
    if (!isFreeFlight) {
      this.checkBonusRings();
      if (this.checkObstacles()) {
        return;
      }
    }

    // Track player's true 3D free-flight velocity vector so rival guns & missiles lead accurately
    this.playerWorldVel.copy(this.playerForward).multiplyScalar(worldSpeedUnits);

    if (this.incomingAlertTimer > 0) {
      this.incomingAlertTimer = Math.max(0, this.incomingAlertTimer - rawDt);
    }

    // 6. Update Rivals, AA Defense Turrets, Enemy Missiles, Projectiles, Damage Smoke/Fire & Explosions
    if (!isFreeFlight) {
      this.updateRivals(dt, false);
    }
    // Keep original long red pointer arrow, full-scale towed cargo & clean electric discharge tether (no crate wrap!) synced with zero frame lag!
    const liveCn = this.world.cargoNode;
    if (liveCn && liveCn.state === 'rival_towing' && this.cargoInterception.carrier === 'rival') {
      this.tractorBeam.hide();
      const liveThief = this.rivals.find(
        (r) => r.id === this.cargoInterception.carrierRivalId && r.state === 'alive'
      );
      if (liveThief) {
        liveCn.rivalAnchorPos.copy(liveThief.rig.root.position);
        const rT = Math.min(0.999, Math.max(0.001, liveThief.splineT));
        this.world.spline.getTangentAt(rT, _tangent).normalize();
        _right.crossVectors(_tangent, WORLD_UP);
        if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
        _right.normalize();
        const rSwayX = Math.sin(this.hangarClock * 2.1) * 0.55;
        const rSwayY = -0.85 + Math.cos(this.hangarClock * 2.4) * 0.22;
        this.cargoTowTargetPos
          .copy(liveThief.rig.root.position)
          .addScaledVector(_tangent, -13.4)
          .addScaledVector(_right, rSwayX);
        this.cargoTowTargetPos.y += rSwayY;
        const liftState = computeRivalCargoLiftState(
          liveCn.pullProgress,
          CARGO_PLATFORM_CRATE_SCALE
        );
        liveCn.crateGroup.scale.setScalar(liftState.scale);
        if (liveCn.pullProgress < 0.999) {
          liveCn.towPos.lerpVectors(liveCn.pullStartPos, this.cargoTowTargetPos, liftState.reelBlend);
          liveCn.towPos.y += liftState.liftArcHeight;
        } else {
          liveCn.towPos.lerp(this.cargoTowTargetPos, 1 - Math.exp(-22.0 * dt));
        }
        liveCn.crateGroup.position.copy(liveCn.towPos);
        this.rivalTowTailPos
          .copy(liveThief.rig.root.position)
          .addScaledVector(_tangent, -4.8)
          .addScaledVector(WORLD_UP, -0.5);
        this.rivalTractorBeam.setTint('player');
        this.rivalTractorBeam.setCrateWrapVisible(false);
        this.rivalTractorBeam.update(
          this.rivalTowTailPos,
          liveCn.crateGroup.position,
          this.hangarClock,
          this.camera.position
        );
        animateCargoInterior(liveCn, this.hangarClock, rawDt, this.camera.position);
      } else {
        this.rivalTractorBeam.hide();
      }
    } else if (liveCn && this.cargoInterception.carrier === 'platform') {
      // Pre-hook tractor beam: as the Cargo Raider flies OVER the vault on the pad, shoot its electric beam DOWN onto the crate BEFORE lift-off!
      const raiderSlot = this.getActiveCargoRaiderSlot();
      const raider = this.rivals.find((r) => r.state === 'alive' && r.rankIndex === raiderSlot);
      if (raider) {
        const raiderDist = raider.rig.root.position.distanceTo(liveCn.baseCrateWorldPos);
        if (raiderDist <= RIVAL_PREHOOK_BEAM_RADIUS) {
          this.rivalTowTailPos.copy(raider.rig.root.position);
          this.rivalTowTailPos.y -= 1.3;
          this.rivalTractorBeam.setTint('player');
          this.rivalTractorBeam.setCrateWrapVisible(false);
          this.rivalTractorBeam.update(
            this.rivalTowTailPos,
            liveCn.crateGroup.position,
            this.hangarClock,
            this.camera.position
          );
        } else {
          this.rivalTractorBeam.hide();
        }
      } else {
        this.rivalTractorBeam.hide();
      }
    } else {
      this.rivalTractorBeam.hide();
    }
    if (!isFreeFlight) {
      this.updateTurrets(dt);
    }
    this.updateCombatProjectiles(dt);
    // Module: Nano-Repair passive hull armor regeneration (+2 armor/sec in flight)
    const armorRegen = this.stats.moduleBonuses?.armorRegenPerSec ?? 0;
    if (armorRegen > 0 && this.hp > 0 && this.armor < this.stats.maxArmor) {
      this.armor = Math.min(this.stats.maxArmor, this.armor + armorRegen * dt);
    }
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
    const magnetMul = this.stats.moduleBonuses?.pickupRadiusMul ?? 1;
    for (const g of this.world.gates) {
      if (g.passed) continue;
      // True 3D free-flight proximity pickup — Missile Magnet strictly expands missile pickup range!
      const dist = pPos.distanceTo(g.center);
      const effectiveMagnet = g.kind === 'missile' ? magnetMul : 1;
      if (dist <= g.radius * 1.9 * effectiveMagnet) {
        g.passed = true;
        g.group.visible = false;
        if (g.kind === 'missile') {
          const activeContractId =
            this.gameMode === 'missions'
              ? getMissionContractByMapId(this.mapDef.id).contractId
              : null;
          const missionCarryFloor =
            activeContractId === 'boss_helios'
              ? 8
              : activeContractId === 'shield_breach' || activeContractId === 'core_evac'
              ? 5
              : activeContractId === 'reactor_drain' || activeContractId === 'elimination'
              ? 4
              : 0;
          const effectivePickupCap = Math.max(this.stats.missileCarryCap, missionCarryFloor);
          const pickupRes = tryCollectTrackMissile(this.raceMissiles, effectivePickupCap);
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
    }
  }

  private checkSolidAsteroidCollisions(): boolean {
    if (!this.playerRig || this.mode !== 'playing') return false;
    const shipRadius = 3.2;
    const px0 = this.prevPlayerFreePos.x;
    const py0 = this.prevPlayerFreePos.y;
    const pz0 = this.prevPlayerFreePos.z;
    let px1 = this.playerFreePos.x;
    let py1 = this.playerFreePos.y;
    let pz1 = this.playerFreePos.z;

    let hitAny = false;
    let hitIsLava = false;
    let hitIsMine = false;
    let hitIsElectric = false;
    let hitNx = 0;
    let hitNy = 1;
    let hitNz = 0;
    let hitContactX = px1;
    let hitContactY = py1;
    let hitContactZ = pz1;

    // 1. Check all solid 3D encounter rock/mine/orb/ice/lava meshes built by worldBuilder
    for (let i = 0; i < this.world.obstacles.length; i++) {
      const obs = this.world.obstacles[i];
      if (!obs.group.visible || !obs.solidMeshes || obs.solidMeshes.length === 0) continue;
      if (obs.group.position.distanceToSquared(this.playerFreePos) > 240 * 240) continue;
      obs.group.updateMatrixWorld(true);
      for (let j = 0; j < obs.solidMeshes.length; j++) {
        const entry = obs.solidMeshes[j];
        if (!entry.obj.visible) continue;
        entry.obj.getWorldPosition(_v1);
        const col = resolveSolidAsteroidCollision(
          px0,
          py0,
          pz0,
          px1,
          py1,
          pz1,
          _v1.x,
          _v1.y,
          _v1.z,
          entry.radius,
          shipRadius
        );
        if (col.hit) {
          px1 = col.outX;
          py1 = col.outY;
          pz1 = col.outZ;
          hitAny = true;
          hitIsLava = hitIsLava || Boolean(entry.isLava);
          hitIsMine = hitIsMine || Boolean(entry.isMine);
          hitIsElectric = hitIsElectric || Boolean(entry.isElectric);
          hitNx = col.nx;
          hitNy = col.ny;
          hitNz = col.nz;
          hitContactX = col.contactX;
          hitContactY = col.contactY;
          hitContactZ = col.contactZ;
        }
      }
    }

    // 2. Check all solid 3D corridor & asteroid-belt rocks spawned by spaceEnvironment
    const beltRocks = this.worldGroup.userData.solidAsteroids as
      | Array<{ obj: THREE.Object3D; radius: number; isLava?: boolean; isMine?: boolean }>
      | undefined;
    if (beltRocks) {
      for (let i = 0; i < beltRocks.length; i++) {
        const entry = beltRocks[i];
        if (!entry.obj.visible) continue;
        const pos = entry.obj.position;
        const cullR = entry.radius + 95;
        const dxC = px1 - pos.x;
        const dyC = py1 - pos.y;
        const dzC = pz1 - pos.z;
        if (dxC * dxC + dyC * dyC + dzC * dzC > cullR * cullR) continue;
        const col = resolveSolidAsteroidCollision(
          px0,
          py0,
          pz0,
          px1,
          py1,
          pz1,
          pos.x,
          pos.y,
          pos.z,
          entry.radius,
          shipRadius
        );
        if (col.hit) {
          px1 = col.outX;
          py1 = col.outY;
          pz1 = col.outZ;
          hitAny = true;
          hitIsLava = hitIsLava || Boolean(entry.isLava);
          hitIsMine = hitIsMine || Boolean(entry.isMine);
          hitIsElectric = hitIsElectric || this.mapDef.index === 7;
          hitNx = col.nx;
          hitNy = col.ny;
          hitNz = col.nz;
          hitContactX = col.contactX;
          hitContactY = col.contactY;
          hitContactZ = col.contactZ;
        }
      }
    }

    if (!hitAny) return false;

    // ALWAYS physically resolve ship outside the solid rock surface so zero pass-through is possible!
    this.playerFreePos.set(px1, py1, pz1);
    if (this.gameMode !== 'free_flight') {
      this.projectFreePosToSpline();
    } else {
      const dxF = this.playerFreePos.x - this.freeFlightOrigin.x;
      const dyF = this.playerFreePos.y - this.freeFlightOrigin.y;
      const dzF = this.playerFreePos.z - this.freeFlightOrigin.z;
      this.offsetX =
        dxF * this.freeFlightRight.x + dyF * this.freeFlightRight.y + dzF * this.freeFlightRight.z;
      this.offsetY =
        dxF * this.freeFlightUp.x + dyF * this.freeFlightUp.y + dzF * this.freeFlightUp.z;
    }

    // Gentle outward deflection nudge so the ship visibly ricochets off the rock surface
    _right.crossVectors(this.playerForward, WORLD_UP);
    if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
    _right.normalize();
    const sideDot = hitNx * _right.x + hitNy * _right.y + hitNz * _right.z;
    this.playerYawVel = THREE.MathUtils.clamp(this.playerYawVel - sideDot * 0.95, -2.4, 2.4);
    this.playerPitchVel = THREE.MathUtils.clamp(this.playerPitchVel + hitNy * 0.65, -1.8, 1.8);

    // Impact sparks & wobble feedback
    _v2.set(hitContactX, hitContactY, hitContactZ);
    if (this.gameMode === 'free_flight') {
      if (this.obstacleHitCooldown <= 0) {
        this.obstacleHitCooldown = 0.55;
        this.speedKmh = Math.max(this.stats.topSpeedKmh * 0.72, this.speedKmh * 0.84);
        this.hitFlash = 'armor';
        this.hitFlashTimer = 0.24;
        this.cameraTrauma = Math.min(0.7, this.cameraTrauma + 0.45);
        this.hitWobbleTime = 0;
        this.hitWobbleStrength = 0.16;
        this.hitWobbleDirection = sideDot >= 0 ? 1 : -1;
        this.spawnExplosion(_v2, false);
        this.audio.playExplosion(false);
      }
      return false;
    }

    // Respect brief post-hit / revive invulnerability window for damage while keeping 100% solid bounce above
    if (this.obstacleHitCooldown > 0 || this.reviveInvulnTimer > 0) {
      return false;
    }

    this.obstacleHitsCount++;
    this.obstacleHitCooldown = 0.68;
    this.flowBonusKmh *= 0.55;
    this.speedKmh = Math.max(this.stats.topSpeedKmh * 0.78, this.speedKmh * 0.86);
    this.hitWobbleTime = 0;
    this.hitWobbleStrength = 0.185;
    this.hitWobbleDirection = sideDot >= 0 ? 1 : -1;
    this.spawnExplosion(_v2, hitIsMine || hitIsLava);

    if (hitIsElectric) {
      this.triggerElectricShock(_v2, 0.85, false);
    }

    const t = getEngineStrings(this.lang);
    const pan = THREE.MathUtils.clamp(-sideDot * 0.7, -0.85, 0.85);

    if (this.energyShieldReady) {
      this.energyShieldReady = false;
      this.hitFlash = 'armor';
      this.hitFlashTimer = 0.26;
      this.cameraTrauma = Math.min(0.8, this.cameraTrauma + 0.45);
      this.audio.playArmorHit(true, pan, true);
      this.showBanner(
        this.lang === 'en' ? 'ENERGY SHIELD ABSORBED IMPACT!' : 'ЭНЕРГОЩИТ ПОГЛОТИЛ УДАР!',
        'cyan',
        1.35
      );
      this.emitHud();
      return false;
    }

    const diffProfile = getMapDifficultyProfile(
      this.mapDef.difficultyTier ?? Math.min(10, this.mapDef.index)
    );
    const missionEase = getMissionDifficultyEase(this.gameMode, this.mapDef.index);
    const rawDamage =
      (hitIsLava
        ? 34
        : hitIsMine
        ? 32
        : Math.round(24 * diffProfile.damageScale)) * missionEase.damageMul;
    const prevArmor = this.armor;
    const dmgRes = applyIncomingDamage(this.armor, this.hp, rawDamage);
    this.armor = dmgRes.nextArmor;
    this.hp = dmgRes.nextHp;
    if (dmgRes.hpLost > 0) {
      this.fireSeed = (this.fireSeed * 1664525 + 1013904223) & 0xffff;
    }
    this.hitFlash = dmgRes.armorLost > 0 ? 'armor' : 'hull';
    this.hitFlashTimer = 0.30;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.7);

    if (dmgRes.destroyed) {
      this.applyFreeFlightTransform();
      this.spawnExplosion(this.playerFreePos, true);
      this.audio.playExplosion(true);
      this.showBanner(t.obstacleHit, 'rose', 1.8);
      this.emitHud();
      this.finishRace(false, false);
      return true;
    }

    if (prevArmor > 0 && dmgRes.nextArmor === 0) {
      this.audio.playArmorBreak(pan);
      this.showBanner(t.armorBroken, 'rose', 1.5);
    } else {
      this.audio.playArmorHit(dmgRes.nextArmor > 0, pan, true);
      this.showBanner(
        this.lang === 'en' ? 'ASTEROID IMPACT!' : 'СТОЛКНОВЕНИЕ С АСТЕРОИДОМ!',
        'rose',
        1.25
      );
    }
    this.emitHud();
    return false;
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
        const modNearNitro = this.stats.moduleBonuses?.nearMissNitroBonus ?? 0;
        this.nitroPct = Math.min(100, this.nitroPct + (res.nitroBonus ?? 9) + modNearNitro * 0.65);
        const surge = (res.speedImpulseKmh ?? 16) + (modNearNitro > 0 ? 12 : 0);
        this.flowBonusKmh = Math.min(48, this.flowBonusKmh + surge * 0.65);
        this.speedKmh = Math.min(this.stats.boostSpeedKmh + 26, this.speedKmh + surge);
        if (res.liftVelY) {
          this.velY = THREE.MathUtils.clamp(this.velY + res.liftVelY, -54, 58);
        }
        if (res.flysBonus) {
          this.encounterBonusFlys += res.flysBonus;
        }
        if (res.missileBonus && this.gameMode !== 'free_flight') {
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
        const modNearNitro = this.stats.moduleBonuses?.nearMissNitroBonus ?? 0;
        this.nitroPct = Math.min(100, this.nitroPct + (res.nitroBonus ?? 8) + modNearNitro);
        const surge = (res.speedImpulseKmh ?? 8) + (modNearNitro > 0 ? 15 : 0);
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
      } else if (res.outcome === 'hit' && obs.isCloudHazard) {
        // Clouds removed from Map 5; keep branch safely inert.
        continue;
      } else if (
        res.outcome === 'hit' &&
        this.mapDef.index === 5 &&
        obs.spec.kind !== 'drone_wave' &&
        obs.spec.kind !== 'aa_flak_curtain'
      ) {
        // Map 5 jellyfish contact: brief ~10% speed dip for a fraction of a second — NO electric shock, NO damage!
        if (this.jellyfishShockHitCooldown <= 0) {
          this.jellyfishShockHitCooldown = 0.65;
          this.jellyfishSlowTimer = JELLYFISH_SLOW_DURATION_SEC;
          this.speedKmh *= 0.90;
        }
        continue;
      } else if (res.outcome === 'hit' && (obs.spec.lethal || this.obstacleHitCooldown <= 0)) {
        if (obs.spec.kind === 'drone_wave' || obs.spec.kind === 'aa_flak_curtain') {
          obs.group.visible = false;
          this.spawnExplosion(obs.group.position, false);
        }
        if (this.gameMode !== 'free_flight' && (obs.spec.lethal || res.damage >= 999)) {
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
        if (this.gameMode === 'free_flight') {
          this.obstacleHitCooldown = 1.05;
          this.speedKmh = Math.max(this.stats.topSpeedKmh * 0.72, this.speedKmh * 0.85);
          this.hitFlash = 'armor';
          this.hitFlashTimer = 0.22;
          this.cameraTrauma = Math.min(0.65, this.cameraTrauma + 0.4);
          this.hitWobbleTime = 0;
          this.hitWobbleStrength = 0.14;
          this.hitWobbleDirection = res.pushX >= 0 ? 1 : -1;
          this.audio.playExplosion(false);
          continue;
        }
        this.obstacleHitsCount++;
        this.obstacleHitCooldown = 1.05;
        // Apply gentle 3D knockback directly in world space without snapping back onto a spline rail
        _right.crossVectors(this.playerForward, WORLD_UP);
        if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
        _right.normalize();
        _up.crossVectors(_right, this.playerForward).normalize();
        this.playerFreePos
          .addScaledVector(_right, THREE.MathUtils.clamp(res.pushX * 0.35, -10, 10))
          .addScaledVector(_up, THREE.MathUtils.clamp(res.pushY * 0.25, -8, 8));
        this.projectFreePosToSpline();
        // Keep forward flight momentum on hit — subtle speed dip & crisp wobble instead of stalling!
        this.flowBonusKmh *= 0.65;
        this.speedKmh = Math.max(this.stats.topSpeedKmh * 0.88, this.speedKmh * 0.94);
        this.hitWobbleTime = 0;
        this.hitWobbleStrength = 0.165;
        this.hitWobbleDirection = res.pushX >= 0 ? 1 : -1;

        if (obs.isElectricHazard || this.mapDef.index === 7) {
          this.triggerElectricShock(obs.group.position, 0.85, false);
        }

        const prevObsArmor = this.armor;
        const obsEase = getMissionDifficultyEase(this.gameMode, this.mapDef.index);
        const dmgRes = applyIncomingDamage(this.armor, this.hp, res.damage * obsEase.damageMul);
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

    // Identify closest alive hunter rival when player carries cargo so rivals actively contest interception!
    let primaryHunterId: number | null = null;
    if (!freezeAtStart && this.cargoInterception.carrier === 'player' && pPos) {
      let bestScore = Infinity;
      for (const cand of this.rivals) {
        if (cand.state !== 'alive') continue;
        const dtGap = Math.abs(cand.splineT - this.playerT);
        if (dtGap < 0.095) {
          const d = cand.rig.root.position.distanceTo(pPos);
          if (d < bestScore) {
            bestScore = d;
            primaryHunterId = cand.id;
          }
        }
      }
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

      const isCargoCarrier =
        this.cargoInterception.carrier === 'rival' &&
        this.cargoInterception.carrierRivalId === r.id;
      const isCargoHunter = !isCargoCarrier && r.id === primaryHunterId;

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

        // Mission target dogfight pacing: surges ahead with exciting maneuvers while staying visible & catchable!
        if (r.isMissionTarget && !isCargoCarrier && !isCargoHunter) {
          const targetPacing = computeMissionTargetPacingSpeedKmh({
            rivalT: r.splineT,
            playerT: this.playerT,
            courseLengthMeters: this.mapDef.courseLengthMeters,
            playerSpeedKmh: this.speedKmh,
            playerTopSpeedKmh: this.stats.topSpeedKmh,
            playerBoostSpeedKmh: this.stats.boostSpeedKmh,
            playerBoosting: this.boosting,
            wobblePhase: r.wobblePhase,
            targetSlotIndex: r.rankIndex,
          });
          targetKmh = targetPacing.targetSpeedKmh;
          r.boosting = targetPacing.surging;
        }

        // Balanced cargo interception pacing: hunter closes in cleanly, thief stays thrilling yet catchable!
        if (isCargoCarrier) {
          targetKmh = computeCargoCarrierRivalSpeedKmh({
            baseTargetKmh: targetKmh,
            rivalT: r.splineT,
            playerT: this.playerT,
            playerTopSpeedKmh: this.stats.topSpeedKmh,
            playerBoostSpeedKmh: this.stats.boostSpeedKmh,
          });
        } else if (isCargoHunter) {
          targetKmh += computeCargoHunterSpeedBonusKmh({
            rivalT: r.splineT,
            playerT: this.playerT,
            playerBoosting: this.boosting,
            isPrimaryHunter: true,
          });
        } else if (
          this.cargoInterception.carrier === 'platform' &&
          this.world.cargoNode &&
          r.rankIndex === this.getActiveCargoRaiderSlot()
        ) {
          const padT = this.world.cargoNode.t;
          const distToPadT = padT - r.splineT;
          if (distToPadT > -0.014 && distToPadT <= this.cargoRaiderVariation.entryLeadT) {
            if (this.playerT < padT - 0.0185) {
              // Stage close ahead of the platform until the player is within crisp foreground/midground perspective (~165m),
              // so the player physically sees the full-sized rival spacecraft dive right over the deck!
              targetKmh *= distToPadT < 0.014 ? 0.36 : 0.64;
            } else if (Math.abs(distToPadT) < 0.012) {
              // Deliberate low-pass speed directly across the cargo vault so the fly-over & ventral tractor grab read with physical weight!
              targetKmh *= 0.72;
            } else {
              targetKmh *= this.cargoRaiderVariation.approachSpeedMul;
            }
          }
        }

        // Map 5 has ZERO clouds — clear any leftover cloud drag on rivals.
        r.cloudDragTimer = 0;

        const finalCargoSprintProtected = isPlayerInFinalCargoSprint(
          this.cargoInterception.carrier,
          this.playerT
        );
        if (finalCargoSprintProtected) {
          r.boosting = false;
        }
        // Silky-smooth velocity-driven cargo catch-up BEFORE advancing splineT (ZERO backward snap/jitter!)
        if (isCargoCarrier) {
          const smoothMatch = computeSmoothCargoCatchUpSpeedKmh({
            carrier: this.cargoInterception.carrier,
            playerT: this.playerT,
            rivalT: r.splineT,
            playerSpeedKmh: this.speedKmh,
            baseRivalSpeedKmh: targetKmh,
            stealCooldownSec: this.cargoInterception.stealCooldownSec,
          });
          this.cargoFormationLocked = smoothMatch.formationLocked;
          if (this.cargoCarrierSmoothedSpeedKmh <= 10) {
            this.cargoCarrierSmoothedSpeedKmh = smoothMatch.targetSpeedKmh;
          } else {
            const speedBlend = 1 - Math.exp(-5.5 * dt);
            this.cargoCarrierSmoothedSpeedKmh +=
              (smoothMatch.targetSpeedKmh - this.cargoCarrierSmoothedSpeedKmh) * speedBlend;
          }
          targetKmh = this.cargoCarrierSmoothedSpeedKmh;
        }
        // Compensate spline-locked rivals for free-flight S-bend chord cutting (~7%) so passive players don't effortlessly cruise into P1
        const curveComp = isCargoCarrier ? 1.0 : 1.07;
        const units = targetKmh * 0.32 * curveComp;
        r.splineT = Math.min(0.996, r.splineT + (units * dt) / this.world.splineLength);
        // Hard invariant: while carrying the cargo, the rival & towed cargo NEVER fall behind the player —
        // once caught up, they stay ~5% visibly ahead right in front of the player's nose until [SHIFT] intercept!
        if (isCargoCarrier) {
          const forwardGuard = enforceCargoCarrierAheadOfPlayer({
            carrier: this.cargoInterception.carrier,
            playerT: this.playerT,
            rivalT: r.splineT,
            playerSpeedKmh: this.speedKmh,
            rivalSpeedKmh: targetKmh,
          });
          r.splineT = forwardGuard.enforcedRivalT;
          targetKmh = forwardGuard.enforcedRivalSpeedKmh;
          if (forwardGuard.pinnedAhead) {
            this.cargoCarrierSmoothedSpeedKmh = Math.max(this.cargoCarrierSmoothedSpeedKmh, targetKmh);
            this.cargoFormationLocked = true;
          }
        }
        if (
          this.cargoInterception.carrier === 'platform' &&
          this.world.cargoNode &&
          r.rankIndex === this.getActiveCargoRaiderSlot() &&
          this.playerT < this.world.cargoNode.t - 0.018
        ) {
          r.splineT = Math.min(r.splineT, this.world.cargoNode.t - 0.0085);
        }
        if (!isCargoCarrier && finalCargoSprintProtected) {
          const sprintClamp = clampRivalDuringPlayerFinalCargoSprint({
            carrier: this.cargoInterception.carrier,
            playerT: this.playerT,
            rivalT: r.splineT,
            playerSpeedKmh: this.speedKmh,
            rivalSpeedKmh: targetKmh,
            dt,
          });
          r.splineT = sprintClamp.clampedRivalT;
          targetKmh = sprintClamp.clampedRivalSpeedKmh;
        }
        if (r.splineT >= 0.992) r.finished = true;

        // Rival AI fires ONLY FORWARD when chasing behind the player (real lethal threat if un-upgraded/passive!)
        const profile = getMapDifficultyProfile(this.mapDef.difficultyTier);
        const combat = computeCombatIntensityProfile(this.planeDef.index, this.mapDef.difficultyTier);
        const startGraceClear = this.elapsedSec >= 2.2 && this.playerT >= 0.04;
        r.fireCooldown -= dt;
        if (
          this.gameMode !== 'free_flight' &&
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
              24,
              390
            )
          ) {
            const dist = r.rig.root.position.distanceTo(pPos);
            const durationPacingMul = Math.min(1.35, Math.max(0.85, this.mapDef.courseLengthMeters / 14000));
            const missionEase = getMissionDifficultyEase(this.gameMode, this.mapDef.index);
            r.fireCooldown = Math.max(
              0.82,
              ((1.65 - effectiveAggression * 0.48) * profile.enemyFireIntervalMul + Math.random() * 0.35) *
                combat.rivalCooldownMul *
                durationPacingMul *
                missionEase.fireIntervalMul
            );
            this.rivalFireGlobalCooldown = combat.globalFireGapSec * 0.72 * missionEase.fireIntervalMul;
            const boltSpeed = combat.boltSpeed;
            const tof = dist / boltSpeed;
            const isManeuvering = Math.hypot(this.velX, this.velY) >= 16 || this.barrelRollTimer > 0;
            const spread = combat.aimSpread * (isManeuvering ? 1.4 : 0.78);
            const aimTarget = _v1
              .copy(pPos)
              .addScaledVector(this.playerWorldVel, tof * (isManeuvering ? 0.62 : 0.94));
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
            r.fireCooldown = 0.32;
          }
        }
      }

      // Cargo hunter / platform raider (15 variations!) / evading carrier flight paths
      const cn = this.world.cargoNode;
      const variation = this.cargoRaiderVariation;
      const isPlatformRaider =
        !freezeAtStart &&
        Boolean(cn) &&
        this.cargoInterception.carrier === 'platform' &&
        r.rankIndex === this.getActiveCargoRaiderSlot();

      let waveX = freezeAtStart ? r.offsetX : Math.sin(r.wobblePhase) * 16 + (r.offsetX > 0 ? 6 : -6);
      let waveY = freezeAtStart ? r.offsetY : Math.cos(r.wobblePhase * 0.85) * 7;
      if (!freezeAtStart && r.isMissionTarget && !isCargoCarrier && !isCargoHunter) {
        // Thrilling, agile dogfight weaving inside the player's forward sightline so the target feels alive yet lockable!
        const agileFreq = 1.28 + r.rankIndex * 0.16;
        waveX =
          Math.sin(r.wobblePhase * agileFreq) * 20 +
          Math.sin(r.wobblePhase * agileFreq * 2.1) * 5 +
          (r.rankIndex === 1 ? 6 : 0);
        waveY = Math.cos(r.wobblePhase * 1.05 + r.rankIndex) * 9.5 + 2.2;
      }
      if (!freezeAtStart && isCargoHunter) {
        const steerAlpha = 1 - Math.exp(-2.8 * dt);
        r.offsetX = THREE.MathUtils.lerp(r.offsetX, THREE.MathUtils.clamp(this.offsetX, -44, 44), steerAlpha);
        r.offsetY = THREE.MathUtils.lerp(r.offsetY, THREE.MathUtils.clamp(this.offsetY, -24, 24), steerAlpha);
        waveX = r.offsetX + Math.sin(r.wobblePhase * 1.3) * 3.5;
        waveY = r.offsetY + Math.cos(r.wobblePhase) * 2.2;
      } else if (!freezeAtStart && isCargoCarrier) {
        if (this.cargoFormationLocked) {
          // Side-by-side formation lock with wide hysteresis so flying near center NEVER whips the rival left-right!
          this.cargoFormationSideSign = resolveCargoFormationSideSign(
            this.offsetX,
            this.cargoFormationSideSign
          );
          const desiredX = THREE.MathUtils.clamp(
            this.offsetX + this.cargoFormationSideSign * 11.5,
            -34,
            34
          );
          const desiredY = THREE.MathUtils.clamp(this.offsetY + 2.0, -18, 20);
          const lockSteer = 1 - Math.exp(-2.8 * dt);
          r.offsetX = THREE.MathUtils.lerp(r.offsetX, desiredX, lockSteer);
          r.offsetY = THREE.MathUtils.lerp(r.offsetY, desiredY, lockSteer);
          // Zero sinusoidal shake during catch-up formation lock for silky-smooth flight!
          waveX = r.offsetX;
          waveY = r.offsetY;
        } else {
          // Keep the fleeing cargo-carrier rival visibly framed in the player's forward sightline while weaving!
          let evadeDx = 0;
          let evadeDy = 0;
          switch (variation.evasionStyle) {
            case 'altitude_climb':
              evadeDx = Math.sin(r.wobblePhase * 0.9) * 11;
              evadeDy = 4.5 + Math.cos(r.wobblePhase * 0.85) * 3.5;
              break;
            case 'low_dash':
              evadeDx = Math.sin(r.wobblePhase * 1.15) * 12;
              evadeDy = -3.5 + Math.sin(r.wobblePhase * 1.05) * 3.0;
              break;
            case 'zig_zag':
              evadeDx = Math.sin(r.wobblePhase * 1.5) * 15;
              evadeDy = Math.cos(r.wobblePhase * 1.2) * 4.0;
              break;
            case 'spiral_drift':
              evadeDx = Math.cos(r.wobblePhase * 1.1) * 13;
              evadeDy = Math.sin(r.wobblePhase * 1.1) * 5.5;
              break;
            default: // weave_wide
              evadeDx = Math.sin(r.wobblePhase * 1.05) * 14;
              evadeDy = Math.cos(r.wobblePhase * 0.9) * 4.5;
              break;
          }
          const desiredX = THREE.MathUtils.clamp(
            this.offsetX + THREE.MathUtils.clamp(evadeDx, -18, 18),
            -36,
            36
          );
          const desiredY = THREE.MathUtils.clamp(
            this.offsetY + THREE.MathUtils.clamp(evadeDy, -8, 8),
            -18,
            20
          );
          const chaseSteer = 1 - Math.exp(-3.2 * dt);
          r.offsetX = THREE.MathUtils.lerp(r.offsetX, desiredX, chaseSteer);
          r.offsetY = THREE.MathUtils.lerp(r.offsetY, desiredY, chaseSteer);
          waveX = r.offsetX;
          waveY = r.offsetY;
        }
      }

      const clampedT = Math.min(0.999, Math.max(0.001, r.splineT));
      this.world.spline.getPointAt(clampedT, _v1);
      this.world.spline.getTangentAt(clampedT, _tangent).normalize();
      _right.crossVectors(_tangent, WORLD_UP);
      if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
      _right.normalize();
      _up.crossVectors(_right, _tangent).normalize();

      // Physically continuous Platform Fly-OVER & Post-Grab Climb-Out!
      // Computes exact platform corridor offsets so the rival sweeps DIRECTLY over the cargo deck (6.8m overhead),
      // fires its ventral beam onto the crate, scoops it up on direct overhead pass, and climbs smoothly across the far edge!
      let raiderBankBoost = 0;
      const inPostGrabClimb =
        !freezeAtStart &&
        isCargoCarrier &&
        Boolean(cn) &&
        this.rivalPostGrabClimbTimer >= 0 &&
        this.rivalPostGrabClimbTimer < RIVAL_POST_GRAB_CLIMBOUT_SEC;

      if (inPostGrabClimb) {
        this.rivalPostGrabClimbTimer += dt;
      }

      if ((isPlatformRaider || inPostGrabClimb) && cn) {
        this.world.spline.getPointAt(cn.t, _v3);
        this.world.spline.getTangentAt(cn.t, _v4).normalize();
        const padRight = _v2.crossVectors(_v4, WORLD_UP);
        if (padRight.lengthSq() < 1e-4) padRight.set(1, 0, 0);
        padRight.normalize();
        const padUp = _v5.crossVectors(padRight, _v4).normalize();
        const crateRel = _v6.copy(cn.baseCrateWorldPos).sub(_v3);
        const padOffsetX = crateRel.dot(padRight);
        const padCrateOffsetY = crateRel.dot(padUp);

        const flyover = computeRivalPlatformFlyoverOffset({
          rivalT: r.splineT,
          platformT: cn.t,
          entryLeadT: variation.entryLeadT,
          padOffsetX,
          padCrateOffsetY,
          baseOffsetX: waveX,
          baseOffsetY: waveY,
          approachSideOffset: variation.approachSideOffset,
          approachHeightOffset: variation.approachHeightOffset,
          approachStyle: variation.approachStyle,
          postGrabElapsedSec: inPostGrabClimb ? this.rivalPostGrabClimbTimer : undefined,
          grabOffsetX: this.rivalGrabOffsetX,
          grabOffsetY: this.rivalGrabOffsetY,
        });

        if (flyover.active) {
          waveX = flyover.offsetX;
          waveY = flyover.offsetY;
          raiderBankBoost = flyover.bankBoost;
          // Continuously sync r.offsetX / r.offsetY during flyover & climbout so transitions NEVER snap!
          r.offsetX = waveX;
          r.offsetY = waveY;
        }
      }

      _v1.addScaledVector(_right, waveX);
      _v1.addScaledVector(_up, waveY);

      if (isCargoCarrier && this.cargoFormationLocked && !freezeAtStart && !inPostGrabClimb && r.rig.root.position.distanceToSquared(_v1) < 1600) {
        r.rig.root.position.lerp(_v1, 1 - Math.exp(-14 * dt));
      } else {
        r.rig.root.position.copy(_v1);
      }

      // True 3D flight attitude: orient rival along its ACTUAL smoothed 3D velocity vector so dives onto the cargo deck
      // visibly pitch nose-down and post-grab climb-outs visibly pitch nose-up!
      if (!freezeAtStart && r.hasPrevWorldPos) {
        _v3.copy(r.rig.root.position).sub(r.prevWorldPos);
        if (_v3.lengthSq() > 0.0025) {
          _v3.normalize();
          const dirDamp = 1 - Math.exp(-10.5 * dt);
          r.smoothDir.lerp(_v3, dirDamp).normalize();
        } else {
          r.smoothDir.copy(_tangent);
        }
      } else {
        r.smoothDir.copy(_tangent);
      }
      r.prevWorldPos.copy(r.rig.root.position);
      r.hasPrevWorldPos = true;

      _v2.copy(r.rig.root.position).add(r.smoothDir);
      _mat4.lookAt(r.rig.root.position, _v2, _up);
      _quat.setFromRotationMatrix(_mat4);
      r.rig.root.quaternion.copy(_quat);
      if (!freezeAtStart) {
        const bankAmp = isCargoCarrier && this.cargoFormationLocked ? 0.02 : isPlatformRaider || inPostGrabClimb ? 0.06 : 0.32;
        r.rig.root.rotateZ(-Math.cos(r.wobblePhase) * bankAmp + raiderBankBoost);
      }
      this.animateAircraftParts(r.rig, dt, targetKmh / 440, r.boosting, r.rig.root.rotation.z);
    }

    // Telegraphed Enemy Homing Missile Attacks (Maps 1..10): chasing rivals OR forward AA defense batteries lock on!
    if (
      this.gameMode !== 'free_flight' &&
      !freezeAtStart &&
      pPos &&
      this.mode === 'playing' &&
      this.elapsedSec >= 3.8 &&
      this.playerT >= 0.06
    ) {
      const profile = getMapDifficultyProfile(this.mapDef.difficultyTier);
      const combat = computeCombatIntensityProfile(this.planeDef.index, this.mapDef.difficultyTier);
      if (profile.enemyRocketIntervalSec > 0) {
        this.enemyRocketCooldown -= dt;
        if (this.enemyRocketCooldown <= 0) {
          const rocketPacingMul = Math.min(1.35, Math.max(0.85, this.mapDef.courseLengthMeters / 14000));
          const rocketEase = getMissionDifficultyEase(this.gameMode, this.mapDef.index);
          this.enemyRocketCooldown = Math.max(
            4.2,
            profile.enemyRocketIntervalSec *
              (0.76 + Math.random() * 0.22) *
              combat.rocketCooldownMul *
              rocketPacingMul *
              rocketEase.fireIntervalMul
          );
          const shooter = this.rivals.find((r) => {
            if (r.state !== 'alive') return false;
            this.world.spline.getTangentAt(Math.min(0.999, Math.max(0.001, r.splineT)), _tangent);
            return canEnemyFireForward(
              r.splineT,
              this.playerT,
              r.rig.root.position,
              _tangent,
              pPos,
              30,
              430
            );
          });
          const rocketDmg = profile.enemyRocketDamage * combat.tierDamageMul;
          if (shooter) {
            this.spawnEnemyHomingMissile(shooter.rig.root.position, pPos, rocketDmg);
          } else if (this.playerT >= 0.1) {
            // Forward AA turrets or corridor defense batteries intercept pilots across all 10 tracks!
            const forwardTurret = this.world.turrets.find((turret) => {
              if (!turret.alive) return false;
              const aheadT = turret.t - this.playerT;
              return aheadT > 0.008 && aheadT < 0.16 && turret.pos.distanceTo(pPos) <= 560;
            });
            if (forwardTurret) {
              this.spawnEnemyHomingMissile(forwardTurret.pos, pPos, rocketDmg);
            } else {
              // Flanking orbital defense battery launches from ahead-left/right so slow/passive pilots stay under genuine pressure
              const launchT = Math.min(0.96, this.playerT + 0.042);
              this.world.spline.getPointAt(launchT, _v3);
              this.world.spline.getTangentAt(launchT, _v4).normalize();
              _right.crossVectors(_v4, WORLD_UP);
              if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
              _right.normalize();
              const side = Math.random() < 0.5 ? -1 : 1;
              _v3.addScaledVector(_right, side * 34);
              _v3.y += 10;
              this.spawnEnemyHomingMissile(_v3, pPos, rocketDmg);
            }
          } else {
            this.enemyRocketCooldown = 1.0;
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

  private spawnTurretMuzzleBurst(origin: THREE.Vector3, dir: THREE.Vector3): void {
    const isCryo = this.mapDef.index === 9;
    const group = new THREE.Group();
    group.position.copy(origin);
    group.lookAt(origin.x + dir.x * 10, origin.y + dir.y * 10, origin.z + dir.z * 10);

    const ringMat = new THREE.MeshBasicMaterial({
      color: isCryo ? 0x67e8f9 : 0xff5a36,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const ring = new THREE.Mesh(this.turretMuzzleRingGeo, ringMat);
    group.add(ring);

    const flashMat = new THREE.SpriteMaterial({
      map: this.emberTex,
      color: isCryo ? 0xe0f8ff : 0xffe4b5,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const flash = new THREE.Sprite(flashMat);
    flash.scale.set(4.6, 4.6, 1);
    group.add(flash);

    this.fxGroup.add(group);
    this.muzzleBursts.push({
      group,
      ring,
      ringMat,
      flash,
      flashMat,
      age: 0,
      maxAge: 0.16,
    });

    // 4 directional hot plasma sparks (or crystalline frost sparks on Map 9!) ejected from the muzzle
    for (let s = 0; s < 4; s++) {
      const spMat = new THREE.SpriteMaterial({
        map: this.emberTex,
        color: isCryo
          ? (s % 2 === 0 ? 0xe0f8ff : 0x38bdf8)
          : (s % 2 === 0 ? 0xffc875 : 0xff3b4e),
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      });
      const sp = new THREE.Sprite(spMat);
      sp.position.copy(origin);
      const baseScale = 1.3 + Math.random() * 0.9;
      sp.scale.set(baseScale, baseScale, 1);
      this.fxGroup.add(sp);
      const vel = dir
        .clone()
        .multiplyScalar(42 + Math.random() * 38)
        .add(
          new THREE.Vector3(
            (Math.random() - 0.5) * 28,
            (Math.random() - 0.5) * 28,
            (Math.random() - 0.5) * 28
          )
        );
      this.smokePuffs.push({
        mesh: sp,
        vel,
        age: 0,
        maxAge: 0.18 + Math.random() * 0.1,
        baseScale,
        baseOpacity: 0.92,
        rotVel: (Math.random() - 0.5) * 6,
        kind: 'spark',
      });
    }
  }

  private spawnTurretLaserBolt(
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    speed: number,
    damage: number
  ): void {
    const boltGroup = new THREE.Group();
    boltGroup.position.copy(origin);
    if (this.mapDef.index === 9) {
      // Map 9 Cryo Turret: sharp flying crystalline ice shard / icicle projectile!
      const outer = new THREE.Mesh(this.iceShardOuterGeo, this.iceShardOuterMat);
      const core = new THREE.Mesh(this.iceShardCoreGeo, this.iceShardCoreMat);
      boltGroup.add(outer, core);
      for (let f = 0; f < 3; f++) {
        const ang = (f / 3) * Math.PI * 2;
        const fin = new THREE.Mesh(this.iceShardFinGeo, this.iceShardFinMat);
        fin.position.set(Math.cos(ang) * 0.48, Math.sin(ang) * 0.48, -4.4);
        fin.rotation.z = ang;
        boltGroup.add(fin);
      }
      boltGroup.userData.isIceShard = true;
    } else {
      boltGroup.add(new THREE.Mesh(this.turretBoltCoreGeo, this.turretBoltCoreMat));
      boltGroup.add(new THREE.Mesh(this.turretBoltGlowGeo, this.turretBoltGlowMat));
      boltGroup.add(new THREE.Mesh(this.turretBoltTailGeo, this.turretBoltTailMat));
    }
    boltGroup.lookAt(origin.x + dir.x * 10, origin.y + dir.y * 10, origin.z + dir.z * 10);
    this.fxGroup.add(boltGroup);
    this.tracers.push({
      mesh: boltGroup,
      vel: dir.clone().multiplyScalar(speed),
      fromPlayer: false,
      damage,
      life: 1.75,
    });
  }

  private updateTurrets(dt: number): void {
    if (!this.playerRig || this.mode !== 'playing' || this.gameMode === 'free_flight') return;
    const pPos = this.playerRig.root.position;
    const profile = getMapDifficultyProfile(this.mapDef.difficultyTier);
    const combat = computeCombatIntensityProfile(this.planeDef.index, this.mapDef.difficultyTier);
    const isManeuvering =
      Math.hypot(this.playerYawVel, this.playerPitchVel) >= 0.42 || this.barrelRollTimer > 0;
    const isTurretTest =
      typeof window !== 'undefined' &&
      (window.location.search.includes('testTurretFire=1') ||
        window.location.search.includes('testMissileTurret=1'));

    for (const turret of this.world.turrets) {
      // NEVER render continuous burning beams — turrets fire rapid discrete heavy plasma laser bolts!
      turret.laserBeam.visible = false;
      turret.laserCore.visible = false;
      if (!turret.alive) continue;

      // Smooth anti-grav hover bobbing
      const hoverY = turret.hoverBaseY + Math.sin(this.hangarClock * 1.85 + turret.hoverPhase) * 1.45;
      turret.group.position.y = hoverY;
      turret.pos.y = hoverY;

      // Smoothly recover alternating twin-barrel recoil kickback
      for (let bi = 0; bi < 2; bi++) {
        if (turret.barrelRecoil[bi] > 0.001) {
          turret.barrelRecoil[bi] = Math.max(0, turret.barrelRecoil[bi] - dt * 9.5);
          turret.barrelMeshes[bi].position.z = 5.5 - turret.barrelRecoil[bi];
        }
      }

      // Decay crisp muzzle flash back to idle glow (icy cyan on Map 9 cryo turrets!)
      const isCryoTurret = this.mapDef.index === 9;
      const idleColor = isCryoTurret ? 0x67e8f9 : 0xff2d48;
      const flashColor = isCryoTurret ? 0xe0f8ff : 0xfff7ed;
      if (turret.laserFlashTimer > 0) {
        turret.laserFlashTimer = Math.max(0, turret.laserFlashTimer - dt);
        const activeIdx = turret.barrelToggle ? 1 : 0;
        const otherIdx = 1 - activeIdx;
        turret.muzzleFlashMats[activeIdx].color.setHex(
          turret.laserFlashTimer > 0.03 ? flashColor : idleColor
        );
        turret.muzzleFlashMats[otherIdx].color.setHex(idleColor);
      }

      const dist = turret.pos.distanceTo(pPos);
      if (dist > 560) continue;

      // Articulated twin-barrel laser head tracks the player smoothly in 3D space
      turret.headGroup.lookAt(pPos);

      if (!isTurretTest && this.elapsedSec < 1.2) continue;

      // Fire rapid alternating twin-barrel heavy plasma laser cannon volley
      if (turret.burstShotsRemaining > 0) {
        turret.burstShotTimer -= dt;
        if (turret.burstShotTimer <= 0 && dist >= 22 && dist <= 540) {
          turret.burstShotsRemaining -= 1;
          turret.burstShotTimer = 0.12;
          turret.barrelToggle = !turret.barrelToggle;
          turret.laserFlashTimer = 0.11;

          const activeIdx = turret.barrelToggle ? 1 : 0;
          turret.barrelRecoil[activeIdx] = 1.65;
          turret.barrelMeshes[activeIdx].position.z = 5.5 - turret.barrelRecoil[activeIdx];
          turret.muzzleFlashMats[activeIdx].color.setHex(0xffffff);
          turret.beaconMat.color.setHex(isCryoTurret ? 0xe0f8ff : 0xfff1f2);

          turret.group.updateMatrixWorld(true);
          const muzzleObj = turret.barrelToggle ? turret.muzzleRight : turret.muzzleLeft;
          muzzleObj.getWorldPosition(_v3);

          const boltSpeed = Math.max(395, combat.boltSpeed * 1.18);
          const tof = dist / boltSpeed;
          const aimPos = _v1
            .copy(pPos)
            .addScaledVector(this.playerWorldVel, tof * (isManeuvering ? 0.52 : 0.92));
          const spread = combat.aimSpread * (isManeuvering ? 1.48 : 0.72);
          aimPos.x += (Math.random() - 0.5) * spread;
          aimPos.y += (Math.random() - 0.5) * spread * 0.7;

          const dir = _v2.subVectors(aimPos, _v3).normalize();
          this.spawnTurretMuzzleBurst(_v3, dir);
          this.spawnTurretLaserBolt(
            _v3,
            dir,
            boltSpeed,
            profile.enemyBurstDamage * 1.05 * combat.tierDamageMul
          );

          // Crisp stereo-panned laser gunfire sound on EVERY shot!
          _right.set(1, 0, 0).applyQuaternion(this.playerRig.root.quaternion);
          _v4.subVectors(turret.pos, pPos);
          const pan = THREE.MathUtils.clamp(_v4.dot(_right) / Math.max(26, dist * 0.5), -0.85, 0.85);
          const distNorm = THREE.MathUtils.clamp(dist / 450, 0, 1);
          this.audio.playTurretLaserShot(pan, distNorm);
        }
        continue;
      }

      turret.cooldown -= dt;

      // Fair beacon telegraph right before firing next volley (cyan-white on Map 9 cryo turrets!)
      if (turret.cooldown <= 0.34 && turret.cooldown > 0) {
        turret.beaconMat.color.setHex(
          Math.sin(this.hangarClock * 38) > 0 ? 0xffffff : (isCryoTurret ? 0x38bdf8 : 0xff2244)
        );
      } else {
        turret.beaconMat.color.setHex(idleColor);
      }

      if (turret.cooldown > 0) continue;
      if (dist < 24 || dist > 530) continue;

      // Queue a rapid 3-to-4-shot twin-barrel laser gunfire volley!
      turret.burstShotsRemaining = Math.min(4, Math.max(3, combat.burstCount + 2));
      turret.burstShotTimer = 0;
      const turretEase = getMissionDifficultyEase(this.gameMode, this.mapDef.index);
      turret.cooldown = Math.max(
        0.62,
        0.96 * profile.enemyFireIntervalMul * combat.turretCooldownMul * turretEase.fireIntervalMul
      );
    }
  }

  private applyPlayerCombatHit(
    rawDamage: number,
    pPos: THREE.Vector3,
    heavy: boolean,
    sourcePos?: THREE.Vector3
  ): boolean {
    if (this.reviveInvulnTimer > 0) {
      return false;
    }
    if (this.energyShieldReady) {
      this.energyShieldReady = false;
      this.hitFlash = 'armor';
      this.hitFlashTimer = 0.35;
      this.audio.playLaserClear();
      this.showBanner(
        this.lang === 'en' ? 'ENERGY SHIELD ABSORBED HIT!' : 'ЭНЕРГОЩИТ ПОГЛОТИЛ УДАР!',
        'cyan',
        1.45
      );
      this.emitHud();
      return false;
    }
    const prevArmor = this.armor;
    const isManeuvering = Math.hypot(this.velX, this.velY) >= 16 || this.barrelRollTimer > 0;
    const defense = getBoostCombatDefense(this.boosting, this.speedKmh, isManeuvering);
    const modDmgMul = this.stats.moduleBonuses?.enemyDamageMul ?? 1;
    const riskDmgMul =
      this.gameMode === 'risk_run'
        ? getRiskRunWaveConfig(this.riskRunWave).enemyDamageScale
        : 1;
    const missionEase = getMissionDifficultyEase(this.gameMode, this.mapDef.index);
    const effectiveDamage =
      rawDamage * defense.damageMultiplier * modDmgMul * riskDmgMul * missionEase.damageMul;
    const res = applyIncomingDamage(this.armor, this.hp, effectiveDamage);
    this.armor = res.nextArmor;
    this.hp = res.nextHp;
    if (res.hpLost > 0) {
      this.fireSeed = (this.fireSeed * 1664525 + 1013904223) & 0xffff;
    }

    if (this.cargoInterception.carrier === 'player') {
      // Close-range combat hit while carrying cargo adds interception pressure from the nearest rival!
      let nearestId: number | null = null;
      let nearestDist = 95;
      for (const r of this.rivals) {
        if (r.state !== 'alive') continue;
        const rd = r.rig.root.position.distanceTo(pPos);
        if (rd < nearestDist) {
          nearestDist = rd;
          nearestId = r.id;
        }
      }
      if (nearestId !== null) {
        this.pendingCloseRivalHitId = nearestId;
      }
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
    if (heavy) {
      // Enemy homing missile strike: authentic concussive warhead detonation with subtle spatial echo (zero metallic clang!)
      this.audio.playIncomingMissileImpact(pan);
      this.slowMoTimer = Math.max(this.slowMoTimer, 0.36);
      this.slowMoTargetRival = null;
      this.slowMoFocus.copy(pPos);
      this.spawnExplosion(pPos, false);
      for (let k = 0; k < 3; k++) {
        this.spawnFireBurstPuff(
          pPos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 1.4, (Math.random() - 0.5) * 2.2)),
          1.1,
          _v2.set(pan * 14, 3, 22)
        );
      }
    } else {
      this.audio.playArmorHit(res.nextArmor > 0, pan, false);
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
      if (b.mesh.userData.isIceShard) {
        b.mesh.rotateZ(dt * 10.5);
      }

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

    // 2. Update Guaranteed Homing Missiles (zero misses, swept segment collision, auto-retarget!)
    const segDistSqToPoint = (
      ax: number,
      ay: number,
      az: number,
      bx: number,
      by: number,
      bz: number,
      px: number,
      py: number,
      pz: number
    ): number => {
      const abx = bx - ax;
      const aby = by - ay;
      const abz = bz - az;
      const abLenSq = abx * abx + aby * aby + abz * abz;
      const t =
        abLenSq > 1e-6
          ? Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby + (pz - az) * abz) / abLenSq))
          : 0;
      const dx = px - (ax + abx * t);
      const dy = py - (ay + aby * t);
      const dz = pz - (az + abz * t);
      return dx * dx + dy * dy + dz * dz;
    };

    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      m.smokeAccum += dt;
      if (m.smokeAccum >= 0.03) {
        m.smokeAccum = 0;
        this.spawnSmokePuff(m.mesh.position, false);
      }

      // Auto-retarget if original locked target was destroyed mid-flight
      let hasLiveTarget =
        Boolean(m.target && m.target.state === 'alive') ||
        Boolean(m.targetTurret && m.targetTurret.alive && m.targetTurret.group.visible) ||
        Boolean(m.targetDrone && !m.targetDrone.spec.resolved && m.targetDrone.group.visible);

      if (!hasLiveTarget) {
        let bestR: RivalUnit | null = null;
        let bestRSq = Infinity;
        for (const r of this.rivals) {
          if (r.state !== 'alive') continue;
          const dSq = m.mesh.position.distanceToSquared(r.rig.root.position);
          if (dSq < bestRSq) {
            bestRSq = dSq;
            bestR = r;
          }
        }
        if (bestR) {
          m.target = bestR;
          m.targetTurret = null;
          m.targetDrone = null;
          hasLiveTarget = true;
        } else {
          let bestT: BuiltWorld['turrets'][number] | null = null;
          let bestTSq = Infinity;
          for (const t of this.world.turrets) {
            if (!t.alive || !t.group.visible) continue;
            const dSq = m.mesh.position.distanceToSquared(t.pos);
            if (dSq < bestTSq) {
              bestTSq = dSq;
              bestT = t;
            }
          }
          if (bestT) {
            m.targetTurret = bestT;
            m.target = null;
            m.targetDrone = null;
            hasLiveTarget = true;
          }
        }
      }

      // Never expire prematurely while locked onto a live target!
      if (hasLiveTarget) {
        m.life = Math.max(m.life - dt * 0.25, 2.0);
      } else {
        m.life -= dt;
      }

      const prevX = m.mesh.position.x;
      const prevY = m.mesh.position.y;
      const prevZ = m.mesh.position.z;

      const targetPos =
        m.target && m.target.state === 'alive'
          ? m.target.rig.root.position
          : m.targetTurret && m.targetTurret.alive && m.targetTurret.group.visible
          ? m.targetTurret.pos
          : m.targetDrone && !m.targetDrone.spec.resolved && m.targetDrone.group.visible
          ? m.targetDrone.group.position
          : null;

      if (targetPos) {
        const toTarget = _v1.subVectors(targetPos, m.mesh.position);
        const dist = toTarget.length();
        const desired = dist > 1e-4 ? toTarget.divideScalar(dist) : m.vel.clone().normalize();
        const speed = dist < 120 ? 560 : 485;
        if (dist < 42) {
          m.vel.copy(desired).multiplyScalar(speed);
        } else {
          const curDir = m.vel.clone().normalize();
          curDir.lerp(desired, Math.min(1, dt * 22)).normalize();
          m.vel.copy(curDir).multiplyScalar(speed);
        }
        m.mesh.lookAt(m.mesh.position.clone().add(m.vel));
      }

      m.mesh.position.addScaledVector(m.vel, dt);
      const currX = m.mesh.position.x;
      const currY = m.mesh.position.y;
      const currZ = m.mesh.position.z;

      const destroyTurret = (turret: BuiltWorld['turrets'][number]): void => {
        // Standard missiles destroy turrets in 2 hits (1 hit with Heavy Warhead x1.65)
        const turretDmg = (this.stats.moduleBonuses?.bossDamageMul ?? 1) >= 1.5 ? 2 : 1;
        turret.hp = Math.max(0, turret.hp - turretDmg);

        if (turret.hp > 0) {
          turret.beaconMat.color.setHex(0xff5500);
          this.spawnExplosion(turret.pos, false);
          this.audio.playExplosion(false);
          this.showBanner(
            this.lang === 'en'
              ? `TURRET DAMAGED (${turret.hp}/${turret.maxHp}) — HIT AGAIN!`
              : `ТУРЕЛЬ ПОВРЕЖДЕНА (${turret.hp}/${turret.maxHp}) — ДОБЕЙ РАКЕТОЙ!`,
            'cyan',
            1.35
          );
          this.emitHud();
          return;
        }

        turret.alive = false;
        turret.group.visible = false;
        this.generatorsDestroyed++;
        this.encounterBonusFlys += 25;
        const killNitro = this.stats.moduleBonuses?.killNitroBonus ?? 0;
        if (killNitro > 0) {
          this.nitroPct = Math.min(100, this.nitroPct + killNitro);
        }
        const killArmor = this.stats.moduleBonuses?.killArmorRepair ?? 0;
        if (killArmor > 0 && this.hp > 0) {
          this.armor = Math.min(this.stats.maxArmor, this.armor + killArmor);
        }
        this.spawnExplosion(turret.pos, true);
        this.audio.playExplosion(true);
        this.showBanner(getEngineStrings(this.lang).turretDestroyed, 'gold', 1.6);
        this.emitHud();
      };

      let detonated = m.life <= 0;
      if (!detonated && m.target && m.target.state === 'alive') {
        const rp = m.target.rig.root.position;
        if (segDistSqToPoint(prevX, prevY, prevZ, currX, currY, currZ, rp.x, rp.y, rp.z) <= 256) {
          this.damageRival(m.target, 999, true);
          detonated = true;
        }
      }
      if (!detonated && m.targetTurret && m.targetTurret.alive && m.targetTurret.group.visible) {
        const tp = m.targetTurret.pos;
        if (segDistSqToPoint(prevX, prevY, prevZ, currX, currY, currZ, tp.x, tp.y, tp.z) <= 324) {
          destroyTurret(m.targetTurret);
          detonated = true;
        }
      }
      if (!detonated) {
        for (const r of this.rivals) {
          if (r.state !== 'alive') continue;
          const rp = r.rig.root.position;
          if (segDistSqToPoint(prevX, prevY, prevZ, currX, currY, currZ, rp.x, rp.y, rp.z) <= 256) {
            this.damageRival(r, 999, true); // Instant dramatic missile kill (or scaled Boss chunk) + Slow-Mo!
            detonated = true;
            break;
          }
        }
      }
      if (!detonated) {
        for (const turret of this.world.turrets) {
          if (!turret.alive || !turret.group.visible) continue;
          const tp = turret.pos;
          if (segDistSqToPoint(prevX, prevY, prevZ, currX, currY, currZ, tp.x, tp.y, tp.z) <= 324) {
            destroyTurret(turret);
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
          const dp = obs.group.position;
          if (segDistSqToPoint(prevX, prevY, prevZ, currX, currY, currZ, dp.x, dp.y, dp.z) <= 256) {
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
      const flashFade = Math.max(0, 1 - p * 3.2);
      e.flash.scale.setScalar((1 + p * 1.65) * 9.5);
      (e.flash.material as THREE.SpriteMaterial).opacity = flashFade * 0.92;
      for (const fp of e.firePuffs) {
        fp.sprite.position.addScaledVector(fp.vel, dt);
        fp.vel.multiplyScalar(Math.pow(0.28, dt));
        const sc = fp.baseScale * (1 + p * 1.75);
        fp.sprite.scale.set(sc, sc * 1.08, 1);
        const sm = fp.sprite.material as THREE.SpriteMaterial;
        sm.rotation += fp.rotVel * dt;
        sm.opacity = Math.max(0, 0.82 * Math.pow(1 - p, 1.55));
      }
      for (const s of e.shards) {
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.rotation.x += dt * 6;
        s.mesh.rotation.y += dt * 4;
      }
      if (e.age >= e.maxAge) {
        (e.flash.material as THREE.SpriteMaterial).dispose();
        for (const fp of e.firePuffs) {
          (fp.sprite.material as THREE.SpriteMaterial).dispose();
        }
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

    for (let i = this.muzzleBursts.length - 1; i >= 0; i--) {
      const mb = this.muzzleBursts[i];
      mb.age += dt;
      const p = Math.min(1, mb.age / mb.maxAge);
      const ringScale = 0.8 + p * 2.9;
      mb.ring.scale.set(ringScale, ringScale, 1);
      mb.ringMat.opacity = Math.max(0, (1 - p) * 0.92);
      const flashScale = 4.6 * (1 - p * 0.75);
      mb.flash.scale.set(flashScale, flashScale, 1);
      mb.flashMat.opacity = Math.max(0, (1 - p * p) * 0.96);
      if (mb.age >= mb.maxAge) {
        this.fxGroup.remove(mb.group);
        mb.ringMat.dispose();
        mb.flashMat.dispose();
        this.muzzleBursts.splice(i, 1);
      }
    }
  }

  private snapFlightCamera(): void {
    if (!this.playerRig) return;
    this.playerRig.root.updateMatrixWorld(true);
    const pPos = this.playerRig.root.position;
    this.camSmoothForward.copy(this.playerForward).normalize();
    _tangent.copy(this.camSmoothForward);
    _right.crossVectors(_tangent, WORLD_UP);
    if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
    _right.normalize();
    _up.crossVectors(_right, _tangent).normalize();

    // Heroic over-the-tail chase camera framing with full wingspan & exhaust visibility
    const isPortrait = this.camera.aspect < 0.9;
    const followDist = isPortrait ? 21.5 : 17.6;
    const camUp = isPortrait ? 5.2 : 4.25;
    this.camSmoothFollowDist = followDist;
    this.camSmoothBankShift = 0;
    this.camSmoothPitchLift = 0;
    _v1.copy(pPos).addScaledVector(_tangent, -followDist).addScaledVector(_up, camUp);
    this.camera.position.copy(_v1);
    _v2.copy(pPos).addScaledVector(_tangent, 28).addScaledVector(_up, 1.05);
    this.camera.lookAt(_v2);
    this.cameraFov = isPortrait ? 64 : 58;
    this.camera.fov = this.cameraFov;
    this.camera.updateProjectionMatrix();
  }

  private updateChaseCamera(dt: number, targetFov: number): void {
    if (!this.playerRig) return;
    this.playerRig.root.updateMatrixWorld(true);
    const pPos = this.playerRig.root.position;

    // Follow the pilot's TRUE 3D flight direction through space (never forced into sharp spline detours!)
    _v4.copy(this.playerForward).normalize();
    const fwdLerp = 1 - Math.exp(-6.8 * dt);
    this.camSmoothForward.lerp(_v4, fwdLerp).normalize();
    _tangent.copy(this.camSmoothForward);
    _right.crossVectors(_tangent, WORLD_UP);
    if (_right.lengthSq() < 1e-4) _right.set(1, 0, 0);
    _right.normalize();
    _up.crossVectors(_right, _tangent).normalize();

    const isPortrait = this.camera.aspect < 0.9;
    const isTowingCargo = this.world.cargoNode?.state === 'towing';
    const baseDist = (isPortrait ? 22.0 : 18.0) + (isTowingCargo ? 9.8 : 0);
    const camUp = (isPortrait ? 5.2 : 4.25) + (isTowingCargo ? 2.45 : 0);

    // CINEMATIC CLOSE-UP SLOW-MO MISSILE KILL CAM!
    if (
      this.slowMoTimer > 0 &&
      this.slowMoTargetRival &&
      this.slowMoTargetRival.state !== 'dead'
    ) {
      const rivalPos = this.slowMoTargetRival.rig.root.position;
      this.slowMoFocus.copy(rivalPos);

      const blendOut = this.slowMoTimer < 0.35 ? this.slowMoTimer / 0.35 : 1;
      const orbitPhase = (this.slowMoDuration - this.slowMoTimer) * 0.85;
      const sideSign = this.slowMoTargetRival.id % 2 === 0 ? 1 : -1;

      _v3
        .copy(rivalPos)
        .addScaledVector(_right, sideSign * (10.5 - orbitPhase * 2.2))
        .addScaledVector(_up, 3.6 + Math.sin(orbitPhase * 1.4) * 1.1)
        .addScaledVector(_tangent, -9.2 + orbitPhase * 3.5);

      const followDist = this.boosting ? baseDist + 2.2 : baseDist;
      _v1
        .copy(pPos)
        .addScaledVector(_tangent, -followDist)
        .addScaledVector(_up, camUp);

      _v4.copy(_v1).lerp(_v3, blendOut);
      const camLerp = 1 - Math.exp(-11.0 * dt);
      this.camera.position.lerp(_v4, camLerp);

      if (this.cameraTrauma > 0.01) {
        const sh = this.cameraTrauma * this.cameraTrauma * 0.45;
        this.camera.position.x += (Math.random() - 0.5) * sh;
        this.camera.position.y += (Math.random() - 0.5) * sh;
      }

      _v2.copy(pPos).addScaledVector(_tangent, 28).addScaledVector(_up, 1.05);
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

    // SILKY-SMOOTH ZERO-JITTER FREE-FLIGHT CHASE CAM:
    this.camClock += dt;
    const speedPull =
      this.mode === 'playing'
        ? THREE.MathUtils.clamp((this.speedKmh - 420) * 0.0055, 0, 2.8)
        : 0;
    const targetDist = baseDist + speedPull + (this.boosting ? 2.2 : 0);

    this.camSmoothFollowDist = THREE.MathUtils.damp(
      this.camSmoothFollowDist,
      targetDist,
      isTowingCargo ? 11.5 : 7.5,
      dt
    );
    this.camSmoothBankShift = THREE.MathUtils.damp(this.camSmoothBankShift, -this.bankRoll * 1.55, 9.5, dt);
    this.camSmoothPitchLift = THREE.MathUtils.damp(this.camSmoothPitchLift, -this.pitchAngle * (isTowingCargo ? 0.55 : 1.05), 9.5, dt);

    this.camera.position
      .copy(pPos)
      .addScaledVector(_tangent, -this.camSmoothFollowDist)
      .addScaledVector(_up, camUp + this.camSmoothPitchLift)
      .addScaledVector(_right, this.camSmoothBankShift);

    if (this.cameraTrauma > 0.01) {
      const sh = this.cameraTrauma * this.cameraTrauma * 0.42;
      this.camera.position.addScaledVector(_right, Math.sin(this.camClock * 38.0) * sh);
      this.camera.position.addScaledVector(_up, Math.cos(this.camClock * 44.0) * sh * 0.72);
    }

    _v2.copy(pPos).addScaledVector(_tangent, 28).addScaledVector(_up, 1.05);
    if (this.slowMoTimer > 0) {
      _v2.lerp(this.slowMoFocus, 0.55);
    }
    if (typeof window !== 'undefined' && window.location.search.includes('testEarthView=1')) {
      const earthObj = this.worldGroup.getObjectByName(`space-body-${this.mapDef.index}`);
      if (earthObj) {
        _v2.copy(earthObj.position);
      }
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

  private finishRace(
    survived: boolean,
    reachedFinish: boolean,
    riskRunCashedOut = false
  ): void {
    this.releaseFlightPointerLock();
    this.audio.stopEngine();
    this.riskRunForkActive = false;
    const placement = survived && reachedFinish ? this.computePlacement() : 6;
    const isPodium =
      this.gameMode === 'risk_run'
        ? riskRunCashedOut
        : shouldShowPodiumCeremony(survived, reachedFinish, placement);
    this.audio.playFinishFanfare(isPodium);

    // Keep the actual played 3D map cleanly visible in the background — ZERO fireworks or podium ceremony!
    this.podiumCeremony.hide();
    this.worldGroup.visible = true;
    this.cloudGroup.visible = true;
    this.mode = 'finished';
    this.emitHud();

    const finalArmorPct =
      this.stats.maxArmor > 0 ? Math.round((this.armor / this.stats.maxArmor) * 100) : 0;
    const finalHpPct =
      this.stats.maxHp > 0 ? Math.round((this.hp / this.stats.maxHp) * 100) : 0;
    const progressPct = Math.min(100, Math.max(0, Math.round((this.playerT / 0.992) * 100)));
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

    const waveCfg = getRiskRunWaveConfig(this.riskRunWave);
    const liveRiskFlys =
      this.gameMode === 'risk_run' && !riskRunCashedOut && this.riskRunAccumulatedFlys === 0
        ? Math.round(waveCfg.baseFlys * (progressPct / 100))
        : this.riskRunAccumulatedFlys;

    this.callbacks.onRaceFinished({
      mapId: this.mapDef.id,
      planeId: this.planeDef.id,
      gameMode: this.gameMode,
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
      remainingArmor: Math.max(0, Math.round(this.armor)),
      finalHpPct,
      progressPct,
      boostTimeSec: Number(this.boostTimeSec.toFixed(1)),
      obstacleHits: this.obstacleHitsCount,
      missilesCollected: this.missilesCollectedCount,
      ammoUsed: 0,
      missilesUsed: Math.min(this.startMissiles, this.hangarMissilesFired),
      remainingPurchasedMissiles: Math.max(0, this.startMissiles - this.hangarMissilesFired),
      cargoDelivered: Boolean(
        this.world.cargoNode &&
          (this.world.cargoNode.state === 'towing' ||
            (this.world.cargoNode.state === 'collected' &&
              getMissionContractByMapId(this.mapDef.id).enableCargoHeist))
      ),
      cardsCollectedInFlight: this.cardsCollectedInFlight,
      generatorsDestroyed: this.generatorsDestroyed,
      coresCollected: this.coresCollected,
      reactorRemainingSec: Number(this.reactorTimerSec.toFixed(1)),
      bossDefeated: this.bossDefeated,
      bossDamageDealt: this.bossDamageDealt,
      bossArmorBrokenCount: this.bossArmorBrokenIds.size,
      missionFlysCollected: this.missionFlysCollected,
      laserGatesCleared: this.laserGatesCleared,
      markedTargetsDestroyed: this.markedTargetsDestroyed,
      riskRunWave: this.riskRunWave,
      riskRunCashedOut,
      riskRunAccumulatedFlys: liveRiskFlys,
      riskRunAccumulatedCards: this.riskRunAccumulatedCards,
      coinFarmEarnedFlys: this.gameMode === 'free_flight' ? this.coinFarmEarnedFlys : undefined,
    });
  }

  private computeUpcomingRouteHint(): UpcomingRouteHint | null {
    if (this.mode !== 'playing') return null;
    const str = getEngineStrings(this.lang);
    const dangerSurface = getMapSurfaceDangerKind(this.mapDef);

    // 1. High-priority Collectible Rockets ahead (single crisp top arrow!)
    if (this.playerRig) {
      const pPos = this.playerRig.root.position;
      // 1c. Nearest collectible Rocket ahead
      let bestGate: {
        gate: BuiltWorld['gates'][number];
        dir: 'left' | 'right' | 'up' | 'down';
        distM: number;
      } | null = null;
      for (const g of this.world.gates) {
        if (g.passed || g.kind !== 'missile') continue;
        const rel = computeRelativeTargetDirection(pPos, this.playerForward, g.center);
        if (!rel.isAhead || rel.distM > 680) continue;
        if (!bestGate || rel.distM < bestGate.distM) {
          bestGate = { gate: g, dir: rel.dir, distM: rel.distM };
        }
      }
      if (bestGate) {
        const g = bestGate.gate;
        if (g.challengeKind === 'high_climb') {
          return {
            kind: 'rocket_high',
            dir: bestGate.dir,
            distM: bestGate.distM,
            label: str.hintRocketHigh,
            tone: 'gold',
          };
        }
        if (g.challengeKind === 'low_dive') {
          if (dangerSurface === 'lava') {
            return {
              kind: 'rocket_lava',
              dir: bestGate.dir,
              distM: bestGate.distM,
              label: str.hintRocketLava,
              tone: 'red',
            };
          }
          if (dangerSurface === 'water') {
            return {
              kind: 'rocket_water',
              dir: bestGate.dir,
              distM: bestGate.distM,
              label: str.hintRocketWater,
              tone: 'red',
            };
          }
          return {
            kind: 'rocket_low',
            dir: bestGate.dir,
            distM: bestGate.distM,
            label: str.hintRocketLow,
            tone: 'gold',
          };
        }
        return {
          kind: 'tunnel_rocket',
          dir: bestGate.dir,
          distM: bestGate.distM,
          label: str.hintTunnelRocket,
          tone: 'gold',
        };
      }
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
      : this.lockedTurret
      ? getEngineStrings(this.lang).turretLockLabel
      : this.lockedDrone
      ? getEngineStrings(this.lang).droneLockLabel
      : null;

    const contract = getMissionContractByMapId(this.mapDef.id);
    const locContract = getLocalizedMissionContract(contract, this.lang);
    const bossRival =
      this.bossRivalIds.length > 0
        ? this.rivals.find((r) => this.bossRivalIds.includes(r.id) && r.state === 'alive') ??
          this.rivals.find((r) => this.bossRivalIds.includes(r.id)) ??
          null
        : null;
    const bossHpPct =
      bossRival && this.bossMaxHp > 0
        ? Math.max(0, Math.round((Math.max(0, bossRival.hp) / this.bossMaxHp) * 100))
        : 0;
    const riskCfg = getRiskRunWaveConfig(this.riskRunWave);
    const en = this.lang === 'en';
    const isFreeMode = this.gameMode === 'free_flight';

    const bossHudList: BossHudEntry[] = [];
    if (!isFreeMode && this.gameMode === 'missions' && this.bossRivalIds.length > 0) {
      const isHeliosDuo = contract.contractId === 'boss_helios';
      for (const bid of this.bossRivalIds) {
        const br = this.rivals.find((r) => r.id === bid);
        if (!br) continue;
        // Map 3 single Spectre hides when downed; Map 10 Twin Helios shows both cards so downed status is unmistakable!
        if (!isHeliosDuo && br.state !== 'alive') continue;
        const hpVal = br.state === 'alive' ? Math.max(0, Math.round(br.hp)) : 0;
        const pct = br.maxHp > 0 ? Math.max(0, Math.round((hpVal / br.maxHp) * 100)) : 0;
        bossHudList.push({
          id: br.id,
          name: br.name,
          hp: hpVal,
          maxHp: br.maxHp,
          hpPct: pct,
          armorBroken: this.bossArmorBrokenIds.has(br.id) || hpVal <= br.maxHp * 0.5,
          alive: br.state === 'alive',
          segments: isHeliosDuo ? 4 : 5,
          hasArmorHalf: isHeliosDuo,
        });
      }
    }

    let missionProgressPill: string | null = null;
    if (!isFreeMode && this.gameMode === 'missions') {
      if (contract.contractId === 'reactor_drain') {
        missionProgressPill = en
          ? `CARGO ${this.coresCollected}/3 · KILLS ${this.kills}`
          : `ГРУЗЫ ${this.coresCollected}/3 · СБИТО ${this.kills}`;
      } else if (contract.contractId === 'core_evac') {
        missionProgressPill = en
          ? `⚡ PERMA-BOOST · KILLS ${this.kills}/5`
          : `⚡ ПОСТОЯННЫЙ БУСТ · СБИТО ${this.kills}/5`;
      } else if (contract.contractId === 'elimination') {
        missionProgressPill = en
          ? `FLYS ${this.missionFlysCollected} / 300 · KILLS ${this.kills}/3`
          : `FLYS ${this.missionFlysCollected} / 300 · СБИТО ${this.kills}/3`;
      }
    }

    let missionObjectiveText = '';
    if (this.gameMode === 'free_flight') {
      missionObjectiveText = en
        ? 'COIN FARM'
        : 'ФАРМ МОНЕТ';
    } else if (this.gameMode === 'risk_run') {
      missionObjectiveText = en
        ? `WAVE ${this.riskRunWave} · ×${riskCfg.multiplier} · BANK ${this.riskRunAccumulatedFlys} F`
        : `ВОЛНА ${this.riskRunWave} · ×${riskCfg.multiplier} · КУШ ${this.riskRunAccumulatedFlys} F`;
    } else {
      switch (contract.contractId) {
        case 'breakthrough':
          missionObjectiveText = `${locContract.hudLabel}: #${placement}/6`;
          break;
        case 'contraband':
          missionObjectiveText =
            this.cargoInterception.carrier === 'player'
              ? en
                ? 'CARGO SECURED → PORTAL'
                : 'ГРУЗ НА БОРТУ → В ПОРТАЛ'
              : en
              ? 'SEIZE CARGO CRATE'
              : 'ЗАХВАТИ ГРУЗ';
          break;
        case 'shield_breach':
          missionObjectiveText = this.bossDefeated
            ? en
              ? 'SPECTRE DOWN!'
              : 'СПЕКТР СБИТ!'
            : `${locContract.hudLabel}: ${bossHpPct}%`;
          break;
        case 'meteor_storm':
          missionObjectiveText = `${locContract.hudLabel}: ${this.kills}/3`;
          break;
        case 'fugitive_hunt':
          missionObjectiveText =
            this.markedTargetsDestroyed >= 2
              ? en
                ? 'TARGETS DOWN: 2/2!'
                : 'ЦЕЛИ СБИТЫ: 2/2!'
              : `${locContract.hudLabel}: ${this.markedTargetsDestroyed}/2`;
          break;
        case 'reactor_drain':
          missionObjectiveText = `${locContract.hudLabel}: ${this.coresCollected}/3`;
          break;
        case 'core_evac':
          missionObjectiveText = `${locContract.hudLabel}: ${this.kills}/5`;
          break;
        case 'elimination':
          missionObjectiveText = `${locContract.hudLabel}: ${this.missionFlysCollected}/300`;
          break;
        case 'laser_grid':
          missionObjectiveText = `${locContract.hudLabel}: ${this.laserGatesCleared}/${contract.laserGatesTarget}`;
          break;
        case 'boss_helios':
          missionObjectiveText =
            this.markedTargetsDestroyed >= 2
              ? en
                ? 'BOTH HELIOS DOWN!'
                : 'ОБА ГЕЛИОСА СБИТЫ!'
              : `${locContract.hudLabel}: ${this.markedTargetsDestroyed}/2`;
          break;
      }
    }

    const remSec = Math.ceil(this.coinFarmRemainingSec);
    const ffMins = Math.floor(remSec / 60);
    const ffSecs = Math.floor(remSec % 60);
    const ffClock = `${String(ffMins).padStart(2, '0')}:${String(ffSecs).padStart(2, '0')}`;
    if (isFreeMode) {
      missionObjectiveText = ffClock;
    }

    this.callbacks.onHudUpdate({
      mode: this.mode,
      mouseCursorX: this.mouseNormX,
      mouseCursorY: this.mouseNormY,
      mouseSteerActive: this.mouseSteerActive,
      countdownVal: isFreeMode ? 0 : Math.max(0, Math.ceil(this.countdownSec)),
      speedKmh: Math.round(this.speedKmh),
      maxSpeedKmh: this.stats.boostSpeedKmh,
      nitroPct: Math.round(this.nitroPct),
      boosting: this.boosting,
      armor: Math.round(this.armor),
      maxArmor: this.stats.maxArmor,
      hp: Math.round(this.hp),
      maxHp: this.stats.maxHp,
      missiles: isFreeMode ? 0 : this.raceMissiles,
      maxMissiles: isFreeMode ? 0 : this.stats.missileCarryCap,
      hasMissiles: isFreeMode ? false : this.stats.hasMissiles,
      salvoSize: isFreeMode ? 0 : this.stats.salvoSize,
      lockedTargetName: isFreeMode ? null : hudTargetName,
      lockedTargetDistM: isFreeMode ? 0 : this.lockedDistM,
      lockedTargetKind: isFreeMode
        ? null
        : this.lockedTarget
        ? 'rival'
        : this.lockedTurret
        ? 'turret'
        : this.lockedDrone
        ? 'drone'
        : null,
      placement,
      totalRacers: isFreeMode ? 1 : this.rivals.filter((r) => r.state === 'alive').length + 1,
      kills: this.kills,
      ringsPassed: this.ringsPassed,
      coinsCollected: this.ringsPassed,
      coinFlys: this.ringsPassed * 10 + this.encounterBonusFlys,
      elapsedSec: this.elapsedSec,
      progressPct: isFreeMode ? 0 : progressPct,
      distToFinishKm: isFreeMode ? 0 : distToFinishKm,
      slowMoActive: isFreeMode ? false : this.slowMoTimer > 0,
      hitFlash: isFreeMode ? 'none' : this.hitFlash,
      incomingAlert: isFreeMode
        ? false
        : this.incomingAlertTimer > 0 || this.enemyMissiles.some((m) => !m.evaded),
      sunGlare: isFreeMode ? 0 : Number(this.sunGlare.toFixed(2)),
      underwaterMode: isFreeMode ? false : this.underwaterMode,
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
      takedownBadgeActive: isFreeMode ? false : this.takedownBadgeTimer > 0,
      upcomingHint: isFreeMode ? null : this.computeUpcomingRouteHint(),
      cargoGrabPrompt: !isFreeMode && this.mode === 'playing' ? this.cargoGrabPrompt : 'none',
      cargoGrabDistM: isFreeMode ? 0 : this.cargoGrabDistM,
      gameMode: this.gameMode,
      missionContractId: contract.contractId,
      missionBadge: isFreeMode
        ? en
          ? 'COIN FARM'
          : 'ФАРМ МОНЕТ'
        : locContract.badge,
      missionObjectiveText,
      cardsCollectedInFlight: this.cardsCollectedInFlight,
      energyShieldActive: isFreeMode ? false : this.energyShieldReady || this.reviveInvulnTimer > 0,
      bossName: !isFreeMode && bossRival && bossRival.state === 'alive' ? bossRival.name : null,
      bossHp: !isFreeMode && bossRival && bossRival.state === 'alive' ? Math.max(0, Math.round(bossRival.hp)) : 0,
      bossMaxHp: !isFreeMode && bossRival && bossRival.state === 'alive' ? this.bossMaxHp : 0,
      bossHpPct: isFreeMode ? 0 : bossHpPct,
      reactorTimerSec: Number(this.reactorTimerSec.toFixed(1)),
      eliminationTimerSec: Number(this.eliminationTimerSec.toFixed(1)),
      riskRunWave: this.riskRunWave,
      riskRunMultiplier: riskCfg.multiplier,
      riskRunBankFlys: this.riskRunAccumulatedFlys,
      riskRunBankCards: this.riskRunAccumulatedCards,
      riskRunForkActive: false,
      coinFarmRemainingSec: Math.max(0, Number(this.coinFarmRemainingSec.toFixed(1))),
      coinFarmDurationSec: this.coinFarmDurationSec,
      coinFarmEarnedFlys: this.coinFarmEarnedFlys,
      coinFarmMaxFlys: this.coinFarmMaxFlys,
      missionTargetMarkers: isFreeMode ? [] : this.computeMissionTargetHudMarkers(),
      bossHudList,
      missionProgressPill,
    });
  }

  private computeMissionTargetHudMarkers(): MissionTargetHudMarker[] {
    if (this.mode !== 'playing' && this.mode !== 'countdown') return [];
    // No floating target square/text over 1v1 duel rivals (Map 3 Spectre & Map 10 Helios use the clean top-HUD HP bar!)
    const activeContractId = getMissionContractByMapId(this.mapDef.id).contractId;
    if (activeContractId === 'shield_breach' || activeContractId === 'boss_helios') return [];
    const pPos = this.playerRig?.root.position;
    if (!pPos) return [];

    const markers: MissionTargetHudMarker[] = [];
    this.camera.updateMatrixWorld();

    for (const r of this.rivals) {
      if (!r.isMissionTarget || r.state !== 'alive') continue;
      const worldPos = _v1.copy(r.rig.root.position);
      worldPos.y += 3.6;
      const distM = Math.max(1, Math.round(r.rig.root.position.distanceTo(pPos)));

      // Check camera-space Z to know whether target is in front of or behind the camera
      const camLocal = _v2.copy(worldPos).applyMatrix4(this.camera.matrixWorldInverse);
      const inFront = camLocal.z < -0.5;

      const ndc = worldPos.clone().project(this.camera);
      let nx = ndc.x;
      let ny = ndc.y;
      if (!inFront) {
        // Flip projection when target is behind camera so edge arrow points accurately toward it
        nx = -nx;
        ny = -Math.abs(ny) - 0.85;
      }

      const rawXPct = (nx * 0.5 + 0.5) * 100;
      const rawYPct = (-ny * 0.5 + 0.5) * 100;
      const onScreen = inFront && rawXPct >= 6 && rawXPct <= 94 && rawYPct >= 9 && rawYPct <= 88;
      const xPct = Math.max(5, Math.min(95, rawXPct));
      const yPct = Math.max(10, Math.min(86, rawYPct));
      const edgeAngleDeg = Math.round(
        (Math.atan2(yPct - 50, xPct - 50) * 180) / Math.PI
      );

      markers.push({
        id: r.id,
        name: r.name,
        xPct: Number(xPct.toFixed(1)),
        yPct: Number(yPct.toFixed(1)),
        distM,
        inFront,
        onScreen,
        edgeAngleDeg,
        isBoss: this.bossRivalIds.includes(r.id),
        hpPct: r.maxHp > 0 ? Math.max(0, Math.round((r.hp / r.maxHp) * 100)) : 0,
        locked: this.lockedTarget?.id === r.id,
      });
    }
    return markers;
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
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.releaseFlightPointerLock();

    this.audio.stopEngine();
    this.restoreFreeFlightWorldState();
    this.disposeTrail(this.leftTrail);
    this.disposeTrail(this.rightTrail);
    this.tractorBeam.dispose();
    this.scene.remove(this.tractorBeam.group);
    this.rivalTractorBeam.dispose();
    this.scene.remove(this.rivalTractorBeam.group);
    this.shipElectricShockArcs.dispose();
    this.scene.remove(this.shipElectricShockArcs.group);
    this.clearCombatFx();
    this.clearMissionObjects();
    this.clearGroup(this.worldGroup);
    this.clearGroup(this.cloudGroup);
    if (this.map9Rain) {
      this.scene.remove(this.map9Rain.group);
      disposeHeavyRainSystem(this.map9Rain);
      this.map9Rain = null;
    }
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
    this.turretBoltCoreGeo.dispose();
    this.turretBoltGlowGeo.dispose();
    this.turretBoltTailGeo.dispose();
    this.turretMuzzleRingGeo.dispose();
    this.playerBoltMat.dispose();
    this.enemyBoltMat.dispose();
    this.turretBoltCoreMat.dispose();
    this.turretBoltGlowMat.dispose();
    this.turretBoltTailMat.dispose();
    this.smokeTex.dispose();
    this.flameTex.dispose();
    this.emberTex.dispose();
    this.goldAuraTex.dispose();
    this.coinFarmFaceTex?.dispose();
    this.coinFarmBodyGeo?.dispose();
    this.coinFarmHaloGeo?.dispose();
    this.coinFarmRimMat?.dispose();
    this.coinFarmFaceMat?.dispose();
    this.coinFarmHaloMat?.dispose();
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
    this.targetRimMats.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
