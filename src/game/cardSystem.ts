import { MapId, PLANES, PlaneId } from './airCatalog';
import type { AppLang } from './airI18n';

export type CardRarity = 'rare' | 'epic' | 'mythic' | 'legendary';
export type CardKind = 'blueprint' | 'module';

export type ModuleEffectId =
  | 'energy_shield'
  | 'nano_repair'
  | 'armor_plating'
  | 'capsule_magnet'
  | 'reactor_cell'
  | 'twin_warhead';

export interface CollectibleCardDef {
  id: string;
  number: number; // 1..6
  kind: CardKind;
  rarity: CardRarity;
  titleRu: string;
  titleEn: string;
  subtitleRu: string;
  subtitleEn: string;
  descRu: string;
  descEn: string;
  shipId?: PlaneId;
  partIndex?: number;
  partCode?: string;
  moduleId?: ModuleEffectId;
  accentHex: string;
  imageSrc?: string;
  protectsRu?: string;
  protectsEn?: string;
  priceFlys: number;
  shardValue: number;
  craftCost: number;
}

export interface CardRarityMeta {
  rarity: CardRarity;
  labelRu: string;
  labelEn: string;
  borderHex: string;
  glowHex: string;
  badgeBgCss: string;
  textHex: string;
  shardValue: number;
  craftCost: number;
}

export const CARD_RARITY_META: Record<CardRarity, CardRarityMeta> = {
  rare: {
    rarity: 'rare',
    labelRu: 'Базовый',
    labelEn: 'Core',
    borderHex: '#38bdf8',
    glowHex: 'rgba(56, 189, 248, 0.36)',
    badgeBgCss: 'rgba(14, 116, 144, 0.42)',
    textHex: '#7dd3fc',
    shardValue: 20,
    craftCost: 45,
  },
  epic: {
    rarity: 'epic',
    labelRu: 'Усиленный',
    labelEn: 'Tactical',
    borderHex: '#60a5fa',
    glowHex: 'rgba(96, 165, 250, 0.4)',
    badgeBgCss: 'rgba(30, 64, 175, 0.45)',
    textHex: '#93c5fd',
    shardValue: 35,
    craftCost: 90,
  },
  mythic: {
    rarity: 'mythic',
    labelRu: 'Элитный',
    labelEn: 'Elite',
    borderHex: '#a855f7',
    glowHex: 'rgba(168, 85, 247, 0.45)',
    badgeBgCss: 'rgba(107, 33, 168, 0.48)',
    textHex: '#d8b4fe',
    shardValue: 55,
    craftCost: 150,
  },
  legendary: {
    rarity: 'legendary',
    labelRu: 'Топ-модуль',
    labelEn: 'Apex',
    borderHex: '#f59e0b',
    glowHex: 'rgba(245, 158, 11, 0.48)',
    badgeBgCss: 'rgba(146, 64, 14, 0.52)',
    textHex: '#fde68a',
    shardValue: 80,
    craftCost: 240,
  },
};

export const MAX_EQUIPPED_MODULES = 1;
export const AD_CAPSULE_COOLDOWN_MS = 10 * 60 * 1000;
export const MAX_TOTAL_STARS = 30;

/**
 * Pure skill-based «Star Road» ship unlock thresholds (0% ad abuse!).
 * Stars ★ are earned ONLY by flying & completing missions across the 10 maps (1★–3★ per map).
 */
export const SHIP_UNLOCK_STARS: Record<PlaneId, number> = {
  strizh_1: 0,
  korsar_2: 0,
  typhoon_s: 0,
  yastreb_m: 3,    // #4 Альтаир
  valkyrie_gt: 6,  // #5 Нова
  buran_9: 10,     // #6 Титан (twin salvo ×2!)
  phantom_x: 14,   // #7 Спектр
  mirage_v: 18,    // #8 Пульсар
  thunder_s: 22,   // #9 Эклипс
  sokol_x_gold: 26 // #10 Гелиос
};

/** Legacy compatibility alias (no longer uses 38 blueprint cards) */
export const SHIP_BLUEPRINT_COUNTS: Record<PlaneId, number> = {
  strizh_1: 0,
  korsar_2: 0,
  typhoon_s: 0,
  yastreb_m: 0,
  valkyrie_gt: 0,
  buran_9: 0,
  phantom_x: 0,
  mirage_v: 0,
  thunder_s: 0,
  sokol_x_gold: 0,
};

export function getRequiredStarsForPlane(planeId: PlaneId): number {
  return SHIP_UNLOCK_STARS[planeId] ?? 0;
}

export function getShipStarProgress(
  totalStars: number,
  planeId: PlaneId
): { ownedStars: number; requiredStars: number; remainingStars: number; unlocked: boolean } {
  const req = getRequiredStarsForPlane(planeId);
  const owned = Math.max(0, Math.floor(totalStars));
  const remaining = Math.max(0, req - owned);
  return {
    ownedStars: owned,
    requiredStars: req,
    remainingStars: remaining,
    unlocked: remaining === 0,
  };
}

/**
 * Finds the next locked spacecraft (#4..#10) along the Star Road so the Hangar & Test Drive
 * always focus the player on one unmistakable, exciting goal.
 */
export function getNextStarTargetShip(
  totalStars: number,
  ownedPlanes: readonly PlaneId[]
): PlaneId | null {
  for (const plane of PLANES) {
    if (plane.isFree) continue;
    if (ownedPlanes.includes(plane.id)) continue;
    if (totalStars < getRequiredStarsForPlane(plane.id)) {
      return plane.id;
    }
  }
  return null;
}

/**
 * Test Drive hook: available on the NEXT locked ship on the Star Road (when within 1–4★,
 * or anytime after a defeat on Map 2+ to spark desire to earn the final stars!).
 */
export function isTestDriveEligible(
  totalStars: number,
  ownedPlanes: readonly PlaneId[],
  planeId: PlaneId,
  fromDefeat = false
): boolean {
  if (ownedPlanes.includes(planeId)) return false;
  const nextShip = getNextStarTargetShip(totalStars, ownedPlanes);
  if (!nextShip || nextShip !== planeId) return false;
  if (fromDefeat) return true;
  const { remainingStars } = getShipStarProgress(totalStars, planeId);
  return remainingStars > 0 && remainingStars <= 4;
}

interface ModuleSeed {
  moduleId: ModuleEffectId;
  rarity: CardRarity;
  accentHex: string;
  priceFlys: number;
  titleRu: string;
  titleEn: string;
  subtitleRu: string;
  subtitleEn: string;
  protectsRu: string;
  protectsEn: string;
  descRu: string;
  descEn: string;
}

/**
 * Exactly 6 high-impact Combat Modules (1 active slot).
 * All 6 modules are earned & purchased strictly with Flys (zero free drops in flight!).
 */
const MODULE_SEEDS: ModuleSeed[] = [
  {
    moduleId: 'capsule_magnet',
    rarity: 'rare',
    accentHex: '#38bdf8',
    priceFlys: 1200,
    titleRu: 'Магнит ракет',
    titleEn: 'Missile Magnet',
    subtitleRu: '+80% радиус сбора',
    subtitleEn: '+80% pickup range',
    protectsRu: 'Притягивает ракеты на трассе издалека',
    protectsEn: 'Pulls track missiles from 80% farther away',
    descRu: 'Магнитное поле затягивает боевые ракеты на трассе с большого расстояния.',
    descEn: 'Magnetic tractor field pulls pickup missiles from 80% farther away.',
  },
  {
    moduleId: 'energy_shield',
    rarity: 'rare',
    accentHex: '#38bdf8',
    priceFlys: 1800,
    titleRu: 'Энергощит',
    titleEn: 'Energy Shield',
    subtitleRu: 'Блокирует 1-й удар',
    subtitleEn: 'Blocks 1st hit',
    protectsRu: 'Срезает 1-ю вражескую ракету или удар',
    protectsEn: 'Shears 1st incoming missile or hit',
    descRu: 'Защитный купол срезает и полностью гасит первое попадание за вылет без потери брони.',
    descEn: 'Hard energy dome shears the first incoming missile or impact with zero armor loss.',
  },
  {
    moduleId: 'armor_plating',
    rarity: 'epic',
    accentHex: '#60a5fa',
    priceFlys: 2400,
    titleRu: 'Бронеплиты',
    titleEn: 'Armor Plating',
    subtitleRu: '+30% макс. броня',
    subtitleEn: '+30% max armor',
    protectsRu: 'Титановая оболочка держит огонь турелей и ракет',
    protectsEn: 'Titanium armor shell resists turret fire & missiles',
    descRu: 'Титановые бронеплиты усиливают максимальную броню корабля на +30% против турелей и ракет.',
    descEn: 'Reinforced titanium plates add +30% max armor against turrets and missiles.',
  },
  {
    moduleId: 'nano_repair',
    rarity: 'epic',
    accentHex: '#4ade80',
    priceFlys: 2900,
    titleRu: 'Нано-ремонт',
    titleEn: 'Nano-Repair',
    subtitleRu: '+25 брони · авто-ремонт',
    subtitleEn: '+25 armor · auto-repair',
    protectsRu: 'Восстанавливает +25 брони за сбитие и чинит корпус в полёте',
    protectsEn: 'Restores +25 armor per kill & auto-repairs hull in flight',
    descRu: 'Нанодроны чинят +25 брони за каждый сбитый корабль или турель и восстанавливают +2 брони/сек в полёте.',
    descEn: 'Nano-drones restore +25 armor per enemy/turret destroyed plus +2 armor/sec in flight.',
  },
  {
    moduleId: 'reactor_cell',
    rarity: 'mythic',
    accentHex: '#34d399',
    priceFlys: 3400,
    titleRu: 'Форсаж-реактор',
    titleEn: 'Turbo Reactor',
    subtitleRu: '+35% нитро · +5% скорость',
    subtitleEn: '+35% nitro · +5% speed',
    protectsRu: 'Мощный буст скорости и ускоренный заряд нитро',
    protectsEn: 'Powerful speed surge & +35% faster boost charge',
    descRu: 'Ускоряет заряд форсажа на 35%, добавляет +5% скорости и +4 сек в миссии «Гонка со временем».',
    descEn: 'Boosts nitro recharge by 35%, adds +5% speed, and gives +4s in Race the Clock.',
  },
  {
    moduleId: 'twin_warhead',
    rarity: 'legendary',
    accentHex: '#f59e0b',
    priceFlys: 4800,
    titleRu: 'Боеголовка',
    titleEn: 'Heavy Warhead',
    subtitleRu: '+2 ракеты · ×1.65 урон',
    subtitleEn: '+2 missiles · ×1.65 dmg',
    protectsRu: 'Уничтожает боссов с 2 ракет и сносит турели',
    protectsEn: 'Destroys bosses in 2 missiles & wrecks turrets',
    descRu: 'Даёт +2 ракеты на старт, сносит турели с 1 ракеты и уничтожает босса ровно с 2 ракет.',
    descEn: 'Loads +2 extra missiles, wrecks turrets in 1 hit, and destroys bosses in 2 missiles.',
  },
];

export const MODULE_CARDS: CollectibleCardDef[] = MODULE_SEEDS.map((mod, idx) => {
  const meta = CARD_RARITY_META[mod.rarity];
  const cardId = `mod_${mod.moduleId}`;
  return {
    id: cardId,
    number: idx + 1,
    kind: 'module',
    rarity: mod.rarity,
    titleRu: mod.titleRu,
    titleEn: mod.titleEn,
    subtitleRu: mod.subtitleRu,
    subtitleEn: mod.subtitleEn,
    protectsRu: mod.protectsRu,
    protectsEn: mod.protectsEn,
    descRu: mod.descRu,
    descEn: mod.descEn,
    moduleId: mod.moduleId,
    accentHex: mod.accentHex,
    priceFlys: mod.priceFlys,
    imageSrc: `/assets/cards/modules/${cardId}.png?v=4`,
    shardValue: meta.shardValue,
    craftCost: meta.craftCost,
  };
});

export const BLUEPRINT_CARDS: CollectibleCardDef[] = [];
export const COLLECTIBLE_CARDS: CollectibleCardDef[] = MODULE_CARDS;

const CARD_BY_ID = new Map<string, CollectibleCardDef>(
  COLLECTIBLE_CARDS.map((c) => [c.id, c])
);

export function getCollectibleCardById(cardId: string): CollectibleCardDef | undefined {
  return CARD_BY_ID.get(cardId);
}

/** Legacy compatibility helper — ship unlocks now use Stars ★ (`getShipStarProgress`). */
export function getShipBlueprintCards(_planeId: PlaneId): CollectibleCardDef[] {
  return [];
}

/** Legacy compatibility helper — returns incomplete so star-based unlock is authoritative. */
export function getShipBlueprintProgress(
  _collectedCards: readonly string[] | undefined,
  planeId: PlaneId
): { owned: number; required: number; complete: boolean; missingIds: string[] } {
  const req = getRequiredStarsForPlane(planeId);
  return { owned: 0, required: req, complete: req === 0, missingIds: [] };
}

export function getNextBlueprintTargetShip(
  _collectedCards: readonly string[],
  ownedPlanes: readonly PlaneId[]
): PlaneId | null {
  for (const plane of PLANES) {
    if (!plane.isFree && !ownedPlanes.includes(plane.id)) return plane.id;
  }
  return null;
}

export interface ModuleCombatBonuses {
  firstHitShield: boolean;
  armorBonusPct: number;
  speedBonusPct: number;
  nitroRegenMul: number;
  pickupRadiusMul: number;
  missileCooldownMul: number;
  extraStartingMissiles: number;
  enemyDamageMul: number;
  coinBonusMul: number;
  noHullDamageBonusMul: number;
  killNitroBonus: number;
  killArmorRepair: number;
  armorRegenPerSec: number;
  nearMissNitroBonus: number;
  reactorTimeBonusSec: number;
  bossDamageMul: number;
}

export function computeModuleBonuses(equippedModuleCardIds?: readonly string[]): ModuleCombatBonuses {
  const out: ModuleCombatBonuses = {
    firstHitShield: false,
    armorBonusPct: 0,
    speedBonusPct: 0,
    nitroRegenMul: 1,
    pickupRadiusMul: 1,
    missileCooldownMul: 1,
    extraStartingMissiles: 0,
    enemyDamageMul: 1,
    coinBonusMul: 1,
    noHullDamageBonusMul: 0,
    killNitroBonus: 0,
    killArmorRepair: 0,
    armorRegenPerSec: 0,
    nearMissNitroBonus: 0,
    reactorTimeBonusSec: 0,
    bossDamageMul: 1,
  };
  if (!equippedModuleCardIds || equippedModuleCardIds.length === 0) return out;

  const uniqueIds = Array.from(new Set(equippedModuleCardIds)).slice(0, MAX_EQUIPPED_MODULES);
  for (const cardId of uniqueIds) {
    const card = getCollectibleCardById(cardId);
    if (!card || card.kind !== 'module' || !card.moduleId) continue;
    switch (card.moduleId) {
      case 'energy_shield':
        out.firstHitShield = true;
        break;
      case 'nano_repair':
        out.killArmorRepair += 25;
        out.armorRegenPerSec += 2.0;
        break;
      case 'armor_plating':
        out.armorBonusPct += 0.30;
        break;
      case 'capsule_magnet':
        out.pickupRadiusMul *= 1.80;
        break;
      case 'reactor_cell':
        out.nitroRegenMul *= 1.35;
        out.speedBonusPct += 0.05;
        out.reactorTimeBonusSec += 4.0;
        break;
      case 'twin_warhead':
        out.extraStartingMissiles += 2;
        out.bossDamageMul *= 1.65;
        break;
    }
  }
  return out;
}

export interface CardDropItem {
  cardId: string;
  isNew: boolean;
  shardsGained: number;
  bonusFlys?: number;
}

export interface CardDropRollOptions {
  collectedCards: readonly string[];
  ownedPlanes: readonly PlaneId[];
  count: number;
  mapIndex: number;
  minRarity?: CardRarity;
  preferBlueprint?: boolean;
  seed?: number;
}

function makeSeededRng(seed: number): () => number {
  let s = (seed >>> 0) || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Unlocks one of the remaining locked Combat Modules when the player picks up a glowing
 * Module Container in flight (or earns a bonus container). If all 6 modules are already owned,
 * converts smoothly into a crisp Flys bonus (+180 Flys per container)!
 */
export function rollCardDrops(opts: CardDropRollOptions): {
  drops: CardDropItem[];
  nextCollected: string[];
  totalShardsGained: number;
  bonusFlysFromDuplicates: number;
  newlyUnlockedPlaneIds: PlaneId[];
} {
  const count = Math.max(0, Math.min(6, Math.round(opts.count)));
  const ownedSet = new Set<string>(opts.collectedCards);
  const rng = opts.seed !== undefined ? makeSeededRng(opts.seed) : Math.random;

  const drops: CardDropItem[] = [];
  let bonusFlysFromDuplicates = 0;

  for (let i = 0; i < count; i++) {
    const lockedModules = MODULE_CARDS.filter((m) => !ownedSet.has(m.id));
    if (lockedModules.length > 0) {
      const picked = lockedModules[Math.floor(rng() * lockedModules.length)];
      ownedSet.add(picked.id);
      drops.push({ cardId: picked.id, isNew: true, shardsGained: 0 });
    } else {
      // All 6 modules owned — award direct Flys cache for armor & missiles!
      const fallback = MODULE_CARDS[Math.floor(rng() * MODULE_CARDS.length)];
      bonusFlysFromDuplicates += 180;
      drops.push({ cardId: fallback.id, isNew: false, shardsGained: 0, bonusFlys: 180 });
    }
  }

  return {
    drops,
    nextCollected: Array.from(ownedSet),
    totalShardsGained: 0,
    bonusFlysFromDuplicates,
    newlyUnlockedPlaneIds: [],
  };
}

export function getLocalizedCardText(
  card: CollectibleCardDef,
  lang: AppLang
): { title: string; subtitle: string; desc: string; rarityLabel: string; protects?: string } {
  const meta = CARD_RARITY_META[card.rarity];
  return lang === 'en'
    ? {
        title: card.titleEn,
        subtitle: card.subtitleEn,
        desc: card.descEn,
        rarityLabel: meta.labelEn,
        protects: card.protectsEn,
      }
    : {
        title: card.titleRu,
        subtitle: card.subtitleRu,
        desc: card.descRu,
        rarityLabel: meta.labelRu,
        protects: card.protectsRu,
      };
}

export function getMapRecommendedShipIndex(mapId: MapId): number {
  const order: MapId[] = [
    'canyon',
    'emerald_bay',
    'alpine',
    'glacier',
    'sunset_city',
    'sahara',
    'neon_city',
    'storm_sea',
    'volcano',
    'stratosphere',
  ];
  const idx = order.indexOf(mapId);
  return idx >= 0 ? idx + 1 : 1;
}
