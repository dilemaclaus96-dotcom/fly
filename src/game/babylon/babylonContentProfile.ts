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
