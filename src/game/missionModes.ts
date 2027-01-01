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
    badgeEn: 'RACE',
    titleRu: 'Гонка к финишу',
    titleEn: 'Sprint to the Finish',
    briefRu: 'Обойди 5 соперников и долети до финиша одним из первых!',
    briefEn: 'Outpace 5 rivals and finish on the podium!',
    hudLabelRu: 'МЕСТО',
    hudLabelEn: 'RANK',
    star1Ru: 'Приди третьим',
    star1En: 'Finish 3rd',
    star2Ru: 'Приди вторым',
    star2En: 'Finish 2nd',
    star3Ru: 'Победи — приди первым',
    star3En: 'Win — finish 1st',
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
    briefRu: 'Забери секретный груз с платформы или отбери его [SHIFT] у рейдера и доставь к финишу!',
    briefEn: 'Grab the secret cargo from the pad or take it from the raider [SHIFT] and reach the finish!',
    hudLabelRu: 'ГРУЗ',
    hudLabelEn: 'CARGO',
    star1Ru: 'Долети до финиша',
    star1En: 'Reach the finish',
    star2Ru: 'Доставь груз к финишу',
    star2En: 'Deliver cargo to the finish',
    star3Ru: 'Доставь груз и приди первым или вторым',
    star3En: 'Deliver cargo and finish 1st or 2nd',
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
    badgeRu: 'ВОЗДУШНЫЙ БОЙ',
    badgeEn: 'DOGFIGHT',
    titleRu: 'Сбей 2 соперников',
    titleEn: 'Down 2 Rivals',
    briefRu: 'Соперники открывают плотный огонь! Сбей ракетами [ЛКМ/E] 2 вражеских корабля и приди на подиум (Топ-3)!',
    briefEn: 'Rivals open heavy fire! Shoot down 2 enemy ships with missiles [LMB/E] and finish on the podium (Top-3)!',
    hudLabelRu: 'СБИТО',
    hudLabelEn: 'KILLS',
    star1Ru: 'Сбей 1 соперника и долети до финиша',
    star1En: 'Destroy 1 rival and reach the finish',
    star2Ru: 'Сбей 2 соперников и приди в топ-3',
    star2En: 'Destroy 2 rivals and finish Top-3',
    star3Ru: 'Сбей 2 соперников и приди первым или вторым',
    star3En: 'Destroy 2 rivals and finish 1st or 2nd',
    enableCargoHeist: false,
    generatorsRequired: 2,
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
    titleRu: 'Метеоритный шторм',
    titleEn: 'Meteor Storm',
    briefRu: 'Прорвись сквозь плотный поток ледяных астероидов — не врезайся в камни, чтобы взять 3★!',
    briefEn: 'Break through the dense glacial asteroid stream without slamming into rocks!',
    hudLabelRu: 'УДАРЫ',
    hudLabelEn: 'HITS',
    star1Ru: 'Долети до финиша',
    star1En: 'Reach the finish',
    star2Ru: 'Долети, задев не больше 2 препятствий',
    star2En: 'Finish with at most 2 obstacle hits',
    star3Ru: 'Долети без единого столкновения',
    star3En: 'Finish without hitting any obstacles',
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
    briefRu: 'Догони и взорви ракетами бронированный золотой корабль, пока он не долетел до финиша!',
    briefEn: 'Chase down and destroy the armored golden fugitive ship before it reaches the finish!',
    hudLabelRu: 'ЦЕЛЬ HP',
    hudLabelEn: 'TARGET HP',
    star1Ru: 'Долети до финиша и рань золотой корабль',
    star1En: 'Finish and damage the golden ship',
    star2Ru: 'Уничтожь золотой корабль до финиша',
    star2En: 'Destroy the golden ship before the finish',
    star3Ru: 'Уничтожь золотой корабль быстрее 46 секунд',
    star3En: 'Destroy the golden ship in under 46 seconds',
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
    briefRu: 'Таймер тикает до нуля! Пролетай сквозь синие кольца (+5 сек) и сбивай врагов (+4 сек), чтобы успеть до финиша!',
    briefEn: 'Clock is ticking! Fly through blue rings (+5s) or destroy enemies (+4s) to reach the finish in time!',
    hudLabelRu: 'ВРЕМЯ',
    hudLabelEn: 'TIME',
    star1Ru: 'Успей к финишу, пока время не вышло',
    star1En: 'Reach the finish before time runs out',
    star2Ru: 'Долети с запасом от 6 секунд',
    star2En: 'Finish with at least 6s left',
    star3Ru: 'Приди первым или вторым с запасом от 10 секунд',
    star3En: 'Finish 1st or 2nd with at least 10s left',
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
    titleRu: 'Сбей 3 соперников',
    titleEn: 'Destroy 3 Rivals',
    briefRu: 'Сбей ракетами [ЛКМ/E] 3 вражеских корабля в грозовом секторе и приди в топ-3!',
    briefEn: 'Shoot down 3 rival ships with missiles [LMB/E] across the storm sector and finish Top-3!',
    hudLabelRu: 'СБИТО',
    hudLabelEn: 'KILLS',
    star1Ru: 'Сбей 1 соперника и долети до финиша',
    star1En: 'Destroy 1 rival and finish',
    star2Ru: 'Сбей 3 соперников и приди в топ-3',
    star2En: 'Destroy 3 rivals and finish Top-3',
    star3Ru: 'Сбей 3 соперников и приди первым или вторым',
    star3En: 'Destroy 3 rivals and finish 1st or 2nd',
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
    briefRu: 'Каждые 12 секунд корабль на последнем месте взрывается — даже твой! Держи темп и долети до финиша.',
    briefEn: 'Every 12 seconds the last-place ship explodes — including yours! Stay ahead to survive.',
    hudLabelRu: 'ВЫЛЕТ ЧЕРЕЗ',
    hudLabelEn: 'ELIM IN',
    star1Ru: 'Приди третьим',
    star1En: 'Finish 3rd',
    star2Ru: 'Приди вторым',
    star2En: 'Finish 2nd',
    star3Ru: 'Победи — приди первым',
    star3En: 'Win — finish 1st',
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
    badgeRu: 'ЛАЗЕРНЫЕ КОЛЬЦА',
    badgeEn: 'LASER RINGS',
    titleRu: 'Сквозь ливень и лазеры',
    titleEn: 'Storm Laser Rings',
    briefRu: 'Пролетай точно в центр 4 вращающихся лазерных колец сквозь штормовой ливень и долети до финиша!',
    briefEn: 'Fly cleanly through the center of 4 spinning laser rings in the heavy rain storm and finish!',
    hudLabelRu: 'КОЛЬЦА',
    hudLabelEn: 'RINGS',
    star1Ru: 'Долети до финиша',
    star1En: 'Reach the finish',
    star2Ru: 'Пролети через 4 лазерных кольца',
    star2En: 'Pass through 4 laser rings',
    star3Ru: 'Приди первым или вторым',
    star3En: 'Finish 1st or 2nd',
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
    badgeRu: 'БОСС · ФИНАЛ 1 НА 1',
    badgeEn: 'BOSS · 1v1 FINALE',
    titleRu: 'Финальная дуэль: Гелиос',
    titleEn: 'Final Duel: Helios',
    briefRu: 'Дуэль один на один с флагманом «Гелиос» у самой звезды! Уничтожь босса ракетами или приди первым.',
    briefEn: 'One-on-one duel against flagship Helios beside the star! Destroy it with missiles or finish 1st.',
    hudLabelRu: 'БОСС ГЕЛИОС',
    hudLabelEn: 'BOSS HELIOS',
    star1Ru: 'Долети до финиша',
    star1En: 'Reach the finish',
    star2Ru: 'Уничтожь «Гелиос» или приди первым',
    star2En: 'Destroy Helios or finish 1st',
    star3Ru: 'Уничтожь «Гелиос» и приди первым',
    star3En: 'Destroy Helios and finish 1st',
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
      const kills = Math.max(0, m.kills);
      const req = Math.max(1, c.generatorsRequired);
      const s1 = finished && kills >= 1;
      const s2 = finished && kills >= req && m.placement <= 3;
      const s3 = finished && kills >= req && m.placement <= 2;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.min(req, kills),
        objectiveTarget: req,
      };
    }
    case 'meteor_storm': {
      const s1 = finished;
      const s2 = finished && m.obstacleHits <= 2;
      const s3 = finished && m.obstacleHits === 0;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.max(0, m.obstacleHits),
        objectiveTarget: 2,
      };
    }
    case 'fugitive_hunt': {
      const s1 = finished && (m.bossDefeated || m.bossDamageDealt > 0 || m.placement <= 3);
      const s2 = finished && m.bossDefeated;
      const s3 = s2 && m.finishTimeSec <= 46;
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
      const s2 = finished && kills >= c.coresRequired && m.placement <= 3;
      const s3 = finished && kills >= c.coresRequired && m.placement <= 2;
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
      const s2 = finished && gates >= c.laserGatesTarget;
      const s3 = finished && m.placement <= 2;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.min(c.laserGatesTarget, gates),
        objectiveTarget: c.laserGatesTarget,
      };
    }
    case 'boss_helios': {
      const s1 = finished;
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

export interface CoinFarmMapConfig {
  mapId: MapId;
  durationMin: number;
  durationSec: number;
  maxFlys: number;
  coinValueFlys: number;
  /** Spacing in world units between consecutive spawned Flys coins along the flight corridor */
  coinSpacingUnits: number;
}

export const COIN_FARM_CONFIGS: Record<MapId, CoinFarmMapConfig> = {
  canyon: {
    mapId: 'canyon',
    durationMin: 2,
    durationSec: 120,
    maxFlys: 500,
    coinValueFlys: 2,
    coinSpacingUnits: 42,
  },
  emerald_bay: {
    mapId: 'emerald_bay',
    durationMin: 4,
    durationSec: 240,
    maxFlys: 700,
    coinValueFlys: 2,
    coinSpacingUnits: 46,
  },
  alpine: {
    mapId: 'alpine',
    durationMin: 6,
    durationSec: 360,
    maxFlys: 1000,
    coinValueFlys: 2,
    coinSpacingUnits: 48,
  },
  glacier: {
    mapId: 'glacier',
    durationMin: 8,
    durationSec: 480,
    maxFlys: 1500,
    coinValueFlys: 2,
    coinSpacingUnits: 50,
  },
  sunset_city: {
    mapId: 'sunset_city',
    durationMin: 10,
    durationSec: 600,
    maxFlys: 3000,
    coinValueFlys: 2,
    coinSpacingUnits: 52,
  },
  sahara: {
    mapId: 'sahara',
    durationMin: 20,
    durationSec: 1200,
    maxFlys: 6000,
    coinValueFlys: 2,
    coinSpacingUnits: 54,
  },
  neon_city: {
    mapId: 'neon_city',
    durationMin: 30,
    durationSec: 1800,
    maxFlys: 9000,
    coinValueFlys: 2,
    coinSpacingUnits: 56,
  },
  storm_sea: {
    mapId: 'storm_sea',
    durationMin: 40,
    durationSec: 2400,
    maxFlys: 15000,
    coinValueFlys: 2,
    coinSpacingUnits: 58,
  },
  volcano: {
    mapId: 'volcano',
    durationMin: 50,
    durationSec: 3000,
    maxFlys: 27000,
    coinValueFlys: 2,
    coinSpacingUnits: 60,
  },
  stratosphere: {
    mapId: 'stratosphere',
    durationMin: 60,
    durationSec: 3600,
    maxFlys: 40000,
    coinValueFlys: 2,
    coinSpacingUnits: 60,
  },
};

export function getCoinFarmConfigByMapId(mapId: MapId): CoinFarmMapConfig {
  return COIN_FARM_CONFIGS[mapId] ?? COIN_FARM_CONFIGS.canyon;
}

export function formatCoinFarmDuration(durationMin: number, lang: AppLang): string {
  return lang === 'en' ? `${durationMin} MIN` : `${durationMin} МИН`;
}

export interface CoinFarmPlacementInput {
  mapIndex: number; // 1..10
  coinIndex: number;
  prevLat: number;
  prevVert: number;
}

export interface CoinFarmPlacementResult {
  lat: number;
  vert: number;
  nextAnchorLat: number;
  nextAnchorVert: number;
}

/**
 * Generates an engaging, flowing 3D Coin Farm slalom across the asteroid corridor.
 * Unlike extreme random teleportation (±84 units per coin), every consecutive coin
 * stays within a physically reachable step so skilled pilots weaving left/right/up/down
 * can realistically collect ~70-90% of coins while keeping the thrill of maneuvering.
 */
export function computeCoinFarmPlacement(
  input: CoinFarmPlacementInput
): CoinFarmPlacementResult {
  const { mapIndex, coinIndex, prevLat, prevVert } = input;
  const isEarlyMap = mapIndex <= 4;

  // Corridor half-widths scale gently from Map 1 to Map 10 (always comfortably on screen)
  const maxLat =
    mapIndex === 1 ? 28 : mapIndex === 2 ? 32 : isEarlyMap ? 36 : Math.min(44, 36 + (mapIndex - 4) * 1.4);
  const maxVert =
    mapIndex === 1 ? 10 : isEarlyMap ? 12 : Math.min(15, 12 + (mapIndex - 4) * 0.5);

  // Max jump between two consecutive coins — matched to ship turn speed over ~0.35s
  const maxStepLat = isEarlyMap ? 11.5 : 14;
  const maxStepVert = isEarlyMap ? 4.8 : 6.2;

  // Deterministic pseudo-random offsets per coin & map
  const h1 = Math.sin(coinIndex * 12.9898 + mapIndex * 78.233) * 43758.5453;
  const r1 = h1 - Math.floor(h1);
  const h2 = Math.sin(coinIndex * 39.3468 + mapIndex * 19.193) * 24634.6345;
  const r2 = h2 - Math.floor(h2);

  // First 5 coins ease in with a clean, readable weaving S-arc right ahead of the nose
  if (coinIndex < 5) {
    const intro: Array<[number, number]> = [
      [-6, 1.5],
      [6, 3.0],
      [16, 0.5],
      [10, -4.5],
      [-2, -6.0],
    ];
    const [lat, vert] = intro[coinIndex];
    const clampedLat = Math.max(-maxLat, Math.min(maxLat, lat));
    const clampedVert = Math.max(-maxVert, Math.min(maxVert, vert));
    return {
      lat: clampedLat,
      vert: clampedVert,
      nextAnchorLat: clampedLat,
      nextAnchorVert: clampedVert,
    };
  }

  // Smooth sweeping dual-frequency wave creates natural hunting arcs (left-right + up-down)
  const phase = coinIndex * (isEarlyMap ? 0.34 : 0.4) + mapIndex * 0.9;
  const waveTargetLat =
    Math.sin(phase) * (maxLat * 0.88) + Math.cos(phase * 0.47) * (maxLat * 0.14);
  const waveTargetVert =
    Math.cos(phase * 0.78) * (maxVert * 0.82) + Math.sin(phase * 0.39) * (maxVert * 0.18);

  // Subtle organic jitter so coins feel scattered among meteorites, never robotic
  const jitterLat = (r1 * 2 - 1) * (isEarlyMap ? 4.2 : 5.5);
  const jitterVert = (r2 * 2 - 1) * (isEarlyMap ? 2.0 : 2.6);

  const desiredLat = Math.max(-maxLat, Math.min(maxLat, waveTargetLat + jitterLat));
  const desiredVert = Math.max(-maxVert, Math.min(maxVert, waveTargetVert + jitterVert));

  // Clamp step from previous coin strictly inside maneuverable envelope
  const dLat = Math.max(-maxStepLat, Math.min(maxStepLat, desiredLat - prevLat));
  const dVert = Math.max(-maxStepVert, Math.min(maxStepVert, desiredVert - prevVert));

  const lat = Math.max(-maxLat, Math.min(maxLat, prevLat + dLat));
  const vert = Math.max(-maxVert, Math.min(maxVert, prevVert + dVert));

  return {
    lat,
    vert,
    nextAnchorLat: lat,
    nextAnchorVert: vert,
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
    titleRu: 'Фарм монет',
    titleEn: 'Coin Farm',
    shortRu: '2–60 мин · Сбор Flys · до 40 000 Flys',
    shortEn: '2–60 min · Harvest Flys · up to 40,000 Flys',
    descRu: 'Собирай золотые Flys на время среди метеоритов — чем дальше сектор, тем крупнее добыча!',
    descEn: 'Harvest golden Flys on a timer through asteroid corridors — deeper sectors pay massive hauls!',
    accentHex: '#f59e0b',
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

