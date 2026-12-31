import { getPlaneById, MapId, PLANES, PlaneId } from './airCatalog';
import type { AppLang } from './airI18n';

export type CardRarity = 'rare' | 'epic' | 'mythic' | 'legendary';
export type CardKind = 'blueprint' | 'module';

export type ModuleEffectId =
  | 'energy_shield'
  | 'hunter_boost'
  | 'capsule_magnet'
  | 'armor_plating'
  | 'reactor_cell'
  | 'salvage_core'
  | 'fast_lock'
  | 'stealth_jammer'
  | 'near_miss_turbo'
  | 'risk_jackpot'
  | 'twin_warhead'
  | 'apex_overdrive';

export interface CollectibleCardDef {
  id: string;
  number: number; // 1..50
  kind: CardKind;
  rarity: CardRarity;
  titleRu: string;
  titleEn: string;
  subtitleRu: string;
  subtitleEn: string;
  descRu: string;
  descEn: string;
  shipId?: PlaneId;
  partIndex?: number; // 1..N for ship blueprint cards
  partCode?: string;
  moduleId?: ModuleEffectId;
  accentHex: string;
  imageSrc?: string;
  protectsRu?: string;
  protectsEn?: string;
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
    labelRu: 'Редкая',
    labelEn: 'Rare',
    borderHex: '#38bdf8',
    glowHex: 'rgba(56, 189, 248, 0.42)',
    badgeBgCss: 'rgba(14, 116, 144, 0.45)',
    textHex: '#7dd3fc',
    shardValue: 15,
    craftCost: 45,
  },
  epic: {
    rarity: 'epic',
    labelRu: 'Эпическая',
    labelEn: 'Epic',
    borderHex: '#a855f7',
    glowHex: 'rgba(168, 85, 247, 0.46)',
    badgeBgCss: 'rgba(107, 33, 168, 0.48)',
    textHex: '#d8b4fe',
    shardValue: 30,
    craftCost: 90,
  },
  mythic: {
    rarity: 'mythic',
    labelRu: 'Мифическая',
    labelEn: 'Mythic',
    borderHex: '#e879f9',
    glowHex: 'rgba(232, 121, 249, 0.5)',
    badgeBgCss: 'rgba(134, 25, 143, 0.52)',
    textHex: '#f5d0fe',
    shardValue: 50,
    craftCost: 150,
  },
  legendary: {
    rarity: 'legendary',
    labelRu: 'Легендарная',
    labelEn: 'Legendary',
    borderHex: '#ff245c',
    glowHex: 'rgba(255, 36, 92, 0.58)',
    badgeBgCss: 'rgba(136, 19, 55, 0.62)',
    textHex: '#fda4af',
    shardValue: 80,
    craftCost: 240,
  },
};

export const MAX_EQUIPPED_MODULES = 1;
export const AD_CAPSULE_COOLDOWN_MS = 10 * 60 * 1000; // 10 minutes between free ad blueprint capsules

export const SHIP_BLUEPRINT_COUNTS: Record<PlaneId, number> = {
  strizh_1: 0,
  korsar_2: 0,
  typhoon_s: 0,
  yastreb_m: 4,
  valkyrie_gt: 4,
  buran_9: 5,
  phantom_x: 5,
  mirage_v: 6,
  thunder_s: 6,
  sokol_x_gold: 8,
};

interface BlueprintSpecSeed {
  shipId: PlaneId;
  rarity: CardRarity;
  accentHex: string;
  parts: Array<{ code: string; ru: string; en: string; descRu: string; descEn: string }>;
}

const BLUEPRINT_SEEDS: BlueprintSpecSeed[] = [
  {
    shipId: 'yastreb_m',
    rarity: 'rare',
    accentHex: '#38bdf8',
    parts: [
      { code: 'HULL', ru: 'Титановый планер', en: 'Titanium Airframe', descRu: 'Усиленный орбитальный каркас перехватчика Альтаир.', descEn: 'Reinforced orbital airframe for Altair.' },
      { code: 'WING', ru: 'Дельта-крылья', en: 'Delta Wings', descRu: 'Сверхзвуковой профиль для резких перестроений.', descEn: 'Supersonic wing profile for crisp turns.' },
      { code: 'DRIVE', ru: 'Плазменные турбины', en: 'Plasma Turbines', descRu: 'Спаренный форсажный блок высокой тяги.', descEn: 'Twin high-thrust afterburner core.' },
      { code: 'RACK', ru: 'Пилоны ×4', en: 'Quad Pylons', descRu: 'Расширенная подвеска на 4 самонаводящиеся ракеты.', descEn: 'Expanded hardpoints for 4 homing missiles.' },
    ],
  },
  {
    shipId: 'valkyrie_gt',
    rarity: 'rare',
    accentHex: '#818cf8',
    parts: [
      { code: 'WING', ru: 'Обратная стреловидность', en: 'Forward-Swept Wings', descRu: 'Экспериментальная геометрия крыла корабля Нова.', descEn: 'Experimental forward-swept wings for Nova.' },
      { code: 'CANOPY', ru: 'Квантовый кокпит', en: 'Quantum Canopy', descRu: 'Панорамная кабина с голографическим наведением.', descEn: 'Panoramic holographic targeting cockpit.' },
      { code: 'NOZZLE', ru: 'Векторные сопла', en: 'Vector Thrusters', descRu: 'Отклоняемый вектор тяги для манёвров в шторме.', descEn: 'Thrust-vectoring nozzles for storm agility.' },
      { code: 'CORE', ru: 'Ионный нагнетатель', en: 'Ion Supercharger', descRu: 'Импульсный ускоритель для дальних прорывов.', descEn: 'Pulse supercharger for deep-space sprints.' },
    ],
  },
  {
    shipId: 'buran_9',
    rarity: 'epic',
    accentHex: '#a855f7',
    parts: [
      { code: 'ARMOR', ru: 'Бронекорпус Титана', en: 'Assault Armored Hull', descRu: 'Тяжёлая композитная броня штурмовика Титан.', descEn: 'Heavy composite hull plating for Titan.' },
      { code: 'WING', ru: 'Штурмовые крылья', en: 'Heavy Assault Wings', descRu: 'Устойчивый профиль под тяжёлую ракетную нагрузку.', descEn: 'Stabilized wing structure for heavy ordnance.' },
      { code: 'DRIVE', ru: 'Счетверённый реактор', en: 'Quad Ion Reactor', descRu: 'Четыре ионных контура непрерывной тяги.', descEn: 'Four-chamber continuous ion drive.' },
      { code: 'SALVO', ru: 'Двойная пусковая ×2', en: 'Twin Salvo Battery', descRu: 'Синхронный залп двумя ракетами по целям.', descEn: 'Synchronized twin-missile salvo rack.' },
      { code: 'SHIELD', ru: 'Магнитный дефлектор', en: 'Magnetic Deflector', descRu: 'Гасит ударную волну от обломков и мин.', descEn: 'Absorbs shockwaves from mines and debris.' },
    ],
  },
  {
    shipId: 'phantom_x',
    rarity: 'epic',
    accentHex: '#22d3ee',
    parts: [
      { code: 'STEALTH', ru: 'Стелс-обшивка', en: 'Stealth Chined Hull', descRu: 'Радиопоглощающий чёрный корпус перехватчика Спектр.', descEn: 'Radar-absorbing stealth hull for Spectre.' },
      { code: 'FIN', ru: 'Плавник-стабилизатор', en: 'Apex Dorsal Fin', descRu: 'Монолитный плавник для стабильности на гиперзвуке.', descEn: 'Monolithic dorsal fin for hypersonic stability.' },
      { code: 'NOZZLE', ru: 'Единое сопло плазмы', en: 'Unified Plasma Nozzle', descRu: 'Широкая сглаженная турбина пониженной заметности.', descEn: 'Wide unified low-signature plasma thruster.' },
      { code: 'RADAR', ru: 'Фазовый сенсор', en: 'Phase Targeting Core', descRu: 'Мгновенный захват турелей и беглецов в секторе.', descEn: 'Instant lock-on for turrets and fugitives.' },
      { code: 'ECM', ru: 'Квантовый отражатель', en: 'Quantum ECM Array', descRu: 'Сбивает точность вражеских ракет на хвосте.', descEn: 'Disrupts enemy homing guidance.' },
    ],
  },
  {
    shipId: 'mirage_v',
    rarity: 'mythic',
    accentHex: '#60a5fa',
    parts: [
      { code: 'BLADE', ru: 'Гиперзвуковой клинок', en: 'Hypersonic Blade Hull', descRu: 'Игольчатый корпус сверхскоростного Пульсара.', descEn: 'Needle-profile hull for Pulsar.' },
      { code: 'FINS', ru: 'Импульсные закрылки', en: 'Impulse Control Fins', descRu: 'Мгновенный отклик на резкие виражи.', descEn: 'Instant aerodynamic response on sharp banks.' },
      { code: 'DRIVE', ru: 'Турбоимпульсный блок', en: 'Turbo-Pulse Drive', descRu: 'Разгон до 890 км/ч на форсаже.', descEn: 'Boosts up to 890 km/h under overdrive.' },
      { code: 'COIL', ru: 'Сверхпроводник', en: 'Superconducting Conduit', descRu: 'Защита электроники от электрических штормов.', descEn: 'Shields avionics in plasma storms.' },
      { code: 'SALVO', ru: 'Сдвоенный пуск', en: 'Dual-Salvo Launcher', descRu: 'Запускает парные микроторпеды по целям.', descEn: 'Launches twin orbital micro-torpedoes.' },
      { code: 'GYRO', ru: 'Инерционный демпфер', en: 'Inertial Dampener', descRu: 'Сглаживает турбулентность в узких коридорах.', descEn: 'Stabilizes flight in tight corridors.' },
    ],
  },
  {
    shipId: 'thunder_s',
    rarity: 'mythic',
    accentHex: '#c084fc',
    parts: [
      { code: 'HULL', ru: 'Теневой карбон', en: 'Carbon Shadow Fuselage', descRu: 'Глубокий тёмный корпус крейсера Эклипс.', descEn: 'Deep-space carbon hull for Eclipse.' },
      { code: 'FRAME', ru: 'Двухбалочный каркас', en: 'Twin-Boom Frame', descRu: 'Жёсткая архитектура для выдерживания перегрузок.', descEn: 'High-G twin-boom structural frame.' },
      { code: 'DRIVE', ru: 'Тёмно-ионная тяга', en: 'Dark-Ion Thrusters', descRu: 'Сдвоенные реакторы фиолетового спектра.', descEn: 'Violet-spectrum dual ion thrusters.' },
      { code: 'CLOAK', ru: 'Оптический камуфляж', en: 'Optical Cloak Array', descRu: 'Снижает заметность в лазерной решётке.', descEn: 'Lowers signature inside laser grids.' },
      { code: 'CORE', ru: 'Гравитационный реактор', en: 'Gravity Core', descRu: 'Питает форсаж и броню на 940 км/ч.', descEn: 'Powers boost and armor up to 940 km/h.' },
      { code: 'AI', ru: 'Модуль перехвата', en: 'Deep-Space Intercept Core', descRu: 'Бортовой тактический процессор класса Эклипс.', descEn: 'Tactical intercept processor for Eclipse.' },
    ],
  },
  {
    shipId: 'sokol_x_gold',
    rarity: 'legendary',
    accentHex: '#ff245c',
    parts: [
      { code: 'SHELL', ru: 'Обсидиановый волнолёт', en: 'Obsidian Waverider Shell', descRu: 'Монолитный гиперзвуковой корпус флагмана Гелиос.', descEn: 'Monolithic hypersonic waverider shell for Helios.' },
      { code: 'EDGE', ru: 'Платиновые кромки', en: 'Platinum Leading Edges', descRu: 'Жаропрочные кромки для пролёта у короны звезды.', descEn: 'Heat-resistant edges for solar-corona flight.' },
      { code: 'CORE', ru: 'Алый плазменный реактор', en: 'Crimson Plasma Core', descRu: 'Эксклюзивная алая плазма мощностью 1010 км/ч.', descEn: 'Exclusive crimson plasma core reaching 1010 km/h.' },
      { code: 'NOZZLE', ru: 'Гиперзвуковое сопло', en: 'Hypersonic Apex Nozzle', descRu: 'Беспрецедентная тяга и мгновенный рывок.', descEn: 'Unmatched thrust and instant surge acceleration.' },
      { code: 'MISSILE', ru: 'Эксклюзивные ракеты HP-10', en: 'Exclusive HP-10 Missiles', descRu: 'Четыре элитные ракеты с алым плазменным следом.', descEn: 'Four signature missiles with crimson plasma trail.' },
      { code: 'CROWN', ru: 'Корона щита «Солярис»', en: 'Solaris Shield Crown', descRu: 'Усиленная защита корпуса высшего класса.', descEn: 'Flagship-grade hull protection system.' },
      { code: 'MATRIX', ru: 'Квантовый автопилот', en: 'Quantum Flight Matrix', descRu: 'Идеальная управляемость 100/100 на любых скоростях.', descEn: 'Perfect 100/100 handling at apex speed.' },
      { code: 'HEART', ru: 'Сердце Гелиоса', en: 'Heart of Helios', descRu: 'Финальный ключ активации гиперфлагмана #10.', descEn: 'Final activation key for Apex Flagship #10.' },
    ],
  },
];

interface ModuleSeed {
  moduleId: ModuleEffectId;
  rarity: CardRarity;
  accentHex: string;
  titleRu: string;
  titleEn: string;
  subtitleRu: string;
  subtitleEn: string;
  protectsRu: string;
  protectsEn: string;
  descRu: string;
  descEn: string;
}

const MODULE_SEEDS: ModuleSeed[] = [
  {
    moduleId: 'energy_shield',
    rarity: 'rare',
    accentHex: '#38bdf8',
    titleRu: 'Энергощит',
    titleEn: 'Energy Shield',
    subtitleRu: 'Поглощает 1-й удар',
    subtitleEn: 'Absorbs 1st hit',
    protectsRu: 'Защита от 1-й ракеты или удара обломка',
    protectsEn: 'Blocks 1st missile or asteroid impact',
    descRu: 'Вокруг корабля создаётся барьер: полностью гасит первое попадание в вылете без потери брони.',
    descEn: 'Projects a glowing energy dome that fully blocks the first incoming hit every sortie.',
  },
  {
    moduleId: 'hunter_boost',
    rarity: 'rare',
    accentHex: '#fb923c',
    titleRu: 'Охотник',
    titleEn: 'Hunter Surge',
    subtitleRu: '+35% форсаж за цель',
    subtitleEn: '+35% nitro per kill',
    protectsRu: 'Ускорение и отрыв после сбития врага',
    protectsEn: 'Instant speed escape after each kill',
    descRu: 'Уничтожение соперника или турели сразу заряжает +35% форсажа и даёт рывок скорости.',
    descEn: 'Destroying a rival or turret grants +35% nitro and an instant speed surge.',
  },
  {
    moduleId: 'capsule_magnet',
    rarity: 'rare',
    accentHex: '#22d3ee',
    titleRu: 'Магнит деталей',
    titleEn: 'Part Magnet',
    subtitleRu: '+75% радиус сбора',
    subtitleEn: '+75% pickup radius',
    protectsRu: 'Притягивает детали, ядра и ракеты',
    protectsEn: 'Pulls ship parts, cores & missiles',
    descRu: 'Магнитное поле притягивает светящиеся детали кораблей, энергоядра и ракеты на 75% дальше.',
    descEn: 'Magnetic field pulls ship parts, energy cores, and track missiles from 75% farther away.',
  },
  {
    moduleId: 'armor_plating',
    rarity: 'rare',
    accentHex: '#60a5fa',
    titleRu: 'Титановые плиты',
    titleEn: 'Titanium Plating',
    subtitleRu: '+22% макс. броня',
    subtitleEn: '+22% max armor',
    protectsRu: 'Защита корпуса от плотного огня (+22%)',
    protectsEn: 'Heavy hull protection (+22% armor)',
    descRu: 'Усиленные титановые пластины увеличивают максимальную броню любого корабля на +22%.',
    descEn: 'Reinforces starting hull armor by +22% on any selected spacecraft.',
  },
  {
    moduleId: 'reactor_cell',
    rarity: 'rare',
    accentHex: '#34d399',
    titleRu: 'Реакторная ячейка',
    titleEn: 'Reactor Cell',
    subtitleRu: '+30% заряд форсажа',
    subtitleEn: '+30% nitro regen',
    protectsRu: 'Защита от утечки реактора и долгий форсаж',
    protectsEn: 'Counters reactor drain + faster boost',
    descRu: 'Ускоряет заряд форсажа на 30% и даёт +3.5 сек запаса в миссии «Утечка реактора».',
    descEn: 'Boosts nitro recharge by 30% and adds +3.5s buffer in Reactor Leak.',
  },
  {
    moduleId: 'salvage_core',
    rarity: 'rare',
    accentHex: '#fbbf24',
    titleRu: 'Золотой сборщик',
    titleEn: 'Salvage Core',
    subtitleRu: '+25% монет Flys',
    subtitleEn: '+25% Flys reward',
    protectsRu: 'Быстрый фарм монет Flys на броню и ракеты',
    protectsEn: 'Faster Flys income for armor & missiles',
    descRu: 'Увеличивает итоговую награду Flys в любых режимах на +25%.',
    descEn: 'Increases Flys payouts across all game modes by +25%.',
  },
  {
    moduleId: 'fast_lock',
    rarity: 'epic',
    accentHex: '#a855f7',
    titleRu: 'Быстрый захват',
    titleEn: 'Rapid Lock-On',
    subtitleRu: '-35% откат ракет',
    subtitleEn: '-35% missile cooldown',
    protectsRu: 'Быстрое уничтожение турелей и боссов',
    protectsEn: 'Rapidly clears turrets & bosses',
    descRu: 'Перезарядка ракет ускорена на 35% — идеально против генераторов щита и боссов.',
    descEn: 'Cuts missile launch cooldown by 35% for faster turret and boss takedowns.',
  },
  {
    moduleId: 'stealth_jammer',
    rarity: 'epic',
    accentHex: '#8b5cf6',
    titleRu: 'Помехи ПВО',
    titleEn: 'ECM Jammer',
    subtitleRu: '-22% урон врагов',
    subtitleEn: '-22% enemy damage',
    protectsRu: 'Защита от лазеров турелей и вражеских ракет',
    protectsEn: 'Deflects enemy turret lasers & rockets',
    descRu: 'Радиопомехи сбивают наведение турелей и соперников, снижая получаемый урон на 22%.',
    descEn: 'Electronic countermeasures reduce incoming turret & rival damage by 22%.',
  },
  {
    moduleId: 'near_miss_turbo',
    rarity: 'epic',
    accentHex: '#38e8ff',
    titleRu: 'Адреналин',
    titleEn: 'Adrenaline Skim',
    subtitleRu: '+18% буст за риск',
    subtitleEn: '+18% boost on skim',
    protectsRu: 'Бонус скорости за опасные облёты астероидов',
    protectsEn: 'Turbo boost on close asteroid dodges',
    descRu: 'Каждый опасный облёт метеорита или барьера даёт +18% форсажа и рывок скорости.',
    descEn: 'Every close dodge grants +18% nitro and a speed burst.',
  },
  {
    moduleId: 'risk_jackpot',
    rarity: 'epic',
    accentHex: '#f59e0b',
    titleRu: 'Риск = Куш',
    titleEn: 'Risk = Jackpot',
    subtitleRu: '+55% Flys без урона',
    subtitleEn: '+55% Flys clean hull',
    protectsRu: 'Максимальная награда за чистый пролёт',
    protectsEn: 'Massive +55% bonus on clean finish',
    descRu: 'Если дойти до портала с целым корпусом (HP ≥ 95%), награда Flys растёт на +55%!',
    descEn: 'Finish with hull HP ≥ 95% to earn a massive +55% bonus Flys payout!',
  },
  {
    moduleId: 'twin_warhead',
    rarity: 'mythic',
    accentHex: '#e879f9',
    titleRu: 'Усиленная боеголовка',
    titleEn: 'Heavy Warhead',
    subtitleRu: '+1 ракета · ×1.5 босс',
    subtitleEn: '+1 missile · ×1.5 boss',
    protectsRu: 'Пробивает босса Гелиоса и щиты ×1.5',
    protectsEn: 'Crushes Boss Helios & shields ×1.5',
    descRu: 'Добавляет +1 ракету в каждый вылет и усиливает урон по боссам и генераторам на 50%.',
    descEn: 'Grants +1 bonus starting missile every sortie and +50% damage vs bosses & shields.',
  },
  {
    moduleId: 'apex_overdrive',
    rarity: 'legendary',
    accentHex: '#ff245c',
    titleRu: 'Апекс-форсаж',
    titleEn: 'Apex Overdrive',
    subtitleRu: '+7% скорость · +15% броня',
    subtitleEn: '+7% speed · +15% armor',
    protectsRu: 'Максимальная скорость и защита флагмана',
    protectsEn: 'Flagship top speed + armor shield',
    descRu: 'Легендарный модуль флагмана #10: +7% к скорости и форсажу плюс +15% к броне.',
    descEn: 'Legendary flagship core: +7% top & boost speed plus +15% max armor.',
  },
];

function buildAllCollectibleCards(): CollectibleCardDef[] {
  const cards: CollectibleCardDef[] = [];
  let num = 1;

  for (const seed of BLUEPRINT_SEEDS) {
    const plane = getPlaneById(seed.shipId);
    const meta = CARD_RARITY_META[seed.rarity];
    seed.parts.forEach((part, idx) => {
      const cardId = `bp_${seed.shipId}_${idx + 1}`;
      cards.push({
        id: cardId,
        number: num++,
        kind: 'blueprint',
        rarity: seed.rarity,
        titleRu: part.ru,
        titleEn: part.en,
        subtitleRu: `${plane.name} · Деталь ${idx + 1}/${seed.parts.length}`,
        subtitleEn: `${plane.modelCode} · Part ${idx + 1}/${seed.parts.length}`,
        descRu: part.descRu,
        descEn: part.descEn,
        shipId: seed.shipId,
        partIndex: idx + 1,
        partCode: part.code,
        accentHex: seed.accentHex,
        imageSrc: `/assets/cards/blueprints/${cardId}.png?v=1`,
        shardValue: meta.shardValue,
        craftCost: meta.craftCost,
      });
    });
  }

  for (const mod of MODULE_SEEDS) {
    const meta = CARD_RARITY_META[mod.rarity];
    const cardId = `mod_${mod.moduleId}`;
    cards.push({
      id: cardId,
      number: num++,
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
      imageSrc: `/assets/cards/modules/${cardId}.png?v=1`,
      shardValue: meta.shardValue,
      craftCost: meta.craftCost,
    });
  }

  return cards;
}

export const COLLECTIBLE_CARDS: CollectibleCardDef[] = buildAllCollectibleCards();
export const BLUEPRINT_CARDS: CollectibleCardDef[] = COLLECTIBLE_CARDS.filter(
  (c) => c.kind === 'blueprint'
);
export const MODULE_CARDS: CollectibleCardDef[] = COLLECTIBLE_CARDS.filter(
  (c) => c.kind === 'module'
);

const CARD_BY_ID = new Map<string, CollectibleCardDef>(
  COLLECTIBLE_CARDS.map((c) => [c.id, c])
);

export function getCollectibleCardById(cardId: string): CollectibleCardDef | undefined {
  return CARD_BY_ID.get(cardId);
}

export function getShipBlueprintCards(planeId: PlaneId): CollectibleCardDef[] {
  return BLUEPRINT_CARDS.filter((c) => c.shipId === planeId);
}

export function getShipBlueprintProgress(
  collectedCards: readonly string[] | undefined,
  planeId: PlaneId
): { owned: number; required: number; complete: boolean; missingIds: string[] } {
  const requiredCards = getShipBlueprintCards(planeId);
  if (requiredCards.length === 0) {
    return { owned: 0, required: 0, complete: true, missingIds: [] };
  }
  const ownedSet = new Set(collectedCards ?? []);
  const missingIds: string[] = [];
  let owned = 0;
  for (const c of requiredCards) {
    if (ownedSet.has(c.id)) owned++;
    else missingIds.push(c.id);
  }
  return {
    owned,
    required: requiredCards.length,
    complete: missingIds.length === 0,
    missingIds,
  };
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
      case 'hunter_boost':
        out.killNitroBonus += 35;
        break;
      case 'capsule_magnet':
        out.pickupRadiusMul *= 1.75;
        break;
      case 'armor_plating':
        out.armorBonusPct += 0.22;
        break;
      case 'reactor_cell':
        out.nitroRegenMul *= 1.3;
        out.reactorTimeBonusSec += 3.5;
        break;
      case 'salvage_core':
        out.coinBonusMul *= 1.25;
        break;
      case 'fast_lock':
        out.missileCooldownMul *= 0.65;
        break;
      case 'stealth_jammer':
        out.enemyDamageMul *= 0.78;
        break;
      case 'near_miss_turbo':
        out.nearMissNitroBonus += 18;
        break;
      case 'risk_jackpot':
        out.noHullDamageBonusMul += 0.55;
        break;
      case 'twin_warhead':
        out.extraStartingMissiles += 1;
        out.bossDamageMul *= 1.5;
        break;
      case 'apex_overdrive':
        out.speedBonusPct += 0.07;
        out.armorBonusPct += 0.15;
        break;
    }
  }
  return out;
}

export interface CardDropItem {
  cardId: string;
  isNew: boolean;
  shardsGained: number;
}

export interface CardDropRollOptions {
  collectedCards: readonly string[];
  ownedPlanes: readonly PlaneId[];
  count: number;
  mapIndex: number; // 1..10
  minRarity?: CardRarity;
  preferBlueprint?: boolean;
  seed?: number;
}

const RARITY_ORDER: Record<CardRarity, number> = {
  rare: 1,
  epic: 2,
  mythic: 3,
  legendary: 4,
};

function makeSeededRng(seed: number): () => number {
  let s = (seed >>> 0) || 1337;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Finds the next locked ship (#4..#10) that still needs blueprints so drops feel focused and rewarding.
 */
export function getNextBlueprintTargetShip(
  collectedCards: readonly string[],
  ownedPlanes: readonly PlaneId[]
): PlaneId | null {
  for (const plane of PLANES) {
    if (plane.isFree) continue;
    if (ownedPlanes.includes(plane.id)) continue;
    const prog = getShipBlueprintProgress(collectedCards, plane.id);
    if (!prog.complete) return plane.id;
  }
  return null;
}

/**
 * Smart anti-frustration card drop engine:
 * - Heavily favors unowned blueprints for the next locked aircraft (and adjacent tier) so progression never stalls.
 * - Mixes in tactical modules so players build 2-slot synergies early.
 * - Duplicates convert cleanly into Synthesis Shards so players can craft any exact missing card.
 */
export function rollCardDrops(opts: CardDropRollOptions): {
  drops: CardDropItem[];
  nextCollected: string[];
  totalShardsGained: number;
  newlyUnlockedPlaneIds: PlaneId[];
} {
  const count = Math.max(0, Math.min(8, Math.round(opts.count)));
  const ownedCardSet = new Set<string>(opts.collectedCards);
  const ownedPlaneSet = new Set<PlaneId>(opts.ownedPlanes);
  const rng = opts.seed !== undefined ? makeSeededRng(opts.seed) : Math.random;
  const minRarityRank = opts.minRarity ? RARITY_ORDER[opts.minRarity] : 1;

  // Higher maps unlock access to higher-rarity cards smoothly, while keeping early drops relevant
  const maxUnlockedTierRarityRank =
    opts.mapIndex >= 8 ? 4 : opts.mapIndex >= 6 ? 3 : opts.mapIndex >= 3 ? 2 : 2;

  const drops: CardDropItem[] = [];
  let totalShardsGained = 0;

  for (let i = 0; i < count; i++) {
    const nextLockedShip = getNextBlueprintTargetShip(
      Array.from(ownedCardSet),
      Array.from(ownedPlaneSet)
    );

    const preferBp = opts.preferBlueprint ?? rng() < 0.66;
    let picked: CollectibleCardDef | undefined;

    if (preferBp && nextLockedShip) {
      const targetProg = getShipBlueprintProgress(Array.from(ownedCardSet), nextLockedShip);
      // 78% chance to give an unowned blueprint for the next locked ship (or next-next ship)
      if (targetProg.missingIds.length > 0 && rng() < 0.78) {
        const pickId =
          targetProg.missingIds[Math.floor(rng() * targetProg.missingIds.length)];
        picked = getCollectibleCardById(pickId);
      }
    }

    if (!picked) {
      // Choose from unowned pool first (80% chance), else full pool (duplicate -> shards)
      const eligible = COLLECTIBLE_CARDS.filter((c) => {
        const r = RARITY_ORDER[c.rarity];
        if (r < minRarityRank) return false;
        if (opts.minRarity) return true;
        return r <= Math.max(minRarityRank, maxUnlockedTierRarityRank);
      });
      const pool = eligible.length > 0 ? eligible : COLLECTIBLE_CARDS;
      const unownedPool = pool.filter((c) => !ownedCardSet.has(c.id));
      const desiredKind: CardKind = preferBp ? 'blueprint' : 'module';
      const kindUnowned = unownedPool.filter((c) => c.kind === desiredKind);

      if (kindUnowned.length > 0 && rng() < 0.84) {
        picked = kindUnowned[Math.floor(rng() * kindUnowned.length)];
      } else if (unownedPool.length > 0 && rng() < 0.76) {
        picked = unownedPool[Math.floor(rng() * unownedPool.length)];
      } else {
        picked = pool[Math.floor(rng() * pool.length)];
      }
    }

    if (!picked) continue;
    const isNew = !ownedCardSet.has(picked.id);
    if (isNew) {
      ownedCardSet.add(picked.id);
      drops.push({ cardId: picked.id, isNew: true, shardsGained: 0 });
    } else {
      totalShardsGained += picked.shardValue;
      drops.push({ cardId: picked.id, isNew: false, shardsGained: picked.shardValue });
    }
  }

  const nextCollected = Array.from(ownedCardSet);
  const newlyUnlockedPlaneIds: PlaneId[] = [];
  for (const plane of PLANES) {
    if (plane.isFree || ownedPlaneSet.has(plane.id)) continue;
    const prog = getShipBlueprintProgress(nextCollected, plane.id);
    if (prog.complete) {
      ownedPlaneSet.add(plane.id);
      newlyUnlockedPlaneIds.push(plane.id);
    }
  }

  return {
    drops,
    nextCollected,
    totalShardsGained,
    newlyUnlockedPlaneIds,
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
