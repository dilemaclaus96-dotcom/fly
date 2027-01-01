import * as THREE from 'three';
import type { MapDef } from './airCatalog';
import { ASTEROID_MOTION_PRESET_COUNT, computePlanetDayNightSunDir } from './asteroidMotion';
import { computeCargoPlatformAnchor } from './cargoAndPortalVisuals';
import {
  JUPITER_PHOTO_FRAGMENT,
  JUPITER_ATMO_OUTER_FRAGMENT,
  MOON_REALISTIC_PHOTO_FRAGMENT,
  OCEAN_WATER_PLANET_FRAGMENT,
  OCEAN_ATMO_OUTER_FRAGMENT,
  buildGasMeteoriteSharedResources,
  createGasMeteoriteAssembly,
  createLunarCraterAsteroidGeometry,
  createLunarCraterTextures,
  createGraphiteMetalMeteoriteTextures,
  createObsidianMeteoriteTextures,
  createOceanReefMeteoriteTextures,
  type GasMeteoriteSharedResources,
} from './mapMeteoriteVisuals';
import {
  WAR_SHATTERED_PLANET_FRAGMENT,
  WAR_SHATTERED_ATMO_FRAGMENT,
  PLASMA_GLOBE_PLANET_FRAGMENT,
  PLASMA_GLOBE_OUTER_FRAGMENT,
  TRASH_PLANET_FRAGMENT,
  TRASH_ATMO_OUTER_FRAGMENT,
  createSpaceMineSharedResources,
  createBlinkingFiveDotMine,
  createSpikedNavalMine,
  createElectricChargeOrbSharedResources,
  createElectricChargeOrb,
  createSpaceJunkSharedResources,
  createSpaceJunkAssembly,
  type SpaceMineSharedResources,
  type ElectricChargeOrbSharedResources,
  type SpaceJunkSharedResources,
} from './map678Visuals';
import {
  SNOW_PLANET_FRAGMENT,
  SNOW_BLIZZARD_CLOUDS_FRAGMENT,
  SNOW_ATMO_OUTER_FRAGMENT,
  createMap9SnowstormSkyMaterial,
  createStormOvercastSkyTexture,
  createMap10LavaSharedResources,
  createPureMoltenLavaMass,
  createCooledMagmaStone,
  createIceMeteoriteSharedResources,
  createIceMeteoriteAssembly,
  type Map10LavaSharedResources,
  type IceMeteoriteSharedResources,
} from './map910Visuals';
import {
  createJellyfishSharedResources,
  createJellyfishAssembly,
  type JellyfishSharedResources,
} from './map5Jellyfish';
import type { ElectricOrbRepulsionNode } from './asteroidMotion';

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
  asteroidRegolith?: THREE.Texture | null;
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
  { name: 'Lumen Asteroid Frontier', archetype: 'floating basalt asteroid cathedral', body: 'rocky', structure: 'ring_station', primary: 0x344c6d, secondary: 0x111b35, accent: 0x48eaff, atmosphere: 0x397dce, debris: true, rings: false },
  { name: 'Ashen Moon', archetype: 'volcanic moon and plasma vents', body: 'rocky', structure: 'citadel', primary: 0x512d3b, secondary: 0x180d20, accent: 0xff744e, atmosphere: 0xf05a4f, debris: true, rings: false },
  { name: 'Astra Shipyards', archetype: 'industrial orbital shipyard and dry docks', body: 'gas', structure: 'shipyard', primary: 0x385b79, secondary: 0x101d32, accent: 0x42dfff, atmosphere: 0x2d98c4, debris: true, rings: true },
  { name: 'Cryo Halo', archetype: 'fractured ice moon and aurora', body: 'ice', structure: 'crystal_reef', primary: 0x4589ad, secondary: 0x0a2947, accent: 0x86fff2, atmosphere: 0x55caff, debris: true, rings: false },
  { name: 'Eden-9', archetype: 'bioluminescent exoplanet canopy in orbit', body: 'rocky', structure: 'ring_station', primary: 0x236e69, secondary: 0x071f2b, accent: 0x83ffd2, atmosphere: 0x34dbb5, debris: false, rings: true },
  { name: 'Sirocco Belt', archetype: 'sandstone moon fragments in a dust belt', body: 'rocky', structure: 'wreckage', primary: 0x99623c, secondary: 0x2a1726, accent: 0xffc66d, atmosphere: 0xd89552, debris: true, rings: false },
  { name: 'Neon Vertical', archetype: 'orbital megacity towers and skybridges', body: 'rocky', structure: 'citadel', primary: 0x3e438a, secondary: 0x0a1031, accent: 0x65eaff, atmosphere: 0x7164d9, debris: false, rings: true },
  { name: 'Pelagic Abyss', archetype: 'ocean moon with submerged orbital vents', body: 'ice', structure: 'magnetar', primary: 0x155d83, secondary: 0x031b31, accent: 0x55eaff, atmosphere: 0x258fc7, debris: true, rings: false },
  { name: 'Asterion Refinery', archetype: 'asteroid refinery and mining platforms', body: 'rocky', structure: 'shipyard', primary: 0x626e80, secondary: 0x111827, accent: 0xffb35f, atmosphere: 0x647da1, debris: true, rings: false },
  { name: 'Helios Gate', archetype: 'solar core with levitating molten lava and cooled magma', body: 'star', structure: 'solar_array', primary: 0xe9a94f, secondary: 0x392c42, accent: 0xffe29b, atmosphere: 0xffae55, debris: false, rings: false },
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
  if (map.index === 9) {
    return createStormOvercastSkyTexture((tex) => registerSpaceTexture(worldGroup, tex));
  }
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
    // Generate smooth procedural nebula base at 512x256 with zero per-pixel object allocations,
    // then upscale onto the 2048x1024 sky canvas so startup never stalls the main thread.
    const noiseW = 512;
    const noiseH = 256;
    const noiseCanvas = document.createElement('canvas');
    noiseCanvas.width = noiseW;
    noiseCanvas.height = noiseH;
    const noiseCtx = noiseCanvas.getContext('2d');
    if (noiseCtx) {
      const image = noiseCtx.createImageData(noiseW, noiseH);
      const data = image.data;
      const br = liftedBase.r;
      const bg = liftedBase.g;
      const bb = liftedBase.b;
      const nr = nebula.r;
      const ng = nebula.g;
      const nb = nebula.b;
      for (let y = 0; y < noiseH; y++) {
        const v = y / noiseH;
        const rowOffset = y * noiseW;
        for (let x = 0; x < noiseW; x++) {
          const u = x / noiseW;
          const cloud = fractalNoise(layers, u, v);
          const density = smooth01((cloud - 0.46) * 3.1);
          const mix = density * 0.52;
          const gain = 0.42 + density * 0.78;
          const r = (br + (nr - br) * mix) * gain;
          const g = (bg + (ng - bg) * mix) * gain;
          const b = (bb + (nb - bb) * mix) * gain;
          const idx = (rowOffset + x) * 4;
          data[idx] = r <= 0 ? 0 : r >= 1 ? 255 : (r * 255 + 0.5) | 0;
          data[idx + 1] = g <= 0 ? 0 : g >= 1 ? 255 : (g * 255 + 0.5) | 0;
          data[idx + 2] = b <= 0 ? 0 : b >= 1 ? 255 : (b * 255 + 0.5) | 0;
          data[idx + 3] = 255;
        }
      }
      noiseCtx.putImageData(image, 0, 0);
      ctx.drawImage(noiseCanvas, 0, 0, canvas.width, canvas.height);
    } else {
      const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      gradient.addColorStop(0, `#${liftedBase.clone().multiplyScalar(0.65).getHexString()}`);
      gradient.addColorStop(0.52, `#${liftedBase.getHexString()}`);
      gradient.addColorStop(1, '#070f26');
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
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

  // Keep Map 1 & Map 2 sky domes untouched; omit thick curved snake-like bezier filaments on Maps 3+
  if (map.index <= 2) {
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
  }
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

function createFastPlanetCloudTexture(
  mapIndex: number,
  worldGroup: THREE.Group
): THREE.CanvasTexture {
  const width = 512;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable for planetary clouds.');

  const layers = makeNoiseLayers(mapIndex * 317 + 41);
  const detailLayers = makeNoiseLayers(mapIndex * 911 + 83);
  const cloudImage = ctx.createImageData(width, height);
  const data = cloudImage.data;

  for (let y = 0; y < height; y++) {
    const v = y / height;
    const rowOffset = y * width;
    for (let x = 0; x < width; x++) {
      const u = x / width;
      const broad = fractalNoise(layers, u, v);
      const detail = fractalNoise(detailLayers, u * 2.4, v * 2.1);
      const cloudNoise = detail * 0.68 + broad * 0.32;
      const cloudAlpha = smooth01((cloudNoise - 0.57) * 5.0) * (0.18 + broad * 0.45);
      const idx = (rowOffset + x) * 4;
      data[idx] = 236;
      data[idx + 1] = 246;
      data[idx + 2] = 255;
      data[idx + 3] = (cloudAlpha * 255 + 0.5) | 0;
    }
  }
  ctx.putImageData(cloudImage, 0, 0);

  const clouds = new THREE.CanvasTexture(canvas);
  clouds.colorSpace = THREE.SRGBColorSpace;
  clouds.wrapS = THREE.RepeatWrapping;
  clouds.wrapT = THREE.ClampToEdgeWrapping;
  return registerSpaceTexture(worldGroup, clouds) as THREE.CanvasTexture;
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

const EARTH_DAYNIGHT_VERTEX = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;
  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldNormal = normalize(mat3(modelMatrix) * normal);
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const EARTH_DAYNIGHT_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayTex;
  uniform vec3 uSunDir;
  uniform vec3 uAtmoColor;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    vec3 texDay = texture2D(uDayTex, vUv).rgb;
    float ndl = dot(N, L);
    float dayMask = smoothstep(-0.10, 0.22, ndl);
    float twilight = exp(-pow((ndl + 0.01) / 0.085, 2.0));

    // Ocean vs land detection from albedo so glowing city lights appear strictly over continents
    float isOcean = smoothstep(0.025, 0.14, texDay.b - max(texDay.r * 0.90, texDay.g * 0.84));
    float landMask = 1.0 - isOcean;

    // Day side lighting with realistic subtle ocean specular glint
    vec3 dayCol = texDay * (0.12 + 1.08 * max(ndl, 0.0));
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 42.0) * isOcean * max(ndl, 0.0);
    dayCol += vec3(0.55, 0.74, 0.96) * spec * 0.42;

    // Crisp subtle warm atmospheric sunset line right along the day/night terminator
    vec3 sunsetTint = vec3(0.95, 0.48, 0.22) * twilight * 0.14;

    // Fine pinpoint amber-gold metropolitan city lights across dark continental regions (zero blobby patches!)
    float region = smoothstep(0.48, 0.78, vnoise(vUv * vec2(38.0, 19.0)));
    float hubs = smoothstep(0.58, 0.90, vnoise(vUv * vec2(120.0, 60.0)));
    float pinpoint = smoothstep(0.76, 0.96, vnoise(vUv * vec2(340.0, 170.0)));
    float micro = smoothstep(0.72, 0.95, hash21(floor(vUv * vec2(420.0, 210.0))));
    float cityDensity = region * (hubs * 0.35 + pinpoint * 0.75 + micro * 0.45);
    float nightLatMask = smoothstep(0.08, 0.24, vUv.y) * smoothstep(0.92, 0.76, vUv.y);
    float nightMask = 1.0 - dayMask;
    vec3 cityCol = vec3(1.0, 0.76, 0.38) * cityDensity * landMask * nightLatMask * nightMask * 1.65;

    // Subtle deep-indigo starlight bounce on dark night side so silhouette stays readable
    vec3 nightBase = texDay * 0.055 + vec3(0.012, 0.026, 0.068) * nightMask;

    // Atmospheric Fresnel Rayleigh limb scattering (strongest on sunlit limb, whisper-soft on night)
    float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.6);
    vec3 atmoRim = uAtmoColor * fresnel * (0.22 + 0.78 * dayMask) * 0.72;

    vec3 finalCol = mix(nightBase, dayCol, dayMask) + sunsetTint + cityCol + atmoRim;
    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

// Cinema-grade ALWAYS-DAYTIME photorealistic Earth shaders (inspired by precomputed Rayleigh scattering + orbital cloud shadows)
const EARTH_SHARED_CLOUDS_GLSL = /* glsl */ `
  float eHash(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.23);
    return fract(p.x * p.y);
  }

  float eNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = eHash(i);
    float b = eHash(i + vec2(1.0, 0.0));
    float c = eHash(i + vec2(0.0, 1.0));
    float d = eHash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float eFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 6; i++) {
      v += a * eNoise(p);
      p = rot * p * 2.07 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  float sampleEarthClouds(vec2 uv, float timeSec) {
    // Equirectangular seamless-friendly spherical coordinates wrapped along longitude
    float lon = uv.x * 6.2831853 + timeSec * 0.011;
    float lat = (uv.y - 0.5) * 3.1415926;
    // Slight trade-wind shear (faster near equator, sweeping Coriolis bands in mid-latitudes)
    float coriolis = sin(lat * 2.0) * 0.45 + sin(lat * 4.0) * 0.16;
    vec2 base = vec2(cos(lon) * 2.25 + sin(lon) * 0.85, lat * 2.85) + vec2(coriolis * 1.4, 0.0);
    vec2 q = vec2(
      eFbm(base + vec2(0.0, timeSec * 0.004)),
      eFbm(base + vec2(5.2, 1.3 - timeSec * 0.003))
    );
    vec2 r = vec2(
      eFbm(base + 2.4 * q + vec2(1.7, 9.2)),
      eFbm(base + 2.4 * q + vec2(8.3, 2.8))
    );
    float raw = eFbm(base * 1.45 + 1.8 * r);
    // Subtle tropical ITCZ & mid-latitude storm belt density modulation
    float band = 0.78 + 0.22 * cos(lat * 3.2 - 0.25);
    // High-res fine wispy cloud breakup
    float detail = eFbm(base * 6.5 + r * 2.2);
    float cov = raw * band + (detail - 0.5) * 0.16;
    return smoothstep(0.47, 0.80, cov);
  }
`;

const EARTH_DAY_PHOTO_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayTex;
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  ${EARTH_SHARED_CLOUDS_GLSL}

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    vec3 albedo = texture2D(uDayTex, vUv).rgb;
    float lum = dot(albedo, vec3(0.299, 0.587, 0.114));

    // Estimate topographic relief bump from equirectangular neighbors so mountain chains catch sunlight
    vec2 eps = vec2(1.0 / 2048.0, 1.0 / 1024.0);
    float lx = dot(texture2D(uDayTex, vUv + vec2(eps.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
    float ly = dot(texture2D(uDayTex, vUv + vec2(0.0, eps.y)).rgb, vec3(0.299, 0.587, 0.114));
    vec3 bumpGrad = vec3((lum - lx) * 18.0, (lum - ly) * 18.0, 0.0);
    vec3 upRef = abs(N.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tangentX = normalize(cross(upRef, N));
    vec3 tangentY = normalize(cross(N, tangentX));

    // Detect ocean vs land accurately from Blue Marble albedo
    float blueExcess = albedo.b - max(albedo.r * 0.94, albedo.g * 0.86);
    float isOcean = smoothstep(0.015, 0.11, blueExcess) * smoothstep(0.58, 0.25, lum);
    float isLand = 1.0 - isOcean;
    float isIce = smoothstep(0.68, 0.88, lum) * smoothstep(0.08, 0.01, blueExcess);

    // Subtle crisp relief shading strictly on land mountains (keeps oceans glassy smooth)
    vec3 Nsurf = normalize(N + (tangentX * bumpGrad.x + tangentY * bumpGrad.y) * isLand * (1.0 - isIce) * 0.28);

    // Always-daytime orbital spherical illumination — naturally balanced & slightly darker (~18% deeper exposure)
    float ndl = dot(Nsurf, L);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float sunWrap = smoothstep(-0.62, 0.88, ndl);
    float diffuse = mix(0.38, 0.96, sunWrap);

    // Restrained NASA Blue Marble color grading (deep cobalt-navy oceans, grounded earthy continents)
    vec3 oceanCol = mix(vec3(0.011, 0.052, 0.158), albedo * vec3(0.68, 0.85, 1.0), clamp(lum * 1.9, 0.0, 1.0));
    vec3 landCol = albedo * vec3(0.92, 0.89, 0.82);
    vec3 surfaceBase = mix(landCol, oceanCol, isOcean);

    // Real parallax cloud shadows cast softly onto continents and oceans beneath the cloud shell
    vec2 shadowOffset = vec2(0.0045, -0.0032);
    float cloudShadowRaw = sampleEarthClouds(vUv + shadowOffset, uTime);
    float cloudShadow = 1.0 - cloudShadowRaw * 0.30 * (0.45 + 0.55 * sunWrap);

    vec3 col = surfaceBase * diffuse * cloudShadow;

    // Dual-lobe physically inspired ocean specular sun glint (sharp sun glitter + broad sky sheen)
    vec3 H = normalize(L + V);
    float ndh = max(dot(N, H), 0.0);
    float specSharp = pow(ndh, 88.0) * 0.52;
    float specBroad = pow(ndh, 16.0) * 0.16;
    float fresnelOcean = pow(1.0 - ndv, 3.6);
    col += vec3(0.76, 0.85, 0.94) * (specSharp + specBroad) * isOcean * (0.42 + 0.58 * sunWrap);
    // Subtle grazing sky reflection over oceans (never neon cyan)
    col = mix(col, vec3(0.16, 0.38, 0.68), fresnelOcean * isOcean * 0.30);

    // Restrained Rayleigh aerial perspective haze near the horizon limb
    float horizonHaze = pow(1.0 - ndv, 2.55);
    float outerRim = pow(1.0 - ndv, 4.9);
    vec3 hazeCol = mix(vec3(0.16, 0.40, 0.72), vec3(0.42, 0.65, 0.86), outerRim);
    col = mix(col, hazeCol, clamp(horizonHaze * 0.42 + outerRim * 0.36, 0.0, 0.78));

    // Natural deep-space filmic contrast (~15-18% darker overall, rich shadows without crushing detail)
    col = col / (col + vec3(1.05));
    col = pow(max(col, vec3(0.0)), vec3(0.98)) * 0.96;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const EARTH_CLOUDS_FRAGMENT = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  ${EARTH_SHARED_CLOUDS_GLSL}

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    float c = sampleEarthClouds(vUv, uTime);
    if (c < 0.02) discard;

    // Sample slightly sunward to approximate volumetric sunlit cloud tops vs cool blue-grey cloud bases
    float cSun = sampleEarthClouds(vUv + vec2(0.0028, 0.0022), uTime);
    float selfShade = clamp(0.74 + (c - cSun) * 0.55, 0.58, 1.04);
    float sunWrap = smoothstep(-0.55, 0.78, dot(N, L));
    float ndv = clamp(dot(N, V), 0.0, 1.0);

    vec3 shadowCol = vec3(0.38, 0.49, 0.64);
    vec3 litCol = vec3(0.84, 0.87, 0.91);
    vec3 cloudCol = mix(shadowCol, litCol, clamp(sunWrap * 0.68 + selfShade * 0.42, 0.0, 1.0));

    // Slight cool atmospheric tint and optical thickening right at the orbital horizon
    float rim = pow(1.0 - ndv, 2.9);
    cloudCol = mix(cloudCol, vec3(0.50, 0.66, 0.84), rim * 0.34);
    float alpha = clamp(c * (0.76 + rim * 0.20), 0.0, 0.90);

    gl_FragColor = vec4(cloudCol, alpha);
  }
`;

const EARTH_ATMO_OUTER_FRAGMENT = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;

  void main() {
    // BackSide halo sphere (radius 1.16x):
    // At outer edge facing deep space, ndv == 0.0 -> strictly 0.0 (zero glass-bubble seam!).
    float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
    float falloff = pow(clamp(ndv * 1.98, 0.0, 1.0), 5.6);
    float edgeTaper = smoothstep(0.0, 0.16, ndv);
    float sunSoft = 0.76 + 0.24 * smoothstep(-0.65, 0.65, dot(normalize(vWorldNormal), normalize(uSunDir)));

    vec3 deepCobalt = vec3(0.05, 0.20, 0.60);
    vec3 brightSky = vec3(0.30, 0.56, 0.84);
    vec3 col = mix(deepCobalt, brightSky, smoothstep(0.20, 0.56, ndv)) * falloff * edgeTaper * sunSoft * 1.02;
    float alpha = clamp(falloff * edgeTaper * sunSoft * 0.72, 0.0, 0.72);
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// Cinema-grade photorealistic Mars orbital shaders strictly for Map 2 (matching Map 1 Earth visual fidelity)
const MARS_PHOTO_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayTex;
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  ${EARTH_SHARED_CLOUDS_GLSL}

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    vec3 albedo = texture2D(uDayTex, vUv).rgb;
    float lum = dot(albedo, vec3(0.299, 0.587, 0.114));

    // Topographic canyon & crater relief bump from equirectangular photo neighbors + subtle micro-crater grit
    vec2 eps = vec2(1.0 / 2048.0, 1.0 / 1024.0);
    float lx = dot(texture2D(uDayTex, vUv + vec2(eps.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
    float ly = dot(texture2D(uDayTex, vUv + vec2(0.0, eps.y)).rgb, vec3(0.299, 0.587, 0.114));
    float microA = eNoise(vUv * vec2(260.0, 130.0));
    float microB = eNoise(vUv * vec2(520.0, 260.0) + vec2(3.7, 8.1));
    float microDelta = (microA - microB) * 0.16;

    vec3 bumpGrad = vec3((lum - lx) * 24.0 + microDelta, (lum - ly) * 24.0 - microDelta, 0.0);
    vec3 upRef = abs(N.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tangentX = normalize(cross(upRef, N));
    vec3 tangentY = normalize(cross(N, tangentX));
    vec3 Nsurf = normalize(N + (tangentX * bumpGrad.x + tangentY * bumpGrad.y) * 0.42);

    // Rich sunlit orbital lighting with warm rusty Martian terminator (no harsh black cutoff)
    float ndl = dot(Nsurf, L);
    float ndlSmooth = dot(N, L);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float sunWrap = smoothstep(-0.34, 0.85, ndl);
    float diffuse = mix(0.14, 1.08, sunWrap);
    float twilight = exp(-pow((ndlSmooth + 0.04) / 0.16, 2.0));

    // Authentic NASA orbital Mars color grading: deep iron-oxide rust, dusty ochre plains, dark basaltic Syrtis/Valles basins
    float basaltMask = smoothstep(0.46, 0.22, lum);
    vec3 rustAlbedo = albedo * vec3(1.08, 0.84, 0.68);
    vec3 basaltTint = albedo * vec3(0.66, 0.54, 0.48);
    vec3 surfaceBase = mix(rustAlbedo, basaltTint, basaltMask * 0.52);

    // Subtle crisp polar CO2 / water-ice caps at north and south poles
    float latAbs = abs(vUv.y - 0.5) * 2.0;
    float polarNoise = eNoise(vec2(vUv.x * 28.0, vUv.y * 14.0)) * 0.06;
    float polarCap = smoothstep(0.865, 0.955, latAbs + polarNoise);
    surfaceBase = mix(surfaceBase, vec3(0.88, 0.84, 0.80), polarCap * 0.78);

    // Subtle high-altitude dust veil softening dark basins slightly
    float dustSwirl = eFbm(vec2(vUv.x * 9.0 + uTime * 0.004, vUv.y * 5.0));
    float dustMask = smoothstep(0.56, 0.86, dustSwirl) * (1.0 - polarCap);
    surfaceBase = mix(surfaceBase, vec3(0.76, 0.45, 0.28), dustMask * 0.14);

    vec3 col = surfaceBase * diffuse;

    // Warm sunlit terracotta-apricot glow along the Martian terminator
    col += vec3(0.82, 0.34, 0.14) * twilight * 0.12;

    // Thin dusty butterscotch/salmon-amber Martian atmospheric limb scattering (zero blue Earth tint!)
    float horizonHaze = pow(1.0 - ndv, 3.1);
    float outerRim = pow(1.0 - ndv, 5.4);
    float sunRimWeight = 0.26 + 0.74 * smoothstep(-0.30, 0.55, ndlSmooth);
    vec3 marsHazeCol = mix(vec3(0.68, 0.33, 0.18), vec3(0.92, 0.58, 0.36), outerRim);
    col = mix(col, marsHazeCol, clamp((horizonHaze * 0.32 + outerRim * 0.42) * sunRimWeight, 0.0, 0.68));

    // Filmic orbital contrast matching Map 1 Earth
    col = col / (col + vec3(1.02));
    col = pow(max(col, vec3(0.0)), vec3(0.96)) * 1.02;

    gl_FragColor = vec4(col, 1.0);
  }
`;

const MARS_DUST_HAZE_FRAGMENT = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  ${EARTH_SHARED_CLOUDS_GLSL}

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    // Very sparse, wispy Martian high-altitude dust & thin cirrus streaks (never thick blue clouds)
    float lon = vUv.x * 6.2831853 + uTime * 0.007;
    float lat = (vUv.y - 0.5) * 3.1415926;
    vec2 p = vec2(cos(lon) * 2.4 + sin(lon) * 0.7, lat * 3.1);
    float wisp = eFbm(p * 1.8 + vec2(eFbm(p * 2.2), 1.4));
    float density = smoothstep(0.62, 0.88, wisp);
    if (density < 0.015) discard;

    float sunWrap = smoothstep(-0.28, 0.72, dot(N, L));
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float rim = pow(1.0 - ndv, 2.4);

    vec3 dustCol = mix(vec3(0.45, 0.24, 0.14), vec3(0.90, 0.62, 0.44), sunWrap);
    float alpha = clamp(density * (0.14 + rim * 0.22) * (0.25 + 0.75 * sunWrap), 0.0, 0.34);
    gl_FragColor = vec4(dustCol, alpha);
  }
`;

const MARS_ATMO_OUTER_FRAGMENT = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;

  void main() {
    // Thin dusty apricot-amber outer Martian limb halo fading strictly to 0.0 at outer edge
    float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
    float falloff = pow(clamp(ndv * 2.04, 0.0, 1.0), 6.2);
    float edgeTaper = smoothstep(0.0, 0.16, ndv);
    float sunSoft = 0.28 + 0.72 * smoothstep(-0.35, 0.65, dot(normalize(vWorldNormal), normalize(uSunDir)));

    vec3 col = mix(vec3(0.68, 0.28, 0.14), vec3(0.95, 0.58, 0.34), clamp(falloff * 1.45, 0.0, 1.0));
    float alpha = clamp(falloff * edgeTaper * sunSoft * 0.36, 0.0, 0.38);
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(col, alpha);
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
  if (mapIndex === 5) return '/assets/images/map5_ocean_planet_hd_1798507401221.jpg';
  if (mapIndex === 6) return '/assets/images/tex_basalt_magma_seamless_1797450410202.jpg';
  if (mapIndex === 7) return '/assets/images/map7_electric_storm_world_1798602964949.jpg';
  if (mapIndex === 8) return '/assets/images/map8_trash_planet_hd_1798508266040.jpg';
  if (mapIndex === 9) return '/assets/images/map9_snow_planet_hd_1798509763907.jpg';
  if (profile.body === 'star') return '/assets/planets/planet_sun.jpg';
  if (profile.body === 'gas') {
    return mapIndex % 2 === 0 ? '/assets/planets/planet_saturn.jpg' : '/assets/planets/planet_jupiter.jpg';
  }
  if (profile.body === 'ice') {
    if (mapIndex === 4) return '/assets/planets/planet_moon.jpg';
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
    const photoUrl = getPlanetPhotoWrapUrl(profile, map.index);
    const isEarth = photoUrl.includes('planet_earth.jpg');
    const photoMap = loadCachedPlanetPhoto(photoUrl);
    // Only synthesize heavy 1536x768 procedural planet surface maps when no photographic map is available.
    const surfaces = photoMap ? null : createPlanetSurfaceTextures(profile, map.index, worldGroup);

    const sunDirScratch = { x: 0.55, y: 0.42, z: 0.72 };
    computePlanetDayNightSunDir(map.index, Date.now(), 0, sunDirScratch);
    const isMap1AlwaysDay = isEarth && map.index === 1;
    // Restore Map 2 original photorealistic shader Mars (dust wisps + amber limb!)
    const isMap2Mars = map.index === 2 && Boolean(photoMap);
    const isMap3Jupiter = map.index === 3 && Boolean(photoMap);
    const isMap4Moon = map.index === 4 && Boolean(photoMap);
    const isMap5Ocean = map.index === 5 && Boolean(photoMap);
    const isMap6WarCracked = map.index === 6 && Boolean(photoMap);
    const isMap7PlasmaGlobe = map.index === 7 && Boolean(photoMap);
    const isMap8TrashWorld = map.index === 8 && Boolean(photoMap);
    const isMap9SnowPlanet = map.index === 9 && Boolean(photoMap);
    const isHeroPhotoPlanet =
      isMap1AlwaysDay ||
      isMap2Mars ||
      isMap3Jupiter ||
      isMap4Moon ||
      isMap5Ocean ||
      isMap6WarCracked ||
      isMap7PlasmaGlobe ||
      isMap8TrashWorld ||
      isMap9SnowPlanet;
    if (isHeroPhotoPlanet && photoMap) {
      photoMap.anisotropy = 16;
      if (isMap6WarCracked || isMap7PlasmaGlobe || isMap8TrashWorld || isMap9SnowPlanet) {
        photoMap.wrapS = THREE.RepeatWrapping;
        photoMap.wrapT = THREE.RepeatWrapping;
      }
    }
    const earthTimeUniform = { value: 0 };
    const sunDirWorld = isMap1AlwaysDay
      ? anchor.clone().sub(center).add(new THREE.Vector3(620, 460, 280)).normalize()
      : isMap2Mars
      ? anchor.clone().sub(center).add(new THREE.Vector3(-480, 520, 440)).normalize()
      : isMap3Jupiter
      ? anchor.clone().sub(center).add(new THREE.Vector3(540, 420, 360)).normalize()
      : isMap4Moon
      ? anchor.clone().sub(center).add(new THREE.Vector3(-420, 380, 420)).normalize()
      : isMap5Ocean
      ? anchor.clone().sub(center).add(new THREE.Vector3(580, 520, 320)).normalize()
      : isMap6WarCracked
      ? anchor.clone().sub(center).add(new THREE.Vector3(-520, 420, 460)).normalize()
      : isMap7PlasmaGlobe
      ? anchor.clone().sub(center).add(new THREE.Vector3(480, 580, 340)).normalize()
      : isMap8TrashWorld
      ? anchor.clone().sub(center).add(new THREE.Vector3(540, 440, 380)).normalize()
      : isMap9SnowPlanet
      ? anchor.clone().sub(center).add(new THREE.Vector3(520, 490, 420)).normalize()
      : new THREE.Vector3(sunDirScratch.x, sunDirScratch.y, sunDirScratch.z).normalize();

    const material = isMap1AlwaysDay && photoMap
      ? new THREE.ShaderMaterial({
          vertexShader: EARTH_DAYNIGHT_VERTEX,
          fragmentShader: EARTH_DAY_PHOTO_FRAGMENT,
          uniforms: {
            uDayTex: { value: photoMap },
            uSunDir: { value: sunDirWorld },
            uTime: earthTimeUniform,
          },
        })
      : isMap2Mars && photoMap
      ? new THREE.ShaderMaterial({
          vertexShader: EARTH_DAYNIGHT_VERTEX,
          fragmentShader: MARS_PHOTO_FRAGMENT,
          uniforms: {
            uDayTex: { value: photoMap },
            uSunDir: { value: sunDirWorld },
            uTime: earthTimeUniform,
          },
        })
      : isMap3Jupiter && photoMap
      ? new THREE.ShaderMaterial({
          vertexShader: EARTH_DAYNIGHT_VERTEX,
          fragmentShader: JUPITER_PHOTO_FRAGMENT,
          uniforms: {
            uDayTex: { value: photoMap },
            uSunDir: { value: sunDirWorld },
            uTime: earthTimeUniform,
          },
        })
      : isMap4Moon && photoMap
      ? new THREE.ShaderMaterial({
          vertexShader: EARTH_DAYNIGHT_VERTEX,
          fragmentShader: MOON_REALISTIC_PHOTO_FRAGMENT,
          uniforms: {
            uDayTex: { value: photoMap },
            uSunDir: { value: sunDirWorld },
            uTime: earthTimeUniform,
          },
        })
      : isMap5Ocean && photoMap
      ? new THREE.ShaderMaterial({
          vertexShader: EARTH_DAYNIGHT_VERTEX,
          fragmentShader: OCEAN_WATER_PLANET_FRAGMENT,
          uniforms: {
            uDayTex: { value: photoMap },
            uSunDir: { value: sunDirWorld },
            uTime: earthTimeUniform,
          },
        })
      : isMap6WarCracked && photoMap
      ? new THREE.ShaderMaterial({
          vertexShader: EARTH_DAYNIGHT_VERTEX,
          fragmentShader: WAR_SHATTERED_PLANET_FRAGMENT,
          uniforms: {
            uDayTex: { value: photoMap },
            uSunDir: { value: sunDirWorld },
            uTime: earthTimeUniform,
          },
        })
      : isMap7PlasmaGlobe && photoMap
      ? new THREE.ShaderMaterial({
          vertexShader: EARTH_DAYNIGHT_VERTEX,
          fragmentShader: PLASMA_GLOBE_PLANET_FRAGMENT,
          uniforms: {
            uDayTex: { value: photoMap },
            uSunDir: { value: sunDirWorld },
            uTime: earthTimeUniform,
          },
        })
      : isMap8TrashWorld && photoMap
      ? new THREE.ShaderMaterial({
          vertexShader: EARTH_DAYNIGHT_VERTEX,
          fragmentShader: TRASH_PLANET_FRAGMENT,
          uniforms: {
            uDayTex: { value: photoMap },
            uSunDir: { value: sunDirWorld },
            uTime: earthTimeUniform,
          },
        })
      : isMap9SnowPlanet && photoMap
      ? new THREE.ShaderMaterial({
          vertexShader: EARTH_DAYNIGHT_VERTEX,
          fragmentShader: SNOW_PLANET_FRAGMENT,
          uniforms: {
            uDayTex: { value: photoMap },
            uSunDir: { value: sunDirWorld },
            uTime: earthTimeUniform,
          },
          fog: false,
        })
      : isEarth && photoMap
      ? new THREE.ShaderMaterial({
          vertexShader: EARTH_DAYNIGHT_VERTEX,
          fragmentShader: EARTH_DAYNIGHT_FRAGMENT,
          uniforms: {
            uDayTex: { value: photoMap },
            uSunDir: { value: sunDirWorld },
            uAtmoColor: { value: new THREE.Color(profile.atmosphere) },
          },
        })
      : new THREE.MeshStandardMaterial({
          map: photoMap ?? surfaces!.surface,
          bumpMap: photoMap ?? surfaces!.bump,
          normalMap: photoMap ? null : surfaces!.normal,
          normalScale: new THREE.Vector2(1.15, 1.15),
          roughnessMap: photoMap ? null : surfaces!.roughness,
          bumpScale: profile.body === 'ice' ? 2.4 : profile.body === 'crystal' ? 2.0 : 1.6,
          color: 0xffffff,
          emissive: profile.body === 'star' ? 0xffaa38 : profile.atmosphere,
          emissiveMap: profile.body === 'star' ? (photoMap ?? surfaces!.surface) : null,
          emissiveIntensity: profile.body === 'star' ? 2.08 : 0.14,
          roughness: profile.body === 'gas' ? 0.56 : profile.body === 'crystal' ? 0.28 : 0.72,
          metalness: profile.body === 'crystal' ? 0.18 : 0.04,
        });
    const body = new THREE.Mesh(
      isMap7PlasmaGlobe
        ? new THREE.SphereGeometry(radius, 96, 64)
        : photoMap || isMap5Ocean || isMap9SnowPlanet
        ? new THREE.SphereGeometry(
            radius,
            isHeroPhotoPlanet ? 128 : 96,
            isHeroPhotoPlanet ? 96 : 64
          )
        : createPlanetGeometry(radius, profile.body, map.index),
      material
    );
    body.name = `planet-surface-${map.index}`;
    body.userData.spinRate = isMap4Moon
      ? 0.0022
      : isMap5Ocean
      ? 0.0038
      : isMap6WarCracked
      ? 0.0028
      : isMap7PlasmaGlobe
      ? 0.0024
      : isMap8TrashWorld
      ? 0.0026
      : isMap9SnowPlanet
      ? 0.0024
      : isEarth
      ? 0.0062
      : isMap3Jupiter
      ? 0.0065
      : isMap2Mars
      ? 0.0046
      : 0.0028;
    if (isHeroPhotoPlanet) {
      body.userData.earthTimeUniform = earthTimeUniform;
    } else if (isEarth) {
      body.userData.dayNightSunUniform = sunDirWorld;
      body.userData.dayNightMapIndex = map.index;
      body.userData.dayNightSeedMs = Date.now();
    }
    group.add(body);

    if (isMap1AlwaysDay) {
      // Swirling multi-octave meteorological cloud layer floating visibly above Earth's surface
      const cloudShell = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.012, 128, 96),
        new THREE.ShaderMaterial({
          vertexShader: EARTH_DAYNIGHT_VERTEX,
          fragmentShader: EARTH_CLOUDS_FRAGMENT,
          uniforms: {
            uSunDir: { value: sunDirWorld },
            uTime: earthTimeUniform,
          },
          transparent: true,
          depthWrite: false,
        })
      );
      cloudShell.name = `planet-clouds-${map.index}`;
      cloudShell.userData.spinRate = 0.0085;
      group.add(cloudShell);

      // Iconic NASA/ISS BackSide Rayleigh scattering outer atmospheric blue halo fading softly into space
      const atmoOuterHalo = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.16, 96, 64),
        new THREE.ShaderMaterial({
          vertexShader: PLANET_LIMB_VERTEX,
          fragmentShader: EARTH_ATMO_OUTER_FRAGMENT,
          uniforms: {
            uSunDir: { value: sunDirWorld },
          },
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.BackSide,
        })
      );
      atmoOuterHalo.name = `planet-atmo-halo-${map.index}`;
      group.add(atmoOuterHalo);
    } else if (isMap2Mars) {
      // Subtle translucent high-altitude Martian dust wisps (zero blue clouds!)
      const marsDustShell = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.01, 96, 64),
        new THREE.ShaderMaterial({
          vertexShader: EARTH_DAYNIGHT_VERTEX,
          fragmentShader: MARS_DUST_HAZE_FRAGMENT,
          uniforms: {
            uSunDir: { value: sunDirWorld },
            uTime: earthTimeUniform,
          },
          transparent: true,
          depthWrite: false,
        })
      );
      marsDustShell.name = `planet-mars-dust-${map.index}`;
      marsDustShell.userData.spinRate = 0.0068;
      group.add(marsDustShell);

      // Thin dusty apricot-amber Martian BackSide atmospheric limb halo fading cleanly into deep space
      const marsAtmoHalo = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.135, 96, 64),
        new THREE.ShaderMaterial({
          vertexShader: PLANET_LIMB_VERTEX,
          fragmentShader: MARS_ATMO_OUTER_FRAGMENT,
          uniforms: {
            uSunDir: { value: sunDirWorld },
          },
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.BackSide,
        })
      );
      marsAtmoHalo.name = `planet-atmo-halo-${map.index}`;
      group.add(marsAtmoHalo);
    } else if (isMap3Jupiter) {
      // Subtle warm golden-ochre Jovian upper-atmosphere halo (zero blue cloud wash!)
      const jupiterAtmoHalo = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.125, 96, 64),
        new THREE.ShaderMaterial({
          vertexShader: PLANET_LIMB_VERTEX,
          fragmentShader: JUPITER_ATMO_OUTER_FRAGMENT,
          uniforms: {
            uSunDir: { value: sunDirWorld },
          },
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.BackSide,
        })
      );
      jupiterAtmoHalo.name = `planet-atmo-halo-${map.index}`;
      group.add(jupiterAtmoHalo);
    } else if (isMap4Moon) {
      // Real airless Moon: ZERO clouds, ZERO blue atmosphere halo!
    } else if (isMap5Ocean) {
      // Pure Liquid Ocean Planet: crisp sunlit cerulean-aqua atmospheric limb glow (zero land, zero opaque cloud cover!)
      const oceanAtmoHalo = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.135, 96, 64),
        new THREE.ShaderMaterial({
          vertexShader: PLANET_LIMB_VERTEX,
          fragmentShader: OCEAN_ATMO_OUTER_FRAGMENT,
          uniforms: {
            uSunDir: { value: sunDirWorld },
          },
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.BackSide,
        })
      );
      oceanAtmoHalo.name = `planet-atmo-halo-${map.index}`;
      group.add(oceanAtmoHalo);
    } else if (isMap6WarCracked) {
      // War-Shattered Planet: NO outer halo/contour ring!
    } else if (isMap7PlasmaGlobe) {
      // Realistic dark basalt storm planet — ZERO external lightning discharges sticking out of the planet!
      const plasmaHalo = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.11, 96, 64),
        new THREE.ShaderMaterial({
          vertexShader: PLANET_LIMB_VERTEX,
          fragmentShader: PLASMA_GLOBE_OUTER_FRAGMENT,
          uniforms: {
            uTime: earthTimeUniform,
          },
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.BackSide,
        })
      );
      plasmaHalo.name = `planet-atmo-halo-${map.index}`;
      group.add(plasmaHalo);
    } else if (isMap8TrashWorld) {
      // Trash/Recycling Planet: dusty ochre-steel industrial smog outer rim (zero blue clouds!)
      const trashAtmoHalo = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.12, 96, 64),
        new THREE.ShaderMaterial({
          vertexShader: PLANET_LIMB_VERTEX,
          fragmentShader: TRASH_ATMO_OUTER_FRAGMENT,
          uniforms: {
            uSunDir: { value: sunDirWorld },
          },
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.BackSide,
        })
      );
      trashAtmoHalo.name = `planet-atmo-halo-${map.index}`;
      group.add(trashAtmoHalo);
    } else if (isMap9SnowPlanet) {
      // Swirling cyclonic blizzard cloud shell animating visibly around the frozen globe
      const snowBlizzardShell = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.022, 112, 80),
        new THREE.ShaderMaterial({
          vertexShader: EARTH_DAYNIGHT_VERTEX,
          fragmentShader: SNOW_BLIZZARD_CLOUDS_FRAGMENT,
          uniforms: {
            uSunDir: { value: sunDirWorld },
            uTime: earthTimeUniform,
          },
          transparent: true,
          depthWrite: false,
          fog: false,
        })
      );
      snowBlizzardShell.name = `planet-blizzard-clouds-${map.index}`;
      snowBlizzardShell.userData.spinRate = 0.013;
      group.add(snowBlizzardShell);

      // Frosty icy-cyan atmospheric limb glow visible right through the winter snowstorm
      const snowAtmoHalo = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.16, 96, 64),
        new THREE.ShaderMaterial({
          vertexShader: PLANET_LIMB_VERTEX,
          fragmentShader: SNOW_ATMO_OUTER_FRAGMENT,
          uniforms: {
            uSunDir: { value: sunDirWorld },
          },
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.BackSide,
          fog: false,
        })
      );
      snowAtmoHalo.name = `planet-atmo-halo-${map.index}`;
      group.add(snowAtmoHalo);
    } else if (profile.body !== 'star' && map.index !== 2) {
      const cloudMap = surfaces ? surfaces.clouds : createFastPlanetCloudTexture(map.index, worldGroup);
      const cloudLayer = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.012, 144, 96),
        new THREE.MeshBasicMaterial({
          map: cloudMap,
          color: 0xd7f4ff,
          transparent: true,
          opacity: isEarth ? 0.22 : profile.body === 'gas' ? 0.34 : 0.25,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      cloudLayer.name = `planet-clouds-${map.index}`;
      cloudLayer.userData.spinRate = 0.011;
      group.add(cloudLayer);
    } else {
      // Map 10 Sun: Clean glowing star sphere with soft radial flare sprite (NO double contour halo shells!)
      const glowCanvas = document.createElement('canvas');
      glowCanvas.width = 256;
      glowCanvas.height = 256;
      const gCtx = glowCanvas.getContext('2d');
      if (gCtx) {
        const rg = gCtx.createRadialGradient(128, 128, 0, 128, 128, 128);
        rg.addColorStop(0.0, 'rgba(255, 240, 186, 0.72)');
        rg.addColorStop(0.28, 'rgba(255, 174, 68, 0.34)');
        rg.addColorStop(0.62, 'rgba(255, 92, 16, 0.08)');
        rg.addColorStop(1.0, 'rgba(255, 48, 0, 0.0)');
        gCtx.fillStyle = rg;
        gCtx.fillRect(0, 0, 256, 256);
      }
      const glowTex = registerSpaceTexture(worldGroup, new THREE.CanvasTexture(glowCanvas));
      glowTex.colorSpace = THREE.SRGBColorSpace;
      const coronaSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          color: 0xffd284,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        })
      );
      coronaSprite.scale.setScalar(radius * 3.15);
      group.add(coronaSprite);
    }

    // Apply subtle sunlit directional Rayleigh rim on atmospheric rocky/ice worlds (ZERO on custom hero planets 4..9!)
    if (
      profile.body !== 'star' &&
      profile.body !== 'gas' &&
      !isMap4Moon &&
      !isMap5Ocean &&
      !isMap6WarCracked &&
      !isMap7PlasmaGlobe &&
      !isMap8TrashWorld &&
      !isMap9SnowPlanet
    ) {
      const softLimb = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.018, 96, 64),
        new THREE.ShaderMaterial({
          vertexShader: PLANET_LIMB_VERTEX,
          fragmentShader: PLANET_LIMB_FRAGMENT,
          uniforms: {
            uAtmoColor: { value: new THREE.Color(isMap1AlwaysDay ? 0x4b8fd4 : profile.atmosphere) },
            uSunDir: { value: sunDirWorld },
            uIntensity: { value: isMap1AlwaysDay ? 0.25 : isEarth ? 0.32 : profile.body === 'ice' ? 0.24 : 0.18 },
          },
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.FrontSide,
        })
      );
      group.add(softLimb);
    }

    // Photorealistic multi-band Cassini-division planetary ring — STRICTLY DISABLED on Earth & Maps 3, 5, 6, 7, 8, 9, 10!
    if (
      !isEarth &&
      map.index !== 3 &&
      map.index !== 5 &&
      map.index !== 6 &&
      map.index !== 7 &&
      map.index !== 8 &&
      map.index !== 9 &&
      map.index !== 10 &&
      (profile.body === 'gas' || profile.rings)
    ) {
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

  const planetLightColor =
    map.index === 4
      ? 0xdce2ec
      : map.index === 6
      ? 0xff6e38
      : map.index === 7
      ? 0x9b6bff
      : map.index === 8
      ? 0xd9a05b
      : profile.accent;
  const planetLight = new THREE.PointLight(planetLightColor, profile.body === 'star' ? 7.5 : 1.8, radius * 5.5, 1.8);
  planetLight.position.set(radius * 0.45, radius * 0.28, radius * 0.65);
  group.add(planetLight);

  group.rotation.set(0.14 * map.index, 0.23 * map.index, -0.07 * map.index);
  worldGroup.add(group);
}

function addSignatureStructure(map: MapDef, spline: THREE.CatmullRomCurve3, worldGroup: THREE.Group, textures: SpaceEnvironmentTextures): void {
  // Remove floating target-like ring stations, bubbles, castles, houses, wire-wrapped rings & solar rings on Maps 1..10
  if (map.index >= 1 && map.index <= 10) return;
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
      // Removed floating ring/headphone landmark next to Earth on Map 1
      break;
    }
    case 2: {
      // Removed floating spiked castle/citadel tower ring above Map 2
      break;
    }
    case 3: {
      // Removed floating shipyard gantry building on Map 3
      break;
    }
    case 4: {
      // Removed floating crystal cluster & ring above Map 4
      break;
    }
    case 5: {
      // Removed target-ring canopy landmark on Map 5 Ocean World
      break;
    }
    case 6: {
      // Removed distant bubbles & crystal ring landmark on Map 6 War-Shattered Planet
      break;
    }
    case 7: {
      // Removed floating skyscraper castles & bridges on Map 7 Plasma Globe
      break;
    }
    case 8: {
      // Removed ring-with-pillars landmark on Map 8 Trash/Recycling Planet
      break;
    }
    case 9: {
      // Removed house-like refinery structure on Map 9 Storm Break
      break;
    }
    case 10: {
      // Removed solar collector contour rings around the Sun on Map 10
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
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const s1 = seed * 1.37 + 0.7;
  const s2 = seed * 2.13 + 1.9;
  const s3 = seed * 0.79 + 3.1;

  // Deterministic 5 concave impact craters with sharp raised rims per sculpted asteroid
  const craters: Array<{ center: THREE.Vector3; rad: number; depth: number }> = [
    { center: new THREE.Vector3(Math.sin(s1), Math.cos(s2), Math.sin(s3)).normalize(), rad: 0.45, depth: 0.25 },
    { center: new THREE.Vector3(Math.cos(s2), Math.sin(s3), -Math.cos(s1)).normalize(), rad: 0.37, depth: 0.21 },
    { center: new THREE.Vector3(-Math.sin(s3), Math.cos(s1), Math.sin(s2)).normalize(), rad: 0.32, depth: 0.19 },
    { center: new THREE.Vector3(Math.sin(s2 + 1.5), -Math.cos(s3), Math.cos(s1 + 0.8)).normalize(), rad: 0.27, depth: 0.16 },
    { center: new THREE.Vector3(-Math.cos(s1 + 0.5), -Math.sin(s2 + 1.2), -Math.sin(s3 + 0.3)).normalize(), rad: 0.24, depth: 0.14 },
  ];

  const stretchX = 1.14 + Math.sin(s1 * 1.5) * 0.13;
  const stretchY = 0.80 + Math.cos(s2 * 1.4) * 0.09;
  const stretchZ = 1.04 + Math.sin(s3 * 1.7) * 0.12;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    dir.copy(v).normalize();
    // Multi-octave rocky ridges + fractured strata + oblong asteroid asymmetry
    const n1 = Math.sin(dir.x * 2.6 + s1) * Math.cos(dir.y * 2.4 + s2) * Math.sin(dir.z * 2.8 + s3);
    const ridgeRaw = Math.sin(dir.x * 5.1 - s2) * Math.cos(dir.y * 4.7 + s3) * Math.sin(dir.z * 5.3 + s1);
    const ridge = (1 - Math.abs(ridgeRaw) * 2) * 0.13;
    const n2 = Math.sin(dir.x * 8.8 - s2) * Math.sin(dir.y * 8.1 + s3) * Math.cos(dir.z * 8.4 + s1) * 0.055;

    let r = 1.0 + n1 * 0.22 + ridge + n2;
    let craterOcclusion = 0;
    let rimHighlight = 0;

    // Carve deep concave impact craters with raised ejecta rims
    for (let c = 0; c < craters.length; c++) {
      const cr = craters[c];
      const d = dir.distanceTo(cr.center);
      if (d < cr.rad) {
        const t = 1 - d / cr.rad;
        const bowl = t * t;
        r -= bowl * cr.depth;
        craterOcclusion = Math.max(craterOcclusion, bowl);
      } else if (d < cr.rad + 0.11) {
        const rim = 1 - Math.abs(d - (cr.rad + 0.045)) / 0.065;
        if (rim > 0) {
          r += rim * cr.depth * 0.34;
          rimHighlight = Math.max(rimHighlight, rim);
        }
      }
    }

    v.copy(dir).multiplyScalar(Math.max(0.54, r));
    v.x *= stretchX;
    v.y *= stretchY;
    v.z *= stretchZ;
    pos.setXYZ(i, v.x, v.y, v.z);

    // Per-vertex crevice & crater AO shading so craters, ridges, and obsidian/ice facets read with AAA depth
    const heightNorm = THREE.MathUtils.clamp((r - 0.62) / 0.62, 0, 1);
    const shade = THREE.MathUtils.clamp(
      0.56 + heightNorm * 0.48 - craterOcclusion * 0.32 + rimHighlight * 0.18 + Math.max(0, ridge) * 0.65,
      0.38,
      1.16
    );
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade * 0.99;
    colors[i * 3 + 2] = shade * 0.98;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

const lavaEmissiveMaskCache = new WeakMap<THREE.Texture, THREE.CanvasTexture>();

/**
 * Extracts a photographic lava-only emissive mask from a dark volcanic basalt/magma texture
 * (such as tex_basalt_magma_seamless). Dark basalt rock pixels become pure #000000 so only
 * authentic molten orange/yellow fissures glow intensely while the basalt crust stays shadowy.
 * Handles both already-decoded images and async-loading HTMLImageElements safely.
 */
export function createLavaOnlyEmissiveMap(
  sourceTex: THREE.Texture | null | undefined,
  repeat = 2
): THREE.CanvasTexture | null {
  if (!sourceTex || typeof document === 'undefined') return null;
  const cached = lavaEmissiveMaskCache.get(sourceTex);
  if (cached) {
    cached.repeat.set(repeat, repeat);
    return cached;
  }

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const maskTex = new THREE.CanvasTexture(canvas);
  maskTex.wrapS = THREE.RepeatWrapping;
  maskTex.wrapT = THREE.RepeatWrapping;
  maskTex.repeat.set(repeat, repeat);
  maskTex.colorSpace = THREE.SRGBColorSpace;

  let painted = false;
  const paintFromImage = () => {
    if (painted) return;
    const img = sourceTex.image as
      | (HTMLImageElement & { naturalWidth?: number; complete?: boolean })
      | HTMLCanvasElement
      | ImageBitmap
      | undefined;
    if (!img) return;
    const w = 'naturalWidth' in img ? img.naturalWidth || img.width : img.width;
    const h = 'naturalHeight' in img ? img.naturalHeight || img.height : img.height;
    if (!w || !h) return;

    try {
      ctx.drawImage(img as CanvasImageSource, 0, 0, size, size);
      const imgData = ctx.getImageData(0, 0, size, size);
      const data = imgData.data;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        // Isolate authentic hot molten orange/yellow magma veins; suppress dark basalt rock to pure black
        const warmth = r - b;
        if (r > 95 && warmth > 36) {
          const heat = Math.min(1, (warmth - 36) / 115);
          const boost = 0.55 + heat * 0.95;
          data[i] = Math.min(255, Math.round(r * boost + 38 * heat));
          data[i + 1] = Math.min(255, Math.round(g * boost + 18 * heat));
          data[i + 2] = Math.min(255, Math.round(b * 0.35));
        } else {
          data[i] = 0;
          data[i + 1] = 0;
          data[i + 2] = 0;
        }
        data[i + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);
      maskTex.needsUpdate = true;
      painted = true;
    } catch {
      // Keep clean black canvas fallback if image source cannot be read
    }
  };

  paintFromImage();
  if (!painted) {
    const img = sourceTex.image as HTMLImageElement | undefined;
    if (img && typeof img.addEventListener === 'function') {
      img.addEventListener('load', paintFromImage, { once: true });
    }
    if (typeof window !== 'undefined') {
      window.setTimeout(paintFromImage, 220);
      window.setTimeout(paintFromImage, 850);
    }
  }

  lavaEmissiveMaskCache.set(sourceTex, maskTex);
  return maskTex;
}

function addAsteroidBelt(map: MapDef, spline: THREE.CatmullRomCurve3, worldGroup: THREE.Group, textures: SpaceEnvironmentTextures): void {
  const profile = getSpaceWorldProfile(map.index);
  const random = seededRandom(map.index * 173 + 61);

  const rockTex = textures.canyonRock ?? textures.orbitalGateHull;
  const lavaTex = textures.volcanoBasalt ?? rockTex;
  const iceTex = textures.glacierIce ?? rockTex;

  const configureWrap = (tex: THREE.Texture | null | undefined, repeat = 2, isColor = true) => {
    if (!tex) return null;
    const cloned = tex.clone();
    cloned.wrapS = THREE.RepeatWrapping;
    cloned.wrapT = THREE.RepeatWrapping;
    cloned.repeat.set(repeat, repeat);
    cloned.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    cloned.needsUpdate = true;
    return registerSpaceTexture(worldGroup, cloned);
  };

  const rockyMap = configureWrap(rockTex, 2, true);
  const rockyBump = configureWrap(rockTex, 2, false);
  const lavaMap = configureWrap(lavaTex, 2, true);
  const iceMap = configureWrap(iceTex, 2, true);

  // 1. Rocky silicate meteorite — natural weathered canyon strata with cratered relief
  const rockyMat = new THREE.MeshStandardMaterial({
    color: 0xd4c8b8,
    map: rockyMap,
    bumpMap: rockyBump ?? rockyMap ?? textures.bumpTex,
    bumpScale: 1.45,
    roughness: 0.88,
    metalness: 0.06,
    emissive: 0x1c1917,
    emissiveIntensity: 0.12,
    vertexColors: true,
  });

  // 2. Blue cryo-ice comet meteorite — fractured glacial crystal surface with deep sapphire crevasses & frosted clearcoat
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xd4f1ff,
    map: iceMap,
    bumpMap: iceMap ?? textures.bumpTex,
    bumpScale: 1.25,
    roughness: 0.28,
    metalness: 0.12,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
    emissive: 0x0e4d6c,
    emissiveIntensity: 0.18,
    vertexColors: true,
  });

  // Volcanic basalt meteorite reserved strictly for star / volcano worlds
  const lavaMat = new THREE.MeshStandardMaterial({
    color: 0xd8c6bc,
    map: lavaMap,
    bumpMap: lavaMap ?? textures.bumpTex,
    bumpScale: 1.35,
    roughness: 0.72,
    metalness: 0.14,
    emissive: 0xff4d12,
    emissiveMap: lavaMap,
    emissiveIntensity: 0.72,
    vertexColors: true,
  });

  // Strictly Map 2 ONLY: photorealistic raw volcanic basalt/chondrite black meteorites (zero plastic shine!)
  // and real photographic fractured volcanic basalt magma meteorites (Map 1 & Maps 3-30 UNTOUCHED!)
  let map2BlackMat: THREE.MeshStandardMaterial | null = null;
  let map2LavaMat: THREE.MeshPhysicalMaterial | null = null;
  if (map.index === 2) {
    const obsTex = createObsidianMeteoriteTextures((tex) => registerSpaceTexture(worldGroup, tex));
    const map2LavaBump = configureWrap(lavaTex, 2, false);
    const map2LavaEmissive = createLavaOnlyEmissiveMap(lavaTex, 2);

    map2BlackMat = new THREE.MeshStandardMaterial({
      color: 0xd4d8e0,
      map: obsTex.albedoTex,
      bumpMap: obsTex.bumpTex,
      bumpScale: 2.8,
      roughnessMap: obsTex.roughnessTex,
      roughness: 0.94,
      metalness: 0.12,
      emissive: 0x050608,
      emissiveIntensity: 0.04,
      vertexColors: true,
    });
    map2LavaMat = new THREE.MeshPhysicalMaterial({
      color: 0xd8d2ce,
      map: lavaMap,
      bumpMap: map2LavaBump ?? lavaMap ?? textures.bumpTex,
      bumpScale: 2.0,
      roughness: 0.64,
      metalness: 0.18,
      clearcoat: 0.24,
      clearcoatRoughness: 0.4,
      envMapIntensity: 1.2,
      emissive: 0xff6218,
      emissiveMap: map2LavaEmissive ?? lavaMap,
      emissiveIntensity: 2.1,
      vertexColors: true,
    });
  }

  // Strictly Map 3 ONLY: AAA+ Pressurized Gas Meteorites replacing the blue cryo-ice rocks!
  let map3GasShared: GasMeteoriteSharedResources | null = null;
  if (map.index === 3) {
    map3GasShared = buildGasMeteoriteSharedResources((tex) => registerSpaceTexture(worldGroup, tex));
  }

  // Strictly Map 4 ONLY: Photorealistic NASA Lunar Crater Meteorites paired with
  // Forged Metallic Silver-Graphite Iron-Nickel Meteorites (real metallic luster, zero plastic!)
  let map4LunarMat: THREE.MeshStandardMaterial | null = null;
  let map4MetallicBlackMat: THREE.MeshStandardMaterial | null = null;
  let map4LunarGeos: THREE.BufferGeometry[] | null = null;
  if (map.index === 4) {
    const lunarTex = createLunarCraterTextures((tex) => registerSpaceTexture(worldGroup, tex));
    map4LunarMat = new THREE.MeshStandardMaterial({
      color: 0xf4f6fa,
      map: lunarTex.albedoTex,
      bumpMap: lunarTex.bumpTex,
      bumpScale: 2.95,
      roughnessMap: lunarTex.roughnessTex,
      roughness: 0.95,
      metalness: 0.02,
      emissive: 0x161b24,
      emissiveIntensity: 0.10,
      vertexColors: true,
    });
    const graphiteTex = createGraphiteMetalMeteoriteTextures((tex) => registerSpaceTexture(worldGroup, tex));
    map4MetallicBlackMat = new THREE.MeshStandardMaterial({
      color: 0xc8d2de,
      map: graphiteTex.albedoTex,
      bumpMap: graphiteTex.bumpTex,
      bumpScale: 2.75,
      roughnessMap: graphiteTex.roughnessTex,
      roughness: 0.96,
      metalnessMap: graphiteTex.metalnessTex,
      metalness: 0.92,
      envMapIntensity: 2.2,
      emissive: 0x0b1018,
      emissiveIntensity: 0.08,
      vertexColors: true,
    });
    map4LunarGeos = [0, 1, 2, 3].map((k) => createLunarCraterAsteroidGeometry(41 + k * 13));
  }

  // Strictly Map 5 ONLY: Diverse hyper-detailed pulsating Jellyfish (ZERO clouds, ZERO meteorites!)
  let map5JellyShared: JellyfishSharedResources | null = null;
  let map5OceanReefMat: THREE.MeshStandardMaterial | null = null;
  if (map.index === 5) {
    map5JellyShared = createJellyfishSharedResources((tex) => registerSpaceTexture(worldGroup, tex));
    const oceanReefTex = createOceanReefMeteoriteTextures((tex) => registerSpaceTexture(worldGroup, tex));
    map5OceanReefMat = new THREE.MeshStandardMaterial({
      color: 0xd8eef6,
      map: oceanReefTex.albedoTex,
      bumpMap: oceanReefTex.bumpTex,
      bumpScale: 2.6,
      roughnessMap: oceanReefTex.roughnessTex,
      roughness: 0.85,
      metalness: 0.14,
      emissive: 0xff3b22,
      emissiveMap: oceanReefTex.emissiveTex,
      emissiveIntensity: 1.45,
      vertexColors: true,
    });
  }

  // Strictly Map 6 ONLY: Two distinct Space Mine types (5-dot blinking spherical mine + spiked naval contact mine)!
  let map6MineShared: SpaceMineSharedResources | null = null;
  if (map.index === 6) {
    map6MineShared = createSpaceMineSharedResources((tex) => registerSpaceTexture(worldGroup, tex));
  }

  // Strictly Map 5 ONLY: Track every floating jellyfish so touching any of them electrocutes the ship!
  const map5JellyHazards: Array<{ obj: THREE.Object3D; radius: number }> = [];

  // Strictly Map 7 ONLY: Electric Charge Orbs with mutual electrostatic repulsion & shock shudder!
  let map7ElectricShared: ElectricChargeOrbSharedResources | null = null;
  const map7ElectricOrbs: Array<{ obj: THREE.Object3D; node: ElectricOrbRepulsionNode }> = [];
  if (map.index === 7) {
    map7ElectricShared = createElectricChargeOrbSharedResources((tex) => registerSpaceTexture(worldGroup, tex));
  }

  // Strictly Map 8 ONLY: Detailed realistic multi-part flying Space Junk debris assemblies!
  let map8JunkShared: SpaceJunkSharedResources | null = null;
  if (map.index === 8) {
    map8JunkShared = createSpaceJunkSharedResources((tex) => registerSpaceTexture(worldGroup, tex));
  }

  // Strictly Map 9 ONLY: Realistic translucent faceted glacial Ice Meteorites!
  let map9IceShared: IceMeteoriteSharedResources | null = null;
  if (map.index === 9) {
    map9IceShared = createIceMeteoriteSharedResources((tex) => registerSpaceTexture(worldGroup, tex));
  }

  // Strictly Map 10 ONLY: Pure levitating dripping molten lava masses + cooled solidified magma stones!
  let map10LavaShared: Map10LavaSharedResources | null = null;
  if (map.index === 10) {
    map10LavaShared = createMap10LavaSharedResources((tex) => registerSpaceTexture(worldGroup, tex));
  }

  // 4 distinct cratered sculpted asteroid shapes reused across moving rocks for 60 FPS + rich realism
  const asteroidGeos = [0, 1, 2, 3].map((k) => createSculptedAsteroidGeometry(map.index * 13 + k * 7 + 1));
  const pickMaterial = (i: number) => {
    // STRICTLY Map 2 ONLY: black obsidian & molten lava meteorites (zero blue meteorites!)
    if (map.index === 2 && map2BlackMat && map2LavaMat) {
      return i % 2 === 0 ? map2BlackMat : map2LavaMat;
    }
    // STRICTLY Map 4 ONLY: White lunar crater meteorites + forged metallic silver-graphite meteorites!
    if (map.index === 4 && map4LunarMat && map4MetallicBlackMat) {
      return i % 5 === 0 || i % 5 === 2 ? map4MetallicBlackMat : map4LunarMat;
    }
    // STRICTLY Map 5 ONLY: Wet bioluminescent oceanic reef meteorites paired with volumetric clouds!
    if (map.index === 5 && map5OceanReefMat) {
      return map5OceanReefMat;
    }
    if (profile.body === 'ice' || profile.body === 'crystal') {
      return i % 3 === 0 ? rockyMat : iceMat;
    }
    if (profile.body === 'star' || map.theme === 'volcano') {
      return i % 2 === 0 ? lavaMat : rockyMat;
    }
    // Rocky silicate and blue cryo-ice meteorites only (Map 1 untouched!)
    return i % 2 === 0 ? rockyMat : iceMat;
  };

  // Track placed asteroid centers AND keep a generous guaranteed clear zone around the cargo platform & crate!
  const cargoAnchor = computeCargoPlatformAnchor(map, spline);
  const placedAsteroids: Array<{ pos: THREE.Vector3; rad: number }> = [];
  const solidAsteroids: Array<{ obj: THREE.Object3D; radius: number; isLava?: boolean; isMine?: boolean }> = [];
  const hasClearance = (pos: THREE.Vector3, rad: number, extraGap = 75) => {
    const cargoSafeDist = rad + 195 + 42; // platform half-diagonal (~68m) + approach margin + max orbital sway
    if (
      pos.distanceTo(cargoAnchor.padPos) < cargoSafeDist ||
      pos.distanceTo(cargoAnchor.cratePos) < cargoSafeDist
    ) {
      return false;
    }
    return placedAsteroids.every((a) => a.pos.distanceTo(pos) > a.rad + rad + extraGap);
  };

  // 1. Hero Near-Corridor Moving & Tumbling Asteroids (Map 4 gets extra asteroid storm rocks; Map 8 gets 42 broken aerospace satellite modules!)
  const nearCount = map.index === 8 ? 42 : map.index === 4 ? 26 : 18;
  for (let i = 0; i < nearCount; i++) {
    const t =
      map.index === 8
        ? 0.014 + (i / nearCount) * 0.955 + (random() - 0.5) * 0.008
        : 0.04 + (i / nearCount) * 0.92 + (random() - 0.5) * 0.015;
    const clampedT = THREE.MathUtils.clamp(t, 0.012, 0.98);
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
    for (let attempt = 0; attempt < 10; attempt++) {
      const lateralDist =
        map.index === 8
          ? 34 + Math.min(28, radius * 0.85) + random() * 155
          : map.index === 4 && i % 3 === 0
          ? 24 + Math.min(24, radius * 0.85) + random() * 90
          : 92 + radius * 1.45 + random() * 260;
      const verticalOff = map.index === 8 ? (random() - 0.48) * 118 : map.index === 4 && i % 3 === 0 ? (random() - 0.48) * 68 : (random() - 0.48) * 195;
      const cand = point
        .clone()
        .addScaledVector(right, side * lateralDist)
        .add(new THREE.Vector3(0, verticalOff, (random() - 0.5) * 75));
      if (hasClearance(cand, map.index === 8 ? Math.min(22, radius * 0.65) : radius, map.index === 8 ? 34 : 85)) {
        basePos = cand;
        break;
      }
    }
    if (!basePos) continue;
    placedAsteroids.push({ pos: basePos, rad: map.index === 8 ? Math.min(24, radius * 0.65) : radius });

    const sx = radius * (0.82 + random() * 0.42);
    const sy = radius * (0.72 + random() * 0.38);
    const sz = radius * (0.82 + random() * 0.42);

    let rock: THREE.Object3D;
    let effectiveCollisionRadius = Math.max(sx, sy, sz) * 0.88;
    if (map.index === 3 && map3GasShared && i % 2 === 1) {
      // Map 3: Replace blue cryo-ice meteorites with AAA+ Pressurized Exploding Gas Meteorites!
      const periodSec = 5.4 + (i % 4) * 0.95;
      const phaseOffset = (i * 1.45) % periodSec;
      rock = createGasMeteoriteAssembly(map3GasShared, i, radius, sx, sy, sz, phaseOffset, periodSec);
    } else if (map.index === 5 && map5JellyShared) {
      // Map 5: ZERO clouds, ZERO meteorites — majestic undulating electric jellyfish of 5 distinct species!
      const jellyRad = Math.min(34, Math.max(12, radius * 0.94));
      rock = createJellyfishAssembly(map5JellyShared, 500 + i * 3, jellyRad);
      map5JellyHazards.push({ obj: rock, radius: jellyRad });
      effectiveCollisionRadius = 0;
    } else if (map.index === 6 && map6MineShared) {
      const mineRad = Math.min(26, Math.max(8, radius * 0.72));
      rock =
        i % 2 === 0
          ? createBlinkingFiveDotMine(map6MineShared, 600 + i, mineRad)
          : createSpikedNavalMine(map6MineShared, 600 + i, mineRad);
      effectiveCollisionRadius = mineRad * 0.94;
    } else if (map.index === 7 && map7ElectricShared) {
      // Map 7: Wide 4-tier realistic size variety from nimble 4.2m shards up to huge 60m charged boulders!
      const orbRad =
        tier === 0
          ? 4.2 + random() * 3.8
          : tier === 1
          ? 11.5 + random() * 8.5
          : tier === 2
          ? 24.0 + random() * 13.0
          : 44.0 + random() * 20.0;
      rock = createElectricChargeOrb(map7ElectricShared, 700 + i, orbRad);
      effectiveCollisionRadius = orbRad * 0.90;
      map7ElectricOrbs.push({
        obj: rock,
        node: {
          x: basePos.x,
          y: basePos.y,
          z: basePos.z,
          radius: orbRad,
          repelX: 0,
          repelY: 0,
          repelZ: 0,
          velX: 0,
          velY: 0,
          velZ: 0,
          sparkTimer: 0,
        },
      });
    } else if (map.index === 8 && map8JunkShared) {
      const junkRad =
        tier === 0
          ? 4.6 + random() * 3.4
          : tier === 1
          ? 9.2 + random() * 5.8
          : tier === 2
          ? 15.5 + random() * 8.0
          : 23.0 + random() * 11.0;
      // Large orbital wreckage strictly uses realistic aerospace broken satellite/rocket components!
      rock = createSpaceJunkAssembly(map8JunkShared, 810 + i, junkRad, 'satellite');
      effectiveCollisionRadius = junkRad * 0.88;
    } else if (map.index === 9 && map9IceShared) {
      // Map 9: Dramatic varied sharp ice crystal sizes from 5.5m shards up to GIANT 90m frozen monolith spires!
      const iceRad =
        tier === 0
          ? 5.5 + random() * 4.5
          : tier === 1
          ? 16.0 + random() * 10.0
          : tier === 2
          ? 34.0 + random() * 16.0
          : 62.0 + random() * 30.0;
      rock = createIceMeteoriteAssembly(map9IceShared, 900 + i * 5, iceRad);
      effectiveCollisionRadius = iceRad * 0.86;
    } else if (map.index === 10 && map10LavaShared) {
      const lavaRad = Math.min(28, Math.max(9, radius * 0.72));
      rock =
        i % 2 === 0
          ? createPureMoltenLavaMass(map10LavaShared, 1000 + i, lavaRad)
          : createCooledMagmaStone(map10LavaShared, 1000 + i, lavaRad);
      effectiveCollisionRadius = lavaRad * 0.90;
    } else {
      const mat = pickMaterial(i);
      const geo =
        map.index === 4 && map4LunarGeos && mat === map4LunarMat
          ? map4LunarGeos[i % map4LunarGeos.length]
          : asteroidGeos[i % asteroidGeos.length];
      const mesh = new THREE.Mesh(geo, mat);
      mesh.scale.set(sx, sy, sz);
      rock = mesh;
    }
    if (effectiveCollisionRadius > 0) {
      solidAsteroids.push({
        obj: rock,
        radius: effectiveCollisionRadius,
        isLava: map.index === 10 && i % 2 === 0,
        isMine: map.index === 6,
      });
    }
    rock.position.copy(basePos);
    const isMap5Jelly = map.index === 5 && Boolean(map5JellyShared);
    const isMap10PureLava = map.index === 10 && i % 2 === 0;
    if (!isMap5Jelly && map.index !== 6 && !isMap10PureLava) {
      rock.rotation.set(random() * Math.PI * 2, random() * Math.PI * 2, random() * Math.PI * 2);
    } else if (map.index === 6) {
      rock.lookAt(point.clone().sub(tangent.clone().multiplyScalar(120)));
    }
    rock.name = isMap5Jelly
      ? `jellyfish-${map.index}-${i}`
      : map.index === 6
      ? `space-mine-${i}`
      : map.index === 7
      ? `electric-orb-${i}`
      : map.index === 8
      ? `space-junk-${i}`
      : map.index === 9
      ? `ice-meteorite-${i}`
      : map.index === 10
      ? isMap10PureLava
        ? `molten-lava-blob-${i}`
        : `cooled-magma-stone-${i}`
      : `moving-asteroid-${map.index}-${i}`;
    rock.userData.orbitAsteroid = {
      presetIndex:
        map.index === 7
          ? (i * 5 + 1) % ASTEROID_MOTION_PRESET_COUNT
          : (i + map.index) % ASTEROID_MOTION_PRESET_COUNT,
      baseX: basePos.x,
      baseY: basePos.y,
      baseZ: basePos.z,
      ampX: isMap5Jelly ? 12 + random() * 14 : map.index === 7 ? 20 + random() * 26 : 9 + random() * 16,
      ampY: isMap5Jelly ? 10 + random() * 14 : map.index === 7 ? 16 + random() * 20 : 7 + random() * 14,
      ampZ: map.index === 7 ? 12 + random() * 16 : 6 + random() * 12,
      speed: isMap5Jelly
        ? 0.16 + random() * 0.18
        : map.index === 7
        ? (tier === 0 ? 0.64 : tier === 1 ? 0.52 : 0.38) + random() * 0.32
        : (tier === 0 ? 0.42 : 0.22) + random() * 0.34,
      phase: map.index === 7 ? (i * 2.39996 + random() * 0.9) % (Math.PI * 2) : random() * Math.PI * 2,
      rotX: isMap5Jelly || isMap10PureLava ? 0 : map.index === 6 ? (random() - 0.5) * 0.18 : map.index === 7 ? (random() - 0.5) * 0.95 : (random() - 0.5) * 0.58,
      rotY: isMap10PureLava ? 0 : isMap5Jelly ? (random() - 0.5) * 0.12 : map.index === 6 ? (random() - 0.5) * 0.22 : map.index === 7 ? (random() - 0.5) * 1.05 : (random() - 0.5) * 0.64,
      rotZ: isMap5Jelly || isMap10PureLava ? 0 : map.index === 6 ? (random() - 0.5) * 0.16 : map.index === 7 ? (random() - 0.5) * 0.85 : (random() - 0.5) * 0.48,
    };
    worldGroup.add(rock);

    // Map 7: Spawn a nearby companion Electric Charge Orb for every 3rd near-corridor orb so pilots
    // regularly witness crackling electrostatic repulsion arcs as pairs drift close and bounce apart!
    if (map.index === 7 && map7ElectricShared && i % 3 === 0) {
      const twinRad = i % 6 === 0 ? 6.5 + random() * 4.5 : 14.0 + random() * 9.0;
      const twinPos = basePos
        .clone()
        .addScaledVector(right, side * (twinRad * 2.5 + 16))
        .add(new THREE.Vector3(0, (random() - 0.5) * 20, 14));
      if (hasClearance(twinPos, twinRad, 18)) {
        const twin = createElectricChargeOrb(map7ElectricShared, 750 + i, twinRad);
        twin.position.copy(twinPos);
        twin.name = `electric-orb-twin-${i}`;
        twin.userData.orbitAsteroid = {
          presetIndex: (i * 7 + 3) % ASTEROID_MOTION_PRESET_COUNT,
          baseX: twinPos.x,
          baseY: twinPos.y,
          baseZ: twinPos.z,
          ampX: 24 + random() * 14,
          ampY: 16 + random() * 12,
          ampZ: 14 + random() * 10,
          speed: 0.52 + random() * 0.34,
          phase: ((i + 3) * 2.39996 + random() * 1.1) % (Math.PI * 2),
          rotX: (random() - 0.5) * 0.9,
          rotY: (random() - 0.5) * 1.0,
          rotZ: (random() - 0.5) * 0.8,
        };
        map7ElectricOrbs.push({
          obj: twin,
          node: {
            x: twinPos.x,
            y: twinPos.y,
            z: twinPos.z,
            radius: twinRad,
            repelX: 0,
            repelY: 0,
            repelZ: 0,
            velX: 0,
            velY: 0,
            velZ: 0,
            sparkTimer: 0,
          },
        });
        worldGroup.add(twin);
      }
    }
  }

  // 2. Distant Drifting Asteroid Belt Rocks (Map 8 gets 30 orbital junk pieces!)
  const farCount = map.index === 8 ? 30 : 18;
  for (let i = 0; i < farCount; i++) {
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

    const sx = radius * (0.85 + random() * 0.38);
    const sy = radius * (0.76 + random() * 0.35);
    const sz = radius * (0.85 + random() * 0.38);

    let rock: THREE.Object3D;
    let beltColRad = Math.max(sx, sy, sz) * 0.88;
    if (map.index === 3 && map3GasShared && (i + 1) % 2 === 1) {
      const periodSec = 6.2 + (i % 4) * 1.05;
      const phaseOffset = (i * 1.85 + 2.1) % periodSec;
      rock = createGasMeteoriteAssembly(map3GasShared, 20 + i, radius, sx, sy, sz, phaseOffset, periodSec);
    } else if (map.index === 5 && map5JellyShared) {
      const jellyRad = Math.min(48, Math.max(16, radius * 0.90));
      rock = createJellyfishAssembly(map5JellyShared, 600 + i * 5, jellyRad);
      map5JellyHazards.push({ obj: rock, radius: jellyRad });
      beltColRad = 0;
    } else if (map.index === 6 && map6MineShared) {
      const mineRad = Math.min(34, Math.max(12, radius * 0.65));
      rock =
        (i + 1) % 2 === 0
          ? createBlinkingFiveDotMine(map6MineShared, 650 + i, mineRad)
          : createSpikedNavalMine(map6MineShared, 650 + i, mineRad);
      beltColRad = mineRad * 0.94;
    } else if (map.index === 7 && map7ElectricShared) {
      const orbRad =
        i % 3 === 0 ? 44 + random() * 28 : i % 3 === 1 ? 18 + random() * 14 : 6.0 + random() * 6.5;
      rock = createElectricChargeOrb(map7ElectricShared, 780 + i, orbRad);
      beltColRad = orbRad * 0.90;
    } else if (map.index === 8 && map8JunkShared) {
      const junkRad =
        i % 3 === 0 ? 34 + random() * 20 : i % 3 === 1 ? 14 + random() * 10 : 6.0 + random() * 5.5;
      rock = createSpaceJunkAssembly(map8JunkShared, 851 + i * 5, junkRad, 'satellite');
      beltColRad = junkRad * 0.88;
    } else if (map.index === 9 && map9IceShared) {
      // Include GIANT towering distant ice crystal monoliths (up to 125m!) alongside small/medium crystals
      const iceRad =
        i % 3 === 0 ? 78 + random() * 44 : i % 3 === 1 ? 28 + random() * 18 : 10 + random() * 10;
      rock = createIceMeteoriteAssembly(map9IceShared, 950 + i * 7, iceRad);
      beltColRad = iceRad * 0.86;
    } else if (map.index === 10 && map10LavaShared) {
      const lavaRad = Math.min(34, Math.max(12, radius * 0.66));
      rock =
        (i + 1) % 2 === 0
          ? createPureMoltenLavaMass(map10LavaShared, 1050 + i, lavaRad)
          : createCooledMagmaStone(map10LavaShared, 1050 + i, lavaRad);
      beltColRad = lavaRad * 0.90;
    } else {
      const mat = pickMaterial(i + 1);
      const geo =
        map.index === 4 && map4LunarGeos && mat === map4LunarMat
          ? map4LunarGeos[(i + 1) % map4LunarGeos.length]
          : asteroidGeos[(i + 1) % asteroidGeos.length];
      const mesh = new THREE.Mesh(geo, mat);
      mesh.scale.set(sx, sy, sz);
      rock = mesh;
    }
    if (beltColRad > 0) {
      solidAsteroids.push({
        obj: rock,
        radius: beltColRad,
        isLava: map.index === 10 && (i + 1) % 2 === 0,
        isMine: map.index === 6,
      });
    }
    rock.position.copy(basePos);
    const isMap5BeltJelly = map.index === 5 && Boolean(map5JellyShared);
    const isMap10BeltPureLava = map.index === 10 && (i + 1) % 2 === 0;
    if (!isMap5BeltJelly && map.index !== 6 && !isMap10BeltPureLava) {
      rock.rotation.set(random() * Math.PI * 2, random() * Math.PI * 2, random() * Math.PI * 2);
    } else if (map.index === 6) {
      rock.lookAt(point);
    }
    rock.userData.orbitAsteroid = {
      presetIndex:
        map.index === 7
          ? (i * 5 + 3) % ASTEROID_MOTION_PRESET_COUNT
          : (i + 7 + map.index * 3) % ASTEROID_MOTION_PRESET_COUNT,
      baseX: basePos.x,
      baseY: basePos.y,
      baseZ: basePos.z,
      ampX: map.index === 7 ? 24 + random() * 28 : 10 + random() * 18,
      ampY: map.index === 7 ? 18 + random() * 22 : 8 + random() * 14,
      ampZ: map.index === 7 ? 14 + random() * 18 : 6 + random() * 12,
      speed: map.index === 7 ? 0.30 + random() * 0.36 : 0.12 + random() * 0.22,
      phase: map.index === 7 ? ((i + 11) * 2.39996 + random()) % (Math.PI * 2) : random() * Math.PI * 2,
      rotX: isMap10BeltPureLava ? 0 : map.index === 6 ? (random() - 0.5) * 0.12 : map.index === 7 ? (random() - 0.5) * 0.55 : (random() - 0.5) * 0.26,
      rotY: isMap10BeltPureLava ? 0 : map.index === 6 ? (random() - 0.5) * 0.16 : map.index === 7 ? (random() - 0.5) * 0.65 : (random() - 0.5) * 0.30,
      rotZ: isMap10BeltPureLava ? 0 : map.index === 6 ? (random() - 0.5) * 0.12 : map.index === 7 ? (random() - 0.5) * 0.45 : (random() - 0.5) * 0.22,
    };
    worldGroup.add(rock);
  }

  // Map 8 dedicated 1:1 REAL-WORLD HUMAN-SCALE Household Debris Stream (chips bags, food boxes, pizza boxes, bottles, cans, cellophane, bags)
  // Drifting right through the near flight corridor at authentic 1:1 scale relative to the spacecraft (NEVER plane-sized!)
  if (map.index === 8 && map8JunkShared) {
    const houseCount = 160;
    for (let i = 0; i < houseCount; i++) {
      // Cluster first 14 pieces cleanly near the opening stretch so real-size packaging immediately tumbles past the canopy
      const t =
        i < 14
          ? 0.005 + (i / 14) * 0.048 + (random() - 0.5) * 0.0025
          : 0.052 + ((i - 14) / (houseCount - 14)) * 0.93 + (random() - 0.5) * 0.006;
      const clampedT = THREE.MathUtils.clamp(t, 0.004, 0.986);
      const point = spline.getPointAt(clampedT);
      const tangent = spline.getTangentAt(clampedT).normalize();
      const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
      const side = i % 2 === 0 ? 1 : -1;
      const lateralDist = (i < 14 ? 3.4 + random() * 14.5 : 4.2 + random() * 26.0);
      const verticalOff = (random() - 0.48) * (i < 14 ? 11.5 : 22.0);
      const itemPos = point
        .clone()
        .addScaledVector(right, side * lateralDist)
        .add(new THREE.Vector3(0, verticalOff, (random() - 0.5) * 14));

      const item = createSpaceJunkAssembly(map8JunkShared, 900 + i, 1.0, 'household');
      item.position.copy(itemPos);
      item.rotation.set(random() * Math.PI * 2, random() * Math.PI * 2, random() * Math.PI * 2);
      item.userData.orbitAsteroid = {
        presetIndex: (i * 3 + 5) % ASTEROID_MOTION_PRESET_COUNT,
        baseX: itemPos.x,
        baseY: itemPos.y,
        baseZ: itemPos.z,
        ampX: 1.4 + random() * 2.4,
        ampY: 1.1 + random() * 2.0,
        ampZ: 0.9 + random() * 1.6,
        speed: 0.22 + random() * 0.34,
        phase: random() * Math.PI * 2,
        rotX: (random() - 0.5) * 0.95,
        rotY: (random() - 0.5) * 1.05,
        rotZ: (random() - 0.5) * 0.85,
      };
      worldGroup.add(item);
    }
  }

  if (map5JellyHazards.length > 0) {
    worldGroup.userData.jellyfishHazards = map5JellyHazards;
  }
  if (map7ElectricOrbs.length > 0) {
    worldGroup.userData.electricOrbs = map7ElectricOrbs;
  }
  if (solidAsteroids.length > 0) {
    worldGroup.userData.solidAsteroids = solidAsteroids;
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
  const skyMaterial: THREE.Material =
    map.index === 9
      ? createMap9SnowstormSkyMaterial()
      : new THREE.MeshBasicMaterial({
          map: skyTexture,
          color: 0xffffff,
          side: THREE.BackSide,
          fog: false,
          depthWrite: false,
          toneMapped: false,
        });
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(SPACE_SKY_DOME_RADIUS, 64, 40),
    skyMaterial
  );
  if (map.index === 9) {
    // Keep smooth equirectangular reflection texture available for ship PBR speculars
    skyMesh.userData.envReflectionTex = skyTexture;
  }
  skyMesh.position.copy(spline.getPointAt(0.5));
  skyMesh.name = `deep-space-sky-${map.index}`;
  skyMesh.frustumCulled = false;
  worldGroup.add(skyMesh);

  // Map 9 Winter Snowstorm: mesmerizing swirling-blizzard snow planet + varied-size glacial ice meteorites — ZERO stars, grid, or structures!
  if (map.index === 9) {
    addCelestialBody(map, spline, worldGroup, textures);
    addAsteroidBelt(map, spline, worldGroup, textures);
    return { skyMesh, ambientParticles: new THREE.Points() };
  }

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

  if (map.index !== 6 && map.index !== 9) {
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
  }

  return { skyMesh, ambientParticles: ambientParticles ?? new THREE.Points() };
}

