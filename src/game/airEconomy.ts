import {
  FLYS_STORE_PACKS,
  getMapById,
  getPlaneById,
  MapId,
  MAPS,
  PLANES,
  PlaneId,
} from './airCatalog';
import { AppLang, detectDefaultLang } from './airI18n';
import { ALIEN_CREATURES, ATLAS_MILESTONES, getAlienById } from './alienAtlas';
import { CargoMedal, getCargoMissionByMapId } from './cargoCatalog';
import { evaluateCargoDelivery, pickBetterMedal } from './cargoHeistLogic';
import { setCrazyGamesDataItem } from './crazyGamesSdk';
import {
  AD_CAPSULE_COOLDOWN_MS,
  CardDropItem,
  CardRarity,
  COLLECTIBLE_CARDS,
  computeModuleBonuses,
  getCollectibleCardById,
  getRequiredStarsForPlane,
  getShipStarProgress,
  MAX_EQUIPPED_MODULES,
  ModuleCombatBonuses,
  rollCardDrops,
} from './cardSystem';
import {
  computeRiskRunCrashOutcome,
  evaluateMissionContractStars,
  GameMode,
  getCoinFarmConfigByMapId,
  getMissionContractByMapId,
  getRiskRunWaveConfig,
} from './missionModes';

export const SAVE_KEY = 'sky_afterburner_v2_flys';
export const MAX_ARMOR_LEVEL = 5;
export const MAX_AMMO_CAP = 1500;
export const MAX_MISSILE_STOCK = 4;
export const AMMO_PACK_QTY = 150;
export const AMMO_PACK_COST_FLYS = 65;
export const MISSILE_PACK_QTY = 1;
export const MISSILE_PACK_COST_FLYS = 115;
export const KILL_BONUS_FLYS = 45;
export const FLYS_PER_COIN = 10;
export const MAX_MAP_MISSILE_PICKUPS = 4;
export const MIDGAME_AD_MIN_INTERVAL_MS = 150_000; // >= 2.5 minutes between forced midgame ads
export const EMERGENCY_REVIVE_MIN_PROGRESS_PCT = 0;
export const FREE_MAP_IDS: MapId[] = MAPS.filter((m) => m.isFree).map((m) => m.id);
export const FREE_PLANE_IDS: PlaneId[] = PLANES.filter((p) => p.isFree).map((p) => p.id);

/**
 * Progression active: starts with 3 starter spacecraft (#1 Vega, #2 Orion, #3 Kestrel)
 * and League I (Maps 1-3) unlocked. Maps 4..10 unlock by League Stars ★ / completions,
 * and Ships #4..#10 unlock strictly along the skill-based Star Road (3..26★ — zero ad abuse!).
 */
export const UNLOCK_ALL_FOR_TESTING = false;
/** Temporary test flag: kept false so maps 4-10 follow league progression. */
export const UNLOCK_ALL_MAPS_FOR_TESTING = false;

export const ARMOR_BAR_COST_FLYS = 170;
export const FULL_ARMOR_COST_FLYS = ARMOR_BAR_COST_FLYS * MAX_ARMOR_LEVEL; // 850 Flys (5 bars × 170)

export function computeMapMissilePickupCount(
  courseLengthMeters: number,
  difficultyTier: number
): number {
  if (difficultyTier <= 2 || courseLengthMeters < 9000) return 2;
  if (difficultyTier <= 4 || courseLengthMeters < 18000) return 3;
  if (difficultyTier <= 6 || courseLengthMeters < 23000) return 4;
  return MAX_MAP_MISSILE_PICKUPS;
}

export function tryCollectTrackMissile(
  currentMissiles: number,
  carryCap: number
): { collected: boolean; nextMissiles: number } {
  const cap = Math.max(0, Math.floor(carryCap));
  const cur = Math.max(0, Math.floor(currentMissiles));
  if (cap <= 0 || cur >= cap) {
    return { collected: false, nextMissiles: cur };
  }
  return { collected: true, nextMissiles: Math.min(cap, cur + 1) };
}

export interface PilotSave {
  flys: number;
  ownedPlanes: PlaneId[];
  ownedMaps: MapId[];
  selectedPlaneId: PlaneId;
  selectedMapId: MapId;
  selectedMode: GameMode;
  ammo: number;
  missileStock: number;
  armorLevels: Partial<Record<PlaneId, number>>; // 0..5 per plane
  currentArmor?: Partial<Record<PlaneId, number>>; // consumable remaining armor per plane (0..maxArmor)
  missileRackBonus: Partial<Record<PlaneId, number>>;
  mapWins: Partial<Record<MapId, number>>;
  completedMissions: Partial<Record<MapId, boolean>>;
  mapStars: Partial<Record<MapId, 1 | 2 | 3>>;
  mapMedals?: Partial<Record<MapId, CargoMedal>>;
  // 50-Card Holographic Blueprint & Tactical Module system
  collectedCards: string[];
  synthesisShards: number;
  equippedModules: string[]; // up to 2 module card IDs
  adCapsuleNextAtMs: number;
  riskRunBestWave: number;
  lastRewardedAdAtMs: number;
  // Galactic Atlas compatibility
  unlockedAliens?: string[];
  scannedAliens?: string[];
  equippedLivery?: string | null;
  equippedTrail?: string | null;
  equippedEmblem?: string | null;
  bestTimesSec: Partial<Record<MapId, number>>;
  totalKills: number;
  racesCompleted: number;
  adPackProgress: Partial<Record<string, number>>;
  missionBriefingSeen?: Partial<Record<MapId, number>>;
  lastCoinFarmAtMs?: number;
  lastCoinFarmMapId?: MapId;
  muted: boolean;
  musicMuted: boolean;
  lang: AppLang;
}

/** Global Coin Farm cooldown: strictly 1 Coin Farm run per 24 hours across ALL 10 maps. */
export const COIN_FARM_COOLDOWN_MS = 24 * 60 * 60 * 1000;

export function getCoinFarmCooldownRemainingMs(save: PilotSave, nowMs = Date.now()): number {
  const last = save.lastCoinFarmAtMs ?? 0;
  if (!Number.isFinite(last) || last <= 0) return 0;
  // Guard against clock skew moving into the future
  if (last > nowMs) return COIN_FARM_COOLDOWN_MS;
  return Math.max(0, last + COIN_FARM_COOLDOWN_MS - nowMs);
}

export function canStartCoinFarm(save: PilotSave, nowMs = Date.now()): boolean {
  return getCoinFarmCooldownRemainingMs(save, nowMs) === 0;
}

export function formatCoinFarmCooldown(remainingMs: number, lang: AppLang): string {
  const totalMin = Math.max(1, Math.ceil(Math.max(0, remainingMs) / 60000));
  const hours = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hours > 0) {
    return lang === 'en' ? `${hours}h ${mins}m` : `${hours} ч ${mins} мин`;
  }
  return lang === 'en' ? `${mins}m` : `${mins} мин`;
}

export const MISSION_BRIEFING_MAX_SHOWS = 3;

export function shouldShowMissionBriefing(
  save: PilotSave,
  mapId: MapId,
  gameMode: GameMode
): boolean {
  if (gameMode !== 'missions') return false;
  const seen = Math.max(0, Math.floor(save.missionBriefingSeen?.[mapId] ?? 0));
  return seen < MISSION_BRIEFING_MAX_SHOWS;
}

export function recordMissionBriefingSeen(save: PilotSave, mapId: MapId): PilotSave {
  const prev = Math.max(0, Math.floor(save.missionBriefingSeen?.[mapId] ?? 0));
  const nextCount = Math.min(MISSION_BRIEFING_MAX_SHOWS, prev + 1);
  return {
    ...save,
    missionBriefingSeen: {
      ...(save.missionBriefingSeen ?? {}),
      [mapId]: nextCount,
    },
  };
}

export interface ComputedCombatStats {
  topSpeedKmh: number;
  boostSpeedKmh: number;
  handling: number;
  fireRatePerSec: number;
  bulletDamage: number;
  hasMissiles: boolean;
  salvoSize: 0 | 1 | 2;
  missileCarryCap: number;
  maxArmor: number;
  maxHp: number;
  armorLevel: number;
  moduleBonuses: ModuleCombatBonuses;
}

export interface DamageResult {
  nextArmor: number;
  nextHp: number;
  armorLost: number;
  hpLost: number;
  destroyed: boolean;
}

export interface RaceFinishInput {
  mapId: MapId;
  planeId: PlaneId;
  gameMode?: GameMode;
  placement: number; // 1..6
  finishTimeSec: number;
  survived: boolean;
  reachedFinish: boolean;
  kills: number;
  ringsPassed: number;
  coinsCollected?: number;
  encounterFlys?: number;
  stuntsPassed?: number;
  nearMisses?: number;
  barrelRolls?: number;
  finalArmorPct?: number;
  remainingArmor?: number;
  finalHpPct?: number;
  boostTimeSec?: number;
  obstacleHits?: number;
  missilesCollected?: number;
  ammoUsed: number;
  missilesUsed: number;
  /** Authoritative remaining purchased hangar missiles after the sortie (zero double-deduction with live spend) */
  remainingPurchasedMissiles?: number;
  progressPct?: number;
  // Cargo Heist & Alien Scan fields
  cargoDelivered?: boolean;
  cargoIntegrity?: number;
  stealsSuffered?: number;
  alienScannedId?: string | null;
  // 10 Distinct Missions + Holo-Capsules + Risk Run telemetry
  cardsCollectedInFlight?: number;
  generatorsDestroyed?: number;
  coresCollected?: number;
  reactorRemainingSec?: number;
  bossDefeated?: boolean;
  bossDamageDealt?: number;
  bossArmorBrokenCount?: number;
  laserGatesCleared?: number;
  markedTargetsDestroyed?: number;
  missionFlysCollected?: number;
  riskRunWave?: number;
  riskRunCashedOut?: boolean;
  riskRunAccumulatedFlys?: number;
  riskRunAccumulatedCards?: number;
  riskRunRescuedByAd?: boolean;
  /** Exact Flys harvested during timed Coin Farm mode (capped per map in COIN_FARM_CONFIGS) */
  coinFarmEarnedFlys?: number;
  /** True during a 1-video Test Drive trial flight: never skips missions or awards stars/unlocks! */
  isTestDrive?: boolean;
  /** Optional timestamp override for deterministic unit testing */
  nowMs?: number;
}

export interface MissionEvaluation {
  completed: boolean;
  current: number;
  target: number;
}

export interface RacePayout {
  podiumFlys: number;
  finishFlys: number;
  killFlys: number;
  coinFlys: number;
  ringFlys: number;
  missionBonusFlys: number;
  starBonusFlys: number;
  moduleBonusFlys: number;
  missionCompleted: boolean;
  missionNewlyCompleted: boolean;
  missionCurrent: number;
  missionTarget: number;
  stars: 0 | 1 | 2 | 3;
  prevBestStars: 0 | 1 | 2 | 3;
  newlyUnlockedMapId: MapId | null;
  newlyUnlockedPlaneIds: PlaneId[];
  cardDrops: CardDropItem[];
  shardsGained: number;
  totalFlys: number;
  isNewRecord: boolean;
  // Cargo Heist & Atlas additions
  cargoMedal?: CargoMedal;
  cargoCreditsBonus?: number;
  secretObjectiveCompleted?: boolean;
  newlyUnlockedAlienId?: string | null;
  // Risk Run & Emergency Revive helpers
  gameMode: GameMode;
  riskRunWave?: number;
  riskRunCashedOut?: boolean;
  riskRunLostFlys?: number;
  riskRunLostCards?: number;
  canEmergencyRevive?: boolean;
  canRescueRiskHaul?: boolean;
}

export function createDefaultSave(): PilotSave {
  return {
    flys: 260,
    ownedPlanes: UNLOCK_ALL_FOR_TESTING ? PLANES.map((p) => p.id) : [...FREE_PLANE_IDS],
    ownedMaps: UNLOCK_ALL_FOR_TESTING ? MAPS.map((m) => m.id) : [...FREE_MAP_IDS],
    selectedPlaneId: 'strizh_1',
    selectedMapId: 'canyon',
    selectedMode: 'missions',
    ammo: 999,
    missileStock: 1,
    armorLevels: {},
    currentArmor: {},
    missileRackBonus: {},
    mapWins: {},
    completedMissions: {},
    mapStars: {},
    mapMedals: {},
    collectedCards: [],
    synthesisShards: 0,
    equippedModules: [],
    adCapsuleNextAtMs: 0,
    riskRunBestWave: 0,
    lastRewardedAdAtMs: 0,
    unlockedAliens: ['alien_01_lumen_moth'],
    scannedAliens: [],
    equippedLivery: null,
    equippedTrail: null,
    equippedEmblem: null,
    bestTimesSec: {},
    totalKills: 0,
    racesCompleted: 0,
    adPackProgress: {},
    muted: false,
    musicMuted: false,
    lang: detectDefaultLang(),
  };
}

export function loadPilotSave(): PilotSave {
  const def = createDefaultSave();
  if (typeof window === 'undefined') return def;
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<PilotSave> | null;
    if (!parsed || typeof parsed !== 'object') return def;

    const completedMissions: Partial<Record<MapId, boolean>> = {};
    if (
      parsed.completedMissions &&
      typeof parsed.completedMissions === 'object' &&
      !Array.isArray(parsed.completedMissions)
    ) {
      for (const m of MAPS) {
        if ((parsed.completedMissions as Record<string, unknown>)[m.id] === true) {
          completedMissions[m.id] = true;
        }
      }
    }

    const mapStars: Partial<Record<MapId, 1 | 2 | 3>> = {};
    if (parsed.mapStars && typeof parsed.mapStars === 'object' && !Array.isArray(parsed.mapStars)) {
      for (const m of MAPS) {
        const s = (parsed.mapStars as Record<string, unknown>)[m.id];
        if (s === 1 || s === 2 || s === 3) {
          mapStars[m.id] = s;
          completedMissions[m.id] = true;
        }
      }
    }
    for (const m of MAPS) {
      if (completedMissions[m.id] && !mapStars[m.id]) {
        mapStars[m.id] = 1;
      }
    }

    const validCardIds = new Set(COLLECTIBLE_CARDS.map((c) => c.id));
    const migrateLegacyCardId = (cid: string) =>
      cid === 'mod_stealth_jammer' ? 'mod_nano_repair' : cid;
    const collectedCardSet = new Set<string>(def.collectedCards);
    if (Array.isArray(parsed.collectedCards)) {
      for (const cid of parsed.collectedCards) {
        if (typeof cid === 'string') {
          const mapped = migrateLegacyCardId(cid);
          if (validCardIds.has(mapped)) {
            collectedCardSet.add(mapped);
          }
        }
      }
    }
    const collectedCards = Array.from(collectedCardSet);

    const equippedModules: string[] = [];
    if (Array.isArray(parsed.equippedModules)) {
      for (const mid of parsed.equippedModules) {
        const mapped = typeof mid === 'string' ? migrateLegacyCardId(mid) : '';
        const card = mapped ? getCollectibleCardById(mapped) : undefined;
        if (
          card &&
          card.kind === 'module' &&
          collectedCardSet.has(card.id) &&
          !equippedModules.includes(card.id)
        ) {
          equippedModules.push(card.id);
          if (equippedModules.length >= MAX_EQUIPPED_MODULES) break;
        }
      }
    }

    const totalLoadedStars = Object.values(mapStars).reduce<number>((acc, s) => acc + (s ?? 0), 0);
    const completedCount = Object.values(completedMissions).filter(Boolean).length;

    const owned = new Set<PlaneId>(
      UNLOCK_ALL_FOR_TESTING ? PLANES.map((p) => p.id) : FREE_PLANE_IDS
    );
    for (const p of PLANES) {
      if (!p.isFree && totalLoadedStars >= getRequiredStarsForPlane(p.id)) {
        owned.add(p.id);
      }
    }
    if (Array.isArray(parsed.ownedPlanes)) {
      for (const id of parsed.ownedPlanes) {
        if (PLANES.some((p) => p.id === id) && totalLoadedStars >= getRequiredStarsForPlane(id as PlaneId)) {
          owned.add(id as PlaneId);
        }
      }
    }

    const ownedMaps = new Set<MapId>(
      UNLOCK_ALL_FOR_TESTING ? MAPS.map((m) => m.id) : FREE_MAP_IDS
    );
    for (let i = 0; i < MAPS.length; i++) {
      const m = MAPS[i];
      const prev = i > 0 ? MAPS[i - 1] : null;
      const reqStars = getRequiredStarsForMapLeague(m.index);
      const reqMissions = getRequiredMissionsForMapLeague(m.index);
      const isLeagueBoundary = m.index === 4 || m.index === 7 || m.index === 10;
      if (
        m.isFree ||
        completedMissions[m.id] ||
        (!isLeagueBoundary && prev && completedMissions[prev.id]) ||
        totalLoadedStars >= reqStars ||
        completedCount >= reqMissions
      ) {
        ownedMaps.add(m.id);
      }
    }

    const selPlane =
      parsed.selectedPlaneId && owned.has(parsed.selectedPlaneId as PlaneId)
        ? (parsed.selectedPlaneId as PlaneId)
        : def.selectedPlaneId;
    const selMap =
      parsed.selectedMapId && ownedMaps.has(parsed.selectedMapId as MapId)
        ? (parsed.selectedMapId as MapId)
        : def.selectedMapId;
    const selMode: GameMode =
      parsed.selectedMode === 'missions' || parsed.selectedMode === 'free_flight'
        ? parsed.selectedMode
        : 'missions';

    const safeInt = (val: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER) =>
      typeof val === 'number' && Number.isFinite(val)
        ? Math.min(max, Math.max(min, Math.round(val)))
        : fallback;

    const safeObj = <T extends Record<string, number>>(val: unknown): Partial<T> =>
      val && typeof val === 'object' && !Array.isArray(val) ? { ...(val as Partial<T>) } : {};

    return {
      ...def,
      flys: safeInt(parsed.flys, def.flys),
      ownedPlanes: Array.from(owned),
      ownedMaps: Array.from(ownedMaps),
      selectedPlaneId: selPlane,
      selectedMapId: selMap,
      selectedMode: selMode,
      ammo: safeInt(parsed.ammo, def.ammo, 0, MAX_AMMO_CAP),
      missileStock: safeInt(
        parsed.missileStock,
        def.missileStock,
        0,
        Math.max(1, getMaxMissileStockForPlane(selPlane))
      ),
      armorLevels: safeObj(parsed.armorLevels),
      currentArmor: safeObj(parsed.currentArmor),
      missileRackBonus: safeObj(parsed.missileRackBonus),
      mapWins: safeObj(parsed.mapWins),
      completedMissions,
      mapStars,
      collectedCards,
      synthesisShards: safeInt(parsed.synthesisShards, def.synthesisShards),
      equippedModules,
      adCapsuleNextAtMs: safeInt(parsed.adCapsuleNextAtMs, 0),
      riskRunBestWave: safeInt(parsed.riskRunBestWave, 0),
      lastRewardedAdAtMs: safeInt(parsed.lastRewardedAdAtMs, 0),
      mapMedals: (() => {
        const clean: Partial<Record<MapId, CargoMedal>> = {};
        if (parsed.mapMedals && typeof parsed.mapMedals === 'object' && !Array.isArray(parsed.mapMedals)) {
          for (const m of MAPS) {
            const v = (parsed.mapMedals as Record<string, unknown>)[m.id];
            if (v === 'bronze' || v === 'silver' || v === 'gold') clean[m.id] = v;
          }
        }
        return clean;
      })(),
      unlockedAliens: (() => {
        const validIds = new Set(ALIEN_CREATURES.map((c) => c.id));
        const res = new Set<string>(def.unlockedAliens ?? []);
        if (Array.isArray(parsed.unlockedAliens)) {
          for (const id of parsed.unlockedAliens) {
            if (typeof id === 'string' && validIds.has(id)) res.add(id);
          }
        }
        return Array.from(res);
      })(),
      scannedAliens: (() => {
        const validIds = new Set(ALIEN_CREATURES.map((c) => c.id));
        const res = new Set<string>();
        if (Array.isArray(parsed.scannedAliens)) {
          for (const id of parsed.scannedAliens) {
            if (typeof id === 'string' && validIds.has(id)) res.add(id);
          }
        }
        return Array.from(res);
      })(),
      equippedLivery: typeof parsed.equippedLivery === 'string' ? parsed.equippedLivery : null,
      equippedTrail: typeof parsed.equippedTrail === 'string' ? parsed.equippedTrail : null,
      equippedEmblem: typeof parsed.equippedEmblem === 'string' ? parsed.equippedEmblem : null,
      bestTimesSec: safeObj(parsed.bestTimesSec),
      totalKills: safeInt(parsed.totalKills, def.totalKills),
      racesCompleted: safeInt(parsed.racesCompleted, def.racesCompleted),
      adPackProgress: (() => {
        const clean: Partial<Record<string, number>> = {};
        if (parsed.adPackProgress && typeof parsed.adPackProgress === 'object' && !Array.isArray(parsed.adPackProgress)) {
          for (const pack of FLYS_STORE_PACKS) {
            const rawVal = (parsed.adPackProgress as Record<string, unknown>)[pack.id];
            if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
              const clamped = Math.max(0, Math.min(pack.adsRequired - 1, Math.floor(rawVal)));
              if (clamped > 0) clean[pack.id] = clamped;
            }
          }
        }
        return clean;
      })(),
      missionBriefingSeen: (() => {
        const clean: Partial<Record<MapId, number>> = {};
        if (
          parsed.missionBriefingSeen &&
          typeof parsed.missionBriefingSeen === 'object' &&
          !Array.isArray(parsed.missionBriefingSeen)
        ) {
          for (const m of MAPS) {
            const rawVal = (parsed.missionBriefingSeen as Record<string, unknown>)[m.id];
            if (typeof rawVal === 'number' && Number.isFinite(rawVal)) {
              const clamped = Math.max(0, Math.min(MISSION_BRIEFING_MAX_SHOWS, Math.floor(rawVal)));
              if (clamped > 0) clean[m.id] = clamped;
            }
          }
        }
        return clean;
      })(),
      lastCoinFarmAtMs:
        typeof parsed.lastCoinFarmAtMs === 'number' &&
        Number.isFinite(parsed.lastCoinFarmAtMs) &&
        parsed.lastCoinFarmAtMs > 0
          ? parsed.lastCoinFarmAtMs
          : undefined,
      lastCoinFarmMapId:
        typeof parsed.lastCoinFarmMapId === 'string' &&
        MAPS.some((m) => m.id === parsed.lastCoinFarmMapId)
          ? (parsed.lastCoinFarmMapId as MapId)
          : undefined,
      muted: Boolean(parsed.muted),
      musicMuted: Boolean(parsed.musicMuted),
      lang: parsed.lang === 'en' || parsed.lang === 'ru' ? parsed.lang : def.lang,
    };
  } catch {
    return def;
  }
}

export function savePilotSave(save: PilotSave): void {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(save);
    window.localStorage.setItem(SAVE_KEY, serialized);
    setCrazyGamesDataItem(SAVE_KEY, serialized);
  } catch {
    // ignore storage quota errors
  }
}

export function getMaxMissileStockForPlane(planeId: PlaneId): number {
  const p = getPlaneById(planeId);
  if (!p.hasMissiles) return 0;
  return p.baseMissileCapacity;
}

export function computePlaneCombatStats(planeId: PlaneId, save: PilotSave): ComputedCombatStats {
  const p = getPlaneById(planeId);
  const armorLv = Math.min(MAX_ARMOR_LEVEL, Math.max(0, save.armorLevels[planeId] || 0));
  const moduleBonuses = computeModuleBonuses(save.equippedModules);
  const baseCarryCap = p.hasMissiles ? p.baseMissileCapacity : 0;
  const missileCarryCap =
    baseCarryCap > 0 ? baseCarryCap + moduleBonuses.extraStartingMissiles : 0;
  const rawArmor = p.baseArmor + armorLv * 20;
  const maxArmor = Math.round(rawArmor * (1 + moduleBonuses.armorBonusPct));
  const topSpeedKmh = Math.round(p.baseSpeedKmh * (1 + moduleBonuses.speedBonusPct));
  const boostSpeedKmh = Math.round(p.boostSpeedKmh * (1 + moduleBonuses.speedBonusPct));

  return {
    topSpeedKmh,
    boostSpeedKmh,
    handling: p.handling,
    fireRatePerSec: p.fireRatePerSec,
    bulletDamage: p.bulletDamage,
    hasMissiles: p.hasMissiles,
    salvoSize: p.salvoSize,
    missileCarryCap,
    maxArmor,
    maxHp: p.baseHp,
    armorLevel: armorLv,
    moduleBonuses,
  };
}

export function getArmorUpgradeCostFlys(_planeId?: PlaneId, _currentLevel?: number): number {
  return ARMOR_BAR_COST_FLYS;
}

/**
 * Consumable armor reserve for a specific spacecraft (just like missiles):
 * - Undefined entry means the ship is fresh and starts at full maxArmor.
 * - After any mission race or defeat, remaining armor (including 0 when broken) persists
 *   across restarts and across all maps until the player buys armor again!
 */
export function getPlaneCurrentArmor(save: PilotSave, planeId: PlaneId): number {
  const maxArmor = computePlaneCombatStats(planeId, save).maxArmor;
  const saved = save.currentArmor?.[planeId];
  if (typeof saved !== 'number' || !Number.isFinite(saved)) {
    return maxArmor;
  }
  return Math.max(0, Math.min(maxArmor, Math.round(saved)));
}

/**
 * Returns how many of the 5 armor bars (0..5) are currently filled for a spacecraft.
 * - When armor is intact (curArmor >= maxArmor): equals armorLevel (0..5).
 * - When armor took damage in combat (curArmor < maxArmor): proportional 20%-per-bar fill (0..4).
 */
export function getPlaneArmorFilledBars(save: PilotSave, planeId: PlaneId): number {
  const stats = computePlaneCombatStats(planeId, save);
  const curArmor = getPlaneCurrentArmor(save, planeId);
  if (curArmor >= stats.maxArmor) {
    return Math.min(MAX_ARMOR_LEVEL, Math.max(0, stats.armorLevel));
  }
  if (curArmor <= 0 || stats.maxArmor <= 0) return 0;
  return Math.min(
    MAX_ARMOR_LEVEL - 1,
    Math.max(0, Math.floor((curArmor / stats.maxArmor) * MAX_ARMOR_LEVEL + 1e-6))
  );
}

export function getArmorRepairCostFlys(save: PilotSave, planeId: PlaneId): number {
  const stats = computePlaneCombatStats(planeId, save);
  const curArmor = getPlaneCurrentArmor(save, planeId);
  if (curArmor >= stats.maxArmor) return 0;
  const filledBars = getPlaneArmorFilledBars(save, planeId);
  const missingBars = Math.max(1, MAX_ARMOR_LEVEL - filledBars);
  return missingBars * ARMOR_BAR_COST_FLYS;
}

/**
 * Combat damage model (100% Armor-First):
 * While Armor > 0, Armor absorbs 100% of incoming damage (zero HP bleed!).
 */
export function applyIncomingDamage(
  currentArmor: number,
  currentHp: number,
  rawDamage: number
): DamageResult {
  const dmg = Math.max(0, rawDamage);
  let armor = Math.max(0, currentArmor);
  let hp = Math.max(0, currentHp);
  let armorLost = 0;
  let hpLost = 0;

  if (armor > 0) {
    armorLost = Math.min(armor, dmg);
    armor -= armorLost;
    const overflow = dmg - armorLost;
    if (overflow > 0) {
      hpLost = overflow;
      hp -= overflow;
    }
  } else {
    hpLost = dmg;
    hp -= hpLost;
  }

  hp = Math.max(0, hp);
  armor = Math.max(0, armor);
  return {
    nextArmor: Number(armor.toFixed(1)),
    nextHp: Number(hp.toFixed(1)),
    armorLost: Number(armorLost.toFixed(1)),
    hpLost: Number(hpLost.toFixed(1)),
    destroyed: hp <= 0,
  };
}

export function getCompletedMissionCount(save: Pick<PilotSave, 'completedMissions'>): number {
  let count = 0;
  for (const m of MAPS) {
    if (save.completedMissions?.[m.id]) count++;
  }
  return count;
}

export function getTotalMissionStars(save: Pick<PilotSave, 'mapStars'>): number {
  let sum = 0;
  for (const m of MAPS) {
    sum += save.mapStars?.[m.id] ?? 0;
  }
  return sum;
}

export function getRequiredStarsForMapLeague(mapIndex: number): number {
  if (mapIndex <= 3) return 0;
  if (mapIndex <= 6) return 6;
  if (mapIndex <= 9) return 14;
  return 22;
}

export function getRequiredMissionsForMapLeague(mapIndex: number): number {
  if (mapIndex <= 3) return 0;
  if (mapIndex <= 6) return 3;
  if (mapIndex <= 9) return 6;
  return 9;
}

export function isMapUnlocked(
  save: Pick<PilotSave, 'completedMissions' | 'ownedMaps'> & Partial<Pick<PilotSave, 'mapStars'>>,
  mapId: MapId
): boolean {
  const idx = MAPS.findIndex((m) => m.id === mapId);
  if (idx < 0) return false;
  if (UNLOCK_ALL_FOR_TESTING || UNLOCK_ALL_MAPS_FOR_TESTING) return true;
  const map = MAPS[idx];
  if (map.isFree || map.index <= 3) return true;
  if (save.completedMissions?.[mapId]) return true;
  if (save.ownedMaps?.includes(mapId)) return true;
  const prev = MAPS[idx - 1];
  const isLeagueBoundary = map.index === 4 || map.index === 7 || map.index === 10;
  if (!isLeagueBoundary && prev && save.completedMissions?.[prev.id]) return true;
  const totalStars = getTotalMissionStars({ mapStars: save.mapStars ?? {} });
  const doneCount = getCompletedMissionCount(save);
  return (
    totalStars >= getRequiredStarsForMapLeague(map.index) ||
    doneCount >= getRequiredMissionsForMapLeague(map.index)
  );
}

export function isPlaneUnlockedByMissions(
  save: Pick<PilotSave, 'completedMissions' | 'ownedPlanes'> & Partial<Pick<PilotSave, 'mapStars'>>,
  planeId: PlaneId
): boolean {
  if (UNLOCK_ALL_FOR_TESTING) return true;
  const p = getPlaneById(planeId);
  if (p.isFree || save.ownedPlanes.includes(planeId)) return true;
  const totalStars = getTotalMissionStars({ mapStars: save.mapStars ?? {} });
  return totalStars >= getRequiredStarsForPlane(planeId);
}

export function getNextLockedPlane(
  save: Pick<PilotSave, 'completedMissions' | 'ownedPlanes'> & Partial<Pick<PilotSave, 'mapStars'>>
) {
  return PLANES.find((p) => !isPlaneUnlockedByMissions(save, p.id)) ?? null;
}

export function evaluateMissionProgress(
  mapId: MapId,
  input: Pick<
    RaceFinishInput,
    | 'survived'
    | 'reachedFinish'
    | 'placement'
    | 'kills'
    | 'ringsPassed'
    | 'coinsCollected'
    | 'stuntsPassed'
    | 'nearMisses'
    | 'barrelRolls'
    | 'finalArmorPct'
    | 'boostTimeSec'
    | 'obstacleHits'
    | 'missilesCollected'
  >
): MissionEvaluation {
  const map = getMapById(mapId);
  const m = map.mission;
  const finished = input.survived && input.reachedFinish;

  switch (m.type) {
    case 'finish_top': {
      const completed = finished && input.placement >= 1 && input.placement <= m.target;
      return {
        completed,
        current: completed ? m.target : finished ? Math.max(0, m.target - (input.placement - m.target)) : 0,
        target: m.target,
      };
    }
    case 'collect_coins': {
      const coins = Math.max(0, input.coinsCollected ?? input.ringsPassed ?? 0);
      return { completed: coins >= m.target, current: Math.min(m.target, coins), target: m.target };
    }
    case 'clean_stunts': {
      const stunts = Math.max(0, input.stuntsPassed ?? 0);
      return { completed: stunts >= m.target, current: Math.min(m.target, stunts), target: m.target };
    }
    case 'near_misses': {
      const nm = Math.max(0, input.nearMisses ?? 0);
      return { completed: nm >= m.target, current: Math.min(m.target, nm), target: m.target };
    }
    case 'barrel_rolls': {
      const rolls = Math.max(0, input.barrelRolls ?? 0);
      return { completed: rolls >= m.target, current: Math.min(m.target, rolls), target: m.target };
    }
    case 'destroy_rivals': {
      const kills = Math.max(0, input.kills ?? 0);
      return { completed: kills >= m.target, current: Math.min(m.target, kills), target: m.target };
    }
    case 'survive_armor': {
      const armorPct = Math.max(0, Math.round(input.finalArmorPct ?? 0));
      const completed = finished && armorPct >= m.target;
      return { completed, current: finished ? Math.min(m.target, armorPct) : 0, target: m.target };
    }
    case 'boost_time': {
      const sec = Math.max(0, Math.floor(input.boostTimeSec ?? 0));
      return { completed: sec >= m.target, current: Math.min(m.target, sec), target: m.target };
    }
    case 'clean_finish': {
      const hits = Math.max(0, Math.round(input.obstacleHits ?? 0));
      const completed = finished && hits <= m.target;
      return { completed, current: hits, target: m.target };
    }
    case 'collect_missiles': {
      const picked = Math.max(0, Math.round(input.missilesCollected ?? 0));
      return { completed: picked >= m.target, current: Math.min(m.target, picked), target: m.target };
    }
  }
}

export function buyPlaneWithFlys(
  save: PilotSave,
  planeId: PlaneId,
  lang: AppLang = save.lang ?? 'ru'
): { save: PilotSave; ok: boolean; reason?: string } {
  if (isPlaneUnlockedByMissions(save, planeId)) {
    const nextOwned = save.ownedPlanes.includes(planeId)
      ? save.ownedPlanes
      : [...save.ownedPlanes, planeId];
    return { ok: true, save: { ...save, ownedPlanes: nextOwned, selectedPlaneId: planeId } };
  }
  const prog = getShipStarProgress(getTotalMissionStars(save), planeId);
  return {
    ok: false,
    save,
    reason:
      lang === 'en'
        ? `Earn ${prog.requiredStars}★ in missions (${prog.ownedStars}/${prog.requiredStars}★)`
        : `Наберите ${prog.requiredStars}★ в миссиях (${prog.ownedStars}/${prog.requiredStars}★)`,
  };
}

export function buyMapWithFlys(
  save: PilotSave,
  mapId: MapId,
  lang: AppLang = save.lang ?? 'ru'
): { save: PilotSave; ok: boolean; reason?: string } {
  const m = getMapById(mapId);
  if (isMapUnlocked(save, mapId)) {
    return {
      ok: true,
      save: {
        ...save,
        ownedMaps: save.ownedMaps.includes(mapId) ? save.ownedMaps : [...save.ownedMaps, mapId],
        selectedMapId: mapId,
      },
    };
  }
  const reqStars = getRequiredStarsForMapLeague(m.index);
  return {
    ok: false,
    save,
    reason:
      lang === 'en'
        ? `Earn ${reqStars}★ in missions to unlock this league`
        : `Наберите ${reqStars}★ в миссиях для открытия лиги`,
  };
}

export function buyAmmoPack(
  save: PilotSave,
  lang: AppLang = save.lang ?? 'ru'
): { save: PilotSave; ok: boolean; reason?: string } {
  if (save.ammo >= MAX_AMMO_CAP) {
    return { ok: false, save, reason: lang === 'en' ? 'Ammo stock is full' : 'Боезапас пулемёта полон' };
  }
  if (save.flys < AMMO_PACK_COST_FLYS) {
    return { ok: false, save, reason: lang === 'en' ? 'Not enough Flys' : 'Недостаточно Flys' };
  }
  return {
    ok: true,
    save: {
      ...save,
      flys: save.flys - AMMO_PACK_COST_FLYS,
      ammo: Math.min(MAX_AMMO_CAP, save.ammo + AMMO_PACK_QTY),
    },
  };
}

export function buyMissilePack(
  save: PilotSave,
  planeId: PlaneId = save.selectedPlaneId,
  lang: AppLang = save.lang ?? 'ru'
): { save: PilotSave; ok: boolean; reason?: string } {
  const cap = getMaxMissileStockForPlane(planeId);
  if (cap <= 0) {
    return {
      ok: false,
      save,
      reason:
        lang === 'en'
          ? 'Missiles unlock from the 3rd jet «Kestrel»'
          : 'Ракеты открываются с 3-го самолёта «Кречет»',
    };
  }
  const current = Math.min(cap, Math.max(0, save.missileStock));
  if (current >= cap) {
    return {
      ok: false,
      save,
      reason:
        lang === 'en'
          ? `Missile bay full (${cap}/${cap})`
          : `Отсек ракет полон (${cap}/${cap})`,
    };
  }
  if (save.flys < MISSILE_PACK_COST_FLYS) {
    return { ok: false, save, reason: lang === 'en' ? 'Not enough Flys' : 'Недостаточно Flys' };
  }
  return {
    ok: true,
    save: {
      ...save,
      flys: save.flys - MISSILE_PACK_COST_FLYS,
      missileStock: Math.min(cap, current + MISSILE_PACK_QTY),
    },
  };
}

/**
 * Immediately persists spent purchased hangar missiles as they are fired in combat,
 * so stock ALWAYS depletes regardless of win, defeat, crash, or mid-race quit/restart.
 * Track-picked missiles are never persisted and can never increase hangar stock.
 */
export function consumePurchasedMissile(
  save: PilotSave,
  planeId: PlaneId,
  nextRemaining?: number
): PilotSave {
  const cap = getMaxMissileStockForPlane(planeId);
  const current = Math.min(cap, Math.max(0, save.missileStock));
  const target =
    typeof nextRemaining === 'number' && Number.isFinite(nextRemaining)
      ? Math.max(0, Math.min(current, Math.round(nextRemaining)))
      : Math.max(0, current - 1);
  if (target === save.missileStock) return save;
  return {
    ...save,
    missileStock: target,
  };
}

/**
 * Rewarded Ad Hook #2: Free Full Missile Reload in Hangar/Tuning for 1 voluntary ad!
 */
export function grantFreeMissileReloadAd(
  save: PilotSave,
  planeId: PlaneId = save.selectedPlaneId,
  nowMs = Date.now()
): { save: PilotSave; granted: number } {
  const cap = getMaxMissileStockForPlane(planeId);
  const current = Math.min(cap, Math.max(0, save.missileStock));
  const nextStock = cap;
  const granted = Math.max(0, nextStock - current);
  return {
    granted,
    save: {
      ...save,
      missileStock: nextStock,
      lastRewardedAdAtMs: nowMs,
    },
  };
}

export function upgradePlaneArmor(
  save: PilotSave,
  planeId: PlaneId,
  lang: AppLang = save.lang ?? 'ru'
): { save: PilotSave; ok: boolean; repaired?: boolean; reason?: string } {
  if (!isPlaneUnlockedByMissions(save, planeId)) {
    return {
      ok: false,
      save,
      reason:
        lang === 'en'
          ? 'Unlock this aircraft via mission stars first'
          : 'Сначала откройте этот корабль за звёзды',
    };
  }
  const stats = computePlaneCombatStats(planeId, save);
  const curArmor = getPlaneCurrentArmor(save, planeId);
  const lv = save.armorLevels[planeId] || 0;
  const filledBars = getPlaneArmorFilledBars(save, planeId);

  // Already 5/5 full armor
  if (filledBars >= MAX_ARMOR_LEVEL && curArmor >= stats.maxArmor) {
    return { ok: false, save, reason: lang === 'en' ? 'Maximum armor reached' : 'Максимальная броня' };
  }

  // Every single bar of armor costs exactly 170 Flys (5 bars = 850 Flys full!)
  const cost = ARMOR_BAR_COST_FLYS;
  if (save.flys < cost) {
    return { ok: false, save, reason: lang === 'en' ? 'Not enough Flys' : 'Недостаточно Flys' };
  }

  const nextBars = Math.min(MAX_ARMOR_LEVEL, filledBars + 1);
  const nextLv = Math.min(MAX_ARMOR_LEVEL, Math.max(lv, nextBars));
  const nextSaveBase: PilotSave = {
    ...save,
    flys: save.flys - cost,
    armorLevels: {
      ...save.armorLevels,
      [planeId]: nextLv,
    },
  };
  const nextMaxArmor = computePlaneCombatStats(planeId, nextSaveBase).maxArmor;
  const wasDamaged = curArmor < stats.maxArmor;
  const nextCurrentArmor =
    !wasDamaged || nextBars >= MAX_ARMOR_LEVEL
      ? nextMaxArmor
      : Math.min(
          nextMaxArmor,
          Math.max(curArmor + 1, Math.ceil((nextBars / MAX_ARMOR_LEVEL) * nextMaxArmor))
        );

  return {
    ok: true,
    repaired: wasDamaged,
    save: {
      ...nextSaveBase,
      currentArmor: {
        ...(save.currentArmor ?? {}),
        [planeId]: nextCurrentArmor,
      },
    },
  };
}

/**
 * Defeat modal 850-Flys full armor purchase (5 bars × 170 Flys = 850 Flys):
 * Upgrades armor level to MAX (5/5) AND restores consumable currentArmor to 100% full!
 */
export function buyFullArmorFromDefeat(
  save: PilotSave,
  planeId: PlaneId,
  costFlys = FULL_ARMOR_COST_FLYS,
  lang: AppLang = save.lang ?? 'ru'
): { save: PilotSave; ok: boolean; reason?: string } {
  const lv = save.armorLevels[planeId] || 0;
  const maxArmor = computePlaneCombatStats(planeId, save).maxArmor;
  const curArmor = getPlaneCurrentArmor(save, planeId);
  if (lv >= MAX_ARMOR_LEVEL && curArmor >= maxArmor) {
    return { ok: true, save };
  }
  if (save.flys < costFlys) {
    return {
      ok: false,
      save,
      reason:
        lang === 'en'
          ? `Need ${costFlys} Flys for armor`
          : `Нужно ${costFlys} Flys для покупки брони`,
    };
  }
  const upgradedSave: PilotSave = {
    ...save,
    flys: save.flys - costFlys,
    armorLevels: {
      ...save.armorLevels,
      [planeId]: MAX_ARMOR_LEVEL,
    },
  };
  const nextMaxArmor = computePlaneCombatStats(planeId, upgradedSave).maxArmor;
  return {
    ok: true,
    save: {
      ...upgradedSave,
      currentArmor: {
        ...(save.currentArmor ?? {}),
        [planeId]: nextMaxArmor,
      },
    },
  };
}

export function toggleEquipModuleCard(
  save: PilotSave,
  cardId: string,
  lang: AppLang = save.lang ?? 'ru'
): { save: PilotSave; ok: boolean; equipped: boolean; reason?: string } {
  const card = getCollectibleCardById(cardId);
  if (!card || card.kind !== 'module') {
    return { ok: false, save, equipped: false, reason: lang === 'en' ? 'Not a module card' : 'Это не модуль' };
  }
  if (!save.collectedCards.includes(cardId)) {
    return {
      ok: false,
      save,
      equipped: false,
      reason: lang === 'en' ? 'Unlock this module card first' : 'Сначала найдите эту карту модуля',
    };
  }
  const current = [...(save.equippedModules ?? [])];
  const idx = current.indexOf(cardId);
  if (idx >= 0) {
    current.splice(idx, 1);
    return { ok: true, equipped: false, save: { ...save, equippedModules: current } };
  }
  while (current.length >= MAX_EQUIPPED_MODULES) {
    // Replace oldest equipped slot cleanly so swapping takes 1 click
    current.shift();
  }
  current.push(cardId);
  return { ok: true, equipped: true, save: { ...save, equippedModules: current } };
}

export function buyModuleWithFlys(
  save: PilotSave,
  cardId: string,
  lang: AppLang = save.lang ?? 'ru'
): { save: PilotSave; ok: boolean; reason?: string } {
  const card = getCollectibleCardById(cardId);
  if (!card || card.kind !== 'module') {
    return { ok: false, save, reason: lang === 'en' ? 'Module not found' : 'Модуль не найден' };
  }
  if (save.collectedCards.includes(cardId)) {
    return { ok: false, save, reason: lang === 'en' ? 'Module already owned' : 'Модуль уже открыт' };
  }
  const cost = Math.max(0, card.priceFlys);
  if (save.flys < cost) {
    return {
      ok: false,
      save,
      reason:
        lang === 'en'
          ? `Need ${cost} Flys to unlock this module`
          : `Нужно ${cost} Flys для покупки модуля`,
    };
  }
  const nextCollected = [...save.collectedCards, cardId];
  return {
    ok: true,
    save: {
      ...save,
      flys: save.flys - cost,
      collectedCards: nextCollected,
      equippedModules: [cardId],
    },
  };
}

export function craftCollectibleCard(
  save: PilotSave,
  cardId: string,
  lang: AppLang = save.lang ?? 'ru'
): { save: PilotSave; ok: boolean; unlockedPlaneId: PlaneId | null; reason?: string } {
  const res = buyModuleWithFlys(save, cardId, lang);
  return { ...res, unlockedPlaneId: null };
}

/**
 * Rewarded Ad Hook #5: Cooldown-gated Blueprint Capsule (2 guaranteed cards, 10m cooldown)
 */
export function getAdCapsuleRemainingMs(save: PilotSave, nowMs = Date.now()): number {
  return Math.max(0, (save.adCapsuleNextAtMs ?? 0) - nowMs);
}

export function openAdBlueprintCapsule(
  save: PilotSave,
  nowMs = Date.now(),
  seed?: number
): {
  save: PilotSave;
  ok: boolean;
  drops: CardDropItem[];
  shardsGained: number;
  newlyUnlockedPlaneIds: PlaneId[];
  cooldownRemainingMs: number;
} {
  const rem = getAdCapsuleRemainingMs(save, nowMs);
  if (rem > 0) {
    return {
      ok: false,
      save,
      drops: [],
      shardsGained: 0,
      newlyUnlockedPlaneIds: [],
      cooldownRemainingMs: rem,
    };
  }

  const highestUnlockedMapIdx = Math.max(
    1,
    ...save.ownedMaps.map((id) => getMapById(id).index)
  );
  const rolled = rollCardDrops({
    collectedCards: save.collectedCards,
    ownedPlanes: save.ownedPlanes,
    count: 2,
    mapIndex: highestUnlockedMapIdx,
    preferBlueprint: true,
    seed,
  });

  const nextOwnedPlanes = Array.from(
    new Set<PlaneId>([...save.ownedPlanes, ...rolled.newlyUnlockedPlaneIds])
  );
  return {
    ok: true,
    drops: rolled.drops,
    shardsGained: rolled.totalShardsGained,
    newlyUnlockedPlaneIds: rolled.newlyUnlockedPlaneIds,
    cooldownRemainingMs: 0,
    save: {
      ...save,
      flys: save.flys + rolled.bonusFlysFromDuplicates,
      collectedCards: rolled.nextCollected,
      synthesisShards: save.synthesisShards + rolled.totalShardsGained,
      ownedPlanes: nextOwnedPlanes,
      adCapsuleNextAtMs: nowMs + AD_CAPSULE_COOLDOWN_MS,
      lastRewardedAdAtMs: nowMs,
    },
  };
}

/**
 * Rewarded Ad Hook #1: Victory ×2 Flys + 1 Bonus Collectible Card!
 */
export function grantDoubleRewardAndBonusCard(
  save: PilotSave,
  bonusFlys: number,
  mapIndex: number,
  nowMs = Date.now(),
  seed?: number
): {
  save: PilotSave;
  flysGranted: number;
  bonusCard: CardDropItem | null;
  shardsGained: number;
  newlyUnlockedPlaneIds: PlaneId[];
} {
  const grant = Math.max(0, Math.round(bonusFlys));
  const rolled = rollCardDrops({
    collectedCards: save.collectedCards,
    ownedPlanes: save.ownedPlanes,
    count: 1,
    mapIndex,
    seed,
  });
  const nextOwnedPlanes = Array.from(
    new Set<PlaneId>([...save.ownedPlanes, ...rolled.newlyUnlockedPlaneIds])
  );

  return {
    flysGranted: grant + rolled.bonusFlysFromDuplicates,
    bonusCard: rolled.drops[0] ?? null,
    shardsGained: rolled.totalShardsGained,
    newlyUnlockedPlaneIds: rolled.newlyUnlockedPlaneIds,
    save: {
      ...save,
      flys: save.flys + grant + rolled.bonusFlysFromDuplicates,
      collectedCards: rolled.nextCollected,
      synthesisShards: save.synthesisShards + rolled.totalShardsGained,
      ownedPlanes: nextOwnedPlanes,
      lastRewardedAdAtMs: nowMs,
    },
  };
}

/**
 * Rewarded Ad Hook #3: Rescue Risk-Run lost haul (restores the 50% lost Flys & cards)
 */
export function rescueRiskRunHaulAd(
  save: PilotSave,
  lostFlys: number,
  lostCardsCount: number,
  mapIndex: number,
  nowMs = Date.now(),
  seed?: number
): {
  save: PilotSave;
  restoredFlys: number;
  restoredDrops: CardDropItem[];
  shardsGained: number;
  newlyUnlockedPlaneIds: PlaneId[];
} {
  const restoredFlys = Math.max(0, Math.round(lostFlys));
  const rolled = rollCardDrops({
    collectedCards: save.collectedCards,
    ownedPlanes: save.ownedPlanes,
    count: Math.max(0, lostCardsCount),
    mapIndex: Math.max(mapIndex, 4),
    minRarity: lostCardsCount >= 2 ? 'epic' : 'rare',
    seed,
  });
  const nextOwnedPlanes = Array.from(
    new Set<PlaneId>([...save.ownedPlanes, ...rolled.newlyUnlockedPlaneIds])
  );

  return {
    restoredFlys: restoredFlys + rolled.bonusFlysFromDuplicates,
    restoredDrops: rolled.drops,
    shardsGained: rolled.totalShardsGained,
    newlyUnlockedPlaneIds: rolled.newlyUnlockedPlaneIds,
    save: {
      ...save,
      flys: save.flys + restoredFlys + rolled.bonusFlysFromDuplicates,
      collectedCards: rolled.nextCollected,
      synthesisShards: save.synthesisShards + rolled.totalShardsGained,
      ownedPlanes: nextOwnedPlanes,
      lastRewardedAdAtMs: nowMs,
    },
  };
}

/**
 * Anti-annoyance Midgame Ad Guard:
 * - ZERO forced ads on Maps 1 and 2 (smooth onboarding!).
 * - Minimum 150s (2.5 min) cooldown between forced midgame ads.
 * - ALWAYS skipped for 150s after any voluntary Rewarded Ad so generous players are never double-hit!
 */
export function shouldShowMidgameAd(
  save: Pick<PilotSave, 'lastRewardedAdAtMs'>,
  mapIndex: number,
  nowMs: number,
  lastMidgameAtMs: number
): boolean {
  if (mapIndex <= 2) return false;
  if (nowMs - (save.lastRewardedAdAtMs ?? 0) < MIDGAME_AD_MIN_INTERVAL_MS) return false;
  if (nowMs - lastMidgameAtMs < MIDGAME_AD_MIN_INTERVAL_MS) return false;
  return true;
}

export interface AdPackWatchResult {
  save: PilotSave;
  ok: boolean;
  completed: boolean;
  watched: number;
  required: number;
  flysGranted: number;
  missilesGranted: number;
}

export function getAdPackProgress(save: PilotSave, packId: string): number {
  const pack = FLYS_STORE_PACKS.find((f) => f.id === packId);
  if (!pack) return 0;
  const raw = save.adPackProgress?.[packId] ?? 0;
  return Math.max(0, Math.min(pack.adsRequired - 1, Math.floor(raw)));
}

export function purchaseFlysPack(save: PilotSave, packId: string, nowMs = Date.now()): AdPackWatchResult {
  const pack = FLYS_STORE_PACKS.find((f) => f.id === packId);
  if (!pack) {
    return {
      ok: false,
      save,
      completed: false,
      watched: 0,
      required: 0,
      flysGranted: 0,
      missilesGranted: 0,
    };
  }
  const required = Math.max(1, pack.adsRequired);
  const nextWatched = getAdPackProgress(save, packId) + 1;
  const nextProgress = { ...(save.adPackProgress ?? {}) };

  if (nextWatched >= required) {
    delete nextProgress[packId];
    const missilesGranted = pack.bonusMissiles || 0;
    const planeCap = Math.max(1, getMaxMissileStockForPlane(save.selectedPlaneId));
    const currentForPlane = Math.min(planeCap, Math.max(0, save.missileStock));
    return {
      ok: true,
      completed: true,
      watched: required,
      required,
      flysGranted: pack.flysGrant,
      missilesGranted,
      save: {
        ...save,
        adPackProgress: nextProgress,
        flys: save.flys + pack.flysGrant,
        missileStock: Math.min(planeCap, currentForPlane + missilesGranted),
        lastRewardedAdAtMs: nowMs,
      },
    };
  }

  nextProgress[packId] = nextWatched;
  return {
    ok: true,
    completed: false,
    watched: nextWatched,
    required,
    flysGranted: 0,
    missilesGranted: 0,
    save: {
      ...save,
      adPackProgress: nextProgress,
      lastRewardedAdAtMs: nowMs,
    },
  };
}

export function grantAdBonusFlys(save: PilotSave, bonusFlys: number, nowMs = Date.now()): PilotSave {
  const grant = Math.max(0, Math.round(bonusFlys));
  if (grant <= 0) return save;
  return {
    ...save,
    flys: save.flys + grant,
    lastRewardedAdAtMs: nowMs,
  };
}

export function evaluateRaceFinish(
  save: PilotSave,
  input: RaceFinishInput
): { save: PilotSave; payout: RacePayout } {
  const map = getMapById(input.mapId);
  const gameMode: GameMode = input.gameMode ?? 'missions';
  const contract = getMissionContractByMapId(input.mapId);
  const moduleBonuses = computeModuleBonuses(save.equippedModules);

  // =========================================================================
  // RISK RUN («КУШ-ЗАБЕГ») PAYOUT BRANCH
  // =========================================================================
  if (gameMode === 'risk_run') {
    const wave = Math.max(1, Math.round(input.riskRunWave ?? 1));
    const cashedOut = Boolean(input.riskRunCashedOut);
    const waveCfg = getRiskRunWaveConfig(wave);
    const rawAccumFlys = Math.max(
      0,
      Math.round(input.riskRunAccumulatedFlys ?? waveCfg.baseFlys * waveCfg.multiplier)
    );
    const rawAccumCards = Math.max(
      0,
      Math.round(input.riskRunAccumulatedCards ?? waveCfg.bonusCards) +
        Math.max(0, input.cardsCollectedInFlight ?? 0)
    );

    const outcome = cashedOut
      ? { keptFlys: rawAccumFlys, keptCards: rawAccumCards, lostFlys: 0, lostCards: 0 }
      : computeRiskRunCrashOutcome(rawAccumFlys, rawAccumCards, Boolean(input.riskRunRescuedByAd));

    const moduleBonusFlys = Math.round(outcome.keptFlys * Math.max(0, moduleBonuses.coinBonusMul - 1));
    const totalFlys = outcome.keptFlys + moduleBonusFlys;

    // Combat modules are purchased strictly with Flys — zero free module drops in Risk Run!
    // Strictly cap missiles to the flown ship's physical bay (zero hidden stockpile/reserve!)
    const riskPlaneBayCap = getMaxMissileStockForPlane(input.planeId);
    const riskLoaded = Math.min(riskPlaneBayCap, Math.max(0, save.missileStock));
    const baseMissilesAfter =
      typeof input.remainingPurchasedMissiles === 'number' &&
      Number.isFinite(input.remainingPurchasedMissiles)
        ? Math.max(0, Math.min(riskPlaneBayCap, Math.round(input.remainingPurchasedMissiles)))
        : Math.max(0, riskLoaded - Math.max(0, input.missilesUsed));
    const nextSave: PilotSave = {
      ...save,
      flys: save.flys + totalFlys,
      ownedPlanes: save.ownedPlanes,
      collectedCards: save.collectedCards,
      synthesisShards: save.synthesisShards,
      missileStock: Math.min(riskPlaneBayCap, baseMissilesAfter),
      totalKills: save.totalKills + input.kills,
      racesCompleted: save.racesCompleted + 1,
      riskRunBestWave: Math.max(save.riskRunBestWave ?? 0, cashedOut ? wave : Math.max(0, wave - 1)),
    };

    return {
      save: nextSave,
      payout: {
        podiumFlys: outcome.keptFlys,
        finishFlys: 0,
        killFlys: 0,
        coinFlys: 0,
        ringFlys: 0,
        missionBonusFlys: 0,
        starBonusFlys: 0,
        moduleBonusFlys,
        missionCompleted: cashedOut,
        missionNewlyCompleted: false,
        missionCurrent: wave,
        missionTarget: wave,
        stars: cashedOut ? (wave >= 3 ? 3 : wave >= 2 ? 2 : 1) : 0,
        prevBestStars: 0,
        newlyUnlockedMapId: null,
        newlyUnlockedPlaneIds: [],
        cardDrops: [],
        shardsGained: 0,
        totalFlys,
        isNewRecord: cashedOut && wave > (save.riskRunBestWave ?? 0),
        gameMode: 'risk_run',
        riskRunWave: wave,
        riskRunCashedOut: cashedOut,
        riskRunLostFlys: outcome.lostFlys,
        riskRunLostCards: outcome.lostCards,
        canEmergencyRevive: !cashedOut && !input.survived,
        canRescueRiskHaul: !cashedOut && (outcome.lostFlys > 0 || outcome.lostCards > 0),
      },
    };
  }

  // =========================================================================
  // COIN FARM MODE (Timed Flys Harvest — exact per-map cap, 1x / 24h globally)
  // =========================================================================
  const isCoinFarm = gameMode === 'free_flight';
  if (isCoinFarm) {
    const farmCfg = getCoinFarmConfigByMapId(input.mapId);
    const nowMs = typeof input.nowMs === 'number' && Number.isFinite(input.nowMs) ? input.nowMs : Date.now();
    const allowedToday = canStartCoinFarm(save, nowMs);
    const coins = Math.max(0, input.coinsCollected ?? input.ringsPassed ?? 0);
    const rawFarmFlys =
      typeof input.coinFarmEarnedFlys === 'number'
        ? Math.max(0, Math.round(input.coinFarmEarnedFlys))
        : coins * farmCfg.coinValueFlys;
    const completedRun = input.survived && input.reachedFinish;
    const totalFarmFlys =
      allowedToday && completedRun ? Math.min(farmCfg.maxFlys, rawFarmFlys) : 0;

    const nextSave: PilotSave = {
      ...save,
      flys: save.flys + totalFarmFlys,
      racesCompleted: save.racesCompleted + 1,
      ...(allowedToday && completedRun
        ? { lastCoinFarmAtMs: nowMs, lastCoinFarmMapId: input.mapId }
        : {}),
    };

    return {
      save: nextSave,
      payout: {
        podiumFlys: 0,
        finishFlys: 0,
        killFlys: 0,
        coinFlys: totalFarmFlys,
        ringFlys: totalFarmFlys,
        missionBonusFlys: 0,
        starBonusFlys: 0,
        moduleBonusFlys: 0,
        missionCompleted: false,
        missionNewlyCompleted: false,
        missionCurrent: totalFarmFlys,
        missionTarget: farmCfg.maxFlys,
        stars: 0,
        prevBestStars: (save.mapStars?.[input.mapId] ?? 0) as 0 | 1 | 2 | 3,
        newlyUnlockedMapId: null,
        newlyUnlockedPlaneIds: [],
        cardDrops: [],
        shardsGained: 0,
        totalFlys: totalFarmFlys,
        isNewRecord: false,
        gameMode: 'free_flight',
      },
    };
  }

  // =========================================================================
  // TEST DRIVE & CAMPAIGN MISSIONS PAYOUT
  // =========================================================================
  const isFreeFlight = false;
  const isTestDrive = Boolean(input.isTestDrive);
  const podiumFlys =
    !isFreeFlight &&
    !isTestDrive &&
    input.survived &&
    input.reachedFinish &&
    input.placement >= 1 &&
    input.placement <= 3
      ? map.podiumFlys[input.placement - 1]
      : 0;

  const finishRatio =
    input.placement === 4 ? 0.62 : input.placement === 5 ? 0.48 : input.placement >= 6 ? 0.35 : 0;
  const finishFlys =
    !isFreeFlight && !isTestDrive && input.survived && input.reachedFinish && input.placement >= 4
      ? Math.max(30, Math.round((map.podiumFlys[2] * finishRatio) / 5) * 5)
      : 0;

  const killFlys = input.kills * KILL_BONUS_FLYS;
  const coins = Math.max(0, input.coinsCollected ?? input.ringsPassed ?? 0);
  const encounterFlys = Math.max(0, Math.round(input.encounterFlys ?? 0));
  const coinFlys = coins * FLYS_PER_COIN + encounterFlys;

  const legacyMissionEval = evaluateMissionProgress(input.mapId, input);
  const contractEval = evaluateMissionContractStars(input.mapId, {
    survived: input.survived,
    reachedFinish: input.reachedFinish,
    placement: input.placement,
    finishTimeSec: input.finishTimeSec,
    kills: input.kills,
    stuntsPassed: input.stuntsPassed ?? 0,
    nearMisses: input.nearMisses ?? 0,
    obstacleHits: input.obstacleHits ?? 0,
    finalArmorPct: input.finalArmorPct ?? 0,
    finalHpPct: input.finalHpPct ?? (input.survived ? 100 : 0),
    cargoDelivered: Boolean(input.cargoDelivered),
    generatorsDestroyed: input.generatorsDestroyed ?? 0,
    coresCollected: input.coresCollected ?? 0,
    reactorRemainingSec: input.reactorRemainingSec ?? (input.survived ? 8 : 0),
    bossDefeated: Boolean(input.bossDefeated),
    bossDamageDealt: input.bossDamageDealt ?? 0,
    bossArmorBrokenCount: input.bossArmorBrokenCount,
    laserGatesCleared: input.laserGatesCleared ?? (input.stuntsPassed ?? 0),
    markedTargetsDestroyed: input.markedTargetsDestroyed,
    boostTimeSec: input.boostTimeSec ?? 0,
    missionFlysCollected: input.missionFlysCollected ?? coinFlys,
  });

  const cargoMission = getCargoMissionByMapId(input.mapId);
  const cargoEval =
    typeof input.cargoDelivered === 'boolean'
      ? evaluateCargoDelivery({
          mission: cargoMission,
          survived: input.survived,
          reachedFinish: input.reachedFinish,
          cargoDelivered: input.cargoDelivered,
          cargoIntegrity: input.cargoIntegrity ?? 100,
          finishTimeSec: input.finishTimeSec,
          placement: input.placement,
          kills: input.kills,
          stealsSuffered: input.stealsSuffered ?? 0,
          alienScanned: Boolean(input.alienScannedId),
        })
      : null;

  const effectiveMissionCompleted =
    !isFreeFlight &&
    !isTestDrive &&
    (contractEval.primaryCompleted ||
      legacyMissionEval.completed ||
      (cargoEval !== null && cargoEval.medal !== 'none'));

  const earnedStars: 0 | 1 | 2 | 3 =
    isFreeFlight || isTestDrive
      ? 0
      : contractEval.stars > 0
      ? contractEval.stars
      : effectiveMissionCompleted
      ? 1
      : 0;
  const prevBestStars = (save.mapStars?.[input.mapId] ?? 0) as 0 | 1 | 2 | 3;

  // Award incremental first-time Star bonuses (★ -> ★★ -> ★★★)
  let starBonusFlys = 0;
  if (!isFreeFlight && !isTestDrive && earnedStars > prevBestStars) {
    for (let s = prevBestStars + 1; s <= earnedStars; s++) {
      starBonusFlys += contract.firstClearStarBonusFlys[s - 1];
    }
  }

  const alreadyCompleted = Boolean(save.completedMissions?.[input.mapId]);
  const missionNewlyCompleted = effectiveMissionCompleted && !alreadyCompleted;
  // Avoid double-paying legacy mission bonus on top of starBonusFlys (starBonusFlys already rewards 1★/2★/3★!)
  const missionBonusFlys = missionNewlyCompleted && starBonusFlys === 0 ? map.mission.bonusFlys : 0;
  const cargoCreditsBonus =
    contract.enableCargoHeist && cargoEval ? Math.round(cargoEval.totalCargoBonus * 0.45) : 0;

  const baseSubtotal =
    podiumFlys + finishFlys + killFlys + coinFlys + missionBonusFlys + starBonusFlys + cargoCreditsBonus;

  // Apply equipped Tactical Module economy bonuses (Salvage Core +25%, Risk=Jackpot +55% if clean hull!)
  let extraMult = Math.max(0, moduleBonuses.coinBonusMul - 1);
  const cleanHull =
    input.survived &&
    input.reachedFinish &&
    (input.finalHpPct === undefined ? true : input.finalHpPct >= 95);
  if (cleanHull && moduleBonuses.noHullDamageBonusMul > 0) {
    extraMult += moduleBonuses.noHullDamageBonusMul;
  }
  const moduleBonusFlys = Math.round(baseSubtotal * extraMult);
  const totalFlys = baseSubtotal + moduleBonusFlys;

  // Combat modules are purchased strictly with Flys — ZERO free module crystal drops in flight!
  const cardRoll = {
    drops: [] as CardDropItem[],
    nextCollected: save.collectedCards,
    totalShardsGained: 0,
    bonusFlysFromDuplicates: 0,
    newlyUnlockedPlaneIds: [] as PlaneId[],
  };
  const totalFlysWithModuleBonus = totalFlys;

  const prevBest = save.bestTimesSec[input.mapId];
  const isNewRecord =
    !isTestDrive &&
    input.survived &&
    input.reachedFinish &&
    (prevBest === undefined || input.finishTimeSec < prevBest);
  const nextBest = isNewRecord ? input.finishTimeSec : prevBest;

  const nextCompletedMissions: Partial<Record<MapId, boolean>> = effectiveMissionCompleted
    ? { ...(save.completedMissions ?? {}), [input.mapId]: true }
    : { ...(save.completedMissions ?? {}) };

  const nextMapStars: Partial<Record<MapId, 1 | 2 | 3>> = { ...(save.mapStars ?? {}) };
  if (earnedStars > prevBestStars && earnedStars > 0) {
    nextMapStars[input.mapId] = earnedStars as 1 | 2 | 3;
  }

  const nextMapMedals: Partial<Record<MapId, CargoMedal>> = { ...(save.mapMedals ?? {}) };
  if (cargoEval && cargoEval.medal !== 'none') {
    nextMapMedals[input.mapId] = pickBetterMedal(nextMapMedals[input.mapId], cargoEval.medal);
  }

  const unlockedAlienSet = new Set<string>(save.unlockedAliens ?? []);
  const scannedAlienSet = new Set<string>(save.scannedAliens ?? []);
  let newlyUnlockedAlienId: string | null = null;
  if (input.alienScannedId && getAlienById(input.alienScannedId)) {
    scannedAlienSet.add(input.alienScannedId);
    if (!unlockedAlienSet.has(input.alienScannedId)) {
      unlockedAlienSet.add(input.alienScannedId);
      newlyUnlockedAlienId = input.alienScannedId;
    }
  }
  if (
    input.survived &&
    input.reachedFinish &&
    input.placement === 1 &&
    getAlienById(cargoMission.creatureId)
  ) {
    if (!unlockedAlienSet.has(cargoMission.creatureId)) {
      unlockedAlienSet.add(cargoMission.creatureId);
      if (!newlyUnlockedAlienId) newlyUnlockedAlienId = cargoMission.creatureId;
    }
  }

  // Unlock tracks by League Star thresholds (or sequential clear)!
  const totalStarsAfter = getTotalMissionStars({ mapStars: nextMapStars });
  const doneCountAfter = getCompletedMissionCount({ completedMissions: nextCompletedMissions });
  const nextOwnedMaps = new Set<MapId>(save.ownedMaps);
  let newlyUnlockedMapId: MapId | null = null;
  for (let i = 0; i < MAPS.length; i++) {
    const m = MAPS[i];
    if (nextOwnedMaps.has(m.id)) continue;
    const prev = i > 0 ? MAPS[i - 1] : null;
    const isLeagueBoundary = m.index === 4 || m.index === 7 || m.index === 10;
    if (
      m.isFree ||
      (!isLeagueBoundary && prev && nextCompletedMissions[prev.id]) ||
      totalStarsAfter >= getRequiredStarsForMapLeague(m.index) ||
      doneCountAfter >= getRequiredMissionsForMapLeague(m.index)
    ) {
      nextOwnedMaps.add(m.id);
      if (!newlyUnlockedMapId) newlyUnlockedMapId = m.id;
    }
  }

  // Unlock aircraft #4..#10 STRICTLY via earned Stars ★ along the Star Road (zero ad abuse!)
  const nextOwnedPlanes = new Set<PlaneId>(save.ownedPlanes);
  const newlyUnlockedPlaneIds: PlaneId[] = [];

  for (const p of PLANES) {
    if (nextOwnedPlanes.has(p.id)) continue;
    if (p.isFree || totalStarsAfter >= getRequiredStarsForPlane(p.id)) {
      nextOwnedPlanes.add(p.id);
      newlyUnlockedPlaneIds.push(p.id);
    }
  }

  // Strictly deduct spent purchased missiles from the flown ship's physical bay (zero hidden stockpile,
  // zero free refills on defeat/finish/unlock, and track pickups NEVER count toward hangar stock!)
  const planeBayCap = getMaxMissileStockForPlane(input.planeId);
  const loadedForSortie = Math.min(planeBayCap, Math.max(0, save.missileStock));
  const baseMissilesAfter = isFreeFlight
    ? save.missileStock
    : typeof input.remainingPurchasedMissiles === 'number' &&
      Number.isFinite(input.remainingPurchasedMissiles)
    ? Math.max(0, Math.min(planeBayCap, Math.round(input.remainingPurchasedMissiles)))
    : Math.max(0, loadedForSortie - Math.max(0, input.missilesUsed));

  // Persist consumable armor wear across races & maps (just like spent missiles!):
  // If ship was destroyed -> 0 armor; otherwise keep whatever armor survived the race!
  const nextCurrentArmor: Partial<Record<PlaneId, number>> = { ...(save.currentArmor ?? {}) };
  if (!isFreeFlight) {
    const planeMaxArmor = computePlaneCombatStats(input.planeId, save).maxArmor;
    if (!input.survived) {
      nextCurrentArmor[input.planeId] = 0;
    } else if (
      typeof input.remainingArmor === 'number' &&
      Number.isFinite(input.remainingArmor)
    ) {
      nextCurrentArmor[input.planeId] = Math.max(
        0,
        Math.min(planeMaxArmor, Math.round(input.remainingArmor))
      );
    } else if (
      typeof input.finalArmorPct === 'number' &&
      Number.isFinite(input.finalArmorPct)
    ) {
      nextCurrentArmor[input.planeId] = Math.max(
        0,
        Math.min(planeMaxArmor, Math.round((input.finalArmorPct / 100) * planeMaxArmor))
      );
    }
  }

  const nextSave: PilotSave = {
    ...save,
    flys: save.flys + totalFlysWithModuleBonus,
    ownedPlanes: Array.from(nextOwnedPlanes),
    ownedMaps: Array.from(nextOwnedMaps),
    collectedCards: cardRoll.nextCollected,
    synthesisShards: save.synthesisShards + cardRoll.totalShardsGained,
    missileStock: Math.min(MAX_MISSILE_STOCK, Math.max(0, baseMissilesAfter)),
    currentArmor: nextCurrentArmor,
    totalKills: save.totalKills + input.kills,
    racesCompleted: save.racesCompleted + 1,
    completedMissions: nextCompletedMissions,
    mapStars: nextMapStars,
    mapMedals: nextMapMedals,
    unlockedAliens: Array.from(unlockedAlienSet),
    scannedAliens: Array.from(scannedAlienSet),
    mapWins:
      input.survived && input.reachedFinish && input.placement === 1
        ? { ...save.mapWins, [input.mapId]: (save.mapWins[input.mapId] || 0) + 1 }
        : save.mapWins,
    bestTimesSec:
      nextBest !== undefined ? { ...save.bestTimesSec, [input.mapId]: nextBest } : save.bestTimesSec,
  };

  const canEmergencyRevive = !input.survived && !isFreeFlight;

  return {
    save: nextSave,
    payout: {
      podiumFlys,
      finishFlys,
      killFlys,
      coinFlys,
      ringFlys: coinFlys,
      missionBonusFlys,
      starBonusFlys,
      moduleBonusFlys,
      missionCompleted: effectiveMissionCompleted,
      missionNewlyCompleted,
      missionCurrent: contractEval.objectiveCurrent,
      missionTarget: contractEval.objectiveTarget,
      stars: earnedStars,
      prevBestStars,
      newlyUnlockedMapId,
      newlyUnlockedPlaneIds,
      cardDrops: cardRoll.drops,
      shardsGained: cardRoll.totalShardsGained,
      totalFlys: totalFlysWithModuleBonus,
      isNewRecord,
      cargoMedal: cargoEval?.medal,
      cargoCreditsBonus,
      secretObjectiveCompleted: cargoEval?.secretObjectiveCompleted,
      newlyUnlockedAlienId,
      gameMode,
      canEmergencyRevive,
    },
  };
}

export function decryptAlienCard(
  save: PilotSave,
  creatureId: string,
  lang: AppLang = save.lang ?? 'ru'
): { save: PilotSave; ok: boolean; reason?: string } {
  const creature = getAlienById(creatureId);
  if (!creature) {
    return {
      ok: false,
      save,
      reason: lang === 'en' ? 'Creature entry not found' : 'Запись существа не найдена',
    };
  }
  const existing = new Set<string>(save.unlockedAliens ?? []);
  if (existing.has(creatureId)) {
    return {
      ok: false,
      save,
      reason: lang === 'en' ? 'Already unlocked in Atlas' : 'Уже открыто в Атласе',
    };
  }
  if (save.flys < creature.decryptCredits) {
    return {
      ok: false,
      save,
      reason:
        lang === 'en'
          ? `Need ${creature.decryptCredits} Galactic Credits`
          : `Нужно ${creature.decryptCredits} Галактических кредитов`,
    };
  }
  existing.add(creatureId);
  return {
    ok: true,
    save: {
      ...save,
      flys: save.flys - creature.decryptCredits,
      unlockedAliens: Array.from(existing),
    },
  };
}

export function recordAlienScan(
  save: PilotSave,
  creatureId: string
): { save: PilotSave; newlyUnlocked: boolean } {
  if (!getAlienById(creatureId)) return { save, newlyUnlocked: false };
  const unlocked = new Set<string>(save.unlockedAliens ?? []);
  const scanned = new Set<string>(save.scannedAliens ?? []);
  const newlyUnlocked = !unlocked.has(creatureId);
  unlocked.add(creatureId);
  scanned.add(creatureId);
  return {
    newlyUnlocked,
    save: {
      ...save,
      unlockedAliens: Array.from(unlocked),
      scannedAliens: Array.from(scanned),
    },
  };
}

export function equipAtlasCosmetic(
  save: PilotSave,
  milestoneId: string | null,
  kind: 'livery' | 'trail' | 'emblem'
): { save: PilotSave; ok: boolean } {
  if (milestoneId === null) {
    return {
      ok: true,
      save: {
        ...save,
        equippedLivery: kind === 'livery' ? null : save.equippedLivery ?? null,
        equippedTrail: kind === 'trail' ? null : save.equippedTrail ?? null,
        equippedEmblem: kind === 'emblem' ? null : save.equippedEmblem ?? null,
      },
    };
  }
  const milestone = ATLAS_MILESTONES.find((m) => m.id === milestoneId && m.kind === kind);
  if (!milestone) return { ok: false, save };
  const unlockedSet = new Set<string>(save.unlockedAliens ?? []);
  if (!milestone.checkUnlocked(unlockedSet)) return { ok: false, save };
  return {
    ok: true,
    save: {
      ...save,
      equippedLivery: kind === 'livery' ? milestoneId : save.equippedLivery ?? null,
      equippedTrail: kind === 'trail' ? milestoneId : save.equippedTrail ?? null,
      equippedEmblem: kind === 'emblem' ? milestoneId : save.equippedEmblem ?? null,
    },
  };
}

export interface CrashRecommendation {
  kind:
    | 'upgrade_plane_and_armor'
    | 'upgrade_armor_and_missiles'
    | 'upgrade_armor'
    | 'evade_and_missiles'
    | 'evade_or_next_plane';
  suggestNewPlane: boolean;
  suggestArmor: boolean;
  suggestMissiles: boolean;
  targetHangarStep: 'planes' | 'tuning';
  estimatedWinBoostPct: number;
  title: string;
  message: string;
  ctaLabel: string;
  secondaryArmorLabel?: string;
}

export function getCrashRecommendation(
  save: PilotSave,
  planeId: PlaneId,
  mapId: MapId,
  lang: AppLang = save.lang ?? 'ru'
): CrashRecommendation {
  const plane = getPlaneById(planeId);
  const map = getMapById(mapId);
  const armorLevel = Math.min(MAX_ARMOR_LEVEL, Math.max(0, save.armorLevels[planeId] || 0));
  const needsArmor = armorLevel < MAX_ARMOR_LEVEL;
  const missileCap = getMaxMissileStockForPlane(planeId);
  const needsMissiles = missileCap > 0 && save.missileStock < missileCap;
  const isOldStarter = plane.index <= 2 && map.index >= 3;
  const isUnderTiered = plane.index <= 5 && map.difficultyTier >= plane.index + 2;
  const en = lang === 'en';
  const estBoost = Math.min(
    55,
    (needsArmor ? 24 + (MAX_ARMOR_LEVEL - armorLevel) * 4 : 0) + (needsMissiles ? 18 : 0)
  );

  if (isOldStarter) {
    return {
      kind: 'upgrade_plane_and_armor',
      suggestNewPlane: true,
      suggestArmor: needsArmor,
      suggestMissiles: true,
      targetHangarStep: 'planes',
      estimatedWinBoostPct: Math.max(30, estBoost),
      title: en ? 'SWITCH TO «KESTREL» & UPGRADE ARMOR' : 'ВОЗЬМИТЕ «КРЕЧЕТ» И УСИЛЬТЕ БРОНЮ',
      message: en
        ? 'Your free 3rd jet «Kestrel» flies faster and carries 2 missiles (+30% win chance)! Upgrade armor in Tuning to crush this mission.'
        : 'Бесплатный 3-й корабль «Кречет» быстрее и несёт 2 ракеты (+30% к шансу победы)! Усильте броню в Тюнинге.',
      ctaLabel: en ? 'PICK AIRCRAFT' : 'ВЫБРАТЬ КОРАБЛЬ',
      secondaryArmorLabel: needsArmor ? (en ? 'BUY ARMOR' : 'ДОКУПИТЬ БРОНЮ') : undefined,
    };
  }

  if (isUnderTiered && needsArmor) {
    return {
      kind: 'upgrade_plane_and_armor',
      suggestNewPlane: true,
      suggestArmor: true,
      suggestMissiles: needsMissiles,
      targetHangarStep: 'tuning',
      estimatedWinBoostPct: Math.max(32, estBoost),
      title: en
        ? `REINFORCE ARMOR (+${Math.max(32, estBoost)}% WIN ODDS)`
        : `УСИЛЬТЕ БРОНЮ (+${Math.max(32, estBoost)}% К ПОБЕДЕ)`,
      message: en
        ? `Heavy fire on Track ${map.index}! Upgrade armor${
            needsMissiles ? ' and reload your missile rack' : ''
          } to skyrocket survival.`
        : `Сильный огонь на трассе ${map.index}! Прокачайте броню${
            needsMissiles ? ' и загрузите ракеты на борт' : ''
          } — это резко повысит шанс победы.`,
      ctaLabel: en ? 'ARMOR & MISSILES' : 'БРОНЯ И РАКЕТЫ',
      secondaryArmorLabel: en ? 'AIRCRAFT' : 'КОРАБЛИ',
    };
  }

  if (needsArmor) {
    return {
      kind: needsMissiles ? 'upgrade_armor_and_missiles' : 'upgrade_armor',
      suggestNewPlane: false,
      suggestArmor: true,
      suggestMissiles: needsMissiles,
      targetHangarStep: 'tuning',
      estimatedWinBoostPct: Math.max(25, estBoost),
      title: en
        ? `UPGRADE ARMOR (+${Math.max(25, estBoost)}% WIN CHANCE)`
        : `КУПИТЕ БРОНЮ (+${Math.max(25, estBoost)}% К ШАНСУ ПОБЕДЫ)`,
      message: needsMissiles
        ? en
          ? 'Armor Lv+1 and a full missile rack dramatically raise win odds! Upgrade both in Tuning.'
          : 'Броня + полный боезапас ракет резко повышают шанс пройти карту! Прокачайте их в Тюнинге.'
        : en
        ? 'Your armor broke before the portal. Upgrade armor in Tuning and equip Energy Shield!'
        : 'Броня не выдержала до портала. Прокачайте броню в Тюнинге и поставьте модуль «Энергощит»!',
      ctaLabel: needsMissiles
        ? en
          ? 'ARMOR & MISSILES'
          : 'БРОНЯ И РАКЕТЫ'
        : en
        ? 'BUY ARMOR'
        : 'КУПИТЬ БРОНЮ',
    };
  }

  if (needsMissiles) {
    return {
      kind: 'evade_and_missiles',
      suggestNewPlane: plane.index < 10,
      suggestArmor: false,
      suggestMissiles: true,
      targetHangarStep: 'tuning',
      estimatedWinBoostPct: 20,
      title: en ? 'FULL MISSILES (+20% WIN CHANCE)' : 'ПОЛНЫЙ БОЕЗАПАС РАКЕТ (+20% К ПОБЕДЕ)',
      message: en
        ? 'Armor is maxed — load full missiles in Tuning to take down rivals and bosses cleanly!'
        : 'Броня максимальна — загрузите ракеты в Тюнинге, чтобы уверенно сбивать соперников и боссов!',
      ctaLabel: en ? 'RELOAD MISSILES' : 'ЗАРЯДИТЬ РАКЕТЫ',
    };
  }

  return {
    kind: 'evade_or_next_plane',
    suggestNewPlane: plane.index < 10,
    suggestArmor: false,
    suggestMissiles: false,
    targetHangarStep: plane.index < 10 ? 'planes' : 'tuning',
    estimatedWinBoostPct: 15,
    title: en ? 'DODGE WITH ROLL [Q] & MODULES' : 'БОЧКА [Q], ФОРСАЖ И МОДУЛИ',
    message:
      plane.index < 10
        ? en
          ? 'Equip tactical modules in Cards, dodge incoming missiles with [Q], or unlock your next blueprint ship!'
          : 'Поставьте тактические модули в Карточках, уклоняйтесь бочкой [Q] или откройте следующий корабль чертежами!'
        : en
        ? 'Weave sharply, trigger barrel roll [Q], and unleash full missiles on Boss Helios!'
        : 'Уходите от огня бочкой [Q], держите форсаж и бейте ракетами по Гелиосу!',
    ctaLabel: plane.index < 10 ? (en ? 'OPEN HANGAR' : 'В АНГАР') : en ? 'TUNING' : 'ТЮНИНГ',
  };
}
