import type { MapId, PlaneId } from '../airCatalog';

export interface MapWorldProfile {
  worldType: string;
  signature: string;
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
  pine_avalanche: { worldType: 'Титановая цитадель', signature: 'Бастионы, бронещиты и внутренние боевые пролёты' },
  aurora_drift: { worldType: 'Призматическая пустыня', signature: 'Кристаллические поля и мосты-преломители' },
  crimson_pagoda: { worldType: 'Багровый небесный храм', signature: 'Разнесённые террасы, многоярусные красные крыши и золотые фонари' },
  mirage_dunes: { worldType: 'Кольцевая станция Веспер', signature: 'Гигантское вращающееся кольцо и радиальные спицы' },
  cyber_grid: { worldType: 'Мицелиевые пещеры', signature: 'Грибные кроны, споровые облака и ветвящиеся корневые колонны' },
  maelstrom_dive: { worldType: 'Шрам Новой', signature: 'Разрушенная луна, обломки корпуса и разорванные солнечные паруса' },
  magma_ridge: { worldType: 'Базар затмения', signature: 'Парящие торговые террасы и каналы жидкой лавы' },
  solar_ring: { worldType: 'Горизонт событий', signature: 'Чёрная дыра, аккреционный диск и фотонное кольцо' },
  obsidian_canyon: { worldType: 'Обсидиановый каньон', signature: 'Чёрные стеклянные утёсы, фиолетовые разломы и плавающие минеральные клинки' },
  bunker_gauntlet: { worldType: 'Массив Хроноса', signature: 'Синхронные шестерни, зубчатые платформы и кольцевые проходы' },
  thunder_peaks: { worldType: 'Призрачная туманность', signature: 'Полупрозрачные облака и силуэты заброшенных кораблей' },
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
