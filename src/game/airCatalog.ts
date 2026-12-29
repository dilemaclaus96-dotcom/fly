export type PlaneId =
  | 'strizh_1'
  | 'korsar_2'
  | 'typhoon_s'
  | 'yastreb_m'
  | 'valkyrie_gt'
  | 'buran_9'
  | 'phantom_x'
  | 'mirage_v'
  | 'thunder_s'
  | 'sokol_x_gold';

export type MapId =
  | 'canyon'
  | 'emerald_bay'
  | 'alpine'
  | 'glacier'
  | 'sunset_city'
  | 'sahara'
  | 'neon_city'
  | 'storm_sea'
  | 'volcano'
  | 'stratosphere';

export type MissionObjectiveType =
  | 'finish_top'
  | 'clean_stunts'
  | 'collect_coins'
  | 'near_misses'
  | 'barrel_rolls'
  | 'destroy_rivals'
  | 'survive_armor'
  | 'boost_time'
  | 'clean_finish'
  | 'collect_missiles';

export interface MissionDef {
  type: MissionObjectiveType;
  target: number;
  bonusFlys: number;
  titleRu: string;
  titleEn: string;
  descRu: string;
  descEn: string;
}

export type PlaneSilhouette =
  | 'prop_single'
  | 'prop_twin'
  | 'orbital_needle'
  | 'ion_twin_boom'
  | 'swept_twin'
  | 'delta_canard'
  | 'forward_swept'
  | 'twin_boom'
  | 'stealth_diamond'
  | 'supersonic_needle'
  | 'quad_heavy'
  | 'hyper_stealth';

export type MapTheme =
  | 'canyon'
  | 'abandoned_base'
  | 'glacier'
  | 'forest'
  | 'city_sunset'
  | 'desert'
  | 'city_night'
  | 'storm'
  | 'volcano'
  | 'stratosphere';

export interface PlaneDef {
  id: PlaneId;
  index: number;
  name: string;
  modelCode: string;
  tierLabel: string;
  silhouette: PlaneSilhouette;
  isFree: boolean;
  priceFlys: number;
  unlockMissionsRequired?: number;
  tierGlow?: 'cyan' | 'crimson' | 'violet' | 'gold';
  hullColor: number;
  secondaryColor: number;
  accentColor: number;
  canopyColor: number;
  flameColor: number;
  trailColor: number;
  swatchCss: string;
  accentCss: string;
  baseSpeedKmh: number;
  boostSpeedKmh: number;
  handling: number; // 72..100
  fireRatePerSec: number; // autocannon RPS
  bulletDamage: number;
  hasMissiles: boolean;
  salvoSize: 0 | 1 | 2; // 0 = no missiles (1-2), 1 = single launch (3-5), 2 = twin salvo (6-10)
  baseMissileCapacity: number; // 0 for free planes, 2..8 for jets
  maxMissileCapacity: number; // 0 or 6..10
  baseArmor: number; // 60..110 (max +50 spread across tiers + buyable upgrades)
  baseHp: number; // 100..155
}

export interface MapDef {
  id: MapId;
  index: number;
  name: string;
  difficultyLabel: string;
  regionTag: string;
  description: string;
  theme: MapTheme;
  isFree: boolean;
  priceFlys: number;
  chapter: 1 | 2 | 3;
  difficultyTier: number; // 1..10 combat/obstacle scaling tier
  mission: MissionDef;
  durationLabel: string;
  courseLengthMeters: number;
  ringCount: number;
  podiumFlys: [number, number, number];
  rivalBaseSpeedKmh: number;
  rivalSpreadKmh: number;
  rivalAggression: number; // 0.38..0.94
  skyVariant: 'canyon' | 'sunset' | 'dramatic' | 'aurora' | 'volcano' | 'orbital';
  palette: {
    skyTint: number;
    fogColor: number;
    fogDensity: number;
    sunColor: number;
    sunIntensity: number;
    hemiSky: number;
    hemiGround: number;
    terrainTint: number;
    waterTint: number;
    ringColor: number;
    ringAccent: number;
    cardGradient: string;
  };
  waypoints: [number, number, number][];
}

export interface FlysPackDef {
  id: string;
  badge?: string;
  title: string;
  subtitle: string;
  flysGrant: number;
  bonusMissiles?: number;
  adsRequired: number;
  adLabel: string;
  highlight?: 'gold' | 'cyan' | 'crimson';
}

export const PLANES: PlaneDef[] = [
  {
    id: 'strizh_1',
    index: 1,
    name: 'Искра',
    modelCode: 'SP-01',
    tierLabel: 'Лёгкий орбитальный перехватчик',
    silhouette: 'orbital_needle',
    isFree: true,
    priceFlys: 0,
    hullColor: 0xdbe7f5,
    secondaryColor: 0x243b55,
    accentColor: 0x38e8ff,
    canopyColor: 0x0b2238,
    flameColor: 0x39e9ff,
    trailColor: 0x8defff,
    swatchCss: '#dbe7f5',
    accentCss: '#38e8ff',
    baseSpeedKmh: 420,
    boostSpeedKmh: 545,
    handling: 72,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 1,
    baseMissileCapacity: 1,
    maxMissileCapacity: 1,
    baseArmor: 60,
    baseHp: 100,
  },
  {
    id: 'korsar_2',
    index: 2,
    name: 'Корсар-X',
    modelCode: 'CR-02',
    tierLabel: 'Тяжёлый двухдвигательный рейдер',
    silhouette: 'ion_twin_boom',
    isFree: true,
    priceFlys: 0,
    hullColor: 0xcbd8e6,
    secondaryColor: 0x2a3f5a,
    accentColor: 0xffb35c,
    canopyColor: 0x122238,
    flameColor: 0xff9556,
    trailColor: 0xffd29b,
    swatchCss: '#cbd8e6',
    accentCss: '#ffb35c',
    baseSpeedKmh: 465,
    boostSpeedKmh: 595,
    handling: 76,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 1,
    baseMissileCapacity: 1,
    maxMissileCapacity: 1,
    baseArmor: 66,
    baseHp: 106,
  },
  {
    id: 'typhoon_s',
    index: 3,
    name: 'Тайфун-Сигма',
    modelCode: 'TS-03',
    tierLabel: 'Манёвренный плазменный истребитель',
    silhouette: 'swept_twin',
    isFree: true,
    priceFlys: 0,
    unlockMissionsRequired: 0,
    hullColor: 0x386887,
    secondaryColor: 0x183a59,
    accentColor: 0x56e5ff,
    canopyColor: 0x091b2b,
    flameColor: 0x38bdf8,
    trailColor: 0x9beaff,
    swatchCss: '#386887',
    accentCss: '#56e5ff',
    baseSpeedKmh: 515,
    boostSpeedKmh: 665,
    handling: 80,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 1,
    baseMissileCapacity: 2,
    maxMissileCapacity: 2,
    baseArmor: 72,
    baseHp: 112,
  },
  {
    id: 'yastreb_m',
    index: 4,
    name: 'Ястреб-Зенит',
    modelCode: 'YZ-04',
    tierLabel: 'Высотный страж орбиты',
    silhouette: 'delta_canard',
    isFree: false,
    priceFlys: 0,
    unlockMissionsRequired: 3,
    hullColor: 0x7d91a4,
    secondaryColor: 0x2a4057,
    accentColor: 0xff705f,
    canopyColor: 0x101a29,
    flameColor: 0xff705f,
    trailColor: 0xffb4a3,
    swatchCss: '#7d91a4',
    accentCss: '#ff705f',
    baseSpeedKmh: 550,
    boostSpeedKmh: 710,
    handling: 84,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 1,
    baseMissileCapacity: 2,
    maxMissileCapacity: 2,
    baseArmor: 78,
    baseHp: 118,
  },
  {
    id: 'valkyrie_gt',
    index: 5,
    name: 'Валькирия-Нова',
    modelCode: 'VN-05',
    tierLabel: 'Экспериментальный крылатый перехватчик',
    silhouette: 'forward_swept',
    isFree: false,
    priceFlys: 0,
    unlockMissionsRequired: 4,
    hullColor: 0x27445d,
    secondaryColor: 0x142a43,
    accentColor: 0xb9a2ff,
    canopyColor: 0x091525,
    flameColor: 0xa78bfa,
    trailColor: 0xd2c7ff,
    swatchCss: '#27445d',
    accentCss: '#b9a2ff',
    baseSpeedKmh: 585,
    boostSpeedKmh: 755,
    handling: 88,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 1,
    baseMissileCapacity: 4,
    maxMissileCapacity: 4,
    baseArmor: 84,
    baseHp: 124,
  },
  {
    id: 'buran_9',
    index: 6,
    name: 'Буран',
    modelCode: 'BR-06',
    tierLabel: 'Тяжёлый ударный звездолёт',
    silhouette: 'quad_heavy',
    isFree: false,
    priceFlys: 0,
    unlockMissionsRequired: 5,
    hullColor: 0x742f3a,
    secondaryColor: 0x321c31,
    accentColor: 0xffc06d,
    canopyColor: 0x160f22,
    flameColor: 0xff6b43,
    trailColor: 0xffb18a,
    swatchCss: '#742f3a',
    accentCss: '#ffc06d',
    baseSpeedKmh: 620,
    boostSpeedKmh: 800,
    handling: 90,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 2,
    baseMissileCapacity: 2,
    maxMissileCapacity: 2,
    baseArmor: 90,
    baseHp: 130,
  },
  {
    id: 'phantom_x',
    index: 7,
    name: 'Фантом-X',
    modelCode: 'PX-07',
    tierLabel: 'Стелс-перехватчик нового поколения',
    silhouette: 'stealth_diamond',
    isFree: false,
    priceFlys: 0,
    unlockMissionsRequired: 6,
    tierGlow: 'cyan',
    hullColor: 0x303b4b,
    secondaryColor: 0x141d2a,
    accentColor: 0x5de2ff,
    canopyColor: 0x07131f,
    flameColor: 0x5de2ff,
    trailColor: 0xa7f3ff,
    swatchCss: '#303b4b',
    accentCss: '#5de2ff',
    baseSpeedKmh: 655,
    boostSpeedKmh: 845,
    handling: 93,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 2,
    baseMissileCapacity: 4,
    maxMissileCapacity: 4,
    baseArmor: 95,
    baseHp: 136,
  },
  {
    id: 'mirage_v',
    index: 8,
    name: 'Мираж-В',
    modelCode: 'MV-08',
    tierLabel: 'Сверхзвуковой импульсный клинок',
    silhouette: 'supersonic_needle',
    isFree: false,
    priceFlys: 0,
    unlockMissionsRequired: 7,
    tierGlow: 'crimson',
    hullColor: 0x385b83,
    secondaryColor: 0x1a355a,
    accentColor: 0x4d9dff,
    canopyColor: 0x08172b,
    flameColor: 0x4d9dff,
    trailColor: 0x9bc7ff,
    swatchCss: '#385b83',
    accentCss: '#4d9dff',
    baseSpeedKmh: 690,
    boostSpeedKmh: 890,
    handling: 95,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 2,
    baseMissileCapacity: 4,
    maxMissileCapacity: 4,
    baseArmor: 100,
    baseHp: 142,
  },
  {
    id: 'thunder_s',
    index: 9,
    name: 'Страйкер',
    modelCode: 'GS-09',
    tierLabel: 'Тяжёлый стелс-бомбардировщик',
    silhouette: 'twin_boom',
    isFree: false,
    priceFlys: 0,
    unlockMissionsRequired: 8,
    tierGlow: 'violet',
    hullColor: 0x37364f,
    secondaryColor: 0x171d32,
    accentColor: 0xc2a1ff,
    canopyColor: 0x0b1021,
    flameColor: 0xb68cff,
    trailColor: 0xd8c6ff,
    swatchCss: '#37364f',
    accentCss: '#c2a1ff',
    baseSpeedKmh: 725,
    boostSpeedKmh: 940,
    handling: 97,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 2,
    baseMissileCapacity: 2,
    maxMissileCapacity: 2,
    baseArmor: 105,
    baseHp: 148,
  },
  {
    id: 'sokol_x_gold',
    index: 10,
    name: 'Сокол-Омега',
    modelCode: 'SO-10',
    tierLabel: 'Гиперджет галактического класса',
    silhouette: 'hyper_stealth',
    isFree: false,
    priceFlys: 0,
    unlockMissionsRequired: 10,
    tierGlow: 'gold',
    hullColor: 0x151820,
    secondaryColor: 0x222733,
    accentColor: 0xffd66e,
    canopyColor: 0x17202c,
    flameColor: 0xffd66e,
    trailColor: 0xffedb5,
    swatchCss: '#151820',
    accentCss: '#ffd66e',
    baseSpeedKmh: 770,
    boostSpeedKmh: 1010,
    handling: 100,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 2,
    baseMissileCapacity: 4,
    maxMissileCapacity: 4,
    baseArmor: 110,
    baseHp: 155,
  },
];

function buildStormSeaDiveWaypoints(lengthUnits: number): [number, number, number][] {
  // Smooth dive under the storm ocean surface (y=52) into the underwater tunnel (y=18),
  // then a sharp steep climb out before the dead-end bulkhead (t~0.64 -> 0.72) back into stormy air!
  const profile: [number, number, number][] = [
    [0.0, 0, 88],
    [0.06, 40, 86],
    [0.12, -55, 84],
    [0.18, 25, 76],
    [0.24, 15, 42], // dives below y=52 surface
    [0.30, -35, 22],
    [0.36, 45, 19],
    [0.42, -50, 18],
    [0.48, 38, 19],
    [0.54, -28, 18],
    [0.59, 0, 19], // approaching dead-end bulkhead
    [0.64, 0, 32], // sharp pull-up!
    [0.69, -18, 72], // breaches back out of ocean surface!
    [0.76, 55, 94],
    [0.83, -65, 96],
    [0.90, 48, 92],
    [0.95, -24, 90],
    [1.0, 0, 90],
  ];
  return profile.map(([f, x, y]) => [x, y, Math.round(-f * lengthUnits)]);
}

function buildCourseWaypoints(
  seed: number,
  lengthUnits: number,
  lateralAmp: number,
  vertBase: number,
  vertAmp: number,
  difficultyIndex = 1
): [number, number, number][] {
  const pts: [number, number, number][] = [];
  // More control points on harder tracks allow tighter S-bends, hairpins, and corkscrew drops
  const count = difficultyIndex >= 7 ? 24 : difficultyIndex >= 3 ? 21 : 18;
  const turnFreq = 3.2 + (seed % 3) * 0.55 + Math.max(0, difficultyIndex - 2) * 0.34;
  const chicaneAmp = lateralAmp * (0.34 + Math.max(0, difficultyIndex - 2) * 0.055);
  const vertFreq = 4.2 + Math.max(0, difficultyIndex - 2) * 0.32;
  const ampBoost = 1 + Math.max(0, difficultyIndex - 2) * 0.07;

  for (let i = 0; i <= count; i++) {
    const f = i / count;
    const z = -f * lengthUnits;
    const env = Math.sin(Math.min(1, Math.max(0, (f - 0.035) / 0.93)) * Math.PI);
    const x =
      env *
      (Math.sin(f * Math.PI * turnFreq + seed) * lateralAmp * ampBoost +
        Math.cos(f * Math.PI * (5.4 + difficultyIndex * 0.42) + seed * 1.7) * chicaneAmp);
    const y =
      vertBase +
      env *
        (Math.sin(f * Math.PI * vertFreq + seed * 0.9) * vertAmp * ampBoost +
          Math.cos(f * Math.PI * (2.2 + difficultyIndex * 0.25)) * (vertAmp * 0.45));
    pts.push([Math.round(x), Math.round(Math.max(78, y)), Math.round(z)]);
  }
  return pts;
}

export const MAPS: MapDef[] = [
  // ==================== CHAPTER 1: TRACKS 1–10 ====================
  {
    id: 'canyon',
    index: 1,
    name: 'Фронтир Люмен',
    difficultyLabel: 'Разведка',
    regionTag: 'Люмен · Базальтовые острова',
    description: 'Сумеречная экзопланета с парящими базальтовыми островами, светящимися разломами и двумя лунами на фоне звёзд.',
    theme: 'canyon',
    isFree: true,
    priceFlys: 0,
    chapter: 1,
    difficultyTier: 1,
    mission: {
      type: 'collect_coins',
      target: 8,
      bonusFlys: 90,
      titleRu: 'Охотник за монетами',
      titleEn: 'Coin Hunter',
      descRu: 'Собери 8 сияющих монет Flys',
      descEn: 'Collect 8 glowing Flys coins',
    },
    durationLabel: '~45 сек',
    courseLengthMeters: 6800,
    ringCount: 20,
    podiumFlys: [170, 115, 75],
    rivalBaseSpeedKmh: 445,
    rivalSpreadKmh: 30,
    rivalAggression: 0.54,
    skyVariant: 'orbital',
    palette: {
      skyTint: 0x86d8ff,
      fogColor: 0x102846,
      fogDensity: 0.00022,
      sunColor: 0xd8f7ff,
      sunIntensity: 2.8,
      hemiSky: 0x2384b8,
      hemiGround: 0x172b4c,
      terrainTint: 0x456b86,
      waterTint: 0x102b4c,
      ringColor: 0x38e8ff,
      ringAccent: 0xf7cf68,
      cardGradient: 'linear-gradient(135deg, #102846 0%, #277da1 55%, #7ee8f2 100%)',
    },
    waypoints: buildCourseWaypoints(1, 6600, 175, 98, 18, 1),
  },
  {
    id: 'emerald_bay',
    index: 2,
    name: 'Луна Пепла',
    difficultyLabel: 'Лёгкая',
    regionTag: 'Пепельная луна · Магматические разломы',
    description: 'Небольшая вулканическая луна с чёрным стеклянным базальтом, раскалёнными трещинами и выбросами плазмы из кратеров.',
    theme: 'city_night',
    isFree: true,
    priceFlys: 0,
    chapter: 1,
    difficultyTier: 2,
    mission: {
      type: 'clean_stunts',
      target: 3,
      bonusFlys: 100,
      titleRu: 'Пилот пепельной луны',
      titleEn: 'Ash Moon Ace',
      descRu: 'Пройди 3 чистых манёвра между магматическими выбросами',
      descEn: 'Complete 3 clean maneuvers through plasma vents',
    },
    durationLabel: '~47 сек',
    courseLengthMeters: 7300,
    ringCount: 20,
    podiumFlys: [195, 130, 85],
    rivalBaseSpeedKmh: 480,
    rivalSpreadKmh: 32,
    rivalAggression: 0.58,
    skyVariant: 'volcano',
    palette: {
      skyTint: 0xffa17b,
      fogColor: 0x351326,
      fogDensity: 0.0003,
      sunColor: 0xff784f,
      sunIntensity: 2.65,
      hemiSky: 0x6a2c55,
      hemiGround: 0x210d19,
      terrainTint: 0x4c2634,
      waterTint: 0xe14b24,
      ringColor: 0xff9a55,
      ringAccent: 0x42dfff,
      cardGradient: 'linear-gradient(135deg, #210d19 0%, #8f2d3e 55%, #ff8547 100%)',
    },
    waypoints: buildCourseWaypoints(2, 7100, 195, 96, 18, 2),
  },
  {
    id: 'alpine',
    index: 3,
    name: 'Верфь Астра',
    difficultyLabel: 'Средняя',
    regionTag: 'Орбитальная верфь · Сборочные доки',
    description: 'Гигантская межпланетная верфь с доками, подвесными платформами, грузовыми кранами и движущимися секциями корпуса.',
    theme: 'abandoned_base',
    isFree: true,
    priceFlys: 0,
    chapter: 1,
    difficultyTier: 3,
    mission: {
      type: 'finish_top',
      target: 3,
      bonusFlys: 115,
      titleRu: 'Подиум верфи',
      titleEn: 'Shipyard Podium',
      descRu: 'Финишируй в топ-3 на орбитальной верфи',
      descEn: 'Finish in the top 3 at the orbital shipyard',
    },
    durationLabel: '~48 сек',
    courseLengthMeters: 7800,
    ringCount: 21,
    podiumFlys: [220, 150, 95],
    rivalBaseSpeedKmh: 518,
    rivalSpreadKmh: 34,
    rivalAggression: 0.63,
    skyVariant: 'orbital',
    palette: {
      skyTint: 0x8dbbe7,
      fogColor: 0x14283b,
      fogDensity: 0.00025,
      sunColor: 0xa9d9ff,
      sunIntensity: 2.55,
      hemiSky: 0x286080,
      hemiGround: 0x101d2d,
      terrainTint: 0x71899a,
      waterTint: 0x152a42,
      ringColor: 0x23d9ef,
      ringAccent: 0xffb84d,
      cardGradient: 'linear-gradient(135deg, #101d2d 0%, #31566d 55%, #1ab7d0 100%)',
    },
    waypoints: buildCourseWaypoints(4, 7600, 235, 102, 22, 3),
  },
  {
    id: 'glacier',
    index: 4,
    name: 'Крио-Гало',
    difficultyLabel: 'Средняя',
    regionTag: 'Ледяная луна · Кристальные ущелья',
    description: 'Ледяная луна с прозрачными кристаллическими стенами, сияющими трещинами и северным сиянием над глубокими разломами.',
    theme: 'glacier',
    isFree: false,
    priceFlys: 0,
    chapter: 1,
    difficultyTier: 3,
    mission: {
      type: 'barrel_rolls',
      target: 3,
      bonusFlys: 125,
      titleRu: 'Ледяной вихрь',
      titleEn: 'Frost Spin',
      descRu: 'Сделай 3 бочки [Q] в полёте',
      descEn: 'Perform 3 barrel rolls [Q]',
    },
    durationLabel: '~50 сек',
    courseLengthMeters: 8100,
    ringCount: 21,
    podiumFlys: [240, 165, 105],
    rivalBaseSpeedKmh: 540,
    rivalSpreadKmh: 36,
    rivalAggression: 0.65,
    skyVariant: 'aurora',
    palette: {
      skyTint: 0x8de8ff,
      fogColor: 0x0b2947,
      fogDensity: 0.00025,
      sunColor: 0xf4f6fa,
      sunIntensity: 2.55,
      hemiSky: 0x9aa4b4,
      hemiGround: 0x1b2028,
      terrainTint: 0x8bd8e8,
      waterTint: 0x073b59,
      ringColor: 0x5df4e6,
      ringAccent: 0xb9a7ff,
      cardGradient: 'linear-gradient(135deg, #08283f 0%, #087b9c 52%, #75f0df 100%)',
    },
    waypoints: buildCourseWaypoints(3, 7900, 210, 106, 22, 3),
  },
  {
    id: 'sunset_city',
    index: 5,
    name: 'Зелёный Предел',
    difficultyLabel: 'Средняя+',
    regionTag: 'Эдем-9 · Биолюминесцентные джунгли',
    description: 'Инопланетные джунгли с гигантскими светящимися спорами, парящими корнями и бирюзовыми водопадами под кольцом планеты.',
    theme: 'forest',
    isFree: false,
    priceFlys: 0,
    chapter: 1,
    difficultyTier: 4,
    mission: {
      type: 'boost_time',
      target: 6,
      bonusFlys: 135,
      titleRu: 'Биофорсаж',
      titleEn: 'Bio-Boost',
      descRu: 'Пролети 6 сек на форсаже сквозь потоки биолюминесцентной энергии',
      descEn: 'Boost through bioluminescent energy streams for 6s',
    },
    durationLabel: '~51 сек',
    courseLengthMeters: 8400,
    ringCount: 22,
    podiumFlys: [260, 175, 115],
    rivalBaseSpeedKmh: 562,
    rivalSpreadKmh: 38,
    rivalAggression: 0.68,
    skyVariant: 'dramatic',
    palette: {
      skyTint: 0x74d9c9,
      fogColor: 0x123a3a,
      fogDensity: 0.00027,
      sunColor: 0x9dffd6,
      sunIntensity: 2.45,
      hemiSky: 0x168c83,
      hemiGround: 0x102b31,
      terrainTint: 0x376b5d,
      waterTint: 0x0d7778,
      ringColor: 0x59f2c2,
      ringAccent: 0xd0ff73,
      cardGradient: 'linear-gradient(135deg, #102b31 0%, #14675d 55%, #68e4b7 100%)',
    },
    waypoints: buildCourseWaypoints(5, 8200, 245, 112, 24, 4),
  },
  {
    id: 'sahara',
    index: 6,
    name: 'Багровый Сдвиг',
    difficultyLabel: 'Сложная',
    regionTag: 'Красная пустыня · Пылевые вихри',
    description: 'Ржавая пустынная планета с огромными дюнами, каменными арками, пылевыми вихрями и заброшенными добывающими станциями.',
    theme: 'desert',
    isFree: false,
    priceFlys: 0,
    chapter: 1,
    difficultyTier: 4,
    mission: {
      type: 'collect_missiles',
      target: 2,
      bonusFlys: 150,
      titleRu: 'Арсенал Багрового Сдвига',
      titleEn: 'Redshift Arsenal',
      descRu: 'Подбери 2 ракеты на трассе',
      descEn: 'Collect 2 missile pickups',
    },
    durationLabel: '~52 сек',
    courseLengthMeters: 8800,
    ringCount: 22,
    podiumFlys: [285, 195, 125],
    rivalBaseSpeedKmh: 582,
    rivalSpreadKmh: 38,
    rivalAggression: 0.71,
    skyVariant: 'sunset',
    palette: {
      skyTint: 0xffbd8c,
      fogColor: 0x572a35,
      fogDensity: 0.0002,
      sunColor: 0xffb36b,
      sunIntensity: 2.85,
      hemiSky: 0x9a4f54,
      hemiGround: 0x3a1c2b,
      terrainTint: 0xb45a48,
      waterTint: 0x5c2c39,
      ringColor: 0x50cfff,
      ringAccent: 0xffd06a,
      cardGradient: 'linear-gradient(135deg, #3a1c2b 0%, #9d453e 55%, #e8a05b 100%)',
    },
    waypoints: buildCourseWaypoints(6, 8600, 255, 102, 22, 4),
  },
  {
    id: 'neon_city',
    index: 7,
    name: 'Перламутровый Небоград',
    difficultyLabel: 'Сложная',
    regionTag: 'Накрея · Вертикальный мегаполис',
    description: 'Многоуровневый инопланетный мегаполис над облаками: стеклянные башни, воздушные мосты, голографические маяки и узкие пролёты.',
    theme: 'city_sunset',
    isFree: false,
    priceFlys: 0,
    chapter: 1,
    difficultyTier: 5,
    mission: {
      type: 'destroy_rivals',
      target: 1,
      bonusFlys: 165,
      titleRu: 'Перехват Накреи',
      titleEn: 'Nacre Intercept',
      descRu: 'Сбей 1 соперника ракетой [E]',
      descEn: 'Destroy 1 rival with a missile',
    },
    durationLabel: '~53 сек',
    courseLengthMeters: 9200,
    ringCount: 22,
    podiumFlys: [310, 210, 135],
    rivalBaseSpeedKmh: 605,
    rivalSpreadKmh: 40,
    rivalAggression: 0.74,
    skyVariant: 'orbital',
    palette: {
      skyTint: 0xb3c8ff,
      fogColor: 0x211c4b,
      fogDensity: 0.00029,
      sunColor: 0xb8e6ff,
      sunIntensity: 2.45,
      hemiSky: 0x536bb4,
      hemiGround: 0x211a40,
      terrainTint: 0x58638c,
      waterTint: 0x171c43,
      ringColor: 0x63eaff,
      ringAccent: 0xff8fc8,
      cardGradient: 'linear-gradient(135deg, #211a40 0%, #444b8f 55%, #5fe0ed 100%)',
    },
    waypoints: buildCourseWaypoints(7, 9000, 265, 114, 24, 5),
  },
  {
    id: 'storm_sea',
    index: 8,
    name: 'Европа: Глубинный Рубеж',
    difficultyLabel: 'Очень сложная',
    regionTag: 'Европа · Подлёдный океан',
    description: 'Гонка под ледяной корой океанической луны: прозрачные ледяные своды, светящиеся морские существа и гидротермальные потоки.',
    theme: 'storm',
    isFree: false,
    priceFlys: 0,
    chapter: 1,
    difficultyTier: 5,
    mission: {
      type: 'survive_armor',
      target: 20,
      bonusFlys: 180,
      titleRu: 'Защитный купол Европы',
      titleEn: 'Europa Shield',
      descRu: 'Финишируй с бронёй не ниже 20% в подлёдном коридоре',
      descEn: 'Finish with at least 20% armor in the under-ice corridor',
    },
    durationLabel: '~54 сек',
    courseLengthMeters: 9600,
    ringCount: 23,
    podiumFlys: [335, 225, 145],
    rivalBaseSpeedKmh: 620,
    rivalSpreadKmh: 40,
    rivalAggression: 0.76,
    skyVariant: 'dramatic',
    palette: {
      skyTint: 0x75b9df,
      fogColor: 0x082b43,
      fogDensity: 0.00031,
      sunColor: 0x75d9ef,
      sunIntensity: 2.35,
      hemiSky: 0x167da4,
      hemiGround: 0x061d32,
      terrainTint: 0x24485b,
      waterTint: 0x075779,
      ringColor: 0x5ce8ff,
      ringAccent: 0xc0f4e8,
      cardGradient: 'linear-gradient(135deg, #061d32 0%, #075779 55%, #4bc6db 100%)',
    },
    waypoints: buildStormSeaDiveWaypoints(9400),
  },
  {
    id: 'volcano',
    index: 9,
    name: 'Штормовой Прорыв',
    difficultyLabel: 'Эксперт',
    regionTag: 'Стихия · Ливень и турбулентность',
    description: 'Плотный грозовой ливень и слабая видимость: путь свободен от метеоритов, но шквальный ветер и дождь сбивают курс и усложняют управление.',
    theme: 'volcano',
    isFree: false,
    priceFlys: 0,
    chapter: 1,
    difficultyTier: 6,
    mission: {
      type: 'clean_finish',
      target: 1,
      bonusFlys: 195,
      titleRu: 'Сквозь грозовой фронт',
      titleEn: 'Through the Storm Front',
      descRu: 'Удерживай курс под сильным ливнем и доберись до финиша',
      descEn: 'Hold course through blinding heavy rain and reach the finish',
    },
    durationLabel: '~55 сек',
    courseLengthMeters: 10000,
    ringCount: 23,
    podiumFlys: [365, 250, 160],
    rivalBaseSpeedKmh: 638,
    rivalSpreadKmh: 42,
    rivalAggression: 0.79,
    skyVariant: 'dramatic',
    palette: {
      skyTint: 0x1e2c3d,
      fogColor: 0x121b26,
      fogDensity: 0.00215,
      sunColor: 0x7a93b2,
      sunIntensity: 1.05,
      hemiSky: 0x2a3b52,
      hemiGround: 0x0b111a,
      terrainTint: 0x24303e,
      waterTint: 0x0b121c,
      ringColor: 0x67d9ff,
      ringAccent: 0xcfe8ff,
      cardGradient: 'linear-gradient(135deg, #0b111a 0%, #1c2938 52%, #47627d 100%)',
    },
    waypoints: buildCourseWaypoints(9, 9800, 290, 116, 26, 6),
  },
  {
    id: 'stratosphere',
    index: 10,
    name: 'Врата Гелиоса',
    difficultyLabel: 'Финал',
    regionTag: 'Звезда · Расплавленная лава',
    description: 'Раскалённая корона звезды: левитирующие сгустки жидкой лавы с каплями и глыбы застывшей магмы преграждают финальный путь.',
    theme: 'stratosphere',
    isFree: false,
    priceFlys: 0,
    chapter: 1,
    difficultyTier: 7,
    mission: {
      type: 'finish_top',
      target: 2,
      bonusFlys: 220,
      titleRu: 'Финал: Врата Гелиоса',
      titleEn: 'Finale: Helios Gate',
      descRu: 'Финишируй 1-м или 2-м мимо лавовых масс у звезды',
      descEn: 'Finish 1st or 2nd past molten lava masses near the star',
    },
    durationLabel: '~56 сек',
    courseLengthMeters: 10400,
    ringCount: 24,
    podiumFlys: [400, 275, 180],
    rivalBaseSpeedKmh: 655,
    rivalSpreadKmh: 42,
    rivalAggression: 0.81,
    skyVariant: 'orbital',
    palette: {
      skyTint: 0xb2dfff,
      fogColor: 0x07152e,
      fogDensity: 0.00018,
      sunColor: 0xffe6a3,
      sunIntensity: 3.0,
      hemiSky: 0x2563a6,
      hemiGround: 0x091326,
      terrainTint: 0x647d98,
      waterTint: 0x06142d,
      ringColor: 0xffd66e,
      ringAccent: 0x3ce4ff,
      cardGradient: 'linear-gradient(135deg, #071326 0%, #124b7e 52%, #f5bb58 100%)',
    },
    waypoints: buildCourseWaypoints(10, 10200, 305, 122, 26, 6),
  },
];


export const FLYS_STORE_PACKS: FlysPackDef[] = [
  {
    id: 'flys_starter',
    badge: 'БЫСТРЫЙ СТАРТ',
    title: 'Набор Аса',
    subtitle: 'Мгновенные Flys за 1 короткое видео — быстрый рывок к «Тайфуну»',
    flysGrant: 450,
    adsRequired: 1,
    adLabel: '1 видео',
    highlight: 'crimson',
  },
  {
    id: 'flys_900',
    badge: 'ВЫГОДНЕЕ',
    title: 'Боевой паёк',
    subtitle: 'Flys и запас ракет за 2 видео — укрепить броню и отбить атаки',
    flysGrant: 700,
    bonusMissiles: 4,
    adsRequired: 2,
    adLabel: '2 видео',
  },
  {
    id: 'flys_3500',
    badge: 'ПОПУЛЯРНЫЙ',
    title: 'Арсенал звена',
    subtitle: 'Серия из 3 видео: крупный резерв Flys и ракет на новые истребители',
    flysGrant: 1150,
    bonusMissiles: 6,
    adsRequired: 3,
    adLabel: '3 видео',
    highlight: 'cyan',
  },
  {
    id: 'flys_9500',
    badge: 'ЛУЧШАЯ ЦЕНА',
    title: 'Элитный сброс',
    subtitle: '4 видео — максимальный выгодный набор Flys и ракет для топ-самолётов',
    flysGrant: 1750,
    bonusMissiles: 8,
    adsRequired: 4,
    adLabel: '4 видео',
    highlight: 'gold',
  },
];

export const RIVAL_CALLSIGNS = [
  'Беркут',
  'Шторм',
  'Кобра',
  'Вихрь',
  'Молния',
];

export function getPlaneById(id: PlaneId): PlaneDef {
  return PLANES.find((p) => p.id === id) || PLANES[0];
}

export function getMapById(id: MapId): MapDef {
  return MAPS.find((m) => m.id === id) || MAPS[0];
}
