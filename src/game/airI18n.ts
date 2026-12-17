import type { FlysPackDef, MapDef, MapId, PlaneDef, PlaneId } from './airCatalog';

export type AppLang = 'ru' | 'en';

export function detectDefaultLang(): AppLang {
  return 'en';
}

export function getNumberLocale(lang: AppLang): string {
  return lang === 'en' ? 'en-US' : 'ru-RU';
}

const EN_PLANES: Record<PlaneId, { name: string; modelCode: string; tierLabel: string }> = {
  strizh_1: { name: 'Swift', modelCode: 'YAK-3R', tierLabel: 'Prop Interceptor' },
  korsar_2: { name: 'Corsair', modelCode: 'P-38M', tierLabel: 'Twin-Prop Attacker' },
  typhoon_s: { name: 'Typhoon', modelCode: 'SU-35S', tierLabel: 'Jet Fighter' },
  yastreb_m: { name: 'Hawk', modelCode: 'MIG-31', tierLabel: 'High-Altitude Interceptor' },
  valkyrie_gt: { name: 'Valkyrie', modelCode: 'SU-47', tierLabel: 'Forward-Swept Wing' },
  buran_9: { name: 'Buran', modelCode: 'F-15EX', tierLabel: 'Strike Fighter' },
  phantom_x: { name: 'Phantom', modelCode: 'F-22X', tierLabel: '5th-Gen Stealth' },
  mirage_v: { name: 'Mirage', modelCode: 'M-2000V', tierLabel: 'Supersonic Blade' },
  thunder_s: { name: 'Striker', modelCode: 'YF-23X', tierLabel: 'Heavy Stealth Interceptor' },
  sokol_x_gold: { name: 'Falcon Gold', modelCode: 'X-99 GOLD', tierLabel: '6th-Gen Hyperjet' },
};

const EN_MAPS: Record<
  MapId,
  {
    name: string;
    difficultyLabel: string;
    regionTag: string;
    description: string;
    durationLabel: string;
  }
> = {
  canyon: {
    name: 'Solar Canyon',
    difficultyLabel: 'Rookie',
    regionTag: 'Canyon · Rockfalls',
    description: 'Dry red canyon with stone arches, rock tunnels, and falling boulders overhead.',
    durationLabel: '~45 sec',
  },
  emerald_bay: {
    name: 'Military Base',
    difficultyLabel: 'Easy',
    regionTag: 'Hangars · AA Alert',
    description: 'Massive airbase: fly straight through giant hangars, explosions, and AA rocket launches.',
    durationLabel: '~47 sec',
  },
  alpine: {
    name: 'Alpine Pass',
    difficultyLabel: 'Standard',
    regionTag: 'Peaks · Crosswinds',
    description: 'Towering snow peaks, mountain lakes, storm gusts, and high-altitude pass rings.',
    durationLabel: '~48 sec',
  },
  glacier: {
    name: 'Arctic Aurora',
    difficultyLabel: 'Skilled',
    regionTag: 'Ice Canyon · Lasers',
    description: 'Sheer ice walls reaching the sky, polar aurora lights, and crystal aurora rings.',
    durationLabel: '~50 sec',
  },
  sunset_city: {
    name: 'Sunset Metropolis',
    difficultyLabel: 'Medium',
    regionTag: 'East · Solar Glare',
    description: 'Eastern metropolis at dusk: pagodas, carved circular moon gates, and blinding sun.',
    durationLabel: '~52 sec',
  },
  sahara: {
    name: 'Sahara Winds',
    difficultyLabel: 'Challenging',
    regionTag: 'Sky · Solar Rings',
    description: 'Sunlit Sahara dunes below, floating bronze sky rings, and high-altitude solar arches.',
    durationLabel: '~54 sec',
  },
  neon_city: {
    name: 'Night Neon City',
    difficultyLabel: 'Hard',
    regionTag: 'Neon · Patrol Drones',
    description: 'Futuristic neon barriers and patrol drones flashing restricted-zone beacons.',
    durationLabel: '~55 sec',
  },
  storm_sea: {
    name: 'Storm Zeppelins',
    difficultyLabel: 'Tough',
    regionTag: 'Sea · Hydro-Tunnel',
    description: 'Stormy ocean, a dive into an underwater tunnel, and a sharp climb before the bulkhead.',
    durationLabel: '~57 sec',
  },
  volcano: {
    name: 'Ashen Stratosphere',
    difficultyLabel: 'Elite',
    regionTag: 'Volcanoes · Caldera',
    description: 'Erupting volcanoes and molten magma caldera rings: touching active lava instantly destroys your jet.',
    durationLabel: '~58 sec',
  },
  stratosphere: {
    name: 'Orbital Station',
    difficultyLabel: 'Extreme',
    regionTag: 'Space · Satellites',
    description: 'Earth orbit with gold solar satellites and clean titanium docking rings without debris clutter.',
    durationLabel: '~60 sec',
  },
};

const EN_PACKS: Record<
  string,
  { badge?: string; title: string; subtitle: string; adLabel: string }
> = {
  flys_starter: {
    badge: 'QUICK START',
    title: 'Ace Crate',
    subtitle: 'Bonus Flys + missiles for a short video — jumpstart your Typhoon jet.',
    adLabel: 'Video Bonus',
  },
  flys_900: {
    title: 'Combat Ration',
    subtitle: 'Boost hull armor and top up your Flys reserve.',
    adLabel: 'Video Bonus',
  },
  flys_3500: {
    badge: 'POPULAR',
    title: 'Wing Arsenal',
    subtitle: 'Speeds up unlocking jet fighters and missile loadouts.',
    adLabel: 'Video Bonus',
  },
  flys_9500: {
    badge: 'STEALTH TIER',
    title: 'Elite Air-Drop',
    subtitle: 'Large Flys & missile shipment for Phantom, Mirage, and max armor.',
    adLabel: 'Video Bonus',
  },
  flys_18000: {
    badge: 'MAX DROP',
    title: 'Flagship Cargo',
    subtitle: 'Maximum video bonus toward unlocking the flagship Falcon Gold.',
    adLabel: 'Video Bonus',
  },
};

export function getLocalizedPlane(
  plane: PlaneDef,
  lang: AppLang
): { name: string; modelCode: string; tierLabel: string } {
  if (lang === 'en') {
    return EN_PLANES[plane.id] ?? { name: plane.name, modelCode: plane.modelCode, tierLabel: plane.tierLabel };
  }
  return { name: plane.name, modelCode: plane.modelCode, tierLabel: plane.tierLabel };
}

export function getLocalizedMap(
  map: MapDef,
  lang: AppLang
): {
  name: string;
  difficultyLabel: string;
  regionTag: string;
  description: string;
  durationLabel: string;
} {
  if (lang === 'en') {
    return (
      EN_MAPS[map.id] ?? {
        name: map.name,
        difficultyLabel: map.difficultyLabel,
        regionTag: map.regionTag,
        description: map.description,
        durationLabel: map.durationLabel,
      }
    );
  }
  return {
    name: map.name,
    difficultyLabel: map.difficultyLabel,
    regionTag: map.regionTag,
    description: map.description,
    durationLabel: map.durationLabel,
  };
}

export function getLocalizedPack(
  pack: FlysPackDef,
  lang: AppLang
): { badge?: string; title: string; subtitle: string; adLabel: string } {
  if (lang === 'en') {
    return (
      EN_PACKS[pack.id] ?? {
        badge: pack.badge,
        title: pack.title,
        subtitle: pack.subtitle,
        adLabel: pack.adLabel,
      }
    );
  }
  return {
    badge: pack.badge,
    title: pack.title,
    subtitle: pack.subtitle,
    adLabel: pack.adLabel,
  };
}

export function getLocalizedRivalCallsigns(lang: AppLang): string[] {
  return lang === 'en'
    ? ['Eagle', 'Storm', 'Cobra', 'Vortex', 'Bolt']
    : ['Беркут', 'Шторм', 'Кобра', 'Вихрь', 'Молния'];
}

export function getUiStrings(lang: AppLang) {
  if (lang === 'en') {
    return {
      pageTitle: 'Sky Afterburner 3D — Jet Air Racing',
      webglUnavailableTitle: '3D renderer temporarily unavailable',
      webglUnavailableFallback: 'WebGL is not available in this browser',
      // Hangar steps
      stepsAria: 'Flight preparation steps',
      stepPlanes: 'Aircraft',
      stepMaps: 'Track',
      stepTuning: 'Tuning',
      // Hangar Settings
      settings: 'Settings',
      language: 'Language',
      sound: 'Sound',
      soundOn: 'ON',
      soundOff: 'OFF',
      adBonuses: 'Ad Bonuses',
      // Step 2: Maps
      selectTrackTitle: 'Track Selection',
      allTracksFreeBadge: 'ALL 10 TRACKS FREE',
      levelShort: 'Lv.',
      freeBadge: 'FREE',
      firstPlaceShort: '1st +',
      firstPlaceReward: '1st place reward: +',
      backPlanes: 'Aircraft',
      nextTuning: 'Next: Tuning',
      // Step 1: Planes
      speedLabel: 'Speed',
      armorLabel: 'Armor',
      handlingLabel: 'Handling',
      noMissiles: 'None',
      pcsUnit: 'pcs',
      nextMaps: 'Next: Track',
      buyBtn: 'Unlock',
      speedUnit: 'km/h',
      salvoTwinTitle: (cap: number) => `Twin salvo ×2 (${cap} missiles onboard)`,
      salvoSingleTitle: (cap: number) => `Single launch ×1 (${cap} missiles onboard)`,
      noMissilesTitle: 'Missiles are unavailable on this model',
      // Step 3: Tuning
      backMaps: 'Tracks',
      flyBtn: 'FLY',
      hullArmorTitle: 'Hull Armor',
      armorUnits: (val: number) => `${val} pts`,
      armorDesc: 'Absorbs 78% of damage from missiles, AA fire & obstacles',
      maxBadge: 'MAX',
      missileReserveTitle: 'Missile Stock',
      missileReserveSubtitle: (cap: number, salvo: number, capLimited: boolean) =>
        `Pod capacity: ${cap} · Salvo ×${salvo}${capLimited ? ' · Up to 10 from 4th «Hawk»' : ''}`,
      fullBadge: 'FULL',
      maxLabel: 'MAX',
      missilesLockedTitle: 'Missiles unavailable',
      missilesLockedDesc: 'Unlocks from 3rd jet «Typhoon»; stock up to 10 from 4th «Hawk»',
      // Toasts
      notEnoughFlys: 'Not enough Flys',
      getFlysInBonuses: 'earn Flys in «Ad Bonuses»!',
      planeUnlockedToast: (name: string) => `Unlocked «${name}»! Ready for takeoff.`,
      mapUnlockedToast: (name: string) => `Selected track «${name}»!`,
      missilesBoughtToast: 'Missiles delivered to hangar (+2)!',
      armorUpgradedToast: 'Aircraft armor reinforced!',
      adInterrupted: 'Ad playback was interrupted',
      adUnavailableRetry: 'Ads are currently unavailable — try again later or disable ad blocker',
      adUnavailableShort: 'Ads temporarily unavailable',
      adPackCreditedToast: (amt: string) => `Credited +${amt} Flys for watching video!`,
      bonusCreditedToast: 'Bonus credited!',
      rewardDoubledToast: (amt: string) => `Reward doubled: +${amt} Flys!`,
      // HangarDrawer (Ad Bonuses)
      drawerEyebrow: 'No Purchases · Video Rewards',
      drawerTitleLeft: 'FLYS',
      drawerTitleGold: 'BONUSES',
      drawerCloseAria: 'Close bonuses',
      drawerInfoBanner:
        'No in-app purchases: collect Flys coins mid-flight or claim supply drops by watching a short video ad.',
      bonusMissilesText: (n: number) => `+${n} missiles`,
      adLoading: 'Loading...',
      watchAd: 'Watch Ad',
      // HUD
      hpLabel: 'HP',
      armorHudLabel: 'Armor',
      distLabel: 'DIST',
      kmUnit: 'km',
      mUnit: 'm',
      directHit: 'DIRECT HIT',
      incomingMissileHud: 'MISSILE INBOUND · ROLL [Q]',
      camThirdAria: 'Switch to 3rd-person view',
      camCockpitAria: 'Switch to cockpit view',
      lockLabel: 'LOCK',
      targetLabel: 'TARGET',
      fireMissileAria: 'Fire missile',
      boostAria: 'Afterburner',
      pauseAria: 'Pause',
      // Pause & Result modal
      pauseHeader: 'Paused',
      pauseTitle: 'PAUSED',
      resumeBtn: 'Resume',
      restartBtn: 'Restart',
      hangarBtn: 'Hangar',
      telemetryHeader: 'SORTIE TELEMETRY',
      crashedLeft: 'AIRCRAFT',
      crashedRight: 'DESTROYED',
      firstPlaceResult: '1ST PLACE ·',
      victoryWord: 'VICTORY',
      placeWord: 'PLACE',
      podiumWord: 'PODIUM',
      finishWord: 'FINISH',
      rewardDoubledLabel: 'Reward ×2',
      rewardLabel: 'Reward',
      timeLabel: 'Time',
      secUnit: 's',
      killsLabel: 'Kills',
      doubledBtn: (amt: number) => `DOUBLED (+${amt} FLYS CREDITED)`,
      doubleAdBtn: (amt: number) => `×2 REWARD FOR AD (+${amt} FLYS)`,
      loadingAdBtn: 'LOADING AD...',
      rematchBtn: 'REMATCH',
      flysBonusesBtn: 'FLYS BONUSES',
      balanceLabel: 'Balance',
      addFlysTooltip: 'Earn more Flys',
      formatPlacement: (place: number) => {
        const suffix = place === 1 ? 'ST' : place === 2 ? 'ND' : place === 3 ? 'RD' : 'TH';
        return `${place}${suffix} PLACE`;
      },
    };
  }

  return {
    pageTitle: 'Форсаж Неба 3D — Воздушные гонки самолётов',
    webglUnavailableTitle: '3D-рендер временно недоступен',
    webglUnavailableFallback: 'WebGL недоступен в браузере',
    stepsAria: 'Этапы подготовки',
    stepPlanes: 'Самолёт',
    stepMaps: 'Трасса',
    stepTuning: 'Тюнинг',
    settings: 'Настройки',
    language: 'Язык',
    sound: 'Звук',
    soundOn: 'ВКЛ',
    soundOff: 'ВЫКЛ',
    adBonuses: 'Бонусы за рекламу',
    selectTrackTitle: 'Выбор трассы',
    allTracksFreeBadge: 'ВСЕ 10 ТРАСС БЕСПЛАТНО',
    levelShort: 'Ур.',
    freeBadge: 'БЕСПЛАТНО',
    firstPlaceShort: 'Приз +',
    firstPlaceReward: 'Награда за 1 место: +',
    backPlanes: 'Самолёты',
    nextTuning: 'Далее: Тюнинг',
    speedLabel: 'Скорость',
    armorLabel: 'Броня',
    handlingLabel: 'Манёвр',
    noMissiles: 'Нет',
    pcsUnit: 'шт.',
    nextMaps: 'Далее: Трасса',
    buyBtn: 'Купить',
    speedUnit: 'км/ч',
    salvoTwinTitle: (cap: number) => `Двойной залп ×2 (${cap} ракет на борту)`,
    salvoSingleTitle: (cap: number) => `Одиночный запуск ×1 (${cap} ракет на борту)`,
    noMissilesTitle: 'Ракеты недоступны на этой модели',
    backMaps: 'Трассы',
    flyBtn: 'В БОЙ',
    hullArmorTitle: 'Броня корпуса',
    armorUnits: (val: number) => `${val} ед.`,
    armorDesc: 'Гасит 78% урона от ракет, ПВО и преград',
    maxBadge: 'МАКС',
    missileReserveTitle: 'Запас ракет',
    missileReserveSubtitle: (cap: number, salvo: number, capLimited: boolean) =>
      `Подвески модели: ${cap} шт. · Залп ×${salvo}${capLimited ? ' · Запас до 10 с 4-го «Ястреб»' : ''}`,
    fullBadge: 'ПОЛНЫЙ',
    maxLabel: 'МАКС',
    missilesLockedTitle: 'Ракеты недоступны',
    missilesLockedDesc: 'Открываются с 3-го самолёта «Тайфун», запас до 10 — с 4-го «Ястреб»',
    notEnoughFlys: 'Недостаточно Flys',
    getFlysInBonuses: 'получите Flys в разделе «Бонусы Flys»!',
    planeUnlockedToast: (name: string) => `Открыт истребитель «${name}»! Готов к бою.`,
    mapUnlockedToast: (name: string) => `Открыта трасса «${name}»!`,
    missilesBoughtToast: 'Ракеты доставлены на склад (+2)!',
    armorUpgradedToast: 'Броня самолёта усилена!',
    adInterrupted: 'Просмотр рекламы прерван',
    adUnavailableRetry: 'Реклама сейчас недоступна — попробуйте чуть позже или отключите блокировщик',
    adUnavailableShort: 'Реклама временно недоступна',
    adPackCreditedToast: (amt: string) => `Зачислено +${amt} Flys за просмотр рекламы!`,
    bonusCreditedToast: 'Бонус зачислен!',
    rewardDoubledToast: (amt: string) => `Награда удвоена: +${amt} Flys!`,
    drawerEyebrow: 'Без покупок · Награды за видео',
    drawerTitleLeft: 'БОНУСЫ',
    drawerTitleGold: 'FLYS',
    drawerCloseAria: 'Закрыть снабжение',
    drawerInfoBanner:
      'Внутриигровых покупок нет: собирайте монеты Flys в полётах или получайте наборы снабжения за просмотр короткой рекламы.',
    bonusMissilesText: (n: number) => `+${n} ракет`,
    adLoading: 'Загрузка...',
    watchAd: 'Смотреть рекламу',
    hpLabel: 'Жизнь',
    armorHudLabel: 'Броня',
    distLabel: 'ДИСТ',
    kmUnit: 'км',
    mUnit: 'м',
    directHit: 'ПРЯМОЕ ПОПАДАНИЕ',
    incomingMissileHud: 'АТАКА РАКЕТОЙ · УКЛОН [Q]',
    camThirdAria: 'Вид от 3-го лица',
    camCockpitAria: 'Вид из кабины',
    lockLabel: 'ЗАХВАТ',
    targetLabel: 'ЦЕЛЬ',
    fireMissileAria: 'Залп ракет',
    boostAria: 'Форсаж',
    pauseAria: 'Пауза',
    pauseHeader: 'Пауза',
    pauseTitle: 'ПАУЗА',
    resumeBtn: 'Продолжить',
    restartBtn: 'Рестарт',
    hangarBtn: 'В ангар',
    telemetryHeader: 'ТЕЛЕМЕТРИЯ ВЫЛЕТА',
    crashedLeft: 'САМОЛЁТ',
    crashedRight: 'СБИТ',
    firstPlaceResult: '1 МЕСТО ·',
    victoryWord: 'ПОБЕДА',
    placeWord: 'МЕСТО',
    podiumWord: 'ПОДИУМ',
    finishWord: 'ФИНИШ',
    rewardDoubledLabel: 'Награда ×2',
    rewardLabel: 'Награда',
    timeLabel: 'Время',
    secUnit: 'с',
    killsLabel: 'Сбито',
    doubledBtn: (amt: number) => `УДВОЕНО (+${amt} FLYS ЗАЧИСЛЕНО)`,
    doubleAdBtn: (amt: number) => `×2 НАГРАДА ЗА РЕКЛАМУ (+${amt} FLYS)`,
    loadingAdBtn: 'ЗАГРУЗКА РЕКЛАМЫ...',
    rematchBtn: 'РЕВАНШ',
    flysBonusesBtn: 'БОНУСЫ FLYS',
    balanceLabel: 'Баланс',
    addFlysTooltip: 'Добавить Flys',
    formatPlacement: (place: number) => `${place} МЕСТО`,
  };
}

export function getEngineStrings(lang: AppLang) {
  if (lang === 'en') {
    return {
      camCockpit: 'CAMERA: COCKPIT VIEW',
      camChase: 'CAMERA: CHASE VIEW',
      boostCharging: 'AFTERBURNER RECHARGING...',
      boostActive: 'AFTERBURNER ENGAGED!',
      missilesFromTyphoon: 'GRAB RED MISSILES ON TRACK OR UNLOCK TYPHOON',
      missilesEmpty: 'OUT OF MISSILES — GRAB ON TRACK OR RESTOCK',
      salvoTwinTarget: (name: string) => `TWIN SALVO ×2 → ${name}`,
      salvoTwin: 'TWIN SALVO ×2 LAUNCHED!',
      salvoSingleTarget: (name: string) => `MISSILE LOCKED → ${name}`,
      salvoSingle: 'MISSILE LAUNCHED!',
      missileHitKill: (name: string) => `DIRECT HIT! ${name} DOWN · +30 FLYS`,
      targetDestroyed: (name: string) => `TARGET DESTROYED: ${name} · +30 FLYS`,
      countdownIntro: 'COLLECT FLYS COINS & TAKE THE LEAD!',
      raceStart: 'GO! REACH THE FINISH AND SURVIVE!',
      baseExplosion: 'BASE EXPLOSION! AA FIRE ALERT',
      baseAaLaunch: 'AA MISSILES LAUNCHED FROM BASE!',
      sunsetGlare: 'BLINDING SUNSET GLARE!',
      underwaterDive: 'DIVING INTO HYDRO-TUNNEL!',
      underwaterSurface: 'SURFACING OVER STORMY SEA!',
      bulkheadWarn: 'BULKHEAD AHEAD! PULL UP [W]!',
      coinPickup: '+10 F · FLYS',
      missilePickup: '+1 MISSILE · READY TO FIRE!',
      cleanPass: 'CLEAN PASS · +15% BOOST',
      nearMiss: 'CLOSE CALL · +8% BOOST',
      lavaFatal: 'FATAL LAVA IMPACT!',
      obstacleHit: 'OBSTACLE COLLISION!',
      incomingMissile: 'MISSILE ON TAIL! EVADE [Q]',
      armorBroken: 'ARMOR BROKEN! HULL CRITICAL',
      armorAbsorbed: (amt: number) => `HIT! ARMOR ABSORBED -${amt}`,
      hullDirectHit: 'DIRECT HULL HIT!',
      missileEvaded: 'MISSILE EVADED! · BARREL ROLL',
      missileOutrun: 'MISSILE OUTRUN! · BOOST',
    };
  }

  return {
    camCockpit: 'КАМЕРА: ОТ 1-ГО ЛИЦА (КАБИНА)',
    camChase: 'КАМЕРА: ОТ 3-ГО ЛИЦА',
    boostCharging: 'ФОРСАЖ ЗАРЯЖАЕТСЯ...',
    boostActive: 'ФОРСАЖ ВКЛЮЧЁН!',
    missilesFromTyphoon: 'СОБИРАЙТЕ РАКЕТЫ НА ТРАССЕ ИЛИ КУПИТЕ ТАЙФУН',
    missilesEmpty: 'РАКЕТЫ ЗАКОНЧИЛИСЬ — СОБЕРИТЕ НА ТРАССЕ',
    salvoTwinTarget: (name: string) => `ДВОЙНОЙ ЗАЛП ×2 → ${name}`,
    salvoTwin: 'ДВОЙНОЙ ЗАЛП ×2 ЗАПУЩЕН!',
    salvoSingleTarget: (name: string) => `РАКЕТА ПУЩЕНА → ${name}`,
    salvoSingle: 'РАКЕТА ЗАПУЩЕНА!',
    missileHitKill: (name: string) => `РАКЕТА В ЦЕЛЬ! ${name} СБИТ · +30 FLYS`,
    targetDestroyed: (name: string) => `ЦЕЛЬ УНИЧТОЖЕНА: ${name} · +30 FLYS`,
    countdownIntro: 'СОБИРАЙТЕ МОНЕТЫ FLYS И ВЫРВИТЕСЬ ВПЕРЁД!',
    raceStart: 'СТАРТ! ДОЙДИТЕ ДО ФИНИША И ВЫЖИВИТЕ!',
    baseExplosion: 'ВЗРЫВ НА ПОЛИГОНЕ! ОГНЕВАЯ ТРЕВОГА',
    baseAaLaunch: 'ПУСК РАКЕТ ПВО С ВОЕННОЙ БАЗЫ!',
    sunsetGlare: 'СЛЕПЯЩЕЕ ЗАКАТНОЕ СОЛНЦЕ!',
    underwaterDive: 'ПОГРУЖЕНИЕ В ПОДВОДНЫЙ ТУННЕЛЬ!',
    underwaterSurface: 'ВЫХОД НА ПОВЕРХНОСТЬ ШТОРМОВОГО МОРЯ!',
    bulkheadWarn: 'ТУПИК ВПЕРЕДИ! РЕЗКО ВВЕРХ [W]!',
    coinPickup: '+10 F · FLYS',
    missilePickup: '+1 РАКЕТА · ГОТОВА К ПУСКУ!',
    cleanPass: 'ЧИСТЫЙ ПРОЛЁТ · +15% ФОРСАЖ',
    nearMiss: 'ОПАСНЫЙ МАНЁВР · +8% ФОРСАЖ',
    lavaFatal: 'СМЕРТЕЛЬНЫЙ ОЖОГ ЛАВОЙ!',
    obstacleHit: 'СТОЛКНОВЕНИЕ С ПРЕГРАДОЙ!',
    incomingMissile: 'РАКЕТА В ХВОСТ! УКЛОНИТЕСЬ [Q]',
    armorBroken: 'БРОНЯ ПРОБИТА! КОРПУС ПОД ОГНЁМ',
    armorAbsorbed: (amt: number) => `ПОПАДАНИЕ! БРОНЯ ПОГЛОТИЛА -${amt}`,
    hullDirectHit: 'ПРЯМОЕ ПОПАДАНИЕ ПО КОРПУСУ!',
    missileEvaded: 'РАКЕТА УШЛА МИМО! · БОЧКА',
    missileOutrun: 'РАКЕТА ОТСТАЛА! · ФОРСАЖ',
  };
}
