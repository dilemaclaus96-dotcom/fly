// Static Vite imports for studio PBR textures, biome sky domes, futuristic obstacle skins, and scenic 16:9 track previews
import skyCanyonPanorama from '../assets/images/sky_canyon_panorama_1797380395844.jpg';
import mapLumenSpaceCard from '../assets/images/space_map_01_lumen.webp';
import skySunsetOcean from '../assets/images/sky_sunset_ocean_1797429285584.jpg';
import skyDramaticHd from '../assets/images/sky_storm_clouds_hd_1797450415213.jpg';
import skyAuroraArctic from '../assets/images/sky_aurora_arctic_1797429952428.jpg';
import skyVolcanoAsh from '../assets/images/sky_volcano_ash_1797429951615.jpg';
import skyOrbitalSpace from '../assets/images/sky_orbital_space_1797429951050.jpg';

import texCanyonRock from '../assets/images/tex_rock_cliff_seamless_1797450408199.jpg';
import texAlpineMountain from '../assets/images/world_alpine_snow_tex_1797425835373.jpg';
import texVolcanoBasalt from '../assets/images/tex_basalt_magma_seamless_1797450410202.jpg';
import texGlacierIce from '../assets/images/tex_glacier_crystal_seamless_1797450409447.jpg';
import texDesertSandstone from '../assets/images/tex_desert_sandstone_1797429955515.jpg';
import texMetalAirbase from '../assets/images/tex_titanium_hull_seamless_1797450410356.jpg';
import texCityFacade from '../assets/images/tex_cyber_tower_seamless_1797450412503.jpg';
import texOceanWaves from '../assets/images/tex_ocean_waves_1797429285787.jpg';

import texTimberLog from '../assets/images/tex_timber_log_seamless_1797455881821.jpg';
import texAfricanMonument from '../assets/images/tex_african_monument_seamless_1797455882941.jpg';

import obsMagmaTurbinePanel from '../assets/images/obs_magma_turbine_panel_1797454395423.jpg';
import obsCyberHologrid from '../assets/images/obs_cyber_hologrid_1797454394111.jpg';
import obsCryoPrisma from '../assets/images/obs_cryo_prisma_1797454393914.jpg';
import obsOrbitalCarbonGold from '../assets/images/obs_orbital_carbon_gold_1797454393974.jpg';
import obsStormZeppArmor from '../assets/images/obs_storm_zepp_armor_1797454395244.jpg';
import obsCanyonSunBronze from '../assets/images/obs_canyon_sun_bronze_1797454396860.jpg';
import obsFuturisticGatePanel from '../assets/images/obs_futuristic_gate_panel_1797464948472.jpg';
import obsSolarBronzePanel from '../assets/images/obs_solar_bronze_panel_1797464946622.jpg';
import obsHydroTurbineSteel from '../assets/images/obs_hydro_turbine_steel_1797464945957.jpg';
import obsPagodaGoldLacquer from '../assets/images/obs_pagoda_gold_lacquer_1797464947576.jpg';

import texJetFuselage from '../assets/images/jet_fuselage_albedo_1797425833201.jpg';
import texJetStealthGold from '../assets/images/jet_stealth_gold_albedo_1797425835182.jpg';

import texEarthOrbitWrap from '../assets/images/tex_earth_orbit_wrap_1797517953072.jpg';
import texSatelliteSolarGold from '../assets/images/tex_satellite_solar_gold_1797517953297.jpg';
import texVolcanoCalderaWrap from '../assets/images/tex_volcano_caldera_wrap_1797517953960.jpg';
import texOrbitalGateHull from '../assets/images/tex_orbital_gate_hull_1797517954387.jpg';
import texPagodaGateWrap from '../assets/images/tex_pagoda_gate_wrap_1797517958264.jpg';

import mapCardCanyonDry from '../assets/images/map_card_canyon_dry_1797455881465.jpg';
import mapCardAirbase from '../assets/images/map_card_airbase_1797448700261.jpg';
import mapCardAlpine from '../assets/images/map_card_alpine_1797448702582.jpg';
import mapCardSahara from '../assets/images/map_card_sahara_1797448700950.jpg';
import mapCardEasternSunset from '../assets/images/map_card_eastern_sunset_1797455881522.jpg';
import mapCardNeonCity from '../assets/images/map_card_neon_city_1797448703349.jpg';
import mapCardStormSea from '../assets/images/map_card_storm_sea_1797448702373.jpg';
import mapCardVolcanoLava from '../assets/images/map_card_volcano_lava_1797455881172.jpg';
import trackThumbGlacier from '../assets/images/track_thumb_glacier_1797380396829.jpg';

import mapCardRedMesa from '../assets/images/map_red_mesa_1798086186194.jpg';
import mapCardIronFortress from '../assets/images/map_iron_fortress_1798086186934.jpg';
import mapCardPineAvalanche from '../assets/images/map_pine_avalanche_1798086999339.jpg';
import mapCardAuroraDrift from '../assets/images/map_aurora_drift_1798087000398.jpg';
import mapCardCrimsonPagoda from '../assets/images/map_crimson_pagoda_1798086187092.jpg';
import mapCardMirageDunes from '../assets/images/map_mirage_dunes_1798087000314.jpg';
import mapCardCyberGrid from '../assets/images/map_cyber_grid_1798087000467.jpg';
import mapCardMaelstromDive from '../assets/images/map_maelstrom_dive_1798086187763.jpg';
import mapCardMagmaRidge from '../assets/images/map_magma_ridge_1798087001120.jpg';
import mapCardSolarRing from '../assets/images/map_solar_ring_1798087001452.jpg';
import mapCardObsidianCanyon from '../assets/images/map_obsidian_canyon_1798086186980.jpg';
import mapCardZenithOrbit from '../assets/images/map_zenith_orbit_1798086188202.jpg';

import type { MapDef, MapId, MapTheme, PlaneId } from './airCatalog';
import {
  spaceCardCinder,
  spaceCardAstra,
  spaceCardCryo,
  spaceCardVerdant,
  spaceCardRedshift,
  spaceCardNacre,
  spaceCardEuropa,
  spaceCardShardbelt,
  spaceCardHelios,
  spaceCardObsidianRift,
  spaceCardTempestCrown,
  spaceCardTitaniumCitadel,
  spaceCardPrismExpanse,
  spaceCardGravitasWell,
  spaceCardVesperRingworks,
  spaceCardMyceliumDeep,
  spaceCardNovaScar,
  spaceCardEclipseBazaar,
  spaceCardEventHorizon,
  spaceCardQuantumReef,
  spaceCardChronosArray,
  spaceCardPhantomNebula,
  spaceCardLeviathanGraveyard,
  spaceCardSolarFurnace,
  spaceCardFractureDimension,
  spaceCardAncientArk,
  spaceCardMagnetarPassage,
  spaceCardSilentSingularity,
  spaceCardGalacticCrown,
} from './spaceMapCardArt';

export const AIR_ASSETS = {
  skyCanyonPanorama,
  skySunsetOcean,
  skyDramaticHd,
  skyAuroraArctic,
  skyVolcanoAsh,
  skyOrbitalSpace,
  texCanyonRock,
  texAlpineMountain,
  texVolcanoBasalt,
  texGlacierIce,
  texDesertSandstone,
  texMetalAirbase,
  texCityFacade,
  texOceanWaves,
  texTimberLog,
  texAfricanMonument,
  obsMagmaTurbinePanel,
  obsCyberHologrid,
  obsCryoPrisma,
  obsOrbitalCarbonGold,
  obsStormZeppArmor,
  obsCanyonSunBronze,
  obsFuturisticGatePanel,
  obsSolarBronzePanel,
  obsHydroTurbineSteel,
  obsPagodaGoldLacquer,
  texJetFuselage,
  texJetStealthGold,
  texEarthOrbitWrap,
  texSatelliteSolarGold,
  texVolcanoCalderaWrap,
  texOrbitalGateHull,
  texPagodaGateWrap,
} as const;

// All 10 aircraft cards use the exact studio reference photos uploaded by the user (1..10)
export const PLANE_CARD_ART: Record<PlaneId, { src: string; tintClass: string }> = {
  strizh_1: {
    src: './assets/aistudio/1_9f18f1c1.png',
    tintClass: '',
  },
  korsar_2: {
    src: './assets/aistudio/2_485590c7.webp',
    tintClass: '',
  },
  typhoon_s: {
    src: './assets/aistudio/3_743e1f5f.jpg',
    tintClass: '',
  },
  yastreb_m: {
    src: './assets/aistudio/4_4441021a.webp',
    tintClass: '',
  },
  valkyrie_gt: {
    src: './assets/aistudio/5_0c2d5a2d.webp',
    tintClass: '',
  },
  buran_9: {
    src: './assets/aistudio/6_d22ad9e6.webp',
    tintClass: '',
  },
  phantom_x: {
    src: './assets/aistudio/7_462ff35e.webp',
    tintClass: '',
  },
  mirage_v: {
    src: './assets/aistudio/8_34f6fb4b.webp',
    tintClass: '',
  },
  thunder_s: {
    src: './assets/aistudio/9_7cab4d2e.webp',
    tintClass: '',
  },
  sokol_x_gold: {
    src: './assets/aistudio/10_a5106d1a.webp',
    tintClass: '',
  },
};

export const MAP_THEME_ART: Record<MapTheme, string> = {
  canyon: mapCardCanyonDry,
  abandoned_base: mapCardAirbase,
  forest: mapCardAlpine,
  glacier: trackThumbGlacier,
  city_sunset: mapCardEasternSunset,
  desert: mapCardSahara,
  city_night: mapCardNeonCity,
  storm: mapCardStormSea,
  volcano: mapCardVolcanoLava,
  stratosphere: skyOrbitalSpace,
};

// All 30 tracks display distinct 16:9 scenic covers matching their chapter, lighting, and biome
export const MAP_CARD_ART: Record<MapId, string> = {
  // Chapter 1 (1..10)
  canyon: mapLumenSpaceCard,
  emerald_bay: spaceCardCinder,
  alpine: spaceCardAstra,
  glacier: spaceCardCryo,
  sunset_city: spaceCardVerdant,
  sahara: spaceCardRedshift,
  neon_city: spaceCardNacre,
  storm_sea: spaceCardEuropa,
  volcano: spaceCardShardbelt,
  stratosphere: spaceCardHelios,
  // Chapter 2 (11..20)
  red_mesa_rally: spaceCardObsidianRift,
  iron_fortress: spaceCardTempestCrown,
  pine_avalanche: spaceCardTitaniumCitadel,
  aurora_drift: spaceCardPrismExpanse,
  crimson_pagoda: spaceCardGravitasWell,
  mirage_dunes: spaceCardVesperRingworks,
  cyber_grid: spaceCardMyceliumDeep,
  maelstrom_dive: spaceCardNovaScar,
  magma_ridge: spaceCardEclipseBazaar,
  solar_ring: spaceCardEventHorizon,
  // Chapter 3 (21..30)
  obsidian_canyon: spaceCardQuantumReef,
  bunker_gauntlet: spaceCardChronosArray,
  thunder_peaks: spaceCardPhantomNebula,
  frostbite_chasm: spaceCardLeviathanGraveyard,
  amber_metropolis: spaceCardSolarFurnace,
  sirocco_sprint: spaceCardFractureDimension,
  midnight_overdrive: spaceCardAncientArk,
  kraken_trench: spaceCardMagnetarPassage,
  inferno_core: spaceCardSilentSingularity,
  zenith_orbit: spaceCardGalacticCrown,
};

export function getMapCardArt(map: Pick<MapDef, 'id' | 'theme'>): string {
  return MAP_CARD_ART[map.id] ?? MAP_THEME_ART[map.theme] ?? mapCardCanyonDry;
}
