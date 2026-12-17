import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { AIR_ASSETS } from './airAssets';
import { AirAudioEngine } from './airAudio';
import {
  MapDef,
  PlaneDef,
  PLANES,
} from './airCatalog';
import {
  applyIncomingDamage,
  ComputedCombatStats,
  RaceFinishInput,
} from './airEconomy';
import {
  AppLang,
  getEngineStrings,
  getLocalizedRivalCallsigns,
} from './airI18n';
import {
  AircraftRig,
  AircraftTextures,
  buildAircraftRig,
  buildPlaneFromDef,
} from './aircraftBuilder';
import {
  canEnemyFireForward,
  computeCombatIntensityProfile,
  computeFlightAgility,
  computeRivalRankRatios,
  computeRivalTargetSpeedKmh,
  evaluateObstacleInteraction,
  getBoostCombatDefense,
  getDynamicObstacleOffsets,
  getMapDifficultyProfile,
  getTrackSurpriseEvents,
  selectDistinctRivalModelIndices,
} from './obstaclePhysics';
import { buildRaceWorld, BuiltWorld, WorldTextures } from './worldBuilder';

export type AirEngineMode = 'hangar' | 'countdown' | 'playing' | 'paused' | 'finished';
export type CameraViewMode = 'first_person' | 'chase';

export interface AirHudSnapshot {
  mode: AirEngineMode;
  cameraView: CameraViewMode;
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
  eventBanner: string | null;
  eventTone: 'gold' | 'cyan' | 'rose';
}

export interface AirEngineCallbacks {
  onHudUpdate: (hud: AirHudSnapshot) => void;
  onRaceFinished: (result: RaceFinishInput) => void;
}

interface RivalUnit {
  id: number;
  rankIndex: number;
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
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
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

export class AirRaceEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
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

  // Shared FX geometries & materials
  private playerBoltGeo = new THREE.CylinderGeometry(0.11, 0.11, 4.2, 6);
  private enemyBoltGeo = new THREE.CylinderGeometry(0.24, 0.24, 6.8, 6);
  private playerBoltMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  private enemyBoltMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  private smokeGeo = new THREE.SphereGeometry(0.85, 7, 6);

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
  private missileCooldown = 0;
  private kills = 0;
  private ringsPassed = 0; // collected Flys coins
  private lockedTarget: RivalUnit | null = null;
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

  // Camera & Mouse Flight Controls
  private cameraView: CameraViewMode = 'chase';
  private mouseSteerActive = false;
  private mouseNormX = 0; // -1..1 right
  private mouseNormY = 0; // -1..1 up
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
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.4, 9500);

    // Mandatory studio environment reflection via RoomEnvironment (graceful on low-memory contexts)
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    } catch {
      // Non-fatal on constrained WebGL environments
    }

    // 3-point sunlight + atmospheric hemisphere + silhouette rim light
    this.sunLight = new THREE.DirectionalLight(0xffd59e, 2.5);
    this.sunLight.position.set(240, 380, 220);
    this.scene.add(this.sunLight);

    this.hemiLight = new THREE.HemisphereLight(0x8cc8f8, 0x334155, 1.15);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.05);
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
      themes: string[];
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
        themes: ['stratosphere'],
        url: AIR_ASSETS.skyOrbitalSpace,
        repeat: false,
        assign: (t) => {
          t.wrapS = THREE.RepeatWrapping;
          this.worldTextures.skyOrbital = t;
        },
      },
      {
        themes: ['stratosphere'],
        url: AIR_ASSETS.obsOrbitalCarbonGold,
        repeat: true,
        assign: (t) => {
          this.worldTextures.obsOrbital = t;
        },
      },
      {
        themes: ['neon_city', 'stratosphere', 'glacier', 'emerald_bay', 'canyon'],
        url: AIR_ASSETS.obsFuturisticGatePanel,
        repeat: true,
        assign: (t) => {
          this.worldTextures.obsFuturistic = t;
        },
      },
      {
        themes: ['canyon', 'sahara'],
        url: AIR_ASSETS.obsSolarBronzePanel,
        repeat: true,
        assign: (t) => {
          this.worldTextures.obsSolarBronze = t;
        },
      },
      {
        themes: ['storm_sea', 'emerald_bay', 'alpine'],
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
        themes: ['stratosphere'],
        url: AIR_ASSETS.texEarthOrbitWrap,
        repeat: false,
        assign: (t) => {
          this.worldTextures.earthOrbit = t;
        },
      },
      {
        themes: ['stratosphere'],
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
        themes: ['stratosphere', 'neon_city', 'city_night'],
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
    this.clearGroup(this.worldGroup);
    this.clearGroup(this.cloudGroup);
    const p = map.palette;
    this.scene.background = new THREE.Color(p.fogColor);
    this.scene.fog = new THREE.FogExp2(p.fogColor, p.fogDensity);
    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.world = buildRaceWorld(map, this.worldTextures, this.worldGroup, this.cloudGroup, this.lang);
  }

  private createTrailRibbon(colorHex: number): TrailRibbon {
    const positions = new Float32Array(TRAIL_SEGMENTS * 2 * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const indices: number[] = [];
    for (let i = 0; i < TRAIL_SEGMENTS - 1; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setIndex(indices);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.52,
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
    (t.mesh.material as THREE.Material).dispose();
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
      const w = width * (1 - i / TRAIL_SEGMENTS);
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
    this.syncCockpitMeshVisibility();
    this.scene.add(this.playerRig.root);

    this.leftTrail = this.createTrailRibbon(plane.trailColor);
    this.rightTrail = this.createTrailRibbon(plane.trailColor);
    this.trailsPrimed = false;
    this.audio.setAircraftProfile(plane.silhouette, plane.index);

    if (this.mode === 'hangar' && this.world) {
      this.updateHangarShowcasePose(0);
    }
  }

  private updateHangarShowcasePose(rawDt: number): void {
    const anchor = this.world.spline.getPointAt(0.06);
    anchor.y += 42;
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

      // Clean 3/4 hero studio camera framing the entire aircraft cleanly in open sky above the bottom dock!
      this.camera.position.set(anchor.x + 8.8, anchor.y + 2.6, anchor.z + 10.4);
      this.camera.lookAt(anchor.x, anchor.y - 1.35, anchor.z);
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
    const inCockpit = this.mode !== 'hangar' && this.cameraView === 'first_person';
    this.playerRig.canopyMesh.visible = !inCockpit;
    this.playerRig.cockpitFrame.visible = inCockpit;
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

  public toggleCameraView(): void {
    this.cameraView = this.cameraView === 'first_person' ? 'chase' : 'first_person';
    this.syncCockpitMeshVisibility();
    if (this.mode === 'playing' || this.mode === 'countdown') {
      this.snapFlightCamera();
      this.renderer.render(this.scene, this.camera);
      const t = getEngineStrings(this.lang);
      this.showBanner(
        this.cameraView === 'first_person' ? t.camCockpit : t.camChase,
        'cyan',
        1.1
      );
    }
    this.emitHud();
  }

  private spawnRivals(map: MapDef): void {
    for (const r of this.rivals) {
      this.scene.remove(r.rig.root);
    }
    this.rivals = [];

    // Spread rivals across 5 strictly distinct aircraft models calibrated to plane tier & map difficulty
    const effectiveTier = Math.max(map.index, this.planeDef.index);
    const rankRatios = computeRivalRankRatios(this.planeDef.index, map.index);
    const rivalModelIndices = selectDistinctRivalModelIndices(
      this.planeDef.index,
      map.index,
      PLANES.length
    );

    getLocalizedRivalCallsigns(this.lang).forEach((name, idx) => {
      const refPlane = PLANES[rivalModelIndices[idx]];
      const rig = buildAircraftRig(
        {
          silhouette: refPlane.silhouette,
          hullColor: refPlane.hullColor,
          secondaryColor: refPlane.secondaryColor,
          accentColor: refPlane.accentColor,
          canopyColor: refPlane.canopyColor,
          flameColor: refPlane.flameColor,
          missileCount: refPlane.hasMissiles ? 2 : 0,
        },
        this.aircraftTextures,
        this.isSoftwareGl
      );
      rig.root.scale.setScalar(1.18);
      this.scene.add(rig.root);

      const baseSpeedKmh = Math.round(
        Math.max(map.rivalBaseSpeedKmh * (0.98 - idx * 0.028), this.stats.topSpeedKmh * rankRatios[idx])
      );
      const maxHp = 85 + effectiveTier * 20;

      this.rivals.push({
        id: idx + 1,
        rankIndex: idx,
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
    for (const s of this.smokePuffs) this.fxGroup.remove(s.mesh);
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
    this.missileCooldown = 0;
    this.kills = 0;
    this.ringsPassed = 0;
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
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(this.mapDef.palette.fogColor);
      this.scene.fog.density = this.mapDef.palette.fogDensity;
    }
    this.scene.background = new THREE.Color(this.mapDef.palette.fogColor);

    const diffProfile = getMapDifficultyProfile(this.mapDef.index);
    this.enemyRocketCooldown =
      diffProfile.enemyRocketIntervalSec > 0 ? Math.max(6.0, diffProfile.enemyRocketIntervalSec * 0.68) : 999;
    this.incomingAlertTimer = 0;
    for (const g of this.world.gates) {
      g.passed = false;
      g.group.visible = true;
    }
    for (const o of this.world.obstacles) {
      o.spec.resolved = false;
    }
    for (const t of this.world.turrets) {
      t.cooldown = 0.45;
    }
    for (const ev of this.world.militaryBlastEvents) {
      ev.triggered = false;
    }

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
    this.renderer.render(this.scene, this.camera);

    this.audio.setAircraftProfile(this.planeDef.silhouette, this.planeDef.index);
    this.audio.startEngine();
    this.emitHud();
  }

  public setMode(mode: AirEngineMode): void {
    this.mode = mode;
    if (mode === 'hangar') {
      this.clearCombatFx();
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
    } else if (mode === 'paused' || mode === 'finished') {
      this.audio.stopEngine();
      this.keys.clear();
      this.boostLatched = false;
      this.boosting = false;
    } else {
      this.hangarPlatformGroup.visible = false;
      this.audio.startEngine();
    }
    this.syncCockpitMeshVisibility();
    this.emitHud();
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

    const lateralOffsets = launchCount >= 2 ? [-1.95, 1.95] : [0];

    for (let s = 0; s < launchCount; s++) {
      this.raceMissiles--;
      // Hide corresponding underwing missile mesh so wing rack visually empties!
      if (this.playerRig && this.playerRig.missileMeshes[this.raceMissiles]) {
        this.playerRig.missileMeshes[this.raceMissiles].visible = false;
      }

      const rocket = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 2.2, 8),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5, roughness: 0.3 })
      );
      body.rotation.x = Math.PI / 2;
      rocket.add(body);

      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(0.16, 0.55, 8),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e })
      );
      cone.rotation.x = -Math.PI / 2;
      cone.position.z = -1.35;
      rocket.add(cone);

      const plume = new THREE.Mesh(
        new THREE.ConeGeometry(0.24, 1.4, 8),
        new THREE.MeshBasicMaterial({ color: 0xff5a1f })
      );
      plume.rotation.x = Math.PI / 2;
      plume.position.z = 1.65;
      rocket.add(plume);

      if (this.playerRig) {
        this.playerRig.root.updateMatrixWorld(true);
        rocket.position.copy(this.playerRig.root.position);
        rocket.quaternion.copy(this.playerRig.root.quaternion);
      }

      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(rocket.quaternion).normalize();
      const rightVec = new THREE.Vector3(1, 0, 0).applyQuaternion(rocket.quaternion).normalize();
      rocket.position.addScaledVector(forward, 3.4);
      rocket.position.addScaledVector(rightVec, lateralOffsets[s]);
      this.fxGroup.add(rocket);

      const target = s === 0 ? primaryTarget : secondaryTarget;
      this.missiles.push({
        mesh: rocket,
        target,
        vel: forward.multiplyScalar(335),
        life: 4.2,
        smokeAccum: 0,
      });
    }

    if (launchCount >= 2) {
      this.showBanner(
        primaryTarget ? t.salvoTwinTarget(primaryTarget.name) : t.salvoTwin,
        'gold',
        1.2
      );
    } else {
      this.showBanner(
        primaryTarget ? t.salvoSingleTarget(primaryTarget.name) : t.salvoSingle,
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
    if (e.code === 'Tab') {
      e.preventDefault();
    }
    if (e.repeat) return;
    if (e.code === 'KeyV' || e.code === 'KeyC') {
      this.toggleCameraView();
      return;
    }
    if (this.mode !== 'playing') return;
    if (
      e.code === 'Space' ||
      e.code === 'ShiftLeft' ||
      e.code === 'ShiftRight' ||
      e.code === 'Tab'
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

  private handleResize(): void {
    const rect = this.container.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || window.innerWidth));
    const h = Math.max(1, Math.round(rect.height || window.innerHeight));
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    this.renderer.render(this.scene, this.camera);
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
    this.renderer.render(this.scene, this.camera);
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

    let extraRoll = this.bankRoll;
    if (this.barrelRollTimer > 0) {
      const p = 1 - this.barrelRollTimer / Math.max(0.15, this.barrelRollDuration);
      extraRoll += this.barrelRollDir * p * Math.PI * 2;
    }
    this.playerRig.root.rotateZ(-extraRoll);
    this.playerRig.root.rotateX(this.pitchAngle);
  }

  private animateAircraftParts(rig: AircraftRig | null, dt: number, speedNorm: number, boosting: boolean): void {
    if (!rig) return;
    const propSpin = this.mode === 'hangar' ? 2.4 : 28 + speedNorm * 24;
    for (const prop of rig.propellers) {
      prop.rotation.z += dt * propSpin;
    }
    const flicker = 0.85 + Math.sin(this.hangarClock * 42) * 0.18;
    const lenScale = (boosting ? 1.75 : 0.72 + speedNorm * 0.42) * flicker;
    for (const flame of rig.afterburners) {
      flame.scale.set(boosting ? 1.2 : 0.9, lenScale, boosting ? 1.2 : 0.9);
    }
  }

  private spawnExplosion(pos: THREE.Vector3, huge: boolean): void {
    const group = new THREE.Group();
    group.position.copy(pos);

    const fireball = new THREE.Mesh(
      new THREE.SphereGeometry(huge ? 3.8 : 2.2, 12, 10),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    group.add(fireball);

    const shockRing = new THREE.Mesh(
      new THREE.TorusGeometry(huge ? 3.2 : 1.8, 0.45, 8, 22),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    shockRing.lookAt(this.camera.position);
    group.add(shockRing);

    const shards: { mesh: THREE.Mesh; vel: THREE.Vector3 }[] = [];
    const shardGeo = new THREE.BoxGeometry(0.65, 0.35, 1.1);
    const shardMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.7, roughness: 0.4 });
    const count = huge ? 12 : 6;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(shardGeo, shardMat);
      group.add(m);
      shards.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 44,
          (Math.random() - 0.2) * 34,
          (Math.random() - 0.5) * 44
        ),
      });
    }

    this.fxGroup.add(group);
    this.explosions.push({ group, fireball, shockRing, shards, age: 0, maxAge: huge ? 1.25 : 0.65 });
  }

  private spawnSmokePuff(pos: THREE.Vector3, dark: boolean): void {
    if (this.smokePuffs.length > 70) return;
    const mat = new THREE.MeshBasicMaterial({
      color: dark ? 0x1f2937 : 0xe2e8f0,
      transparent: true,
      opacity: dark ? 0.72 : 0.45,
      depthWrite: false,
    });
    const m = new THREE.Mesh(this.smokeGeo, mat);
    m.position.copy(pos);
    this.fxGroup.add(m);
    this.smokePuffs.push({
      mesh: m,
      vel: new THREE.Vector3((Math.random() - 0.5) * 4, 3 + Math.random() * 4, (Math.random() - 0.5) * 4),
      age: 0,
      maxAge: dark ? 1.1 : 0.65,
    });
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
    if (rival.hp <= 0) {
      rival.state = 'crashing';
      rival.crashTimer = 4.2;
      rival.crashVel.set((Math.random() - 0.5) * 28, -22, -45);
      rival.crashSpin.set(2.4, 1.2, (Math.random() > 0.5 ? 1 : -1) * 5.8);
      this.kills++;

      const pos = rival.rig.root.position;
      this.spawnExplosion(pos, true);
      this.audio.playExplosion(fromMissile);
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

  private update(rawDt: number): void {
    this.hangarClock += rawDt;
    if (this.eventBannerTimer > 0) {
      this.eventBannerTimer -= rawDt;
      if (this.eventBannerTimer <= 0) this.eventBanner = null;
    }
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= rawDt;
      if (this.hitFlashTimer <= 0) this.hitFlash = 'none';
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

    // Spin 3D Flys Coin medallions + animate dynamic sky obstacles & spinning turbine/harvester rotors
    for (const g of this.world.gates) {
      if (!g.passed) {
        g.innerMesh.rotation.y += dt * 2.5;
      }
    }
    for (const obs of this.world.obstacles) {
      if (obs.spec.spinSpeed) {
        for (const pivot of obs.spinPivots) {
          pivot.rotation.z += dt * obs.spec.spinSpeed;
        }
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

    // =========================================================================
    // MODE 1: LIVE 3D HANGAR SHOWCASE (100% IDENTICAL AIRCRAFT PREVIEW!)
    // =========================================================================
    if (this.mode === 'hangar') {
      this.updateHangarShowcasePose(rawDt);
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
      this.animateAircraftParts(this.playerRig, rawDt, 0.85, false);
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
      this.nitroPct = Math.max(0, this.nitroPct - 35 * dt);
      if (this.nitroPct <= 0.5) {
        this.nitroPct = 0;
        this.boostLatched = false;
        this.boosting = false;
      }
    } else {
      this.boosting = false;
      this.nitroPct = Math.min(100, this.nitroPct + 9.5 * dt);
    }

    // 2. Speed & Skill Flow Bonus (clean obstacle passes & coin pickups reward pace WITHOUT breaking AI competition!)
    this.flowBonusKmh = Math.max(0, this.flowBonusKmh - 6.0 * dt);
    const targetSpeed = this.boosting
      ? this.stats.boostSpeedKmh + Math.min(14, this.flowBonusKmh * 0.3)
      : this.stats.topSpeedKmh + this.flowBonusKmh;
    this.speedKmh = THREE.MathUtils.damp(this.speedKmh, targetSpeed, 2.8, dt);

    const agility = computeFlightAgility(this.planeDef.index, this.stats.handling);
    const latSpeed = agility.lateralSpeed;
    const vertSpeed = agility.verticalSpeed;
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
      this.velX = THREE.MathUtils.damp(this.velX, desiredVelX, agility.responseDamping, dt);
      this.velY = THREE.MathUtils.damp(this.velY, desiredVelY, agility.responseDamping, dt);
      visualRollInput = THREE.MathUtils.clamp(this.velX / (latSpeed * 0.62), -1, 1);
      visualPitchInput = THREE.MathUtils.clamp(this.velY / (vertSpeed * 0.6), -1, 1);
    } else {
      const inputX = THREE.MathUtils.clamp(steerRight + this.touchSteer.x, -1, 1);
      const inputY = THREE.MathUtils.clamp(steerUp + this.touchSteer.y, -1, 1);
      this.velX = THREE.MathUtils.damp(this.velX, inputX * latSpeed, agility.responseDamping, dt);
      this.velY = THREE.MathUtils.damp(this.velY, inputY * vertSpeed, agility.responseDamping, dt);
      visualRollInput = inputX;
      visualPitchInput = inputY;
    }

    // Unexpected mid-flight wind gusts, thermal updrafts & storm turbulence moments!
    for (const ev of getTrackSurpriseEvents(this.mapDef.index, this.lang)) {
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

    this.bankRoll = THREE.MathUtils.damp(this.bankRoll, visualRollInput * agility.maxBankRad, 13.0, dt);
    this.pitchAngle = THREE.MathUtils.damp(this.pitchAngle, visualPitchInput * agility.maxPitchRad, 13.0, dt);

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
    this.animateAircraftParts(this.playerRig, dt, this.speedKmh / 450, this.boosting);

    // Keep sky dome & ambient weather centered around player
    if (this.playerRig) {
      this.world.skyMesh.position.copy(this.playerRig.root.position);
      if (this.world.ambientParticles) {
        this.world.ambientParticles.position.copy(this.playerRig.root.position);
      }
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

    // 4. Missile Target Lock (Zero autocannon — missiles only on planes 3..10!)
    const prevLockId = this.lockedTarget?.id ?? null;
    const lockRes = this.findBestLockTarget();
    const canLock = this.stats.hasMissiles || this.raceMissiles > 0;
    this.lockedTarget = canLock ? lockRes.rival : null;
    this.lockedDistM = canLock ? lockRes.distM : 0;
    if (this.lockedTarget && this.lockedTarget.id !== prevLockId) {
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

    // 6. Update Rivals, AA Defense Turrets, Enemy Missiles, Projectiles & Explosions
    this.updateRivals(dt, false);
    this.updateTurrets(dt);
    this.updateCombatProjectiles(dt);
    this.updateExplosionsAndSmoke(dt);

    // 7. Dynamic Camera (with subtle slow-mo focus pull on missile takedowns!)
    const targetFov = this.slowMoTimer > 0 ? 50 : this.boosting ? 65 : 58;
    this.updateChaseCamera(rawDt, targetFov);
    this.audio.updateEngine(this.speedKmh / 420, this.boosting, this.slowMoTimer > 0);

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
            const maxInFlight = Math.max(3, this.stats.missileCarryCap);
            if (this.raceMissiles < maxInFlight) {
              this.raceMissiles++;
              if (this.playerRig && this.playerRig.missileMeshes[this.raceMissiles - 1]) {
                this.playerRig.missileMeshes[this.raceMissiles - 1].visible = true;
              }
            }
            this.nitroPct = Math.min(100, this.nitroPct + 12);
            this.audio.playTargetLock();
            this.audio.playRingPass();
            this.showBanner(getEngineStrings(this.lang).missilePickup, 'rose', 1.15);
            this.emitHud();
          } else {
            this.ringsPassed++;
            this.nitroPct = Math.min(100, this.nitroPct + 10);
            this.flowBonusKmh = Math.min(36, this.flowBonusKmh + 9);
            this.speedKmh = Math.min(this.stats.boostSpeedKmh + 14, this.speedKmh + 16);
            this.audio.playRingPass();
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
      const res = evaluateObstacleInteraction(
        this.playerT,
        this.prevPlayerT,
        this.offsetX,
        this.offsetY,
        obs.spec,
        this.elapsedSec
      );
      if (res.outcome === 'none') continue;

      obs.spec.resolved = true;

      if (res.outcome === 'clean_pass') {
        this.nitroPct = Math.min(100, this.nitroPct + 12);
        this.flowBonusKmh = Math.min(36, this.flowBonusKmh + 12);
        this.speedKmh = Math.min(this.stats.boostSpeedKmh + 16, this.speedKmh + 20);
        this.audio.playRingPass();
        this.showBanner(t.cleanPass, 'cyan', 1.15);
        this.emitHud();
      } else if (res.outcome === 'near_miss') {
        this.nitroPct = Math.min(100, this.nitroPct + 8);
        this.flowBonusKmh = Math.min(36, this.flowBonusKmh + 6);
        this.showBanner(t.nearMiss, 'cyan', 0.95);
        this.emitHud();
      } else if (res.outcome === 'hit' && (obs.spec.lethal || this.obstacleHitCooldown <= 0)) {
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
        this.obstacleHitCooldown = 1.05;
        this.offsetX = THREE.MathUtils.clamp(this.offsetX + res.pushX * 0.45, -37, 37);
        this.offsetY = THREE.MathUtils.clamp(this.offsetY + res.pushY * 0.35, -17, 23);
        this.velX += res.pushX * 1.4;
        this.velY += res.pushY;
        this.flowBonusKmh *= 0.35;
        this.speedKmh = Math.max(240, this.speedKmh * 0.78);

        const dmgRes = applyIncomingDamage(this.armor, this.hp, res.damage);
        this.armor = dmgRes.nextArmor;
        this.hp = dmgRes.nextHp;
        this.hitFlash = dmgRes.armorLost > 0 ? 'armor' : 'hull';
        this.hitFlashTimer = 0.28;
        this.cameraTrauma = Math.min(1, this.cameraTrauma + 0.65);
        this.audio.playArmorHit(dmgRes.nextArmor > 0);
        this.spawnExplosion(this.playerRig.root.position, false);
        this.showBanner(t.obstacleHit, 'rose', 1.25);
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
        const profile = getMapDifficultyProfile(this.mapDef.index);
        const combat = computeCombatIntensityProfile(this.planeDef.index, this.mapDef.index);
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
      this.animateAircraftParts(r.rig, dt, targetKmh / 440, r.boosting);
    }

    // Telegraphed Enemy Homing Missile Attacks (Maps 1..10): chasing rivals OR forward AA defense turrets lock on!
    if (!freezeAtStart && pPos && this.mode === 'playing' && this.elapsedSec >= 9.0 && this.playerT >= 0.14) {
      const profile = getMapDifficultyProfile(this.mapDef.index);
      const combat = computeCombatIntensityProfile(this.planeDef.index, this.mapDef.index);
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
    const profile = getMapDifficultyProfile(this.mapDef.index);
    const combat = computeCombatIntensityProfile(this.planeDef.index, this.mapDef.index);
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

  private applyPlayerCombatHit(rawDamage: number, pPos: THREE.Vector3, heavy: boolean): boolean {
    const prevArmor = this.armor;
    const isManeuvering = Math.hypot(this.velX, this.velY) >= 16 || this.barrelRollTimer > 0;
    const defense = getBoostCombatDefense(this.boosting, this.speedKmh, isManeuvering);
    const effectiveDamage = rawDamage * defense.damageMultiplier;
    const res = applyIncomingDamage(this.armor, this.hp, effectiveDamage);
    this.armor = res.nextArmor;
    this.hp = res.nextHp;
    this.hitFlash = res.armorLost > 0 ? 'armor' : 'hull';
    this.hitFlashTimer = heavy ? 0.34 : 0.24;
    this.cameraTrauma = Math.min(1, this.cameraTrauma + (heavy ? 0.6 : 0.36));
    this.audio.playArmorHit(res.nextArmor > 0);
    if (heavy) {
      this.spawnExplosion(pPos, false);
    }

    const t = getEngineStrings(this.lang);
    if (prevArmor > 0 && res.nextArmor === 0) {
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
      this.audio.playExplosion(true);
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
          if (this.applyPlayerCombatHit(b.damage, pPos, false)) {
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
          if (this.applyPlayerCombatHit(em.damage, pPos, true)) {
            return;
          }
        }
      }

      if (remove) {
        this.fxGroup.remove(em.mesh);
        this.enemyMissiles.splice(i, 1);
      }
    }

    // 2. Update Homing Missiles (tracks rivals actively + leaves white smoke trail!)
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
      e.fireball.scale.setScalar(1 + p * 3.8);
      (e.fireball.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p);
      e.shockRing.scale.setScalar(1 + p * 6.5);
      (e.shockRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - p) * 0.85);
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
      s.mesh.scale.setScalar(1 + p * 2.6);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, (1 - p) * 0.55);
      if (s.age >= s.maxAge) {
        this.fxGroup.remove(s.mesh);
        (s.mesh.material as THREE.Material).dispose();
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

    if (this.cameraView === 'first_person') {
      this.playerRig.cockpitAnchor.getWorldPosition(_v1);
      this.camera.position.copy(_v1);
      this.camera.quaternion.copy(this.playerRig.root.quaternion);
      this.cameraFov = 74;
    } else {
      // Original close-up heroic over-the-tail chase camera framing
      const isPortrait = this.camera.aspect < 0.9;
      const followDist = isPortrait ? 11.4 : 8.6;
      const camUp = isPortrait ? 3.2 : 2.55;
      _v1.copy(pPos).addScaledVector(_tangent, -followDist).addScaledVector(_up, camUp);
      this.camera.position.copy(_v1);
      _v2.copy(pPos).addScaledVector(_tangent, 24).addScaledVector(_up, 0.9);
      this.camera.lookAt(_v2);
      this.cameraFov = isPortrait ? 64 : 58;
    }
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

    if (this.cameraView === 'first_person') {
      // Optional cockpit view toggled via [V]
      this.playerRig.cockpitAnchor.getWorldPosition(_v1);
      this.camera.position.copy(_v1);
      this.camera.quaternion.copy(this.playerRig.root.quaternion);

      if (this.cameraTrauma > 0.01) {
        const sh = this.cameraTrauma * this.cameraTrauma * 0.25;
        this.camera.position.x += (Math.random() - 0.5) * sh;
        this.camera.position.y += (Math.random() - 0.5) * sh;
      }

      const cockpitFov = this.slowMoTimer > 0 ? 58 : this.boosting ? 84 : 74;
      this.cameraFov = THREE.MathUtils.damp(this.cameraFov, cockpitFov, 7.5, dt);
      if (Math.abs(this.camera.fov - this.cameraFov) > 0.05) {
        this.camera.fov = this.cameraFov;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    // DEFAULT: ORIGINAL CLOSE-UP HEROIC OVER-THE-TAIL CHASE CAM
    const isPortrait = this.camera.aspect < 0.9;
    const baseDist = isPortrait ? 11.4 : 8.6;
    const followDist = this.boosting ? baseDist + 1.05 : baseDist;
    const camUp = isPortrait ? 3.2 : 2.55;
    _v1
      .copy(pPos)
      .addScaledVector(_tangent, -followDist)
      .addScaledVector(_up, camUp)
      .addScaledVector(_right, -this.bankRoll * 1.15);

    const k = 1 - Math.exp(-13.0 * dt);
    this.camera.position.lerp(_v1, k);

    if (this.cameraTrauma > 0.01) {
      const sh = this.cameraTrauma * this.cameraTrauma * 0.55;
      this.camera.position.x += (Math.random() - 0.5) * sh;
      this.camera.position.y += (Math.random() - 0.5) * sh;
    }

    _v2.copy(pPos).addScaledVector(_tangent, 24).addScaledVector(_up, 0.9);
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
    this.mode = 'finished';
    this.audio.stopEngine();
    const placement = survived && reachedFinish ? this.computePlacement() : 6;
    this.audio.playFinishFanfare(survived && reachedFinish && placement <= 3);
    this.emitHud();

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
      ammoUsed: 0,
      missilesUsed: Math.max(0, this.startMissiles - this.raceMissiles),
    });
  }

  public emitHud(): void {
    const progressPct = Math.min(100, Math.max(0, Math.round((this.playerT / 0.992) * 100)));
    const distToFinishKm = Number(
      (((1 - Math.min(1, this.playerT / 0.992)) * this.mapDef.courseLengthMeters) / 1000).toFixed(1)
    );
    this.callbacks.onHudUpdate({
      mode: this.mode,
      cameraView: this.cameraView,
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
      lockedTargetName: this.lockedTarget ? this.lockedTarget.name : null,
      lockedTargetDistM: this.lockedDistM,
      placement: this.computePlacement(),
      totalRacers: this.rivals.length + 1,
      kills: this.kills,
      ringsPassed: this.ringsPassed,
      coinsCollected: this.ringsPassed,
      coinFlys: this.ringsPassed * 10,
      elapsedSec: this.elapsedSec,
      progressPct,
      distToFinishKm,
      slowMoActive: this.slowMoTimer > 0,
      hitFlash: this.hitFlash,
      incomingAlert: this.incomingAlertTimer > 0 || this.enemyMissiles.some((m) => !m.evaded),
      sunGlare: Number(this.sunGlare.toFixed(2)),
      underwaterMode: this.underwaterMode,
      eventBanner: this.eventBanner,
      eventTone: this.eventTone,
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
    this.clearCombatFx();
    this.clearGroup(this.worldGroup);
    this.clearGroup(this.cloudGroup);
    this.clearGroup(this.hangarPlatformGroup);
    this.playerBoltGeo.dispose();
    this.enemyBoltGeo.dispose();
    this.playerBoltMat.dispose();
    this.enemyBoltMat.dispose();
    this.smokeGeo.dispose();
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
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
