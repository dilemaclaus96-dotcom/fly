import type { MapId } from './airCatalog';

/** Core gameplay loop phases: НАЙДИ -> ЗАБЕРИ -> ЗАЩИТИ -> ДОСТАВЬ */
export type CargoPhase = 'locate' | 'capture' | 'defend' | 'deliver';

export type CargoTypeId =
  | 'energy_core'
  | 'bio_capsule'
  | 'secret_archive'
  | 'rare_crystal'
  | 'med_supply'
  | 'unknown_artifact';

export type EnemyRoleId =
  | 'interceptor'
  | 'rammer'
  | 'hunter'
  | 'missile_drone'
  | 'heavy_guard';

export type MedalTier = 'none' | 'bronze' | 'silver' | 'gold';

export interface CargoTypeDef {
  id: CargoTypeId;
  nameRu: string;
  nameEn: string;
  descRu: string;
  descEn: string;
  beaconHex: number;
  beaconCss: string;
  /** Handling / acceleration drag factor when carrying (0.06..0.16) */
  massPenalty: number;
  /** Multiplier for hunter spawn pressure */
  hunterSpawnMult: number;
  /** Multiplier for collision damage against cargo integrity */
  impactDamageMult: number;
  /** Extra credit share when delivered with high integrity */
  creditIntegrityBonus: number;
  /** Optional strict delivery timer override multiplier (1 = default) */
  timerStrictness: number;
  /** 0..1 intensity of radar jamming / phantom blips */
  radarJamLevel: number;
}

export interface EnemyRoleDef {
  id: EnemyRoleId;
  nameRu: string;
  nameEn: string;
  roleRu: string;
  roleEn: string;
  threatHex: number;
  threatCss: string;
  speedFactor: number;
  agility: number;
  canStealCargo: boolean;
  ramForce: number;
  missileRange: number;
  baseHp: number;
}

export interface CargoMissionDef {
  index: number;
  chapter: 1 | 2 | 3;
  mapId: MapId;
  titleRu: string;
  titleEn: string;
  cargoType: CargoTypeId;
  captureDurationSec: number;
  enemySquad: EnemyRoleId[];
  timeLimitSec: number;
  baseCredits: number;
  silverMinIntegrity: number;
  goldMinIntegrity: number;
  secretTaskRu: string;
  secretTaskEn: string;
}

export const CARGO_PHASE_LABELS: Record<CargoPhase, { ru: string; en: string }> = {
  locate: { ru: 'НАЙДИ', en: 'LOCATE' },
  capture: { ru: 'ЗАБЕРИ', en: 'CAPTURE' },
  defend: { ru: 'ЗАЩИТИ', en: 'DEFEND' },
  deliver: { ru: 'ДОСТАВЬ', en: 'DELIVER' },
};

export const CARGO_TYPES: Record<CargoTypeId, CargoTypeDef> = {
  energy_core: {
    id: 'energy_core',
    nameRu: 'Энергетическое ядро',
    nameEn: 'Energy Core',
    descRu: 'Притягивает больше охотников своим мощным сигналом',
    descEn: 'Powerful signature attracts extra hunters',
    beaconHex: 0x38e8ff,
    beaconCss: '#38e8ff',
    massPenalty: 0.1,
    hunterSpawnMult: 1.45,
    impactDamageMult: 1.0,
    creditIntegrityBonus: 0.25,
    timerStrictness: 1.0,
    radarJamLevel: 0.0,
  },
  bio_capsule: {
    id: 'bio_capsule',
    nameRu: 'Биокапсула',
    nameEn: 'Bio-Capsule',
    descRu: 'Редкое существо — критична к сильным ударам',
    descEn: 'Rare specimen — fragile against hard impacts',
    beaconHex: 0x4ade80,
    beaconCss: '#4ade80',
    massPenalty: 0.08,
    hunterSpawnMult: 1.0,
    impactDamageMult: 1.65,
    creditIntegrityBonus: 0.4,
    timerStrictness: 1.0,
    radarJamLevel: 0.0,
  },
  secret_archive: {
    id: 'secret_archive',
    nameRu: 'Секретный архив',
    nameEn: 'Secret Archive',
    descRu: 'Данные, за которыми целенаправленно охотятся перехватчики',
    descEn: 'Classified data targeted aggressively by interceptors',
    beaconHex: 0xa78bfa,
    beaconCss: '#a78bfa',
    massPenalty: 0.06,
    hunterSpawnMult: 1.35,
    impactDamageMult: 1.1,
    creditIntegrityBonus: 0.35,
    timerStrictness: 1.0,
    radarJamLevel: 0.15,
  },
  rare_crystal: {
    id: 'rare_crystal',
    nameRu: 'Редкий кристалл',
    nameEn: 'Rare Crystal',
    descRu: 'Повышенные кредиты за высокую сохранность груза',
    descEn: 'Bonus galactic credits for high integrity delivery',
    beaconHex: 0xfacc15,
    beaconCss: '#facc15',
    massPenalty: 0.12,
    hunterSpawnMult: 1.1,
    impactDamageMult: 1.25,
    creditIntegrityBonus: 0.75,
    timerStrictness: 1.0,
    radarJamLevel: 0.0,
  },
  med_supply: {
    id: 'med_supply',
    nameRu: 'Медицинский груз',
    nameEn: 'Medical Cargo',
    descRu: 'Жёсткий таймер доставки — каждая секунда на счету',
    descEn: 'Strict delivery timer — every second counts',
    beaconHex: 0xfb7185,
    beaconCss: '#fb7185',
    massPenalty: 0.07,
    hunterSpawnMult: 0.95,
    impactDamageMult: 1.15,
    creditIntegrityBonus: 0.3,
    timerStrictness: 0.76,
    radarJamLevel: 0.0,
  },
  unknown_artifact: {
    id: 'unknown_artifact',
    nameRu: 'Неизвестный артефакт',
    nameEn: 'Unknown Artifact',
    descRu: 'Создаёт помехи радара и притягивает опасных дронов',
    descEn: 'Jams radar and draws dangerous pursuit drones',
    beaconHex: 0xf97316,
    beaconCss: '#f97316',
    massPenalty: 0.14,
    hunterSpawnMult: 1.5,
    impactDamageMult: 1.2,
    creditIntegrityBonus: 0.6,
    timerStrictness: 0.92,
    radarJamLevel: 0.75,
  },
};

export const ENEMY_ROLES: Record<EnemyRoleId, EnemyRoleDef> = {
  interceptor: {
    id: 'interceptor',
    nameRu: 'Перехватчик',
    nameEn: 'Interceptor',
    roleRu: 'Быстро догоняет и пытается забрать груз первым',
    roleEn: 'Fast pursuer racing to steal the container first',
    threatHex: 0x38bdf8,
    threatCss: '#38bdf8',
    speedFactor: 1.18,
    agility: 1.15,
    canStealCargo: true,
    ramForce: 0.5,
    missileRange: 0,
    baseHp: 60,
  },
  rammer: {
    id: 'rammer',
    nameRu: 'Таранщик',
    nameEn: 'Rammer',
    roleRu: 'Сталкивает с курса и бьёт по креплению контейнера',
    roleEn: 'Knocks you off course and damages the cargo tether',
    threatHex: 0xf97316,
    threatCss: '#f97316',
    speedFactor: 1.04,
    agility: 0.92,
    canStealCargo: false,
    ramForce: 1.6,
    missileRange: 0,
    baseHp: 95,
  },
  hunter: {
    id: 'hunter',
    nameRu: 'Охотник',
    nameEn: 'Hunter',
    roleRu: 'Выжидает момент и перехватывает груз в засаде',
    roleEn: 'Waits for an opening to snatch the cargo mid-flight',
    threatHex: 0xc084fc,
    threatCss: '#c084fc',
    speedFactor: 1.12,
    agility: 1.1,
    canStealCargo: true,
    ramForce: 0.85,
    missileRange: 220,
    baseHp: 80,
  },
  missile_drone: {
    id: 'missile_drone',
    nameRu: 'Ракетный дрон',
    nameEn: 'Missile Drone',
    roleRu: 'Держит дистанцию, захватывает цель и пускает ракеты',
    roleEn: 'Keeps distance, locks on, and launches missiles',
    threatHex: 0xef4444,
    threatCss: '#ef4444',
    speedFactor: 0.98,
    agility: 1.02,
    canStealCargo: false,
    ramForce: 0.35,
    missileRange: 420,
    baseHp: 70,
  },
  heavy_guard: {
    id: 'heavy_guard',
    nameRu: 'Тяжёлый охранник',
    nameEn: 'Heavy Guard',
    roleRu: 'Прикрывает груз и другие корабли, блокирует подход',
    roleEn: 'Escorts cargo and blocks your approach lane',
    threatHex: 0xfacc15,
    threatCss: '#facc15',
    speedFactor: 0.86,
    agility: 0.72,
    canStealCargo: false,
    ramForce: 1.25,
    missileRange: 300,
    baseHp: 140,
  },
};

const MISSION_SPECS: Array<[
  MapId,
  1 | 2 | 3,
  string,
  string,
  CargoTypeId,
  EnemyRoleId[],
  string,
  string
]> = [
  // Chapter 1: FRONTIER (Smugglers, 1..10)
  ['canyon', 1, 'Первое задание', 'First Drop', 'energy_core', ['interceptor', 'rammer'], 'Доставить с сохранностью >= 85%', 'Deliver with >= 85% integrity'],
  ['emerald_bay', 1, 'Астероидный тайник', 'Asteroid Stash', 'rare_crystal', ['interceptor', 'hunter'], 'Не потерять груз ни разу', 'Never lose cargo lock'],
  ['alpine', 1, 'Заброшенная станция', 'Derelict Station', 'secret_archive', ['interceptor', 'heavy_guard'], 'Просканировать маяк сектора', 'Scan the sector beacon'],
  ['glacier', 1, 'Пиратская засада', 'Pirate Ambush', 'energy_core', ['rammer', 'hunter', 'interceptor'], 'Отбить атаку за 15 сек', 'Repel ambush within 15s'],
  ['sunset_city', 1, 'Водный мир Пелагея', 'Ocean World Pelagia', 'bio_capsule', ['interceptor', 'missile_drone'], 'Избежать ударов по капсуле', 'Avoid heavy capsule impacts'],
  ['sahara', 1, 'Разлом', 'The Fracture', 'med_supply', ['interceptor', 'rammer', 'missile_drone'], 'Доставить за 12 сек до таймера', 'Finish with 12s to spare'],
  ['neon_city', 1, 'Горячий сектор', 'Hot Sector', 'rare_crystal', ['hunter', 'rammer', 'heavy_guard'], 'Уничтожить перехватчика', 'Neutralize an interceptor'],
  ['storm_sea', 1, 'Штормовой груз', 'Storm Cargo', 'bio_capsule', ['missile_drone', 'hunter', 'rammer'], 'Пройти глубинный коридор', 'Clear the deep trench lane'],
  ['volcano', 1, 'Охотники', 'The Hunters', 'secret_archive', ['hunter', 'hunter', 'missile_drone'], 'Сохранить груз > 80%', 'Keep integrity above 80%'],
  ['stratosphere', 1, 'Железный сборщик', 'Iron Collector', 'unknown_artifact', ['heavy_guard', 'hunter', 'missile_drone', 'rammer'], 'Победить эскорт босса', 'Break the boss escort'],

  // Chapter 2: DANGER ZONE (Hunting Ground, 11..20)
  ['red_mesa_rally', 2, 'Ледяной конвой', 'Ice Convoy', 'med_supply', ['interceptor', 'heavy_guard', 'rammer'], 'Забрать груз быстрее перехватчика', 'Capture before interceptor'],
  ['iron_fortress', 2, 'Лавовый лабиринт', 'Lava Labyrinth', 'rare_crystal', ['rammer', 'rammer', 'missile_drone'], 'Не коснуться магмы', 'Zero magma contact'],
  ['pine_avalanche', 2, 'Магнитная верфь', 'Magnetic Shipyard', 'energy_core', ['interceptor', 'hunter', 'heavy_guard'], 'Выдержать 2 перехвата', 'Survive 2 intercept waves'],
  ['aurora_drift', 2, 'Газовый гигант', 'Gas Giant', 'bio_capsule', ['hunter', 'missile_drone', 'interceptor'], 'Пролететь без столкновений', 'Clean flight with no rams'],
  ['crimson_pagoda', 2, 'Живой лес', 'Living Forest', 'bio_capsule', ['hunter', 'hunter', 'rammer'], 'Обнаружить редкую спору', 'Scan the rare spore'],
  ['mirage_dunes', 2, 'Кладбище кораблей', 'Ship Graveyard', 'secret_archive', ['interceptor', 'rammer', 'missile_drone', 'heavy_guard'], 'Захват с первой попытки', 'Capture in a single lock'],
  ['cyber_grid', 2, 'Фальшивый сигнал', 'False Signal', 'unknown_artifact', ['hunter', 'missile_drone', 'missile_drone'], 'Найти настоящий контейнер', 'Locate the true pod'],
  ['maelstrom_dive', 2, 'Последний конвой', 'Last Convoy', 'med_supply', ['interceptor', 'heavy_guard', 'rammer', 'missile_drone'], 'Спасти груз на форсаже', 'Deliver while boosting'],
  ['magma_ridge', 2, 'Похищение', 'Abduction', 'secret_archive', ['hunter', 'interceptor', 'interceptor', 'rammer'], 'Отбить груз у охотника', 'Reclaim stolen cargo'],
  ['solar_ring', 2, 'Орбитальная крепость', 'Orbital Fortress', 'energy_core', ['heavy_guard', 'heavy_guard', 'missile_drone', 'hunter'], 'Прорвать блокаду щитов', 'Breach the guard screen'],

  // Chapter 3: THE RIFT (Unknown Space, 21..30)
  ['obsidian_canyon', 3, 'Трещина пространства', 'Space Crack', 'unknown_artifact', ['hunter', 'rammer', 'missile_drone', 'interceptor'], 'Доставить сквозь помехи', 'Deliver through radar jam'],
  ['bunker_gauntlet', 3, 'Замёрзшее время', 'Frozen Time', 'med_supply', ['interceptor', 'interceptor', 'missile_drone', 'heavy_guard'], 'Опередить таймер на 15 сек', 'Beat timer by 15s'],
  ['thunder_peaks', 3, 'Тёмный мир', 'Dark World', 'secret_archive', ['hunter', 'hunter', 'missile_drone', 'rammer'], 'Сохранить скрытность захвата', 'Lock capture undisturbed'],
  ['frostbite_chasm', 3, 'Метеоритный охотник', 'Meteor Hunter', 'rare_crystal', ['rammer', 'rammer', 'hunter', 'interceptor'], 'Уклониться от 3 таранов', 'Evade 3 ram attempts'],
  ['amber_metropolis', 3, 'Призрачный чемпион', 'Phantom Champion', 'energy_core', ['interceptor', 'hunter', 'missile_drone', 'missile_drone'], 'Сбить лидера погони', 'Down the pursuit leader'],
  ['sirocco_sprint', 3, 'Левиафан', 'Leviathan', 'bio_capsule', ['heavy_guard', 'rammer', 'hunter', 'missile_drone'], 'Доставить биокапсулу >= 90%', 'Bio-capsule >= 90%'],
  ['midnight_overdrive', 3, 'Квантовый коридор', 'Quantum Corridor', 'unknown_artifact', ['interceptor', 'hunter', 'hunter', 'missile_drone'], 'Без сбоев захвата', 'Zero lock interruptions'],
  ['kraken_trench', 3, 'Древний механизм', 'Ancient Mechanism', 'rare_crystal', ['heavy_guard', 'heavy_guard', 'rammer', 'missile_drone'], 'Вывести из строя охранников', 'Break both heavy guards'],
  ['inferno_core', 3, 'Последний чемпионат', 'Final Championship', 'energy_core', ['interceptor', 'rammer', 'hunter', 'missile_drone', 'heavy_guard'], 'Победить элитную эскадрилью', 'Survive full 5-role squad'],
  ['zenith_orbit', 3, 'Последний артефакт', 'The Last Artifact', 'unknown_artifact', ['interceptor', 'rammer', 'hunter', 'missile_drone', 'heavy_guard'], 'Доставить артефакт >= 90%', 'Artifact integrity >= 90%'],
];

export const CARGO_MISSIONS: CargoMissionDef[] = MISSION_SPECS.map((spec, idx) => {
  const [mapId, chapter, titleRu, titleEn, cargoType, enemySquad, secretTaskRu, secretTaskEn] = spec;
  const cargo = CARGO_TYPES[cargoType];
  const baseTime = 68 + chapter * 10 + (idx % 4) * 3;
  return {
    index: idx + 1,
    chapter,
    mapId,
    titleRu,
    titleEn,
    cargoType,
    captureDurationSec: 3.0 + (chapter - 1) * 0.65,
    enemySquad,
    timeLimitSec: Math.round(baseTime * cargo.timerStrictness),
    baseCredits: 180 + idx * 35 + (chapter - 1) * 60,
    silverMinIntegrity: chapter === 1 ? 65 : chapter === 2 ? 72 : 78,
    goldMinIntegrity: chapter === 1 ? 85 : chapter === 2 ? 88 : 90,
    secretTaskRu,
    secretTaskEn,
  };
});

const MISSION_BY_MAP_ID = new Map<MapId, CargoMissionDef>(
  CARGO_MISSIONS.map((m) => [m.mapId, m])
);

export function getCargoMissionByMapId(mapId: MapId): CargoMissionDef {
  return MISSION_BY_MAP_ID.get(mapId) ?? CARGO_MISSIONS[0];
}

export function getCargoTypeDef(id: CargoTypeId): CargoTypeDef {
  return CARGO_TYPES[id];
}

export function getEnemyRoleDef(id: EnemyRoleId): EnemyRoleDef {
  return ENEMY_ROLES[id];
}

export function evaluateCargoMedal(
  mission: CargoMissionDef,
  integrityPct: number,
  deliveredInTime: boolean,
  secretTaskDone: boolean
): MedalTier {
  if (!deliveredInTime || integrityPct <= 0) return 'none';
  if (integrityPct >= mission.goldMinIntegrity && secretTaskDone) return 'gold';
  if (integrityPct >= mission.silverMinIntegrity) return 'silver';
  return 'bronze';
}

export function computeCargoPayoutCredits(
  mission: CargoMissionDef,
  integrityPct: number,
  medal: MedalTier
): number {
  if (medal === 'none') return 0;
  const clampedIntegrity = Math.max(0, Math.min(100, integrityPct)) / 100;
  const cargo = CARGO_TYPES[mission.cargoType];
  const integrityFactor = 0.65 + clampedIntegrity * (0.35 + cargo.creditIntegrityBonus);
  const medalBonus = medal === 'gold' ? 1.45 : medal === 'silver' ? 1.2 : 1.0;
  return Math.round(mission.baseCredits * integrityFactor * medalBonus);
}
