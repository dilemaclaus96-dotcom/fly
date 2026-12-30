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

export const SAVE_KEY = 'sky_afterburner_v2_flys';
export const MAX_ARMOR_LEVEL = 5;
export const MAX_AMMO_CAP = 1500;
export const MAX_MISSILE_STOCK = 10;
export const AMMO_PACK_QTY = 150;
export const AMMO_PACK_COST_FLYS = 65;
export const MISSILE_PACK_QTY = 2;
export const MISSILE_PACK_COST_FLYS = 120;
export const KILL_BONUS_FLYS = 40;
export const FLYS_PER_COIN = 10;
export const MAX_MAP_MISSILE_PICKUPS = 4;
export const FREE_MAP_IDS: MapId[] = MAPS.filter((m) => m.isFree).map((m) => m.id);
export const FREE_PLANE_IDS: PlaneId[] = PLANES.filter((p) => p.isFree).map((p) => p.id);

/**
 * Temporary testing toggle: opens all 10 aircraft and all 30 maps immediately.
 * Flip back to `false` after playtesting to restore normal mission progression cleanly.
 */
export const UNLOCK_ALL_FOR_TESTING = true;

/**
 * Computes collectible in-flight missile pickup count per track (strictly <= 4).
 * Scales cleanly with track difficulty tier & course length; track pickups are
 * single-race temporary ammo only and NEVER accumulate into persistent Hangar reserve.
 */
export function computeMapMissilePickupCount(
  courseLengthMeters: number,
  difficultyTier: number
): number {
  if (difficultyTier <= 2 || courseLengthMeters < 7800) return 2;
  if (difficultyTier <= 4 || courseLengthMeters < 9600) return 3;
  if (difficultyTier <= 6 || courseLengthMeters < 11400) return 4;
  return MAX_MAP_MISSILE_PICKUPS;
}

/**
 * Enforces strict in-flight missile rack capacity:
 * - Track pickups never overfill past `carryCap` (2 or 4 depending on aircraft).
 * - If rack is already full (missiles not fired yet), collection is declined so rack stays capped.
 * - After firing a salvo (`currentMissiles < carryCap`), track pickups refill open hardpoints +1 at a time.
 */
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
  ammo: number;
  missileStock: number;
  armorLevels: Partial<Record<PlaneId, number>>; // 0..5 per plane
  missileRackBonus: Partial<Record<PlaneId, number>>;
  mapWins: Partial<Record<MapId, number>>;
  completedMissions: Partial<Record<MapId, boolean>>;
  mapMedals?: Partial<Record<MapId, CargoMedal>>;
  unlockedAliens?: string[];
  scannedAliens?: string[];
  equippedLivery?: string | null;
  equippedTrail?: string | null;
  equippedEmblem?: string | null;
  bestTimesSec: Partial<Record<MapId, number>>;
  totalKills: number;
  racesCompleted: number;
  adPackProgress: Partial<Record<string, number>>;
  muted: boolean;
  musicMuted: boolean;
  lang: AppLang;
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
  boostTimeSec?: number;
  obstacleHits?: number;
  missilesCollected?: number;
  ammoUsed: number;
  missilesUsed: number;
  // Cargo Heist & Alien Scan fields (optional for backwards-compatible tests)
  cargoDelivered?: boolean;
  cargoIntegrity?: number;
  stealsSuffered?: number;
  alienScannedId?: string | null;
}

export interface MissionEvaluation {
  completed: boolean;
  current: number;
  target: number;
}

export interface RacePayout {
  podiumFlys: number; // Podium 1st-3rd prize (0 on 4th-6th or crash)
  finishFlys: number; // Completion reward for reaching the finish line in 4th-6th
  killFlys: number;
  coinFlys: number; // ALWAYS kept from Flys coins collected along the route!
  ringFlys: number; // alias of coinFlys
  missionBonusFlys: number;
  missionCompleted: boolean;
  missionNewlyCompleted: boolean;
  missionCurrent: number;
  missionTarget: number;
  newlyUnlockedMapId: MapId | null;
  newlyUnlockedPlaneIds: PlaneId[];
  totalFlys: number;
  isNewRecord: boolean;
  // Cargo Heist & Atlas additions
  cargoMedal?: CargoMedal;
  cargoCreditsBonus?: number;
  secretObjectiveCompleted?: boolean;
  newlyUnlockedAlienId?: string | null;
}

export function createDefaultSave(): PilotSave {
  return {
    flys: 280,
    ownedPlanes: UNLOCK_ALL_FOR_TESTING ? PLANES.map((p) => p.id) : [...FREE_PLANE_IDS],
    ownedMaps: UNLOCK_ALL_FOR_TESTING ? MAPS.map((m) => m.id) : [...FREE_MAP_IDS],
    selectedPlaneId: 'strizh_1',
    selectedMapId: 'canyon',
    ammo: 999,
    missileStock: 4,
    armorLevels: {},
    missileRackBonus: {},
    mapWins: {},
    completedMissions: {},
    mapMedals: {},
    unlockedAliens: ['alien_01_lumen_moth'], // 1 starter Atlas entry so players immediately see holographic showcase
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
    if (parsed.completedMissions && typeof parsed.completedMissions === 'object' && !Array.isArray(parsed.completedMissions)) {
      for (const m of MAPS) {
        if ((parsed.completedMissions as Record<string, unknown>)[m.id] === true) {
          completedMissions[m.id] = true;
        }
      }
    }
    const completedCount = Object.values(completedMissions).filter(Boolean).length;

    const owned = new Set<PlaneId>(
      UNLOCK_ALL_FOR_TESTING ? PLANES.map((p) => p.id) : FREE_PLANE_IDS
    );
    for (const p of PLANES) {
      if (!p.isFree && (p.unlockMissionsRequired ?? 0) > 0 && completedCount >= (p.unlockMissionsRequired ?? 0)) {
        owned.add(p.id);
      }
    }
    if (Array.isArray(parsed.ownedPlanes)) {
      for (const id of parsed.ownedPlanes) {
        if (PLANES.some((p) => p.id === id)) owned.add(id as PlaneId);
      }
    }

    const ownedMaps = new Set<MapId>(
      UNLOCK_ALL_FOR_TESTING ? MAPS.map((m) => m.id) : FREE_MAP_IDS
    );
    for (let i = 0; i < MAPS.length; i++) {
      const m = MAPS[i];
      const prev = i > 0 ? MAPS[i - 1] : null;
      if (completedMissions[m.id] || (prev && completedMissions[prev.id])) {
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
      ammo: safeInt(parsed.ammo, def.ammo, 0, MAX_AMMO_CAP),
      missileStock: safeInt(parsed.missileStock, def.missileStock, 0, MAX_MISSILE_STOCK),
      armorLevels: safeObj(parsed.armorLevels),
      missileRackBonus: safeObj(parsed.missileRackBonus),
      mapWins: safeObj(parsed.mapWins),
      completedMissions,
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
            const raw = (parsed.adPackProgress as Record<string, unknown>)[pack.id];
            if (typeof raw === 'number' && Number.isFinite(raw)) {
              const clamped = Math.max(0, Math.min(pack.adsRequired - 1, Math.floor(raw)));
              if (clamped > 0) clean[pack.id] = clamped;
            }
          }
        }
        return clean;
      })(),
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
    // While UNLOCK_ALL_FOR_TESTING is active, only persist genuinely earned planes/maps
    // so flipping the toggle back to false cleanly re-locks un-earned content.
    const toStore: PilotSave = UNLOCK_ALL_FOR_TESTING
      ? {
          ...save,
          ownedPlanes: PLANES.filter(
            (p) =>
              p.isFree ||
              ((p.unlockMissionsRequired ?? 0) > 0 &&
                getCompletedMissionCount(save) >= (p.unlockMissionsRequired ?? 0))
          ).map((p) => p.id),
          ownedMaps: MAPS.filter((m, idx) => {
            if (m.isFree || m.index <= 3) return true;
            if (save.completedMissions?.[m.id]) return true;
            const prev = idx > 0 ? MAPS[idx - 1] : null;
            return Boolean(prev && save.completedMissions?.[prev.id]);
          }).map((m) => m.id),
        }
      : save;
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(toStore));
  } catch {
    // ignore storage quota errors
  }
}

export function getMaxMissileStockForPlane(planeId: PlaneId): number {
  const p = getPlaneById(planeId);
  if (!p.hasMissiles) return 0;
  // Reserve expansion up to 10 missiles unlocks starting from the 4th aircraft («Ястреб»)
  return p.index >= 4 ? MAX_MISSILE_STOCK : p.baseMissileCapacity;
}

export function computePlaneCombatStats(planeId: PlaneId, save: PilotSave): ComputedCombatStats {
  const p = getPlaneById(planeId);
  const armorLv = Math.min(MAX_ARMOR_LEVEL, Math.max(0, save.armorLevels[planeId] || 0));
  const missileCarryCap = p.hasMissiles ? p.baseMissileCapacity : 0;

  return {
    topSpeedKmh: p.baseSpeedKmh,
    boostSpeedKmh: p.boostSpeedKmh,
    handling: p.handling,
    fireRatePerSec: p.fireRatePerSec,
    bulletDamage: p.bulletDamage,
    hasMissiles: p.hasMissiles,
    salvoSize: p.salvoSize,
    missileCarryCap,
    maxArmor: p.baseArmor + armorLv * 18,
    maxHp: p.baseHp,
    armorLevel: armorLv,
  };
}

export function getArmorUpgradeCostFlys(planeId: PlaneId, currentLevel: number): number {
  const p = getPlaneById(planeId);
  const tierFactor = 1 + (p.index - 1) * 0.12;
  return Math.round((115 + currentLevel * 100) * tierFactor);
}

/**
 * Combat damage model (100% Armor-First):
 * While Armor > 0, Armor absorbs 100% of incoming damage (zero HP bleed!).
 * Only once Armor reaches 0 does overflow and subsequent damage hit HP.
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

export function isMapUnlocked(
  save: Pick<PilotSave, 'completedMissions' | 'ownedMaps'>,
  mapId: MapId
): boolean {
  const idx = MAPS.findIndex((m) => m.id === mapId);
  if (idx < 0) return false;
  if (UNLOCK_ALL_FOR_TESTING) return true;
  const map = MAPS[idx];
  if (map.isFree || map.index <= 3) return true;
  if (save.completedMissions?.[mapId]) return true;
  const prev = MAPS[idx - 1];
  return Boolean(prev && save.completedMissions?.[prev.id]);
}

export function isPlaneUnlockedByMissions(
  save: Pick<PilotSave, 'completedMissions' | 'ownedPlanes'>,
  planeId: PlaneId
): boolean {
  if (UNLOCK_ALL_FOR_TESTING) return true;
  const p = getPlaneById(planeId);
  if (p.isFree || save.ownedPlanes.includes(planeId)) return true;
  const req = p.unlockMissionsRequired ?? 0;
  return req <= 0 || getCompletedMissionCount(save) >= req;
}

export function getNextLockedPlane(save: Pick<PilotSave, 'completedMissions' | 'ownedPlanes'>) {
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
  const p = getPlaneById(planeId);
  const req = p.unlockMissionsRequired ?? 1;
  const done = getCompletedMissionCount(save);
  return {
    ok: false,
    save,
    reason:
      lang === 'en'
        ? `Complete ${req} missions to unlock (${done}/${req})`
        : `Выполните ${req} миссий для открытия (${done}/${req})`,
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
  const prevIdx = Math.max(1, m.index - 1);
  return {
    ok: false,
    save,
    reason:
      lang === 'en'
        ? `Complete Track ${prevIdx} mission first`
        : `Сначала выполните миссию трассы ${prevIdx}`,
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
  if (save.missileStock >= cap) {
    return {
      ok: false,
      save,
      reason:
        cap < MAX_MISSILE_STOCK
          ? lang === 'en'
            ? `Stock full (${cap}/${cap}). Up to 10 missiles from 4th «Altair»`
            : `Запас полон (${cap}/${cap}). До 10 ракет с 4-го самолёта «Альтаир»`
          : lang === 'en'
          ? `Missile stock full (${MAX_MISSILE_STOCK}/${MAX_MISSILE_STOCK})`
          : `Запас ракет полон (${MAX_MISSILE_STOCK}/${MAX_MISSILE_STOCK})`,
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
      missileStock: Math.min(cap, save.missileStock + MISSILE_PACK_QTY),
    },
  };
}

export function upgradePlaneArmor(
  save: PilotSave,
  planeId: PlaneId,
  lang: AppLang = save.lang ?? 'ru'
): { save: PilotSave; ok: boolean; reason?: string } {
  if (!save.ownedPlanes.includes(planeId)) {
    return { ok: false, save, reason: lang === 'en' ? 'Unlock this aircraft via missions first' : 'Сначала откройте этот самолёт миссиями' };
  }
  const lv = save.armorLevels[planeId] || 0;
  if (lv >= MAX_ARMOR_LEVEL) {
    return { ok: false, save, reason: lang === 'en' ? 'Maximum armor reached' : 'Максимальная броня' };
  }
  const cost = getArmorUpgradeCostFlys(planeId, lv);
  if (save.flys < cost) {
    return { ok: false, save, reason: lang === 'en' ? 'Not enough Flys' : 'Недостаточно Flys' };
  }
  return {
    ok: true,
    save: {
      ...save,
      flys: save.flys - cost,
      armorLevels: {
        ...save.armorLevels,
        [planeId]: lv + 1,
      },
    },
  };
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

export function purchaseFlysPack(save: PilotSave, packId: string): AdPackWatchResult {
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
        missileStock: Math.min(MAX_MISSILE_STOCK, save.missileStock + missilesGranted),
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
    },
  };
}

export function grantAdBonusFlys(save: PilotSave, bonusFlys: number): PilotSave {
  const grant = Math.max(0, Math.round(bonusFlys));
  if (grant <= 0) return save;
  return {
    ...save,
    flys: save.flys + grant,
  };
}

export function evaluateRaceFinish(
  save: PilotSave,
  input: RaceFinishInput
): { save: PilotSave; payout: RacePayout } {
  const map = getMapById(input.mapId);
  const podiumFlys =
    input.survived && input.reachedFinish && input.placement >= 1 && input.placement <= 3
      ? map.podiumFlys[input.placement - 1]
      : 0;

  // Reward crossing the finish line even outside the podium (4th..6th) so kids always earn visible progress
  const finishRatio =
    input.placement === 4 ? 0.6 : input.placement === 5 ? 0.45 : input.placement >= 6 ? 0.32 : 0;
  const finishFlys =
    input.survived && input.reachedFinish && input.placement >= 4
      ? Math.max(25, Math.round((map.podiumFlys[2] * finishRatio) / 5) * 5)
      : 0;

  const killFlys = input.kills * KILL_BONUS_FLYS;
  const coins = Math.max(0, input.coinsCollected ?? input.ringsPassed ?? 0);
  const encounterFlys = Math.max(0, Math.round(input.encounterFlys ?? 0));
  const coinFlys = coins * FLYS_PER_COIN + encounterFlys;

  const missionEval = evaluateMissionProgress(input.mapId, input);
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
    missionEval.completed || (cargoEval !== null && cargoEval.medal !== 'none');
  const alreadyCompleted = Boolean(save.completedMissions?.[input.mapId]);
  const missionNewlyCompleted = effectiveMissionCompleted && !alreadyCompleted;
  const missionBonusFlys = missionNewlyCompleted ? map.mission.bonusFlys : 0;
  const cargoCreditsBonus = cargoEval ? cargoEval.totalCargoBonus : 0;

  const totalFlys =
    podiumFlys + finishFlys + killFlys + coinFlys + missionBonusFlys + cargoCreditsBonus;

  const prevBest = save.bestTimesSec[input.mapId];
  const isNewRecord =
    input.survived &&
    input.reachedFinish &&
    (prevBest === undefined || input.finishTimeSec < prevBest);

  const nextBest = isNewRecord ? input.finishTimeSec : prevBest;

  const nextCompletedMissions: Partial<Record<MapId, boolean>> = effectiveMissionCompleted
    ? { ...(save.completedMissions ?? {}), [input.mapId]: true }
    : { ...(save.completedMissions ?? {}) };

  const nextMapMedals: Partial<Record<MapId, CargoMedal>> = { ...(save.mapMedals ?? {}) };
  if (cargoEval && cargoEval.medal !== 'none') {
    nextMapMedals[input.mapId] = pickBetterMedal(nextMapMedals[input.mapId], cargoEval.medal);
  }

  // Record newly scanned alien creature OR 1st-place Portal Victory creature card in the Galactic Atlas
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
  if (input.survived && input.reachedFinish && input.placement === 1 && getAlienById(cargoMission.creatureId)) {
    if (!unlockedAlienSet.has(cargoMission.creatureId)) {
      unlockedAlienSet.add(cargoMission.creatureId);
      if (!newlyUnlockedAlienId) {
        newlyUnlockedAlienId = cargoMission.creatureId;
      }
    }
  }

  // Unlock next sequential track upon completing this track's mission (or Bronze cargo delivery)
  const nextOwnedMaps = new Set<MapId>(save.ownedMaps);
  let newlyUnlockedMapId: MapId | null = null;
  if (effectiveMissionCompleted) {
    const curIdx = MAPS.findIndex((m) => m.id === input.mapId);
    const nextMap = curIdx >= 0 && curIdx + 1 < MAPS.length ? MAPS[curIdx + 1] : null;
    if (nextMap && !nextOwnedMaps.has(nextMap.id)) {
      nextOwnedMaps.add(nextMap.id);
      newlyUnlockedMapId = nextMap.id;
    }
  }

  // Auto-unlock aircraft strictly when total completed missions reaches requirement
  const totalMissionsDone = Object.values(nextCompletedMissions).filter(Boolean).length;
  const nextOwnedPlanes = new Set<PlaneId>(save.ownedPlanes);
  const newlyUnlockedPlaneIds: PlaneId[] = [];
  let bonusMissileReserve = 0;
  for (const p of PLANES) {
    const req = p.unlockMissionsRequired ?? 0;
    if (!nextOwnedPlanes.has(p.id) && (p.isFree || (req > 0 && totalMissionsDone >= req))) {
      nextOwnedPlanes.add(p.id);
      newlyUnlockedPlaneIds.push(p.id);
      if (p.hasMissiles) {
        bonusMissileReserve = Math.max(bonusMissileReserve, p.baseMissileCapacity);
      }
    }
  }

  const baseMissilesAfter = Math.max(0, save.missileStock - Math.max(0, input.missilesUsed));
  const nextSave: PilotSave = {
    ...save,
    flys: save.flys + totalFlys,
    ownedPlanes: Array.from(nextOwnedPlanes),
    ownedMaps: Array.from(nextOwnedMaps),
    missileStock: Math.min(MAX_MISSILE_STOCK, Math.max(baseMissilesAfter, bonusMissileReserve)),
    totalKills: save.totalKills + input.kills,
    racesCompleted: save.racesCompleted + 1,
    completedMissions: nextCompletedMissions,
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

  return {
    save: nextSave,
    payout: {
      podiumFlys,
      finishFlys,
      killFlys,
      coinFlys,
      ringFlys: coinFlys,
      missionBonusFlys,
      missionCompleted: effectiveMissionCompleted,
      missionNewlyCompleted,
      missionCurrent: missionEval.current,
      missionTarget: missionEval.target,
      newlyUnlockedMapId,
      newlyUnlockedPlaneIds,
      totalFlys,
      isNewRecord,
      cargoMedal: cargoEval?.medal,
      cargoCreditsBonus,
      secretObjectiveCompleted: cargoEval?.secretObjectiveCompleted,
      newlyUnlockedAlienId,
    },
  };
}

/**
 * Transparent direct decryption of a chosen Galactic Atlas creature card using Galactic Credits.
 * No random paid lootboxes — the player chooses exactly which species entry to unlock.
 */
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
  const isOldStarter = plane.index <= 2;
  const isUnderTiered = plane.index <= 5 && map.difficultyTier >= plane.index + 3;
  const en = lang === 'en';

  if (isOldStarter) {
    return {
      kind: 'upgrade_plane_and_armor',
      suggestNewPlane: true,
      suggestArmor: needsArmor,
      suggestMissiles: true,
      targetHangarStep: 'planes',
      title: en ? 'SWITCH TO «TYPHOON» & UPGRADE ARMOR' : 'ВОЗЬМИТЕ «ТАЙФУН» И УСИЛЬТЕ БРОНЮ',
      message: en
        ? 'Your 3rd free jet «Typhoon» carries homing missiles and flies much faster! Switch to it and upgrade hull armor to dominate tough tracks.'
        : 'Бесплатный 3-й истребитель «Тайфун» быстрее и оснащён ракетами! Выберите его и усильте броню корпуса для победы.',
      ctaLabel: en ? 'PICK AIRCRAFT' : 'ВЫБРАТЬ САМОЛЁТ',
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
      title: en ? 'REINFORCE ARMOR FOR THIS TRACK' : 'ДОКУПИТЕ БРОНЮ ДЛЯ ЭТОЙ ТРАССЫ',
      message: en
        ? `This track hits hard. Upgrade hull armor${
            needsMissiles ? ' and restock missiles' : ''
          }, and complete more missions to unlock stronger jets.`
        : `На этой трассе высокий урон. Усильте броню${
            needsMissiles ? ' и докупите ракеты' : ''
          }, а новые самолёты откроются за выполнение миссий!`,
      ctaLabel: en ? 'BUY ARMOR & MISSILES' : 'ДОКУПИТЬ БРОНЮ',
      secondaryArmorLabel: en ? 'AIRCRAFT' : 'САМОЛЁТЫ',
    };
  }

  if (needsArmor) {
    return {
      kind: needsMissiles ? 'upgrade_armor_and_missiles' : 'upgrade_armor',
      suggestNewPlane: false,
      suggestArmor: true,
      suggestMissiles: needsMissiles,
      targetHangarStep: 'tuning',
      title: en
        ? 'BUY ARMOR TO REACH THE FINISH'
        : 'ДОКУПИТЕ БРОНЮ, ЧТОБЫ ДОЙТИ ДО ФИНИША',
      message: needsMissiles
        ? en
          ? 'Your armor broke under heavy fire before the finish. Reinforce hull armor, restock missiles to boost win odds, and dodge with maneuvers + afterburner!'
          : 'Броня закончилась под огнём к финишу. Докупите броню корпуса и ракеты (повышают шанс победы), а в полёте уклоняйтесь маневрами и форсажем!'
        : en
        ? 'Your armor broke under heavy fire before the finish. Buy hull armor in Tuning and evade incoming attacks with maneuvers + afterburner!'
        : 'Броня закончилась под огнём к финишу. Докупите броню корпуса в тюнинге и избегайте ударов маневрами с форсажем!',
      ctaLabel: needsMissiles
        ? en
          ? 'ARMOR & MISSILES'
          : 'БРОНЯ И РАКЕТЫ'
        : en
        ? 'BUY ARMOR'
        : 'ДОКУПИТЬ БРОНЮ',
    };
  }

  if (needsMissiles) {
    return {
      kind: 'evade_and_missiles',
      suggestNewPlane: plane.index < 10,
      suggestArmor: false,
      suggestMissiles: true,
      targetHangarStep: 'tuning',
      title: en ? 'RESTOCK MISSILES & EVADE' : 'ДОКУПИТЕ РАКЕТЫ И МАНЕВРИРУЙТЕ',
      message: en
        ? 'Hull armor is maxed — restock missiles to improve your win odds and dodge fire using sharp turns, afterburner, and barrel roll [Q].'
        : 'Броня максимальна — докупите ракеты для победы и чаще уклоняйтесь маневрами, форсажем и бочкой [Q]!',
      ctaLabel: en ? 'BUY MISSILES' : 'ДОКУПИТЬ РАКЕТЫ',
    };
  }

  return {
    kind: 'evade_or_next_plane',
    suggestNewPlane: plane.index < 10,
    suggestArmor: false,
    suggestMissiles: false,
    targetHangarStep: plane.index < 10 ? 'planes' : 'tuning',
    title: en ? 'DODGE WITH MANEUVERS & BOOST' : 'МАНЕВРИРУЙТЕ И ВКЛЮЧАЙТЕ ФОРСАЖ',
    message:
      plane.index < 10
        ? en
          ? 'Use sharp maneuvers, barrel roll [Q], and afterburner to evade hits — or unlock a faster aircraft!'
          : 'Избегайте ударов активными маневрами, бочкой [Q] и форсажем, либо откройте более быстрый самолёт!'
        : en
        ? 'Weave sharply, trigger barrel roll [Q], and engage afterburner to slip past missiles to the finish!'
        : 'Уходите от огня резкими маневрами, бочкой [Q] и форсажем на финишном рывке!',
    ctaLabel: plane.index < 10 ? (en ? 'NEW AIRCRAFT' : 'НОВЫЙ САМОЛЁТ') : en ? 'TUNING' : 'В ТЮНИНГ',
  };
}

