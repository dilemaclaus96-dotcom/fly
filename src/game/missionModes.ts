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
    badgeRu: 'ДУЭЛЬ 1 НА 1 · ГРУЗ',
    badgeEn: '1v1 DUEL · CARGO',
    titleRu: 'Перехват «Спектра»',
    titleEn: 'Spectre Intercept',
    briefRu: 'Дуэль один на один против тяжёлого «Спектра» с двойным запасом прочности! В начале гонки он вырывается вперёд и захватывает груз — догони, сбей его, перехвати груз и финишируй первым!',
    briefEn: 'One-on-one duel against a heavy double-hull Spectre! It surges ahead at launch to seize the cargo — chase it down, destroy it, intercept the cargo, and finish 1st!',
    hudLabelRu: 'СПЕКТР',
    hudLabelEn: 'SPECTRE',
    star1Ru: 'Рани «Спектр» и долети до финиша',
    star1En: 'Damage Spectre and reach the finish',
    star2Ru: 'Рани «Спектр», перехвати груз и долети до финиша',
    star2En: 'Damage Spectre, intercept the cargo, and reach the finish',
    star3Ru: 'Сбей «Спектр», перехвати груз и приди первым',
    star3En: 'Destroy Spectre, intercept the cargo, and finish 1st',
    enableCargoHeist: true,
    generatorsRequired: 1,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
    bossHp: 200,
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
    accentHex: '#fb923c',
    badgeRu: 'МЕТЕОРИТНЫЙ ДОЖДЬ',
    badgeEn: 'METEOR SHOWER',
    titleRu: 'Метеоритный дождь',
    titleEn: 'Meteor Shower',
    briefRu: 'Над лунной орбитой с неба обрушивается огненный метеоритный дождь! Уклоняйся от падающих глыб, сбивай соперников и вырви победу!',
    briefEn: 'A fiery meteor shower rains down from the lunar sky! Dodge falling meteors, shoot down rivals, and claim 1st place!',
    hudLabelRu: 'СБИТО',
    hudLabelEn: 'KILLS',
    star1Ru: 'Долети до финиша и сбей 1 противника',
    star1En: 'Reach the finish and destroy 1 rival',
    star2Ru: 'Не больше 2 столкновений и сбей 1 противника',
    star2En: 'At most 2 meteor hits and destroy 1 rival',
    star3Ru: 'Приди первым и уничтожь 3 противников',
    star3En: 'Finish 1st and destroy 3 rivals',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
    bossHp: 0,
    laserGatesTarget: 0,
    meteorStormScale: 1.5,
    firstClearStarBonusFlys: [70, 105, 155],
    cardDropCountByStar: [1, 2, 2],
    minCardRarity3Star: 'epic',
  },
  {
    mapId: 'sunset_city',
    mapIndex: 5,
    contractId: 'fugitive_hunt',
    finishKind: 'boss_takedown_beacon',
    accentHex: '#fb7185',
    badgeRu: 'ПЕРЕХВАТ КОНВОЯ',
    badgeEn: 'CONVOY INTERCEPT',
    titleRu: 'Сбей пару целей',
    titleEn: 'Down Both Targets',
    briefRu: 'Два вражеских «Спектра» прорываются вперёд — оба подсвечены красной окантовкой и отмечены маркерами цели. Выследи и сбей обоих ракетами!',
    briefEn: 'Two enemy Spectre escorts surge ahead with glowing red rim outlines and target markers. Track down and destroy both!',
    hudLabelRu: 'ЦЕЛИ',
    hudLabelEn: 'TARGETS',
    star1Ru: 'Сбей одну отмеченную цель и долети до финиша',
    star1En: 'Destroy 1 marked target and reach the finish',
    star2Ru: 'Уничтожь обе отмеченные цели до финиша',
    star2En: 'Destroy both marked targets before the finish',
    star3Ru: 'Уничтожь обе отмеченные цели и приди первым',
    star3En: 'Destroy both marked targets and finish 1st',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
    bossHp: 140,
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
    badgeRu: '3 ГРУЗА',
    badgeEn: 'TRIPLE CARGO',
    titleRu: 'Тройной груз',
    titleEn: 'Triple Cargo Run',
    briefRu: 'Вдоль разлома размещены 3 секретных груза! Прокладывай точный маршрут, собирай грузы, сбивай соперников и вырви первое место.',
    briefEn: 'Three secret cargo crates lie along the rift! Fly a tight line, grab the crates, shoot down rivals, and take 1st place.',
    hudLabelRu: 'ГРУЗЫ',
    hudLabelEn: 'CARGO',
    star1Ru: 'Собери 1 груз, уничтожь 1 противника и долети до финиша',
    star1En: 'Collect 1 cargo crate, destroy 1 rival, and finish',
    star2Ru: 'Собери 2 груза, уничтожь 3 противников и приди первым',
    star2En: 'Collect 2 cargo crates, destroy 3 rivals, and finish 1st',
    star3Ru: 'Собери 3 груза, уничтожь 2 противников и приди первым',
    star3En: 'Collect 3 cargo crates, destroy 2 rivals, and finish 1st',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 3,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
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
    badgeRu: 'ПОСТОЯННЫЙ БУСТ',
    badgeEn: 'PERMA-BOOST',
    titleRu: 'Бесконечный буст',
    titleEn: 'Endless Overdrive',
    briefRu: 'Двигатели заблокированы на максимальном бусте с первой секунды! Несись сквозь электрические метеориты, уклоняйся от ударов и сбивай соперников на предельной скорости.',
    briefEn: 'Engines are locked on permanent overdrive from launch! Tear through electric meteorites without crashing and destroy rivals at maximum speed.',
    hudLabelRu: 'БУСТ · СБИТО',
    hudLabelEn: 'BOOST · KILLS',
    star1Ru: 'Финишируй в топ-3, сбей 1 противника и сохрани ≥50% жизни',
    star1En: 'Finish Top-3, destroy 1 rival, and keep ≥50% HP',
    star2Ru: 'Приди первым и сбей 3 противников',
    star2En: 'Finish 1st and destroy 3 rivals',
    star3Ru: 'Приди первым, сбей 5 противников без ударов о метеориты',
    star3En: 'Finish 1st, destroy 5 rivals, and avoid every meteorite',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 0,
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
    accentHex: '#f59e0b',
    badgeRu: 'СБОР FLYS',
    badgeEn: 'FLYS HUNT',
    titleRu: 'Золотой пояс',
    titleEn: 'Golden Belt',
    briefRu: 'Пояс обломков усеян золотыми Flys! Собирай монеты на высокой скорости и сбивай соперников по пути к финишу.',
    briefEn: 'The debris belt is rich with golden Flys! Harvest coins at high speed and shoot down rivals on your way to the finish.',
    hudLabelRu: 'FLYS',
    hudLabelEn: 'FLYS',
    star1Ru: 'Собери 150 Flys, сбей 1 противника и приди первым',
    star1En: 'Collect 150 Flys, destroy 1 rival, and finish 1st',
    star2Ru: 'Собери 250 Flys, сбей 3 противников и долети до финиша',
    star2En: 'Collect 250 Flys, destroy 3 rivals, and reach the finish',
    star3Ru: 'Собери 300 Flys, сбей 3 противников и долети до финиша',
    star3En: 'Collect 300 Flys, destroy 3 rivals, and reach the finish',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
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
    briefRu: 'Штормовой ливень бьёт в лобовое! Пролетай точно в центр 4 вращающихся лазерных колец и долети до финиша.',
    briefEn: 'Torrential rain pounds the canopy! Thread cleanly through the center of 4 spinning laser rings and reach the finish.',
    hudLabelRu: 'КОЛЬЦА',
    hudLabelEn: 'RINGS',
    star1Ru: 'Долети до финиша',
    star1En: 'Reach the finish',
    star2Ru: 'Пролети через 4 лазерных кольца',
    star2En: 'Pass through 4 laser rings',
    star3Ru: 'Пролети через 4 кольца и приди первым или вторым',
    star3En: 'Pass through 4 laser rings and finish 1st or 2nd',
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
    badgeRu: 'ФИНАЛ · 2 БОССА',
    badgeEn: 'FINALE · TWIN BOSS',
    titleRu: 'Два «Гелиоса»',
    titleEn: 'Twin Helios',
    briefRu: 'Финальный бой против сразу двух флагманов «Гелиос»! У каждого мощная броня и корпус — подбирай ракеты на трассе, пробивай щиты и сбей обоих!',
    briefEn: 'Final showdown against TWO Helios flagships at once! Each packs heavy armor and hull — gather missiles on track, crack their armor, and take both down!',
    hudLabelRu: 'ГЕЛИОСЫ',
    hudLabelEn: 'HELIOS DUO',
    star1Ru: 'Пробей броню обоим «Гелиосам» и долети до финиша',
    star1En: 'Break armor on both Helios flagships and finish',
    star2Ru: 'Сбей одного «Гелиоса» и приди первым',
    star2En: 'Destroy 1 Helios flagship and finish 1st',
    star3Ru: 'Сбей обоих «Гелиосов» и приди первым',
    star3En: 'Destroy both Helios flagships and finish 1st',
    enableCargoHeist: false,
    generatorsRequired: 0,
    coresRequired: 0,
    reactorStartSec: 0,
    reactorRingBonusSec: 0,
    eliminationIntervalSec: 0,
    bossHp: 200,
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

export interface MissionDifficultyEase {
  isEased: boolean;
  damageMul: number;
  fireIntervalMul: number;
  laserGateRadiusMul: number;
}

/**
 * Eases combat and hazard pressure by 20% exclusively on Missions 3–10
 * (20% less incoming/collision damage, 25% longer enemy fire/rocket intervals = 20% lower fire rate,
 * and 20% wider laser-ring clearance on Map 9), leaving Missions 1–2 and Coin Farm unchanged.
 */
export function getMissionDifficultyEase(
  gameMode: GameMode,
  mapIndex: number
): MissionDifficultyEase {
  const isEased = gameMode === 'missions' && mapIndex >= 3 && mapIndex <= 10;
  return isEased
    ? { isEased: true, damageMul: 0.8, fireIntervalMul: 1.25, laserGateRadiusMul: 1.2 }
    : { isEased: false, damageMul: 1, fireIntervalMul: 1, laserGateRadiusMul: 1 };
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
  finalHpPct?: number;
  cargoDelivered: boolean;
  generatorsDestroyed: number;
  coresCollected: number;
  reactorRemainingSec: number;
  bossDefeated: boolean;
  bossDamageDealt: number;
  bossArmorBrokenCount?: number;
  laserGatesCleared: number;
  markedTargetsDestroyed?: number;
  boostTimeSec?: number;
  missionFlysCollected?: number;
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
      // Map 3: 1v1 Duel vs Heavy Spectre + Cargo Intercept
      // 1★: Wound Spectre and finish
      // 2★: Wound Spectre, intercept cargo, and finish
      // 3★: Destroy Spectre, intercept cargo, and finish 1st
      const spectreDestroyed =
        m.bossDefeated ||
        (m.markedTargetsDestroyed !== undefined && m.markedTargetsDestroyed >= 1) ||
        m.generatorsDestroyed >= 1 ||
        m.kills >= 1;
      const spectreDamaged = m.bossDamageDealt > 0 || spectreDestroyed;
      const s1 = finished && spectreDamaged;
      const s2 = finished && spectreDamaged && m.cargoDelivered;
      const s3 = finished && spectreDestroyed && m.cargoDelivered && m.placement === 1;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: spectreDestroyed ? 1 : 0,
        objectiveTarget: 1,
      };
    }
    case 'meteor_storm': {
      // Map 4: Lunar Meteor Shower
      // 1★: Finish and destroy at least 1 rival
      // 2★: Finish with at most 2 collisions and destroy at least 1 rival
      // 3★: Finish 1st and destroy at least 3 rivals
      const s1 = finished && m.kills >= 1;
      const s2 = finished && m.kills >= 1 && m.obstacleHits <= 2;
      const s3 = finished && m.kills >= 3 && m.placement === 1;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.min(3, Math.max(0, m.kills)),
        objectiveTarget: 3,
      };
    }
    case 'fugitive_hunt': {
      // Map 5: Twin Red-Outlined Convoy Intercept (2 red-outlined targets)
      const downed =
        m.markedTargetsDestroyed !== undefined
          ? Math.min(2, Math.max(0, m.markedTargetsDestroyed))
          : m.bossDefeated
          ? 2
          : m.bossDamageDealt > 0
          ? 1
          : 0;
      const s1 = finished && downed >= 1;
      const s2 = finished && downed >= 2;
      const s3 = finished && downed >= 2 && m.placement === 1;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: downed,
        objectiveTarget: 2,
      };
    }
    case 'reactor_drain': {
      // Map 6: Triple Cargo Run (3 cargo crates + kills + 1st)
      // 1★: 1 cargo + 1 kill + finish
      // 2★: 2 cargo + 3 kills + 1st place
      // 3★: 3 cargo + 2 kills + 1st place
      const crates = Math.max(0, m.coresCollected);
      const s1 = finished && crates >= 1 && m.kills >= 1;
      const s2 = finished && crates >= 2 && m.kills >= 3 && m.placement === 1;
      const s3 = finished && crates >= 3 && m.kills >= 2 && m.placement === 1;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.min(3, crates),
        objectiveTarget: 3,
      };
    }
    case 'core_evac': {
      // Map 7: Permanent Boost Gauntlet
      // 1★: Top-3 + 1 kill + >=50% HP remaining
      // 2★: 1st place + 3 kills
      // 3★: 1st place + 5 kills + 0 meteorite collisions
      const hpPct = m.finalHpPct ?? 100;
      const s1 = finished && m.placement <= 3 && m.kills >= 1 && hpPct >= 50;
      const s2 = finished && m.placement === 1 && m.kills >= 3;
      const s3 = finished && m.placement === 1 && m.kills >= 5 && m.obstacleHits === 0;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.min(5, Math.max(0, m.kills)),
        objectiveTarget: 5,
      };
    }
    case 'elimination': {
      // Map 8: Golden Belt (Flys Hunt + Combat — NO elimination timer!)
      // 1★: 150 Flys + 1 kill + 1st place
      // 2★: 250 Flys + 3 kills + finish
      // 3★: 300 Flys + 3 kills + finish
      const flys = Math.max(0, m.missionFlysCollected ?? 0);
      const s1 = finished && flys >= 150 && m.kills >= 1 && m.placement === 1;
      const s2 = finished && flys >= 250 && m.kills >= 3;
      const s3 = finished && flys >= 300 && m.kills >= 3;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.min(300, flys),
        objectiveTarget: 300,
      };
    }
    case 'laser_grid': {
      const gates = Math.max(0, m.laserGatesCleared);
      const s1 = finished;
      const s2 = finished && gates >= c.laserGatesTarget;
      const s3 = finished && gates >= c.laserGatesTarget && m.placement <= 2;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: Math.min(c.laserGatesTarget, gates),
        objectiveTarget: c.laserGatesTarget,
      };
    }
    case 'boss_helios': {
      // Map 10: Twin Helios Boss Finale (2 flagships, 4 missiles each = 8 total)
      // 1★: Break armor on BOTH Helios flagships and finish
      // 2★: Destroy 1 Helios flagship and finish 1st
      // 3★: Destroy BOTH Helios flagships and finish 1st
      const bossesDestroyed =
        m.markedTargetsDestroyed !== undefined
          ? Math.min(2, Math.max(0, m.markedTargetsDestroyed))
          : m.bossDefeated
          ? 2
          : Math.min(2, Math.max(0, m.kills));
      const armorBroken = Math.max(
        bossesDestroyed,
        m.bossArmorBrokenCount ?? (m.bossDamageDealt >= 200 ? 2 : m.bossDamageDealt >= 100 ? 1 : 0)
      );
      const s1 = finished && armorBroken >= 2;
      const s2 = finished && bossesDestroyed >= 1 && m.placement === 1;
      const s3 = finished && bossesDestroyed >= 2 && m.placement === 1;
      const stars: 0 | 1 | 2 | 3 = s3 ? 3 : s2 ? 2 : s1 ? 1 : 0;
      return {
        stars,
        primaryCompleted: stars >= 1,
        objectiveCurrent: bossesDestroyed,
        objectiveTarget: 2,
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
    maxFlys: 250,
    coinValueFlys: 2,
    coinSpacingUnits: 56,
  },
  emerald_bay: {
    mapId: 'emerald_bay',
    durationMin: 4,
    durationSec: 240,
    maxFlys: 350,
    coinValueFlys: 2,
    coinSpacingUnits: 58,
  },
  alpine: {
    mapId: 'alpine',
    durationMin: 6,
    durationSec: 360,
    maxFlys: 500,
    coinValueFlys: 2,
    coinSpacingUnits: 60,
  },
  glacier: {
    mapId: 'glacier',
    durationMin: 8,
    durationSec: 480,
    maxFlys: 750,
    coinValueFlys: 2,
    coinSpacingUnits: 62,
  },
  sunset_city: {
    mapId: 'sunset_city',
    durationMin: 10,
    durationSec: 600,
    maxFlys: 1500,
    coinValueFlys: 2,
    coinSpacingUnits: 64,
  },
  sahara: {
    mapId: 'sahara',
    durationMin: 20,
    durationSec: 1200,
    maxFlys: 3000,
    coinValueFlys: 2,
    coinSpacingUnits: 66,
  },
  neon_city: {
    mapId: 'neon_city',
    durationMin: 30,
    durationSec: 1800,
    maxFlys: 4000,
    coinValueFlys: 2,
    coinSpacingUnits: 66,
  },
  storm_sea: {
    mapId: 'storm_sea',
    durationMin: 40,
    durationSec: 2400,
    maxFlys: 7500,
    coinValueFlys: 2,
    coinSpacingUnits: 68,
  },
  volcano: {
    mapId: 'volcano',
    durationMin: 50,
    durationSec: 3000,
    maxFlys: 13500,
    coinValueFlys: 2,
    coinSpacingUnits: 68,
  },
  stratosphere: {
    mapId: 'stratosphere',
    durationMin: 60,
    durationSec: 3600,
    maxFlys: 20000,
    coinValueFlys: 2,
    coinSpacingUnits: 68,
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
 * Generates an engaging 3D Coin Farm spread across the asteroid corridor:
 * combines a wide flowing slalom anchor with a moderate organic scatter per coin so pilots
 * actively bank left/right and climb/dive to scoop up coins — never a boring straight line,
 * yet never wildly scattered out of view or reach.
 */
export function computeCoinFarmPlacement(
  input: CoinFarmPlacementInput
): CoinFarmPlacementResult {
  const { mapIndex, coinIndex, prevLat, prevVert } = input;
  const isEarlyMap = mapIndex <= 4;

  // Wide, readable 3D hunting corridor (clearly wider than straight-ahead magnet range!)
  const maxLat =
    mapIndex === 1 ? 58 : mapIndex === 2 ? 62 : isEarlyMap ? 65 : Math.min(74, 65 + (mapIndex - 4) * 1.5);
  const maxVert =
    mapIndex === 1 ? 20 : isEarlyMap ? 22 : Math.min(26, 22 + (mapIndex - 4) * 0.7);

  // Moderate, lively step envelope: fun to bank into without chaotic cross-screen teleports
  const maxStepLat = isEarlyMap ? 28 : 32;
  const maxStepVert = isEarlyMap ? 12 : 14;

  // Deterministic pseudo-random offsets per coin & map
  const h1 = Math.sin(coinIndex * 12.9898 + mapIndex * 78.233) * 43758.5453;
  const r1 = h1 - Math.floor(h1);
  const h2 = Math.sin(coinIndex * 39.3468 + mapIndex * 19.193) * 24634.6345;
  const r2 = h2 - Math.floor(h2);
  const h3 = Math.sin(coinIndex * 71.137 + mapIndex * 53.71) * 19283.417;
  const r3 = h3 - Math.floor(h3);

  // First 5 coins immediately showcase the lively left/right/high/low spread right from launch
  if (coinIndex < 5) {
    const intro: Array<[number, number]> = [
      [-18, 5.5],
      [14, -4.5],
      [34, 8.5],
      [20, -11.0],
      [-16, -6.5],
    ];
    const [lat, vert] = intro[coinIndex];
    const clampedLat = Math.max(-maxLat, Math.min(maxLat, lat));
    const clampedVert = Math.max(-maxVert, Math.min(maxVert, vert));
    return {
      lat: clampedLat,
      vert: clampedVert,
      nextAnchorLat: clampedLat * 0.78,
      nextAnchorVert: clampedVert * 0.75,
    };
  }

  // Flowing multi-frequency macro ribbon with soft-square wing dwell so coins spend real time
  // out on the left/right flanks and upper/lower altitudes instead of hovering dead-ahead!
  const phase = coinIndex * (isEarlyMap ? 0.34 : 0.4) + mapIndex * 1.15;
  const laneFlip = Math.floor(coinIndex / 9) % 2 === 0 ? 1 : -1;
  const wingWave = Math.tanh(Math.sin(phase) * 1.85);
  const anchorTargetLat =
    wingWave * (maxLat * 0.74) * laneFlip +
    Math.cos(phase * 0.43 + mapIndex) * (maxLat * 0.18);
  const vertWave = Math.tanh(Math.cos(phase * 0.76) * 1.45);
  const anchorTargetVert =
    vertWave * (maxVert * 0.72) +
    Math.sin(phase * 0.37 - mapIndex * 0.6) * (maxVert * 0.18);

  // Smoothly advance the macro anchor so coins stay part of a readable, carveable flow
  const anchorStepLat = isEarlyMap ? 18 : 21;
  const anchorStepVert = isEarlyMap ? 8 : 9.5;
  const nextAnchorLat = Math.max(
    -maxLat * 0.84,
    Math.min(
      maxLat * 0.84,
      prevLat + Math.max(-anchorStepLat, Math.min(anchorStepLat, anchorTargetLat - prevLat))
    )
  );
  const nextAnchorVert = Math.max(
    -maxVert * 0.82,
    Math.min(
      maxVert * 0.82,
      prevVert + Math.max(-anchorStepVert, Math.min(anchorStepVert, anchorTargetVert - prevVert))
    )
  );

  // Moderate, playful per-coin scatter around the flowing line ("лёгкий разброс")
  const sideBias = coinIndex % 3 === 0 ? 1 : coinIndex % 3 === 1 ? -1 : r3 > 0.5 ? 0.8 : -0.8;
  const scatterLatAmp = isEarlyMap ? 16.5 : 20.0;
  const scatterVertAmp = isEarlyMap ? 6.5 : 8.0;
  const scatterLat = sideBias * (0.48 + r1 * 0.52) * scatterLatAmp;
  const scatterVert = (r2 * 2 - 1) * scatterVertAmp;

  const rawLat = Math.max(-maxLat, Math.min(maxLat, nextAnchorLat + scatterLat));
  const rawVert = Math.max(-maxVert, Math.min(maxVert, nextAnchorVert + scatterVert));

  // Keep consecutive step comfortably steerable so active pilots can scoop up high combos
  const lat = Math.max(
    -maxLat,
    Math.min(maxLat, prevLat + Math.max(-maxStepLat, Math.min(maxStepLat, rawLat - prevLat)))
  );
  const vert = Math.max(
    -maxVert,
    Math.min(maxVert, prevVert + Math.max(-maxStepVert, Math.min(maxStepVert, rawVert - prevVert)))
  );

  return {
    lat,
    vert,
    nextAnchorLat,
    nextAnchorVert,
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
    shortRu: '2–60 мин · Сбор Flys · до 20 000 Flys',
    shortEn: '2–60 min · Harvest Flys · up to 20,000 Flys',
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

