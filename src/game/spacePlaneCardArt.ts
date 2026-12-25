import type { PlaneId } from './airCatalog';

type AircraftPreview = {
  id: PlaneId;
  code: string;
  body: string;
  shade: string;
  accent: string;
  exhaust: string;
  wing: string;
  engines: 1 | 2 | 4;
  hardpoints: number;
};

const AIRCRAFT: AircraftPreview[] = [
  { id: 'strizh_1', code: 'SP-01', body: '#91b8d2', shade: '#17334f', accent: '#62eaff', exhaust: '#39e9ff', wing: 'needle', engines: 1, hardpoints: 0 },
  { id: 'korsar_2', code: 'CR-02', body: '#8b9daf', shade: '#26374b', accent: '#ffbd73', exhaust: '#ff9556', wing: 'twinboom', engines: 2, hardpoints: 0 },
  { id: 'typhoon_s', code: 'TS-03', body: '#80b4d2', shade: '#244762', accent: '#56e5ff', exhaust: '#38bdf8', wing: 'swept', engines: 2, hardpoints: 2 },
  { id: 'yastreb_m', code: 'YZ-04', body: '#b3c1cf', shade: '#455d72', accent: '#ff705f', exhaust: '#ff705f', wing: 'canard', engines: 2, hardpoints: 2 },
  { id: 'valkyrie_gt', code: 'VN-05', body: '#59778e', shade: '#152e46', accent: '#b9a2ff', exhaust: '#a78bfa', wing: 'forward', engines: 2, hardpoints: 4 },
  { id: 'buran_9', code: 'BR-06', body: '#a44a53', shade: '#3b263c', accent: '#ffc06d', exhaust: '#ff6b43', wing: 'heavy', engines: 4, hardpoints: 4 },
  { id: 'phantom_x', code: 'PX-07', body: '#657487', shade: '#1e293b', accent: '#5de2ff', exhaust: '#5de2ff', wing: 'diamond', engines: 2, hardpoints: 4 },
  { id: 'mirage_v', code: 'MV-08', body: '#7fa4d1', shade: '#1a355a', accent: '#4d9dff', exhaust: '#4d9dff', wing: 'delta', engines: 1, hardpoints: 2 },
  { id: 'thunder_s', code: 'GS-09', body: '#65617e', shade: '#23253e', accent: '#c2a1ff', exhaust: '#b68cff', wing: 'wide', engines: 4, hardpoints: 4 },
  { id: 'sokol_x_gold', code: 'SO-10', body: '#515563', shade: '#121722', accent: '#ffd66e', exhaust: '#ffd66e', wing: 'hyper', engines: 2, hardpoints: 4 },
];

function wingMarkup(shape: string): string {
  const paths: Record<string, string> = {
    needle: 'M400 250 L455 290 L690 345 L465 360 L430 405 L370 405 L335 360 L110 345 L345 290Z',
    twinboom: 'M400 250 L450 275 L735 330 L690 365 L455 350 L445 415 L355 415 L345 350 L110 365 L65 330 L350 275Z',
    swept: 'M400 255 L455 285 L720 370 L475 350 L445 410 L355 410 L325 350 L80 370 L345 285Z',
    canard: 'M400 250 L455 280 L685 350 L480 355 L450 410 L350 410 L320 355 L115 350 L345 280Z',
    forward: 'M400 260 L445 285 L700 250 L650 320 L460 355 L430 410 L370 410 L340 355 L150 320 L100 250 L355 285Z',
    heavy: 'M400 245 L470 280 L760 320 L740 390 L485 370 L460 440 L340 440 L315 370 L60 390 L40 320 L330 280Z',
    diamond: 'M400 245 L455 285 L680 310 L510 375 L430 420 L370 420 L290 375 L120 310 L345 285Z',
    delta: 'M400 240 L465 285 L720 405 L455 385 L420 430 L380 430 L345 385 L80 405 L335 285Z',
    wide: 'M400 250 L475 285 L770 330 L755 385 L485 365 L455 435 L345 435 L315 365 L45 385 L30 330 L325 285Z',
    hyper: 'M400 230 L480 280 L735 350 L470 365 L420 430 L380 430 L330 365 L65 350 L320 280Z',
  };
  return paths[shape] ?? paths.swept;
}

function renderAircraft(item: AircraftPreview): string {
  const engineX = item.engines === 1 ? [400] : item.engines === 2 ? [350, 450] : [310, 370, 430, 490];
  const flames = engineX.map((x, i) => `<path d="M${x-13} 421 Q${x} 455 ${x+13} 421 Q${x} 470 ${x-13} 421Z" fill="${item.exhaust}" opacity="${0.72 + (i % 2) * 0.12}"/>`).join('');
  const engines = engineX.map((x) => `<ellipse cx="${x}" cy="414" rx="22" ry="15" fill="#080d16" stroke="${item.accent}" stroke-width="4"/><ellipse cx="${x}" cy="414" rx="9" ry="7" fill="${item.exhaust}" opacity=".72"/>`).join('');
  const missiles = Array.from({length:item.hardpoints},(_,i)=>{
    const x = item.hardpoints === 2 ? (i===0?270:530) : [240,310,490,560][i];
    return `<g transform="translate(${x} 0)"><path d="M0 315 -8 353 0 370 8 353Z" fill="#dbe7f0" stroke="${item.accent}" stroke-width="2"/><path d="M-8 347 -20 355 0 354 20 355 8 347Z" fill="${item.shade}"/></g>`;
  }).join('');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520">
    <defs>
      <linearGradient id="bg" x2="0" y2="1"><stop stop-color="#081326"/><stop offset="1" stop-color="#172b47"/></linearGradient>
      <linearGradient id="hull" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#edf6ff"/><stop offset=".18" stop-color="${item.body}"/><stop offset=".7" stop-color="${item.shade}"/><stop offset="1" stop-color="#101724"/></linearGradient>
      <radialGradient id="aura"><stop stop-color="${item.accent}" stop-opacity=".42"/><stop offset="1" stop-color="${item.accent}" stop-opacity="0"/></radialGradient>
      <linearGradient id="glass" x2="0" y2="1"><stop stop-color="#dcfbff" stop-opacity=".9"/><stop offset="1" stop-color="#15385a" stop-opacity=".82"/></linearGradient>
    </defs>
    <rect width="800" height="520" rx="32" fill="url(#bg)"/>
    <ellipse cx="400" cy="300" rx="330" ry="195" fill="url(#aura)"/>
    <g fill="#e5f4ff" opacity=".7"><circle cx="92" cy="88" r="2"/><circle cx="185" cy="150" r="1.5"/><circle cx="620" cy="92" r="2"/><circle cx="735" cy="205" r="1.4"/><circle cx="110" cy="380" r="1.6"/><circle cx="685" cy="430" r="2"/></g>
    <ellipse cx="400" cy="455" rx="230" ry="24" fill="#050b15" opacity=".5"/>
    <path d="${wingMarkup(item.wing)}" fill="url(#hull)" stroke="${item.accent}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M400 100 Q423 135 425 230 L430 365 400 430 370 365 375 230 Q377 135 400 100Z" fill="url(#hull)" stroke="#d8e8f4" stroke-width="3"/>
    <path d="M400 112 411 220 408 355 400 408 392 355 389 220Z" fill="${item.accent}" opacity=".22"/>
    <path d="M400 128 412 242 400 280 388 242Z" fill="url(#glass)" stroke="#e8fbff" stroke-width="3"/>
    <path d="M400 250 400 402" stroke="${item.accent}" stroke-width="5" opacity=".85"/>
    <path d="M170 341 330 322M630 341 470 322M250 370 350 352M550 370 450 352" stroke="#eaf7ff" stroke-opacity=".44" stroke-width="4" fill="none"/>
    <path d="M400 280 455 290 505 340M400 280 345 290 295 340" stroke="${item.accent}" stroke-width="3" fill="none" opacity=".75"/>
    ${missiles}
    ${engines}
    ${flames}
    <g fill="none" stroke="${item.accent}" stroke-width="3" opacity=".9"><path d="M245 350 290 368M555 350 510 368"/><path d="M370 395 350 410M430 395 450 410"/></g>
    <text x="400" y="494" text-anchor="middle" fill="#dcecf8" font-family="Arial,sans-serif" font-size="18" letter-spacing="5" opacity=".72">${item.code} // ORBITAL FLIGHT SYSTEMS</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const SPACE_PLANE_CARD_ART: Record<PlaneId, { src: string; tintClass: string }> = Object.fromEntries(
  AIRCRAFT.map((plane) => [plane.id, { src: renderAircraft(plane), tintClass: '' }])
) as Record<PlaneId, { src: string; tintClass: string }>;
