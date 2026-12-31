import type { MapId } from './airCatalog';
import type { AppLang } from './airI18n';
import type { CardRarity } from './cardSystem';

export type GameMode = 'missions' | 'free_flight' | 'risk_run';

export type MissionContractId =
  | 'breakthrough'
  | 'contraband'
  | 'shield_breach'
  | 'meteor_storm'
  | 'fugitive_hunt'
  | 'reactor_drain'
  | 'core_evac'
  | 'elimination'
  | 'laser_grid'
  | 'boss_helios';

export type FinishLandmarkKind =
  | 'stadium_arch'
  | 'cargo_dock'
  | 'energy_barrier'
  | 'orbital_dome'
  | 'boss_takedown_beacon'
  | 'hyper_accelerator'
  | 'beacon_tower'
  | 'champion_chevrons'
  | 'citadel_blast_doors'
  | 'helios_boss_arena';

export interface MissionContractDef {
  mapId: MapId;
  mapIndex: number;
  contractId: MissionContractId;
  finishKind: FinishLandmarkKind;
  accentHex: string;
  badgeRu: string;
  badgeEn: string;
  titleRu: string;
  titleEn: string;
  briefRu: string;
  briefEn: string;
  hudLabelRu: string;
  hudLabelEn: string;
  star1Ru: string;
  star1En: string;
  star2Ru: string;
  star2En: string;
  star3Ru: string;
  star3En: string;
  /** Distinct gameplay parameters per map */
  enableCargoHeist: boolean;
  generatorsRequired: number; // Map 3: Shield Breach
  coresRequired: number; // Map 7: Core Evacuation
  reactorStartSec: number; // Map 6: Reactor Drain
  reactorRingBonusSec: number;
  eliminationIntervalSec: number; // Map 8: Elimination
  bossHp: number; // Map 5 (Fugitive) & Map 10 (Boss Helios)
  laserGatesTarget: number; // Map 9: Laser Grid
  meteorStormScale: number; // Map 4: Meteor Storm intensity
  firstClearStarBonusFlys: [number, number, number]; // Bonus for reaching 1★, 2★, 3★ first time
  cardDropCountByStar: [number, number, number]; // Cards rolled on 1★, 2★, 3★
  minCardRarity3Star: CardRarity;
}

export const MISSION_CONTRACTS: MissionContractDef[] = [
  {
    mapId: 'canyon',
    mapIndex: 1,
    contractId: 'breakthrough',
    finishKind: 'stadium_arch',
    accentHex: '#38e8ff',
    badgeRu: 'ГОНКА · ПРОРЫВ',
    badgeEn: 'RACE · BREAKTHROUGH',
    titleRu: 'Прорыв к порталу',
    titleEn: 'Portal Breakthrough',
    briefRu: 'Обойди 5 соперников в скоростном орбитальном спринте и прорвись через портал!',
    briefEn: 'Outpace 5 rivals in an orbital sprint and breach the warp portal!',
    hudLabelRu: 'МЕСТО',
    hudLabelEn: 'RANK',
    star1Ru: 'Финиш в топ-4 и выжить',
    star1En: 'Finish Top-4 & survive',
    star2Ru: 'Финиш в топ-2',
    star2En: 'Finish Top-2',
    star3Ru: 'Победа · 1-е место',
    star3En: 'Win 1st Place',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
    bossHp: 0,
    laserGatesTarget: 0,
    meteorStormScale: 1,
    firstClearStarBonusFlys: [40, 60, 95],
    cardDropCountByStar: [1, 1, 2],
    minCardRarity3Star: 'rare',
  },
  {
    mapId: 'emerald_bay',
    mapIndex: 2,
    contractId: 'contraband',
    finishKind: 'cargo_dock',
    accentHex: '#ff9a55',
    badgeRu: 'ПЕРЕХВАТ ГРУЗА',
    badgeEn: 'CARGO HEIST',
    titleRu: 'Контрабанда',
    titleEn: 'Contraband Run',
    briefRu: 'Забери секретный груз с платформы или перехвати его [SHIFT] у рейдера и доставь в портал!',
    briefEn: 'Seize the secret cargo crate from the pad or intercept [SHIFT] from the raider and deliver!',
    hudLabelRu: 'ГРУЗ',
    hudLabelEn: 'CARGO',
    star1Ru: 'Доберись до портала живым',
    star1En: 'Reach portal alive',
    star2Ru: 'Доставь груз в портал',
    star2En: 'Deliver cargo to portal',
    star3Ru: 'Доставь груз 1–2-м местом',
    star3En: 'Deliver cargo in Top-2',
    enableCargoHeist: true,
    generatorsRequired: 0,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
    bossHp: 0,
    laserGatesTarget: 0,
    meteorStormScale: 1,
    firstClearStarBonusFlys: [50, 75, 115],
    cardDropCountByStar: [1, 2, 2],
    minCardRarity3Star: 'rare',
  },
  {
    mapId: 'alpine',
    mapIndex: 3,
    contractId: 'shield_breach',
    finishKind: 'energy_barrier',
    accentHex: '#f43f5e',
    badgeRu: 'ШТУРМ ЩИТА',
    badgeEn: 'SHIELD ASSAULT',
    titleRu: 'Взлом щита',
    titleEn: 'Shield Breach',
    briefRu: 'Портал закрыт щитом! Уничтожь 3 турели-генератора ракетами [ЛКМ/E], чтобы снять барьер.',
    briefEn: 'Portal shield active! Destroy 3 generator turrets with missiles [LMB/E] to drop the barrier.',
    hudLabelRu: 'ГЕНЕРАТОРЫ',
    hudLabelEn: 'GENERATORS',
    star1Ru: 'Прорви портал (≥1 генератор)',
    star1En: 'Breach portal (≥1 generator)',
    star2Ru: 'Уничтожь 3 генератора и финишируй',
    star2En: 'Destroy 3 generators & finish',
    star3Ru: '3 генератора + Топ-2',
    star3En: '3 generators + Top-2',
    enableCargoHeist: false,
    generatorsRequired: 3,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
    bossHp: 0,
    laserGatesTarget: 0,
    meteorStormScale: 1,
    firstClearStarBonusFlys: [60, 90, 135],
    cardDropCountByStar: [1, 2, 2],
    minCardRarity3Star: 'epic',
  },
  {
    mapId: 'glacier',
    mapIndex: 4,
    contractId: 'meteor_storm',
    finishKind: 'orbital_dome',
    accentHex: '#5df4e6',
    badgeRu: 'ВЫЖИВАНИЕ · ШТОРМ',
    badgeEn: 'SURVIVAL · STORM',
    titleRu: 'Метеоритный шторм',
    titleEn: 'Meteor Storm',
    briefRu: 'Пройди плотный ледяной астероидный шторм, делая рискованные уклонения (Near Miss)!',
    briefEn: 'Survive the dense glacial meteor gauntlet while chaining Near-Miss dodges!',
    hudLabelRu: 'УКЛОНЕНИЯ',
    hudLabelEn: 'DODGES',
    star1Ru: 'Выживи и долети до портала',
    star1En: 'Survive to the portal',
    star2Ru: '≤2 ударов и ≥3 чистых пролёта',
    star2En: '≤2 hits & ≥3 clean dodges',
    star3Ru: 'Чистый полёт (0 ударов) + Топ-2',
    star3En: 'Zero hits + Top-2',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
    bossHp: 0,
    laserGatesTarget: 0,
    meteorStormScale: 1.45,
    firstClearStarBonusFlys: [70, 105, 155],
    cardDropCountByStar: [1, 2, 2],
    minCardRarity3Star: 'epic',
  },
  {
    mapId: 'sunset_city',
    mapIndex: 5,
    contractId: 'fugitive_hunt',
    finishKind: 'boss_takedown_beacon',
    accentHex: '#fbbf24',
    badgeRu: 'ПОГОНЯ 1 НА 1',
    badgeEn: '1v1 PURSUIT',
    titleRu: 'Погоня за беглецом',
    titleEn: 'Fugitive Hunt',
    briefRu: 'Догони и сбей ракетами бронированного золотого курьера, пока он не ушёл в портал!',
    briefEn: 'Chase down and destroy the armored golden fugitive courier before it escapes!',
    hudLabelRu: 'БЕГЛЕЦ HP',
    hudLabelEn: 'FUGITIVE HP',
    star1Ru: 'Финишируй и нанеси урон беглецу',
    star1En: 'Finish & damage fugitive',
    star2Ru: 'Сбей беглеца до портала',
    star2En: 'Shoot down fugitive before portal',
    star3Ru: 'Сбей беглеца быстрее 46с с бронёй',
    star3En: 'Down fugitive <46s with armor intact',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
    bossHp: 220,
    laserGatesTarget: 0,
    meteorStormScale: 1,
    firstClearStarBonusFlys: [80, 120, 180],
    cardDropCountByStar: [1, 2, 3],
    minCardRarity3Star: 'epic',
  },
  {
    mapId: 'sahara',
    mapIndex: 6,
    contractId: 'reactor_drain',
    finishKind: 'hyper_accelerator',
    accentHex: '#38bdf8',
    badgeRu: 'ТАЙМЕР РЕАКТОРА',
    badgeEn: 'REACTOR TIMER',
    titleRu: 'Утечка реактора',
    titleEn: 'Reactor Leak',
    briefRu: 'Заряд реактора тает! Собирай голубые кольца энергии (+4с) и сбивай цели, чтобы дотянуть!',
    briefEn: 'Reactor failing! Fly through cyan energy rings (+4s) or down foes to extend time!',
    hudLabelRu: 'РЕАКТОР',
    hudLabelEn: 'REACTOR',
    star1Ru: 'Долети до портала до нуля',
    star1En: 'Reach portal before meltdown',
    star2Ru: 'Финишируй с запасом ≥6 сек',
    star2En: 'Finish with ≥6s remaining',
    star3Ru: 'Топ-2 и запас реактора ≥10 сек',
    star3En: 'Top-2 with ≥10s remaining',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 0,
    reactorStartSec: 36,
    reactorRingBonusSec: 5.0,
    eliminationIntervalSec: 0,
    bossHp: 0,
    laserGatesTarget: 0,
    meteorStormScale: 1,
    firstClearStarBonusFlys: [90, 135, 200],
    cardDropCountByStar: [1, 2, 3],
    minCardRarity3Star: 'epic',
  },
  {
    mapId: 'neon_city',
    mapIndex: 7,
    contractId: 'core_evac',
    finishKind: 'beacon_tower',
    accentHex: '#a855f7',
    badgeRu: 'СБОР 3 ЯДЕР',
    badgeEn: 'COLLECT 3 CORES',
    titleRu: 'Эвакуация ядер',
    titleEn: 'Core Evacuation',
    briefRu: 'Собери 3 квантовых энергоядра в грозовом секторе, отбиваясь от перехватчиков и турелей!',
    briefEn: 'Collect 3 quantum energy cores across the tempest while fending off interceptors!',
    hudLabelRu: 'ЯДРА',
    hudLabelEn: 'CORES',
    star1Ru: 'Собери ≥1 ядро и долети до портала',
    star1En: 'Collect ≥1 core & finish',
    star2Ru: 'Собери все 3 энергоядра',
    star2En: 'Collect all 3 energy cores',
    star3Ru: '3 ядра + ≥1 сбитая цель + Топ-2',
    star3En: '3 cores + ≥1 kill + Top-2',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 3,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
    bossHp: 0,
    laserGatesTarget: 0,
    meteorStormScale: 1,
    firstClearStarBonusFlys: [105, 155, 225],
    cardDropCountByStar: [1, 2, 3],
    minCardRarity3Star: 'mythic',
  },
  {
    mapId: 'storm_sea',
    mapIndex: 8,
    contractId: 'elimination',
    finishKind: 'champion_chevrons',
    accentHex: '#fb7185',
    badgeRu: 'НА ВЫЛЕТ · 12с',
    badgeEn: 'ELIMINATION · 12s',
    titleRu: 'На вылет',
    titleEn: 'Elimination',
    briefRu: 'Каждые 12 секунд корабль на последнем месте взрывается! Держи темп и выживи до финала!',
    briefEn: 'Every 12 seconds the last-place ship self-destructs! Stay ahead to survive!',
    hudLabelRu: 'ВЫЛЕТ ЧЕРЕЗ',
    hudLabelEn: 'ELIM IN',
    star1Ru: 'Выживи и дойди в топ-3',
    star1En: 'Survive into Top-3',
    star2Ru: 'Переживи все волны в топ-2',
    star2En: 'Survive eliminations in Top-2',
    star3Ru: '1-е место · последний выживший',
    star3En: '1st place · sole survivor',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 12,
    bossHp: 0,
    laserGatesTarget: 0,
    meteorStormScale: 1,
    firstClearStarBonusFlys: [120, 175, 255],
    cardDropCountByStar: [2, 2, 3],
    minCardRarity3Star: 'mythic',
  },
  {
    mapId: 'volcano',
    mapIndex: 9,
    contractId: 'laser_grid',
    finishKind: 'citadel_blast_doors',
    accentHex: '#67e8f9',
    badgeRu: 'ЛАЗЕРНЫЙ КОРИДОР',
    badgeEn: 'LASER CORRIDOR',
    titleRu: 'Лазерная решётка',
    titleEn: 'Laser Grid',
    briefRu: 'Проскользни сквозь вращающиеся лазерные барьеры в метели и подави крио-турели!',
    briefEn: 'Thread rotating laser barriers through the blizzard and silence cryo-turrets!',
    hudLabelRu: 'БАРЬЕРЫ',
    hudLabelEn: 'GATES',
    star1Ru: 'Долети до портала сквозь решётку',
    star1En: 'Reach portal through laser grid',
    star2Ru: 'Пройди ≥4 барьера (≤2 ударов)',
    star2En: 'Clear ≥4 gates (≤2 hits)',
    star3Ru: 'Топ-2 с бронёй ≥25%',
    star3En: 'Top-2 with ≥25% armor',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
    bossHp: 0,
    laserGatesTarget: 4,
    meteorStormScale: 1.2,
    firstClearStarBonusFlys: [135, 200, 290],
    cardDropCountByStar: [2, 2, 3],
    minCardRarity3Star: 'mythic',
  },
  {
    mapId: 'stratosphere',
    mapIndex: 10,
    contractId: 'boss_helios',
    finishKind: 'helios_boss_arena',
    accentHex: '#ff245c',
    badgeRu: 'БОСС · ФИНАЛ',
    badgeEn: 'BOSS · FINALE',
    titleRu: 'Финальная дуэль: Гелиос',
    titleEn: 'Final Duel: Helios',
    briefRu: 'Сразись с гиперфлагманом #10 «ГЕЛИОС» у короны звезды! Сбей босса ракетами или обгони в портале!',
    briefEn: 'Face Apex Flagship #10 HELIOS beside the blazing star! Shoot it down or beat it to the portal!',
    hudLabelRu: 'БОСС ГЕЛИОС',
    hudLabelEn: 'BOSS HELIOS',
    star1Ru: 'Выживи и финишируй в топ-2',
    star1En: 'Survive & finish Top-2',
    star2Ru: 'Победи Гелиос (сбей или 1-е место)',
    star2En: 'Defeat Helios (kill or 1st place)',
    star3Ru: 'Сбей Гелиос и финишируй 1-м!',
    star3En: 'Destroy Boss Helios & finish 1st!',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
    bossHp: 320,
    laserGatesTarget: 0,
    meteorStormScale: 1.25,
    firstClearStarBonusFlys: [160, 235, 340],
    cardDropCountByStar: [2, 3, 3],
    minCardRarity3Star: 'legendary',
  },
];

const CONTRACT_BY_MAP = new Map<MapId, MissionContractDef>(
  MISSION_CONTRACTS.map((c) => [c.mapId, c])
);

export function getMissionContractByMapId(mapId: MapId): MissionContractDef {
  return CONTRACT_BY_MAP.get(mapId) ?? MISSION_CONTRACTS[0];
}

export function getLocalizedMissionContract(
  contract: MissionContractDef,
  lang: AppLang
): {
  badge: string;
  title: string;
  brief: string;
  hudLabel: string;
  stars: [string, string, string];
} {
  return lang === 'en'
    ? {
        badge: contract.badgeEn,
        title: contract.titleEn,
        brief: contract.briefEn,
        hudLabel: contract.hudLabelEn,
        stars: [contract.star1En, contract.star2En, contract.star3En],
      }
    : {
        badge: contract.badgeRu,
        title: contract.titleRu,
        brief: contract.briefRu,
        hudLabel: contract.hudLabelRu,
        stars: [contract.star1Ru, contract.star2Ru, contract.star3Ru],
      };
}

export interface MissionOutcomeMetrics {
  survived: boolean;
  reachedFinish: boolean;
  placement: number;
  finishTimeSec: number;
  kills: number;
  stuntsPassed: number;
  nearMisses: number;
  obstacleHits: number;
  finalArmorPct: number;
  cargoDelivered: boolean;
  generatorsDestroyed: number;
  coresCollected: number;
  reactorRemainingSec: number;
  bossDefeated: boolean;
  bossDamageDealt: number;
  laserGatesCleared: number;
}

export interface MissionStarEvaluation {
  stars: 0 | 1 | 2 | 3;
  primaryCompleted: boolean; // true when >= 1★ (unlocks next map)
  objectiveCurrent: number;
  objectiveTarget: number;
}

export function evaluateMissionContractStars(
  mapId: MapId,
  m: MissionOutcomeMetrics
): MissionStarEvaluation {
  const c = getMissionContractByMapId(mapId);
  const finished = m.survived && m.reachedFinish;

  switch (c.contractId) {
    case 'breakthrough': {
      const s1 = finished && m.placement <= 4;
      const s2 = finished && m.placement <= 2;
      const s3 = finished && m.placement === 1;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: finished ? Math.max(0, 5 - m.placement) : 0,
        objectiveTarget: 4,
      };
    }
    case 'contraband': {
      const s1 = finished;
      const s2 = finished && m.cargoDelivered;
      const s3 = finished && m.cargoDelivered && m.placement <= 2;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: m.cargoDelivered ? 1 : 0,
        objectiveTarget: 1,
      };
    }
    case 'shield_breach': {
      const gens = Math.max(0, m.generatorsDestroyed);
      const s1 = finished && gens >= 1;
      const s2 = finished && gens >= c.generatorsRequired;
      const s3 = s2 && m.placement <= 2;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.min(c.generatorsRequired, gens),
        objectiveTarget: c.generatorsRequired,
      };
    }
    case 'meteor_storm': {
      const dodges = m.stuntsPassed + m.nearMisses;
      const s1 = finished;
      const s2 = finished && m.obstacleHits <= 2 && dodges >= 3;
      const s3 = finished && m.obstacleHits === 0 && m.placement <= 2;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.min(3, dodges),
        objectiveTarget: 3,
      };
    }
    case 'fugitive_hunt': {
      const s1 = finished && (m.bossDefeated || m.bossDamageDealt > 0 || m.placement <= 3);
      const s2 = finished && m.bossDefeated;
      const s3 = s2 && m.finishTimeSec <= 46 && m.finalArmorPct > 0;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: m.bossDefeated ? 1 : 0,
        objectiveTarget: 1,
      };
    }
    case 'reactor_drain': {
      const rem = Math.max(0, m.reactorRemainingSec);
      const s1 = finished && rem > 0;
      const s2 = finished && rem >= 6;
      const s3 = finished && rem >= 10 && m.placement <= 2;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.round(rem),
        objectiveTarget: 6,
      };
    }
    case 'core_evac': {
      const cores = Math.max(0, m.coresCollected);
      const s1 = finished && cores >= 1;
      const s2 = finished && cores >= c.coresRequired;
      const s3 = s2 && m.kills >= 1 && m.placement <= 2;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.min(c.coresRequired, cores),
        objectiveTarget: c.coresRequired,
      };
    }
    case 'elimination': {
      const s1 = finished && m.placement <= 3;
      const s2 = finished && m.placement <= 2;
      const s3 = finished && m.placement === 1;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: finished ? Math.max(0, 4 - m.placement) : 0,
        objectiveTarget: 3,
      };
    }
    case 'laser_grid': {
      const gates = Math.max(0, m.laserGatesCleared);
      const s1 = finished;
      const s2 = finished && gates >= c.laserGatesTarget && m.obstacleHits <= 2;
      const s3 = finished && m.placement <= 2 && m.finalArmorPct >= 25;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.min(c.laserGatesTarget, gates),
        objectiveTarget: c.laserGatesTarget,
      };
    }
    case 'boss_helios': {
      const s1 = finished && (m.placement <= 2 || m.bossDefeated);
      const s2 = finished && (m.bossDefeated || m.placement === 1);
      const s3 = finished && m.bossDefeated && m.placement === 1;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: m.bossDefeated ? 1 : 0,
        objectiveTarget: 1,
      };
    }
  }
}

// ============================================================================
// RISK RUN («КУШ-ЗАБЕГ»): Push-Your-Luck Escalating Waves + Twin Portal Fork
// ============================================================================

export interface RiskRunWaveConfig {
  wave: number;
  multiplier: number;
  baseFlys: number;
  bonusCards: number;
  minCardRarity: CardRarity;
  enemySpeedScale: number;
  enemyDamageScale: number;
  armorRepairOnContinuePct: number;
}

export function getRiskRunWaveConfig(wave: number): RiskRunWaveConfig {
  const w = Math.max(1, Math.round(wave));
  const multipliers = [1.0, 2.0, 3.5, 5.0, 7.0];
  const mult =
    w <= multipliers.length
      ? multipliers[w - 1]
      : Number((7.0 + (w - multipliers.length) * 2.2).toFixed(1));
  return {
    wave: w,
    multiplier: mult,
    baseFlys: 140 + (w - 1) * 55,
    bonusCards: w >= 3 ? 2 : 1,
    minCardRarity: w >= 4 ? 'legendary' : w >= 3 ? 'mythic' : w >= 2 ? 'epic' : 'rare',
    enemySpeedScale: Number((1 + (w - 1) * 0.065).toFixed(3)),
    enemyDamageScale: Number((0.92 + (w - 1) * 0.22).toFixed(3)),
    armorRepairOnContinuePct: 0.35,
  };
}

export function computeRiskRunWaveHaul(
  prevBankedFlys: number,
  prevCardsCount: number,
  wave: number
): { nextTotalFlys: number; nextCardsCount: number; multiplier: number; minRarity: CardRarity } {
  const cfg = getRiskRunWaveConfig(wave);
  const waveEarn = Math.round(cfg.baseFlys * cfg.multiplier);
  return {
    nextTotalFlys: prevBankedFlys + waveEarn,
    nextCardsCount: prevCardsCount + cfg.bonusCards,
    multiplier: cfg.multiplier,
    minRarity: cfg.minCardRarity,
  };
}

/**
 * Push-your-luck rule:
 * - Green Portal («Забрать куш»): keep 100% of accumulated Flys & cards safely.
 * - Destroyed in wave > 1 without Emergency Rescue Ad: lose 50% of unbanked Flys & half the bonus cards (min 1 kept if >=2).
 */
export function computeRiskRunCrashOutcome(
  accumulatedFlys: number,
  accumulatedCards: number,
  rescuedByAd: boolean
): { keptFlys: number; keptCards: number; lostFlys: number; lostCards: number } {
  if (rescuedByAd) {
    return {
      keptFlys: accumulatedFlys,
      keptCards: accumulatedCards,
      lostFlys: 0,
      lostCards: 0,
    };
  }
  const keptFlys = Math.round(accumulatedFlys * 0.5);
  const keptCards = Math.floor(accumulatedCards * 0.5);
  return {
    keptFlys,
    keptCards,
    lostFlys: Math.max(0, accumulatedFlys - keptFlys),
    lostCards: Math.max(0, accumulatedCards - keptCards),
  };
}

export const GAME_MODE_META: Record<
  GameMode,
  {
    id: GameMode;
    titleRu: string;
    titleEn: string;
    shortRu: string;
    shortEn: string;
    descRu: string;
    descEn: string;
    accentHex: string;
  }
> = {
  missions: {
    id: 'missions',
    titleRu: 'Миссии',
    titleEn: 'Missions',
    shortRu: '10 миссий · Разная длина и финиши · Звёзды ★',
    shortEn: '10 missions · Unique finishes · Stars ★',
    descRu: 'Зарабатывай звёзды ★ на 10 разных трассах, чтобы открыть новые корабли #4–#10.',
    descEn: 'Earn Stars ★ across 10 unique missions to unlock spacecraft #4–#10.',
    accentHex: '#2563eb',
  },
  free_flight: {
    id: 'free_flight',
    titleRu: 'Свободный полёт',
    titleEn: 'Free Flight',
    shortRu: 'Без давления · Поиск боевых модулей',
    shortEn: 'Chill · Find combat modules',
    descRu: 'Летай свободно по любой открытой планете и собирай контейнеры с боевыми модулями!',
    descEn: 'Explore any unlocked planet pressure-free and hunt combat module crates!',
    accentHex: '#2563eb',
  },
  risk_run: {
    id: 'risk_run',
    titleRu: 'Куш-забег',
    titleEn: 'Risk Run',
    shortRu: 'Зелёный — забрать · Красный ×2',
    shortEn: 'Green: Cash Out · Red: ×2',
    descRu: 'Азартный забег на куш Flys и модули: Зелёный портал (забрать) или Красный (дальше ×2)!',
    descEn: 'Push-your-luck Flys & modules run: Green Portal (cash out) or Red Portal (push ×2)!',
    accentHex: '#2563eb',
  },
};
