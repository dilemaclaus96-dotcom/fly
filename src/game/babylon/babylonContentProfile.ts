import type { MapId, PlaneId } from '../airCatalog';

export interface MapLightingProfile {
  spaceExposure: number;
  spaceContrast: number;
  planetExposure: number;
  planetContrast: number;
  environmentExposure: number;
  environmentContrast: number;
  courseExposure: number;
  courseContrast: number;
  sunScale: number;
  fillScale: number;
  rimScale: number;
  planetKeyScale: number;
  planetFillScale: number;
  planetRimScale: number;
  cameraFov: number;
}

export interface MapWorldProfile {
  worldType: string;
  signature: string;
  lighting?: MapLightingProfile;
}

export interface AircraftRoleProfile {
  classLabel: string;
  progression: string;
  designNote: string;
}

export const MAP_WORLD_PROFILES: Record<MapId, MapWorldProfile> = {
  canyon: { worldType: 'Базальтовые острова', signature: 'Парящие плато, минеральные клинки и разломы люмена' },
  emerald_bay: { worldType: 'Вулканическая луна', signature: 'Обсидиановые кальдеры и раскалённые плазменные жерла' },
  alpine: { worldType: 'Орбитальная верфь', signature: 'Сухие доки, краны и подвесные сборочные платформы' },
  glacier: { worldType: 'Криокристаллическая луна', signature: 'Ледяные иглы, прозрачные разломы и вертикальные шторы сияния' },
  sunset_city: { worldType: 'Биолюминесцентная экосфера', signature: 'Споровые кроны, живые корни и светящиеся водопады' },
  sahara: { worldType: 'Эрозионная пустыня', signature: 'Ветровые дюны, красные плато и каменные монолиты' },
  neon_city: { worldType: 'Вертикальный мегаполис', signature: 'Стеклянные башни, воздушные мосты и световые коридоры' },
  storm_sea: { worldType: 'Подлёдный океан', signature: 'Ледяной свод, гидротермальные источники и бездны' },
  volcano: { worldType: 'Астероидный рудный пояс', signature: 'Расколотые глыбы, шахтные платформы и плавильные узлы' },
  stratosphere: { worldType: 'Врата Гелиоса', signature: 'Солнечные коллекторы и многослойные орбитальные врата' },
  red_mesa_rally: { worldType: 'Обсидиановый разлом', signature: 'Чёрное стекло и фиолетовые тектонические трещины' },
  iron_fortress: { worldType: 'Железная крепость в шторме газового гиганта', signature: 'Бронированные бастионы, разнесённые щиты и индукционные молниевые башни' },
  pine_avalanche: {
    worldType: 'Титановая цитадель',
    signature: 'Бастионы, бронещиты, сдвоенные роторные лопасти и внутренние боевые пролёты',
    lighting: {
      spaceExposure: 1.05, spaceContrast: 1.11, planetExposure: 1.02, planetContrast: 1.16,
      environmentExposure: 1.08, environmentContrast: 1.14, courseExposure: 1.12, courseContrast: 1.16,
      sunScale: 1.02, fillScale: 1.04, rimScale: 1.08, planetKeyScale: 1.04, planetFillScale: 1.03, planetRimScale: 1.06,
      cameraFov: 0.79,
    },
  },
  aurora_drift: {
    worldType: 'Призматическая пустыня',
    signature: 'Многогранные призмы, разделённые световые спектры и зеркальные каньоны',
    lighting: {
      spaceExposure: 1.12, spaceContrast: 1.08, planetExposure: 1.04, planetContrast: 1.13,
      environmentExposure: 1.1, environmentContrast: 1.12, courseExposure: 1.15, courseContrast: 1.15,
      sunScale: 1.08, fillScale: 1.02, rimScale: 1.14, planetKeyScale: 1.08, planetFillScale: 1.05, planetRimScale: 1.1,
      cameraFov: 0.84,
    },
  },
  crimson_pagoda: { worldType: 'Багровый небесный храм', signature: 'Разнесённые террасы, многоярусные красные крыши и золотые фонари' },
  mirage_dunes: {
    worldType: 'Кольцевая станция Веспер',
    signature: 'Бронекорпус орбитальной станции, разнесённые радиальные спицы и ремонтные доки',
    lighting: {
      spaceExposure: 1.07, spaceContrast: 1.12, planetExposure: 1.0, planetContrast: 1.16,
      environmentExposure: 1.04, environmentContrast: 1.16, courseExposure: 1.13, courseContrast: 1.18,
      sunScale: 0.98, fillScale: 1.08, rimScale: 1.12, planetKeyScale: 0.98, planetFillScale: 1.06, planetRimScale: 1.08,
      cameraFov: 0.81,
    },
  },
  cyber_grid: { worldType: 'Мицелиевые пещеры', signature: 'Грибные кроны, споровые облака и ветвящиеся корневые колонны' },
  maelstrom_dive: {
    worldType: 'Шрам Новой',
    signature: 'Разрушенные модули, рваные солнечные паруса и раскалённые фрагменты вспышки',
    lighting: {
      spaceExposure: 1.1, spaceContrast: 1.08, planetExposure: 1.0, planetContrast: 1.13,
      environmentExposure: 1.05, environmentContrast: 1.1, courseExposure: 1.1, courseContrast: 1.14,
      sunScale: 1.1, fillScale: 0.98, rimScale: 1.12, planetKeyScale: 1.08, planetFillScale: 0.96, planetRimScale: 1.14,
      cameraFov: 0.86,
    },
  },
  magma_ridge: {
    worldType: 'Базар затмения',
    signature: 'Подвесные торговые платформы, ступенчатые павильоны и лавовые каналы',
    lighting: {
      spaceExposure: 1.08, spaceContrast: 1.1, planetExposure: 1.02, planetContrast: 1.17,
      environmentExposure: 1.12, environmentContrast: 1.14, courseExposure: 1.15, courseContrast: 1.17,
      sunScale: 1.12, fillScale: 1.03, rimScale: 1.06, planetKeyScale: 1.1, planetFillScale: 1.02, planetRimScale: 1.08,
      cameraFov: 0.82,
    },
  },
  solar_ring: {
    worldType: 'Горизонт событий',
    signature: 'Чёрная дыра, аккреционный диск и разнесённые линзирующие обломки света',
    lighting: {
      spaceExposure: 1.1, spaceContrast: 1.1, planetExposure: 0.98, planetContrast: 1.16,
      environmentExposure: 1.1, environmentContrast: 1.12, courseExposure: 1.18, courseContrast: 1.2,
      sunScale: 0.92, fillScale: 1.12, rimScale: 1.18, planetKeyScale: 0.92, planetFillScale: 1.1, planetRimScale: 1.16,
      cameraFov: 0.88,
    },
  },
  obsidian_canyon: { worldType: 'Обсидиановый каньон', signature: 'Чёрные стеклянные утёсы, фиолетовые разломы и плавающие минеральные клинки' },
  bunker_gauntlet: {
    worldType: 'Массив Хроноса',
    signature: 'Сегментированные зубчатые плоскости, синхронные приводные валы и хроноплатформы',
    lighting: {
      spaceExposure: 1.04, spaceContrast: 1.14, planetExposure: 1.0, planetContrast: 1.16,
      environmentExposure: 1.05, environmentContrast: 1.17, courseExposure: 1.1, courseContrast: 1.2,
      sunScale: 0.96, fillScale: 1.06, rimScale: 1.12, planetKeyScale: 0.95, planetFillScale: 1.08, planetRimScale: 1.1,
      cameraFov: 0.8,
    },
  },
  thunder_peaks: {
    worldType: 'Призрачная туманность',
    signature: 'Полупрозрачные обломки, триангуляция навигационных маяков и призрачные корпуса',
    lighting: {
      spaceExposure: 1.14, spaceContrast: 1.06, planetExposure: 1.02, planetContrast: 1.12,
      environmentExposure: 1.08, environmentContrast: 1.08, courseExposure: 1.12, courseContrast: 1.12,
      sunScale: 0.94, fillScale: 1.1, rimScale: 1.2, planetKeyScale: 0.92, planetFillScale: 1.1, planetRimScale: 1.18,
      cameraFov: 0.9,
    },
  },
  frostbite_chasm: { worldType: 'Кладбище левиафанов', signature: 'Окаменевшие рёбра древних космических существ' },
  amber_metropolis: { worldType: 'Солнечная печь', signature: 'Близкая звезда, корона и экранированные коллекторы' },
  sirocco_sprint: { worldType: 'Изломанное измерение', signature: 'Разделённые платформы, разрывы и фазовые ворота' },
  midnight_overdrive: { worldType: 'Ковчег Древних', signature: 'Материнский корабль, ангары и внешний бронекорпус' },
  kraken_trench: { worldType: 'Проход Магнетара', signature: 'Магнитные катушки, линии поля и заряженные обломки' },
  inferno_core: { worldType: 'Безмолвная сингулярность', signature: 'Чёрное ядро, лавовые потоки и гравитационно искривлённый свет' },
  zenith_orbit: { worldType: 'Галактическая корона', signature: 'Семь орбитальных шпилей и многослойное коронное кольцо' },
};

export const AIRCRAFT_ROLE_PROFILES: Record<PlaneId, AircraftRoleProfile> = {
  strizh_1: { classLabel: 'Лёгкий разведчик', progression: '01 · Стартовый класс', designNote: 'Узкий одномоторный корпус и простые управляющие поверхности' },
  korsar_2: { classLabel: 'Двухмоторный рейдер', progression: '02 · Стартовый класс', designNote: 'Шире, тяжелее, два двигателя и разнесённые хвостовые балки' },
  typhoon_s: { classLabel: 'Плазменный истребитель', progression: '03 · Боевой класс', designNote: 'Стреловидное крыло, два двигателя и первые активные закрылки' },
  yastreb_m: { classLabel: 'Высотный перехватчик', progression: '04 · Продвинутый класс', designNote: 'Дельта-крыло, передние рули и развитый хвост' },
  valkyrie_gt: { classLabel: 'Экспериментальный крылатый', progression: '05 · Экспериментальный класс', designNote: 'Обратная стреловидность и расширенные аэродинамические поверхности' },
  buran_9: { classLabel: 'Тяжёлый штурмовик', progression: '06 · Тяжёлый класс', designNote: 'Четыре двигателя, увеличенная броня и усиленное крыло' },
  phantom_x: { classLabel: 'Стелс-перехватчик', progression: '07 · Элитный класс', designNote: 'Ромбовидная малозаметная форма, датчики и скрытые воздухозаборники' },
  mirage_v: { classLabel: 'Гиперзвуковой клинок', progression: '08 · Элитный класс', designNote: 'Длинный сверхзвуковой корпус, игольчатое крыло и форсажные каналы' },
  thunder_s: { classLabel: 'Тяжёлый стелс-бомбардировщик', progression: '09 · Флагманский класс', designNote: 'Широкое крыло, разнесённые двигатели, сенсоры и усиленные силовые узлы' },
  sokol_x_gold: { classLabel: 'Гиперджет галактического класса', progression: '10 · Абсолютный флагман', designNote: 'Самая сложная конфигурация, векторная тяга, плазменные кромки и расширенный сенсорный комплекс' },
};
