import type { MapId } from './airCatalog';
import type { AppLang } from './airI18n';

export type CargoTypeId =
  | 'energy_core'
  | 'bio_capsule'
  | 'secret_archive'
  | 'rare_crystal'
  | 'medical_cargo'
  | 'unknown_artifact';

export type RivalRoleId =
  | 'interceptor'
  | 'rammer'
  | 'hunter'
  | 'missile_drone'
  | 'heavy_guard';

export type CargoMedal = 'none' | 'bronze' | 'silver' | 'gold';

export type MapHazardTag =
  | 'mines'
  | 'laser_towers'
  | 'air_vortices'
  | 'rock_caves'
  | 'fake_signals'
  | 'moving_convoy'
  | 'plasma_storms'
  | 'gravity_wells'
  | 'time_slow'
  | 'dark_sector'
  | 'meteor_hunters'
  | 'quantum_shift';

export interface CargoTypeDef {
  id: CargoTypeId;
  nameRu: string;
  nameEn: string;
  descRu: string;
  descEn: string;
  shortTagRu: string;
  shortTagEn: string;
  colorHex: number;
  accentCss: string;
  /** Multiplier to acceleration/top speed while carrying (< 1 = heavier cargo). */
  speedCarryMultiplier: number;
  /** Multiplier to lateral handling while carrying (< 1 = heavier inertia). */
  handlingCarryMultiplier: number;
  /** Multiplier to cargo integrity damage on collisions/hits (> 1 = fragile). */
  impactDamageMultiplier: number;
  /** Multiplier to rival pursuit aggression & steal speed. */
  hunterAggroMultiplier: number;
  /** Multiplier to Galactic Credits bonus based on remaining integrity. */
  integrityCreditMultiplier: number;
  /** Optional countdown delivery window (seconds) once grabbed (Medical Cargo). */
  deliveryTimerSec: number | null;
  /** True if cargo emits periodic radar glitch / draws missile drones (Unknown Artifact). */
  radarInterference: boolean;
  /** Base credit bonus on delivery. */
  baseCreditBonus: number;
}

export interface RivalRoleDef {
  id: RivalRoleId;
  nameRu: string;
  nameEn: string;
  tacticRu: string;
  tacticEn: string;
  accentCss: string;
  speedMul: number;
  aggroMul: number;
  canStealCargo: boolean;
  ramStrength: number;
  missileCadenceMul: number;
  hpMul: number;
  /** Intentional imperfection so chases feel thrilling and human, never robotic. */
  errorRate: number;
}

export interface ChapterMeta {
  chapter: 1 | 2 | 3;
  code: string;
  titleRu: string;
  titleEn: string;
  subtitleRu: string;
  subtitleEn: string;
  accentCss: string;
}

export interface CargoMissionDef {
  mapId: MapId;
  index: number;
  chapter: 1 | 2 | 3;
  titleRu: string;
  titleEn: string;
  planetRu: string;
  planetEn: string;
  briefingRu: string;
  briefingEn: string;
  cargoType: CargoTypeId;
  rivalRoles: RivalRoleId[];
  hazards: MapHazardTag[];
  /** Spline position (0..1) where the primary cargo container is stationed. */
  cargoSpawnT: number;
  /** Number of decoy/fake cargo signals on the map (e.g., Map 17 Fake Signal). */
  fakeSignalCount: number;
  /** Number of glowing energy mines along the escape path. */
  mineCount: number;
  /** Number of lock-on laser defense towers. */
  laserTowerCount: number;
  /** Linked primary alien species ID discoverable via bio-signal scan on this map. */
  creatureId: string;
  /** Secret objective for Gold medal. */
  secretObjRu: string;
  secretObjEn: string;
  secretObjType: 'scan_alien' | 'zero_steals' | 'high_integrity' | 'defeat_hunter' | 'fast_extract';
  silverIntegrityMin: number;
  goldIntegrityMin: number;
  goldTimeMaxSec: number;
  baseCredits: number;
}

export const CHAPTER_META: Record<1 | 2 | 3, ChapterMeta> = {
  1: {
    chapter: 1,
    code: 'FRONTIER',
    titleRu: 'ФРОНТИР: Контрабандисты',
    titleEn: 'FRONTIER: Smugglers',
    subtitleRu: 'Пограничные планеты, заброшенные базы и первые схватки за ценный груз',
    subtitleEn: 'Border worlds, derelict bases, and your first high-stakes cargo heists',
    accentCss: '#38bdf8',
  },
  2: {
    chapter: 2,
    code: 'DANGER ZONE',
    titleRu: 'ОПАСНАЯ ЗОНА: Территория охоты',
    titleEn: 'DANGER ZONE: Hunting Grounds',
    subtitleRu: 'Вооружённые конвои, ловушки, магнитные верфи и скоординированные перехватчики',
    subtitleEn: 'Armed convoys, decoys, magnetic shipyards, and coordinated rival hunters',
    accentCss: '#f59e0b',
  },
  3: {
    chapter: 3,
    code: 'THE RIFT',
    titleRu: 'РАЗЛОМ: Неизвестная территория',
    titleEn: 'THE RIFT: Unknown Space',
    subtitleRu: 'Аномалии времени, древние механизмы и легендарные артефакты глубин космоса',
    subtitleEn: 'Time anomalies, ancient megastructures, and legendary deep-space artifacts',
    accentCss: '#c084fc',
  },
};

export const CARGO_TYPES: Record<CargoTypeId, CargoTypeDef> = {
  energy_core: {
    id: 'energy_core',
    nameRu: 'Энергетическое ядро',
    nameEn: 'Energy Core',
    descRu: 'Высокая ценность — привлекает агрессивных охотников и перехватчиков.',
    descEn: 'High-value power core that draws aggressive rival hunters.',
    shortTagRu: 'ЯДРО · ОХОТА+',
    shortTagEn: 'CORE · HIGH AGGRO',
    colorHex: 0x38bdf8,
    accentCss: '#38bdf8',
    speedCarryMultiplier: 0.93,
    handlingCarryMultiplier: 0.91,
    impactDamageMultiplier: 1.0,
    hunterAggroMultiplier: 1.32,
    integrityCreditMultiplier: 1.2,
    deliveryTimerSec: null,
    radarInterference: false,
    baseCreditBonus: 110,
  },
  bio_capsule: {
    id: 'bio_capsule',
    nameRu: 'Биокапсула',
    nameEn: 'Bio-Capsule',
    descRu: 'Хрупкая инопланетная форма жизни — резкие удары сильно снижают целостность.',
    descEn: 'Fragile alien specimen — collisions deal heavy integrity damage.',
    shortTagRu: 'БИО · ХРУПКИЙ',
    shortTagEn: 'BIO · FRAGILE',
    colorHex: 0x34d399,
    accentCss: '#34d399',
    speedCarryMultiplier: 0.95,
    handlingCarryMultiplier: 0.94,
    impactDamageMultiplier: 1.65,
    hunterAggroMultiplier: 1.05,
    integrityCreditMultiplier: 1.35,
    deliveryTimerSec: null,
    radarInterference: false,
    baseCreditBonus: 120,
  },
  secret_archive: {
    id: 'secret_archive',
    nameRu: 'Секретный архив',
    nameEn: 'Secret Archive',
    descRu: 'Шифрованные данные — враги активно пытаются перехватить и украсть контейнер.',
    descEn: 'Encrypted intel — rivals prioritize high-speed hijacking attempts.',
    shortTagRu: 'АРХИВ · ПЕРЕХВАТ',
    shortTagEn: 'ARCHIVE · HIJACK RISK',
    colorHex: 0xf59e0b,
    accentCss: '#f59e0b',
    speedCarryMultiplier: 0.94,
    handlingCarryMultiplier: 0.92,
    impactDamageMultiplier: 1.05,
    hunterAggroMultiplier: 1.38,
    integrityCreditMultiplier: 1.15,
    deliveryTimerSec: null,
    radarInterference: false,
    baseCreditBonus: 125,
  },
  rare_crystal: {
    id: 'rare_crystal',
    nameRu: 'Редкий кристалл',
    nameEn: 'Rare Crystal',
    descRu: 'Награда в Галактических кредитах напрямую зависит от сохранности кристалла.',
    descEn: 'Galactic Credits payout scales steeply with remaining crystal integrity.',
    shortTagRu: 'КРИСТАЛЛ · КУШ',
    shortTagEn: 'CRYSTAL · HIGH PAYOUT',
    colorHex: 0xa78bfa,
    accentCss: '#a78bfa',
    speedCarryMultiplier: 0.92,
    handlingCarryMultiplier: 0.9,
    impactDamageMultiplier: 1.2,
    hunterAggroMultiplier: 1.15,
    integrityCreditMultiplier: 1.75,
    deliveryTimerSec: null,
    radarInterference: false,
    baseCreditBonus: 145,
  },
  medical_cargo: {
    id: 'medical_cargo',
    nameRu: 'Медицинский груз',
    nameEn: 'Medical Cargo',
    descRu: 'Срочная доставка для колонии — ограниченное время после захвата груза!',
    descEn: 'Urgent colony supply — strict delivery countdown once secured!',
    shortTagRu: 'МЕД · ТАЙМЕР',
    shortTagEn: 'MED · TIMED',
    colorHex: 0xf43f5e,
    accentCss: '#fb7185',
    speedCarryMultiplier: 0.96,
    handlingCarryMultiplier: 0.95,
    impactDamageMultiplier: 1.1,
    hunterAggroMultiplier: 1.08,
    integrityCreditMultiplier: 1.25,
    deliveryTimerSec: 46,
    radarInterference: false,
    baseCreditBonus: 130,
  },
  unknown_artifact: {
    id: 'unknown_artifact',
    nameRu: 'Неизвестный артефакт',
    nameEn: 'Unknown Artifact',
    descRu: 'Искажает показания радара и притягивает ракетные дроны со всего сектора.',
    descEn: 'Triggers radar static glitches and attracts aggressive missile drones.',
    shortTagRu: 'АРТЕФАКТ · ПОМЕХИ',
    shortTagEn: 'ARTIFACT · GLITCH',
    colorHex: 0xfacc15,
    accentCss: '#facc15',
    speedCarryMultiplier: 0.9,
    handlingCarryMultiplier: 0.88,
    impactDamageMultiplier: 1.15,
    hunterAggroMultiplier: 1.45,
    integrityCreditMultiplier: 1.6,
    deliveryTimerSec: null,
    radarInterference: true,
    baseCreditBonus: 175,
  },
};

export const RIVAL_ROLES: Record<RivalRoleId, RivalRoleDef> = {
  interceptor: {
    id: 'interceptor',
    nameRu: 'Перехватчик',
    nameEn: 'Interceptor',
    tacticRu: 'Сверхбыстрый пилот — стремится первым захватить или угнать груз.',
    tacticEn: 'High-speed sprinter racing to seize or steal the cargo first.',
    accentCss: '#38bdf8',
    speedMul: 1.07,
    aggroMul: 1.05,
    canStealCargo: true,
    ramStrength: 0.65,
    missileCadenceMul: 0.85,
    hpMul: 0.88,
    errorRate: 0.14,
  },
  rammer: {
    id: 'rammer',
    nameRu: 'Таранщик',
    nameEn: 'Rammer',
    tacticRu: 'Заходит с фланга и таранит, пытаясь сбить с курса и ослабить захват.',
    tacticEn: 'Flanks hard and rams your hull to knock you off course and damage cargo.',
    accentCss: '#fb923c',
    speedMul: 1.01,
    aggroMul: 1.22,
    canStealCargo: false,
    ramStrength: 1.45,
    missileCadenceMul: 0.7,
    hpMul: 1.2,
    errorRate: 0.18,
  },
  hunter: {
    id: 'hunter',
    nameRu: 'Охотник',
    nameEn: 'Hunter',
    tacticRu: 'Устраивает засады и атакует в момент захвата или перегрузки систем.',
    tacticEn: 'Ambushes during grapple lock-on and strikes when your shield is down.',
    accentCss: '#f43f5e',
    speedMul: 1.04,
    aggroMul: 1.3,
    canStealCargo: true,
    ramStrength: 1.05,
    missileCadenceMul: 1.1,
    hpMul: 1.05,
    errorRate: 0.12,
  },
  missile_drone: {
    id: 'missile_drone',
    nameRu: 'Ракетный дрон',
    nameEn: 'Missile Drone',
    tacticRu: 'Держит дистанцию и выпускает самонаводящиеся ракеты с предупреждением.',
    tacticEn: 'Holds standoff range and fires telegraphed homing missiles.',
    accentCss: '#c084fc',
    speedMul: 0.96,
    aggroMul: 1.15,
    canStealCargo: false,
    ramStrength: 0.5,
    missileCadenceMul: 1.45,
    hpMul: 0.82,
    errorRate: 0.16,
  },
  heavy_guard: {
    id: 'heavy_guard',
    nameRu: 'Тяжёлый охранник',
    nameEn: 'Heavy Guard',
    tacticRu: 'Бронированный эскорт, перекрывающий подход к грузу и базе доставки.',
    tacticEn: 'Armored escort blocking cargo approaches and extraction lanes.',
    accentCss: '#facc15',
    speedMul: 0.92,
    aggroMul: 1.1,
    canStealCargo: false,
    ramStrength: 1.35,
    missileCadenceMul: 1.0,
    hpMul: 1.5,
    errorRate: 0.15,
  },
};

export const CARGO_MISSIONS: CargoMissionDef[] = [
  // ================= CHAPTER 1 — FRONTIER: Контрабандисты (1–10) =================
  {
    mapId: 'canyon',
    index: 1,
    chapter: 1,
    titleRu: 'Первое задание',
    titleEn: 'First Contract',
    planetRu: 'Люмен · База контрабандистов',
    planetEn: 'Lumen · Smuggler Outpost',
    briefingRu: 'Найди контейнер с энергетическим ядром на пограничной базе и доставь его, опередив первого перехватчика.',
    briefingEn: 'Locate the energy core container on the frontier base and deliver it ahead of rival interceptors.',
    cargoType: 'energy_core',
    rivalRoles: ['interceptor', 'rammer', 'interceptor', 'heavy_guard', 'hunter'],
    hazards: ['air_vortices'],
    cargoSpawnT: 0.24,
    fakeSignalCount: 0,
    mineCount: 2,
    laserTowerCount: 1,
    creatureId: 'alien_01_lumen_moth',
    secretObjRu: 'Просканируй инопланетное существо Люмена',
    secretObjEn: 'Scan the Lumen bio-signal in flight',
    secretObjType: 'scan_alien',
    silverIntegrityMin: 68,
    goldIntegrityMin: 85,
    goldTimeMaxSec: 54,
    baseCredits: 220,
  },
  {
    mapId: 'emerald_bay',
    index: 2,
    chapter: 1,
    titleRu: 'Астероидный тайник',
    titleEn: 'Asteroid Stash',
    planetRu: 'Пояс Пепла · Скрытые укрытия',
    planetEn: 'Ash Belt · Hidden Caches',
    briefingRu: 'Среди дрейфующих обломков спрятан редкий кристалл — захвати его и уйди от засады таранщиков.',
    briefingEn: 'A rare crystal is stashed inside drifting rock debris — secure it and evade flanking rammers.',
    cargoType: 'rare_crystal',
    rivalRoles: ['rammer', 'interceptor', 'hunter', 'rammer', 'heavy_guard'],
    hazards: ['rock_caves', 'mines'],
    cargoSpawnT: 0.25,
    fakeSignalCount: 0,
    mineCount: 3,
    laserTowerCount: 1,
    creatureId: 'alien_02_ash_scarab',
    secretObjRu: 'Доставь кристалл с целостностью ≥ 88%',
    secretObjEn: 'Deliver the crystal with ≥ 88% integrity',
    secretObjType: 'high_integrity',
    silverIntegrityMin: 70,
    goldIntegrityMin: 88,
    goldTimeMaxSec: 56,
    baseCredits: 245,
  },
  {
    mapId: 'alpine',
    index: 3,
    chapter: 1,
    titleRu: 'Заброшенная станция',
    titleEn: 'Derelict Station',
    planetRu: 'Верфь Астра · Узкие коридоры',
    planetEn: 'Astra Foundry · Tight Corridors',
    briefingRu: 'Проникни в старые доки станции, забери секретный архив и прорвись сквозь турели охраны.',
    briefingEn: 'Thread the derelict shipyard docks, grab the secret archive, and break past security turrets.',
    cargoType: 'secret_archive',
    rivalRoles: ['hunter', 'heavy_guard', 'interceptor', 'missile_drone', 'rammer'],
    hazards: ['laser_towers', 'mines'],
    cargoSpawnT: 0.26,
    fakeSignalCount: 0,
    mineCount: 4,
    laserTowerCount: 2,
    creatureId: 'alien_03_dock_limpet',
    secretObjRu: 'Не дай врагам перехватить архив ни разу',
    secretObjEn: 'Complete delivery without losing the cargo once',
    secretObjType: 'zero_steals',
    silverIntegrityMin: 70,
    goldIntegrityMin: 86,
    goldTimeMaxSec: 58,
    baseCredits: 270,
  },
  {
    mapId: 'glacier',
    index: 4,
    chapter: 1,
    titleRu: 'Пиратская засада',
    titleEn: 'Pirate Ambush',
    planetRu: 'Крио-Гало · Зона перехвата',
    planetEn: 'Cryo Halo · Ambush Gorge',
    briefingRu: 'Как только ты подцепишь груз в ледяном каньоне, с флангов выйдут пиратские охотники — прикрывайся щитом!',
    briefingEn: 'The moment you grapple the cargo in the ice chasm, pirate hunters spring their trap — use your shield!',
    cargoType: 'energy_core',
    rivalRoles: ['hunter', 'rammer', 'interceptor', 'hunter', 'missile_drone'],
    hazards: ['mines', 'air_vortices'],
    cargoSpawnT: 0.24,
    fakeSignalCount: 0,
    mineCount: 4,
    laserTowerCount: 1,
    creatureId: 'alien_04_cryo_wisp',
    secretObjRu: 'Сбей хотя бы одного охотника ракетой',
    secretObjEn: 'Destroy at least one pursuing hunter',
    secretObjType: 'defeat_hunter',
    silverIntegrityMin: 68,
    goldIntegrityMin: 85,
    goldTimeMaxSec: 60,
    baseCredits: 295,
  },
  {
    mapId: 'sunset_city',
    index: 5,
    chapter: 1,
    titleRu: 'Водный мир Пелагея',
    titleEn: 'Ocean World Pelageya',
    planetRu: 'Пелагея · Океанская платформа',
    planetEn: 'Pelageya · Ocean Platform',
    briefingRu: 'Огромный океан, базы на скалах, светящиеся мины, лазерные башни с наведением, воздушные вихри и глубокие пещеры. Забери биокапсулу и просканируй океанское существо!',
    briefingEn: 'Endless ocean platforms, glowing mines, lock-on laser towers, air vortices, and rock caves. Extract the bio-capsule and scan the deep-sea creature!',
    cargoType: 'bio_capsule',
    rivalRoles: ['interceptor', 'hunter', 'rammer', 'missile_drone', 'heavy_guard'],
    hazards: ['mines', 'laser_towers', 'air_vortices', 'rock_caves'],
    cargoSpawnT: 0.25,
    fakeSignalCount: 0,
    mineCount: 6,
    laserTowerCount: 3,
    creatureId: 'alien_05_pelageya_ray',
    secretObjRu: 'Просканируй светящееся океанское существо Пелагеи',
    secretObjEn: 'Scan the bioluminescent ocean creature of Pelageya',
    secretObjType: 'scan_alien',
    silverIntegrityMin: 72,
    goldIntegrityMin: 88,
    goldTimeMaxSec: 62,
    baseCredits: 340,
  },
  {
    mapId: 'sahara',
    index: 6,
    chapter: 1,
    titleRu: 'Разлом',
    titleEn: 'The Rift Gorge',
    planetRu: 'Багровый каньон · Глубокий разлом',
    planetEn: 'Crimson Gorge · Deep Chasm',
    briefingRu: 'Узкий тектонический каньон с пылевыми вихрями. Используй срезы между скалами, чтобы оторваться от погони.',
    briefingEn: 'A razor-tight tectonic gorge with dust vortices. Use canyon shortcuts to shake off pursuers.',
    cargoType: 'rare_crystal',
    rivalRoles: ['interceptor', 'rammer', 'hunter', 'missile_drone', 'heavy_guard'],
    hazards: ['rock_caves', 'air_vortices', 'mines'],
    cargoSpawnT: 0.26,
    fakeSignalCount: 0,
    mineCount: 5,
    laserTowerCount: 1,
    creatureId: 'alien_06_dune_glider',
    secretObjRu: 'Доставь груз без перехватов со стороны врагов',
    secretObjEn: 'Deliver without any rival stealing the cargo',
    secretObjType: 'zero_steals',
    silverIntegrityMin: 70,
    goldIntegrityMin: 86,
    goldTimeMaxSec: 62,
    baseCredits: 360,
  },
  {
    mapId: 'neon_city',
    index: 7,
    chapter: 1,
    titleRu: 'Горячий сектор',
    titleEn: 'Hot Sector',
    planetRu: 'Накрея · Солнечная станция',
    planetEn: 'Nacre · Solar Station',
    briefingRu: 'Медицинский груз ждёт срочной эвакуации через раскалённый мегаполис — уложись в таймер и избегай лазеров!',
    briefingEn: 'Medical supplies need urgent extraction through the blazing megacity — beat the countdown and dodge laser locks!',
    cargoType: 'medical_cargo',
    rivalRoles: ['interceptor', 'missile_drone', 'hunter', 'rammer', 'heavy_guard'],
    hazards: ['laser_towers', 'plasma_storms'],
    cargoSpawnT: 0.23,
    fakeSignalCount: 0,
    mineCount: 4,
    laserTowerCount: 3,
    creatureId: 'alien_07_solar_drake',
    secretObjRu: 'Просканируй солнечное существо сектора',
    secretObjEn: 'Scan the solar creature orbiting the towers',
    secretObjType: 'scan_alien',
    silverIntegrityMin: 70,
    goldIntegrityMin: 86,
    goldTimeMaxSec: 58,
    baseCredits: 385,
  },
  {
    mapId: 'storm_sea',
    index: 8,
    chapter: 1,
    titleRu: 'Штормовой груз',
    titleEn: 'Storm Cargo',
    planetRu: 'Европа · Штормовой океан',
    planetEn: 'Europa · Storm Trench',
    briefingRu: 'Мощные ветры и подлёдный коридор сбрасывают траекторию — удержи хрупкую биокапсулу и прорвись сквозь шторм.',
    briefingEn: 'Fierce squalls and a sub-ice tunnel buffet your wings — protect the bio-capsule through the storm.',
    cargoType: 'bio_capsule',
    rivalRoles: ['rammer', 'hunter', 'interceptor', 'missile_drone', 'heavy_guard'],
    hazards: ['air_vortices', 'mines', 'rock_caves'],
    cargoSpawnT: 0.22,
    fakeSignalCount: 0,
    mineCount: 6,
    laserTowerCount: 2,
    creatureId: 'alien_08_europa_nautilus',
    secretObjRu: 'Сохрани целостность биокапсулы ≥ 88%',
    secretObjEn: 'Keep bio-capsule integrity ≥ 88%',
    secretObjType: 'high_integrity',
    silverIntegrityMin: 70,
    goldIntegrityMin: 88,
    goldTimeMaxSec: 65,
    baseCredits: 410,
  },
  {
    mapId: 'volcano',
    index: 9,
    chapter: 1,
    titleRu: 'Охотники',
    titleEn: 'The Hunters',
    planetRu: 'Осколочный пояс · Лагерь наёмников',
    planetEn: 'Shardbelt · Mercenary Outpost',
    briefingRu: 'Трое элитных пилотов-охотников уже вышли на сигнал. Забери секретный архив и используй ловушки против ракет!',
    briefingEn: 'Three elite rival hunters are converging on the beacon. Grab the secret archive and deploy decoy flares!',
    cargoType: 'secret_archive',
    rivalRoles: ['hunter', 'hunter', 'missile_drone', 'rammer', 'interceptor'],
    hazards: ['mines', 'laser_towers', 'plasma_storms'],
    cargoSpawnT: 0.25,
    fakeSignalCount: 0,
    mineCount: 6,
    laserTowerCount: 3,
    creatureId: 'alien_09_cinder_phoenix',
    secretObjRu: 'Сбей одного из элитных охотников',
    secretObjEn: 'Shoot down an elite hunter in pursuit',
    secretObjType: 'defeat_hunter',
    silverIntegrityMin: 68,
    goldIntegrityMin: 85,
    goldTimeMaxSec: 66,
    baseCredits: 440,
  },
  {
    mapId: 'stratosphere',
    index: 10,
    chapter: 1,
    titleRu: 'Железный сборщик',
    titleEn: 'Iron Collector',
    planetRu: 'Врата Гелиоса · Босс Главы I',
    planetEn: 'Helios Gate · Chapter I Boss',
    briefingRu: 'Финал Фронтира: тяжёлый корабль-сборщик уносит энергетическое ядро. Перехвати конвой и забери груз до выхода на орбиту!',
    briefingEn: 'Frontier Finale: the heavy Iron Collector hauler is escaping with the core. Intercept its armored guard and reclaim it!',
    cargoType: 'energy_core',
    rivalRoles: ['heavy_guard', 'hunter', 'missile_drone', 'rammer', 'interceptor'],
    hazards: ['moving_convoy', 'laser_towers', 'mines'],
    cargoSpawnT: 0.28,
    fakeSignalCount: 0,
    mineCount: 7,
    laserTowerCount: 3,
    creatureId: 'alien_10_helios_seraph',
    secretObjRu: 'Просканируй орбитальное существо Врат Гелиоса',
    secretObjEn: 'Scan the orbital Helios Seraph during the finale',
    secretObjType: 'scan_alien',
    silverIntegrityMin: 70,
    goldIntegrityMin: 86,
    goldTimeMaxSec: 68,
    baseCredits: 500,
  },

];

const MISSION_BY_MAP_ID = new Map<MapId, CargoMissionDef>(
  CARGO_MISSIONS.map((m) => [m.mapId, m])
);

export function getCargoMissionByMapId(mapId: MapId): CargoMissionDef {
  return MISSION_BY_MAP_ID.get(mapId) ?? CARGO_MISSIONS[0];
}

export function getCargoTypeDef(cargoType: CargoTypeId): CargoTypeDef {
  return CARGO_TYPES[cargoType];
}

export function getRivalRoleDef(role: RivalRoleId): RivalRoleDef {
  return RIVAL_ROLES[role];
}

export function getLocalizedCargoMission(mission: CargoMissionDef, lang: AppLang) {
  return {
    title: lang === 'en' ? mission.titleEn : mission.titleRu,
    planet: lang === 'en' ? mission.planetEn : mission.planetRu,
    briefing: lang === 'en' ? mission.briefingEn : mission.briefingRu,
    secretObj: lang === 'en' ? mission.secretObjEn : mission.secretObjRu,
  };
}

export function getLocalizedCargoType(cargo: CargoTypeDef, lang: AppLang) {
  return {
    name: lang === 'en' ? cargo.nameEn : cargo.nameRu,
    desc: lang === 'en' ? cargo.descEn : cargo.descRu,
    shortTag: lang === 'en' ? cargo.shortTagEn : cargo.shortTagRu,
  };
}

export function getLocalizedChapter(chapter: 1 | 2 | 3, lang: AppLang) {
  const meta = CHAPTER_META[chapter];
  return {
    code: meta.code,
    title: lang === 'en' ? meta.titleEn : meta.titleRu,
    subtitle: lang === 'en' ? meta.subtitleEn : meta.subtitleRu,
    accentCss: meta.accentCss,
  };
}

export type CargoInteriorKind =
  | 'alien_tentacle'
  | 'bio_jellyfish'
  | 'quantum_core'
  | 'plasma_crystal'
  | 'microchip_vault'
  | 'cryo_vials'
  | 'singularity_ring'
  | 'relic_cube'
  | 'antimatter_coil'
  | 'spore_colony';

export interface CargoManifestItem {
  index: number;
  mapId: MapId;
  nameRu: string;
  nameEn: string;
  crateStyle: 'glass' | 'armored';
  interiorKind: CargoInteriorKind;
  accentHex: number;
  frameHex: number;
  bonusFlys: number;
}

/**
 * 30 unique cargo containers (1 bespoke payload per map across all 30 maps).
 * Every container keeps a crisp square aerospace crate silhouette; glass crates
 * reveal live animated specimens, alien lifeforms, or high-value hardware inside.
 */
const CARGO_MANIFEST_SPECS: Array<[
  MapId,
  string,
  string,
  'glass' | 'armored',
  CargoInteriorKind,
  number,
  number
]> = [
  ['canyon', 'Квантовый реактор МК-IV', 'Quantum Reactor MK-IV', 'glass', 'quantum_core', 0x38e8ff, 0x334155],
  ['emerald_bay', 'Астероидный кристалл Ксенона', 'Xenon Asteroid Crystal', 'glass', 'plasma_crystal', 0x34d399, 0x1f3a3a],
  ['alpine', 'Крио-модуль нейрочипов', 'Cryo Microchip Vault', 'armored', 'microchip_vault', 0x60a5fa, 0x2b3648],
  ['glacier', 'Глубоководный ксено-моллюск', 'Abyssal Xeno-Mollusk', 'glass', 'alien_tentacle', 0x4ade80, 0x1e322e],
  ['sunset_city', 'Био-медуза Пелагеи', 'Pelagia Bio-Jellyfish', 'glass', 'bio_jellyfish', 0x22d3ee, 0x1e3a4c],
  ['sahara', 'Нано-сыворотка «Горизонт»', 'Horizon Nano-Serum', 'glass', 'cryo_vials', 0xfb7185, 0x3f242c],
  ['neon_city', 'Сверхпроводящая матрица', 'Superconducting Matrix', 'glass', 'microchip_vault', 0xfacc15, 0x332d1c],
  ['storm_sea', 'Светящийся ксено-симбионт', 'Luminous Xeno-Symbiont', 'glass', 'alien_tentacle', 0x38bdf8, 0x1e2c3e],
  ['volcano', 'Сейф шифров Ориона', 'Orion Cipher Vault', 'armored', 'relic_cube', 0xf97316, 0x3d241b],
  ['stratosphere', 'Микро-сингулярность «Гелиос»', 'Helios Micro-Singularity', 'glass', 'singularity_ring', 0xfbbf24, 0x382e1e],

];

export const CARGO_MANIFEST_30: CargoManifestItem[] = CARGO_MANIFEST_SPECS.map((s, idx) => ({
  index: idx + 1,
  mapId: s[0],
  nameRu: s[1],
  nameEn: s[2],
  crateStyle: s[3],
  interiorKind: s[4],
  accentHex: s[5],
  frameHex: s[6],
  bonusFlys: 85 + idx * 10,
}));

const MANIFEST_BY_MAP_ID = new Map<MapId, CargoManifestItem>(
  CARGO_MANIFEST_30.map((item) => [item.mapId, item])
);

export function getCargoManifestForMap(mapId: MapId): CargoManifestItem {
  return MANIFEST_BY_MAP_ID.get(mapId) ?? CARGO_MANIFEST_30[0];
}
