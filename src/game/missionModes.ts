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
    badgeRu: 'ГОНКА',
    badgeEn: 'SPRINT RACE',
    titleRu: 'Обгони всех',
    titleEn: 'Outpace Everyone',
    briefRu: 'Обгони 5 соперников на скорости и приди к финишу первым!',
    briefEn: 'Outpace 5 rivals at full speed and cross the finish first!',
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
    badgeRu: 'ОХОТА ЗА ГРУЗОМ',
    badgeEn: 'CARGO HEIST',
    titleRu: 'Доставь груз',
    titleEn: 'Deliver the Cargo',
    briefRu: 'Забери груз с платформы или отбери [SHIFT] у соперника и донеси его до финиша!',
    briefEn: 'Grab the cargo crate from the pad or steal [SHIFT] from a rival and deliver it!',
    hudLabelRu: 'ГРУЗ',
    hudLabelEn: 'CARGO',
    star1Ru: 'Долети до финиша живым',
    star1En: 'Reach finish alive',
    star2Ru: 'Доставь груз на финиш',
    star2En: 'Deliver cargo to finish',
    star3Ru: 'Доставь груз в топ-2',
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
    badgeRu: 'ОХОТА НА ТУРЕЛИ',
    badgeEn: 'TURRET HUNT',
    titleRu: 'Зачистка турелей',
    titleEn: 'Turret Takedown',
    briefRu: 'Сбей ракетами [ЛКМ/E] 3 стреляющие турели на трассе и прорвись к финишу!',
    briefEn: 'Blast 3 firing laser turrets with missiles [LMB/E] and race to the finish!',
    hudLabelRu: 'ТУРЕЛИ',
    hudLabelEn: 'TURRETS',
    star1Ru: 'Финишируй и сбей ≥1 турель',
    star1En: 'Finish & destroy ≥1 turret',
    star2Ru: 'Уничтожь 3 турели и финишируй',
    star2En: 'Destroy 3 turrets & finish',
    star3Ru: '3 турели + финиш в топ-2',
    star3En: '3 turrets + Top-2 finish',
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
    badgeRu: 'АСТЕРОИДЫ',
    badgeEn: 'ASTEROID RUN',
    titleRu: 'Выживи в потоке',
    titleEn: 'Survive the Belt',
    briefRu: 'Пролети сквозь плотный поток астероидов и донеси броню корабля целой до финиша!',
    briefEn: 'Weave through the dense asteroid belt and keep your ship armor intact to the finish!',
    hudLabelRu: 'БРОНЯ',
    hudLabelEn: 'ARMOR',
    star1Ru: 'Долети до финиша живым',
    star1En: 'Reach the finish alive',
    star2Ru: 'Финишируй с бронёй ≥30%',
    star2En: 'Finish with ≥30% armor',
    star3Ru: 'Броня ≥60% + финиш в топ-2',
    star3En: '≥60% armor + Top-2 finish',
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
    badgeRu: 'ОХОТА НА БОССА',
    badgeEn: 'BOSS PURSUIT',
    titleRu: 'Сбей золотой корабль',
    titleEn: 'Down the Gold Ship',
    briefRu: 'Догони и взорви ракетами бронированный золотой корабль-беглец до финиша!',
    briefEn: 'Chase down and destroy the armored golden fugitive ship with missiles before the finish!',
    hudLabelRu: 'ЦЕЛЬ HP',
    hudLabelEn: 'TARGET HP',
    star1Ru: 'Финишируй и рань золотой корабль',
    star1En: 'Finish & damage the target',
    star2Ru: 'Сбей золотой корабль до финиша',
    star2En: 'Destroy the gold ship before finish',
    star3Ru: 'Сбей цель быстрее 46с с бронёй',
    star3En: 'Destroy target <46s with armor intact',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
    bossHp: 240,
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
    badgeRu: 'НА ВРЕМЯ',
    badgeEn: 'TIME TRIAL',
    titleRu: 'Гонка со временем',
    titleEn: 'Race the Clock',
    briefRu: 'Таймер тикает! Пролетай сквозь синие кольца (+5с) и сбивай врагов (+4с), чтобы успеть!',
    briefEn: 'Clock is ticking! Fly through blue rings (+5s) and down targets (+4s) to beat the timer!',
    hudLabelRu: 'ВРЕМЯ',
    hudLabelEn: 'TIME',
    star1Ru: 'Успей к финишу до нуля',
    star1En: 'Reach finish before zero',
    star2Ru: 'Финишируй с запасом ≥6 сек',
    star2En: 'Finish with ≥6s remaining',
    star3Ru: 'Топ-2 и запас времени ≥10 сек',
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
    badgeRu: 'БОЕВОЙ ВЫЛЕТ',
    badgeEn: 'COMBAT STRIKE',
    titleRu: 'Сбей 3 врагов',
    titleEn: 'Destroy 3 Targets',
    briefRu: 'Сбей ракетами [ЛКМ/E] 3 вражеских корабля или турели в грозовом секторе и финишируй!',
    briefEn: 'Shoot down 3 enemy ships or turrets with missiles [LMB/E] and reach the finish!',
    hudLabelRu: 'СБИТО',
    hudLabelEn: 'KILLS',
    star1Ru: 'Сбей ≥1 врага и финишируй',
    star1En: 'Destroy ≥1 target & finish',
    star2Ru: 'Сбей 3 врагов или турели',
    star2En: 'Destroy 3 ships or turrets',
    star3Ru: '3 сбития + финиш в топ-2',
    star3En: '3 kills + Top-2 finish',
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
    titleRu: 'Выбывание',
    titleEn: 'Elimination',
    briefRu: 'Каждые 12 секунд последний корабль взрывается! Держи темп и не окажись последним!',
    briefEn: 'Every 12 seconds the last-place ship explodes! Stay ahead and survive to the end!',
    hudLabelRu: 'ВЫЛЕТ',
    hudLabelEn: 'ELIM IN',
    star1Ru: 'Выживи и войди в топ-3',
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
    badgeRu: 'КОЛЬЦА В БУРЮ',
    badgeEn: 'STORM RINGS',
    titleRu: 'Лазерные кольца',
    titleEn: 'Laser Rings',
    briefRu: 'Пролетай точно в центр 4 вращающихся лазерных колец сквозь штормовой ливень!',
    briefEn: 'Fly cleanly through the center of 4 spinning laser rings in the storm!',
    hudLabelRu: 'КОЛЬЦА',
    hudLabelEn: 'RINGS',
    star1Ru: 'Долети до финиша сквозь бурю',
    star1En: 'Reach finish through the storm',
    star2Ru: 'Пройди ≥4 кольца (≤2 ударов)',
    star2En: 'Clear ≥4 rings (≤2 hits)',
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
    badgeRu: 'ФИНАЛЬНЫЙ БОСС',
    badgeEn: 'FINAL BOSS',
    titleRu: 'Босс: Гелиос',
    titleEn: 'Boss: Helios',
    briefRu: 'Финальная битва с флагманом #10 «Гелиос»! Взорви босса ракетами или приди к финишу 1-м!',
    briefEn: 'Final battle against Flagship #10 Helios! Blast the boss with missiles or finish 1st!',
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
    bossHp: 260,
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
      const s1 = finished;
      const s2 = finished && m.finalArmorPct >= 30;
      const s3 = finished && m.finalArmorPct >= 60 && m.placement <= 2;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.round(m.finalArmorPct),
        objectiveTarget: 60,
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
      const kills = Math.max(0, m.kills);
      const s1 = finished && kills >= 1;
      const s2 = finished && kills >= c.coresRequired;
      const s3 = s2 && m.placement <= 2;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.min(c.coresRequired, kills),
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
    shortRu: 'Без давления · Тренировка и Flys',
    shortEn: 'Chill · Practice & Flys',
    descRu: 'Летай свободно по любой открытой планете, тренируй виражи и зарабатывай Flys!',
    descEn: 'Explore any unlocked planet pressure-free and earn Flys!',
    accentHex: '#2563eb',
  },
  risk_run: {
    id: 'risk_run',
    titleRu: 'Куш-забег',
    titleEn: 'Risk Run',
    shortRu: 'Зелёный — забрать · Красный ×2',
    shortEn: 'Green: Cash Out · Red: ×2',
    descRu: 'Азартный забег на большой куш Flys: Зелёный портал (забрать) или Красный (дальше ×2)!',
    descEn: 'Push-your-luck high-stakes Flys run: Green Portal (cash out) or Red Portal (push ×2)!',
    accentHex: '#2563eb',
  },
};
