import * as THREE from 'three';
import type { MapDef } from './airCatalog';

export const SPACE_SKY_DOME_RADIUS = 9000;
export const PLANET_SURFACE_TEXTURE_WIDTH = 1536;
export const PLANET_SURFACE_TEXTURE_HEIGHT = 768;

export type CelestialBodyKind = 'rocky' | 'ice' | 'gas' | 'crystal' | 'blackhole' | 'star';
export type SpaceStructureKind = 'shipyard' | 'ring_station' | 'crystal_reef' | 'citadel' | 'solar_array' | 'chrono' | 'ark' | 'wreckage' | 'magnetar' | 'crown';

export interface SpaceEnvironmentTextures {
  skyOrbital: THREE.Texture | null;
  orbitalGateHull: THREE.Texture | null;
  satelliteSolarGold: THREE.Texture | null;
  earthOrbit: THREE.Texture | null;
  obsFuturistic: THREE.Texture | null;
  obsSolarBronze: THREE.Texture | null;
  obsHydroSteel: THREE.Texture | null;
  canyonRock?: THREE.Texture | null;
  volcanoBasalt?: THREE.Texture | null;
  glacierIce?: THREE.Texture | null;
  bumpTex: THREE.Texture;
}

export interface SpaceWorldProfile {
  name: string;
  archetype: string;
  body: CelestialBodyKind;
  structure: SpaceStructureKind;
  primary: number;
  secondary: number;
  accent: number;
  atmosphere: number;
  debris: boolean;
  rings: boolean;
}

const PROFILES: SpaceWorldProfile[] = [
  { name: 'Lumen Asteroid Frontier', archetype: 'floating basalt asteroid cathedral', body: 'rocky', structure: 'ring_station', primary: 0x344c6d, secondary: 0x111b35, accent: 0x48eaff, atmosphere: 0x397dce, debris: true, rings: true },
  { name: 'Ashen Moon', archetype: 'volcanic moon and plasma vents', body: 'rocky', structure: 'citadel', primary: 0x512d3b, secondary: 0x180d20, accent: 0xff744e, atmosphere: 0xf05a4f, debris: true, rings: false },
  { name: 'Astra Shipyards', archetype: 'industrial orbital shipyard and dry docks', body: 'gas', structure: 'shipyard', primary: 0x385b79, secondary: 0x101d32, accent: 0x42dfff, atmosphere: 0x2d98c4, debris: true, rings: true },
  { name: 'Cryo Halo', archetype: 'fractured ice moon and aurora', body: 'ice', structure: 'crystal_reef', primary: 0x4589ad, secondary: 0x0a2947, accent: 0x86fff2, atmosphere: 0x55caff, debris: true, rings: false },
  { name: 'Eden-9', archetype: 'bioluminescent exoplanet canopy in orbit', body: 'rocky', structure: 'ring_station', primary: 0x236e69, secondary: 0x071f2b, accent: 0x83ffd2, atmosphere: 0x34dbb5, debris: false, rings: true },
  { name: 'Sirocco Belt', archetype: 'sandstone moon fragments in a dust belt', body: 'rocky', structure: 'wreckage', primary: 0x99623c, secondary: 0x2a1726, accent: 0xffc66d, atmosphere: 0xd89552, debris: true, rings: false },
  { name: 'Neon Vertical', archetype: 'orbital megacity towers and skybridges', body: 'rocky', structure: 'citadel', primary: 0x3e438a, secondary: 0x0a1031, accent: 0x65eaff, atmosphere: 0x7164d9, debris: false, rings: true },
  { name: 'Pelagic Abyss', archetype: 'ocean moon with submerged orbital vents', body: 'ice', structure: 'magnetar', primary: 0x155d83, secondary: 0x031b31, accent: 0x55eaff, atmosphere: 0x258fc7, debris: true, rings: false },
  { name: 'Asterion Refinery', archetype: 'asteroid refinery and mining platforms', body: 'rocky', structure: 'shipyard', primary: 0x626e80, secondary: 0x111827, accent: 0xffb35f, atmosphere: 0x647da1, debris: true, rings: false },
  { name: 'Helios Gate', archetype: 'solar collectors and an enormous orbital gate', body: 'star', structure: 'solar_array', primary: 0xe9a94f, secondary: 0x392c42, accent: 0xffe29b, atmosphere: 0xffae55, debris: false, rings: true },
  { name: 'Obsidian Rift', archetype: 'black glass moon split by a violet spatial rift', body: 'rocky', structure: 'chrono', primary: 0x282443, secondary: 0x080a1b, accent: 0xb18cff, atmosphere: 0x6749d5, debris: true, rings: false },
  { name: 'Tempest-12', archetype: 'striped gas giant and lightning superstorm', body: 'gas', structure: 'magnetar', primary: 0x92614c, secondary: 0x252447, accent: 0xffd17c, atmosphere: 0xe28c62, debris: true, rings: true },
  { name: 'Fortress of the Void', archetype: 'armoured orbital fortress and shield arrays', body: 'rocky', structure: 'citadel', primary: 0x536178, secondary: 0x111827, accent: 0xff5d67, atmosphere: 0x46618e, debris: false, rings: true },
  { name: 'Prism Expanse', archetype: 'giant refractive crystal formations in deep nebula', body: 'crystal', structure: 'crystal_reef', primary: 0x7957b6, secondary: 0x17122d, accent: 0x83efff, atmosphere: 0xa579e8, debris: true, rings: false },
  { name: 'Gravity Lens', archetype: 'gravitational lensing rings and floating platforms', body: 'blackhole', structure: 'ring_station', primary: 0x33365d, secondary: 0x060817, accent: 0x73ecff, atmosphere: 0xa78bfa, debris: false, rings: true },
  { name: 'Asteria Habitat', archetype: 'rotating orbital habitat ring and spokes', body: 'rocky', structure: 'ring_station', primary: 0x526d7d, secondary: 0x101b2c, accent: 0x72e7ff, atmosphere: 0x498ab5, debris: false, rings: true },
  { name: 'Mycelium Deep', archetype: 'cavernous asteroid with glowing alien fungal growth', body: 'crystal', structure: 'crystal_reef', primary: 0x49477a, secondary: 0x100d2b, accent: 0xc3a3ff, atmosphere: 0x7d6de0, debris: true, rings: false },
  { name: 'Nova Graveyard', archetype: 'derelict starships and torn solar sails', body: 'rocky', structure: 'wreckage', primary: 0x56647b, secondary: 0x101827, accent: 0xff9f7b, atmosphere: 0x8e78bc, debris: true, rings: false },
  { name: 'Magma Bazaar', archetype: 'alien floating bazaar above a molten moon', body: 'rocky', structure: 'ark', primary: 0x733e4a, secondary: 0x210d25, accent: 0xffbd67, atmosphere: 0xd96756, debris: false, rings: true },
  { name: 'Event Horizon', archetype: 'black hole photon ring and accretion disk', body: 'blackhole', structure: 'ring_station', primary: 0x11162e, secondary: 0x02030a, accent: 0x68dfff, atmosphere: 0x7b62d8, debris: true, rings: true },
  { name: 'Quantum Reef', archetype: 'crystalline mineral reef drifting in a nebula', body: 'crystal', structure: 'crystal_reef', primary: 0x3c758e, secondary: 0x07192f, accent: 0x79f4ff, atmosphere: 0x56b9e8, debris: true, rings: false },
  { name: 'Chronos Array', archetype: 'clockwork megastructure with rotating gears', body: 'rocky', structure: 'chrono', primary: 0x84704b, secondary: 0x1c1b35, accent: 0xffd16e, atmosphere: 0x9676a7, debris: false, rings: true },
  { name: 'Ghost Nebula', archetype: 'purple nebula and derelict silhouettes', body: 'gas', structure: 'wreckage', primary: 0x5c4b8c, secondary: 0x100b2c, accent: 0xb69cff, atmosphere: 0x795cd0, debris: true, rings: false },
  { name: 'Leviathan Ossuary', archetype: 'colossal alien skeletons and frozen orbital remains', body: 'ice', structure: 'ark', primary: 0x8ba9b7, secondary: 0x15243c, accent: 0x9cf7ff, atmosphere: 0x65b7d7, debris: true, rings: false },
  { name: 'Solar Furnace', archetype: 'close star with collector shields and flare lanes', body: 'star', structure: 'solar_array', primary: 0xffaa52, secondary: 0x491e36, accent: 0xffe6a1, atmosphere: 0xff754f, debris: false, rings: true },
  { name: 'Broken Dimension', archetype: 'fractured space-time slabs and phase gates', body: 'crystal', structure: 'chrono', primary: 0x6052a1, secondary: 0x11102a, accent: 0x6ef4ff, atmosphere: 0x9b7aff, debris: true, rings: false },
  { name: 'Ancient Ark', archetype: 'world-sized alien mothership and hangar doors', body: 'rocky', structure: 'ark', primary: 0x59607c, secondary: 0x101426, accent: 0x8eeeff, atmosphere: 0x7568c3, debris: false, rings: true },
  { name: 'Magnetar Passage', archetype: 'magnetar with charged debris and field coils', body: 'star', structure: 'magnetar', primary: 0x3e719d, secondary: 0x07162c, accent: 0x8eeaff, atmosphere: 0x4fc4e8, debris: true, rings: false },
  { name: 'Silent Singularity', archetype: 'dark singularity with a distorted photon halo', body: 'blackhole', structure: 'ring_station', primary: 0x25243e, secondary: 0x03040c, accent: 0xe29cff, atmosphere: 0x7652b8, debris: true, rings: true },
  { name: 'Galactic Crown', archetype: 'galactic crown with seven orbital spires', body: 'gas', structure: 'crown', primary: 0x536b9c, secondary: 0x11142e, accent: 0xffdf8b, atmosphere: 0x6b8ee7, debris: true, rings: true },
];

export function getSpaceWorldProfile(index: number): SpaceWorldProfile {
  const safeIndex = Math.max(1, Math.min(PROFILES.length, Math.floor(index || 1)));
  return PROFILES[safeIndex - 1];
}

function seededRandom(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function hex(value: number): string {
  return `#${value.toString(16).padStart(6, '0')}`;
}

function registerSpaceTexture(worldGroup: THREE.Group, texture: THREE.Texture): THREE.Texture {
  const resources = (worldGroup.userData.spaceGeneratedTextures as THREE.Texture[] | undefined) ?? [];
  resources.push(texture);
  worldGroup.userData.spaceGeneratedTextures = resources;
  return texture;
}

type NoiseLayer = { width: number; height: number; values: Float32Array };

function makeNoiseLayers(seed: number): NoiseLayer[] {
  const random = seededRandom(seed);
  return [4, 8, 16, 32, 64, 128].map((width) => {
    const height = Math.max(2, Math.floor(width / 2));
    const values = new Float32Array(width * height);
    for (let i = 0; i < values.length; i++) values[i] = random();
    return { width, height, values };
  });
}

function smooth01(value: number): number {
  const x = THREE.MathUtils.clamp(value, 0, 1);
  return x * x * (3 - 2 * x);
}

function sampleNoise(layer: NoiseLayer, u: number, v: number): number {
  const x = (u - Math.floor(u)) * layer.width;
  const y = THREE.MathUtils.clamp(v, 0, 0.999999) * (layer.height - 1);
  const x0 = Math.floor(x) % layer.width;
  const x1 = (x0 + 1) % layer.width;
  const y0 = Math.floor(y);
  const y1 = Math.min(layer.height - 1, y0 + 1);
  const tx = smooth01(x - Math.floor(x));
  const ty = smooth01(y - y0);
  const a = layer.values[y0 * layer.width + x0];
  const b = layer.values[y0 * layer.width + x1];
  const c = layer.values[y1 * layer.width + x0];
  const d = layer.values[y1 * layer.width + x1];
  const top = THREE.MathUtils.lerp(a, b, tx);
  const bottom = THREE.MathUtils.lerp(c, d, tx);
  return THREE.MathUtils.lerp(top, bottom, ty);
}

function fractalNoise(layers: NoiseLayer[], u: number, v: number): number {
  const weights = [0.42, 0.25, 0.15, 0.09, 0.055, 0.035];
  let total = 0;
  let weightTotal = 0;
  for (let i = 0; i < layers.length; i++) {
    const weight = weights[i] ?? 0.02;
    total += sampleNoise(layers[i], u, v) * weight;
    weightTotal += weight;
  }
  return total / weightTotal;
}

function rgba(color: THREE.Color, alpha: number): [number, number, number, number] {
  return [
    Math.round(THREE.MathUtils.clamp(color.r, 0, 1) * 255),
    Math.round(THREE.MathUtils.clamp(color.g, 0, 1) * 255),
    Math.round(THREE.MathUtils.clamp(color.b, 0, 1) * 255),
    Math.round(THREE.MathUtils.clamp(alpha, 0, 1) * 255),
  ];
}

function createSkyTexture(map: MapDef, source: THREE.Texture | null, worldGroup: THREE.Group): THREE.Texture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size * 2;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable for the space sky.');

  const profile = getSpaceWorldProfile(map.index);
  const random = seededRandom(map.index * 701 + 19);
  const layers = makeNoiseLayers(map.index * 73 + 29);
  const base = new THREE.Color(profile.secondary);
  const nebula = new THREE.Color(profile.accent);
  const atmosphere = new THREE.Color(profile.atmosphere);
  const sourceImage = source?.image as CanvasImageSource | undefined;
  const hasSourceImage = !!sourceImage;

  if (hasSourceImage) {
    // Keep rich, deep cosmic sapphire contrast while lifting crushed blacks so space pops like concept art.
    ctx.drawImage(sourceImage, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'screen';
    const liftGrad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    liftGrad.addColorStop(0, `rgba(${Math.round(atmosphere.r * 255)},${Math.round(atmosphere.g * 255)},${Math.round(atmosphere.b * 255)},0.09)`);
    liftGrad.addColorStop(0.5, `rgba(${Math.round(nebula.r * 255)},${Math.round(nebula.g * 255)},${Math.round(nebula.b * 255)},0.07)`);
    liftGrad.addColorStop(1, `rgba(${Math.round(atmosphere.r * 255)},${Math.round(atmosphere.g * 255)},${Math.round(atmosphere.b * 255)},0.08)`);
    ctx.fillStyle = liftGrad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  } else {
    const liftedBase = base.clone().lerp(new THREE.Color(0x0d1b3e), 0.45);
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, `#${liftedBase.clone().multiplyScalar(0.65).getHexString()}`);
    gradient.addColorStop(0.52, `#${liftedBase.getHexString()}`);
    gradient.addColorStop(1, '#070f26');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const image = ctx.createImageData(canvas.width, canvas.height);
    for (let y = 0; y < canvas.height; y++) {
      for (let x = 0; x < canvas.width; x++) {
        const u = x / canvas.width;
        const v = y / canvas.height;
        const cloud = fractalNoise(layers, u, v);
        const density = smooth01((cloud - 0.46) * 3.1);
        const color = liftedBase.clone().lerp(nebula, density * 0.52).multiplyScalar(0.42 + density * 0.78);
        const pixel = rgba(color, 1);
        image.data.set(pixel, (y * canvas.width + x) * 4);
      }
    }
    ctx.putImageData(image, 0, 0);
    ctx.globalCompositeOperation = 'screen';
  }

  // Distinct localized nebula pockets over deep sapphire space (rich contrast, zero milky wash).
  for (let i = 0; i < 42; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const radius = 80 + random() * 250;
    const tint = i % 3 === 0 ? nebula : i % 3 === 1 ? atmosphere : base;
    const r = Math.round(tint.r * 255);
    const g = Math.round(tint.g * 255);
    const b = Math.round(tint.b * 255);
    const strength = 0.065 + random() * 0.11;
    const cloud = ctx.createRadialGradient(x, y, 0, x, y, radius);
    cloud.addColorStop(0, `rgba(${r},${g},${b},${strength})`);
    cloud.addColorStop(0.42, `rgba(${r},${g},${b},${strength * 0.42})`);
    cloud.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cloud;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  // Long fine filaments give each sky a directional galactic structure instead of round cloud blobs alone.
  ctx.lineCap = 'round';
  for (let i = 0; i < 13; i++) {
    const startX = random() * canvas.width;
    const startY = random() * canvas.height;
    const span = 180 + random() * 620;
    const bend = (random() - 0.5) * 260;
    const color = i % 2 === 0 ? nebula : atmosphere;
    ctx.strokeStyle = `rgba(${Math.round(color.r * 255)},${Math.round(color.g * 255)},${Math.round(color.b * 255)},${0.035 + random() * 0.055})`;
    ctx.lineWidth = 5 + random() * 20;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = 18 + random() * 28;
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.bezierCurveTo(
      startX + span * 0.28, startY + bend,
      startX + span * 0.72, startY - bend,
      startX + span, startY + (random() - 0.5) * 90
    );
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  ctx.globalCompositeOperation = 'source-over';

  // Add a small number of brighter colored stars on top of the original star field.
  for (let i = 0; i < 310; i++) {
    const x = random() * canvas.width;
    const y = random() * canvas.height;
    const radius = random() < 0.94 ? 0.45 + random() * 0.75 : 1.4 + random() * 1.9;
    ctx.globalAlpha = 0.3 + random() * 0.65;
    ctx.fillStyle = random() > 0.82 ? '#ffddb8' : '#e5f3ff';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 8;
  return registerSpaceTexture(worldGroup, texture);
}

function createNebulaTexture(map: MapDef, layer: number, worldGroup: THREE.Group): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable for nebula clouds.');

  const profile = getSpaceWorldProfile(map.index);
  const noise = makeNoiseLayers(map.index * 997 + layer * 137 + 5);
  const secondary = new THREE.Color(profile.atmosphere);
  const accent = new THREE.Color(profile.accent);
  const image = ctx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const v = y / height;
      const broad = fractalNoise(noise, u, v);
      const warpX = u + (sampleNoise(noise[2], u * 0.8, v * 0.8) - 0.5) * 0.16;
      const warpY = v + (sampleNoise(noise[1], u * 0.7, v * 0.7) - 0.5) * 0.12;
      const detail = fractalNoise(noise, warpX * 1.7 + layer * 0.13, warpY * 1.7);
      const cloud = broad * 0.62 + detail * 0.38;
      const filament = 1 - Math.abs(cloud * 2 - 1);
      const alpha = smooth01((cloud - 0.48) * 3.6) * (0.32 + filament * 0.55);
      const color = secondary.clone().lerp(accent, smooth01((detail - 0.28) * 1.6));
      const pixel = rgba(color, alpha * 0.9);
      image.data.set(pixel, (y * width + x) * 4);
    }
  }

  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = 4;
  return registerSpaceTexture(worldGroup, texture) as THREE.CanvasTexture;
}

interface PlanetSurfaceTextures {
  surface: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  clouds: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
}

function createPlanetSurfaceTextures(
  profile: SpaceWorldProfile,
  mapIndex: number,
  worldGroup: THREE.Group
): PlanetSurfaceTextures {
  // Equirectangular UV texture: 2:1 aspect, periodic longitude, clamped poles.
  // 1536x768 keeps terrain detail readable at race distance without 4K texture cost.
  const width = PLANET_SURFACE_TEXTURE_WIDTH;
  const height = PLANET_SURFACE_TEXTURE_HEIGHT;
  const surfaceCanvas = document.createElement('canvas');
  const bumpCanvas = document.createElement('canvas');
  const cloudCanvas = document.createElement('canvas');
  const roughnessCanvas = document.createElement('canvas');
  const normalCanvas = document.createElement('canvas');
  surfaceCanvas.width = bumpCanvas.width = cloudCanvas.width = roughnessCanvas.width = normalCanvas.width = width;
  surfaceCanvas.height = bumpCanvas.height = cloudCanvas.height = roughnessCanvas.height = normalCanvas.height = height;
  const surfaceCtx = surfaceCanvas.getContext('2d');
  const bumpCtx = bumpCanvas.getContext('2d');
  const cloudCtx = cloudCanvas.getContext('2d');
  const roughnessCtx = roughnessCanvas.getContext('2d');
  const normalCtx = normalCanvas.getContext('2d');
  if (!surfaceCtx || !bumpCtx || !cloudCtx || !roughnessCtx || !normalCtx) throw new Error('Canvas 2D context is unavailable for planetary surfaces.');

  const layers = makeNoiseLayers(mapIndex * 317 + 41);
  const detailLayers = makeNoiseLayers(mapIndex * 911 + 83);
  const low = new THREE.Color(profile.secondary);
  const mid = new THREE.Color(profile.primary);
  const high = new THREE.Color(profile.atmosphere);
  const accent = new THREE.Color(profile.accent);
  const ocean = new THREE.Color(0x061423);
  const iceHighlight = new THREE.Color(0xc8f8ff);
  const crystalHighlight = new THREE.Color(0xd8faff);
  const starCore = new THREE.Color(0xfff0cc);
  const color = new THREE.Color();
  const surfaceImage = surfaceCtx.createImageData(width, height);
  const bumpImage = bumpCtx.createImageData(width, height);
  const cloudImage = cloudCtx.createImageData(width, height);
  const roughnessImage = roughnessCtx.createImageData(width, height);
  const normalImage = normalCtx.createImageData(width, height);

  for (let y = 0; y < height; y++) {
    const v = y / height;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const broad = fractalNoise(layers, u, v);
      const detail = fractalNoise(detailLayers, u * 2.4, v * 2.1);
      const micro = fractalNoise(detailLayers, u * 7.3 + 0.17, v * 6.1 + 0.31);
      const latitudeFade = 0.35 + Math.cos((v - 0.5) * Math.PI) * 0.65;
      const heightValue = THREE.MathUtils.clamp(broad * 0.68 + detail * 0.23 + (micro - 0.5) * 0.18 * latitudeFade, 0, 1);

      if (profile.body === 'gas') {
        const turbulence = Math.sin(v * 88 + (broad - 0.5) * 19 + Math.sin(u * 18) * 1.7);
        const bands = smooth01((turbulence + 1) * 0.5);
        color.copy(low).lerp(mid, bands * 0.74).lerp(high, Math.max(0, bands - 0.72) * 0.8);
        const stormDx = (u - (mapIndex % 2 === 0 ? 0.68 : 0.32));
        const stormDy = (v - 0.52) * 2.4;
        const storm = 1 - Math.min(1, Math.sqrt(stormDx * stormDx + stormDy * stormDy) * 5.2);
        if (storm > 0) color.lerp(accent, storm * 0.85);
      } else if (profile.body === 'ice') {
        color.copy(low).lerp(mid, smooth01((heightValue - 0.2) * 1.2)).lerp(high, smooth01((heightValue - 0.56) * 1.5) * 0.8);
        const crack = 1 - Math.abs(detail - 0.48);
        if (crack > 0.91) color.lerp(iceHighlight, 0.88);
      } else if (profile.body === 'crystal') {
        color.copy(low).lerp(mid, smooth01(heightValue * 1.15)).lerp(accent, smooth01((detail - 0.57) * 3.0) * 0.62);
        const vein = smooth01((1 - Math.abs(detail - 0.51) * 16) * 1.3);
        color.lerp(crystalHighlight, vein * 0.58);
      } else {
        const land = smooth01((heightValue - 0.35) * 2.7);
        color.copy(ocean).lerp(low, 0.65).lerp(mid, land * 0.9);
        if (heightValue > 0.68) color.lerp(high, smooth01((heightValue - 0.68) * 3.1) * 0.62);
        const fissure = 1 - Math.abs(detail - 0.5);
        if ((mapIndex === 2 || mapIndex === 19 || mapIndex === 29) && fissure > 0.91) {
          color.lerp(accent, 0.9);
        }
      }

      if (profile.body === 'star') {
        const granulation = 0.72 + detail * 0.46;
        color.copy(accent).multiplyScalar(granulation).lerp(starCore, smooth01((detail - 0.68) * 2.8) * 0.45);
      }

      const i = (y * width + x) * 4;
      // Fine albedo grain and micro-relief make the spherical surface read as terrain, not a smooth color ball.
      const grain = (micro - 0.5) * 0.075 * latitudeFade;
      color.multiplyScalar(1 + grain);
      surfaceImage.data[i] = Math.round(THREE.MathUtils.clamp(color.r, 0, 1) * 255);
      surfaceImage.data[i + 1] = Math.round(THREE.MathUtils.clamp(color.g, 0, 1) * 255);
      surfaceImage.data[i + 2] = Math.round(THREE.MathUtils.clamp(color.b, 0, 1) * 255);

      const bump = Math.round(38 + heightValue * 184);
      bumpImage.data[i] = bump;
      bumpImage.data[i + 1] = bump;
      bumpImage.data[i + 2] = bump;
      bumpImage.data[i + 3] = 255;

      // Independent roughness field: exposed ridges are rougher, ice/crystal patches smoother.
      const roughBase = profile.body === 'ice' ? 176 : profile.body === 'crystal' ? 92 : profile.body === 'gas' ? 142 : 194;
      const rough = Math.round(THREE.MathUtils.clamp(roughBase + (micro - 0.5) * 74 + (heightValue - 0.5) * 36, 36, 238));
      roughnessImage.data[i] = rough;
      roughnessImage.data[i + 1] = rough;
      roughnessImage.data[i + 2] = rough;
      roughnessImage.data[i + 3] = 255;

      const cloudNoise = detail * 0.68 + broad * 0.32;
      const cloudAlpha = profile.body === 'star' || profile.body === 'blackhole'
        ? 0
        : smooth01((cloudNoise - 0.57) * 5.0) * (0.18 + broad * 0.45);
      cloudImage.data[i] = 236;
      cloudImage.data[i + 1] = 246;
      cloudImage.data[i + 2] = 255;
      cloudImage.data[i + 3] = Math.round(cloudAlpha * 255);
    }
  }

  surfaceCtx.putImageData(surfaceImage, 0, 0);
  bumpCtx.putImageData(bumpImage, 0, 0);
  cloudCtx.putImageData(cloudImage, 0, 0);
  roughnessCtx.putImageData(roughnessImage, 0, 0);

  // Convert the shared height field into tangent-space normals. Longitude wraps;
  // latitude clamps at the poles to avoid an artificial seam or pole discontinuity.
  for (let y = 0; y < height; y++) {
    const upY = Math.max(0, y - 1);
    const downY = Math.min(height - 1, y + 1);
    for (let x = 0; x < width; x++) {
      const leftX = (x - 1 + width) % width;
      const rightX = (x + 1) % width;
      const left = bumpImage.data[(y * width + leftX) * 4] / 255;
      const right = bumpImage.data[(y * width + rightX) * 4] / 255;
      const up = bumpImage.data[(upY * width + x) * 4] / 255;
      const down = bumpImage.data[(downY * width + x) * 4] / 255;
      let nx = (left - right) * 2.8;
      let ny = (down - up) * 2.8;
      let nz = 1;
      const invLength = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      nx *= invLength;
      ny *= invLength;
      nz *= invLength;
      const i = (y * width + x) * 4;
      normalImage.data[i] = Math.round((nx * 0.5 + 0.5) * 255);
      normalImage.data[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      normalImage.data[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      normalImage.data[i + 3] = 255;
    }
  }
  normalCtx.putImageData(normalImage, 0, 0);

  const surface = new THREE.CanvasTexture(surfaceCanvas);
  surface.colorSpace = THREE.SRGBColorSpace;
  surface.wrapS = THREE.RepeatWrapping;
  surface.wrapT = THREE.ClampToEdgeWrapping;
  surface.anisotropy = 8;
  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.ClampToEdgeWrapping;
  const normal = new THREE.CanvasTexture(normalCanvas);
  const clouds = new THREE.CanvasTexture(cloudCanvas);
  clouds.colorSpace = THREE.SRGBColorSpace;
  clouds.wrapS = THREE.RepeatWrapping;
  clouds.wrapT = THREE.ClampToEdgeWrapping;
  const roughness = new THREE.CanvasTexture(roughnessCanvas);
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.ClampToEdgeWrapping;

  return {
    surface: registerSpaceTexture(worldGroup, surface) as THREE.CanvasTexture,
    bump: registerSpaceTexture(worldGroup, bump) as THREE.CanvasTexture,
    normal: registerSpaceTexture(worldGroup, normal) as THREE.CanvasTexture,
    clouds: registerSpaceTexture(worldGroup, clouds) as THREE.CanvasTexture,
    roughness: registerSpaceTexture(worldGroup, roughness) as THREE.CanvasTexture,
  };
}

function createAccretionTexture(profile: SpaceWorldProfile, mapIndex: number, worldGroup: THREE.Group): THREE.CanvasTexture {
  const width = 768;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable for the accretion disk.');
  const random = seededRandom(mapIndex * 199 + 71);
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(0.15, 'rgba(255,255,255,0.12)');
  gradient.addColorStop(0.38, 'rgba(255,255,255,0.92)');
  gradient.addColorStop(0.5, 'rgba(255,235,195,0.98)');
  gradient.addColorStop(0.66, 'rgba(255,125,65,0.72)');
  gradient.addColorStop(0.9, 'rgba(120,50,210,0.22)');
  gradient.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 260; i++) {
    const y = random() * height;
    const x = random() * width;
    ctx.fillStyle = `rgba(255,255,255,${0.03 + random() * 0.15})`;
    ctx.fillRect(x, y, 2 + random() * 18, 1 + random() * 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return registerSpaceTexture(worldGroup, texture) as THREE.CanvasTexture;
}

function createRadialRingGeometry(
  innerRadius: number,
  outerRadius: number,
  thetaSegments = 220,
  radialSegments = 4
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let r = 0; r <= radialSegments; r++) {
    const v = r / radialSegments;
    const rad = THREE.MathUtils.lerp(innerRadius, outerRadius, v);
    for (let t = 0; t <= thetaSegments; t++) {
      const u = t / thetaSegments;
      const angle = u * Math.PI * 2;
      positions.push(Math.cos(angle) * rad, Math.sin(angle) * rad, 0);
      normals.push(0, 0, 1);
      // uv.x = radial 0..1 (inner -> outer), uv.y = angular 0..1
      uvs.push(v, u);
    }
  }

  const stride = thetaSegments + 1;
  for (let r = 0; r < radialSegments; r++) {
    for (let t = 0; t < thetaSegments; t++) {
      const a = r * stride + t;
      const b = (r + 1) * stride + t;
      const c = (r + 1) * stride + (t + 1);
      const d = r * stride + (t + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function createPlanetRingTexture(profile: SpaceWorldProfile, mapIndex: number, worldGroup: THREE.Group): THREE.CanvasTexture {
  // High-resolution 1024px radial strip (x = inner -> outer) with authentic Saturn/Cassini multi-band ringlets!
  const width = 1024;
  const height = 16;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable for planetary rings.');

  const random = seededRandom(mapIndex * 137 + 29);
  const isSaturnLike = profile.body === 'gas';
  const warmIvory = isSaturnLike
    ? new THREE.Color(0xe6d6bc)
    : new THREE.Color(profile.primary).lerp(new THREE.Color(0xdbe6f2), 0.65);
  const ochreDust = isSaturnLike
    ? new THREE.Color(0xb89b72)
    : new THREE.Color(profile.atmosphere).lerp(new THREE.Color(0x9aa8b8), 0.55);
  const darkSlate = isSaturnLike
    ? new THREE.Color(0x6e5d47)
    : new THREE.Color(profile.secondary).lerp(new THREE.Color(0x526275), 0.5);

  const img = ctx.createImageData(width, height);
  const col = new THREE.Color();

  for (let x = 0; x < width; x++) {
    const r = x / (width - 1); // 0 = inner edge, 1 = outer edge
    // Fine multi-frequency concentric ringlets + subtle dust granulation
    const f1 = Math.sin(r * 190 + mapIndex * 1.7) * 0.5 + 0.5;
    const f2 = Math.sin(r * 520 + mapIndex * 3.1) * 0.5 + 0.5;
    const f3 = Math.sin(r * 1240 + mapIndex * 0.9) * 0.5 + 0.5;
    const micro = 0.72 + (f1 * 0.45 + f2 * 0.35 + f3 * 0.2) * 0.42;

    let density = 0;
    let tone = 0.5;

    if (r < 0.04) {
      // Soft feather at inner C-ring boundary
      density = (r / 0.04) * 0.14;
      tone = 0.15;
    } else if (r < 0.20) {
      // Faint translucent C-ring (crepe ring)
      density = (0.14 + (r - 0.04) * 1.1) * micro;
      tone = 0.22 + f1 * 0.18;
    } else if (r < 0.57) {
      // Dense bright finely-banded B-ring
      const bCurve = Math.sin(((r - 0.20) / 0.37) * Math.PI);
      density = (0.58 + bCurve * 0.34) * micro;
      tone = 0.55 + f1 * 0.28 + f2 * 0.14;
      // Subtle internal B-ring division dip
      if (r > 0.38 && r < 0.395) density *= 0.35;
    } else if (r < 0.635) {
      // Iconic sharp dark Cassini Division!
      const edge = Math.min((r - 0.57) / 0.012, (0.635 - r) / 0.012);
      density = Math.max(0.03, (1 - Math.min(1, edge)) * 0.32);
      tone = 0.1;
    } else if (r < 0.935) {
      // Textured outer A-ring with sharp Encke Gap at r ~ 0.85
      density = (0.42 + (1 - (r - 0.635) / 0.30) * 0.26) * micro;
      tone = 0.42 + f2 * 0.26;
      if (r > 0.842 && r < 0.858) density *= 0.08; // Encke Gap
      if (r > 0.905 && r < 0.912) density *= 0.22; // Keeler Gap
    } else if (r > 0.962 && r < 0.982) {
      // Razor-thin braided outer F-ring
      const fPeak = 1 - Math.abs(r - 0.972) / 0.01;
      density = fPeak * 0.42;
      tone = 0.72;
    } else {
      density = 0;
    }

    const grain = 0.92 + random() * 0.16;
    density = THREE.MathUtils.clamp(density * grain, 0, 0.94);

    col.copy(darkSlate).lerp(ochreDust, THREE.MathUtils.clamp(tone * 1.15, 0, 1)).lerp(warmIvory, THREE.MathUtils.clamp((tone - 0.35) * 1.4, 0, 1));
    const rB = Math.round(THREE.MathUtils.clamp(col.r, 0, 1) * 255);
    const gB = Math.round(THREE.MathUtils.clamp(col.g, 0, 1) * 255);
    const bB = Math.round(THREE.MathUtils.clamp(col.b, 0, 1) * 255);
    const aB = Math.round(density * 255);

    for (let y = 0; y < height; y++) {
      const idx = (y * width + x) * 4;
      img.data[idx] = rB;
      img.data[idx + 1] = gB;
      img.data[idx + 2] = bB;
      img.data[idx + 3] = aB;
    }
  }
  ctx.putImageData(img, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return registerSpaceTexture(worldGroup, texture) as THREE.CanvasTexture;
}

const PLANET_RING_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vLocalPos;
  void main() {
    vUv = uv;
    // Position in the planet group's local frame for exact planet-sphere shadow casting!
    vLocalPos = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PLANET_RING_FRAGMENT = /* glsl */ `
  uniform sampler2D uRingTex;
  uniform vec3 uPlanetCenter;
  uniform float uPlanetRadius;
  uniform vec3 uSunDir;
  varying vec2 vUv;
  varying vec3 vLocalPos;

  void main() {
    vec4 tex = texture2D(uRingTex, vec2(vUv.x, 0.5));
    if (tex.a < 0.015) discard;

    // Exact ray-sphere shadow cast by the planet onto the back side of its rings!
    vec3 rel = vLocalPos - uPlanetCenter;
    float proj = dot(rel, uSunDir);
    float shadow = 1.0;
    if (proj < 0.0) {
      vec3 perp = rel - uSunDir * proj;
      float distFromAxis = length(perp);
      // Soft penumbra edge across the ring plane
      shadow = smoothstep(uPlanetRadius * 0.96, uPlanetRadius * 1.045, distFromAxis);
      shadow = mix(0.08, 1.0, shadow);
    }

    // Natural subtle phase scatter along the ring
    vec3 ringCol = tex.rgb * (0.28 + 0.86 * shadow);
    gl_FragColor = vec4(ringCol, tex.a * 0.92);
  }
`;

const PLANET_LIMB_VERTEX = /* glsl */ `
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;
  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PLANET_LIMB_FRAGMENT = /* glsl */ `
  uniform vec3 uAtmoColor;
  uniform vec3 uSunDir;
  uniform float uIntensity;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;

  void main() {
    float ndotv = clamp(dot(normalize(vNormalView), normalize(vViewDir)), 0.0, 1.0);
    float rim = pow(1.0 - ndotv, 4.6);
    float sunFacing = smoothstep(-0.12, 0.55, dot(normalize(vWorldNormal), normalize(uSunDir)));
    float alpha = rim * sunFacing * uIntensity;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(uAtmoColor, alpha);
  }
`;

export function getPlanetTextureUFromNormal(x: number, z: number): number {
  // Three.js SphereGeometry starts its longitude seam on the negative X axis.
  return (Math.atan2(z, -x) / (Math.PI * 2) + 1) % 1;
}

function createPlanetGeometry(radius: number, kind: CelestialBodyKind, mapIndex: number): THREE.BufferGeometry {
  // Use the same seeded equirectangular height field as the albedo/bump maps.
  // This keeps the physical silhouette aligned with the terrain painted on the sphere.
  const geometry = new THREE.SphereGeometry(radius, 192, 128);
  if (kind === 'blackhole' || kind === 'star') return geometry;
  const positions = geometry.attributes.position;
  const layers = makeNoiseLayers(mapIndex * 317 + 41);
  const detailLayers = makeNoiseLayers(mapIndex * 911 + 83);
  const v = new THREE.Vector3();
  for (let i = 0; i < positions.count; i++) {
    v.set(positions.getX(i) / radius, positions.getY(i) / radius, positions.getZ(i) / radius).normalize();
    const u = getPlanetTextureUFromNormal(v.x, v.z);
    const latitude = Math.asin(THREE.MathUtils.clamp(v.y, -1, 1)) / Math.PI + 0.5;
    const broad = fractalNoise(layers, u, latitude);
    const detail = fractalNoise(detailLayers, u * 2.4, latitude * 2.1);
    const micro = fractalNoise(detailLayers, u * 7.3 + 0.17, latitude * 6.1 + 0.31);
    const latitudeFade = 0.35 + Math.cos((latitude - 0.5) * Math.PI) * 0.65;
    const heightValue = THREE.MathUtils.clamp(
      broad * 0.68 + detail * 0.23 + (micro - 0.5) * 0.18 * latitudeFade,
      0,
      1
    );
    const relief = kind === 'crystal' ? 0.048 : kind === 'ice' ? 0.026 : kind === 'gas' ? 0.018 : 0.032;
    const displacement = (heightValue - 0.5) * relief;
    positions.setXYZ(
      i,
      v.x * radius * (1 + displacement),
      v.y * radius * (1 + displacement),
      v.z * radius * (1 + displacement)
    );
  }
  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  return geometry;
}

const planetTextureLoader = new THREE.TextureLoader();
const cachedPlanetPhotoMaps = new Map<string, THREE.Texture>();

function getPlanetPhotoWrapUrl(profile: SpaceWorldProfile, mapIndex: number): string {
  if (profile.body === 'star') return '/assets/planets/planet_sun.jpg';
  if (profile.body === 'gas') {
    return mapIndex % 2 === 0 ? '/assets/planets/planet_saturn.jpg' : '/assets/planets/planet_jupiter.jpg';
  }
  if (profile.body === 'ice') {
    return mapIndex % 2 === 0 ? '/assets/planets/planet_uranus.jpg' : '/assets/planets/planet_neptune.jpg';
  }
  if (profile.body === 'crystal') {
    return mapIndex % 2 === 0 ? '/assets/planets/planet_neptune.jpg' : '/assets/planets/planet_uranus.jpg';
  }
  const rockyPool = [
    '/assets/planets/planet_earth.jpg',
    '/assets/planets/planet_mars.jpg',
    '/assets/planets/planet_venus.jpg',
    '/assets/planets/planet_moon.jpg',
  ];
  return rockyPool[(Math.max(1, mapIndex) - 1) % rockyPool.length];
}

function loadCachedPlanetPhoto(url: string): THREE.Texture | null {
  if (typeof window === 'undefined') return null;
  const existing = cachedPlanetPhotoMaps.get(url);
  if (existing) return existing;
  const tex = planetTextureLoader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  cachedPlanetPhotoMaps.set(url, tex);
  return tex;
}

function addCelestialBody(
  map: MapDef,
  spline: THREE.CatmullRomCurve3,
  worldGroup: THREE.Group,
  textures: SpaceEnvironmentTextures
): void {
  const profile = getSpaceWorldProfile(map.index);
  const anchor = spline.getPointAt(0.44);
  const tangent = spline.getTangentAt(0.44).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
  const radius = profile.body === 'blackhole' ? 690 : profile.body === 'star' ? 1240 : 1080 + (map.index % 4) * 110;
  const center = anchor.clone().addScaledVector(right, (map.index % 2 === 0 ? 1 : -1) * (2300 + (map.index % 3) * 340));
  center.y += 760 + (map.index % 5) * 125;
  const group = new THREE.Group();
  group.name = `space-body-${map.index}`;
  group.position.copy(center);
  group.userData.spinRate = profile.body === 'gas' ? 0.008 : 0.0035;

  if (profile.body === 'blackhole') {
    const diskTexture = createAccretionTexture(profile, map.index, worldGroup);
    const disk = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.76, radius * 2.45, 192, 3),
      new THREE.MeshBasicMaterial({
        map: diskTexture,
        color: profile.accent,
        transparent: true,
        opacity: 0.94,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    disk.rotation.x = Math.PI * 0.445;
    disk.userData.spinRate = 0.045;
    group.add(disk);

    const core = new THREE.Mesh(
      new THREE.SphereGeometry(radius * 0.61, 96, 64),
      new THREE.MeshBasicMaterial({ color: 0x010106 })
    );
    group.add(core);

    const photonRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.72, radius * 0.045, 18, 180),
      new THREE.MeshBasicMaterial({
        color: 0xffe6c6,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    photonRing.rotation.x = Math.PI * 0.445;
    group.add(photonRing);

    const outerHalo = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 1.13, radius * 0.018, 10, 160),
      new THREE.MeshBasicMaterial({
        color: profile.atmosphere,
        transparent: true,
        opacity: 0.56,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    outerHalo.rotation.x = Math.PI * 0.445;
    group.add(outerHalo);
  } else {
    const surfaces = createPlanetSurfaceTextures(profile, map.index, worldGroup);
    const photoMap = loadCachedPlanetPhoto(getPlanetPhotoWrapUrl(profile, map.index));
    const material = new THREE.MeshStandardMaterial({
      map: photoMap ?? surfaces.surface,
      bumpMap: photoMap ?? surfaces.bump,
      normalMap: photoMap ? null : surfaces.normal,
      normalScale: new THREE.Vector2(1.15, 1.15),
      roughnessMap: photoMap ? null : surfaces.roughness,
      bumpScale: profile.body === 'ice' ? 2.4 : profile.body === 'crystal' ? 2.0 : 1.6,
      color: 0xffffff,
      emissive: profile.body === 'star' ? 0xffb347 : profile.atmosphere,
      emissiveMap: profile.body === 'star' ? (photoMap ?? surfaces.surface) : null,
      emissiveIntensity: profile.body === 'star' ? 1.85 : 0.14,
      roughness: profile.body === 'gas' ? 0.56 : profile.body === 'crystal' ? 0.28 : 0.72,
      metalness: profile.body === 'crystal' ? 0.18 : 0.04,
    });
    const body = new THREE.Mesh(
      photoMap
        ? new THREE.SphereGeometry(radius, 96, 64)
        : createPlanetGeometry(radius, profile.body, map.index),
      material
    );
    body.name = `planet-surface-${map.index}`;
    body.userData.spinRate = 0.0028;
    group.add(body);

    if (profile.body !== 'star') {
      const cloudLayer = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.012, 144, 96),
        new THREE.MeshBasicMaterial({
          map: surfaces.clouds,
          color: 0xd7f4ff,
          transparent: true,
          opacity: profile.body === 'gas' ? 0.34 : 0.25,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      cloudLayer.name = `planet-clouds-${map.index}`;
      cloudLayer.userData.spinRate = 0.0045;
      group.add(cloudLayer);
    } else {
      const corona = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.11, 64, 40),
        new THREE.MeshBasicMaterial({
          color: profile.accent,
          transparent: true,
          opacity: 0.18,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      group.add(corona);
      const innerCorona = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.045, 64, 40),
        new THREE.MeshBasicMaterial({
          color: 0xffe3ad,
          transparent: true,
          opacity: 0.15,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      group.add(innerCorona);
    }

    // REMOVED harsh BackSide toneMapped:false white halo sphere that caused the white outline around Saturn & planets!
    // Apply ONLY a whisper-subtle sunlit directional Rayleigh rim on atmospheric rocky/ice worlds (ZERO white outline on Saturn/gas giants!).
    const sunDirWorld = new THREE.Vector3(0.55, 0.42, 0.72).normalize();
    if (profile.body !== 'star' && profile.body !== 'gas') {
      const softLimb = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.016, 72, 48),
        new THREE.ShaderMaterial({
          vertexShader: PLANET_LIMB_VERTEX,
          fragmentShader: PLANET_LIMB_FRAGMENT,
          uniforms: {
            uAtmoColor: { value: new THREE.Color(profile.atmosphere) },
            uSunDir: { value: sunDirWorld },
            uIntensity: { value: profile.body === 'ice' ? 0.24 : 0.18 },
          },
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.FrontSide,
        })
      );
      group.add(softLimb);
    }

    // Photorealistic multi-band Cassini-division planetary ring with TRUE radial UVs & real planet-cast shadow!
    if (profile.body === 'gas' || profile.rings) {
      const ringTexture = createPlanetRingTexture(profile, map.index, worldGroup);
      const innerR = radius * (profile.body === 'gas' ? 1.24 : 1.32);
      const outerR = radius * (profile.body === 'gas' ? 2.38 : 2.12);
      const ringGeo = createRadialRingGeometry(innerR, outerR, 240, 4);
      const ringMat = new THREE.ShaderMaterial({
        vertexShader: PLANET_RING_VERTEX,
        fragmentShader: PLANET_RING_FRAGMENT,
        uniforms: {
          uRingTex: { value: ringTexture },
          uPlanetCenter: { value: center.clone() },
          uPlanetRadius: { value: radius },
          uSunDir: { value: sunDirWorld },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.name = `planet-ring-realistic-${map.index}`;
      ring.rotation.x = Math.PI / 2.26;
      ring.rotation.y = (map.index % 2 === 0 ? 1 : -1) * 0.12;
      group.add(ring);
    }
  }

  const planetLight = new THREE.PointLight(profile.accent, profile.body === 'star' ? 7.5 : 1.8, radius * 5.5, 1.8);
  planetLight.position.set(radius * 0.45, radius * 0.28, radius * 0.65);
  group.add(planetLight);

  group.rotation.set(0.14 * map.index, 0.23 * map.index, -0.07 * map.index);
  worldGroup.add(group);
}

function addSignatureStructure(map: MapDef, spline: THREE.CatmullRomCurve3, worldGroup: THREE.Group, textures: SpaceEnvironmentTextures): void {
  const profile = getSpaceWorldProfile(map.index);
  const t = 0.56;
  const point = spline.getPointAt(t);
  const tangent = spline.getTangentAt(t).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
  const group = new THREE.Group();
  group.name = `space-structure-${map.index}-${profile.structure}`;
  group.userData.spinRate = profile.structure === 'ring_station' || profile.structure === 'chrono' ? 0.009 : 0;
  group.position.copy(point).addScaledVector(right, map.index % 2 === 0 ? 520 : -520);
  group.position.y += 300 + (map.index % 4) * 95;
  group.rotation.y = Math.atan2(tangent.x, tangent.z);
  const hullTexture = textures.orbitalGateHull ?? textures.obsFuturistic;
  const trimTexture = textures.obsHydroSteel ?? textures.obsSolarBronze;
  const solarTexture = textures.satelliteSolarGold ?? textures.obsSolarBronze;
  const liftedHull = new THREE.Color(profile.primary).lerp(new THREE.Color(0xc8dcf2), 0.44);
  const liftedTrim = new THREE.Color(profile.secondary).lerp(new THREE.Color(0x527296), 0.48);
  const hull = new THREE.MeshStandardMaterial({
    color: liftedHull,
    map: hullTexture,
    bumpMap: textures.bumpTex,
    bumpScale: 0.12,
    metalness: 0.56,
    roughness: 0.28,
    emissive: profile.atmosphere,
    emissiveIntensity: 0.16,
  });
  const trim = new THREE.MeshStandardMaterial({
    color: liftedTrim,
    map: trimTexture,
    bumpMap: textures.bumpTex,
    bumpScale: 0.08,
    metalness: 0.52,
    roughness: 0.32,
    emissive: profile.primary,
    emissiveIntensity: 0.1,
  });
  const solar = new THREE.MeshStandardMaterial({
    color: liftedHull,
    map: solarTexture,
    bumpMap: textures.bumpTex,
    bumpScale: 0.035,
    metalness: 0.62,
    roughness: 0.22,
    emissive: profile.accent,
    emissiveIntensity: 0.16,
  });
  const glow = new THREE.MeshBasicMaterial({ color: profile.accent, toneMapped: false });

  const addBox = (w: number, h: number, d: number, x: number, y: number, z: number, material: THREE.Material = hull) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };

  switch (profile.structure) {
    case 'shipyard':
    case 'ark': {
      addBox(420, 42, 110, 0, 0, 0);
      addBox(290, 22, 56, 0, 84, -25, trim);
      for (const x of [-175, -58, 58, 175]) {
        addBox(12, 210, 14, x, 118, 0, trim);
        addBox(76, 11, 16, x + (x < 0 ? 34 : -34), 218, 0, hull);
        addBox(8, 64, 8, x, -52, 0, glow);
      }
      addBox(520, 8, 12, 0, 232, 0, glow);
      if (profile.structure === 'ark') {
        for (const x of [-1, 1]) {
          const fin = new THREE.Mesh(new THREE.ConeGeometry(84, 250, 5), trim);
          fin.position.set(x * 285, 0, 28);
          fin.rotation.z = x * -0.55;
          group.add(fin);
        }
      }
      break;
    }
    case 'ring_station': {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(190, 12, 12, 96), hull);
      group.add(ring);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(115, 7, 10, 80), glow);
      group.add(inner);
      const core = new THREE.Mesh(new THREE.SphereGeometry(58, 32, 24), trim);
      group.add(core);
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2;
        const spoke = addBox(9, 9, 185, Math.cos(a) * 91, Math.sin(a) * 91, 0, trim);
        spoke.rotation.z = -a;
      }
      for (const x of [-1, 1]) addBox(210, 5, 72, x * 280, 0, 0, hull);
      break;
    }
    case 'crystal_reef': {
      for (let i = 0; i < 11; i++) {
        const height = 100 + (i % 4) * 72;
        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(38 + (i % 3) * 16, 1), i % 2 === 0 ? glow : hull);
        crystal.position.set((i - 5) * 54, height * 0.35, Math.sin(i * 1.7) * 72);
        crystal.scale.y = 2.5 + (i % 3) * 0.35;
        crystal.rotation.z = (i - 5) * 0.08;
        group.add(crystal);
      }
      break;
    }
    case 'citadel': {
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 82;
        const height = 115 + (i % 3) * 70;
        addBox(62, height, 62, x, height * 0.5, 0, i % 2 === 0 ? hull : trim);
        const spire = new THREE.Mesh(new THREE.ConeGeometry(40, 62, 6), glow);
        spire.position.set(x, height + 32, 0);
        group.add(spire);
      }
      addBox(650, 16, 20, 0, 145, 0, glow);
      break;
    }
    case 'solar_array': {
      addBox(90, 75, 90, 0, 0, 0);
      for (const x of [-1, 1]) {
        const beam = addBox(340, 12, 8, x * 220, 0, 0, trim);
        beam.rotation.z = x * 0.1;
        const panel = addBox(250, 6, 170, x * 400, 0, 0, solar);
        panel.rotation.y = x * 0.18;
        for (let i = -3; i <= 3; i++) addBox(2, 8, 170, x * 400 + i * 34, 0, 0, glow);
      }
      break;
    }
    case 'chrono': {
      for (let i = 0; i < 4; i++) {
        const radius = 90 + i * 58;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 8 + (i % 2) * 5, 10, 80), i % 2 === 0 ? glow : hull);
        ring.rotation.set(i * 0.38, i * 0.52, i * 0.22);
        group.add(ring);
      }
      for (let i = 0; i < 8; i++) {
        const gear = new THREE.Mesh(new THREE.BoxGeometry(15, 75, 18), trim);
        const a = i / 8 * Math.PI * 2;
        gear.position.set(Math.cos(a) * 230, Math.sin(a) * 230, 0);
        gear.rotation.z = a;
        group.add(gear);
      }
      break;
    }
    case 'wreckage': {
      for (let i = 0; i < 12; i++) {
        const size = 35 + (i % 4) * 25;
        const debris = new THREE.Mesh(new THREE.DodecahedronGeometry(size, 1), i % 2 === 0 ? hull : trim);
        debris.position.set((i - 5.5) * 72, Math.sin(i * 2.1) * 90, Math.cos(i * 1.2) * 100);
        debris.rotation.set(i * 0.3, i * 0.55, i * 0.17);
        group.add(debris);
        if (i % 3 === 0) {
          const strip = addBox(size * 1.8, 4, 9, debris.position.x, debris.position.y + size, debris.position.z, glow);
          strip.rotation.z = i * 0.21;
        }
      }
      break;
    }
    case 'magnetar': {
      const core = new THREE.Mesh(new THREE.SphereGeometry(85, 32, 24), glow);
      group.add(core);
      for (let i = 0; i < 5; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(150 + i * 45, 3.5, 8, 96), i % 2 ? trim : glow);
        ring.rotation.set(i * 0.34, i * 0.47, 0);
        group.add(ring);
      }
      for (const x of [-1, 1]) {
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(8, 2, 360, 12), glow);
        beam.position.set(0, x * 220, 0);
        beam.rotation.z = x * Math.PI * 0.08;
        group.add(beam);
      }
      break;
    }
    case 'crown': {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(245, 9, 12, 128), glow);
      halo.rotation.x = 0.2;
      group.add(halo);
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * Math.PI * 2;
        const spire = new THREE.Mesh(new THREE.ConeGeometry(24, 240 + (i % 2) * 80, 8), hull);
        spire.position.set(Math.cos(a) * 250, 60, Math.sin(a) * 250);
        spire.rotation.z = -Math.cos(a) * 0.28;
        spire.rotation.x = Math.sin(a) * 0.28;
        group.add(spire);
        const node = new THREE.Mesh(new THREE.SphereGeometry(12, 16, 12), glow);
        node.position.copy(spire.position).add(new THREE.Vector3(0, 140, 0));
        group.add(node);
      }
      break;
    }
  }
  // Fine mechanical detail makes the landmark read as a built spacecraft structure,
  // not a few primitive shapes: illuminated bays, service spines, antennae and thruster pods.
  const windowMat = new THREE.MeshBasicMaterial({ color: profile.accent });
  const warningMat = new THREE.MeshBasicMaterial({ color: 0xffb45e });
  for (let side = -1; side <= 1; side += 2) {
    for (let row = 0; row < 5; row++) {
      const windowStrip = new THREE.Mesh(
        new THREE.BoxGeometry(18, 2.4, 5.2),
        windowMat
      );
      windowStrip.position.set(side * (115 + (row % 2) * 8), 18 + row * 9, 54);
      windowStrip.rotation.z = side * 0.025;
      group.add(windowStrip);
    }
    const serviceSpine = new THREE.Mesh(
      new THREE.BoxGeometry(8, 8, 190),
      trim
    );
    serviceSpine.position.set(side * 220, -18, 4);
    group.add(serviceSpine);

    const thruster = new THREE.Mesh(
      new THREE.CylinderGeometry(11, 16, 34, 12),
      trim
    );
    thruster.rotation.x = Math.PI / 2;
    thruster.position.set(side * 145, -30, -94);
    group.add(thruster);
    const exhaust = new THREE.Mesh(
      new THREE.ConeGeometry(9, 24, 12),
      glow
    );
    exhaust.rotation.x = -Math.PI / 2;
    exhaust.position.set(side * 145, -30, -120);
    group.add(exhaust);

    const hazard = new THREE.Mesh(
      new THREE.BoxGeometry(54, 2.4, 2.4),
      warningMat
    );
    hazard.position.set(side * 178, -10, 58);
    group.add(hazard);
  }

  for (let antenna = 0; antenna < 3; antenna++) {
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 2.2, 48 + antenna * 7, 8),
      trim
    );
    mast.position.set((antenna - 1) * 72, 42, -24);
    group.add(mast);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(3.2, 10, 8),
      antenna % 2 === 0 ? glow : windowMat
    );
    beacon.position.set((antenna - 1) * 72, 67 + antenna * 7, -24);
    group.add(beacon);
  }

  worldGroup.add(group);
}


export const SPACE_HERO_LANDMARK_NAMES = [
  'Basalt Crown Arch',
  'Ash Moon Plasma Caldera',
  'Astra Orbital Cranes',
  'Cryo Crystal Cathedral',
  'Eden Bioluminescent Grove',
  'Sirocco Dust Fin Array',
  'Neon Vertical Skybridges',
  'Pelagic Hydrothermal Vents',
  'Asterion Deep-Core Drills',
  'Helios Solar Halo',
  'Obsidian Rift Monoliths',
  'Tempest Lightning Pylons',
  'Void Fortress Shield Bastions',
  'Prism Refraction Spires',
  'Gravity Lens Rings',
  'Asteria Habitat Spokes',
  'Mycelium Spore Towers',
  'Nova Wrecked Solar Sail',
  'Magma Bazaar Domes',
  'Event Horizon Lens Array',
  'Quantum Coral Cathedral',
  'Chronos Gear Mechanism',
  'Ghost Nebula Derelict Fleet',
  'Leviathan Fossil Ribs',
  'Solar Furnace Collectors',
  'Fracture Dimension Slabs',
  'Ancient Ark Superstructure',
  'Magnetar Field Coils',
  'Silent Singularity Halo',
  'Galactic Crown Spires',
] as const;

export function getSpaceHeroLandmarkName(mapIndex: number): string {
  const safeIndex = Math.max(1, Math.min(SPACE_HERO_LANDMARK_NAMES.length, Math.floor(mapIndex || 1)));
  return SPACE_HERO_LANDMARK_NAMES[safeIndex - 1];
}

function addMapHeroLandmark(
  map: MapDef,
  spline: THREE.CatmullRomCurve3,
  worldGroup: THREE.Group,
  textures: SpaceEnvironmentTextures
): void {
  const profile = getSpaceWorldProfile(map.index);
  const t = 0.76;
  const point = spline.getPointAt(t);
  const tangent = spline.getTangentAt(t).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
  const group = new THREE.Group();
  const side = map.index % 2 === 0 ? 1 : -1;
  group.name = `space-hero-${map.index}-${getSpaceHeroLandmarkName(map.index).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  group.position.copy(point).addScaledVector(right, side * (610 + (map.index % 3) * 55));
  group.position.y += 215 + (map.index % 4) * 62;
  group.rotation.y = Math.atan2(tangent.x, tangent.z);

  const hull = new THREE.MeshStandardMaterial({
    color: profile.primary,
    map: textures.orbitalGateHull ?? textures.obsFuturistic,
    bumpMap: textures.bumpTex,
    bumpScale: 0.16,
    metalness: 0.88,
    roughness: 0.24,
  });
  const shadow = new THREE.MeshStandardMaterial({
    color: profile.secondary,
    map: textures.obsHydroSteel ?? textures.orbitalGateHull,
    bumpMap: textures.bumpTex,
    bumpScale: 0.13,
    metalness: 0.84,
    roughness: 0.3,
  });
  const gold = new THREE.MeshStandardMaterial({
    color: profile.primary,
    map: textures.satelliteSolarGold ?? textures.obsSolarBronze,
    bumpMap: textures.bumpTex,
    bumpScale: 0.06,
    metalness: 0.92,
    roughness: 0.18,
  });
  const glow = new THREE.MeshBasicMaterial({
    color: profile.accent,
    toneMapped: false,
  });
  const softGlow = new THREE.MeshBasicMaterial({
    color: profile.atmosphere,
    transparent: true,
    opacity: 0.28,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const addBox = (
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material = hull,
    rotationZ = 0
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.rotation.z = rotationZ;
    group.add(mesh);
    return mesh;
  };
  const addCylinder = (
    radiusTop: number,
    radiusBottom: number,
    height: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material = hull,
    radialSegments = 12
  ) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  const addRing = (
    radius: number,
    tube: number,
    x: number,
    y: number,
    z: number,
    material: THREE.Material = glow,
    rotationX = 0
  ) => {
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, 12, 88), material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = rotationX;
    group.add(mesh);
    return mesh;
  };
  const addCrystal = (x: number, y: number, z: number, size: number, material: THREE.Material = glow, lean = 0) => {
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(size, 1), material);
    mesh.position.set(x, y, z);
    mesh.scale.y = 2.8;
    mesh.rotation.z = lean;
    mesh.rotation.x = lean * 0.4;
    group.add(mesh);
    return mesh;
  };
  const addCone = (radius: number, height: number, x: number, y: number, z: number, material: THREE.Material = hull) => {
    const mesh = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 10), material);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  const addBeam = (
    from: THREE.Vector3,
    to: THREE.Vector3,
    radius: number,
    material: THREE.Material = shadow
  ) => {
    const delta = to.clone().sub(from);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, delta.length(), 8), material);
    mesh.position.copy(from).add(to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
    group.add(mesh);
    return mesh;
  };

  switch (map.index) {
    case 1: {
      addRing(112, 11, 0, 55, 0, hull, 0.16);
      addRing(84, 2.4, 0, 55, 0, glow, 0.16);
      for (const x of [-92, -42, 42, 92]) {
        const mesa = new THREE.Mesh(new THREE.DodecahedronGeometry(28 + Math.abs(x) * 0.08, 1), shadow);
        mesa.position.set(x, -6, Math.sin(x) * 18);
        mesa.scale.y = 1.8;
        group.add(mesa);
      }
      break;
    }
    case 2: {
      addRing(92, 7, 0, -18, 0, gold, 0.14);
      for (let i = 0; i < 7; i++) {
        const angle = i / 7 * Math.PI * 2;
        const x = Math.cos(angle) * 72;
        const z = Math.sin(angle) * 55;
        addCylinder(8, 15, 54 + (i % 3) * 22, x, 12, z, shadow);
        addCone(10, 30 + (i % 3) * 8, x, 58 + (i % 3) * 10, z, glow);
      }
      break;
    }
    case 3: {
      for (const x of [-150, -48, 55, 158]) {
        addBox(11, 210, 14, x, 52, 0, shadow);
        addBox(88, 10, 13, x + (x < 0 ? 40 : -40), 160, 0, gold);
        addBox(8, 90, 8, x, -95, 0, glow);
        addBeam(new THREE.Vector3(x, 155, 0), new THREE.Vector3(x + (x < 0 ? 48 : -48), 65, 0), 2.8, hull);
      }
      addBox(360, 12, 18, 0, 205, 0, glow);
      break;
    }
    case 4: {
      for (let i = 0; i < 9; i++) {
        const x = (i - 4) * 28;
        addCrystal(x, 14 + (i % 4) * 14, Math.sin(i * 1.4) * 18, 15 + (i % 3) * 8, i % 2 === 0 ? glow : hull, (i - 4) * 0.11);
      }
      addRing(132, 2.2, 0, 24, 0, softGlow, 0.8);
      break;
    }
    case 5: {
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 38;
        const stem = addCylinder(3.2, 5.2, 90 + (i % 3) * 18, x, 35, Math.sin(i * 1.6) * 26, shadow);
        stem.rotation.z = (i - 3) * 0.07;
        const cap = new THREE.Mesh(new THREE.SphereGeometry(24 + (i % 2) * 8, 18, 14), softGlow);
        cap.scale.set(1.7, 0.62, 1.1);
        cap.position.set(x, 92 + (i % 3) * 18, Math.sin(i * 1.6) * 26);
        group.add(cap);
        addRing(27 + (i % 2) * 8, 1.2, x, 94 + (i % 3) * 18, Math.sin(i * 1.6) * 26, glow, Math.PI / 2);
      }
      break;
    }
    case 6: {
      for (let i = 0; i < 6; i++) {
        const x = (i - 2.5) * 42;
        const fin = addCrystal(x, 6, (i % 2) * 38, 22 + (i % 3) * 8, i % 2 === 0 ? gold : shadow, (i - 2.5) * 0.09);
        fin.scale.set(1.9, 1.1 + (i % 2) * 0.4, 0.45);
      }
      addRing(155, 2.1, 0, 25, 0, softGlow, 0.34);
      break;
    }
    case 7: {
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * 48;
        const h = 100 + (i % 4) * 48;
        addBox(30, h, 30, x, h * 0.5, 0, i % 2 === 0 ? hull : shadow);
        for (let floor = 0; floor < 5; floor++) {
          addBox(30.8, 2.4, 30.8, x, 18 + floor * 18, 15.8, glow);
        }
      }
      for (let bridge = 0; bridge < 4; bridge++) {
        addBox(310, 6, 12, 0, 64 + bridge * 28, -36 + bridge * 24, gold, bridge % 2 === 0 ? 0.03 : -0.03);
      }
      break;
    }
    case 8: {
      addRing(118, 5.5, 0, 12, 0, hull, 0.2);
      for (let i = 0; i < 8; i++) {
        const angle = i / 8 * Math.PI * 2;
        const x = Math.cos(angle) * 84;
        const z = Math.sin(angle) * 64;
        addCylinder(3.8, 7.8, 82 + (i % 3) * 16, x, 30, z, shadow);
        addRing(7.5, 1.4, x, 72 + (i % 3) * 8, z, glow);
      }
      break;
    }
    case 9: {
      addBox(250, 32, 90, 0, 0, 0, hull);
      for (const x of [-102, 102]) {
        addCylinder(12, 17, 74, x, -10, 0, shadow);
        addRing(21, 2.4, x, 34, 0, glow);
        addBox(18, 8, 210, x, 42, 0, gold, x < 0 ? -0.2 : 0.2);
        addCone(12, 40, x, -60, 0, shadow);
      }
      break;
    }
    case 10: {
      addRing(190, 9, 0, 10, 0, gold, 0.36);
      addRing(165, 1.9, 0, 10, 0, glow, 0.36);
      for (let i = 0; i < 16; i++) {
        const angle = i / 16 * Math.PI * 2;
        const x = Math.cos(angle) * 170;
        const z = Math.sin(angle) * 170;
        addBox(62, 5, 38, x, 8, z, i % 2 === 0 ? gold : hull, angle);
      }
      break;
    }
    case 11: {
      for (const side of [-1, 1]) {
        const slab = addBox(34, 240, 26, side * 72, 0, 0, hull, side * -0.18);
        slab.scale.z = 0.55;
        addRing(48, 2.6, side * 72, 72, 2, glow, 0.14);
      }
      addBox(250, 2.4, 4, 0, 26, 0, softGlow);
      addRing(108, 1.4, 0, 34, 0, glow, 0.62);
      break;
    }
    case 12: {
      addRing(150, 6.5, 0, 14, 0, hull, 0.28);
      for (let i = 0; i < 9; i++) {
        const x = (i - 4) * 34;
        addCylinder(3.5, 6.8, 142 + (i % 3) * 30, x, 48, 0, shadow);
        addRing(8.5, 1.4, x, 118 + (i % 3) * 14, 0, glow, Math.PI / 2);
      }
      break;
    }
    case 13: {
      addBox(250, 38, 160, 0, -12, 0, hull);
      for (const x of [-110, -55, 0, 55, 110]) {
        addBox(26, 155 + Math.abs(x) * 0.18, 26, x, 72, 0, shadow);
        addCone(20, 45, x, 180 + Math.abs(x) * 0.09, 0, gold);
      }
      const shield = new THREE.Mesh(new THREE.SphereGeometry(170, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.56), softGlow);
      shield.position.y = -10;
      group.add(shield);
      break;
    }
    case 14: {
      for (let i = 0; i < 11; i++) {
        const x = (i - 5) * 34;
        addCrystal(x, 24 + (i % 4) * 14, Math.sin(i * 1.4) * 24, 16 + (i % 3) * 12, i % 2 === 0 ? glow : hull, (i - 5) * 0.14);
      }
      addRing(178, 1.5, 0, 36, 0, softGlow, 0.75);
      break;
    }
    case 15: {
      addRing(190, 8.5, 0, 0, 0, hull, 0.28);
      addRing(142, 4.2, 0, 0, 0, gold, -0.38);
      addRing(98, 1.8, 0, 0, 0, glow, 0.9);
      addCylinder(22, 38, 90, 0, 0, 0, shadow);
      break;
    }
    case 16: {
      addRing(158, 10, 0, 10, 0, hull, 0.52);
      addRing(130, 2, 0, 10, 0, glow, 0.52);
      for (let i = 0; i < 18; i++) {
        const angle = i / 18 * Math.PI * 2;
        const x = Math.cos(angle) * 150;
        const y = Math.sin(angle) * 150;
        addBeam(new THREE.Vector3(0, 0, 0), new THREE.Vector3(x, y, 0), 3.2, shadow);
        addBox(36, 10, 58, x * 1.15, y * 1.15, 0, gold, angle);
      }
      break;
    }
    case 17: {
      for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 40;
        addCylinder(4, 7, 75 + (i % 3) * 20, x, 34, 0, shadow);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(24 + (i % 2) * 8, 16, 12), softGlow);
        cap.scale.set(1.4, 0.5, 1.1);
        cap.position.set(x, 84 + (i % 3) * 20, 0);
        group.add(cap);
      }
      for (let spore = 0; spore < 24; spore++) {
        const x = Math.sin(spore * 9.1) * 170;
        const y = 30 + (spore % 5) * 30;
        const mote = new THREE.Mesh(new THREE.SphereGeometry(2.4 + (spore % 3), 8, 6), glow);
        mote.position.set(x, y, Math.cos(spore * 4.7) * 80);
        group.add(mote);
      }
      break;
    }
    case 18: {
      addBox(320, 38, 78, 0, 0, 0, hull, 0.05);
      addBox(210, 14, 30, 0, 25, -12, shadow);
      for (const side of [-1, 1]) {
        const wing = addBox(180, 5, 72, side * 140, -8, 12, gold, side * 0.14);
        wing.userData.spinRate = side * 0.004;
        addBox(18, 60, 14, side * 205, -38, 12, hull);
        addBeam(new THREE.Vector3(side * 210, 26, -16), new THREE.Vector3(side * 290, -78, 36), 2.2, shadow);
      }
      addRing(90, 1.8, 0, 0, 0, glow, 0.62);
      break;
    }
    case 19: {
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * 48;
        addCylinder(18, 22, 18, x, 0, 0, hull, 8);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(17, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), gold);
        dome.position.set(x, 9, 0);
        group.add(dome);
        addBox(58, 2.4, 34, x, -12, 0, shadow);
      }
      break;
    }
    case 20: {
      const core = new THREE.Mesh(new THREE.SphereGeometry(36, 32, 24), new THREE.MeshBasicMaterial({ color: 0x010106 }));
      group.add(core);
      addRing(62, 9, 0, 0, 0, gold, 0.5);
      addRing(105, 3.2, 0, 0, 0, glow, 0.5);
      addRing(154, 1.8, 0, 0, 0, softGlow, 0.7);
      break;
    }
    case 21: {
      addRing(130, 3.2, 0, -14, 0, hull, 0.24);
      for (let i = 0; i < 13; i++) {
        const angle = i / 13 * Math.PI * 2;
        const x = Math.cos(angle) * (48 + (i % 3) * 12);
        const z = Math.sin(angle) * (42 + (i % 3) * 8);
        addCrystal(x, 18 + (i % 4) * 18, z, 11 + (i % 3) * 8, i % 2 === 0 ? glow : gold, Math.sin(angle) * 0.16);
      }
      break;
    }
    case 22: {
      addRing(165, 10, 0, 0, 0, gold, 0.15);
      addRing(115, 7, 0, 0, 0, shadow, -0.18);
      for (let i = 0; i < 16; i++) {
        const angle = i / 16 * Math.PI * 2;
        const tooth = addBox(22, 26, 12, Math.cos(angle) * 165, Math.sin(angle) * 165, 0, hull, angle);
      }
      addCylinder(30, 34, 52, 0, 0, 0, shadow);
      addRing(52, 3.5, 0, 0, 0, glow, 0.4);
      break;
    }
    case 23: {
      for (let ship = 0; ship < 3; ship++) {
        const x = (ship - 1) * 130;
        addBox(150, 22, 40, x, 22 + ship * 20, 0, hull, (ship - 1) * 0.08);
        addBox(90, 4, 90, x - 24, 8, 0, gold, (ship - 1) * -0.14);
        for (const side of [-1, 1]) {
          addBeam(new THREE.Vector3(x + side * 62, 24, 0), new THREE.Vector3(x + side * 110, -40, 0), 2.4, shadow);
        }
      }
      addRing(210, 1.8, 0, 18, 0, softGlow, 0.3);
      break;
    }
    case 24: {
      for (let rib = 0; rib < 9; rib++) {
        const x = (rib - 4) * 34;
        const height = 150 + (rib % 3) * 25;
        const leftBone = addBeam(new THREE.Vector3(x, -50, 0), new THREE.Vector3(x - 25, height, 0), 5.2, hull);
        const rightBone = addBeam(new THREE.Vector3(x, -50, 0), new THREE.Vector3(x + 25, height, 0), 5.2, shadow);
      }
      addBeam(new THREE.Vector3(-180, -40, 0), new THREE.Vector3(180, -40, 0), 7.5, gold);
      break;
    }
    case 25: {
      addRing(180, 8, 0, 0, 0, gold, 0.48);
      for (const side of [-1, 1]) {
        const boom = addBox(290, 12, 10, side * 190, 0, 0, shadow, side * 0.12);
        const panel = addBox(220, 4, 160, side * 330, 0, 0, gold, side * 0.12);
        for (let line = -3; line <= 3; line++) {
          addBox(2.2, 6, 160, side * 330 + line * 28, 4, 0, glow);
        }
      }
      break;
    }
    case 26: {
      for (let i = 0; i < 8; i++) {
        const x = (i - 3.5) * 48;
        const slab = addBox(64 + (i % 2) * 35, 8, 82, x, (i % 3) * 34, Math.sin(i * 1.1) * 42, i % 2 === 0 ? hull : gold, (i - 3.5) * 0.08);
        slab.userData.spinRate = i % 2 === 0 ? 0.0025 : -0.002;
      }
      addRing(210, 2.2, 0, 42, 0, softGlow, 0.7);
      break;
    }
    case 27: {
      addBox(430, 42, 110, 0, 0, 0, hull);
      addBox(290, 24, 70, 0, 35, -20, gold);
      for (const side of [-1, 1]) {
        const fin = addBeam(new THREE.Vector3(side * 160, 0, 24), new THREE.Vector3(side * 330, 18, 85), 11, shadow);
        fin.rotation.z = side * -0.16;
        addBox(80, 8, 26, side * 270, 20, 85, glow, side * -0.1);
        addCylinder(12, 18, 32, side * 150, -22, -56, shadow);
      }
      addRing(210, 2.6, 0, 28, 0, glow, 0.2);
      break;
    }
    case 28: {
      for (let coil = 0; coil < 7; coil++) {
        const x = (coil - 3) * 48;
        addCylinder(5, 12, 115 + (coil % 3) * 18, x, 20, 0, shadow);
        addRing(21 + (coil % 2) * 7, 2.8, x, 56, 0, glow, Math.PI / 2);
        addBeam(new THREE.Vector3(x, 80, 0), new THREE.Vector3(x + 18, 155, 0), 2.5, gold);
      }
      break;
    }
    case 29: {
      const darkCore = new THREE.Mesh(
        new THREE.SphereGeometry(58, 32, 24),
        new THREE.MeshBasicMaterial({ color: 0x010106 })
      );
      group.add(darkCore);
      addRing(96, 7.5, 0, 0, 0, shadow, 0.5);
      addRing(142, 2.8, 0, 0, 0, glow, 0.5);
      for (let i = 0; i < 6; i++) {
        const angle = i / 6 * Math.PI * 2;
        const x = Math.cos(angle) * 165;
        const z = Math.sin(angle) * 130;
        addCylinder(6, 12, 155 + (i % 2) * 34, x, 40, z, hull);
      }
      break;
    }
    case 30: {
      addRing(230, 10, 0, 0, 0, glow, 0.18);
      addRing(190, 3, 0, 0, 0, gold, 0.18);
      for (let i = 0; i < 7; i++) {
        const angle = i / 7 * Math.PI * 2;
        const x = Math.cos(angle) * 225;
        const z = Math.sin(angle) * 190;
        const spire = addCone(24, 250 + (i % 2) * 70, x, 96, z, hull);
        spire.rotation.z = -Math.cos(angle) * 0.22;
        spire.rotation.x = Math.sin(angle) * 0.22;
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(9, 12, 10), glow);
        beacon.position.set(x, 230 + (i % 2) * 70, z);
        group.add(beacon);
      }
      break;
    }
  }

  const beaconLight = new THREE.PointLight(profile.accent, 2.8, 920, 1.7);
  beaconLight.position.set(0, 70, 120);
  group.add(beaconLight);
  group.userData.spinRate = [10, 15, 16, 20, 22, 30].includes(map.index) ? 0.0065 : 0.0015;
  worldGroup.add(group);
}

function createSculptedAsteroidGeometry(seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  const s1 = seed * 1.37 + 0.7;
  const s2 = seed * 2.13 + 1.9;
  const s3 = seed * 0.79 + 3.1;
  // Deterministic 3 crater centers per asteroid shape for authentic pitted space rocks
  const craters = [
    new THREE.Vector3(Math.sin(s1), Math.cos(s2), Math.sin(s3)).normalize(),
    new THREE.Vector3(Math.cos(s2), Math.sin(s3), -Math.cos(s1)).normalize(),
    new THREE.Vector3(-Math.sin(s3), Math.cos(s1), Math.sin(s2)).normalize(),
  ];
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const dir = v.clone().normalize();
    // Multi-octave rocky ridges + oblong asteroid asymmetry
    const n1 = Math.sin(dir.x * 3.1 + s1) * Math.cos(dir.y * 2.7 + s2) * Math.sin(dir.z * 3.4 + s3);
    const n2 = Math.sin(dir.x * 7.2 - s2) * Math.sin(dir.y * 6.5 + s3) * Math.cos(dir.z * 6.9 + s1);
    let r = 1.0 + n1 * 0.24 + n2 * 0.085;
    // Carve concave impact craters with raised rims
    for (let c = 0; c < craters.length; c++) {
      const d = dir.distanceTo(craters[c]);
      if (d < 0.44) {
        const bowl = 1 - d / 0.44;
        r -= bowl * bowl * 0.22;
      } else if (d < 0.56) {
        const rim = 1 - Math.abs(d - 0.5) / 0.06;
        r += rim * 0.055;
      }
    }
    v.copy(dir).multiplyScalar(Math.max(0.55, r));
    // Slight realistic triaxial ellipsoid stretch
    v.x *= 1.12;
    v.y *= 0.86;
    v.z *= 1.04;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function addAsteroidBelt(map: MapDef, spline: THREE.CatmullRomCurve3, worldGroup: THREE.Group, textures: SpaceEnvironmentTextures): void {
  const profile = getSpaceWorldProfile(map.index);
  const random = seededRandom(map.index * 173 + 61);

  const rockTex = textures.canyonRock ?? textures.orbitalGateHull;
  const lavaTex = textures.volcanoBasalt ?? rockTex;
  const iceTex = textures.glacierIce ?? rockTex;

  const configureWrap = (tex: THREE.Texture | null | undefined, repeat = 2) => {
    if (!tex) return null;
    const cloned = tex.clone();
    cloned.wrapS = THREE.RepeatWrapping;
    cloned.wrapT = THREE.RepeatWrapping;
    cloned.repeat.set(repeat, repeat);
    cloned.colorSpace = THREE.SRGBColorSpace;
    cloned.needsUpdate = true;
    return registerSpaceTexture(worldGroup, cloned);
  };

  const rockMap = configureWrap(rockTex, 2);
  const lavaMap = configureWrap(lavaTex, 2);
  const iceMap = configureWrap(iceTex, 2);

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xe6d4be,
    map: rockMap,
    bumpMap: rockMap ?? textures.bumpTex,
    bumpScale: 0.72,
    roughness: 0.76,
    metalness: 0.12,
    emissive: 0x261d17,
    emissiveIntensity: 0.28,
  });

  const lavaMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: lavaMap,
    bumpMap: lavaMap ?? textures.bumpTex,
    bumpScale: 0.85,
    roughness: 0.68,
    metalness: 0.16,
    emissive: 0xff5e1a,
    emissiveMap: lavaMap,
    emissiveIntensity: 0.92,
  });

  const iceMat = new THREE.MeshStandardMaterial({
    color: 0xe8f7ff,
    map: iceMap,
    bumpMap: iceMap ?? textures.bumpTex,
    bumpScale: 0.65,
    roughness: 0.34,
    metalness: 0.24,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.22,
  });

  // 4 distinct cratered sculpted asteroid shapes reused across moving rocks for 60 FPS + rich realism
  const asteroidGeos = [0, 1, 2, 3].map((k) => createSculptedAsteroidGeometry(map.index * 13 + k * 7 + 1));
  const darkIronRockMat = new THREE.MeshStandardMaterial({
    color: 0x5c6472,
    map: rockMap,
    bumpMap: rockMap ?? textures.bumpTex,
    bumpScale: 0.72,
    roughness: 0.78,
    metalness: 0.28,
  });
  const pickMaterial = (i: number) => {
    if (profile.body === 'ice' || profile.body === 'crystal') {
      return i % 3 === 0 ? rockMat : iceMat;
    }
    if (map.theme === 'volcano') {
      return i % 3 === 0 ? lavaMat : rockMat;
    }
    // Authentic natural rocky basalt & dark metallic asteroids (ZERO glowing orange lava rocks on space maps!)
    return i % 3 === 0 ? darkIronRockMat : rockMat;
  };

  // Track placed asteroid centers so ZERO asteroids ever overlap or clump together!
  const placedAsteroids: Array<{ pos: THREE.Vector3; rad: number }> = [];
  const hasClearance = (pos: THREE.Vector3, rad: number, extraGap = 75) =>
    placedAsteroids.every((a) => a.pos.distanceTo(pos) > a.rad + rad + extraGap);

  // 1. 18 Hero Near-Corridor Moving & Tumbling Asteroids with DRAMATIC VARIED SIZES (small 7m -> giant 62m!)
  for (let i = 0; i < 18; i++) {
    const t = 0.04 + (i / 18) * 0.92 + (random() - 0.5) * 0.015;
    const clampedT = THREE.MathUtils.clamp(t, 0.02, 0.98);
    const point = spline.getPointAt(clampedT);
    const tangent = spline.getTangentAt(clampedT).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
    const side = i % 2 === 0 ? 1 : -1;
    // Authentic wide size distribution: small nimble rocks, medium boulders, and huge towering monoliths!
    const tier = i % 4;
    const radius =
      tier === 0
        ? 6.5 + random() * 6.5
        : tier === 1
        ? 14.0 + random() * 11.0
        : tier === 2
        ? 26.0 + random() * 14.0
        : 44.0 + random() * 22.0;
    let basePos: THREE.Vector3 | null = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      const lateralDist = 92 + radius * 1.45 + random() * 260;
      const verticalOff = (random() - 0.48) * 195;
      const cand = point
        .clone()
        .addScaledVector(right, side * lateralDist)
        .add(new THREE.Vector3(0, verticalOff, (random() - 0.5) * 85));
      if (hasClearance(cand, radius, 85)) {
        basePos = cand;
        break;
      }
    }
    if (!basePos) continue;
    placedAsteroids.push({ pos: basePos, rad: radius });

    const rock = new THREE.Mesh(asteroidGeos[i % asteroidGeos.length], pickMaterial(i));
    rock.scale.set(
      radius * (0.82 + random() * 0.42),
      radius * (0.72 + random() * 0.38),
      radius * (0.82 + random() * 0.42)
    );
    rock.position.copy(basePos);
    rock.rotation.set(random() * Math.PI * 2, random() * Math.PI * 2, random() * Math.PI * 2);
    rock.name = `moving-asteroid-${map.index}-${i}`;
    rock.userData.orbitAsteroid = {
      baseX: basePos.x,
      baseY: basePos.y,
      baseZ: basePos.z,
      ampX: 9 + random() * 16,
      ampY: 7 + random() * 14,
      ampZ: 6 + random() * 12,
      speed: (tier === 0 ? 0.42 : 0.22) + random() * 0.34,
      phase: random() * Math.PI * 2,
      rotX: (random() - 0.5) * 0.58,
      rotY: (random() - 0.5) * 0.64,
      rotZ: (random() - 0.5) * 0.48,
    };
    worldGroup.add(rock);
  }

  // 2. 18 Distant Drifting Asteroid Belt Rocks (varied sizes from 14m up to colossal 95m monoliths!)
  for (let i = 0; i < 18; i++) {
    const t = random() * 0.94 + 0.03;
    const point = spline.getPointAt(t);
    const tangent = spline.getTangentAt(t).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
    const side = random() > 0.5 ? 1 : -1;
    const radius = i % 3 === 0 ? 58 + random() * 38 : 15 + random() * 28;
    let basePos: THREE.Vector3 | null = null;
    for (let attempt = 0; attempt < 8; attempt++) {
      const cand = point
        .clone()
        .addScaledVector(right, side * (420 + random() * 1250))
        .add(new THREE.Vector3((random() - 0.5) * 240, (random() - 0.5) * 760, (random() - 0.5) * 240));
      if (hasClearance(cand, radius, 145)) {
        basePos = cand;
        break;
      }
    }
    if (!basePos) continue;
    placedAsteroids.push({ pos: basePos, rad: radius });

    const rock = new THREE.Mesh(asteroidGeos[(i + 1) % asteroidGeos.length], pickMaterial(i + 1));
    rock.scale.set(
      radius * (0.85 + random() * 0.38),
      radius * (0.76 + random() * 0.35),
      radius * (0.85 + random() * 0.38)
    );
    rock.position.copy(basePos);
    rock.rotation.set(random() * Math.PI * 2, random() * Math.PI * 2, random() * Math.PI * 2);
    rock.userData.orbitAsteroid = {
      baseX: basePos.x,
      baseY: basePos.y,
      baseZ: basePos.z,
      ampX: 10 + random() * 18,
      ampY: 8 + random() * 14,
      ampZ: 6 + random() * 12,
      speed: 0.12 + random() * 0.22,
      phase: random() * Math.PI * 2,
      rotX: (random() - 0.5) * 0.26,
      rotY: (random() - 0.5) * 0.30,
      rotZ: (random() - 0.5) * 0.22,
    };
    worldGroup.add(rock);
  }
}


function createNebulaParticleTexture(worldGroup: THREE.Group): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable for nebula particle sprites.');
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size * 0.48);
  gradient.addColorStop(0, 'rgba(255,255,255,0.82)');
  gradient.addColorStop(0.18, 'rgba(255,255,255,0.48)');
  gradient.addColorStop(0.46, 'rgba(255,255,255,0.14)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return registerSpaceTexture(worldGroup, texture) as THREE.CanvasTexture;
}

function addVolumetricNebulaField(
  map: MapDef,
  spline: THREE.CatmullRomCurve3,
  worldGroup: THREE.Group
): void {
  const profile = getSpaceWorldProfile(map.index);
  const random = seededRandom(map.index * 1237 + 211);
  const clusterCount = 5;
  const mainCount = 1600;
  const filamentCount = 800;
  const mainPositions = new Float32Array(mainCount * 3);
  const mainColors = new Float32Array(mainCount * 3);
  const filamentPositions = new Float32Array(filamentCount * 3);
  const filamentColors = new Float32Array(filamentCount * 3);
  const accent = new THREE.Color(profile.accent);
  const atmosphere = new THREE.Color(profile.atmosphere);
  const white = new THREE.Color(0xe4f3ff);

  const gaussian = () => (random() + random() + random() + random() - 2) * 0.72;

  for (let i = 0; i < mainCount; i++) {
    const cluster = i % clusterCount;
    const t = 0.08 + cluster * 0.132 + gaussian() * 0.012;
    const point = spline.getPointAt(THREE.MathUtils.clamp(t, 0.015, 0.98));
    const tangent = spline.getTangentAt(THREE.MathUtils.clamp(t, 0.015, 0.98)).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
    const side = cluster % 2 === 0 ? 1 : -1;
    const center = point.clone()
      .addScaledVector(right, side * (1680 + (cluster % 3) * 330))
      .add(new THREE.Vector3(0, 360 + (cluster % 4) * 155, -80 + gaussian() * 150));
    const p = center
      .addScaledVector(right, gaussian() * 720)
      .add(new THREE.Vector3(gaussian() * 310, gaussian() * 360, gaussian() * 690));
    mainPositions.set([p.x, p.y, p.z], i * 3);
    const color = (i % 5 === 0 ? white : i % 2 === 0 ? accent : atmosphere)
      .clone()
      .multiplyScalar(0.28 + random() * 0.62);
    mainColors.set([color.r, color.g, color.b], i * 3);
  }

  for (let i = 0; i < filamentCount; i++) {
    const cluster = i % clusterCount;
    const t = 0.09 + cluster * 0.13 + gaussian() * 0.018;
    const point = spline.getPointAt(THREE.MathUtils.clamp(t, 0.015, 0.98));
    const tangent = spline.getTangentAt(THREE.MathUtils.clamp(t, 0.015, 0.98)).normalize();
    const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
    const side = cluster % 2 === 0 ? -1 : 1;
    const p = point
      .addScaledVector(right, side * (1400 + (cluster % 3) * 310 + gaussian() * 520))
      .add(new THREE.Vector3(gaussian() * 360, 250 + gaussian() * 520, gaussian() * 760));
    filamentPositions.set([p.x, p.y, p.z], i * 3);
    const color = (i % 4 === 0 ? white : i % 3 === 0 ? accent : atmosphere)
      .clone()
      .multiplyScalar(0.42 + random() * 0.72);
    filamentColors.set([color.r, color.g, color.b], i * 3);
  }

  const sprite = createNebulaParticleTexture(worldGroup);
  const mainGeometry = new THREE.BufferGeometry();
  mainGeometry.setAttribute('position', new THREE.BufferAttribute(mainPositions, 3));
  mainGeometry.setAttribute('color', new THREE.BufferAttribute(mainColors, 3));
  const mainClouds = new THREE.Points(
    mainGeometry,
    new THREE.PointsMaterial({
      map: sprite,
      size: 210,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.055,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    })
  );
  mainClouds.name = `volumetric-nebula-clouds-${map.index}`;
  mainClouds.userData.driftRate = 0.035;
  worldGroup.add(mainClouds);

  const filamentGeometry = new THREE.BufferGeometry();
  filamentGeometry.setAttribute('position', new THREE.BufferAttribute(filamentPositions, 3));
  filamentGeometry.setAttribute('color', new THREE.BufferAttribute(filamentColors, 3));
  const filaments = new THREE.Points(
    filamentGeometry,
    new THREE.PointsMaterial({
      map: sprite,
      size: 62,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.065,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
      toneMapped: false,
    })
  );
  filaments.name = `volumetric-nebula-filaments-${map.index}`;
  filaments.userData.driftRate = -0.022;
  worldGroup.add(filaments);
}

function createStarSpriteTexture(worldGroup: THREE.Group): THREE.CanvasTexture {
  // Razor-crisp astronomical pinpoint star sprite (tiny hot core, minimal halo so stars NEVER blob together!)
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable for star sprites.');
  const half = size / 2;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  grad.addColorStop(0.09, 'rgba(255,255,255,0.88)');
  grad.addColorStop(0.22, 'rgba(215,236,255,0.22)');
  grad.addColorStop(0.45, 'rgba(180,212,255,0.03)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return registerSpaceTexture(worldGroup, texture) as THREE.CanvasTexture;
}

function addDistantStarClusters(
  map: MapDef,
  spline: THREE.CatmullRomCurve3,
  splineLength: number,
  worldGroup: THREE.Group,
  starSprite: THREE.CanvasTexture
): void {
  const profile = getSpaceWorldProfile(map.index);
  const random = seededRandom(map.index * 811 + 53);
  const gauss = () => (random() + random() + random() + random() - 2.0) * 0.65;

  // 1. 6 delicate, ultra-distant airy open star fields (tiny crisp pinpoints, wide dispersion, ZERO clumped white balls!)
  const clusterCount = 6;
  const starsPerCluster = 85;
  const totalClusterStars = clusterCount * starsPerCluster;
  const cPos = new Float32Array(totalClusterStars * 3);
  const cCol = new Float32Array(totalClusterStars * 3);

  const spectral = [
    new THREE.Color(0x9bb8ff),
    new THREE.Color(0xdbe8ff),
    new THREE.Color(0xffffff),
    new THREE.Color(0xfff1d6),
    new THREE.Color(0xffcfa0),
  ];

  const coreGlowTex = createNebulaParticleTexture(worldGroup);

  for (let c = 0; c < clusterCount; c++) {
    const t = 0.08 + (c / clusterCount) * 0.84;
    const base = spline.getPointAt(t);
    const azimuth = (c * 2.39996 + map.index * 0.7) % (Math.PI * 2);
    const elev = (random() - 0.3) * 1.05;
    const dist = 6200 + random() * 2000;
    const center = new THREE.Vector3(
      base.x + Math.cos(azimuth) * Math.cos(elev) * dist,
      base.y + Math.sin(elev) * dist,
      base.z + Math.sin(azimuth) * Math.cos(elev) * dist - splineLength * 0.04
    );
    const spread = 620 + random() * 480;
    const isWarmCluster = c % 3 === 0;
    const clusterTint = isWarmCluster
      ? new THREE.Color(0xffe0b2)
      : c % 3 === 1
      ? new THREE.Color(0xbce0ff)
      : new THREE.Color(profile.accent).lerp(new THREE.Color(0xffffff), 0.62);

    for (let s = 0; s < starsPerCluster; s++) {
      const idx = c * starsPerCluster + s;
      // Wide airy dispersion so individual stars remain clearly separated and never clump into blobs
      const radialSpread = 0.45 + Math.pow(random(), 0.85) * 1.45;
      const sx = center.x + gauss() * spread * radialSpread;
      const sy = center.y + gauss() * spread * radialSpread;
      const sz = center.z + gauss() * spread * radialSpread;
      cPos.set([sx, sy, sz], idx * 3);

      const baseSpec = spectral[Math.floor(random() * spectral.length)];
      const bright = 0.42 + random() * 0.55;
      const col = baseSpec.clone().lerp(clusterTint, 0.25).multiplyScalar(bright);
      cCol.set([col.r, col.g, col.b], idx * 3);
    }
  }

  const clusterGeo = new THREE.BufferGeometry();
  clusterGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
  clusterGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
  const clusterPoints = new THREE.Points(
    clusterGeo,
    new THREE.PointsMaterial({
      map: starSprite,
      size: 6.2,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  clusterPoints.name = `distant-star-clusters-${map.index}`;
  worldGroup.add(clusterPoints);

  // 2. 2 subtle faraway tilted spiral galaxies (fine pinpoint stars, whisper-soft core — ZERO white blotches!)
  for (let gIdx = 0; gIdx < 2; gIdx++) {
    const gStars = 460;
    const gPos = new Float32Array(gStars * 3);
    const gCol = new Float32Array(gStars * 3);
    const gCenter = spline.getPointAt(0.32 + gIdx * 0.36).add(
      new THREE.Vector3(
        (gIdx % 2 === 0 ? 1 : -1) * (6600 + gIdx * 900),
        2200 + gIdx * 550,
        -splineLength * (0.08 + gIdx * 0.05)
      )
    );
    const tiltQ = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(0.45 + gIdx * 0.35, gIdx * 1.15, 0.26 - gIdx * 0.32)
    );
    const armHue = gIdx === 1 ? new THREE.Color(0x9ecaff) : new THREE.Color(profile.accent).lerp(new THREE.Color(0xdbeafe), 0.6);
    const bulgeHue = new THREE.Color(0xffe4b8);
    const vTmp = new THREE.Vector3();

    for (let i = 0; i < gStars; i++) {
      const arm = i % 4;
      const frac = Math.pow(random(), 1.1);
      const rad = 55 + frac * (880 + gIdx * 160);
      const angle = frac * 4.8 + arm * (Math.PI * 0.5) + gauss() * (0.34 + frac * 0.36);
      vTmp.set(
        Math.cos(angle) * rad,
        gauss() * (46 * (1 - frac * 0.65) + 14),
        Math.sin(angle) * rad
      );
      vTmp.applyQuaternion(tiltQ).add(gCenter);
      gPos.set([vTmp.x, vTmp.y, vTmp.z], i * 3);

      const col = bulgeHue
        .clone()
        .lerp(armHue, smooth01((frac - 0.14) * 1.5))
        .multiplyScalar(0.34 + (1 - frac) * 0.48 + random() * 0.22);
      gCol.set([col.r, col.g, col.b], i * 3);
    }

    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
    gGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
    const galaxyMesh = new THREE.Points(
      gGeo,
      new THREE.PointsMaterial({
        map: starSprite,
        size: 5.4,
        vertexColors: true,
        transparent: true,
        opacity: 0.66,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
        depthWrite: false,
        fog: false,
      })
    );
    galaxyMesh.name = `distant-spiral-galaxy-${map.index}-${gIdx}`;
    worldGroup.add(galaxyMesh);

    const bulgeGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: coreGlowTex,
        color: bulgeHue,
        transparent: true,
        opacity: 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    bulgeGlow.position.copy(gCenter);
    bulgeGlow.scale.setScalar(340 + gIdx * 70);
    worldGroup.add(bulgeGlow);
  }
}

export function buildSpaceEnvironment(
  map: MapDef,
  spline: THREE.CatmullRomCurve3,
  splineLength: number,
  worldGroup: THREE.Group,
  textures: SpaceEnvironmentTextures
): { skyMesh: THREE.Mesh; ambientParticles: THREE.Points } {
  const profile = getSpaceWorldProfile(map.index);
  worldGroup.userData.spaceGeneratedTextures = [];

  const skyTexture = createSkyTexture(map, textures.skyOrbital, worldGroup);
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(SPACE_SKY_DOME_RADIUS, 64, 40),
    new THREE.MeshBasicMaterial({
      map: skyTexture,
      color: 0xffffff,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      toneMapped: false,
    })
  );
  skyMesh.position.copy(spline.getPointAt(0.5));
  skyMesh.name = `deep-space-sky-${map.index}`;
  skyMesh.frustumCulled = false;
  worldGroup.add(skyMesh);

  const random = seededRandom(map.index * 409 + 7);
  const starSprite = createStarSpriteTexture(worldGroup);
  const starLayers = [
    { count: 2200, radius: 9800, size: 5.0, opacity: 0.68 },
    { count: 1600, radius: 7600, size: 7.4, opacity: 0.80 },
    { count: 800, radius: 5600, size: 10.2, opacity: 0.90 },
  ];
  let ambientParticles: THREE.Points | null = null;

  starLayers.forEach((layer, layerIndex) => {
    const positions = new Float32Array(layer.count * 3);
    const colors = new Float32Array(layer.count * 3);
    const palette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xb9dcff),
      new THREE.Color(0x9bb8ff),
      new THREE.Color(0xfff1d6),
      new THREE.Color(0xffcfa0),
    ];
    for (let i = 0; i < layer.count; i++) {
      const t = random() * 0.98 + 0.01;
      const point = spline.getPointAt(t);
      const tangent = spline.getTangentAt(t).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
      const side = (random() > 0.5 ? 1 : -1) * (900 + random() * layer.radius);
      const up = (random() - 0.5) * layer.radius * 1.35;
      const depth = (random() - 0.5) * layer.radius * 0.72;
      const pos = point.clone().addScaledVector(right, side).add(new THREE.Vector3(0, up, depth));
      positions.set([pos.x, pos.y, pos.z], i * 3);
      const color = palette[Math.floor(random() * palette.length)];
      const brightness = 0.48 + random() * 0.72;
      colors.set([color.r * brightness, color.g * brightness, color.b * brightness], i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const material = new THREE.PointsMaterial({
      map: starSprite,
      size: layer.size,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: layer.opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const stars = new THREE.Points(geometry, material);
    stars.name = `deep-space-star-layer-${map.index}-${layerIndex}`;
    worldGroup.add(stars);
    if (layerIndex === 1) ambientParticles = stars;
  });

  // Rich distant globular & open star clusters + 3 tilted multi-arm spiral galaxies
  addDistantStarClusters(map, spline, splineLength, worldGroup, starSprite);

  addVolumetricNebulaField(map, spline, worldGroup);
  addCelestialBody(map, spline, worldGroup, textures);
  addSignatureStructure(map, spline, worldGroup, textures);
  addMapHeroLandmark(map, spline, worldGroup, textures);
  addAsteroidBelt(map, spline, worldGroup, textures);

  const moonPhoto = loadCachedPlanetPhoto('/assets/planets/planet_moon.jpg');
  const smallMoon = new THREE.Mesh(
    new THREE.SphereGeometry(150 + (map.index % 3) * 38, 48, 32),
    new THREE.MeshStandardMaterial({
      color: moonPhoto ? 0xeef4ff : profile.secondary,
      map: moonPhoto,
      roughness: 0.84,
      metalness: 0.06,
      bumpMap: moonPhoto ?? textures.bumpTex,
      bumpScale: 0.65,
    })
  );
  const moonPoint = spline.getPointAt(0.72);
  const moonTangent = spline.getTangentAt(0.72).normalize();
  const moonRight = new THREE.Vector3().crossVectors(moonTangent, new THREE.Vector3(0, 1, 0)).normalize();
  smallMoon.position.copy(moonPoint).addScaledVector(moonRight, map.index % 2 === 0 ? -3300 : 3300);
  smallMoon.position.y += 1380 + (map.index % 4) * 155;
  smallMoon.name = `orbital-moon-${map.index}`;
  smallMoon.userData.spinRate = 0.012;
  worldGroup.add(smallMoon);

  return { skyMesh, ambientParticles: ambientParticles ?? new THREE.Points() };
}

