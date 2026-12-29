import type { MapId } from './airCatalog';
import type { AppLang } from './airI18n';

export type AlienRarity = 'common' | 'rare' | 'epic' | 'legendary';

export type AlienBodyArchetype =
  | 'manta'
  | 'jelly'
  | 'scarab'
  | 'serpent'
  | 'moth'
  | 'leviathan'
  | 'cephalopod'
  | 'crystal_stag'
  | 'phoenix'
  | 'sentinel';

export interface AlienCreatureDef {
  id: string;
  number: number; // 1..50
  nameRu: string;
  nameEn: string;
  rarity: AlienRarity;
  chapter: 1 | 2 | 3;
  /** Primary map where this creature can be scanned in-flight (null for bonus/secret cards). */
  mapId: MapId | null;
  habitatRu: string;
  habitatEn: string;
  loreRu: string;
  loreEn: string;
  traitRu: string;
  traitEn: string;
  unlockHintRu: string;
  unlockHintEn: string;
  /** Transparent direct Galactic Credits decryption cost (no random lootboxes!). */
  decryptCredits: number;
  archetype: AlienBodyArchetype;
  primaryColor: string;
  secondaryColor: string;
  glowColor: string;
  bgDark: string;
}

export interface AtlasCosmeticMilestone {
  id: string;
  kind: 'livery' | 'trail' | 'emblem';
  titleRu: string;
  titleEn: string;
  descRu: string;
  descEn: string;
  requirementTextRu: string;
  requirementTextEn: string;
  accentCss: string;
  previewHex: number;
  /** Purely cosmetic unlock condition based on unlocked alien cards. */
  checkUnlocked: (unlockedIds: ReadonlySet<string>) => boolean;
}

export const RARITY_META: Record<
  AlienRarity,
  {
    labelRu: string;
    labelEn: string;
    effectRu: string;
    effectEn: string;
    borderCss: string;
    textCss: string;
  }
> = {
  common: {
    labelRu: 'Обычная',
    labelEn: 'Common',
    effectRu: 'Серебристый блеск',
    effectEn: 'Silver sheen',
    borderCss: '#cbd5e1',
    textCss: '#e2e8f0',
  },
  rare: {
    labelRu: 'Редкая',
    labelEn: 'Rare',
    effectRu: 'Синий голографический перелив',
    effectEn: 'Blue holographic iridescence',
    borderCss: '#38bdf8',
    textCss: '#7dd3fc',
  },
  epic: {
    labelRu: 'Эпическая',
    labelEn: 'Epic',
    effectRu: 'Анимированная фиолетовая голограмма',
    effectEn: 'Animated violet hologram',
    borderCss: '#c084fc',
    textCss: '#e9d5ff',
  },
  legendary: {
    labelRu: 'Легендарная',
    labelEn: 'Legendary',
    effectRu: 'Объёмная золотая голограмма',
    effectEn: 'Volumetric gold hologram',
    borderCss: '#facc15',
    textCss: '#fef08a',
  },
};

export const ALIEN_CREATURES: AlienCreatureDef[] = [
  // ==================== 1–30: PRIMARY PLANETARY SPECIES (1 PER MAP) ====================
  {
    id: 'alien_01_lumen_moth',
    number: 1,
    nameRu: 'Люмен-Мотыль',
    nameEn: 'Lumen Moth',
    rarity: 'common',
    chapter: 1,
    mapId: 'canyon',
    habitatRu: 'Люмен · Базальтовые острова',
    habitatEn: 'Lumen · Floating Basalt Isles',
    loreRu: 'Питается ионным свечением базальтовых разломов, оставляя за крыльями тонкую пыльцу.',
    loreEn: 'Feeds on ionized mist rising from basalt ravines, leaving luminescent dust trails.',
    traitRu: 'Био-навигация в сумерках',
    traitEn: 'Twilight ion-glide',
    unlockHintRu: 'Сканируй биосигнал в миссии 1 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 1 or decrypt with credits',
    decryptCredits: 120,
    archetype: 'moth',
    primaryColor: '#38bdf8',
    secondaryColor: '#e0f2fe',
    glowColor: '#7dd3fc',
    bgDark: '#0b1e33',
  },
  {
    id: 'alien_02_ash_scarab',
    number: 2,
    nameRu: 'Пепельный Скарабей',
    nameEn: 'Ash Scarab',
    rarity: 'common',
    chapter: 1,
    mapId: 'emerald_bay',
    habitatRu: 'Пояс Пепла · Магматические трещины',
    habitatEn: 'Ash Belt · Magma Fissures',
    loreRu: 'Панцирь из вулканического стекла отражает плазменные выбросы и маскирует его среди астероидов.',
    loreEn: 'Volcanic-glass carapace reflects plasma vents and camouflages it among asteroid rubble.',
    traitRu: 'Термостойкая броня',
    traitEn: 'Thermal obsidian shell',
    unlockHintRu: 'Сканируй биосигнал в миссии 2 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 2 or decrypt with credits',
    decryptCredits: 120,
    archetype: 'scarab',
    primaryColor: '#fb923c',
    secondaryColor: '#fde68a',
    glowColor: '#f97316',
    bgDark: '#261018',
  },
  {
    id: 'alien_03_dock_limpet',
    number: 3,
    nameRu: 'Верфяной Спрут',
    nameEn: 'Foundry Squid',
    rarity: 'common',
    chapter: 1,
    mapId: 'alpine',
    habitatRu: 'Верфь Астра · Старые доки',
    habitatEn: 'Astra Foundry · Derelict Docks',
    loreRu: 'Селится на корпусах заброшенных кораблей и заряжается от остаточного тока реакторов.',
    loreEn: 'Clings to derelict ship hulls and siphons residual energy from dormant reactors.',
    traitRu: 'Магнитные щупальца',
    traitEn: 'Magnetic tendrils',
    unlockHintRu: 'Сканируй биосигнал в миссии 3 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 3 or decrypt with credits',
    decryptCredits: 130,
    archetype: 'cephalopod',
    primaryColor: '#22d3ee',
    secondaryColor: '#bae6fd',
    glowColor: '#06b6d4',
    bgDark: '#0d1d2d',
  },
  {
    id: 'alien_04_cryo_wisp',
    number: 4,
    nameRu: 'Крио-Медуза',
    nameEn: 'Cryo Wisp',
    rarity: 'common',
    chapter: 1,
    mapId: 'glacier',
    habitatRu: 'Крио-Гало · Кристальные каньоны',
    habitatEn: 'Cryo Halo · Crystal Canyons',
    loreRu: 'Парит в потоках северного сияния, излучая холодный голубой свет сквозь ледяные стены.',
    loreEn: 'Floats inside aurora updrafts, pulsing cold azure light across crystalline ice cliffs.',
    traitRu: 'Крио-рефракция света',
    traitEn: 'Cryo-light refraction',
    unlockHintRu: 'Сканируй биосигнал в миссии 4 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 4 or decrypt with credits',
    decryptCredits: 130,
    archetype: 'jelly',
    primaryColor: '#5eead4',
    secondaryColor: '#ccfbf1',
    glowColor: '#2dd4bf',
    bgDark: '#082538',
  },
  {
    id: 'alien_05_pelageya_ray',
    number: 5,
    nameRu: 'Пелагейский Скат',
    nameEn: 'Pelageya Sky-Ray',
    rarity: 'rare',
    chapter: 1,
    mapId: 'sunset_city',
    habitatRu: 'Водный мир Пелагея · Океан и скалы',
    habitatEn: 'Ocean World Pelageya · Sea Platforms',
    loreRu: 'Выпрыгивает из волн Пелагеи и парит над воздушными вихрями, озаряя воду бирюзовым сиянием.',
    loreEn: 'Leaps from Pelageya’s endless ocean to glide across air vortices in shimmering turquoise light.',
    traitRu: 'Биолюминесцентные плавники',
    traitEn: 'Bioluminescent hydro-wings',
    unlockHintRu: 'Просканируй существо над океаном в миссии 5 «Водный мир Пелагея»',
    unlockHintEn: 'Scan the glowing ocean creature in Mission 5 «Ocean World Pelageya»',
    decryptCredits: 220,
    archetype: 'manta',
    primaryColor: '#34d399',
    secondaryColor: '#67e8f9',
    glowColor: '#10b981',
    bgDark: '#07272e',
  },
  {
    id: 'alien_06_dune_glider',
    number: 6,
    nameRu: 'Барханный Парусник',
    nameEn: 'Dune Glider',
    rarity: 'common',
    chapter: 1,
    mapId: 'sahara',
    habitatRu: 'Разлом · Багровые каньоны',
    habitatEn: 'Crimson Gorge · Dust Canyons',
    loreRu: 'Использует восходящие пылевые потоки, чтобы часами кружить над глубокими ущельями без взмаха крыльев.',
    loreEn: 'Rides scorching dust thermals for hours above deep sandstone fractures without flapping.',
    traitRu: 'Скольжение по вихрям',
    traitEn: 'Vortex soaring',
    unlockHintRu: 'Сканируй биосигнал в миссии 6 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 6 or decrypt with credits',
    decryptCredits: 140,
    archetype: 'manta',
    primaryColor: '#f59e0b',
    secondaryColor: '#fed7aa',
    glowColor: '#ea580c',
    bgDark: '#2b151e',
  },
  {
    id: 'alien_07_solar_drake',
    number: 7,
    nameRu: 'Солнечный Дрейк',
    nameEn: 'Solar Drake',
    rarity: 'rare',
    chapter: 1,
    mapId: 'neon_city',
    habitatRu: 'Горячий сектор · Вершины башен',
    habitatEn: 'Hot Sector · Tower Spires',
    loreRu: 'Гнездится на солнечных коллекторах мегаполиса, накапливая заряд в золотистых гребнях.',
    loreEn: 'Nests atop solar collector spires, storing intense photonic charge in golden crests.',
    traitRu: 'Плазменный импульс',
    traitEn: 'Photonic crest surge',
    unlockHintRu: 'Сканируй биосигнал в миссии 7 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 7 or decrypt with credits',
    decryptCredits: 230,
    archetype: 'serpent',
    primaryColor: '#f472b6',
    secondaryColor: '#fde047',
    glowColor: '#ec4899',
    bgDark: '#1f163b',
  },
  {
    id: 'alien_08_europa_nautilus',
    number: 8,
    nameRu: 'Наутилус Европы',
    nameEn: 'Europa Nautilus',
    rarity: 'rare',
    chapter: 1,
    mapId: 'storm_sea',
    habitatRu: 'Европа · Подлёдный океан',
    habitatEn: 'Europa · Sub-Ice Ocean',
    loreRu: 'Спиральная раковина из полупрозрачного льда позволяет ему выдерживать давление глубин.',
    loreEn: 'Its translucent ice-crystal shell withstands crushing sub-glacial currents.',
    traitRu: 'Гидро-эхолокация',
    traitEn: 'Deep hydro-sonar',
    unlockHintRu: 'Сканируй биосигнал в миссии 8 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 8 or decrypt with credits',
    decryptCredits: 240,
    archetype: 'cephalopod',
    primaryColor: '#38bdf8',
    secondaryColor: '#a5f3fc',
    glowColor: '#0284c7',
    bgDark: '#061c30',
  },
  {
    id: 'alien_09_cinder_phoenix',
    number: 9,
    nameRu: 'Угольный Феникс',
    nameEn: 'Cinder Phoenix',
    rarity: 'rare',
    chapter: 1,
    mapId: 'volcano',
    habitatRu: 'Осколочный пояс · Лавовые шлейфы',
    habitatEn: 'Shardbelt · Molten Plumes',
    loreRu: 'Охотится среди вращающихся обломков, вспыхивая яркой короной при приближении кораблей.',
    loreEn: 'Hunts among tumbling rock shards, flaring a radiant ember corona when jets pass near.',
    traitRu: 'Искровой щит',
    traitEn: 'Ember flare aura',
    unlockHintRu: 'Сканируй биосигнал в миссии 9 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 9 or decrypt with credits',
    decryptCredits: 250,
    archetype: 'phoenix',
    primaryColor: '#fb7185',
    secondaryColor: '#fcd34d',
    glowColor: '#f43f5e',
    bgDark: '#1d1024',
  },
  {
    id: 'alien_10_helios_seraph',
    number: 10,
    nameRu: 'Серафим Гелиоса',
    nameEn: 'Helios Seraph',
    rarity: 'epic',
    chapter: 1,
    mapId: 'stratosphere',
    habitatRu: 'Врата Гелиоса · Орбитальные кольца',
    habitatEn: 'Helios Gate · Orbital Rings',
    loreRu: 'Шестикрылое энергетическое создание, сопровождающее корабли через солнечные врата Фронтира.',
    loreEn: 'A six-winged luminous entity said to escort worthy pilots through the Helios Gate.',
    traitRu: 'Корональный полёт',
    traitEn: 'Coronal slipstream',
    unlockHintRu: 'Сканируй существо в финале Главы I (миссия 10) или расшифруй',
    unlockHintEn: 'Scan in Chapter I Finale (Mission 10) or decrypt',
    decryptCredits: 390,
    archetype: 'phoenix',
    primaryColor: '#facc15',
    secondaryColor: '#38bdf8',
    glowColor: '#eab308',
    bgDark: '#0a1830',
  },
  {
    id: 'alien_11_glacier_stalker',
    number: 11,
    nameRu: 'Ледяной Хищник',
    nameEn: 'Glacier Stalker',
    rarity: 'common',
    chapter: 2,
    mapId: null,
    habitatRu: 'Обсидиановый разлом · Ледяные плиты',
    habitatEn: 'Obsidian Rift · Frost Plates',
    loreRu: 'Преследует транспортные конвои, ориентируясь на тепловой след их ионных турбин.',
    loreEn: 'Trails armored convoys across frozen fissures by sensing ion-thruster heat plumes.',
    traitRu: 'Тепловое зрение',
    traitEn: 'Thermal tracking',
    unlockHintRu: 'Сканируй биосигнал в миссии 11 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 11 or decrypt with credits',
    decryptCredits: 150,
    archetype: 'serpent',
    primaryColor: '#a78bfa',
    secondaryColor: '#67e8f9',
    glowColor: '#8b5cf6',
    bgDark: '#16112d',
  },
  {
    id: 'alien_12_magma_wyrm',
    number: 12,
    nameRu: 'Магмовый Змей',
    nameEn: 'Magma Wyrm',
    rarity: 'rare',
    chapter: 2,
    mapId: null,
    habitatRu: 'Лавовый лабиринт · Подземные шахты',
    habitatEn: 'Lava Labyrinth · Magma Shafts',
    loreRu: 'Прокладывает тоннели сквозь расплавленную породу, оставляя за собой кольца жидкого света.',
    loreEn: 'Carves glowing tunnels through molten rock, trailing rings of incandescent magma.',
    traitRu: 'Расплавленный панцирь',
    traitEn: 'Molten segment armor',
    unlockHintRu: 'Сканируй биосигнал в миссии 12 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 12 or decrypt with credits',
    decryptCredits: 260,
    archetype: 'serpent',
    primaryColor: '#f97316',
    secondaryColor: '#fef08a',
    glowColor: '#ef4444',
    bgDark: '#230d14',
  },
  {
    id: 'alien_13_magneto_crab',
    number: 13,
    nameRu: 'Магнитный Краб',
    nameEn: 'Magneto Crab',
    rarity: 'common',
    chapter: 2,
    mapId: null,
    habitatRu: 'Магнитная верфь · Титановые доки',
    habitatEn: 'Magnetic Shipyard · Titanium Docks',
    loreRu: 'Собирает металлические осколки в защитное поле вокруг себя, дрейфуя среди доков.',
    loreEn: 'Gathers metallic scrap into a swirling magnetic halo around its armored body.',
    traitRu: 'Индукционное поле',
    traitEn: 'Inductive scrap field',
    unlockHintRu: 'Сканируй биосигнал в миссии 13 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 13 or decrypt with credits',
    decryptCredits: 160,
    archetype: 'scarab',
    primaryColor: '#38bdf8',
    secondaryColor: '#fbbf24',
    glowColor: '#0ea5e9',
    bgDark: '#0f1c2e',
  },
  {
    id: 'alien_14_prism_whale',
    number: 14,
    nameRu: 'Призматический Кит',
    nameEn: 'Prism Sky-Whale',
    rarity: 'epic',
    chapter: 2,
    mapId: null,
    habitatRu: 'Газовый гигант · Верхние облака',
    habitatEn: 'Gas Giant · Upper Cloud Deck',
    loreRu: 'Мирный гигант, преломляющий свет двойного солнца в радужные дуги на километры вокруг.',
    loreEn: 'Gentle colossus refracting twin-sun light into kilometer-wide iridescent arcs.',
    traitRu: 'Атмосферный резонанс',
    traitEn: 'Prismatic cloud-song',
    unlockHintRu: 'Сканируй биосигнал в миссии 14 «Газовый гигант» или расшифруй',
    unlockHintEn: 'Scan bio-signal in Mission 14 «Gas Giant» or decrypt',
    decryptCredits: 420,
    archetype: 'leviathan',
    primaryColor: '#e879f9',
    secondaryColor: '#67e8f9',
    glowColor: '#c084fc',
    bgDark: '#20123d',
  },
  {
    id: 'alien_15_canopy_stag',
    number: 15,
    nameRu: 'Споровый Олень',
    nameEn: 'Spore Stag',
    rarity: 'rare',
    chapter: 2,
    mapId: null,
    habitatRu: 'Живой лес · Парящие кроны',
    habitatEn: 'Living Forest · Floating Canopy',
    loreRu: 'Ветвистые рога светятся золотым светом и разгоняют хищников в густых зарослях.',
    loreEn: 'Branching luminous antlers scatter spores and guide lost vessels through dense flora.',
    traitRu: 'Споровая аура',
    traitEn: 'Luminous spore halo',
    unlockHintRu: 'Сканируй биосигнал в миссии 15 «Живой лес» или расшифруй',
    unlockHintEn: 'Scan bio-signal in Mission 15 «Living Forest» or decrypt',
    decryptCredits: 270,
    archetype: 'crystal_stag',
    primaryColor: '#4ade80',
    secondaryColor: '#fde047',
    glowColor: '#22c55e',
    bgDark: '#122620',
  },
  {
    id: 'alien_16_hulk_leech',
    number: 16,
    nameRu: 'Корпусной Пожиратель',
    nameEn: 'Hulk Glider',
    rarity: 'common',
    chapter: 2,
    mapId: null,
    habitatRu: 'Кладбище кораблей · Остовы крейсеров',
    habitatEn: 'Ship Graveyard · Cruiser Hulks',
    loreRu: 'Прячется в пустых отсеках списанных крейсеров и реагирует на запуск ракетных двигателей.',
    loreEn: 'Hides inside hollowed cruiser bays and awakens whenever missile drives ignite nearby.',
    traitRu: 'Поглощение радиации',
    traitEn: 'Reactor scavenging',
    unlockHintRu: 'Сканируй биосигнал в миссии 16 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 16 or decrypt with credits',
    decryptCredits: 160,
    archetype: 'manta',
    primaryColor: '#94a3b8',
    secondaryColor: '#fbbf24',
    glowColor: '#64748b',
    bgDark: '#12182b',
  },
  {
    id: 'alien_17_mycelium_phantom',
    number: 17,
    nameRu: 'Призрак Мицелия',
    nameEn: 'Mycelium Phantom',
    rarity: 'rare',
    chapter: 2,
    mapId: null,
    habitatRu: 'Мицелиевые Глубины · Пещеры спор',
    habitatEn: 'Mycelium Deep · Spore Caverns',
    loreRu: 'Создаёт ложные световые отражения, сбивая со следа хищников и пиратские радары.',
    loreEn: 'Projects shimmering decoy echoes to mislead both predators and pirate scanners.',
    traitRu: 'Голографический двойник',
    traitEn: 'Bioluminescent mimicry',
    unlockHintRu: 'Сканируй биосигнал в миссии 17 «Фальшивый сигнал» или расшифруй',
    unlockHintEn: 'Scan bio-signal in Mission 17 «Fake Signal» or decrypt',
    decryptCredits: 280,
    archetype: 'jelly',
    primaryColor: '#34d399',
    secondaryColor: '#c084fc',
    glowColor: '#10b981',
    bgDark: '#0d2329',
  },
  {
    id: 'alien_18_nova_jelly',
    number: 18,
    nameRu: 'Медуза Новой',
    nameEn: 'Nova Medusae',
    rarity: 'rare',
    chapter: 2,
    mapId: null,
    habitatRu: 'Шрам Новой · Зона вспышки',
    habitatEn: 'Nova Scar · Flare Zone',
    loreRu: 'Прозрачный купол впитывает энергию звёздной вспышки и светится рубиновым пульсом.',
    loreEn: 'Its crystalline bell absorbs stellar eruption waves, pulsing in vibrant ruby light.',
    traitRu: 'Защита от вспышек',
    traitEn: 'Flare absorption',
    unlockHintRu: 'Сканируй биосигнал в миссии 18 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 18 or decrypt with credits',
    decryptCredits: 290,
    archetype: 'jelly',
    primaryColor: '#fb7185',
    secondaryColor: '#38bdf8',
    glowColor: '#f43f5e',
    bgDark: '#24122b',
  },
  {
    id: 'alien_19_eclipse_mantis',
    number: 19,
    nameRu: 'Богомол Затмения',
    nameEn: 'Eclipse Mantis',
    rarity: 'epic',
    chapter: 2,
    mapId: null,
    habitatRu: 'Базар Затмения · Вечная тень',
    habitatEn: 'Eclipse Bazaar · Eternal Shadow',
    loreRu: 'Молниеносный ночной охотник, способный в один бросок перехватить дрейфующий контейнер.',
    loreEn: 'Lightning-fast shadow hunter capable of snatching drifting cargo pods in a single lunge.',
    traitRu: 'Теневой рывок',
    traitEn: 'Shadow ambush strike',
    unlockHintRu: 'Сканируй биосигнал в миссии 19 «Похищение» или расшифруй',
    unlockHintEn: 'Scan bio-signal in Mission 19 «The Heist» or decrypt',
    decryptCredits: 450,
    archetype: 'scarab',
    primaryColor: '#c084fc',
    secondaryColor: '#fb923c',
    glowColor: '#a855f7',
    bgDark: '#230e24',
  },
  {
    id: 'alien_20_horizon_leviathan',
    number: 20,
    nameRu: 'Страж Горизонта',
    nameEn: 'Horizon Warden',
    rarity: 'epic',
    chapter: 2,
    mapId: null,
    habitatRu: 'Орбитальная крепость · Край сингулярности',
    habitatEn: 'Orbital Fortress · Singularity Rim',
    loreRu: 'Парит на самой границе гравитационной линзы, где свет скручивается в сияющие кольца.',
    loreEn: 'Glides along the gravitational lensing rim where starlight bends into luminous halos.',
    traitRu: 'Гравитационное скольжение',
    traitEn: 'Gravity-lens glide',
    unlockHintRu: 'Сканируй в финале Главы II (миссия 20) или расшифруй',
    unlockHintEn: 'Scan in Chapter II Finale (Mission 20) or decrypt',
    decryptCredits: 490,
    archetype: 'leviathan',
    primaryColor: '#60a5fa',
    secondaryColor: '#c084fc',
    glowColor: '#3b82f6',
    bgDark: '#070e24',
  },
  {
    id: 'alien_21_quantum_owl',
    number: 21,
    nameRu: 'Квантовая Сова',
    nameEn: 'Quantum Owl',
    rarity: 'rare',
    chapter: 3,
    mapId: null,
    habitatRu: 'Трещина пространства · Квантовые рифы',
    habitatEn: 'Space Fracture · Quantum Reefs',
    loreRu: 'Способна на мгновение мерцать между двумя параллельными слоями пространства.',
    loreEn: 'Flickers effortlessly between parallel spatial folds to dodge incoming debris.',
    traitRu: 'Фазовый скачок',
    traitEn: 'Phase-blink',
    unlockHintRu: 'Сканируй биосигнал в миссии 21 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 21 or decrypt with credits',
    decryptCredits: 310,
    archetype: 'moth',
    primaryColor: '#a78bfa',
    secondaryColor: '#38bdf8',
    glowColor: '#8b5cf6',
    bgDark: '#120e2e',
  },
  {
    id: 'alien_22_chronos_moth',
    number: 22,
    nameRu: 'Мотылёк Хроноса',
    nameEn: 'Chronos Moth',
    rarity: 'epic',
    chapter: 3,
    mapId: null,
    habitatRu: 'Замёрзшее время · Мегаструктура',
    habitatEn: 'Frozen Time · Clockwork Array',
    loreRu: 'Взмах его золотых крыльев замедляет течение времени в радиусе десятков метров.',
    loreEn: 'Each beat of its gilded wings dilates local time across dozens of meters.',
    traitRu: 'Карман замедления',
    traitEn: 'Temporal dilation wake',
    unlockHintRu: 'Сканируй биосигнал в миссии 22 «Замёрзшее время» или расшифруй',
    unlockHintEn: 'Scan bio-signal in Mission 22 «Frozen Time» or decrypt',
    decryptCredits: 480,
    archetype: 'moth',
    primaryColor: '#fbbf24',
    secondaryColor: '#67e8f9',
    glowColor: '#f59e0b',
    bgDark: '#171324',
  },
  {
    id: 'alien_23_void_lantern',
    number: 23,
    nameRu: 'Фонарщик Бездны',
    nameEn: 'Void Lantern',
    rarity: 'rare',
    chapter: 3,
    mapId: null,
    habitatRu: 'Тёмный мир · Туманность теней',
    habitatEn: 'Dark World · Shadow Nebula',
    loreRu: 'Единственный живой источник света в кромешной тьме — его маяк притягивает редкие кристаллы.',
    loreEn: 'A living beacon in absolute darkness whose glowing lure illuminates safe corridors.',
    traitRu: 'Астральный маяк',
    traitEn: 'Abyssal beacon lure',
    unlockHintRu: 'Сканируй биосигнал в миссии 23 «Тёмный мир» или расшифруй',
    unlockHintEn: 'Scan bio-signal in Mission 23 «Dark World» or decrypt',
    decryptCredits: 320,
    archetype: 'cephalopod',
    primaryColor: '#818cf8',
    secondaryColor: '#fde047',
    glowColor: '#6366f1',
    bgDark: '#0b0a1f',
  },
  {
    id: 'alien_24_frost_hydra',
    number: 24,
    nameRu: 'Ледяная Гидра',
    nameEn: 'Frost Hydra',
    rarity: 'epic',
    chapter: 3,
    mapId: null,
    habitatRu: 'Метеоритный охотник · Арки Левиафана',
    habitatEn: 'Meteor Hunter · Fossil Arches',
    loreRu: 'Три кристальные головы синхронно дробят падающие глыбы звуковыми волнами.',
    loreEn: 'Three crystalline heads shatter falling ice meteors with synchronized sonic pulses.',
    traitRu: 'Звуковой резонанс',
    traitEn: 'Tri-head sonic shatter',
    unlockHintRu: 'Сканируй биосигнал в миссии 24 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 24 or decrypt with credits',
    decryptCredits: 500,
    archetype: 'serpent',
    primaryColor: '#67e8f9',
    secondaryColor: '#c4b5fd',
    glowColor: '#06b6d4',
    bgDark: '#091b2e',
  },
  {
    id: 'alien_25_corona_phoenix',
    number: 25,
    nameRu: 'Коронный Феникс',
    nameEn: 'Corona Phoenix',
    rarity: 'epic',
    chapter: 3,
    mapId: null,
    habitatRu: 'Призрачный чемпион · Солнечная печь',
    habitatEn: 'Phantom Champion · Solar Furnace',
    loreRu: 'Рождается в короне звёзд и легко обгоняет лучшие перехватчики галактики.',
    loreEn: 'Born inside stellar coronas, outpacing even top-tier orbital interceptors.',
    traitRu: 'Звёздный форсаж',
    traitEn: 'Stellar afterburn',
    unlockHintRu: 'Сканируй биосигнал в миссии 25 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 25 or decrypt with credits',
    decryptCredits: 520,
    archetype: 'phoenix',
    primaryColor: '#f59e0b',
    secondaryColor: '#fef08a',
    glowColor: '#f97316',
    bgDark: '#26130b',
  },
  {
    id: 'alien_26_star_leviathan',
    number: 26,
    nameRu: 'Звёздный Левиафан',
    nameEn: 'Star Leviathan',
    rarity: 'legendary',
    chapter: 3,
    mapId: null,
    habitatRu: 'Измерение Разлома · Глубокий космос',
    habitatEn: 'Fracture Dimension · Deep Rift',
    loreRu: 'Древний космический гигант длиной в километры. На его чешуе сияют созвездия забытых галактик.',
    loreEn: 'An ancient kilometer-long cosmic titan whose scales shimmer with forgotten constellations.',
    traitRu: 'Владыка Разлома',
    traitEn: 'Sovereign of the Rift',
    unlockHintRu: 'Просканируй гиганта в миссии 26 «Левиафан» или расшифруй',
    unlockHintEn: 'Scan the titan in Mission 26 «Leviathan» or decrypt',
    decryptCredits: 880,
    archetype: 'leviathan',
    primaryColor: '#facc15',
    secondaryColor: '#c084fc',
    glowColor: '#eab308',
    bgDark: '#160d29',
  },
  {
    id: 'alien_27_ark_sentinel',
    number: 27,
    nameRu: 'Страж Ковчега',
    nameEn: 'Ark Sentinel',
    rarity: 'epic',
    chapter: 3,
    mapId: null,
    habitatRu: 'Квантовый коридор · Ковчег Древних',
    habitatEn: 'Quantum Corridor · Ancient Ark',
    loreRu: 'Биомеханический хранитель древних врат, сотканный из золотой филиграни и чистой энергии.',
    loreEn: 'Biomech guardian of the ancient warp gates, woven from gilded filigree and living energy.',
    traitRu: 'Квантовый щит',
    traitEn: 'Quantum aegis',
    unlockHintRu: 'Сканируй биосигнал в миссии 27 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 27 or decrypt with credits',
    decryptCredits: 540,
    archetype: 'sentinel',
    primaryColor: '#38bdf8',
    secondaryColor: '#fde047',
    glowColor: '#0284c7',
    bgDark: '#0b1426',
  },
  {
    id: 'alien_28_magnetar_kraken',
    number: 28,
    nameRu: 'Кракен Магнетара',
    nameEn: 'Magnetar Kraken',
    rarity: 'epic',
    chapter: 3,
    mapId: null,
    habitatRu: 'Древний механизм · Магнитная буря',
    habitatEn: 'Ancient Mechanism · Magnetar Storm',
    loreRu: 'Управляет электрическими дугами вокруг нейтронной звезды с помощью светящихся усиков.',
    loreEn: 'Channels blazing electromagnetic arcs around a neutron star through luminous filaments.',
    traitRu: 'Электромагнитный шторм',
    traitEn: 'Magnetar arc-weave',
    unlockHintRu: 'Сканируй биосигнал в миссии 28 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 28 or decrypt with credits',
    decryptCredits: 560,
    archetype: 'cephalopod',
    primaryColor: '#c084fc',
    secondaryColor: '#38bdf8',
    glowColor: '#9333ea',
    bgDark: '#140c29',
  },
  {
    id: 'alien_29_singularity_wraith',
    number: 29,
    nameRu: 'Дух Сингулярности',
    nameEn: 'Singularity Wraith',
    rarity: 'legendary',
    chapter: 3,
    mapId: null,
    habitatRu: 'Последний чемпионат · Чёрная дыра',
    habitatEn: 'Final Championship · Black Hole',
    loreRu: 'Существо из чистого искажённого света, наблюдающее за дуэлями лучших пилотов у чёрной дыры.',
    loreEn: 'A being of pure bent starlight watching champions duel beside the silent singularity.',
    traitRu: 'Неуловимая материя',
    traitEn: 'Event-horizon cloak',
    unlockHintRu: 'Сканируй биосигнал в миссии 29 или расшифруй за кредиты',
    unlockHintEn: 'Scan bio-signal in Mission 29 or decrypt with credits',
    decryptCredits: 920,
    archetype: 'sentinel',
    primaryColor: '#fde047',
    secondaryColor: '#f43f5e',
    glowColor: '#f59e0b',
    bgDark: '#1b0916',
  },
  {
    id: 'alien_30_astral_sovereign',
    number: 30,
    nameRu: 'Астральный Владыка',
    nameEn: 'Astral Sovereign',
    rarity: 'legendary',
    chapter: 3,
    mapId: null,
    habitatRu: 'Галактическая Корона · Врата финала',
    habitatEn: 'Galactic Crown · Final Gate',
    loreRu: 'Высшее существо Атласа, хранящее тайну Последнего артефакта и дарующее благословение легендам космоса.',
    loreEn: 'The apex entity of the Galactic Atlas, keeper of the Final Artifact’s ancient secret.',
    traitRu: 'Корона галактики',
    traitEn: 'Galactic Crown radiance',
    unlockHintRu: 'Сканируй в миссии 30 «Последний артефакт» или расшифруй',
    unlockHintEn: 'Scan in Mission 30 «The Final Artifact» or decrypt',
    decryptCredits: 1200,
    archetype: 'phoenix',
    primaryColor: '#fef08a',
    secondaryColor: '#38bdf8',
    glowColor: '#facc15',
    bgDark: '#1a1409',
  },

  // ==================== 31–50: 20 SECRET / RARE / BOSS / ANOMALY SPECIES ====================
  {
    id: 'alien_31_coral_jelly',
    number: 31,
    nameRu: 'Коралловый Дрейфер',
    nameEn: 'Coral Drifter',
    rarity: 'common',
    chapter: 1,
    mapId: null,
    habitatRu: 'Пелагея · Глубокие пещеры',
    habitatEn: 'Pelageya · Deep Rock Caves',
    loreRu: 'Прячется в подводных арках и поднимается на поверхность лишь после шторма.',
    loreEn: 'Dwells inside sea caves and rises above the waves only after ocean squalls.',
    traitRu: 'Пещерное свечение',
    traitEn: 'Cavern bioglow',
    unlockHintRu: 'Скрытая запись · Доступна за Галактические кредиты или Золото',
    unlockHintEn: 'Hidden entry · Unlock with Galactic Credits or Gold medals',
    decryptCredits: 140,
    archetype: 'jelly',
    primaryColor: '#2dd4bf',
    secondaryColor: '#fde68a',
    glowColor: '#14b8a6',
    bgDark: '#092427',
  },
  {
    id: 'alien_32_basalt_beetle',
    number: 32,
    nameRu: 'Базальтовый Панцирник',
    nameEn: 'Basalt Shellback',
    rarity: 'common',
    chapter: 1,
    mapId: null,
    habitatRu: 'Люмен · Нижние острова',
    habitatEn: 'Lumen · Lower Isles',
    loreRu: 'Сворачивается в сферу и дрейфует между парящими скалами, сливаясь с метеоритами.',
    loreEn: 'Curls into a rocky sphere to drift undetected between floating basalt islands.',
    traitRu: 'Мимикрия под камень',
    traitEn: 'Asteroid mimicry',
    unlockHintRu: 'Расшифруй в Галактическом Атласе за кредиты',
    unlockHintEn: 'Decrypt in the Galactic Atlas with credits',
    decryptCredits: 140,
    archetype: 'scarab',
    primaryColor: '#94a3b8',
    secondaryColor: '#38bdf8',
    glowColor: '#64748b',
    bgDark: '#111a26',
  },
  {
    id: 'alien_33_ion_dart',
    number: 33,
    nameRu: 'Ионный Стриж',
    nameEn: 'Ion Dart',
    rarity: 'common',
    chapter: 1,
    mapId: null,
    habitatRu: 'Орбита Фронтира · Воздушные потоки',
    habitatEn: 'Frontier Orbit · Slipstreams',
    loreRu: 'Обожает устраивать гонки с контрабандистами, скользя в кильватерном потоке их крыльев.',
    loreEn: 'Loves racing smuggler pilots by surfing directly inside their wingtip slipstreams.',
    traitRu: 'Кильватерный рывок',
    traitEn: 'Slipstream surge',
    unlockHintRu: 'Расшифруй в Галактическом Атласе за кредиты',
    unlockHintEn: 'Decrypt in the Galactic Atlas with credits',
    decryptCredits: 150,
    archetype: 'manta',
    primaryColor: '#60a5fa',
    secondaryColor: '#e0f2fe',
    glowColor: '#3b82f6',
    bgDark: '#0b1830',
  },
  {
    id: 'alien_34_amber_wasp',
    number: 34,
    nameRu: 'Янтарная Оса',
    nameEn: 'Amber Wasp',
    rarity: 'common',
    chapter: 1,
    mapId: null,
    habitatRu: 'Багровый Разлом · Солнечные арки',
    habitatEn: 'Crimson Gorge · Sun Arches',
    loreRu: 'Строит хрустальные соты под каменными мостами, отпугивая мелких дронов.',
    loreEn: 'Builds crystalline hives beneath canyon stone bridges, driving away scout drones.',
    traitRu: 'Резонансное жужжание',
    traitEn: 'Harmonic wing-hum',
    unlockHintRu: 'Расшифруй в Галактическом Атласе за кредиты',
    unlockHintEn: 'Decrypt in the Galactic Atlas with credits',
    decryptCredits: 150,
    archetype: 'moth',
    primaryColor: '#fbbf24',
    secondaryColor: '#fdba74',
    glowColor: '#d97706',
    bgDark: '#26180c',
  },
  {
    id: 'alien_35_frost_manta',
    number: 35,
    nameRu: 'Снежная Манта',
    nameEn: 'Frost Manta',
    rarity: 'rare',
    chapter: 1,
    mapId: null,
    habitatRu: 'Крио-Гало · Скрытый грот',
    habitatEn: 'Cryo Halo · Hidden Grotto',
    loreRu: 'Её почти невидимые крылья оставляют морозный шлейф, переливающийся всеми цветами сияния.',
    loreEn: 'Nearly transparent wings trail frost crystals sparkling in aurora hues.',
    traitRu: 'Ледяная невидимость',
    traitEn: 'Frost translucence',
    unlockHintRu: 'Золотая медаль в Главе I или расшифровка за кредиты',
    unlockHintEn: 'Gold medal in Chapter I or decrypt with credits',
    decryptCredits: 240,
    archetype: 'manta',
    primaryColor: '#7dd3fc',
    secondaryColor: '#f0f9ff',
    glowColor: '#38bdf8',
    bgDark: '#081f33',
  },
  {
    id: 'alien_36_abyssal_eel',
    number: 36,
    nameRu: 'Глубинный Угорь',
    nameEn: 'Abyssal Eel',
    rarity: 'rare',
    chapter: 1,
    mapId: null,
    habitatRu: 'Пелагея · Тёмная впадина',
    habitatEn: 'Pelageya · Deep Trench',
    loreRu: 'По всей длине его тела вспыхивают бирюзовые огни, предупреждая корабли о подводных минах.',
    loreEn: 'Rows of turquoise biolights flash along its body, warning pilots near sea mines.',
    traitRu: 'Детектор мин',
    traitEn: 'Mine-pulse sense',
    unlockHintRu: 'Расшифруй в Атласе или получи Золото на Пелагее',
    unlockHintEn: 'Decrypt in Atlas or earn Gold on Pelageya',
    decryptCredits: 260,
    archetype: 'serpent',
    primaryColor: '#22d3ee',
    secondaryColor: '#34d399',
    glowColor: '#06b6d4',
    bgDark: '#06202b',
  },
  {
    id: 'alien_37_scrap_owl',
    number: 37,
    nameRu: 'Доковый Филин',
    nameEn: 'Shipyard Owl',
    rarity: 'common',
    chapter: 2,
    mapId: null,
    habitatRu: 'Верфь и Кладбище кораблей',
    habitatEn: 'Shipyards & Cruiser Hulks',
    loreRu: 'Различает настоящие грузовые маяки от фальшивых по едва заметной вибрации металла.',
    loreEn: 'Distinguishes authentic cargo beacons from decoys by faint hull harmonics.',
    traitRu: 'Распознавание сигнала',
    traitEn: 'True-beacon hearing',
    unlockHintRu: 'Расшифруй в Галактическом Атласе за кредиты',
    unlockHintEn: 'Decrypt in the Galactic Atlas with credits',
    decryptCredits: 170,
    archetype: 'moth',
    primaryColor: '#93c5fd',
    secondaryColor: '#cbd5e1',
    glowColor: '#60a5fa',
    bgDark: '#121b2b',
  },
  {
    id: 'alien_38_plasma_ray',
    number: 38,
    nameRu: 'Плазменный Скат',
    nameEn: 'Plasma Ray',
    rarity: 'rare',
    chapter: 2,
    mapId: null,
    habitatRu: 'Газовый гигант · Молниевые фронты',
    habitatEn: 'Gas Giant · Lightning Fronts',
    loreRu: 'Питается разрядами грозовых туч и заряжает собственные крылья до яркого синего сияния.',
    loreEn: 'Drinks lightning arcs from storm clouds, charging its wings to electric blue radiance.',
    traitRu: 'Грозовой конденсатор',
    traitEn: 'Storm capacitor',
    unlockHintRu: 'Расшифруй в Галактическом Атласе за кредиты',
    unlockHintEn: 'Decrypt in the Galactic Atlas with credits',
    decryptCredits: 280,
    archetype: 'manta',
    primaryColor: '#38bdf8',
    secondaryColor: '#e879f9',
    glowColor: '#0ea5e9',
    bgDark: '#121433',
  },
  {
    id: 'alien_39_emerald_stag',
    number: 39,
    nameRu: 'Изумрудный Страж',
    nameEn: 'Emerald Guardian',
    rarity: 'rare',
    chapter: 2,
    mapId: null,
    habitatRu: 'Живой лес · Тайная поляна',
    habitatEn: 'Living Forest · Hidden Glade',
    loreRu: 'Оберегает редчайшие биокапсулы от браконьеров и появляется только перед опытными пилотами.',
    loreEn: 'Protects rare bio-specimens from smugglers and reveals itself only to skilled flyers.',
    traitRu: 'Защита биосферы',
    traitEn: 'Biosphere ward',
    unlockHintRu: 'Расшифруй в Галактическом Атласе за кредиты',
    unlockHintEn: 'Decrypt in the Galactic Atlas with credits',
    decryptCredits: 290,
    archetype: 'crystal_stag',
    primaryColor: '#10b981',
    secondaryColor: '#a7f3d0',
    glowColor: '#059669',
    bgDark: '#09241e',
  },
  {
    id: 'alien_40_iron_collector_drone',
    number: 40,
    nameRu: 'Симбиот Сборщика',
    nameEn: 'Collector Symbiote',
    rarity: 'epic',
    chapter: 2,
    mapId: null,
    habitatRu: 'Орбитальные конвои · Скрытый отсек',
    habitatEn: 'Orbital Convoys · Secret Bay',
    loreRu: 'Редкий энерго-симбиот, сбежавший из трюма Железного сборщика во время перехвата.',
    loreEn: 'Rare energy symbiote that escaped the Iron Collector’s vault during an ambush.',
    traitRu: 'Синхронизация брони',
    traitEn: 'Hull-field link',
    unlockHintRu: 'Босс-карта · Доступна за кредиты или победу в Главе I',
    unlockHintEn: 'Boss card · Unlock with credits or Chapter I completion',
    decryptCredits: 460,
    archetype: 'sentinel',
    primaryColor: '#f59e0b',
    secondaryColor: '#38bdf8',
    glowColor: '#ea580c',
    bgDark: '#1f1612',
  },
  {
    id: 'alien_41_prism_scarab',
    number: 41,
    nameRu: 'Кристальный Жук',
    nameEn: 'Prism Scarab',
    rarity: 'rare',
    chapter: 2,
    mapId: null,
    habitatRu: 'Кристальные пещеры · Жилы руды',
    habitatEn: 'Crystal Caves · Ore Veins',
    loreRu: 'Его панцирь состоит из тех же редких кристаллов, за которыми охотятся все пилоты сектора.',
    loreEn: 'Its faceted shell grows from the same rare crystals prized across the galaxy.',
    traitRu: 'Алмазная грань',
    traitEn: 'Faceted prism armor',
    unlockHintRu: 'Расшифруй в Галактическом Атласе за кредиты',
    unlockHintEn: 'Decrypt in the Galactic Atlas with credits',
    decryptCredits: 300,
    archetype: 'scarab',
    primaryColor: '#a78bfa',
    secondaryColor: '#f472b6',
    glowColor: '#8b5cf6',
    bgDark: '#1b1130',
  },
  {
    id: 'alien_42_nebula_kraken',
    number: 42,
    nameRu: 'Туманный Спрут',
    nameEn: 'Nebula Kraken',
    rarity: 'epic',
    chapter: 2,
    mapId: null,
    habitatRu: 'Шрам Новой · Внешний пояс',
    habitatEn: 'Nova Scar · Outer Rim',
    loreRu: 'Скрывается в фиолетовых облаках пыли, выпуская светящиеся облака помех при опасности.',
    loreEn: 'Lurks inside violet dust clouds, releasing glowing chaff clouds when threatened.',
    traitRu: 'Облако помех',
    traitEn: 'Sensor-chaff ink',
    unlockHintRu: 'Расшифруй в Галактическом Атласе за кредиты',
    unlockHintEn: 'Decrypt in the Galactic Atlas with credits',
    decryptCredits: 470,
    archetype: 'cephalopod',
    primaryColor: '#c084fc',
    secondaryColor: '#fb7185',
    glowColor: '#a855f7',
    bgDark: '#1e0f2b',
  },
  {
    id: 'alien_43_eclipse_serpent',
    number: 43,
    nameRu: 'Змей Затмения',
    nameEn: 'Eclipse Serpent',
    rarity: 'epic',
    chapter: 2,
    mapId: null,
    habitatRu: 'Базар Затмения · Теневой разлом',
    habitatEn: 'Eclipse Bazaar · Shadow Rift',
    loreRu: 'Обвивает заброшенные башни и бесшумно скользит вдоль вулканических потоков.',
    loreEn: 'Coils around abandoned spire bridges and glides silently along volcanic currents.',
    traitRu: 'Бесшумная погоня',
    traitEn: 'Silent slip-glide',
    unlockHintRu: 'Расшифруй в Галактическом Атласе за кредиты',
    unlockHintEn: 'Decrypt in the Galactic Atlas with credits',
    decryptCredits: 490,
    archetype: 'serpent',
    primaryColor: '#f43f5e',
    secondaryColor: '#fbbf24',
    glowColor: '#e11d48',
    bgDark: '#240c18',
  },
  {
    id: 'alien_44_rift_jelly',
    number: 44,
    nameRu: 'Медуза Разлома',
    nameEn: 'Rift Medusae',
    rarity: 'rare',
    chapter: 3,
    mapId: null,
    habitatRu: 'Трещина пространства · Аномалия',
    habitatEn: 'Space Fracture · Anomaly Pocket',
    loreRu: 'Каждое щупальце мерцает в собственном временном ритме, создавая завораживающий шлейф.',
    loreEn: 'Each tendril pulses in its own temporal rhythm, weaving mesmerizing light ribbons.',
    traitRu: 'Аномальный шлейф',
    traitEn: 'Temporal ribbon trail',
    unlockHintRu: 'Расшифруй в Галактическом Атласе за кредиты',
    unlockHintEn: 'Decrypt in the Galactic Atlas with credits',
    decryptCredits: 340,
    archetype: 'jelly',
    primaryColor: '#818cf8',
    secondaryColor: '#67e8f9',
    glowColor: '#6366f1',
    bgDark: '#100e2b',
  },
  {
    id: 'alien_45_chronos_stag',
    number: 45,
    nameRu: 'Временной Олень',
    nameEn: 'Chronos Stag',
    rarity: 'epic',
    chapter: 3,
    mapId: null,
    habitatRu: 'Массив Хроноса · Зеркальный зал',
    habitatEn: 'Chronos Array · Mirror Hall',
    loreRu: 'Его шаги оставляют застывшие золотые отпечатки прямо в вакууме космоса.',
    loreEn: 'Leaves frozen golden footprints hanging in open space long after it passes.',
    traitRu: 'Эхо времени',
    traitEn: 'Chrono-echo trail',
    unlockHintRu: 'Расшифруй в Галактическом Атласе за кредиты',
    unlockHintEn: 'Decrypt in the Galactic Atlas with credits',
    decryptCredits: 530,
    archetype: 'crystal_stag',
    primaryColor: '#fde047',
    secondaryColor: '#a78bfa',
    glowColor: '#eab308',
    bgDark: '#1c1526',
  },
  {
    id: 'alien_46_phantom_ace_spirit',
    number: 46,
    nameRu: 'Тень Чемпиона',
    nameEn: 'Champion’s Wraith',
    rarity: 'epic',
    chapter: 3,
    mapId: null,
    habitatRu: 'Солнечная Печь · Секретная орбита',
    habitatEn: 'Solar Furnace · Secret Orbit',
    loreRu: 'Энергетический двойник легендарного пилота-призрака, парящий на световых крыльях.',
    loreEn: 'Radiant winged entity rumoured to be the companion spirit of the Phantom Champion.',
    traitRu: 'Зеркальный манёвр',
    traitEn: 'Mirror-wing maneuver',
    unlockHintRu: 'Расшифруй в Галактическом Атласе за кредиты',
    unlockHintEn: 'Decrypt in the Galactic Atlas with credits',
    decryptCredits: 560,
    archetype: 'phoenix',
    primaryColor: '#38bdf8',
    secondaryColor: '#f472b6',
    glowColor: '#0ea5e9',
    bgDark: '#12132e',
  },
  {
    id: 'alien_47_ark_colossus',
    number: 47,
    nameRu: 'Колосс Ковчега',
    nameEn: 'Ark Colossus',
    rarity: 'epic',
    chapter: 3,
    mapId: null,
    habitatRu: 'Ковчег Древних · Центральное ядро',
    habitatEn: 'Ark of the Ancients · Central Core',
    loreRu: 'Хранит память тысяч миров в светящихся сферах вдоль своей бронированной спины.',
    loreEn: 'Carries memories of a thousand worlds inside glowing orbs embedded along its spine.',
    traitRu: 'Архив древних',
    traitEn: 'Living star-archive',
    unlockHintRu: 'Расшифруй в Галактическом Атласе за кредиты',
    unlockHintEn: 'Decrypt in the Galactic Atlas with credits',
    decryptCredits: 590,
    archetype: 'sentinel',
    primaryColor: '#a78bfa',
    secondaryColor: '#fde047',
    glowColor: '#9333ea',
    bgDark: '#140f29',
  },
  {
    id: 'alien_48_celestial_manta',
    number: 48,
    nameRu: 'Небесная Манта',
    nameEn: 'Celestial Manta',
    rarity: 'legendary',
    chapter: 3,
    mapId: null,
    habitatRu: 'Межзвёздные течения · Тайный сектор',
    habitatEn: 'Interstellar Currents · Hidden Sector',
    loreRu: 'Золотая звёздная манта, мигрирующая между галактиками по потокам чистого света.',
    loreEn: 'Gilded star-manta migrating between galaxies on rivers of pure starlight.',
    traitRu: 'Световой прыжок',
    traitEn: 'Starlight warp-glide',
    unlockHintRu: 'Легендарная карта · Расшифруй за кредиты или собери 30 существ',
    unlockHintEn: 'Legendary card · Decrypt with credits or collect 30 creatures',
    decryptCredits: 950,
    archetype: 'manta',
    primaryColor: '#fde047',
    secondaryColor: '#67e8f9',
    glowColor: '#facc15',
    bgDark: '#1a150b',
  },
  {
    id: 'alien_49_abyss_leviathan',
    number: 49,
    nameRu: 'Повелитель Глубин',
    nameEn: 'Abyssal Sovereign',
    rarity: 'legendary',
    chapter: 3,
    mapId: null,
    habitatRu: 'Океаны Пелагеи и Европы · Миф',
    habitatEn: 'Oceans of Pelageya & Europa · Myth',
    loreRu: 'Древний хранитель всех водных миров галактики. Говорят, его песня успокаивает даже шторм.',
    loreEn: 'Mythic guardian of every ocean world in the galaxy; its song calms orbital tempests.',
    traitRu: 'Корона океанов',
    traitEn: 'Oceanic resonance',
    unlockHintRu: 'Легендарная карта · Расшифруй в Галактическом Атласе',
    unlockHintEn: 'Legendary card · Decrypt in the Galactic Atlas',
    decryptCredits: 1050,
    archetype: 'leviathan',
    primaryColor: '#34d399',
    secondaryColor: '#fde047',
    glowColor: '#10b981',
    bgDark: '#071f1d',
  },
  {
    id: 'alien_50_omega_artifact_soul',
    number: 50,
    nameRu: 'Сердце Артефакта',
    nameEn: 'Heart of the Artifact',
    rarity: 'legendary',
    chapter: 3,
    mapId: null,
    habitatRu: 'За пределами Разлома · Уникальная форма жизни',
    habitatEn: 'Beyond the Rift · Singular Lifeform',
    loreRu: 'Пятидесятая, редчайшая запись Атласа: живая золотая сущность, пробудившаяся внутри Последнего артефакта.',
    loreEn: 'The 50th and rarest Atlas entry: a luminous golden consciousness awakened within the Final Artifact.',
    traitRu: 'Абсолютная голограмма',
    traitEn: 'Apex gold resonance',
    unlockHintRu: 'Финальная легенда Атласа · Расшифруй за кредиты',
    unlockHintEn: 'Final Atlas legend · Decrypt with credits',
    decryptCredits: 1400,
    archetype: 'sentinel',
    primaryColor: '#fef08a',
    secondaryColor: '#c084fc',
    glowColor: '#facc15',
    bgDark: '#1d1508',
  },
];

const ALIEN_BY_ID = new Map<string, AlienCreatureDef>(
  ALIEN_CREATURES.map((c) => [c.id, c])
);

const ALIEN_BY_MAP_ID = new Map<MapId, AlienCreatureDef>(
  ALIEN_CREATURES.filter((c): c is AlienCreatureDef & { mapId: MapId } => c.mapId !== null).map(
    (c) => [c.mapId, c]
  )
);

export function getAlienById(id: string): AlienCreatureDef | undefined {
  return ALIEN_BY_ID.get(id);
}

export function getAlienByMapId(mapId: MapId): AlienCreatureDef | undefined {
  return ALIEN_BY_MAP_ID.get(mapId);
}

export function getLocalizedAlien(creature: AlienCreatureDef, lang: AppLang) {
  return {
    name: lang === 'en' ? creature.nameEn : creature.nameRu,
    habitat: lang === 'en' ? creature.habitatEn : creature.habitatRu,
    lore: lang === 'en' ? creature.loreEn : creature.loreRu,
    trait: lang === 'en' ? creature.traitEn : creature.traitRu,
    unlockHint: lang === 'en' ? creature.unlockHintEn : creature.unlockHintRu,
  };
}

/** Purely cosmetic collection milestones — NEVER gate gameplay or give P2W stats! */
export const ATLAS_MILESTONES: AtlasCosmeticMilestone[] = [
  {
    id: 'cosmetic_livery_pelageya',
    kind: 'livery',
    titleRu: 'Окраска «Био-Океан Пелагеи»',
    titleEn: 'Livery: Pelageya Bio-Ocean',
    descRu: 'Косметическая переливающаяся бирюзовая окраска корпуса самолёта.',
    descEn: 'Cosmetic iridescent turquoise hull finish for your aircraft.',
    requirementTextRu: 'Открой 5 существ в Атласе',
    requirementTextEn: 'Unlock 5 creatures in the Atlas',
    accentCss: '#34d399',
    previewHex: 0x10b981,
    checkUnlocked: (set) => set.size >= 5,
  },
  {
    id: 'cosmetic_trail_frontier',
    kind: 'trail',
    titleRu: 'След «Ионный Фронтир»',
    titleEn: 'Trail: Frontier Ion Wake',
    descRu: 'Яркий небесно-голубой след крыльев и двигателей в полёте.',
    descEn: 'Radiant cyan-blue wingtip and engine contrail effect.',
    requirementTextRu: 'Открой 10 существ Главы I',
    requirementTextEn: 'Unlock 10 Chapter I creatures',
    accentCss: '#38bdf8',
    previewHex: 0x38bdf8,
    checkUnlocked: (set) =>
      ALIEN_CREATURES.filter((c) => c.chapter === 1 && set.has(c.id)).length >= 10,
  },
  {
    id: 'cosmetic_emblem_hunter',
    kind: 'emblem',
    titleRu: 'Эмблема «Охотник за грузом»',
    titleEn: 'Emblem: Cargo Ace Crest',
    descRu: 'Особая голографическая эмблема пилота в ангаре.',
    descEn: 'Holographic ace pilot crest displayed in your hangar.',
    requirementTextRu: 'Открой 20 существ в Атласе',
    requirementTextEn: 'Unlock 20 creatures in the Atlas',
    accentCss: '#f59e0b',
    previewHex: 0xf59e0b,
    checkUnlocked: (set) => set.size >= 20,
  },
  {
    id: 'cosmetic_trail_rift',
    kind: 'trail',
    titleRu: 'След «Фиолетовый Разлом»',
    titleEn: 'Trail: Violet Rift Plasma',
    descRu: 'Анимированный фиолетовый след двигателей из сектора Разлома.',
    descEn: 'Violet plasma thruster trail inspired by The Rift anomalies.',
    requirementTextRu: 'Открой 5 эпических существ',
    requirementTextEn: 'Unlock 5 Epic creatures',
    accentCss: '#c084fc',
    previewHex: 0xc084fc,
    checkUnlocked: (set) =>
      ALIEN_CREATURES.filter((c) => c.rarity === 'epic' && set.has(c.id)).length >= 5,
  },
  {
    id: 'cosmetic_livery_sovereign',
    kind: 'livery',
    titleRu: 'Окраска «Золотой Атлас»',
    titleEn: 'Livery: Sovereign Gold',
    descRu: 'Косметическая золотая голографическая отделка для коллекционеров.',
    descEn: 'Cosmetic holographic gold finish for master Atlas explorers.',
    requirementTextRu: 'Открой 3 легендарных существа',
    requirementTextEn: 'Unlock 3 Legendary creatures',
    accentCss: '#facc15',
    previewHex: 0xfacc15,
    checkUnlocked: (set) =>
      ALIEN_CREATURES.filter((c) => c.rarity === 'legendary' && set.has(c.id)).length >= 3,
  },
];

const portraitCache = new Map<string, string>();

/**
 * Generates an original, crisp SVG holographic illustration data URI for each of the 50
 * alien creatures using deterministic creature anatomy, color palette, starfield, and
 * glowing bio-markings. Works offline with zero external network dependencies.
 */
export function getAlienPortraitDataUri(creature: AlienCreatureDef): string {
  const cached = portraitCache.get(creature.id);
  if (cached) return cached;

  const seed = creature.number * 73 + 17;
  const p = creature.primaryColor;
  const s = creature.secondaryColor;
  const g = creature.glowColor;
  const bg = creature.bgDark;
  const stars = Array.from({ length: 12 }, (_, i) => {
    const sx = ((seed * (i + 3) * 19) % 184) + 8;
    const sy = ((seed * (i + 5) * 29) % 136) + 8;
    const r = (i % 3 === 0 ? 1.7 : 1.0).toFixed(1);
    const op = (0.35 + ((i * 17) % 55) / 100).toFixed(2);
    return `<circle cx="${sx}" cy="${sy}" r="${r}" fill="${i % 2 === 0 ? '#ffffff' : s}" opacity="${op}"/>`;
  }).join('');

  const ringCount = creature.rarity === 'legendary' ? 3 : creature.rarity === 'epic' ? 2 : 1;
  const rings = Array.from({ length: ringCount }, (_, i) => {
    const rr = 48 + i * 13;
    const dash = i % 2 === 0 ? 'stroke-dasharray="5 5"' : 'stroke-dasharray="2 7"';
    return `<circle cx="100" cy="78" r="${rr}" fill="none" stroke="${i === 0 ? g : s}" stroke-opacity="${(
      0.34 -
      i * 0.08
    ).toFixed(2)}" stroke-width="1.2" ${dash}/>`;
  }).join('');

  let bodySvg = '';
  switch (creature.archetype) {
    case 'manta':
      bodySvg = `
        <path d="M100 30 C122 46 154 62 174 84 C146 84 128 92 108 106 L104 138 L100 118 L96 138 L92 106 C72 92 54 84 26 84 C46 62 78 46 100 30 Z" fill="url(#bodyGrad)" stroke="${s}" stroke-width="1.6"/>
        <path d="M100 42 C114 55 135 68 152 79 C126 79 112 86 100 96 C88 86 74 79 48 79 C65 68 86 55 100 42 Z" fill="${s}" fill-opacity="0.28"/>
        <circle cx="88" cy="64" r="3.2" fill="#fff"/>
        <circle cx="112" cy="64" r="3.2" fill="#fff"/>
        <circle cx="100" cy="78" r="5" fill="${g}" opacity="0.85"/>`;
      break;
    case 'jelly':
      bodySvg = `
        <path d="M56 76 C56 42 144 42 144 76 C134 86 66 86 56 76 Z" fill="url(#bodyGrad)" stroke="${s}" stroke-width="1.8"/>
        <path d="M68 70 C74 52 126 52 132 70" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="2"/>
        <path d="M70 82 Q62 108 72 134 M84 84 Q92 112 82 140 M100 84 Q100 116 100 144 M116 84 Q108 112 118 140 M130 82 Q138 108 128 134" fill="none" stroke="${s}" stroke-width="2.4" stroke-linecap="round" opacity="0.9"/>
        <circle cx="88" cy="64" r="3.4" fill="#fff"/><circle cx="112" cy="64" r="3.4" fill="#fff"/>`;
      break;
    case 'scarab':
      bodySvg = `
        <path d="M68 52 L50 36 M132 52 L150 36 M62 78 L36 74 M138 78 L164 74 M66 102 L42 116 M134 102 L158 116" stroke="${s}" stroke-width="2.6" stroke-linecap="round"/>
        <ellipse cx="100" cy="82" rx="34" ry="44" fill="url(#bodyGrad)" stroke="${s}" stroke-width="2"/>
        <path d="M100 38 L100 126 M72 68 L128 68 M70 96 L130 96" stroke="${bg}" stroke-width="2.2" opacity="0.65"/>
        <polygon points="100,24 112,44 88,44" fill="${s}"/>
        <circle cx="88" cy="54" r="3.4" fill="#fff"/><circle cx="112" cy="54" r="3.4" fill="#fff"/>`;
      break;
    case 'serpent':
      bodySvg = `
        <path d="M44 126 C36 96 70 94 98 84 C128 74 152 60 132 40 C114 24 84 34 78 52 C74 64 96 72 116 96 C132 114 148 122 158 114" fill="none" stroke="url(#bodyGrad)" stroke-width="14" stroke-linecap="round"/>
        <path d="M44 126 C36 96 70 94 98 84 C128 74 152 60 132 40 C114 24 84 34 78 52" fill="none" stroke="${s}" stroke-width="2.2" stroke-dasharray="4 6"/>
        <polygon points="122,30 144,36 128,48" fill="${s}"/>
        <circle cx="129" cy="39" r="3" fill="#fff"/>`;
      break;
    case 'moth':
      bodySvg = `
        <path d="M98 74 C76 34 32 34 26 68 C22 92 56 102 96 90 Z" fill="url(#bodyGrad)" stroke="${s}" stroke-width="1.6"/>
        <path d="M102 74 C124 34 168 34 174 68 C178 92 144 102 104 90 Z" fill="url(#bodyGrad)" stroke="${s}" stroke-width="1.6"/>
        <path d="M96 86 C74 96 54 114 66 130 C78 140 94 118 98 98 Z" fill="${p}" opacity="0.82" stroke="${s}" stroke-width="1.2"/>
        <path d="M104 86 C126 96 146 114 134 130 C122 140 106 118 102 98 Z" fill="${p}" opacity="0.82" stroke="${s}" stroke-width="1.2"/>
        <ellipse cx="100" cy="84" rx="7" ry="26" fill="${s}"/>
        <circle cx="56" cy="68" r="7" fill="${bg}" stroke="${s}" stroke-width="2"/><circle cx="144" cy="68" r="7" fill="${bg}" stroke="${s}" stroke-width="2"/>
        <path d="M96 58 Q84 38 74 42 M104 58 Q116 38 126 42" fill="none" stroke="${s}" stroke-width="2"/>`;
      break;
    case 'leviathan':
      bodySvg = `
        <path d="M26 88 C52 44 114 34 168 58 C152 74 148 92 172 110 C124 126 62 116 26 88 Z" fill="url(#bodyGrad)" stroke="${s}" stroke-width="1.8"/>
        <path d="M68 62 L92 40 L108 58 M112 58 L134 42 L144 60" fill="none" stroke="${s}" stroke-width="2.4" stroke-linejoin="round"/>
        <circle cx="56" cy="80" r="4.2" fill="#fff"/>
        <circle cx="84" cy="78" r="2.6" fill="${s}"/><circle cx="104" cy="78" r="2.6" fill="${s}"/><circle cx="124" cy="78" r="2.6" fill="${s}"/>
        <path d="M40 92 Q96 106 150 92" fill="none" stroke="${s}" stroke-opacity="0.7" stroke-width="2"/>`;
      break;
    case 'cephalopod':
      bodySvg = `
        <path d="M72 78 C66 36 134 36 128 78 C120 92 80 92 72 78 Z" fill="url(#bodyGrad)" stroke="${s}" stroke-width="1.8"/>
        <path d="M76 88 C52 104 42 126 58 138 M88 90 C78 114 74 134 86 142 M100 92 L100 144 M112 90 C122 114 126 134 114 142 M124 88 C148 104 158 126 142 138" fill="none" stroke="${p}" stroke-width="4" stroke-linecap="round"/>
        <circle cx="87" cy="68" r="5" fill="#fff"/><circle cx="113" cy="68" r="5" fill="#fff"/>
        <circle cx="87" cy="68" r="2.2" fill="${bg}"/><circle cx="113" cy="68" r="2.2" fill="${bg}"/>`;
      break;
    case 'crystal_stag':
      bodySvg = `
        <path d="M84 58 L64 28 M72 40 L52 38 M116 58 L136 28 M128 40 L148 38" stroke="${s}" stroke-width="3" stroke-linecap="round"/>
        <polygon points="100,42 124,72 114,126 100,140 86,126 76,72" fill="url(#bodyGrad)" stroke="${s}" stroke-width="1.8"/>
        <polygon points="100,56 112,76 100,114 88,76" fill="${s}" fill-opacity="0.35"/>
        <circle cx="90" cy="72" r="3.4" fill="#fff"/><circle cx="110" cy="72" r="3.4" fill="#fff"/>`;
      break;
    case 'phoenix':
      bodySvg = `
        <path d="M100 32 L116 66 L172 48 L136 86 L166 114 L112 104 L100 142 L88 104 L34 114 L64 86 L28 48 L84 66 Z" fill="url(#bodyGrad)" stroke="${s}" stroke-width="1.6" stroke-linejoin="round"/>
        <polygon points="100,48 112,78 100,114 88,78" fill="#fff" fill-opacity="0.38"/>
        <circle cx="93" cy="66" r="2.8" fill="#fff"/><circle cx="107" cy="66" r="2.8" fill="#fff"/>`;
      break;
    case 'sentinel':
      bodySvg = `
        <polygon points="100,22 146,56 132,126 100,142 68,126 54,56" fill="url(#bodyGrad)" stroke="${s}" stroke-width="2"/>
        <polygon points="100,42 126,78 100,116 74,78" fill="${bg}" stroke="${s}" stroke-width="2"/>
        <circle cx="100" cy="78" r="14" fill="${g}"/>
        <circle cx="100" cy="78" r="6" fill="#ffffff"/>
        <path d="M32 78 L54 78 M146 78 L168 78" stroke="${s}" stroke-width="3" stroke-linecap="round"/>`;
      break;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 160" width="200" height="160">
    <defs>
      <radialGradient id="bgGrad" cx="50%" cy="46%" r="68%">
        <stop offset="0%" stop-color="${g}" stop-opacity="0.38"/>
        <stop offset="58%" stop-color="${bg}" stop-opacity="0.96"/>
        <stop offset="100%" stop-color="#06080f" stop-opacity="1"/>
      </radialGradient>
      <linearGradient id="bodyGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${s}"/>
        <stop offset="52%" stop-color="${p}"/>
        <stop offset="100%" stop-color="${g}"/>
      </linearGradient>
    </defs>
    <rect width="200" height="160" fill="url(#bgGrad)"/>
    ${stars}
    ${rings}
    ${bodySvg}
  </svg>`;

  const uri = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
  portraitCache.set(creature.id, uri);
  return uri;
}
