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
    name: 'Lumen Frontier',
    difficultyLabel: 'Scout',
    regionTag: 'Lumen · Floating basalt isles',
    description: 'Twilight exoplanet with floating basalt islands, glowing ravines, and twin moons above a deep starfield.',
    durationLabel: '~45 sec',
  },
  emerald_bay: {
    name: 'Cinder Moon',
    difficultyLabel: 'Easy',
    regionTag: 'Ash Moon · Magma fissures',
    description: 'A volcanic moon with black-glass basalt, molten seams, plasma vents, and an abandoned orbital extraction outpost.',
    durationLabel: '~47 sec',
  },
  alpine: {
    name: 'Astra Foundry',
    difficultyLabel: 'Standard',
    regionTag: 'Orbital shipyard · Assembly docks',
    description: 'A vast orbital shipyard with suspended assembly gantries, cargo cranes, docking arms, and moving hull sections.',
    durationLabel: '~48 sec',
  },
  glacier: {
    name: 'Cryo Halo',
    difficultyLabel: 'Skilled',
    regionTag: 'Ice moon · Crystal ravines',
    description: 'A frozen moon with translucent crystal walls, glowing fractures, and wide aurora curtains above deep ice chasms.',
    durationLabel: '~50 sec',
  },
  sunset_city: {
    name: 'Verdant Exoplanet',
    difficultyLabel: 'Medium',
    regionTag: 'Eden-9 · Bioluminescent jungle',
    description: 'Alien jungle filled with giant luminous spores, floating roots, turquoise waterfalls, and a ringed planet on the horizon.',
    durationLabel: '~52 sec',
  },
  sahara: {
    name: 'Redshift Badlands',
    difficultyLabel: 'Challenging',
    regionTag: 'Red planet · Dust vortices',
    description: 'Rust-red dunes, eroded stone arches, drifting dust vortices, and abandoned mineral extraction towers.',
    durationLabel: '~54 sec',
  },
  neon_city: {
    name: 'Nacre City',
    difficultyLabel: 'Hard',
    regionTag: 'Pearl megacity · Skybridges',
    description: 'A multi-level alien megacity above the clouds, with glass towers, elevated bridges, holographic beacons, and precision flight lanes.',
    durationLabel: '~55 sec',
  },
  storm_sea: {
    name: 'Pelagic Europa',
    difficultyLabel: 'Tough',
    regionTag: 'Europa · Sub-ice ocean',
    description: 'Race beneath a frozen ocean crust through transparent ice arches, luminous sea life, and hydrothermal currents.',
    durationLabel: '~57 sec',
  },
  volcano: {
    name: 'Shardbelt Inferno',
    difficultyLabel: 'Elite',
    regionTag: 'Asteroid belt · Molten debris',
    description: 'A dense asteroid field around a fractured moon. Moving debris and mining platforms surround molten fissures; touching active lava instantly destroys your jet.',
    durationLabel: '~58 sec',
  },
  stratosphere: {
    name: 'Helios Gate',
    difficultyLabel: 'Master',
    regionTag: 'Orbit · Solar rings',
    description: 'A monumental orbital gate beside an alien planet, with solar collectors, rotating ring shutters, and bright stellar flares.',
    durationLabel: '~56 sec',
  },
  red_mesa_rally: {
    name: 'Obsidian Rift',
    difficultyLabel: 'Expert',
    regionTag: 'Obsidian · Tectonic fracture',
    description: 'A black-glass planet split by glowing violet fractures, floating plates, and narrow basalt passages.',
    durationLabel: '~56 sec',
  },
  iron_fortress: {
    name: 'Tempest Crown',
    difficultyLabel: 'Elite',
    regionTag: 'Gas giant · Electric fronts',
    description: 'Dense cloud fronts sweep across a gas giant, with lightning towers and orbital platforms offering brief shelter.',
    durationLabel: '~57 sec',
  },
  pine_avalanche: {
    name: 'Titanium Citadel',
    difficultyLabel: 'Elite',
    regionTag: 'Moon fortress · Defense towers',
    description: 'A vast titanium citadel on a moon, with splayed defense blades, fortified bastions, and open lanes between armored fan assemblies.',
    durationLabel: '~57 sec',
  },
  aurora_drift: {
    name: 'Prism Expanse',
    difficultyLabel: 'Elite+',
    regionTag: 'Crystal desert · Twin suns',
    description: 'A crystal desert beneath twin suns, with prismatic fins, refracted light paths, mirrored ravines, and shifting depth cues.',
    durationLabel: '~58 sec',
  },
  crimson_pagoda: {
    name: 'Gravitas Well',
    difficultyLabel: 'Veteran',
    regionTag: 'Research array · Gravity anomaly',
    description: 'A research complex near a gravity anomaly, with curved flight paths, lift streams, and short gravity inversions.',
    durationLabel: '~58 sec',
  },
  mirage_dunes: {
    name: 'Vesper Ringworks',
    difficultyLabel: 'Veteran',
    regionTag: 'Orbital ring · Repair docks',
    description: 'Race along a colossal orbital habitat hull, threading staggered radial spokes, exposed repair docks, and exterior service platforms.',
    durationLabel: '~59 sec',
  },
  cyber_grid: {
    name: 'Mycelium Deep',
    difficultyLabel: 'Veteran+',
    regionTag: 'Alien cavern · Glowing spores',
    description: 'Underground alien caverns filled with giant mycelial arches and luminous spore clouds. Beacon lights mark safe passages.',
    durationLabel: '~59 sec',
  },
  maelstrom_dive: {
    name: 'Nova Scar',
    difficultyLabel: 'Elite',
    regionTag: 'Ocean moon · Stellar eruption',
    description: 'Fly through the shattered modules of a moon near a stellar eruption, past torn solar sails and glowing flare debris, then climb through a marked escape lane.',
    durationLabel: '~60 sec',
  },
  magma_ridge: {
    name: 'Eclipse Bazaar',
    difficultyLabel: 'Elite',
    regionTag: 'Tidally locked world · Abandoned market',
    description: 'An abandoned alien trading city beside a volcanic rift, with suspended platforms, towers, and lava channels under permanent shadow.',
    durationLabel: '~61 sec',
  },
  solar_ring: {
    name: 'Event Horizon Run',
    difficultyLabel: 'Elite+',
    regionTag: 'Black hole · Lensing orbit',
    description: 'A final course beside a black hole, with gravitationally bent light, drifting horizon shards, and narrow illuminated corridors through space.',
    durationLabel: '~62 sec',
  },
  obsidian_canyon: {
    name: 'Quantum Reef',
    difficultyLabel: 'Extreme',
    regionTag: 'Nebula · Floating mineral reefs',
    description: 'Floating mineral reefs drift through a deep nebula, with changing light corridors, boost currents, and precision gaps between crystals.',
    durationLabel: '~62 sec',
  },
  bunker_gauntlet: {
    name: 'Chronos Array',
    difficultyLabel: 'Extreme',
    regionTag: 'Clockwork megastructure · Orbital shutters',
    description: 'An ancient clockwork megastructure with synchronized toothed planes, drive shafts, and flight windows opening in timed sequences.',
    durationLabel: '~63 sec',
  },
  thunder_peaks: {
    name: 'Phantom Nebula',
    difficultyLabel: 'Extreme',
    regionTag: 'Nebula · Navigation beacons',
    description: 'A dense violet nebula hides ghostly wrecks and translucent beacon towers. Triangulated light lanes guide pilots through the haze.',
    durationLabel: '~63 sec',
  },
  frostbite_chasm: {
    name: 'Leviathan Graveyard',
    difficultyLabel: 'Extreme+',
    regionTag: 'Ancient remains · Ice arches',
    description: 'Colossal fossilized alien structures drift through an icy belt. The course threads through giant arches and scattered debris.',
    durationLabel: '~64 sec',
  },
  amber_metropolis: {
    name: 'Solar Furnace',
    difficultyLabel: 'Extreme+',
    regionTag: 'Close orbit · Flare shelters',
    description: 'A brutal course close to a star, with solar collectors, shielded shelters, and fast transfers between stellar flares.',
    durationLabel: '~64 sec',
  },
  sirocco_sprint: {
    name: 'Fracture Dimension',
    difficultyLabel: 'Legend',
    regionTag: 'Fractured moon · Floating plates',
    description: 'A fractured moon with floating terrain plates and deterministic crossings that demand precise altitude and banking control.',
    durationLabel: '~65 sec',
  },
  midnight_overdrive: {
    name: 'Ark of the Ancients',
    difficultyLabel: 'Legend',
    regionTag: 'Ancient alien ark · Interior hangars',
    description: 'A colossal ancient ark with interior hangars, rotating chambers, and an exterior run along its armored hull.',
    durationLabel: '~65 sec',
  },
  kraken_trench: {
    name: 'Magnetar Passage',
    difficultyLabel: 'Legend',
    regionTag: 'Magnetar · Charged debris',
    description: 'Race through a magnetic storm near a neutron star, past charged debris and electromagnetic barriers, then dive through an under-ice tunnel.',
    durationLabel: '~66 sec',
  },
  inferno_core: {
    name: 'Silent Singularity',
    difficultyLabel: 'Absolute',
    regionTag: 'Black hole · Volcanic core',
    description: 'A dark singularity looms above a volcanic core. Lensing rings bend the light; touching active lava instantly destroys your jet.',
    durationLabel: '~66 sec',
  },
  zenith_orbit: {
    name: 'Galactic Crown',
    difficultyLabel: 'Absolute',
    regionTag: 'Galaxy · Championship course',
    description: 'The grand finale crosses a planetary arc, an orbital megastructure, an asteroid belt, and a radiant nebula gate.',
    durationLabel: '~68 sec',
  },
};

const EN_PACKS: Record<
  string,
  { badge?: string; title: string; subtitle: string; adLabel: string }
> = {
  flys_starter: {
    badge: 'QUICK START',
    title: 'Ace Crate',
    subtitle: 'Instant Flys for 1 short video — jumpstart your Typhoon jet.',
    adLabel: '1 Video',
  },
  flys_900: {
    badge: 'BETTER VALUE',
    title: 'Combat Ration',
    subtitle: 'Flys & missile reserve for 2 videos — reinforce armor and hold the line.',
    adLabel: '2 Videos',
  },
  flys_3500: {
    badge: 'POPULAR',
    title: 'Wing Arsenal',
    subtitle: '3-video pack: big Flys & missile haul toward stronger jets.',
    adLabel: '3 Videos',
  },
  flys_9500: {
    badge: 'BEST VALUE',
    title: 'Elite Air-Drop',
    subtitle: '4 videos — highest value Flys & missile drop for top-tier fighters.',
    adLabel: '4 Videos',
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

export function getLocalizedMission(map: MapDef, lang: AppLang): { title: string; desc: string } {
  if (lang === 'en') {
    return { title: map.mission.titleEn, desc: map.mission.descEn };
  }
  return { title: map.mission.titleRu, desc: map.mission.descRu };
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
      music: 'Music',
      soundOn: 'ON',
      soundOff: 'OFF',
      adBonuses: 'Ad Bonuses',
      // Step 2: Maps
      selectTrackTitle: 'Mission Tracks',
      allTracksFreeBadge: '3 OPEN · 30 TRACKS',
      chapterLabel: (ch: number) => `Chapter ${ch}`,
      missionsProgress: (done: number, total: number) => `Missions: ${done}/${total}`,
      missionBadge: 'MISSION',
      missionDone: 'DONE',
      missionLockedTrack: (prevIdx: number) => `Clear Track ${prevIdx}`,
      missionLockedPlaneBtn: (done: number, req: number) => `Missions ${done}/${req}`,
      goToMissionsBtn: 'Play Missions',
      missionRewardShort: (flys: number) => `+${flys} F`,
      missionCompletedBanner: 'MISSION COMPLETE',
      missionProgressBanner: 'MISSION',
      unlockedTrackBanner: (name: string) => `Unlocked Track: ${name}`,
      unlockedPlaneBanner: (name: string) => `New Aircraft Unlocked: ${name}`,
      levelShort: '#',
      freeBadge: 'OPEN',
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
      armorDesc: 'Absorbs 100% of damage before HP takes a single hit',
      maxBadge: 'MAX',
      missileReserveTitle: 'Missile Stock',
      missileReserveSubtitle: (cap: number, salvo: number, capLimited: boolean) =>
        `Pod capacity: ${cap} · Salvo ×${salvo}${capLimited ? ' · Up to 10 from 4th «Hawk»' : ''}`,
      fullBadge: 'FULL',
      maxLabel: 'MAX',
      missilesLockedTitle: 'Missiles unavailable',
      missilesLockedDesc: 'Pick free 3rd jet «Typhoon» for missiles; up to 10 from 4th «Hawk»',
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
      adPackProgressToast: (watched: number, required: number) =>
        `Video ${watched}/${required} watched! ${required - watched} more to claim reward.`,
      bonusCreditedToast: 'Bonus credited!',
      rewardDoubledToast: (amt: string) => `Reward doubled: +${amt} Flys!`,
      // HangarDrawer (Ad Bonuses)
      drawerEyebrow: 'No Purchases · Video Rewards',
      drawerTitleLeft: 'FLYS',
      drawerTitleGold: 'BONUSES',
      drawerCloseAria: 'Close bonuses',
      drawerInfoBanner:
        'No in-app purchases: watch optional videos one at a time. Progress saves automatically until each supply drop unlocks.',
      bonusMissilesText: (n: number) => `+${n} missiles`,
      adLoading: 'Loading...',
      watchAd: 'Watch Ad',
      watchAdStep: (next: number, required: number) =>
        next === required ? `Claim (${next}/${required})` : `Watch (${next}/${required})`,
      adProgressLabel: (watched: number, required: number) => `${watched}/${required} watched`,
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
    music: 'Музыка',
    soundOn: 'ВКЛ',
    soundOff: 'ВЫКЛ',
    adBonuses: 'Бонусы за рекламу',
    selectTrackTitle: 'Миссии и трассы',
    allTracksFreeBadge: '3 ОТКРЫТО · 30 ТРАСС',
    chapterLabel: (ch: number) => `Глава ${ch}`,
    missionsProgress: (done: number, total: number) => `Миссии: ${done}/${total}`,
    missionBadge: 'МИССИЯ',
    missionDone: 'ГОТОВО',
    missionLockedTrack: (prevIdx: number) => `Пройди трассу ${prevIdx}`,
    missionLockedPlaneBtn: (done: number, req: number) => `Миссии ${done}/${req}`,
    goToMissionsBtn: 'К миссиям',
    missionRewardShort: (flys: number) => `+${flys} F`,
    missionCompletedBanner: 'МИССИЯ ВЫПОЛНЕНА',
    missionProgressBanner: 'МИССИЯ',
    unlockedTrackBanner: (name: string) => `Открыта трасса: ${name}`,
    unlockedPlaneBanner: (name: string) => `Новый самолёт открыт: ${name}`,
    levelShort: '#',
    freeBadge: 'ОТКРЫТО',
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
    buyBtn: 'Открыть',
    speedUnit: 'км/ч',
    salvoTwinTitle: (cap: number) => `Двойной залп ×2 (${cap} ракет на борту)`,
    salvoSingleTitle: (cap: number) => `Одиночный запуск ×1 (${cap} ракет на борту)`,
    noMissilesTitle: 'Ракеты недоступны на этой модели',
    backMaps: 'Трассы',
    flyBtn: 'В БОЙ',
    hullArmorTitle: 'Броня корпуса',
    armorUnits: (val: number) => `${val} ед.`,
    armorDesc: 'Поглощает 100% урона, пока броня не опустится до 0',
    maxBadge: 'МАКС',
    missileReserveTitle: 'Запас ракет',
    missileReserveSubtitle: (cap: number, salvo: number, capLimited: boolean) =>
      `Подвески модели: ${cap} шт. · Залп ×${salvo}${capLimited ? ' · Запас до 10 с 4-го «Ястреб»' : ''}`,
    fullBadge: 'ПОЛНЫЙ',
    maxLabel: 'МАКС',
    missilesLockedTitle: 'Ракеты недоступны',
    missilesLockedDesc: 'Выберите бесплатный 3-й «Тайфун»; запас до 10 — с 4-го «Ястреб»',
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
    adPackProgressToast: (watched: number, required: number) =>
      `Просмотрено ${watched}/${required} видео! Ещё ${required - watched} — и награда ваша.`,
    bonusCreditedToast: 'Бонус зачислен!',
    rewardDoubledToast: (amt: string) => `Награда удвоена: +${amt} Flys!`,
    drawerEyebrow: 'Без покупок · Награды за видео',
    drawerTitleLeft: 'БОНУСЫ',
    drawerTitleGold: 'FLYS',
    drawerCloseAria: 'Закрыть снабжение',
    drawerInfoBanner:
      'Внутриигровых покупок нет: смотрите короткие видео по желанию — прогресс сохраняется автоматически до получения каждого набора.',
    bonusMissilesText: (n: number) => {
      const abs = Math.abs(n) % 100;
      const mod10 = abs % 10;
      const word =
        abs >= 11 && abs <= 14 ? 'ракет' : mod10 === 1 ? 'ракета' : mod10 >= 2 && mod10 <= 4 ? 'ракеты' : 'ракет';
      return `+${n} ${word}`;
    },
    adLoading: 'Загрузка...',
    watchAd: 'Смотреть видео',
    watchAdStep: (next: number, required: number) =>
      next === required ? `Забрать (${next}/${required})` : `Смотреть (${next}/${required})`,
    adProgressLabel: (watched: number, required: number) => `Просмотрено ${watched}/${required}`,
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
      missileRackFull: (cap: number) => `RACK FULL (${cap}/${cap}) · FIRE FIRST!`,
      cleanPass: 'CLEAN PASS · +15% BOOST',
      nearMiss: 'CLOSE CALL · +8% BOOST',
      chevronBoost: 'AIRFLOW SURGE · +BOOST',
      laserClear: 'LASER SLOT CLEARED · +BOOST',
      thermalUpdraft: 'THERMAL UPDRAFT · +LIFT & BOOST',
      convoySkim: 'LOW-DECK SKIM! +20 F · +BOOST',
      droneEvaded: 'FLAK EVADED · +BOOST',
      climbRidgeClear: 'CREST CLEARED! +BOOST & DIVE',
      tunnelMissileReward: 'ASTEROID DEBRIS RUN! +1 MISSILE · +25 F',
      rollerCrestBoost: 'ROLLER CREST SURGE! +SPEED',
      auroraWeaveClear: 'AURORA CORRIDOR THREADED! +ION SURGE',
      reefSlalomClear: 'OBSIDIAN REEF THREADED! +ION SURGE',
      reefSlalomNear: 'GLASS BLADES NARROWLY CLEARED!',
      lanternSwitchbackClear: 'PAGODA LANTERN ROUTE CLEARED! +BOOST',
      lanternSwitchbackNear: 'LANTERN TERRACE SKIM!',
      fortressShieldClear: 'FORTRESS SHIELD LANE CLEARED! +BOOST',
      fortressShieldNear: 'ARMOR SHIELD NARROWLY CLEARED!',
      rootWeaveClear: 'MYCELIAL ROOT WEAVE CLEARED! +LIFT',
      rootWeaveNear: 'ROOT TENDRILS NARROWLY CLEARED!',
      citadelFanClear: 'CITADEL FAN CLEARED! +BOOST',
      citadelFanNear: 'ARMOR FAN BLADES NARROWLY CLEARED!',
      habitatSpokesClear: 'VESPER SPOKES CLEARED! +BOOST',
      habitatSpokesNear: 'HABITAT SPOKE SKIM!',
      novaWreckageClear: 'NOVA DEBRIS THREAD CLEARED! +LIFT',
      novaWreckageNear: 'WRECKAGE FRAGMENTS NARROWLY CLEARED!',
      bazaarTerracesClear: 'BAZAAR TERRACES CLEARED! +BOOST',
      bazaarTerracesNear: 'BAZAAR TERRACE SKIM!',
      horizonShardsClear: 'EVENT HORIZON SHARDS CLEARED! +BOOST',
      horizonShardsNear: 'LENSING SHARDS NARROWLY CLEARED!',
      chronosGearsClear: 'CHRONOS GEAR WINDOW CLEARED! +BOOST',
      chronosGearsNear: 'GEAR PLANE NARROWLY CLEARED!',
      phantomBeaconsClear: 'PHANTOM BEACON LANE CLEARED! +LIFT',
      phantomBeaconsNear: 'BEACON LATTICE NARROWLY CLEARED!',
      razorSlotClear: 'RAZOR SLOT THREADED! +BOOST',
      blastDoorsClear: 'BLAST DOORS BEAT! +BOOST',
      underpassSkimReward: 'UNDER DECK! +25 F · +BOOST',
      jetstreamBoost: 'NEON GATE SURGE! +38 KM/H',
      wallBoostReward: 'WALL BOOST! +46 KM/H',
      knifeEdgeReward: 'KNIFE-EDGE ROLL! +40 KM/H',
      droneDestroyed: 'AA FLAK DRONE DOWN! +15 F',
      droneLockLabel: 'AA DRONE',
      hintRocketHigh: 'ROCKET UP · SPEED RISK',
      hintRocketWater: 'ROCKET ON WATER · DRAG & RISK',
      hintRocketLava: 'ROCKET ON LAVA · DANGER',
      hintRocketLow: 'LOW ROCKET · DIVE',
      hintTunnelRocket: 'ASTEROID DEBRIS · ROCKET',
      hintClimbRidge: 'SKY RAMP! PULL UP',
      hintUnderBridge: 'UNDER DECK · +25 FLYS',
      hintWallBoost: 'BANK INTO WALL · BOOST',
      hintKnifeEdge: 'TILT & SLICE SLOT',
      hintAuroraWeave: 'FOLLOW THE OPEN AURORA CORRIDOR',
      hintReefSlalom: 'WEAVE BETWEEN THE BLACK-GLASS BLADES',
      hintLanternSwitchback: 'FOLLOW THE OFFSET LANTERN TERRACES',
      hintFortressShield: 'SLIP BETWEEN THE ARMORED SHIELD SLABS',
      hintRootWeave: 'WEAVE THROUGH THE OPEN ROOT CORRIDOR',
      hintCitadelFan: 'THREAD THE OPENING BETWEEN DEFENSE BLADES',
      hintHabitatSpokes: 'DODGE THE RADIAL STATION SPOKES',
      hintNovaWreckage: 'WEAVE BETWEEN THE BROKEN HULL FRAGMENTS',
      hintBazaarTerraces: 'FOLLOW THE OPEN LINE BETWEEN MARKET TERRACES',
      hintHorizonShards: 'AVOID THE LENSING SHARDS BESIDE THE VOID',
      hintChronosGears: 'PASS BETWEEN THE TOOTHED CLOCKWORK PLANES',
      hintPhantomBeacons: 'FOLLOW THE GHOST BEACON TRIANGULATION',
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
    missileRackFull: (cap: number) => `ПОДВЕСЫ ПОЛНЫ (${cap}/${cap}) · СНАЧАЛА ЗАЛП!`,
    cleanPass: 'ЧИСТЫЙ ПРОЛЁТ · +15% ФОРСАЖ',
    nearMiss: 'ОПАСНЫЙ МАНЁВР · +8% ФОРСАЖ',
    chevronBoost: 'ПОТОК УСКОРЕНИЯ · +ФОРСАЖ',
    laserClear: 'ЛАЗЕРНЫЙ КОРИДОР · +ФОРСАЖ',
    thermalUpdraft: 'ВОСХОДЯЩИЙ ПОТОК · +СКОРОСТЬ',
    convoySkim: 'БРЕЮЩИЙ НАД ПАЛУБОЙ! +20 F · +ФОРСАЖ',
    droneEvaded: 'МИНА ПВО ОБОЙДЕНА · +ФОРСАЖ',
    climbRidgeClear: 'ГРЕБЕНЬ ВЗЯТ! +ФОРСАЖ И СПУСК',
    tunnelMissileReward: 'ОБЛЁТ ОБЛОМКОВ! +1 РАКЕТА · +25 F',
    rollerCrestBoost: 'ГОРКИ! РЕЗКИЙ РАЗГОН +СКОРОСТЬ',
    auroraWeaveClear: 'АУРОРА ПРОЙДЕНА! +ИОННЫЙ ИМПУЛЬС',
    reefSlalomClear: 'ОБСИДИАНОВЫЙ РИФ ПРОЙДЕН! +ИОННЫЙ ИМПУЛЬС',
    reefSlalomNear: 'ВЫВЕРНИ САМОЛЁТ МЕЖДУ ЧЁРНЫМИ КЛИНКАМИ!',
    lanternSwitchbackClear: 'ТЕРРАСЫ ПАГОДЫ ПРОЙДЕНЫ! +ФОРСАЖ',
    lanternSwitchbackNear: 'ТЕСНЫЙ ПРОЛЁТ МЕЖДУ ФОНАРЯМИ!',
    fortressShieldClear: 'ЩИТЫ КРЕПОСТИ ПРОЙДЕНЫ! +ФОРСАЖ',
    fortressShieldNear: 'БРОНЯ ПРОШЛА ВПРИТИРКУ!',
    rootWeaveClear: 'МИЦЕЛИАЛЬНЫЕ КОРНИ ПРОЙДЕНЫ! +ПОДЪЁМ',
    rootWeaveNear: 'КОРНИ ПРОШЛИ ВПРИТИРКУ!',
    citadelFanClear: 'ЛОПАСТИ ЦИТАДЕЛИ ПРОЙДЕНЫ! +ФОРСАЖ',
    citadelFanNear: 'БРОНЕВЫЕ ЛОПАСТИ ПРОШЛИ ВПРИТИРКУ!',
    habitatSpokesClear: 'СПИЦЫ ВЕСПЕРА ПРОЙДЕНЫ! +ФОРСАЖ',
    habitatSpokesNear: 'ПРОЛЁТ ВПРИТИРКУ МЕЖДУ СПИЦАМИ!',
    novaWreckageClear: 'ОБЛОМКИ ШРАМА НОВЫ ПРОЙДЕНЫ! +ПОДЪЁМ',
    novaWreckageNear: 'ОБЛОМКИ ПРОШЛИ ВПРИТИРКУ!',
    bazaarTerracesClear: 'ТЕРРАСЫ БАЗАРА ПРОЙДЕНЫ! +ФОРСАЖ',
    bazaarTerracesNear: 'ТЕСНЫЙ ПРОЛЁТ МЕЖДУ ТЕРРАСАМИ!',
    horizonShardsClear: 'ОСКОЛКИ ГОРИЗОНТА ПРОЙДЕНЫ! +ФОРСАЖ',
    horizonShardsNear: 'ОСКОЛКИ ИСКРИВЛЁННОГО СВЕТА ПРОШЛИ РЯДОМ!',
    chronosGearsClear: 'ШЕСТЕРНИ ХРОНОСА ПРОЙДЕНЫ! +ФОРСАЖ',
    chronosGearsNear: 'ПРОЛЁТ МЕЖДУ ЗУБЧАТЫМИ ПЛОСКОСТЯМИ!',
    phantomBeaconsClear: 'КОРИДОР ПРИЗРАЧНЫХ МАЯКОВ ПРОЙДЕН! +ПОДЪЁМ',
    phantomBeaconsNear: 'ПРОЛЁТ ВПРИТИРКУ МЕЖДУ МАЯКАМИ!',
    razorSlotClear: 'УЗКАЯ ЩЕЛЬ ПРОЙДЕНА! +ФОРСАЖ',
    blastDoorsClear: 'СТВОРКИ ПРОРВАНЫ! +ФОРСАЖ',
    underpassSkimReward: 'ПОД ПЛАТФОРМОЙ! +25 F · +ФОРСАЖ',
    jetstreamBoost: 'НЕОНОВЫЕ ВОРОТА! +38 КМ/Ч',
    wallBoostReward: 'БУСТ ОТ СТЕНЫ! +46 КМ/Ч',
    knifeEdgeReward: 'НА КРЫЛЕ! +40 КМ/Ч · МАСТЕР',
    droneDestroyed: 'ДРОН ПВО СБИТ! +15 F',
    droneLockLabel: 'МИНА ПВО',
    hintRocketHigh: 'РАКЕТА НАВЕРХУ · РИСК СКОРОСТИ',
    hintRocketWater: 'РАКЕТА В ВОДЕ · ТОРМОЖЕНИЕ И РИСК',
    hintRocketLava: 'РАКЕТА НАД ЛАВОЙ · ОПАСНО',
    hintRocketLow: 'РАКЕТА ВНИЗУ · ПИКЕ',
    hintTunnelRocket: 'ОБЛОМКИ · РАКЕТА',
    hintClimbRidge: 'ОБРЫВ ПУТИ! ВЗЛЕТАЙ ВВЕРХ',
    hintUnderBridge: 'ПОД ПЛАТФОРМОЙ · +25 F',
    hintWallBoost: 'ВИРАЖ К СТЕНЕ · БУСТ',
    hintKnifeEdge: 'НАКЛОНИ КРЫЛО В ЩЕЛЬ',
    hintAuroraWeave: 'СЛЕДУЙ ПО ПРОХОДУ В АУРОРЕ',
    hintReefSlalom: 'МАНЕВРИРУЙ МЕЖДУ ЧЁРНЫМИ КЛИНКАМИ',
    hintLanternSwitchback: 'СЛЕДУЙ МЕЖДУ СМЕЩЁННЫМИ ТЕРРАСАМИ',
    hintFortressShield: 'ПРОХОДИ МЕЖДУ БРОНИРОВАННЫМИ ЩИТАМИ',
    hintRootWeave: 'МАНЕВРИРУЙ В ОТКРЫТОМ КОРИДОРЕ МЕЖДУ КОРНЯМИ',
    hintCitadelFan: 'ПРОХОДИ МЕЖДУ РАЗНЕСЁННЫМИ ЛОПАСТЯМИ',
    hintHabitatSpokes: 'УКЛОНЯЙСЯ ОТ РАДИАЛЬНЫХ СПИЦ СТАНЦИИ',
    hintNovaWreckage: 'МАНЕВРИРУЙ МЕЖДУ ОБЛОМКАМИ КОРПУСА',
    hintBazaarTerraces: 'СЛЕДУЙ ПО ОТКРЫТОЙ ЛИНИИ МЕЖДУ ТЕРРАСАМИ',
    hintHorizonShards: 'ОБХОДИ ЛИНЗИРУЮЩИЕ ОСКОЛКИ У СИНГУЛЯРНОСТИ',
    hintChronosGears: 'ПРОХОДИ МЕЖДУ ЗУБЧАТЫМИ ПЛОСКОСТЯМИ',
    hintPhantomBeacons: 'СЛЕДУЙ ПО ТРИАНГУЛЯЦИИ ПРИЗРАЧНЫХ МАЯКОВ',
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
