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

export const SAVE_KEY = 'sky_afterburner_v2_flys';
export const MAX_ARMOR_LEVEL = 5;
export const MAX_AMMO_CAP = 1500;
export const MAX_MISSILE_STOCK = 10;
export const AMMO_PACK_QTY = 150;
export const AMMO_PACK_COST_FLYS = 65;
export const MISSILE_PACK_QTY = 2;
export const MISSILE_PACK_COST_FLYS = 135;
export const KILL_BONUS_FLYS = 30;
export const FLYS_PER_COIN = 10;
export const FREE_MAP_IDS: MapId[] = MAPS.map((m) => m.id);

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
  bestTimesSec: Partial<Record<MapId, number>>;
  totalKills: number;
  racesCompleted: number;
  muted: boolean;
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
  ammoUsed: number;
  missilesUsed: number;
}

export interface RacePayout {
  podiumFlys: number; // 0 if 4th-6th or destroyed!
  killFlys: number;
  coinFlys: number; // ALWAYS kept from Flys coins collected along the route!
  ringFlys: number; // alias of coinFlys
  totalFlys: number;
  isNewRecord: boolean;
}

export function createDefaultSave(): PilotSave {
  return {
    flys: 280,
    ownedPlanes: ['strizh_1', 'korsar_2'], // First 2 aircraft FREE!
    ownedMaps: [...FREE_MAP_IDS], // All 10 maps FREE!
    selectedPlaneId: 'strizh_1',
    selectedMapId: 'canyon',
    ammo: 999,
    missileStock: 4,
    armorLevels: {},
    missileRackBonus: {},
    mapWins: {},
    bestTimesSec: {},
    totalKills: 0,
    racesCompleted: 0,
    muted: false,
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

    const owned = new Set<PlaneId>(['strizh_1', 'korsar_2']);
    if (Array.isArray(parsed.ownedPlanes)) {
      for (const id of parsed.ownedPlanes) {
        if (PLANES.some((p) => p.id === id)) owned.add(id as PlaneId);
      }
    }
    const ownedMaps = new Set<MapId>(FREE_MAP_IDS);
    if (Array.isArray(parsed.ownedMaps)) {
      for (const id of parsed.ownedMaps) {
        if (MAPS.some((m) => m.id === id)) ownedMaps.add(id as MapId);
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
      bestTimesSec: safeObj(parsed.bestTimesSec),
      totalKills: safeInt(parsed.totalKills, def.totalKills),
      racesCompleted: safeInt(parsed.racesCompleted, def.racesCompleted),
      muted: Boolean(parsed.muted),
      lang: parsed.lang === 'en' || parsed.lang === 'ru' ? parsed.lang : def.lang,
    };
  } catch {
    return def;
  }
}

export function savePilotSave(save: PilotSave): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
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
  const tierFactor = 1 + (p.index - 1) * 0.14;
  return Math.round((140 + currentLevel * 125) * tierFactor);
}

/**
 * Combat damage model:
 * While Armor > 0, Armor absorbs 78% of incoming damage while HP takes 22% bleed.
 * Once Armor reaches 0, remaining overflow and subsequent hits deal 100% to HP.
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
    const desiredArmorAbsorb = dmg * 0.78;
    if (armor >= desiredArmorAbsorb) {
      armorLost = desiredArmorAbsorb;
      hpLost = dmg * 0.22;
      armor -= armorLost;
      hp -= hpLost;
    } else {
      armorLost = armor;
      const unabsorbed = dmg - armor;
      armor = 0;
      hpLost = unabsorbed;
      hp -= hpLost;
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

export function buyPlaneWithFlys(
  save: PilotSave,
  planeId: PlaneId,
  lang: AppLang = save.lang ?? 'ru'
): { save: PilotSave; ok: boolean; reason?: string } {
  if (save.ownedPlanes.includes(planeId)) {
    return { ok: true, save: { ...save, selectedPlaneId: planeId } };
  }
  const p = getPlaneById(planeId);
  if (save.flys < p.priceFlys) {
    const missing = p.priceFlys - save.flys;
    return {
      ok: false,
      save,
      reason: lang === 'en' ? `Need ${missing} more Flys` : `Не хватает ${missing} Flys`,
    };
  }
  return {
    ok: true,
    save: {
      ...save,
      flys: save.flys - p.priceFlys,
      ownedPlanes: [...save.ownedPlanes, planeId],
      selectedPlaneId: planeId,
      missileStock: p.hasMissiles ? Math.max(save.missileStock, p.baseMissileCapacity) : save.missileStock,
    },
  };
}

export function buyMapWithFlys(
  save: PilotSave,
  mapId: MapId,
  lang: AppLang = save.lang ?? 'ru'
): { save: PilotSave; ok: boolean; reason?: string } {
  const m = getMapById(mapId);
  if (m.isFree || save.ownedMaps.includes(mapId)) {
    return {
      ok: true,
      save: {
        ...save,
        ownedMaps: save.ownedMaps.includes(mapId) ? save.ownedMaps : [...save.ownedMaps, mapId],
        selectedMapId: mapId,
      },
    };
  }
  if (save.flys < m.priceFlys) {
    const missing = m.priceFlys - save.flys;
    return {
      ok: false,
      save,
      reason: lang === 'en' ? `Need ${missing} more Flys` : `Не хватает ${missing} Flys`,
    };
  }
  return {
    ok: true,
    save: {
      ...save,
      flys: save.flys - m.priceFlys,
      ownedMaps: [...save.ownedMaps, mapId],
      selectedMapId: mapId,
    },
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
          ? 'Missiles unlock from the 3rd jet «Typhoon»'
          : 'Ракеты открываются с 3-го самолёта «Тайфун»',
    };
  }
  if (save.missileStock >= cap) {
    return {
      ok: false,
      save,
      reason:
        cap < MAX_MISSILE_STOCK
          ? lang === 'en'
            ? `Stock full (${cap}/${cap}). Up to 10 missiles from 4th «Hawk»`
            : `Запас полон (${cap}/${cap}). До 10 ракет с 4-го самолёта «Ястреб»`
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
    return { ok: false, save, reason: lang === 'en' ? 'Unlock this aircraft first' : 'Сначала купите этот самолёт' };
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

export function purchaseFlysPack(
  save: PilotSave,
  packId: string
): { save: PilotSave; ok: boolean } {
  const pack = FLYS_STORE_PACKS.find((f) => f.id === packId);
  if (!pack) return { ok: false, save };
  return {
    ok: true,
    save: {
      ...save,
      flys: save.flys + pack.flysGrant,
      missileStock: Math.min(MAX_MISSILE_STOCK, save.missileStock + (pack.bonusMissiles || 0)),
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

  const killFlys = input.kills * KILL_BONUS_FLYS;
  const coins = Math.max(0, input.coinsCollected ?? input.ringsPassed ?? 0);
  const coinFlys = coins * FLYS_PER_COIN;
  const totalFlys = podiumFlys + killFlys + coinFlys;

  const prevBest = save.bestTimesSec[input.mapId];
  const isNewRecord =
    input.survived &&
    input.reachedFinish &&
    (prevBest === undefined || input.finishTimeSec < prevBest);

  const nextBest = isNewRecord ? input.finishTimeSec : prevBest;

  const nextSave: PilotSave = {
    ...save,
    flys: save.flys + totalFlys,
    // Missiles consumed per salvo launch
    missileStock: Math.max(0, save.missileStock - Math.max(0, input.missilesUsed)),
    totalKills: save.totalKills + input.kills,
    racesCompleted: save.racesCompleted + 1,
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
      killFlys,
      coinFlys,
      ringFlys: coinFlys,
      totalFlys,
      isNewRecord,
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
  const isUnderTiered = plane.index <= 5 && map.index >= plane.index + 3;
  const en = lang === 'en';

  if (isOldStarter) {
    return {
      kind: 'upgrade_plane_and_armor',
      suggestNewPlane: true,
      suggestArmor: needsArmor,
      suggestMissiles: true,
      targetHangarStep: 'planes',
      title: en ? 'UPGRADE AIRCRAFT & ARMOR' : 'КУПИТЕ НОВЫЙ САМОЛЁТ И БРОНЮ',
      message: en
        ? 'Chances of reaching the finish in a starter prop plane are very low. Buy a faster jet with missiles and reinforce hull armor — that will carry you to the finish!'
        : 'На старом самолёте шансы дойти до финиша очень низкие. Купите новый самолёт с ракетами и докупите броню — так вы точно дойдёте до финиша!',
      ctaLabel: en ? 'NEW AIRCRAFT' : 'НОВЫЙ САМОЛЁТ',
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
      title: en ? 'BUY ARMOR & STRONGER AIRCRAFT' : 'ДОКУПИТЕ БРОНЮ И НОВЫЙ САМОЛЁТ',
      message: en
        ? `This tough track demands heavier protection. Buy hull armor${
            needsMissiles ? ' and restock missiles to raise your win odds' : ''
          }, or unlock a higher-tier jet.`
        : `Для этой трассы нужна усиленная защита. Докупите броню${
            needsMissiles ? ' и ракеты (повышают шанс победы)' : ''
          } или возьмите более новый самолёт!`,
      ctaLabel: en ? 'BUY ARMOR & MISSILES' : 'ДОКУПИТЬ БРОНЮ',
      secondaryArmorLabel: en ? 'AIRCRAFT SHOP' : 'НОВЫЙ САМОЛЁТ',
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

