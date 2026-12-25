import type { MapId } from './airCatalog';

type SpacePreview = {
  id: MapId;
  sky: string;
  nebula: string;
  planet: string;
  accent: string;
  horizon: string;
  scene: string;
};

const PREVIEWS: SpacePreview[] = [
  { id: 'canyon', sky: '#071a36', nebula: '#1b718a', planet: '#b7dbea', accent: '#46eaff', horizon: '#102d48', scene: 'canyon' },
  { id: 'emerald_bay', sky: '#180d20', nebula: '#9b3044', planet: '#ff9b67', accent: '#ff714d', horizon: '#30151f', scene: 'volcano' },
  { id: 'alpine', sky: '#071a2a', nebula: '#1c6b85', planet: '#8bb8d1', accent: '#45e8f4', horizon: '#172d3a', scene: 'foundry' },
  { id: 'glacier', sky: '#061d3b', nebula: '#247d9d', planet: '#b8efff', accent: '#83f7e9', horizon: '#123854', scene: 'ice' },
  { id: 'sunset_city', sky: '#062b35', nebula: '#187c72', planet: '#90e7c7', accent: '#8dffd0', horizon: '#123d38', scene: 'jungle' },
  { id: 'sahara', sky: '#281424', nebula: '#9f4b4c', planet: '#f5b77b', accent: '#ffd17c', horizon: '#482536', scene: 'badlands' },
  { id: 'neon_city', sky: '#0b1234', nebula: '#493b8b', planet: '#b9c9ed', accent: '#6beaff', horizon: '#171c42', scene: 'city' },
  { id: 'storm_sea', sky: '#031b31', nebula: '#126b88', planet: '#79dce9', accent: '#a3f6ff', horizon: '#082d47', scene: 'ocean' },
  { id: 'volcano', sky: '#090f26', nebula: '#354d80', planet: '#9aaed1', accent: '#ffb76a', horizon: '#171d36', scene: 'asteroids' },
  { id: 'stratosphere', sky: '#060f2a', nebula: '#285e9a', planet: '#e8b96d', accent: '#ffe18a', horizon: '#111f3d', scene: 'orbital' },
  { id: 'red_mesa_rally', sky: '#100e29', nebula: '#41336d', planet: '#b0a0d4', accent: '#a78bfa', horizon: '#201a39', scene: 'canyon' },
  { id: 'iron_fortress', sky: '#071a37', nebula: '#164e86', planet: '#94c5ec', accent: '#4de4ff', horizon: '#0d2b4d', scene: 'storm' },
  { id: 'pine_avalanche', sky: '#09182d', nebula: '#315b79', planet: '#9ab8d2', accent: '#6beaff', horizon: '#172c43', scene: 'citadel' },
  { id: 'aurora_drift', sky: '#1b1040', nebula: '#7757a8', planet: '#e5c4ff', accent: '#8defff', horizon: '#34214e', scene: 'prism' },
  { id: 'crimson_pagoda', sky: '#110e39', nebula: '#51468d', planet: '#c4b8ff', accent: '#7deaff', horizon: '#211d4d', scene: 'gravity' },
  { id: 'mirage_dunes', sky: '#07162d', nebula: '#243c71', planet: '#c4b68a', accent: '#ffc876', horizon: '#182b4b', scene: 'ringworks' },
  { id: 'cyber_grid', sky: '#071b2a', nebula: '#225b57', planet: '#a7edda', accent: '#a48bff', horizon: '#112c30', scene: 'mycelium' },
  { id: 'maelstrom_dive', sky: '#06192f', nebula: '#204a82', planet: '#b7dff0', accent: '#6df0ff', horizon: '#0a2941', scene: 'nova' },
  { id: 'magma_ridge', sky: '#170b24', nebula: '#71324f', planet: '#efa18c', accent: '#ffc56d', horizon: '#321528', scene: 'bazaar' },
  { id: 'solar_ring', sky: '#020817', nebula: '#15254e', planet: '#a9b5d7', accent: '#78eaff', horizon: '#11172e', scene: 'singularity' },
  { id: 'obsidian_canyon', sky: '#071a36', nebula: '#1d5e83', planet: '#b7e5ef', accent: '#6cf3ff', horizon: '#102d48', scene: 'prism' },
  { id: 'bunker_gauntlet', sky: '#100e2b', nebula: '#374b7d', planet: '#d8bc8a', accent: '#ffd36f', horizon: '#1c2444', scene: 'ringworks' },
  { id: 'thunder_peaks', sky: '#120d31', nebula: '#563c94', planet: '#b8a8ed', accent: '#9b8cff', horizon: '#1c163f', scene: 'storm' },
  { id: 'frostbite_chasm', sky: '#051a2f', nebula: '#1e627e', planet: '#b3eaf5', accent: '#75f1ff', horizon: '#0c2e47', scene: 'ocean' },
  { id: 'amber_metropolis', sky: '#160c22', nebula: '#8e3f45', planet: '#ffca82', accent: '#ffe28b', horizon: '#2c142a', scene: 'orbital' },
  { id: 'sirocco_sprint', sky: '#12112c', nebula: '#51447d', planet: '#c4b8ff', accent: '#66e8ff', horizon: '#25203f', scene: 'canyon' },
  { id: 'midnight_overdrive', sky: '#070d29', nebula: '#353d78', planet: '#9fa9d9', accent: '#8feaff', horizon: '#111b39', scene: 'citadel' },
  { id: 'kraken_trench', sky: '#03162b', nebula: '#174d78', planet: '#9ed6e7', accent: '#52e7ff', horizon: '#0a2941', scene: 'nova' },
  { id: 'inferno_core', sky: '#03040d', nebula: '#33264b', planet: '#ba7d88', accent: '#b7a3ff', horizon: '#1e142c', scene: 'singularity' },
  { id: 'zenith_orbit', sky: '#050d28', nebula: '#21477d', planet: '#d9bb78', accent: '#ffe28a', horizon: '#10213e', scene: 'orbital' },
];

function sceneMarkup(scene: string, accent: string, horizon: string): string {
  switch (scene) {
    case 'canyon':
      return `<path d="M0 335 92 214 184 285 256 179 335 298 430 226 520 317 620 220 720 300 825 190 960 310V540H0Z" fill="${horizon}"/><path d="M0 408 125 310 235 380 345 290 460 395 580 300 700 390 815 285 960 390V540H0Z" fill="#08182d"/><path d="M330 400Q470 310 610 400" fill="none" stroke="${accent}" stroke-width="14" opacity=".8"/><path d="M0 470 960 430" stroke="${accent}" stroke-width="7" opacity=".9"/><path d="M140 305 165 260 195 308 165 320Z M752 318 785 260 819 320 784 333Z" fill="${accent}" opacity=".65"/>`;
    case 'volcano':
      return `<path d="M0 420 140 330 260 370 420 170 590 385 700 315 820 385 960 290V540H0Z" fill="${horizon}"/><path d="M330 265 420 170 515 280 472 270 445 303 420 286 390 310Z" fill="${accent}" opacity=".9"/><path d="M0 463Q180 422 320 470T640 462T960 440V540H0Z" fill="#170d1b"/><path d="M0 488Q170 460 300 495T610 490T960 468" fill="none" stroke="${accent}" stroke-width="8" opacity=".8"/>`;
    case 'foundry':
      return `<g stroke="${accent}" stroke-width="12" fill="none" opacity=".82"><path d="M100 420V225H360V420M130 260H330M130 325H330M160 225V420M300 225V420"/><path d="M610 420V165H865V420M640 205H835M640 280H835M680 165V420M810 165V420"/><path d="M470 175V380M470 185H580M535 185V300M470 300 555 350"/></g><path d="M0 448H960V540H0Z" fill="${horizon}"/><path d="M80 450 250 430 400 450 590 420 820 450" fill="none" stroke="#91b9cd" stroke-width="9"/>`;
    case 'ice':
      return `<path d="M0 430 90 300 185 360 295 155 400 370 510 215 610 365 720 165 845 350 960 245V540H0Z" fill="${horizon}"/><path d="M90 300 185 360 295 155 260 345 190 390Z M510 215 610 365 720 165 685 340 610 390Z" fill="${accent}" opacity=".36"/><path d="M0 465Q220 420 410 470T780 450T960 465" fill="none" stroke="${accent}" stroke-width="10"/><path d="M110 245Q300 150 490 230T870 205" fill="none" stroke="#80ffc9" stroke-width="7" opacity=".55"/>`;
    case 'jungle':
      return `<path d="M0 420Q90 270 210 370T420 330T650 370T960 300V540H0Z" fill="${horizon}"/><g fill="${accent}" opacity=".58"><path d="M90 405Q105 255 145 185Q195 260 180 405Z"/><path d="M260 415Q290 235 345 145Q400 245 385 415Z"/><path d="M690 425Q700 255 760 170Q820 270 805 425Z"/><path d="M835 420Q850 300 900 235Q945 310 930 420Z"/></g><g fill="#e1fff0" opacity=".78"><circle cx="145" cy="210" r="20"/><circle cx="345" cy="168" r="25"/><circle cx="760" cy="193" r="22"/></g><path d="M0 492Q240 445 480 490T960 475" fill="none" stroke="#74e9c4" stroke-width="7"/>`;
    case 'badlands':
      return `<path d="M0 390 145 290 250 360 370 230 515 375 665 260 800 355 960 255V540H0Z" fill="${horizon}"/><path d="M0 455Q135 380 270 445T545 440T810 420T960 438V540H0Z" fill="#24172b"/><path d="M90 430Q200 390 310 430T540 427T780 410T960 425" fill="none" stroke="${accent}" stroke-width="9"/><path d="M380 230 420 188 462 248" fill="none" stroke="#ffd99d" stroke-width="8" opacity=".7"/>`;
    case 'city':
      return `<g fill="${horizon}" stroke="${accent}" stroke-width="4"><path d="M45 450V300H125V450ZM145 450V220H235V450ZM255 450V275H330V450ZM360 450V170H455V450ZM485 450V245H560V450ZM590 450V195H685V450ZM710 450V285H800V450ZM825 450V225H915V450Z"/></g><g fill="${accent}" opacity=".75">${Array.from({length:28},(_,i)=>`<rect x="${62+(i%7)*122}" y="${320+Math.floor(i/7)*34}" width="12" height="10"/>`).join('')}</g><path d="M0 475H960" stroke="#6beaff" stroke-width="8"/>`;
    case 'ocean':
      return `<path d="M0 320Q180 260 345 330T680 320T960 305V540H0Z" fill="${horizon}"/><path d="M0 385Q210 325 420 390T840 375T960 390" fill="none" stroke="${accent}" stroke-width="10" opacity=".8"/><path d="M110 345Q180 220 255 345M690 345Q765 205 845 345" fill="none" stroke="#baf8ff" stroke-width="16" opacity=".7"/><g fill="${accent}" opacity=".62"><circle cx="220" cy="435" r="8"/><circle cx="285" cy="465" r="6"/><circle cx="720" cy="440" r="9"/><circle cx="790" cy="468" r="6"/></g>`;
    case 'asteroids':
      return `<g fill="${horizon}" stroke="${accent}" stroke-width="4"><path d="M30 265 68 200 142 184 188 238 160 300 80 315Z"/><path d="M310 330 354 245 445 225 510 275 492 365 390 385Z"/><path d="M675 210 730 125 810 140 856 220 820 290 725 275Z"/><path d="M820 390 850 340 915 345 945 405 920 455 850 448Z"/></g><path d="M0 468 960 420" stroke="${accent}" stroke-width="7" opacity=".7"/><path d="M455 380V250H540V380M440 280H555" stroke="#c6d9eb" stroke-width="10" fill="none"/>`;
    case 'storm':
      return `<path d="M0 250Q130 120 275 220T560 210T960 160" fill="none" stroke="${accent}" stroke-width="24" opacity=".28"/><path d="M0 320Q180 180 350 280T720 220T960 250" fill="none" stroke="#b8dfff" stroke-width="8" opacity=".5"/><path d="M420 150 390 260 455 242 420 340" fill="none" stroke="#fff0a8" stroke-width="12"/><path d="M0 440Q240 390 480 430T960 395V540H0Z" fill="${horizon}"/><path d="M90 390V280H160V390M790 395V235H870V395" fill="none" stroke="${accent}" stroke-width="12"/>`;
    case 'citadel':
      return `<path d="M0 430V300H120V220H260V300H360V180H520V300H650V230H800V305H960V540H0Z" fill="${horizon}"/><g stroke="${accent}" stroke-width="8" fill="none"><path d="M80 300V185H280V300M355 300V125H535V300M660 305V175H830V305"/><path d="M95 220H260M370 205H520M675 230H815"/></g><circle cx="455" cy="210" r="95" fill="none" stroke="${accent}" stroke-width="8" opacity=".6"/>`;
    case 'prism':
      return `<path d="M0 445 80 350 180 420 300 185 405 415 510 130 650 420 770 200 890 405 960 340V540H0Z" fill="${horizon}"/><g fill="${accent}" opacity=".28"><path d="M300 185 350 385 405 415Z"/><path d="M510 130 570 385 650 420Z"/><path d="M770 200 820 380 890 405Z"/></g><path d="M0 475Q250 425 480 470T960 440" stroke="#e9ddff" stroke-width="8" fill="none"/>`;
    case 'gravity':
      return `<ellipse cx="480" cy="300" rx="300" ry="115" fill="none" stroke="${accent}" stroke-width="22" opacity=".42"/><ellipse cx="480" cy="300" rx="220" ry="82" fill="none" stroke="#ffffff" stroke-width="5" opacity=".72"/><circle cx="480" cy="300" r="72" fill="${horizon}" stroke="${accent}" stroke-width="12"/><path d="M0 450Q240 365 480 450T960 420V540H0Z" fill="${horizon}"/><path d="M90 400Q250 230 430 405T820 385" fill="none" stroke="${accent}" stroke-width="11"/>`;
    case 'ringworks':
      return `<ellipse cx="490" cy="280" rx="390" ry="150" fill="none" stroke="${accent}" stroke-width="28" opacity=".75"/><ellipse cx="490" cy="280" rx="320" ry="115" fill="none" stroke="#9dbbd6" stroke-width="10" opacity=".5"/><g stroke="#c1d9f0" stroke-width="10"><path d="M490 130V430M120 280H850M230 175 740 390M230 390 740 175"/></g><path d="M0 470H960" stroke="${accent}" stroke-width="10"/>`;
    case 'mycelium':
      return `<path d="M0 430Q150 340 300 415T600 390T960 380V540H0Z" fill="${horizon}"/><g fill="${accent}" opacity=".62"><path d="M130 430V300Q55 270 70 220Q155 200 170 260Q240 210 260 270Q250 330 185 330V430Z"/><path d="M610 420V260Q540 220 565 175Q650 165 680 225Q760 185 780 250Q760 310 685 300V420Z"/></g><g fill="#e1d7ff" opacity=".82"><circle cx="80" cy="190" r="8"/><circle cx="285" cy="220" r="7"/><circle cx="555" cy="145" r="9"/><circle cx="810" cy="215" r="8"/><circle cx="870" cy="275" r="5"/></g><path d="M0 480Q240 450 480 480T960 460" stroke="#a48bff" stroke-width="8" fill="none"/>`;
    case 'nova':
      return `<circle cx="760" cy="155" r="115" fill="${accent}" opacity=".34"/><path d="M740 40 705 150 770 120 735 250 835 145" fill="none" stroke="#ffca93" stroke-width="13"/><path d="M0 390 105 310 220 390 350 285 500 390 650 275 800 390 960 295V540H0Z" fill="${horizon}"/><g fill="${accent}" opacity=".65"><circle cx="150" cy="195" r="12"/><circle cx="420" cy="235" r="8"/><circle cx="585" cy="145" r="10"/><circle cx="895" cy="280" r="13"/></g><path d="M0 470Q260 425 480 470T960 440" stroke="#ff906e" stroke-width="9" fill="none"/>`;
    case 'bazaar':
      return `<g fill="${horizon}" stroke="${accent}" stroke-width="5"><path d="M40 435V280H135V435ZM160 435V215H250V435ZM275 435V300H355V435ZM600 435V245H690V435ZM720 435V190H830V435ZM850 435V285H925V435Z"/></g><g fill="${accent}" opacity=".7"><path d="M150 215 205 160 260 215Z M710 190 775 128 840 190Z"/><circle cx="210" cy="278" r="8"/><circle cx="770" cy="260" r="8"/></g><path d="M0 485Q240 440 480 485T960 465" stroke="#ff9b67" stroke-width="12" fill="none"/>`;
    case 'singularity':
      return `<circle cx="500" cy="270" r="84" fill="#03040a" stroke="${accent}" stroke-width="8"/><ellipse cx="500" cy="270" rx="280" ry="105" fill="none" stroke="${accent}" stroke-width="22" opacity=".7" transform="rotate(-18 500 270)"/><ellipse cx="500" cy="270" rx="345" ry="128" fill="none" stroke="#9b7cfb" stroke-width="9" opacity=".55" transform="rotate(18 500 270)"/><path d="M0 430 120 370 245 430 355 350 490 440 620 355 760 430 890 350 960 395V540H0Z" fill="${horizon}"/><path d="M0 485 960 455" stroke="${accent}" stroke-width="7" fill="none"/>`;
    default:
      return `<circle cx="480" cy="330" r="125" fill="none" stroke="${accent}" stroke-width="18" opacity=".85"/><path d="M0 450 160 380 300 440 450 355 610 430 760 360 960 425V540H0Z" fill="${horizon}"/><path d="M0 470H960" stroke="${accent}" stroke-width="8"/><g fill="#b5cbe4"><rect x="150" y="350" width="100" height="72"/><rect x="710" y="345" width="150" height="77"/></g><g fill="${accent}"><rect x="160" y="325" width="14" height="112"/><rect x="190" y="325" width="14" height="112"/><rect x="220" y="325" width="14" height="112"/><rect x="730" y="320" width="14" height="120"/><rect x="760" y="320" width="14" height="120"/><rect x="790" y="320" width="14" height="120"/></g>`;
  }
}

function createPreview(preview: SpacePreview): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${preview.sky}"/><stop offset="1" stop-color="${preview.nebula}"/></linearGradient>
      <radialGradient id="glow"><stop stop-color="${preview.accent}" stop-opacity=".62"/><stop offset="1" stop-color="${preview.accent}" stop-opacity="0"/></radialGradient>
      <linearGradient id="track" x2="0" y2="1"><stop stop-color="${preview.accent}"/><stop offset="1" stop-color="#14213c"/></linearGradient>
    </defs>
    <rect width="960" height="540" fill="url(#sky)"/>
    <ellipse cx="760" cy="170" rx="300" ry="180" fill="url(#glow)"/>
    <g fill="#fff" opacity=".76">${Array.from({length:52},(_,i)=>`<circle cx="${(i*173+31)%960}" cy="${(i*97+21)%250}" r="${i%7===0?2.3:1.2}"/>`).join('')}</g>
    <circle cx="715" cy="160" r="100" fill="${preview.planet}" opacity=".9"/>
    <path d="M600 154Q710 62 830 130" stroke="${preview.accent}" stroke-width="8" fill="none" opacity=".8"/>
    <path d="M0 350Q250 300 480 352T960 330V540H0Z" fill="${preview.horizon}" opacity=".55"/>
    ${sceneMarkup(preview.scene,preview.accent,preview.horizon)}
    <path d="M0 500Q240 465 480 482T960 455" stroke="url(#track)" stroke-width="15" fill="none" opacity=".92"/>
    <path d="M0 500Q240 465 480 482T960 455" stroke="#effcff" stroke-width="2.5" stroke-dasharray="24 20" fill="none" opacity=".75"/>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const spaceCardLumen = createPreview(PREVIEWS[0]);
export const spaceCardCinder = createPreview(PREVIEWS[1]);
export const spaceCardAstra = createPreview(PREVIEWS[2]);
export const spaceCardCryo = createPreview(PREVIEWS[3]);
export const spaceCardVerdant = createPreview(PREVIEWS[4]);
export const spaceCardRedshift = createPreview(PREVIEWS[5]);
export const spaceCardNacre = createPreview(PREVIEWS[6]);
export const spaceCardEuropa = createPreview(PREVIEWS[7]);
export const spaceCardShardbelt = createPreview(PREVIEWS[8]);
export const spaceCardHelios = createPreview(PREVIEWS[9]);
export const spaceCardObsidianRift = createPreview(PREVIEWS[10]);
export const spaceCardTempestCrown = createPreview(PREVIEWS[11]);
export const spaceCardTitaniumCitadel = createPreview(PREVIEWS[12]);
export const spaceCardPrismExpanse = createPreview(PREVIEWS[13]);
export const spaceCardGravitasWell = createPreview(PREVIEWS[14]);
export const spaceCardVesperRingworks = createPreview(PREVIEWS[15]);
export const spaceCardMyceliumDeep = createPreview(PREVIEWS[16]);
export const spaceCardNovaScar = createPreview(PREVIEWS[17]);
export const spaceCardEclipseBazaar = createPreview(PREVIEWS[18]);
export const spaceCardEventHorizon = createPreview(PREVIEWS[19]);
export const spaceCardQuantumReef = createPreview(PREVIEWS[20]);
export const spaceCardChronosArray = createPreview(PREVIEWS[21]);
export const spaceCardPhantomNebula = createPreview(PREVIEWS[22]);
export const spaceCardLeviathanGraveyard = createPreview(PREVIEWS[23]);
export const spaceCardSolarFurnace = createPreview(PREVIEWS[24]);
export const spaceCardFractureDimension = createPreview(PREVIEWS[25]);
export const spaceCardAncientArk = createPreview(PREVIEWS[26]);
export const spaceCardMagnetarPassage = createPreview(PREVIEWS[27]);
export const spaceCardSilentSingularity = createPreview(PREVIEWS[28]);
export const spaceCardGalacticCrown = createPreview(PREVIEWS[29]);

export const SPACE_MAP_CARD_ART: Partial<Record<MapId, string>> = {
  canyon: spaceCardLumen,
  emerald_bay: spaceCardCinder,
  alpine: spaceCardAstra,
  glacier: spaceCardCryo,
  sunset_city: spaceCardVerdant,
  sahara: spaceCardRedshift,
  neon_city: spaceCardNacre,
  storm_sea: spaceCardEuropa,
  volcano: spaceCardShardbelt,
  stratosphere: spaceCardHelios,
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
