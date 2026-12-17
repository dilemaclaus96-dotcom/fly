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
  | 'glacier'
  | 'alpine'
  | 'sunset_city'
  | 'sahara'
  | 'neon_city'
  | 'storm_sea'
  | 'volcano'
  | 'stratosphere';

export type PlaneSilhouette =
  | 'prop_single'
  | 'prop_twin'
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
  adLabel: string;
  highlight?: 'gold' | 'cyan' | 'crimson';
}

export const PLANES: PlaneDef[] = [
  {
    id: 'strizh_1',
    index: 1,
    name: 'Стриж',
    modelCode: 'ЯК-3Р',
    tierLabel: 'Винтовой перехватчик',
    silhouette: 'prop_single',
    isFree: true,
    priceFlys: 0,
    hullColor: 0xa3241f,
    secondaryColor: 0x3b1817,
    accentColor: 0xe2e8f0,
    canopyColor: 0x11151d,
    flameColor: 0xff5a1f,
    trailColor: 0xe2e8f0,
    swatchCss: '#a3241f',
    accentCss: '#e2e8f0',
    baseSpeedKmh: 420,
    boostSpeedKmh: 545,
    handling: 72,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: false,
    salvoSize: 0,
    baseMissileCapacity: 0,
    maxMissileCapacity: 0,
    baseArmor: 60,
    baseHp: 100,
  },
  {
    id: 'korsar_2',
    index: 2,
    name: 'Корсар',
    modelCode: 'P-38М',
    tierLabel: 'Двухмоторный штурмовик',
    silhouette: 'prop_twin',
    isFree: true,
    priceFlys: 0,
    hullColor: 0x4d523c,
    secondaryColor: 0x35392a,
    accentColor: 0xeab308,
    canopyColor: 0x161b20,
    flameColor: 0xf59e0b,
    trailColor: 0xd6d3c4,
    swatchCss: '#4d523c',
    accentCss: '#eab308',
    baseSpeedKmh: 465,
    boostSpeedKmh: 595,
    handling: 76,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: false,
    salvoSize: 0,
    baseMissileCapacity: 0,
    maxMissileCapacity: 0,
    baseArmor: 66,
    baseHp: 106,
  },
  {
    id: 'typhoon_s',
    index: 3,
    name: 'Тайфун',
    modelCode: 'СУ-35С',
    tierLabel: 'Реактивный истребитель',
    silhouette: 'swept_twin',
    isFree: false,
    priceFlys: 850,
    hullColor: 0x7eb8dc,
    secondaryColor: 0x4f8cb8,
    accentColor: 0xdc2626,
    canopyColor: 0x1a1e2a,
    flameColor: 0x38bdf8,
    trailColor: 0xb8ddf0,
    swatchCss: '#7eb8dc',
    accentCss: '#dc2626',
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
    name: 'Ястреб',
    modelCode: 'МИГ-31',
    tierLabel: 'Высотный перехватчик',
    silhouette: 'delta_canard',
    isFree: false,
    priceFlys: 1550,
    hullColor: 0x929ca6,
    secondaryColor: 0x262b33,
    accentColor: 0xdc2626,
    canopyColor: 0x1a202c,
    flameColor: 0xff5a1f,
    trailColor: 0xcbd5e1,
    swatchCss: '#929ca6',
    accentCss: '#dc2626',
    baseSpeedKmh: 550,
    boostSpeedKmh: 710,
    handling: 84,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 1,
    baseMissileCapacity: 3,
    maxMissileCapacity: 3,
    baseArmor: 78,
    baseHp: 118,
  },
  {
    id: 'valkyrie_gt',
    index: 5,
    name: 'Валькирия',
    modelCode: 'СУ-47',
    tierLabel: 'Обратная стреловидность',
    silhouette: 'forward_swept',
    isFree: false,
    priceFlys: 2450,
    hullColor: 0x8fb0c7,
    secondaryColor: 0x4a6c85,
    accentColor: 0xc81e1e,
    canopyColor: 0x131a24,
    flameColor: 0x38bdf8,
    trailColor: 0xbae6fd,
    swatchCss: '#8fb0c7',
    accentCss: '#4a6c85',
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
    modelCode: 'F-15EX',
    tierLabel: 'Ударный штурмовик',
    silhouette: 'twin_boom',
    isFree: false,
    priceFlys: 3500,
    hullColor: 0xa62822,
    secondaryColor: 0x6b1a16,
    accentColor: 0xe2e8f0,
    canopyColor: 0x141a24,
    flameColor: 0xff6b2b,
    trailColor: 0xfdba74,
    swatchCss: '#a62822',
    accentCss: '#e2e8f0',
    baseSpeedKmh: 620,
    boostSpeedKmh: 800,
    handling: 90,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 2,
    baseMissileCapacity: 5,
    maxMissileCapacity: 5,
    baseArmor: 90,
    baseHp: 130,
  },
  {
    id: 'phantom_x',
    index: 7,
    name: 'Фантом',
    modelCode: 'F-22X',
    tierLabel: 'Стелс V поколения',
    silhouette: 'stealth_diamond',
    isFree: false,
    priceFlys: 5100,
    tierGlow: 'cyan',
    hullColor: 0x7b848e,
    secondaryColor: 0x555e68,
    accentColor: 0xd4a64a,
    canopyColor: 0xb08a3e,
    flameColor: 0xff6b2b,
    trailColor: 0xcbd5e1,
    swatchCss: '#7b848e',
    accentCss: '#d4a64a',
    baseSpeedKmh: 655,
    boostSpeedKmh: 845,
    handling: 93,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 2,
    baseMissileCapacity: 6,
    maxMissileCapacity: 6,
    baseArmor: 95,
    baseHp: 136,
  },
  {
    id: 'mirage_v',
    index: 8,
    name: 'Мираж',
    modelCode: 'М-2000V',
    tierLabel: 'Сверхзвуковой клинок',
    silhouette: 'supersonic_needle',
    isFree: false,
    priceFlys: 7200,
    tierGlow: 'crimson',
    hullColor: 0x8da0b0,
    secondaryColor: 0x6b7f92,
    accentColor: 0x2563eb,
    canopyColor: 0x17202b,
    flameColor: 0xff6b2b,
    trailColor: 0xdbeafe,
    swatchCss: '#8da0b0',
    accentCss: '#2563eb',
    baseSpeedKmh: 690,
    boostSpeedKmh: 890,
    handling: 95,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 2,
    baseMissileCapacity: 6,
    maxMissileCapacity: 6,
    baseArmor: 100,
    baseHp: 142,
  },
  {
    id: 'thunder_s',
    index: 9,
    name: 'Страйкер',
    modelCode: 'YF-23X',
    tierLabel: 'Тяжёлый стелс-перехватчик',
    silhouette: 'quad_heavy',
    isFree: false,
    priceFlys: 9800,
    tierGlow: 'violet',
    hullColor: 0x3d444e,
    secondaryColor: 0x262c34,
    accentColor: 0xc89b42,
    canopyColor: 0xb68a38,
    flameColor: 0xff6b2b,
    trailColor: 0x94a3b8,
    swatchCss: '#3d444e',
    accentCss: '#c89b42',
    baseSpeedKmh: 725,
    boostSpeedKmh: 940,
    handling: 97,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 2,
    baseMissileCapacity: 7,
    maxMissileCapacity: 7,
    baseArmor: 105,
    baseHp: 148,
  },
  {
    id: 'sokol_x_gold',
    index: 10,
    name: 'Сокол Gold',
    modelCode: 'X-99 GOLD',
    tierLabel: 'Гиперджет VI поколения',
    silhouette: 'hyper_stealth',
    isFree: false,
    priceFlys: 13800,
    tierGlow: 'gold',
    hullColor: 0x151820,
    secondaryColor: 0x222733,
    accentColor: 0xe5c07b,
    canopyColor: 0x453214,
    flameColor: 0xff5a1f,
    trailColor: 0xe5c07b,
    swatchCss: '#151820',
    accentCss: '#e5c07b',
    baseSpeedKmh: 770,
    boostSpeedKmh: 1010,
    handling: 100,
    fireRatePerSec: 0,
    bulletDamage: 0,
    hasMissiles: true,
    salvoSize: 2,
    baseMissileCapacity: 8,
    maxMissileCapacity: 8,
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
  {
    id: 'canyon',
    index: 1,
    name: 'Солнечный Каньон',
    difficultyLabel: 'Новичок',
    regionTag: 'Каньон · Камнепады',
    description: 'Сухой красный каньон без воды: каменные арки, скальные туннели и падающие сверху глыбы',
    theme: 'canyon',
    isFree: true,
    priceFlys: 0,
    durationLabel: '~45 сек',
    courseLengthMeters: 6800,
    ringCount: 18,
    podiumFlys: [150, 90, 45],
    rivalBaseSpeedKmh: 445,
    rivalSpreadKmh: 30,
    rivalAggression: 0.54,
    skyVariant: 'canyon',
    palette: {
      skyTint: 0xffe6c7,
      fogColor: 0xc97b4b,
      fogDensity: 0.00034,
      sunColor: 0xffd59e,
      sunIntensity: 2.75,
      hemiSky: 0x9bd2ff,
      hemiGround: 0x8c4223,
      terrainTint: 0xd87a4a,
      waterTint: 0x8c4223,
      ringColor: 0xf59e0b,
      ringAccent: 0xfbbf24,
      cardGradient: 'linear-gradient(135deg, #7c2d12 0%, #c2410c 52%, #f59e0b 100%)',
    },
    waypoints: buildCourseWaypoints(1, 6600, 175, 98, 18, 1),
  },
  {
    id: 'emerald_bay',
    index: 2,
    name: 'Военная База',
    difficultyLabel: 'Лёгкая',
    regionTag: 'Ангары · ПВО-кипиш',
    description: 'Огромная военная база: пролёты сквозь гигантские ангары, взрывы и запуски ракет ПВО',
    theme: 'abandoned_base',
    isFree: true,
    priceFlys: 0,
    durationLabel: '~47 сек',
    courseLengthMeters: 7300,
    ringCount: 19,
    podiumFlys: [175, 105, 55],
    rivalBaseSpeedKmh: 480,
    rivalSpreadKmh: 32,
    rivalAggression: 0.58,
    skyVariant: 'dramatic',
    palette: {
      skyTint: 0xcbd5e1,
      fogColor: 0x56616a,
      fogDensity: 0.00038,
      sunColor: 0xfde68a,
      sunIntensity: 2.45,
      hemiSky: 0x94a3b8,
      hemiGround: 0x334155,
      terrainTint: 0x7b858d,
      waterTint: 0x3a4046,
      ringColor: 0xf59e0b,
      ringAccent: 0xef4444,
      cardGradient: 'linear-gradient(135deg, #1f2937 0%, #4b5563 52%, #b45309 100%)',
    },
    waypoints: buildCourseWaypoints(2, 7100, 195, 96, 18, 2),
  },
  {
    id: 'alpine',
    index: 3,
    name: 'Альпийский Канатный Перевал',
    difficultyLabel: 'Базовая',
    regionTag: 'Горы · Непогода',
    description: 'Гигантские лесные и снежные горы, горные озёра, штормовой ветер и воздушные кольца перевала',
    theme: 'forest',
    isFree: true,
    priceFlys: 0,
    durationLabel: '~48 сек',
    courseLengthMeters: 7800,
    ringCount: 20,
    podiumFlys: [200, 120, 65],
    rivalBaseSpeedKmh: 518,
    rivalSpreadKmh: 34,
    rivalAggression: 0.63,
    skyVariant: 'dramatic',
    palette: {
      skyTint: 0xd4e2ef,
      fogColor: 0x5c768d,
      fogDensity: 0.0003,
      sunColor: 0xfff4d6,
      sunIntensity: 2.4,
      hemiSky: 0x93c5fd,
      hemiGround: 0x2f4832,
      terrainTint: 0xdbeafe,
      waterTint: 0x0f5e6e,
      ringColor: 0xfbbf24,
      ringAccent: 0x38bdf8,
      cardGradient: 'linear-gradient(135deg, #1e293b 0%, #475569 55%, #0ea5e9 100%)',
    },
    waypoints: buildCourseWaypoints(4, 7600, 235, 102, 22, 3),
  },
  {
    id: 'glacier',
    index: 4,
    name: 'Арктическое Сияние',
    difficultyLabel: 'Уверенная',
    regionTag: 'Ледяной каньон · Лазеры',
    description: 'Отвесные стены ледяного каньона до небес, полярное сияние и неоновые лазерные преграды',
    theme: 'glacier',
    isFree: true,
    priceFlys: 0,
    durationLabel: '~50 сек',
    courseLengthMeters: 8300,
    ringCount: 20,
    podiumFlys: [225, 135, 75],
    rivalBaseSpeedKmh: 552,
    rivalSpreadKmh: 36,
    rivalAggression: 0.67,
    skyVariant: 'aurora',
    palette: {
      skyTint: 0xd4f6ff,
      fogColor: 0x13354d,
      fogDensity: 0.00034,
      sunColor: 0xa5f3fc,
      sunIntensity: 2.3,
      hemiSky: 0x34d399,
      hemiGround: 0x0f2942,
      terrainTint: 0xcbefff,
      waterTint: 0x0b344d,
      ringColor: 0x38bdf8,
      ringAccent: 0x34d399,
      cardGradient: 'linear-gradient(135deg, #064e3b 0%, #0284c7 55%, #6366f1 100%)',
    },
    waypoints: buildCourseWaypoints(3, 8100, 210, 106, 22, 4),
  },
  {
    id: 'sunset_city',
    index: 5,
    name: 'Мегаполис Заката',
    difficultyLabel: 'Средняя',
    regionTag: 'Восток · Ослепление',
    description: 'Восточный мегаполис на закате: пагоды, резные лунные врата-кольца и слепящее солнце',
    theme: 'city_sunset',
    isFree: true,
    priceFlys: 0,
    durationLabel: '~52 сек',
    courseLengthMeters: 8800,
    ringCount: 21,
    podiumFlys: [255, 155, 85],
    rivalBaseSpeedKmh: 582,
    rivalSpreadKmh: 38,
    rivalAggression: 0.72,
    skyVariant: 'sunset',
    palette: {
      skyTint: 0xffd1a9,
      fogColor: 0x9c4b47,
      fogDensity: 0.00036,
      sunColor: 0xffb35c,
      sunIntensity: 2.85,
      hemiSky: 0xfdba74,
      hemiGround: 0x2b1824,
      terrainTint: 0xd49b72,
      waterTint: 0x2c1b29,
      ringColor: 0xf97316,
      ringAccent: 0xfde047,
      cardGradient: 'linear-gradient(135deg, #450a0a 0%, #be123c 52%, #f59e0b 100%)',
    },
    waypoints: buildCourseWaypoints(5, 8600, 245, 112, 24, 5),
  },
  {
    id: 'sahara',
    index: 6,
    name: 'Ветра Сахары',
    difficultyLabel: 'Повышенная',
    regionTag: 'Небо · Солнечные арки',
    description: 'Бескрайние дюны Сахары, парящие в небе солнечные врата и бронзовые воздушные кольца',
    theme: 'desert',
    isFree: true,
    priceFlys: 0,
    durationLabel: '~54 сек',
    courseLengthMeters: 9400,
    ringCount: 22,
    podiumFlys: [285, 170, 95],
    rivalBaseSpeedKmh: 612,
    rivalSpreadKmh: 40,
    rivalAggression: 0.76,
    skyVariant: 'sunset',
    palette: {
      skyTint: 0xffe8b6,
      fogColor: 0xdba762,
      fogDensity: 0.00024,
      sunColor: 0xffe29a,
      sunIntensity: 2.8,
      hemiSky: 0xfde68a,
      hemiGround: 0x92400e,
      terrainTint: 0xebb76c,
      waterTint: 0xc89548,
      ringColor: 0xf59e0b,
      ringAccent: 0xfef08a,
      cardGradient: 'linear-gradient(135deg, #78350f 0%, #d97706 55%, #fde68a 100%)',
    },
    waypoints: buildCourseWaypoints(6, 9200, 265, 102, 22, 6),
  },
  {
    id: 'neon_city',
    index: 7,
    name: 'Ночной Неон-Сити',
    difficultyLabel: 'Сложная',
    regionTag: 'Неон · Дроны-запрет',
    description: 'Футуристичные неоновые барьеры и патрульные дроны с мигалками запретной зоны',
    theme: 'city_night',
    isFree: true,
    priceFlys: 0,
    durationLabel: '~55 сек',
    courseLengthMeters: 10000,
    ringCount: 22,
    podiumFlys: [315, 190, 105],
    rivalBaseSpeedKmh: 645,
    rivalSpreadKmh: 42,
    rivalAggression: 0.81,
    skyVariant: 'orbital',
    palette: {
      skyTint: 0x3b4f8c,
      fogColor: 0x0d152b,
      fogDensity: 0.00038,
      sunColor: 0x67e8f9,
      sunIntensity: 2.05,
      hemiSky: 0x38bdf8,
      hemiGround: 0x312e81,
      terrainTint: 0x475569,
      waterTint: 0x0a1630,
      ringColor: 0x22d3ee,
      ringAccent: 0xf43f5e,
      cardGradient: 'linear-gradient(135deg, #090d1f 0%, #1d4ed8 52%, #06b6d4 100%)',
    },
    waypoints: buildCourseWaypoints(7, 9800, 285, 114, 24, 7),
  },
  {
    id: 'storm_sea',
    index: 8,
    name: 'Штормовые Дирижабли',
    difficultyLabel: 'Тяжёлая',
    regionTag: 'Море · Подводный туннель',
    description: 'Штормовое море, нырок под воду в туннель и резкий подъём перед тупиковой стеной',
    theme: 'storm',
    isFree: true,
    priceFlys: 0,
    durationLabel: '~57 сек',
    courseLengthMeters: 10700,
    ringCount: 23,
    podiumFlys: [350, 210, 115],
    rivalBaseSpeedKmh: 655,
    rivalSpreadKmh: 44,
    rivalAggression: 0.82,
    skyVariant: 'dramatic',
    palette: {
      skyTint: 0x5c7291,
      fogColor: 0x162436,
      fogDensity: 0.00042,
      sunColor: 0x93c5fd,
      sunIntensity: 2.15,
      hemiSky: 0x64748b,
      hemiGround: 0x0f172a,
      terrainTint: 0x3f4a56,
      waterTint: 0x0b253c,
      ringColor: 0x38bdf8,
      ringAccent: 0xfacc15,
      cardGradient: 'linear-gradient(135deg, #0f172a 0%, #334155 55%, #0284c7 100%)',
    },
    waypoints: buildStormSeaDiveWaypoints(10500),
  },
  {
    id: 'volcano',
    index: 9,
    name: 'Пепельная Стратосфера',
    difficultyLabel: 'Элитная',
    regionTag: 'Вулканы · Кальдера',
    description: 'Извержение вулканов и огненные кольца кальдеры: касание активной лавы мгновенно уничтожает самолёт',
    theme: 'volcano',
    isFree: true,
    priceFlys: 0,
    durationLabel: '~58 сек',
    courseLengthMeters: 11500,
    ringCount: 24,
    podiumFlys: [385, 230, 125],
    rivalBaseSpeedKmh: 685,
    rivalSpreadKmh: 46,
    rivalAggression: 0.88,
    skyVariant: 'volcano',
    palette: {
      skyTint: 0xffd4ba,
      fogColor: 0x3b150e,
      fogDensity: 0.00038,
      sunColor: 0xff7b42,
      sunIntensity: 2.65,
      hemiSky: 0xfb923c,
      hemiGround: 0x450a0a,
      terrainTint: 0x362a2a,
      waterTint: 0xd9480f,
      ringColor: 0xfb923c,
      ringAccent: 0xfef08a,
      cardGradient: 'linear-gradient(135deg, #1c1010 0%, #991b1b 52%, #f97316 100%)',
    },
    waypoints: buildCourseWaypoints(9, 11300, 320, 116, 28, 9),
  },
  {
    id: 'stratosphere',
    index: 10,
    name: 'Орбитальная Станция',
    difficultyLabel: 'Экстрим',
    regionTag: 'Космос · Спутники',
    description: 'Орбита Земли с золотыми спутниками, солнечными батареями и титановыми стыковочными кольцами',
    theme: 'stratosphere',
    isFree: true,
    priceFlys: 0,
    durationLabel: '~60 сек',
    courseLengthMeters: 12600,
    ringCount: 25,
    podiumFlys: [440, 265, 145],
    rivalBaseSpeedKmh: 720,
    rivalSpreadKmh: 48,
    rivalAggression: 0.94,
    skyVariant: 'orbital',
    palette: {
      skyTint: 0xffffff,
      fogColor: 0x0b1226,
      fogDensity: 0.0003,
      sunColor: 0xdbeafe,
      sunIntensity: 2.6,
      hemiSky: 0x38bdf8,
      hemiGround: 0x0f172a,
      terrainTint: 0x475569,
      waterTint: 0x091124,
      ringColor: 0xfbbf24,
      ringAccent: 0x22d3ee,
      cardGradient: 'linear-gradient(135deg, #090d26 0%, #0284c7 52%, #f59e0b 100%)',
    },
    waypoints: buildCourseWaypoints(10, 12400, 355, 122, 30, 10),
  },
];

export const FLYS_STORE_PACKS: FlysPackDef[] = [
  {
    id: 'flys_starter',
    badge: 'БЫСТРЫЙ СТАРТ',
    title: 'Набор Аса',
    subtitle: 'Бонусные Flys + ракеты за короткую рекламу — старт к «Тайфуну»',
    flysGrant: 650,
    bonusMissiles: 4,
    adLabel: 'Видео-бонус',
    highlight: 'crimson',
  },
  {
    id: 'flys_900',
    title: 'Боевой паёк',
    subtitle: 'Усиление брони корпуса и пополнение запаса Flys',
    flysGrant: 900,
    adLabel: 'Видео-бонус',
  },
  {
    id: 'flys_3500',
    badge: 'ПОПУЛЯРНЫЙ',
    title: 'Арсенал звена',
    subtitle: 'Ускоряет открытие реактивных истребителей и ракетных подвесок',
    flysGrant: 1600,
    bonusMissiles: 4,
    adLabel: 'Видео-бонус',
    highlight: 'cyan',
  },
  {
    id: 'flys_9500',
    badge: 'ДЛЯ СТЕЛСА',
    title: 'Элитный сброс',
    subtitle: 'Крупная партия Flys и ракет на «Фантом», «Мираж» и полную броню',
    flysGrant: 2800,
    bonusMissiles: 6,
    adLabel: 'Видео-бонус',
    highlight: 'gold',
  },
  {
    id: 'flys_18000',
    badge: 'МАКСИМУМ',
    title: 'Груз флагмана',
    subtitle: 'Максимальный видео-бонус для пути к флагману «Сокол Gold»',
    flysGrant: 4500,
    bonusMissiles: 8,
    adLabel: 'Видео-бонус',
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
