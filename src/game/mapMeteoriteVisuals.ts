import * as THREE from 'three';
import {
  evaluateGasMeteoriteCycle,
  type GasMeteoriteCycleState,
} from './asteroidMotion';

// ============================================================================
// 1. MAP 3 PHOTOREALISTIC JUPITER SHADERS (NO RINGS, CRISP JUNO-GRADE BANDS)
// ============================================================================

export const JUPITER_PHOTO_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayTex;
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  float jHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float jNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = jHash(i);
    float b = jHash(i + vec2(1.0, 0.0));
    float c = jHash(i + vec2(0.0, 1.0));
    float d = jHash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    // Subtle differential zonal wind shear along Jovian cloud belts
    float lat = (vUv.y - 0.5) * 3.1415926;
    float beltDrift = sin(lat * 9.0) * uTime * 0.0014;
    vec2 uv = vec2(fract(vUv.x + beltDrift), vUv.y);

    vec3 albedo = texture2D(uDayTex, uv).rgb;
    float lum = dot(albedo, vec3(0.299, 0.587, 0.114));

    // Fine cloud-top relief bump from equirectangular ammonia belt contrast
    vec2 eps = vec2(1.0 / 2048.0, 1.0 / 1024.0);
    float lx = dot(texture2D(uDayTex, uv + vec2(eps.x, 0.0)).rgb, vec3(0.299, 0.587, 0.114));
    float ly = dot(texture2D(uDayTex, uv + vec2(0.0, eps.y)).rgb, vec3(0.299, 0.587, 0.114));
    float eddy = (jNoise(uv * vec2(140.0, 72.0)) - 0.5) * 0.12;
    vec3 upRef = abs(N.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tangentX = normalize(cross(upRef, N));
    vec3 tangentY = normalize(cross(N, tangentX));
    vec3 Nsurf = normalize(N + (tangentX * ((lum - lx) * 16.0 + eddy) + tangentY * ((lum - ly) * 16.0)) * 0.28);

    float ndl = dot(Nsurf, L);
    float ndlSmooth = dot(N, L);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float sunWrap = smoothstep(-0.36, 0.86, ndl);
    float diffuse = mix(0.11, 1.06, sunWrap);
    float limbDark = pow(ndv, 0.24);

    // Authentic Juno-mission Jovian color grading (warm cream zones, rich terracotta-ochre belts, deep slate-blue poles)
    float polarMask = smoothstep(0.72, 0.96, abs(vUv.y - 0.5) * 2.0);
    vec3 warmJovian = albedo * vec3(1.08, 0.98, 0.86);
    vec3 polarSlate = mix(albedo * vec3(0.74, 0.82, 0.92), vec3(0.26, 0.34, 0.44), 0.38);
    vec3 surfaceBase = mix(warmJovian, polarSlate, polarMask * 0.72);

    vec3 col = surfaceBase * diffuse * limbDark;

    // Warm golden-amber atmospheric haze along the sunlit limb
    float rim = pow(1.0 - ndv, 3.6);
    float sunRim = 0.20 + 0.80 * smoothstep(-0.28, 0.58, ndlSmooth);
    col = mix(col, vec3(0.88, 0.72, 0.52), clamp(rim * 0.38 * sunRim, 0.0, 0.52));

    col = col / (col + vec3(1.02));
    col = pow(max(col, vec3(0.0)), vec3(0.96)) * 1.02;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const JUPITER_ATMO_OUTER_FRAGMENT = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;
  void main() {
    float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
    float falloff = pow(clamp(ndv * 2.02, 0.0, 1.0), 6.0);
    float edgeTaper = smoothstep(0.0, 0.16, ndv);
    float sunSoft = 0.22 + 0.78 * smoothstep(-0.32, 0.64, dot(normalize(vWorldNormal), normalize(uSunDir)));
    vec3 col = mix(vec3(0.68, 0.48, 0.30), vec3(0.96, 0.82, 0.62), clamp(falloff * 1.4, 0.0, 1.0));
    float alpha = clamp(falloff * edgeTaper * sunSoft * 0.34, 0.0, 0.36);
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// ============================================================================
// 2. MAP 4 PHOTOREALISTIC GLACIAL ICE-WORLD PLANET SHADERS (NASA-GRADE)
// ============================================================================

export const GLACIER_PLANET_PHOTO_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayTex;
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  float gHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float gNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = gHash(i);
    float b = gHash(i + vec2(1.0, 0.0));
    float c = gHash(i + vec2(0.0, 1.0));
    float d = gHash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float gFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 5; i++) {
      v += a * gNoise(p);
      p = m * p * 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    // Spherical coordinates for seamless glacial terrain, fractured ice shelves & dark frozen oceans
    float lon = vUv.x * 6.2831853;
    float lat = (vUv.y - 0.5) * 3.1415926;
    vec2 sph = vec2(cos(lon) * cos(lat) * 2.1 + sin(lon) * cos(lat) * 1.4, lat * 2.4);

    vec3 photoBase = texture2D(uDayTex, vUv).rgb;
    float warp = gFbm(sph * 1.6 + vec2(1.4, -2.2));
    float continent = gFbm(sph * 2.2 + vec2(warp * 1.35, -warp * 0.95));
    float ridgeDetail = gFbm(sph * 6.8 + vec2(3.1, 1.7));
    float microCrack = abs(gFbm(sph * 15.0 + vec2(warp * 2.4, 0.6)) - 0.5) * 2.0;
    float iceRift = smoothstep(0.11, 0.015, microCrack);

    // Polar caps + extensive continental glacier sheets + deep abyssal sapphire-slate cryo-oceans
    float latAbs = abs(vUv.y - 0.5) * 2.0;
    float isGlacier = smoothstep(0.46, 0.64, continent + latAbs * 0.34);
    float isMountain = smoothstep(0.62, 0.84, continent + ridgeDetail * 0.25) * isGlacier;
    float isOcean = 1.0 - isGlacier;

    // Topographic normal perturbation for dramatic crisp mountain & ice-cliff relief shadows
    float hC = continent * 0.72 + ridgeDetail * 0.28 - iceRift * 0.14;
    float hX = gFbm((sph + vec2(0.014, 0.0)) * 2.2 + vec2(warp * 1.35, -warp * 0.95)) * 0.72
             + gFbm((sph + vec2(0.014, 0.0)) * 6.8 + vec2(3.1, 1.7)) * 0.28;
    float hY = gFbm((sph + vec2(0.0, 0.014)) * 2.2 + vec2(warp * 1.35, -warp * 0.95)) * 0.72
             + gFbm((sph + vec2(0.0, 0.014)) * 6.8 + vec2(3.1, 1.7)) * 0.28;
    vec3 upRef = abs(N.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tangentX = normalize(cross(upRef, N));
    vec3 tangentY = normalize(cross(N, tangentX));
    vec3 Nsurf = normalize(N + (tangentX * (hC - hX) + tangentY * (hC - hY)) * (isGlacier * 8.5 + 1.2));

    // Dramatic crisp orbital sunlight + authentic deep space night-side crescent terminator!
    float ndl = dot(Nsurf, L);
    float ndlSmooth = dot(N, L);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float sunWrap = smoothstep(-0.24, 0.82, ndl);
    float diffuse = mix(0.075, 1.08, sunWrap);
    float twilight = exp(-pow((ndlSmooth + 0.02) / 0.15, 2.0));

    // Authentic NASA Europa/Enceladus/Glacial-Earth color palette (deep navy oceans, pale silver-white glaciers, steel-blue crevasses)
    vec3 oceanCol = mix(vec3(0.018, 0.055, 0.145), photoBase * vec3(0.32, 0.56, 0.82), 0.45);
    vec3 glacierCol = mix(vec3(0.68, 0.78, 0.88), vec3(0.93, 0.96, 1.0), ridgeDetail);
    vec3 ridgeRock = vec3(0.36, 0.44, 0.54);
    vec3 landCol = mix(glacierCol, ridgeRock, isMountain * 0.46);
    landCol = mix(landCol, vec3(0.24, 0.46, 0.68), iceRift * 0.55);

    vec3 surfaceBase = mix(oceanCol, landCol, isGlacier);

    // Subtle parallax cloud shadow cast onto ice & ocean below
    float cloudShadowNoise = gFbm(sph * 3.1 + vec2(uTime * 0.005 + 0.08, -0.05));
    float cloudShadow = 1.0 - smoothstep(0.56, 0.82, cloudShadowNoise) * 0.28 * sunWrap;

    vec3 col = surfaceBase * diffuse * cloudShadow;

    // Crisp sun specular reflection over frozen cryo-oceans & glazed ice shelves
    vec3 H = normalize(L + V);
    float ndh = max(dot(Nsurf, H), 0.0);
    float oceanSpec = (pow(ndh, 74.0) * 0.62 + pow(ndh, 16.0) * 0.14) * isOcean * sunWrap;
    float iceGlint = pow(ndh, 36.0) * 0.16 * isGlacier * sunWrap;
    col += vec3(0.76, 0.89, 1.0) * (oceanSpec + iceGlint);

    // Subtle sapphire-silver twilight scatter along the terminator
    col += vec3(0.18, 0.44, 0.78) * twilight * 0.14;

    // Crisp Rayleigh horizon haze strictly modulated by sunlight (zero flat cyan glow on dark side!)
    float horizonHaze = pow(1.0 - ndv, 2.9);
    float outerRim = pow(1.0 - ndv, 5.2);
    float sunRimWeight = 0.16 + 0.84 * smoothstep(-0.26, 0.56, ndlSmooth);
    vec3 atmoCol = mix(vec3(0.18, 0.48, 0.84), vec3(0.66, 0.88, 1.0), outerRim);
    col = mix(col, atmoCol, clamp((horizonHaze * 0.36 + outerRim * 0.48) * sunRimWeight, 0.0, 0.76));

    col = col / (col + vec3(1.02));
    col = pow(max(col, vec3(0.0)), vec3(0.96)) * 1.02;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const GLACIER_CLOUDS_FRAGMENT = /* glsl */ `
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  float gcHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float gcNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = gcHash(i);
    float b = gcHash(i + vec2(1.0, 0.0));
    float c = gcHash(i + vec2(0.0, 1.0));
    float d = gcHash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }
  float gcFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
    for (int i = 0; i < 4; i++) {
      v += a * gcNoise(p);
      p = m * p * 2.04;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    float lon = vUv.x * 6.2831853 + uTime * 0.008;
    float lat = (vUv.y - 0.5) * 3.1415926;
    vec2 p = vec2(cos(lon) * 2.3 + sin(lon) * 0.8, lat * 3.4);
    float swirl = gcFbm(p * 1.6 + vec2(gcFbm(p * 2.1), -0.9));
    float density = smoothstep(0.55, 0.84, swirl);
    if (density < 0.02) discard;

    float sunWrap = smoothstep(-0.22, 0.78, dot(N, L));
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float rim = pow(1.0 - ndv, 2.6);

    vec3 cloudCol = mix(vec3(0.18, 0.30, 0.48), vec3(0.92, 0.96, 1.0), sunWrap);
    float alpha = clamp(density * (0.48 + rim * 0.24) * (0.14 + 0.86 * sunWrap), 0.0, 0.66);
    gl_FragColor = vec4(cloudCol, alpha);
  }
`;

export const GLACIER_ATMO_OUTER_FRAGMENT = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;
  void main() {
    float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
    float falloff = pow(clamp(ndv * 2.0, 0.0, 1.0), 5.8);
    float edgeTaper = smoothstep(0.0, 0.16, ndv);
    float sunSoft = 0.18 + 0.82 * smoothstep(-0.30, 0.62, dot(normalize(vWorldNormal), normalize(uSunDir)));
    vec3 col = mix(vec3(0.12, 0.38, 0.82), vec3(0.62, 0.88, 1.0), clamp(falloff * 1.45, 0.0, 1.0));
    float alpha = clamp(falloff * edgeTaper * sunSoft * 0.56, 0.0, 0.58);
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// ============================================================================
// 3. MAP 3 AAA+ PRESSURIZED GAS METEORITES (PRESSURE BUILDUP -> PARTICLE BURST)
// ============================================================================

export interface GasMeteoriteRuntime {
  shellMesh: THREE.Mesh;
  shellMat: THREE.MeshPhysicalMaterial;
  ventHalo: THREE.Sprite;
  burstFlash: THREE.Sprite;
  shards: Array<{
    mesh: THREE.Mesh;
    dir: THREE.Vector3;
    speed: number;
    spinX: number;
    spinY: number;
    spinZ: number;
    baseScale: number;
  }>;
  plumes: Array<{
    sprite: THREE.Sprite;
    dir: THREE.Vector3;
    speed: number;
    maxScale: number;
    baseOpacity: number;
    delay: number;
    isDarkSmoke: boolean;
  }>;
  phaseOffset: number;
  periodSec: number;
  baseScaleX: number;
  baseScaleY: number;
  baseScaleZ: number;
}

export interface GasMeteoriteSharedResources {
  shellGeos: THREE.BufferGeometry[];
  albedoTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
  emissiveTex: THREE.CanvasTexture;
  shardGeo: THREE.BufferGeometry;
  shardMat: THREE.MeshPhysicalMaterial;
  gasPuffTex: THREE.CanvasTexture;
  darkSootTex: THREE.CanvasTexture;
  flashTex: THREE.CanvasTexture;
}

const GAS_METEORITE_CRUST_URL = '/assets/images/gas_meteorite_crust_1798453024530.jpg';
const GAS_METEORITE_PLUME_URL = '/assets/images/gas_meteorite_plume_1798453022877.jpg';

let cachedCrustImg: HTMLImageElement | null = null;
let cachedPlumeImg: HTMLImageElement | null = null;

function applyGeneratedCrustToCanvases(
  img: HTMLImageElement,
  albedoTex: THREE.CanvasTexture,
  bumpTex: THREE.CanvasTexture,
  emissiveTex: THREE.CanvasTexture
): void {
  const albedoC = albedoTex.image as HTMLCanvasElement;
  const bumpC = bumpTex.image as HTMLCanvasElement;
  const emisC = emissiveTex.image as HTMLCanvasElement;
  const w = albedoC.width;
  const h = albedoC.height;

  const aCtx = albedoC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const eCtx = emisC.getContext('2d');
  if (!aCtx || !bCtx || !eCtx) return;

  // 1. Photorealistic generated crust wrap as albedo
  aCtx.clearRect(0, 0, w, h);
  aCtx.drawImage(img, 0, 0, w, h);

  // 2. Derive crisp rock-relief bump map + glowing turquoise-fissure-only emissive map from the generated photo
  const srcData = aCtx.getImageData(0, 0, w, h);
  const bumpData = bCtx.createImageData(w, h);
  const emisData = eCtx.createImageData(w, h);
  const s = srcData.data;
  const b = bumpData.data;
  const e = emisData.data;

  for (let i = 0; i < s.length; i += 4) {
    const r = s[i];
    const g = s[i + 1];
    const bl = s[i + 2];

    // Detect glowing cyan/turquoise/emerald pressurized fissures vs charred volcanic rock
    const cyanSignal = Math.max(0, (g * 0.62 + bl * 0.56) - r * 1.15);
    const fissureMask = THREE.MathUtils.clamp((cyanSignal - 18) / 82, 0, 1);
    const fissureGlow = fissureMask * fissureMask;

    // Bump height: rocky craters & ridges stay proud and textured; deep gas fissures recess inward
    const luma = r * 0.34 + g * 0.48 + bl * 0.18;
    const bumpVal = Math.round(
      THREE.MathUtils.clamp(luma * (1 - fissureMask * 0.85) * 1.28, 4, 255)
    );
    b[i] = bumpVal;
    b[i + 1] = bumpVal;
    b[i + 2] = bumpVal;
    b[i + 3] = 255;

    // Emissive map: strictly the pressurized gas veins glow while dark rock crust stays realistically shadowed
    e[i] = Math.round(Math.min(255, r * fissureGlow * 1.15 + fissureGlow * 45));
    e[i + 1] = Math.round(Math.min(255, g * fissureGlow * 1.45));
    e[i + 2] = Math.round(Math.min(255, bl * fissureGlow * 1.42));
    e[i + 3] = 255;
  }

  bCtx.putImageData(bumpData, 0, 0);
  eCtx.putImageData(emisData, 0, 0);
  albedoTex.needsUpdate = true;
  bumpTex.needsUpdate = true;
  emissiveTex.needsUpdate = true;
}

function applyGeneratedPlumeToCanvases(
  img: HTMLImageElement,
  gasPuffTex: THREE.CanvasTexture,
  darkSootTex: THREE.CanvasTexture
): void {
  const gasC = gasPuffTex.image as HTMLCanvasElement;
  const sootC = darkSootTex.image as HTMLCanvasElement;
  const w = gasC.width;
  const h = gasC.height;
  const gCtx = gasC.getContext('2d');
  const sCtx = sootC.getContext('2d');
  if (!gCtx || !sCtx) return;

  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const tCtx = tmp.getContext('2d')!;
  tCtx.drawImage(img, 0, 0, w, h);
  const src = tCtx.getImageData(0, 0, w, h).data;

  const gasImg = gCtx.createImageData(w, h);
  const sootImg = sCtx.createImageData(w, h);
  const gd = gasImg.data;
  const sd = sootImg.data;
  const half = w * 0.5;

  for (let y = 0; y < h; y++) {
    const dy = (y - half) / half;
    for (let x = 0; x < w; x++) {
      const dx = (x - half) / half;
      const dist = Math.hypot(dx, dy);
      // Clean circular edge feather so sprite quad corners are 100% invisible
      const radialFade = 1 - THREE.MathUtils.smoothstep(dist, 0.72, 0.98);
      const idx = (y * w + x) * 4;
      const r = src[idx];
      const g = src[idx + 1];
      const bl = src[idx + 2];
      const maxCh = Math.max(r, g, bl);

      // Pure black background -> transparent; dark shadowed smoke folds remain rich & opaque!
      const alphaNorm = THREE.MathUtils.smoothstep(maxCh, 10, 62) * radialFade;
      const alphaByte = Math.round(THREE.MathUtils.clamp(alphaNorm, 0, 1) * 255);

      // Volumetric lit gas cloud (preserves both glowing cyan core & realistic shadowed ash folds!)
      gd[idx] = Math.min(255, Math.round(r * 1.08));
      gd[idx + 1] = Math.min(255, Math.round(g * 1.12));
      gd[idx + 2] = Math.min(255, Math.round(bl * 1.12));
      gd[idx + 3] = alphaByte;

      // Deeper shadowed soot/ash outer plume variant for rich 3D multi-layer explosion depth
      sd[idx] = Math.round(r * 0.58);
      sd[idx + 1] = Math.round(g * 0.66);
      sd[idx + 2] = Math.round(bl * 0.72);
      sd[idx + 3] = Math.round(alphaByte * 0.92);
    }
  }

  gCtx.putImageData(gasImg, 0, 0);
  sCtx.putImageData(sootImg, 0, 0);
  gasPuffTex.needsUpdate = true;
  darkSootTex.needsUpdate = true;
}

function hydrateGasMeteoriteGeneratedTextures(
  albedoTex: THREE.CanvasTexture,
  bumpTex: THREE.CanvasTexture,
  emissiveTex: THREE.CanvasTexture,
  gasPuffTex: THREE.CanvasTexture,
  darkSootTex: THREE.CanvasTexture
): void {
  if (typeof window === 'undefined' || typeof Image === 'undefined') return;

  if (cachedCrustImg) {
    applyGeneratedCrustToCanvases(cachedCrustImg, albedoTex, bumpTex, emissiveTex);
  } else {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedCrustImg = img;
      applyGeneratedCrustToCanvases(img, albedoTex, bumpTex, emissiveTex);
    };
    img.src = GAS_METEORITE_CRUST_URL;
  }

  if (cachedPlumeImg) {
    applyGeneratedPlumeToCanvases(cachedPlumeImg, gasPuffTex, darkSootTex);
  } else {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedPlumeImg = img;
      applyGeneratedPlumeToCanvases(img, gasPuffTex, darkSootTex);
    };
    img.src = GAS_METEORITE_PLUME_URL;
  }
}

function seededRand(seed: number): () => number {
  let state = (seed | 0) || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function createGasMeteoriteCrustTextures(
  registerTex: (t: THREE.Texture) => THREE.Texture
): {
  albedoTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
  emissiveTex: THREE.CanvasTexture;
} {
  const size = 512;
  const albedoC = document.createElement('canvas');
  const bumpC = document.createElement('canvas');
  const emisC = document.createElement('canvas');
  albedoC.width = albedoC.height = size;
  bumpC.width = bumpC.height = size;
  emisC.width = emisC.height = size;

  const aCtx = albedoC.getContext('2d')!;
  const bCtx = bumpC.getContext('2d')!;
  const eCtx = emisC.getContext('2d')!;
  const rand = seededRand(30917);

  // Dark weathered slate-basalt outer shell with rich mineral mottling
  aCtx.fillStyle = '#242b35';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  // Layered rocky mineral patches & porous vent pits
  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 8 + rand() * 34;
    const shade = Math.round(28 + rand() * 44);
    const tintB = Math.round(shade + 8 + rand() * 14);
    aCtx.fillStyle = `rgba(${shade}, ${shade + 4}, ${tintB}, ${0.26 + rand() * 0.25})`;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();

    const bVal = Math.round(70 + rand() * 145);
    bCtx.fillStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.28)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.85, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Deep dark pressurized gas vent cavities with raised rocky lips
  const vents: Array<{ x: number; y: number; r: number }> = [];
  for (let i = 0; i < 18; i++) {
    const vx = rand() * size;
    const vy = rand() * size;
    const vr = 14 + rand() * 24;
    vents.push({ x: vx, y: vy, r: vr });

    // Raised bright mineral rim on bump + albedo
    const rimGrad = bCtx.createRadialGradient(vx, vy, vr * 0.45, vx, vy, vr * 1.25);
    rimGrad.addColorStop(0, 'rgba(12,12,12,0.95)');
    rimGrad.addColorStop(0.62, 'rgba(235,235,235,0.85)');
    rimGrad.addColorStop(1, 'rgba(128,128,128,0)');
    bCtx.fillStyle = rimGrad;
    bCtx.beginPath();
    bCtx.arc(vx, vy, vr * 1.25, 0, Math.PI * 2);
    bCtx.fill();

    const aGrad = aCtx.createRadialGradient(vx, vy, vr * 0.12, vx, vy, vr * 1.15);
    aGrad.addColorStop(0, '#0a1620');
    aGrad.addColorStop(0.55, '#1d2d3a');
    aGrad.addColorStop(0.82, '#4a5564');
    aGrad.addColorStop(1, 'rgba(36,43,53,0)');
    aCtx.fillStyle = aGrad;
    aCtx.beginPath();
    aCtx.arc(vx, vy, vr * 1.15, 0, Math.PI * 2);
    aCtx.fill();

    // Glowing pressurized emerald-cyan gas core inside each deep vent cavity
    const eGrad = eCtx.createRadialGradient(vx, vy, 1, vx, vy, vr * 0.72);
    eGrad.addColorStop(0, 'rgba(205, 255, 252, 1.0)');
    eGrad.addColorStop(0.45, 'rgba(56, 232, 212, 0.85)');
    eGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    eCtx.fillStyle = eGrad;
    eCtx.beginPath();
    eCtx.arc(vx, vy, vr * 0.72, 0, Math.PI * 2);
    eCtx.fill();
  }

  // Sharp branching pressure fracture cracks connecting vents (glowing pressurized plasma/gas beneath dark crust!)
  eCtx.lineCap = 'round';
  bCtx.lineCap = 'round';
  aCtx.lineCap = 'round';
  for (let i = 0; i < 34; i++) {
    const start = vents[i % vents.length];
    let cx = start.x;
    let cy = start.y;
    let ang = rand() * Math.PI * 2;
    const steps = 4 + Math.floor(rand() * 5);

    for (let s = 0; s < steps; s++) {
      const len = 18 + rand() * 34;
      const nx = cx + Math.cos(ang) * len;
      const ny = cy + Math.sin(ang) * len;

      // Deep crevice groove in bump map
      bCtx.strokeStyle = 'rgba(10, 10, 10, 0.92)';
      bCtx.lineWidth = 3.2 - s * 0.35;
      bCtx.beginPath();
      bCtx.moveTo(cx, cy);
      bCtx.lineTo(nx, ny);
      bCtx.stroke();

      // Scorched rim along fracture on albedo
      aCtx.strokeStyle = 'rgba(18, 42, 52, 0.82)';
      aCtx.lineWidth = 3.8 - s * 0.35;
      aCtx.beginPath();
      aCtx.moveTo(cx, cy);
      aCtx.lineTo(nx, ny);
      aCtx.stroke();

      // Pressurized glowing gas vein in emissive map (hot cyan-aqua core + teal outer glow)
      eCtx.strokeStyle = 'rgba(42, 224, 208, 0.55)';
      eCtx.lineWidth = 4.6 - s * 0.4;
      eCtx.beginPath();
      eCtx.moveTo(cx, cy);
      eCtx.lineTo(nx, ny);
      eCtx.stroke();

      eCtx.strokeStyle = 'rgba(218, 255, 250, 0.96)';
      eCtx.lineWidth = Math.max(0.9, 1.8 - s * 0.22);
      eCtx.beginPath();
      eCtx.moveTo(cx, cy);
      eCtx.lineTo(nx, ny);
      eCtx.stroke();

      cx = nx;
      cy = ny;
      ang += (rand() - 0.5) * 1.15;
    }
  }

  const makeTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    return registerTex(tex) as THREE.CanvasTexture;
  };

  return {
    albedoTex: makeTex(albedoC, true),
    bumpTex: makeTex(bumpC, false),
    emissiveTex: makeTex(emisC, true),
  };
}

function createBillowingGasCloudTexture(
  isDarkSoot: boolean,
  registerTex: (t: THREE.Texture) => THREE.Texture
): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const rand = seededRand(isDarkSoot ? 90821 : 44197);

  // Multi-lobed organic turbulent gas cloud puff (never a flat uniform circle!)
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + rand() * 0.5;
    const dist = i < 4 ? rand() * 10 : 12 + rand() * 24;
    const cx = 64 + Math.cos(angle) * dist;
    const cy = 64 + Math.sin(angle) * dist;
    const rad = 22 + rand() * 22;
    const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
    if (isDarkSoot) {
      g.addColorStop(0, 'rgba(38, 52, 64, 0.56)');
      g.addColorStop(0.45, 'rgba(22, 32, 42, 0.34)');
      g.addColorStop(1, 'rgba(10, 14, 20, 0)');
    } else {
      g.addColorStop(0, 'rgba(225, 255, 252, 0.62)');
      g.addColorStop(0.36, 'rgba(92, 232, 224, 0.36)');
      g.addColorStop(0.72, 'rgba(34, 138, 152, 0.14)');
      g.addColorStop(1, 'rgba(12, 42, 58, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return registerTex(tex) as THREE.CanvasTexture;
}

function createGasFlashTexture(
  registerTex: (t: THREE.Texture) => THREE.Texture
): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  g.addColorStop(0.24, 'rgba(182, 255, 248, 0.86)');
  g.addColorStop(0.55, 'rgba(56, 224, 212, 0.35)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return registerTex(tex) as THREE.CanvasTexture;
}

function createPorousGasAsteroidGeometry(seed: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const s1 = seed * 1.51 + 0.9;
  const s2 = seed * 2.27 + 1.4;
  const s3 = seed * 0.93 + 2.7;

  // Deep gas-vent chimneys carved around the meteorite
  const vents = [
    { c: new THREE.Vector3(Math.sin(s1), Math.cos(s2), Math.sin(s3)).normalize(), rad: 0.42, depth: 0.28 },
    { c: new THREE.Vector3(-Math.cos(s2), Math.sin(s1), Math.cos(s3)).normalize(), rad: 0.36, depth: 0.25 },
    { c: new THREE.Vector3(Math.sin(s3 + 1.1), -Math.cos(s1), -Math.sin(s2)).normalize(), rad: 0.34, depth: 0.24 },
    { c: new THREE.Vector3(-Math.sin(s1 + 2.0), -Math.sin(s3), Math.cos(s2 + 0.7)).normalize(), rad: 0.31, depth: 0.22 },
  ];

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    dir.copy(v).normalize();
    const n1 = Math.sin(dir.x * 3.1 + s1) * Math.cos(dir.y * 2.7 + s2) * Math.sin(dir.z * 3.0 + s3);
    const fissure = Math.abs(Math.sin(dir.x * 6.4 - s2) * Math.cos(dir.y * 5.8 + s3));
    const ridge = (1 - fissure * 1.8) * 0.14;

    let r = 1.0 + n1 * 0.20 + ridge;
    let pitDepth = 0;
    for (let k = 0; k < vents.length; k++) {
      const vt = vents[k];
      const d = dir.distanceTo(vt.c);
      if (d < vt.rad) {
        const t = 1 - d / vt.rad;
        const bowl = t * t;
        r -= bowl * vt.depth;
        pitDepth = Math.max(pitDepth, bowl);
      } else if (d < vt.rad + 0.12) {
        const lip = 1 - Math.abs(d - (vt.rad + 0.05)) / 0.07;
        if (lip > 0) r += lip * vt.depth * 0.42;
      }
    }

    v.copy(dir).multiplyScalar(Math.max(0.56, r));
    v.x *= 1.08 + Math.sin(s1) * 0.12;
    v.y *= 0.88 + Math.cos(s2) * 0.09;
    v.z *= 1.04 + Math.sin(s3) * 0.11;
    pos.setXYZ(i, v.x, v.y, v.z);

    // Dramatic dark cavity AO shading for AAA+ 3D shadow contrast
    const shade = THREE.MathUtils.clamp(0.62 + (r - 0.75) * 0.65 - pitDepth * 0.42, 0.28, 1.15);
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade * 1.01;
    colors[i * 3 + 2] = shade * 1.04;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildGasMeteoriteSharedResources(
  registerTex: (t: THREE.Texture) => THREE.Texture
): GasMeteoriteSharedResources {
  const { albedoTex, bumpTex, emissiveTex } = createGasMeteoriteCrustTextures(registerTex);
  albedoTex.repeat.set(1.8, 1.8);
  bumpTex.repeat.set(1.8, 1.8);
  emissiveTex.repeat.set(1.8, 1.8);
  albedoTex.anisotropy = 8;

  const gasPuffTex = createBillowingGasCloudTexture(false, registerTex);
  const darkSootTex = createBillowingGasCloudTexture(true, registerTex);
  const flashTex = createGasFlashTexture(registerTex);

  // Immediately kick off photorealistic generated texture wrapping onto the shared canvases
  hydrateGasMeteoriteGeneratedTextures(albedoTex, bumpTex, emissiveTex, gasPuffTex, darkSootTex);

  const shellGeos = [0, 1, 2].map((k) => createPorousGasAsteroidGeometry(31 + k * 17));
  const shardGeo = new THREE.DodecahedronGeometry(0.21, 1);
  // Sculpt slightly jagged irregular rock shards for realistic blast debris silhouettes
  const sPos = shardGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < sPos.count; i++) {
    const sx = sPos.getX(i);
    const sy = sPos.getY(i);
    const sz = sPos.getZ(i);
    const n = 0.84 + 0.28 * Math.sin(sx * 19.3 + sy * 13.7 + sz * 17.1);
    sPos.setXYZ(i, sx * n * 1.18, sy * n * 0.78, sz * n * 1.04);
  }
  shardGeo.computeVertexNormals();

  const shardMat = new THREE.MeshPhysicalMaterial({
    color: 0xd8e2ec,
    map: albedoTex,
    bumpMap: bumpTex,
    bumpScale: 2.1,
    roughness: 0.62,
    metalness: 0.22,
    clearcoat: 0.16,
    clearcoatRoughness: 0.42,
    emissive: 0x3ef5e8,
    emissiveMap: emissiveTex,
    emissiveIntensity: 1.45,
  });

  return {
    shellGeos,
    albedoTex,
    bumpTex,
    emissiveTex,
    shardGeo,
    shardMat,
    gasPuffTex,
    darkSootTex,
    flashTex,
  };
}

export function createGasMeteoriteAssembly(
  shared: GasMeteoriteSharedResources,
  seedIdx: number,
  radius: number,
  scaleX: number,
  scaleY: number,
  scaleZ: number,
  phaseOffset: number,
  periodSec: number
): THREE.Group {
  const group = new THREE.Group();
  const rand = seededRand(seedIdx * 499 + 73);

  const shellMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6edf4,
    map: shared.albedoTex,
    bumpMap: shared.bumpTex,
    bumpScale: 2.85,
    roughness: 0.64,
    metalness: 0.20,
    clearcoat: 0.18,
    clearcoatRoughness: 0.40,
    emissive: 0x4ef8ec,
    emissiveMap: shared.emissiveTex,
    emissiveIntensity: 1.05,
    vertexColors: true,
  });

  const shellMesh = new THREE.Mesh(
    shared.shellGeos[seedIdx % shared.shellGeos.length],
    shellMat
  );
  shellMesh.scale.set(scaleX, scaleY, scaleZ);
  group.add(shellMesh);

  // Pressurized translucent gas halo venting off the meteorite fissures prior to explosion
  const ventHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: shared.gasPuffTex,
      color: 0x74faef,
      transparent: true,
      opacity: 0.24,
      rotation: rand() * Math.PI * 2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  ventHalo.scale.setScalar(radius * 2.2);
  group.add(ventHalo);

  // Brief pressurized detonation core flash
  const burstFlash = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: shared.flashTex,
      color: 0xe4fffd,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  burstFlash.visible = false;
  group.add(burstFlash);

  // 18 shadowed tumbling 3D photorealistic rocky fracture shards blasted radially outward on rupture
  const shards: GasMeteoriteRuntime['shards'] = [];
  for (let i = 0; i < 18; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const dir = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    ).normalize();
    const mesh = new THREE.Mesh(shared.shardGeo, shared.shardMat);
    mesh.visible = false;
    group.add(mesh);
    shards.push({
      mesh,
      dir,
      speed: radius * (1.8 + rand() * 2.6),
      spinX: (rand() - 0.5) * 10.5,
      spinY: (rand() - 0.5) * 10.5,
      spinZ: (rand() - 0.5) * 10.5,
      baseScale: radius * (0.38 + rand() * 0.68),
    });
  }

  // 16 photorealistic billowing volumetric gas & shadowed charcoal-ash clouds expanding dramatically into space!
  const plumes: GasMeteoriteRuntime['plumes'] = [];
  for (let i = 0; i < 16; i++) {
    const isDarkSmoke = i % 3 === 0;
    const isAdditiveCore = i % 4 === 1;
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const dir = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    ).normalize();
    const spriteMat = new THREE.SpriteMaterial({
      map: isDarkSmoke ? shared.darkSootTex : shared.gasPuffTex,
      color: isDarkSmoke ? 0xb4c6d4 : isAdditiveCore ? 0x9cfef4 : 0xe4fbfa,
      transparent: true,
      opacity: 0,
      rotation: rand() * Math.PI * 2,
      // NormalBlending preserves deep shadowed charcoal cloud folds alongside luminous cyan gas!
      blending: isAdditiveCore ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.visible = false;
    group.add(sprite);
    plumes.push({
      sprite,
      dir,
      speed: radius * (isAdditiveCore ? 0.95 + rand() * 1.25 : 1.35 + rand() * 1.95),
      maxScale: radius * (isDarkSmoke ? 2.85 + rand() * 1.45 : 2.55 + rand() * 1.4),
      baseOpacity: isDarkSmoke ? 0.86 : isAdditiveCore ? 0.68 : 0.92,
      delay: rand() * 0.13,
      isDarkSmoke,
    });
  }

  const runtime: GasMeteoriteRuntime = {
    shellMesh,
    shellMat,
    ventHalo,
    burstFlash,
    shards,
    plumes,
    phaseOffset,
    periodSec,
    baseScaleX: scaleX,
    baseScaleY: scaleY,
    baseScaleZ: scaleZ,
  };
  group.userData.gasMeteorite = runtime;
  return group;
}

const _gasCycleScratch: GasMeteoriteCycleState = {
  phase: 'pressurizing',
  pressure: 0,
  tremor: 0,
  burstProgress: 0,
  coreScale: 1,
  glowIntensity: 0.25,
};

export function updateGasMeteoriteAssembly(
  runtime: GasMeteoriteRuntime,
  nowSec: number
): void {
  const st = evaluateGasMeteoriteCycle(
    nowSec,
    runtime.phaseOffset,
    runtime.periodSec,
    _gasCycleScratch
  );

  const showShell = st.coreScale > 0.025;
  runtime.shellMesh.visible = showShell;
  if (showShell) {
    const jitter =
      st.tremor > 0.01
        ? 1 + Math.sin(nowSec * 46.0 + runtime.phaseOffset) * 0.032 * st.tremor
        : 1;
    const s = st.coreScale * jitter;
    runtime.shellMesh.scale.set(
      runtime.baseScaleX * s,
      runtime.baseScaleY * s,
      runtime.baseScaleZ * s
    );
    // Pressurized gas fissures ramp smoothly from muted teal up to incandescent cyan-white right before rupture!
    runtime.shellMat.emissiveIntensity = 0.42 + st.glowIntensity * 3.45;
  }

  // Venting halo swells and brightens right before pressure rupture
  if (st.phase === 'pressurizing') {
    runtime.ventHalo.visible = true;
    const hMat = runtime.ventHalo.material as THREE.SpriteMaterial;
    hMat.opacity = 0.14 + st.pressure * 0.48;
    const avgR = (runtime.baseScaleX + runtime.baseScaleY + runtime.baseScaleZ) / 3;
    const hs = avgR * (1.95 + st.pressure * 1.15);
    runtime.ventHalo.scale.set(hs, hs, 1);
  } else {
    runtime.ventHalo.visible = false;
  }

  // Violent pressure rupture: brief core flash + expanding shadowed rock fragments + billowing gas clouds!
  const isBursting = st.phase === 'bursting';
  if (isBursting) {
    const b = st.burstProgress;
    const avgR = (runtime.baseScaleX + runtime.baseScaleY + runtime.baseScaleZ) / 3;

    // 1. Brief pressurized detonation core flash
    if (b < 0.28) {
      const f = b / 0.28;
      runtime.burstFlash.visible = true;
      const fs = avgR * (1.4 + f * 3.8);
      runtime.burstFlash.scale.set(fs, fs, 1);
      (runtime.burstFlash.material as THREE.SpriteMaterial).opacity = (1 - f) * (1 - f) * 0.92;
    } else {
      runtime.burstFlash.visible = false;
    }

    // 2. Shadowed 3D rock shards blasted radially outward with aerodynamic drag & fast 3-axis tumble
    const dragDist = 1 - Math.pow(1 - b, 2.15);
    const shardScaleFade = b > 0.65 ? Math.max(0.01, 1 - (b - 0.65) / 0.35) : 1;
    for (let i = 0; i < runtime.shards.length; i++) {
      const sh = runtime.shards[i];
      sh.mesh.visible = shardScaleFade > 0.02;
      const dist = sh.speed * dragDist;
      sh.mesh.position.set(sh.dir.x * dist, sh.dir.y * dist, sh.dir.z * dist);
      sh.mesh.rotation.set(
        b * sh.spinX,
        b * sh.spinY,
        b * sh.spinZ
      );
      sh.mesh.scale.setScalar(sh.baseScale * shardScaleFade);
    }

    // 3. Expanding volumetric gas & shadowed soot plumes
    for (let i = 0; i < runtime.plumes.length; i++) {
      const pl = runtime.plumes[i];
      const pb = THREE.MathUtils.clamp((b - pl.delay) / Math.max(0.15, 1 - pl.delay), 0, 1);
      if (pb <= 0.01 || pb >= 0.99) {
        pl.sprite.visible = false;
        continue;
      }
      pl.sprite.visible = true;
      const travel = 1 - Math.pow(1 - pb, 1.85);
      const dist = pl.speed * travel;
      pl.sprite.position.set(pl.dir.x * dist, pl.dir.y * dist, pl.dir.z * dist);
      const puffScale = pl.maxScale * (0.28 + travel * 0.92);
      pl.sprite.scale.set(puffScale, puffScale, 1);
      const fadeIn = Math.min(1, pb * 6.5);
      const fadeOut = Math.pow(1 - pb, 1.55);
      (pl.sprite.material as THREE.SpriteMaterial).opacity =
        pl.baseOpacity * fadeIn * fadeOut;
    }
  } else {
    runtime.burstFlash.visible = false;
    for (let i = 0; i < runtime.shards.length; i++) {
      runtime.shards[i].mesh.visible = false;
    }
    for (let i = 0; i < runtime.plumes.length; i++) {
      runtime.plumes[i].sprite.visible = false;
    }
  }
}

// ============================================================================
// 4. MAP 4 WHITE/SILVER-GRAY LUNAR CRATER METEORITES + METALLIC BLACK METEORITES
// ============================================================================

export function createLunarCraterAsteroidGeometry(seed: number): THREE.BufferGeometry {
  // High-detail geodesic base for crisp circular concave lunar craters & raised ejecta rims
  const geo = new THREE.IcosahedronGeometry(1, 4);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const v = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const rand = seededRand(seed * 733 + 19);

  // 14 well-distributed circular concave lunar impact craters (large basins + crisp medium holes + small pits)
  const craters: Array<{ center: THREE.Vector3; rad: number; depth: number; rimHeight: number }> = [];
  for (let c = 0; c < 14; c++) {
    // Fibonacci-like distribution with deterministic jitter so craters cover every side cleanly
    const y = 1 - ((c + 0.5) / 14) * 2;
    const ringR = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = c * 2.39996 + seed * 1.17 + (rand() - 0.5) * 0.45;
    const center = new THREE.Vector3(Math.cos(theta) * ringR, y, Math.sin(theta) * ringR).normalize();
    const isLarge = c < 4;
    const isMed = c >= 4 && c < 10;
    const rad = isLarge ? 0.34 + rand() * 0.12 : isMed ? 0.21 + rand() * 0.09 : 0.13 + rand() * 0.06;
    const depth = isLarge ? 0.25 : isMed ? 0.20 : 0.14;
    craters.push({ center, rad, depth, rimHeight: depth * 0.42 });
  }

  const s1 = seed * 1.19 + 0.5;
  const s2 = seed * 2.07 + 1.3;
  const s3 = seed * 0.87 + 2.4;
  const stretchX = 1.10 + Math.sin(s1) * 0.11;
  const stretchY = 0.85 + Math.cos(s2) * 0.08;
  const stretchZ = 1.02 + Math.sin(s3) * 0.10;

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    dir.copy(v).normalize();

    const broad = Math.sin(dir.x * 2.3 + s1) * Math.cos(dir.y * 2.2 + s2) * Math.sin(dir.z * 2.5 + s3) * 0.14;
    const grit = Math.sin(dir.x * 9.5 - s2) * Math.sin(dir.y * 8.9 + s3) * Math.cos(dir.z * 9.2 + s1) * 0.032;

    let r = 1.0 + broad + grit;
    let craterBowlShadow = 0;
    let craterRimBright = 0;

    for (let c = 0; c < craters.length; c++) {
      const cr = craters[c];
      const d = dir.distanceTo(cr.center);
      if (d < cr.rad) {
        const u = d / cr.rad; // 0 at center, 1 at rim edge
        // Authentic flat-bottomed/steep-walled bowl profile for unmistakably readable lunar crater holes!
        const bowl = Math.pow(Math.max(0, 1 - u * u), 1.35);
        r -= bowl * cr.depth;
        craterBowlShadow = Math.max(craterBowlShadow, bowl);
      } else if (d < cr.rad + 0.10) {
        const rimT = 1 - Math.abs(d - (cr.rad + 0.035)) / 0.065;
        if (rimT > 0) {
          r += rimT * cr.rimHeight;
          craterRimBright = Math.max(craterRimBright, rimT);
        }
      }
    }

    v.copy(dir).multiplyScalar(Math.max(0.56, r));
    v.x *= stretchX;
    v.y *= stretchY;
    v.z *= stretchZ;
    pos.setXYZ(i, v.x, v.y, v.z);

    // Subtle sculptural shading that pairs cleanly with the photorealistic lunar crater wrap texture
    const shade = THREE.MathUtils.clamp(
      0.92 + (r - 0.88) * 0.28 - craterBowlShadow * 0.36 + craterRimBright * 0.14,
      0.46,
      1.08
    );
    colors[i * 3] = shade;
    colors[i * 3 + 1] = shade;
    colors[i * 3 + 2] = Math.min(1.10, shade * 1.01);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

const OBSIDIAN_METEORITE_ROCK_URL = '/assets/images/obsidian_meteorite_rock_1798454312957.jpg';
const LUNAR_CRATER_METEORITE_URL = '/assets/images/lunar_crater_meteorite_1798454313262.jpg';

let cachedObsidianImg: HTMLImageElement | null = null;
let cachedLunarImg: HTMLImageElement | null = null;

function applyPhotoToRockCanvases(
  img: HTMLImageElement,
  albedoTex: THREE.CanvasTexture,
  bumpTex: THREE.CanvasTexture,
  roughnessTex: THREE.CanvasTexture,
  mode: 'obsidian' | 'lunar'
): void {
  const albedoC = albedoTex.image as HTMLCanvasElement;
  const bumpC = bumpTex.image as HTMLCanvasElement;
  const roughC = roughnessTex.image as HTMLCanvasElement;
  const w = albedoC.width;
  const h = albedoC.height;

  const aCtx = albedoC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  if (!aCtx || !bCtx || !rCtx) return;

  aCtx.clearRect(0, 0, w, h);
  aCtx.drawImage(img, 0, 0, w, h);

  const srcData = aCtx.getImageData(0, 0, w, h);
  const bumpData = bCtx.createImageData(w, h);
  const roughData = rCtx.createImageData(w, h);
  const s = srcData.data;
  const b = bumpData.data;
  const rOut = roughData.data;

  for (let i = 0; i < s.length; i += 4) {
    const luma = s[i] * 0.299 + s[i + 1] * 0.587 + s[i + 2] * 0.114;

    if (mode === 'obsidian') {
      // High-contrast dark volcanic stone relief: pits & cracks drop deep, mineral ridges stay crisp
      const norm = THREE.MathUtils.clamp((luma - 18) / 115, 0, 1);
      const bumpVal = Math.round(THREE.MathUtils.clamp(Math.pow(norm, 0.88) * 255, 6, 255));
      b[i] = bumpVal;
      b[i + 1] = bumpVal;
      b[i + 2] = bumpVal;
      b[i + 3] = 255;

      // Raw dry volcanic basalt roughness: crevices & porous rock stay 0.90..0.98 matte, tiny bright mineral grains ~0.68 (ZERO plastic sheen!)
      const roughVal = Math.round(THREE.MathUtils.clamp(248 - norm * 62, 174, 250));
      rOut[i] = roughVal;
      rOut[i + 1] = roughVal;
      rOut[i + 2] = roughVal;
      rOut[i + 3] = 255;
    } else {
      // NASA lunar crater relief: dark shadowed crater bowls recess deeply, bright powdery rims rise cleanly
      const norm = THREE.MathUtils.clamp((luma - 24) / 215, 0, 1);
      const bumpVal = Math.round(THREE.MathUtils.clamp(Math.pow(norm, 1.08) * 255, 4, 255));
      b[i] = bumpVal;
      b[i + 1] = bumpVal;
      b[i + 2] = bumpVal;
      b[i + 3] = 255;

      // Authentic dusty chalky lunar regolith roughness: uniformly dry matte stone (0.88..0.99)
      const roughVal = Math.round(THREE.MathUtils.clamp(252 - norm * 24, 224, 254));
      rOut[i] = roughVal;
      rOut[i + 1] = roughVal;
      rOut[i + 2] = roughVal;
      rOut[i + 3] = 255;
    }
  }

  bCtx.putImageData(bumpData, 0, 0);
  rCtx.putImageData(roughData, 0, 0);
  albedoTex.needsUpdate = true;
  bumpTex.needsUpdate = true;
  roughnessTex.needsUpdate = true;
}

export function createObsidianMeteoriteTextures(
  registerTex: (t: THREE.Texture) => THREE.Texture
): {
  albedoTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
  roughnessTex: THREE.CanvasTexture;
} {
  const size = 512;
  const aC = document.createElement('canvas');
  const bC = document.createElement('canvas');
  const rC = document.createElement('canvas');
  aC.width = aC.height = size;
  bC.width = bC.height = size;
  rC.width = rC.height = size;
  const aCtx = aC.getContext('2d')!;
  const bCtx = bC.getContext('2d')!;
  const rCtx = rC.getContext('2d')!;
  const rand = seededRand(20287);

  // Instant matte volcanic basalt fallback before generated photograph finishes decoding
  aCtx.fillStyle = '#25272b';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#787878';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#e8e8e8';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 620; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 3 + rand() * 20;
    const l = Math.round(24 + rand() * 44);
    aCtx.fillStyle = `rgba(${l}, ${l + 1}, ${l + 3}, ${0.28 + rand() * 0.32})`;
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();

    const bl = Math.round(52 + rand() * 145);
    bCtx.fillStyle = `rgba(${bl}, ${bl}, ${bl}, 0.28)`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  const wrapTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    return registerTex(tex) as THREE.CanvasTexture;
  };

  const albedoTex = wrapTex(aC, true);
  const bumpTex = wrapTex(bC, false);
  const roughnessTex = wrapTex(rC, false);

  if (typeof Image !== 'undefined') {
    if (cachedObsidianImg && cachedObsidianImg.complete && cachedObsidianImg.naturalWidth > 0) {
      applyPhotoToRockCanvases(cachedObsidianImg, albedoTex, bumpTex, roughnessTex, 'obsidian');
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedObsidianImg = img;
        applyPhotoToRockCanvases(img, albedoTex, bumpTex, roughnessTex, 'obsidian');
      };
      img.src = OBSIDIAN_METEORITE_ROCK_URL;
    }
  }

  return { albedoTex, bumpTex, roughnessTex };
}

export function createLunarCraterTextures(
  registerTex: (t: THREE.Texture) => THREE.Texture
): {
  albedoTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
  roughnessTex: THREE.CanvasTexture;
} {
  const size = 512;
  const aC = document.createElement('canvas');
  const bC = document.createElement('canvas');
  const rC = document.createElement('canvas');
  aC.width = aC.height = size;
  bC.width = bC.height = size;
  rC.width = rC.height = size;
  const aCtx = aC.getContext('2d')!;
  const bCtx = bC.getContext('2d')!;
  const rCtx = rC.getContext('2d')!;
  const rand = seededRand(40489);

  // Instant powdery lunar regolith fallback before NASA-grade generated lunar crater photo hydrates
  aCtx.fillStyle = '#c8cdd4';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#f0f0f0';
  rCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 24;
    const l = Math.round(168 + rand() * 58);
    aCtx.fillStyle = `rgba(${l}, ${l + 1}, ${Math.min(255, l + 4)}, ${0.20 + rand() * 0.22})`;
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();

    const bl = Math.round(98 + rand() * 90);
    bCtx.fillStyle = `rgba(${bl}, ${bl}, ${bl}, 0.24)`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  for (let i = 0; i < 48; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = i < 10 ? 18 + rand() * 22 : i < 28 ? 9 + rand() * 11 : 4 + rand() * 6;
    const rimGrad = aCtx.createRadialGradient(x, y, r * 0.55, x, y, r * 1.42);
    rimGrad.addColorStop(0, 'rgba(72, 76, 84, 0.78)');
    rimGrad.addColorStop(0.55, 'rgba(112, 118, 128, 0.65)');
    rimGrad.addColorStop(0.78, 'rgba(236, 238, 242, 0.88)');
    rimGrad.addColorStop(1, 'rgba(200, 205, 212, 0)');
    aCtx.fillStyle = rimGrad;
    aCtx.beginPath();
    aCtx.arc(x, y, r * 1.42, 0, Math.PI * 2);
    aCtx.fill();

    const bGrad = bCtx.createRadialGradient(x, y, r * 0.1, x, y, r * 1.3);
    bGrad.addColorStop(0, 'rgba(18, 18, 18, 0.92)');
    bGrad.addColorStop(0.62, 'rgba(44, 44, 44, 0.82)');
    bGrad.addColorStop(0.82, 'rgba(242, 242, 242, 0.9)');
    bGrad.addColorStop(1, 'rgba(144, 144, 144, 0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 1.3, 0, Math.PI * 2);
    bCtx.fill();
  }

  const wrapTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    return registerTex(tex) as THREE.CanvasTexture;
  };

  const albedoTex = wrapTex(aC, true);
  const bumpTex = wrapTex(bC, false);
  const roughnessTex = wrapTex(rC, false);

  if (typeof Image !== 'undefined') {
    if (cachedLunarImg && cachedLunarImg.complete && cachedLunarImg.naturalWidth > 0) {
      applyPhotoToRockCanvases(cachedLunarImg, albedoTex, bumpTex, roughnessTex, 'lunar');
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedLunarImg = img;
        applyPhotoToRockCanvases(img, albedoTex, bumpTex, roughnessTex, 'lunar');
      };
      img.src = LUNAR_CRATER_METEORITE_URL;
    }
  }

  return { albedoTex, bumpTex, roughnessTex };
}

// ============================================================================
// 5. MAP 4 HYPER-REALISTIC REAL MOON SHADER (NASA LRO PHOTO, AIRLESS, ZERO BLUE)
// ============================================================================

export const MOON_REALISTIC_PHOTO_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayTex;
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    vec3 rawAlbedo = texture2D(uDayTex, vUv).rgb;
    float lum = dot(rawAlbedo, vec3(0.299, 0.587, 0.114));

    // Crisp multi-scale NASA crater & highland topographic micro-relief from equirectangular photo
    vec2 eps1 = vec2(1.0 / 2048.0, 1.0 / 1024.0);
    vec2 eps2 = vec2(2.6 / 2048.0, 2.6 / 1024.0);
    float lx1 = dot(texture2D(uDayTex, vec2(fract(vUv.x + eps1.x), vUv.y)).rgb, vec3(0.299, 0.587, 0.114));
    float ly1 = dot(texture2D(uDayTex, vec2(vUv.x, clamp(vUv.y + eps1.y, 0.001, 0.999))).rgb, vec3(0.299, 0.587, 0.114));
    float lx2 = dot(texture2D(uDayTex, vec2(fract(vUv.x + eps2.x), vUv.y)).rgb, vec3(0.299, 0.587, 0.114));
    float ly2 = dot(texture2D(uDayTex, vec2(vUv.x, clamp(vUv.y + eps2.y, 0.001, 0.999))).rgb, vec3(0.299, 0.587, 0.114));

    float gx = (lum - lx1) * 18.0 + (lum - lx2) * 10.5;
    float gy = (lum - ly1) * 18.0 + (lum - ly2) * 10.5;
    vec3 upRef = abs(N.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tangentX = normalize(cross(upRef, N));
    vec3 tangentY = normalize(cross(N, tangentX));
    vec3 Nsurf = normalize(N + (tangentX * gx + tangentY * gy) * 0.42);

    // Authentic airless Lommel-Seeliger + crisp terminator lunar regolith lighting (ZERO atmosphere/blue wash!)
    float ndlSmooth = dot(N, L);
    float ndl = max(dot(Nsurf, L), 0.0);
    float ndv = max(dot(N, V), 0.05);
    float lommel = ndl / (ndl + ndv * 0.62 + 0.001);
    float terminatorMask = smoothstep(-0.08, 0.24, ndlSmooth);
    float rakingContrast = mix(0.68, 1.24, clamp(ndl * 1.15, 0.0, 1.0));
    float earthshine = 0.032; // faint dark-side visibility in space
    float lightAmt = earthshine + lommel * rakingContrast * terminatorMask * 1.38;

    // Pure realistic lunar regolith color grading: charcoal basalt maria + powdery silver-ivory highlands
    float mariaMask = smoothstep(0.56, 0.26, lum);
    vec3 highlandCol = vec3(0.86, 0.85, 0.83) * (0.65 + lum * 0.62);
    vec3 mariaCol = vec3(0.32, 0.33, 0.35) * (0.58 + lum * 0.72);
    vec3 lunarAlbedo = mix(highlandCol, mariaCol, mariaMask);

    vec3 col = lunarAlbedo * lightAmt;
    // Filmic roll-off so sunlit crater rims look crisply photographic without clipping white
    col = col / (col + vec3(0.92));
    col = pow(max(col, vec3(0.0)), vec3(0.96)) * 1.04;
    gl_FragColor = vec4(col, 1.0);
  }
`;

// ============================================================================
// 6. MAP 5 PURE ANIMATED LIQUID OCEAN WATER PLANET SHADERS (ZERO LAND!)
// ============================================================================

export const OCEAN_WATER_PLANET_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayTex;
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  float oHash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }
  float oNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = oHash(i);
    float b = oHash(i + vec2(1.0, 0.0));
    float c = oHash(i + vec2(0.0, 1.0));
    float d = oHash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  // Smooth non-mirrored ocean sampling inside the clean photographic ocean disk (zero black borders, zero mirror seam!)
  vec2 diskOceanUv(vec3 p, float scale) {
    vec2 q = p.xy * scale;
    // Clamp strictly inside the lush sapphire ocean & cyclone disk using smooth wrap fade
    vec2 d = clamp(q, vec2(-0.31), vec2(0.31));
    return vec2(0.50, 0.50) + d;
  }

  vec3 sampleOceanSeamless(sampler2D tex, vec3 pDir) {
    // Blend 3 orthogonally oriented non-mirrored spherical projections so cyclones never mirror!
    vec3 w = pow(abs(pDir), vec3(4.0));
    w /= max(0.0001, w.x + w.y + w.z);
    vec3 cZ = texture2D(tex, vec2(0.50, 0.50) + pDir.xy * vec2(0.31, 0.36)).rgb;
    vec3 cX = texture2D(tex, vec2(0.50, 0.50) + vec2(pDir.z, -pDir.y) * vec2(0.31, 0.36)).rgb;
    vec3 cY = texture2D(tex, vec2(0.50, 0.50) + vec2(-pDir.x, pDir.z) * vec2(0.31, 0.36)).rgb;
    return cX * w.x + cY * w.y + cZ * w.z;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    // Slow majestic planetary rotation
    float spin = uTime * 0.0045;
    float cs = cos(spin);
    float sn = sin(spin);
    vec3 pDir = normalize(vec3(N.x * cs - N.z * sn, N.y, N.x * sn + N.z * cs));

    // Sample photorealistic sapphire ocean + swirling white cyclone clouds (zero symmetry seams!)
    vec3 photoCol = sampleOceanSeamless(uDayTex, pDir);
    // Subtle secondary drifted cloud layer rotated slightly for real 3D atmospheric depth
    float cSpin = uTime * 0.011 + 0.92;
    float cc = cos(cSpin);
    float sc = sin(cSpin);
    vec3 cDir = normalize(vec3(N.x * cc - N.z * sc, N.y * 0.94 + N.x * 0.14, N.x * sc + N.z * cc));
    vec3 cloudSample = sampleOceanSeamless(uDayTex, cDir);
    float cLuma = dot(cloudSample, vec3(0.299, 0.587, 0.114));
    float upperCloudMask = smoothstep(0.54, 0.84, cLuma) * 0.44;

    // Extract ocean vs cloud mask so solar glint gleams ONLY on liquid water, never harshly on clouds
    float pLuma = dot(photoCol, vec3(0.299, 0.587, 0.114));
    float cloudMask = clamp(smoothstep(0.48, 0.78, pLuma) + upperCloudMask, 0.0, 1.0);
    float waterMask = 1.0 - cloudMask;

    // Subtle animated fine ripple normal ONLY over liquid ocean areas
    vec3 upRef = abs(N.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tangentX = normalize(cross(upRef, N));
    vec3 tangentY = normalize(cross(N, tangentX));
    float rT = uTime * 0.45;
    float wA = oNoise(pDir.xz * 26.0 + vec2(rT, -rT * 0.7));
    float wB = oNoise(pDir.xy * 34.0 + vec2(-rT * 0.8, rT * 0.5));
    vec3 Nwater = normalize(N + (tangentX * (wA - 0.5) + tangentY * (wB - 0.5)) * 0.14 * waterMask);

    // Rich bright orbital water color grading paired with crisp sunlit pearl-white cyclones
    vec3 waterRich = mix(vec3(0.018, 0.115, 0.34), photoCol * vec3(0.95, 1.18, 1.32), 0.90);
    vec3 baseCol = mix(waterRich, mix(photoCol, vec3(0.96, 0.99, 1.0), 0.48), cloudMask * 0.90);
    baseCol = mix(baseCol, vec3(0.97, 0.99, 1.0), upperCloudMask * 0.62);

    float ndl = dot(Nwater, L);
    float ndlSmooth = dot(N, L);
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float sunWrap = smoothstep(-0.34, 0.74, ndl);
    float diffuse = mix(0.22, 1.24, sunWrap);
    vec3 col = baseCol * diffuse;

    // Smooth silky solar ocean specular reflection exclusively on open water
    vec3 H = normalize(L + V);
    float ndh = max(dot(Nwater, H), 0.0);
    float glint = (pow(ndh, 64.0) * 0.58 + pow(ndh, 18.0) * 0.16) * waterMask * smoothstep(-0.08, 0.45, ndlSmooth);
    col += vec3(0.82, 0.95, 1.0) * glint;

    // Natural thin ISS-style blue Rayleigh atmospheric scattering limb
    float horizonHaze = pow(1.0 - ndv, 3.2);
    float outerRim = pow(1.0 - ndv, 5.4);
    float sunRimWeight = 0.24 + 0.76 * smoothstep(-0.28, 0.56, ndlSmooth);
    vec3 skyCol = mix(vec3(0.10, 0.44, 0.84), vec3(0.56, 0.88, 1.0), outerRim);
    col = mix(col, skyCol, clamp((horizonHaze * 0.24 + outerRim * 0.44) * sunRimWeight, 0.0, 0.65));

    col = col / (col + vec3(0.98));
    col = pow(max(col, vec3(0.0)), vec3(0.96)) * 1.05;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const OCEAN_ATMO_OUTER_FRAGMENT = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;
  void main() {
    float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
    float falloff = pow(clamp(ndv * 2.02, 0.0, 1.0), 6.2);
    float edgeTaper = smoothstep(0.0, 0.18, ndv);
    float sunSoft = 0.18 + 0.82 * smoothstep(-0.30, 0.62, dot(normalize(vWorldNormal), normalize(uSunDir)));
    vec3 col = mix(vec3(0.08, 0.46, 0.88), vec3(0.52, 0.90, 1.0), clamp(falloff * 1.45, 0.0, 1.0));
    float alpha = clamp(falloff * edgeTaper * sunSoft * 0.36, 0.0, 0.40);
    if (alpha < 0.003) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

// ============================================================================
// 7. MAP 4 METALLIC SILVER-GRAPHITE IRON-NICKEL METEORITE TEXTURES
// ============================================================================

const GRAPHITE_METAL_METEORITE_URL = '/assets/images/graphite_metal_meteorite_1798502288458.jpg';
let cachedGraphiteMetalImg: HTMLImageElement | null = null;

function applyGraphitePhotoToCanvases(
  img: HTMLImageElement,
  albedoTex: THREE.CanvasTexture,
  bumpTex: THREE.CanvasTexture,
  roughnessTex: THREE.CanvasTexture,
  metalnessTex: THREE.CanvasTexture
): void {
  const albedoC = albedoTex.image as HTMLCanvasElement;
  const bumpC = bumpTex.image as HTMLCanvasElement;
  const roughC = roughnessTex.image as HTMLCanvasElement;
  const metalC = metalnessTex.image as HTMLCanvasElement;
  const w = albedoC.width;
  const h = albedoC.height;

  const aCtx = albedoC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const mCtx = metalC.getContext('2d');
  if (!aCtx || !bCtx || !rCtx || !mCtx) return;

  aCtx.clearRect(0, 0, w, h);
  aCtx.drawImage(img, 0, 0, w, h);

  const srcData = aCtx.getImageData(0, 0, w, h);
  const bumpData = bCtx.createImageData(w, h);
  const roughData = rCtx.createImageData(w, h);
  const metalData = mCtx.createImageData(w, h);
  const s = srcData.data;
  const b = bumpData.data;
  const rOut = roughData.data;
  const mOut = metalData.data;

  for (let i = 0; i < s.length; i += 4) {
    const luma = s[i] * 0.299 + s[i + 1] * 0.587 + s[i + 2] * 0.114;
    const norm = THREE.MathUtils.clamp((luma - 18) / 185, 0, 1);

    // Subtle cool gunmetal-silver steel grading so dark iron meteorites read unmistakably as forged graphite metal!
    const steel = THREE.MathUtils.clamp(luma * 1.14 + 14, 24, 244);
    s[i] = Math.round(steel * 0.94);
    s[i + 1] = Math.round(steel * 0.98);
    s[i + 2] = Math.min(255, Math.round(steel * 1.05));

    // Deep hammered regmaglypt dents + proud gleaming metallic ridges
    const bumpVal = Math.round(THREE.MathUtils.clamp(Math.pow(norm, 0.92) * 255, 6, 255));
    b[i] = bumpVal;
    b[i + 1] = bumpVal;
    b[i + 2] = bumpVal;
    b[i + 3] = 255;

    // Forged metallic roughness: polished iron-nickel ridges gleam (0.24..0.44), deep oxidized pits stay rougher (0.70..0.82)
    const roughVal = Math.round(THREE.MathUtils.clamp(210 - norm * 145, 60, 214));
    rOut[i] = roughVal;
    rOut[i + 1] = roughVal;
    rOut[i + 2] = roughVal;
    rOut[i + 3] = 255;

    // High authentic metalness across metallic alloy facets (0.78..0.96), slightly lower inside charred pits (0.58)
    const metalVal = Math.round(THREE.MathUtils.clamp(152 + norm * 96, 148, 248));
    mOut[i] = metalVal;
    mOut[i + 1] = metalVal;
    mOut[i + 2] = metalVal;
    mOut[i + 3] = 255;
  }

  aCtx.putImageData(srcData, 0, 0);
  bCtx.putImageData(bumpData, 0, 0);
  rCtx.putImageData(roughData, 0, 0);
  mCtx.putImageData(metalData, 0, 0);
  albedoTex.needsUpdate = true;
  bumpTex.needsUpdate = true;
  roughnessTex.needsUpdate = true;
  metalnessTex.needsUpdate = true;
}

export function createGraphiteMetalMeteoriteTextures(
  registerTex: (t: THREE.Texture) => THREE.Texture
): {
  albedoTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
  roughnessTex: THREE.CanvasTexture;
  metalnessTex: THREE.CanvasTexture;
} {
  const size = 512;
  const aC = document.createElement('canvas');
  const bC = document.createElement('canvas');
  const rC = document.createElement('canvas');
  const mC = document.createElement('canvas');
  aC.width = aC.height = size;
  bC.width = bC.height = size;
  rC.width = rC.height = size;
  mC.width = mC.height = size;
  const aCtx = aC.getContext('2d')!;
  const bCtx = bC.getContext('2d')!;
  const rCtx = rC.getContext('2d')!;
  const mCtx = mC.getContext('2d')!;
  const rand = seededRand(44813);

  // Instant gunmetal-graphite hammered iron fallback before photo decodes
  aCtx.fillStyle = '#4e5662';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#8a8a8a';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#5c5c5c';
  rCtx.fillRect(0, 0, size, size);
  mCtx.fillStyle = '#e0e0e0';
  mCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 480; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 4 + rand() * 22;
    const l = Math.round(52 + rand() * 112);
    aCtx.fillStyle = `rgba(${Math.round(l * 0.94)}, ${Math.round(l * 0.98)}, ${Math.min(255, Math.round(l * 1.06))}, ${0.26 + rand() * 0.3})`;
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();

    const bl = Math.round(40 + rand() * 185);
    bCtx.fillStyle = `rgba(${bl}, ${bl}, ${bl}, 0.30)`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  const wrapTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    return registerTex(tex) as THREE.CanvasTexture;
  };

  const albedoTex = wrapTex(aC, true);
  const bumpTex = wrapTex(bC, false);
  const roughnessTex = wrapTex(rC, false);
  const metalnessTex = wrapTex(mC, false);

  if (typeof Image !== 'undefined') {
    if (cachedGraphiteMetalImg && cachedGraphiteMetalImg.complete && cachedGraphiteMetalImg.naturalWidth > 0) {
      applyGraphitePhotoToCanvases(cachedGraphiteMetalImg, albedoTex, bumpTex, roughnessTex, metalnessTex);
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedGraphiteMetalImg = img;
        applyGraphitePhotoToCanvases(img, albedoTex, bumpTex, roughnessTex, metalnessTex);
      };
      img.src = GRAPHITE_METAL_METEORITE_URL;
    }
  }

  return { albedoTex, bumpTex, roughnessTex, metalnessTex };
}

// ============================================================================
// 8. MAP 5 WET BIOLUMINESCENT OCEAN-REEF METEORITES + VOLUMETRIC 3D CLOUDS
// ============================================================================

const OCEAN_REEF_METEORITE_URL = '/assets/images/ocean_reef_meteorite_1798502289227.jpg';
const MAP5_VOLUMETRIC_CLOUD_URL = '/assets/images/map5_cumulus_cloud_hd_1798509763873.jpg';

let cachedOceanReefImg: HTMLImageElement | null = null;
let cachedMap5CloudImg: HTMLImageElement | null = null;

function applyOceanReefPhotoToCanvases(
  img: HTMLImageElement,
  albedoTex: THREE.CanvasTexture,
  bumpTex: THREE.CanvasTexture,
  roughnessTex: THREE.CanvasTexture,
  emissiveTex: THREE.CanvasTexture
): void {
  const albedoC = albedoTex.image as HTMLCanvasElement;
  const bumpC = bumpTex.image as HTMLCanvasElement;
  const roughC = roughnessTex.image as HTMLCanvasElement;
  const emisC = emissiveTex.image as HTMLCanvasElement;
  const w = albedoC.width;
  const h = albedoC.height;

  const aCtx = albedoC.getContext('2d');
  const bCtx = bumpC.getContext('2d');
  const rCtx = roughC.getContext('2d');
  const eCtx = emisC.getContext('2d');
  if (!aCtx || !bCtx || !rCtx || !eCtx) return;

  aCtx.clearRect(0, 0, w, h);
  aCtx.drawImage(img, 0, 0, w, h);

  const srcData = aCtx.getImageData(0, 0, w, h);
  const bumpData = bCtx.createImageData(w, h);
  const roughData = rCtx.createImageData(w, h);
  const emisData = eCtx.createImageData(w, h);
  const s = srcData.data;
  const b = bumpData.data;
  const rOut = roughData.data;
  const eOut = emisData.data;

  for (let i = 0; i < s.length; i += 4) {
    const r = s[i];
    const g = s[i + 1];
    const bl = s[i + 2];
    const luma = r * 0.299 + g * 0.587 + bl * 0.114;

    // Detect subtle mineral fissures in the wet dark oceanic basalt rock & remap glow to REDDISH!
    const aquaSignal = Math.max(0, (g * 0.58 + bl * 0.62) - r * 1.12);
    const veinMask = THREE.MathUtils.clamp((aquaSignal - 14) / 76, 0, 1);
    const veinGlow = veinMask * veinMask;

    // Tint the turquoise vein albedo itself to deep charred crimson-rust so zero cyan tint remains
    if (veinMask > 0.02) {
      const targetR = Math.min(255, r * 1.05 + veinGlow * 185);
      const targetG = g * (1 - veinMask * 0.78) + veinGlow * 38;
      const targetB = bl * (1 - veinMask * 0.84) + veinGlow * 22;
      s[i] = Math.round(THREE.MathUtils.clamp(targetR, 0, 255));
      s[i + 1] = Math.round(THREE.MathUtils.clamp(targetG, 0, 255));
      s[i + 2] = Math.round(THREE.MathUtils.clamp(targetB, 0, 255));
    }

    const bumpVal = Math.round(
      THREE.MathUtils.clamp((luma * (1 - veinMask * 0.65)) * 1.35, 8, 255)
    );
    b[i] = bumpVal;
    b[i + 1] = bumpVal;
    b[i + 2] = bumpVal;
    b[i + 3] = 255;

    // Wet damp oceanic rock roughness (0.38..0.78) — authentic wet mineral sheen without looking plastic
    const norm = THREE.MathUtils.clamp((luma - 16) / 145, 0, 1);
    const roughVal = Math.round(THREE.MathUtils.clamp(202 - norm * 96, 98, 206));
    rOut[i] = roughVal;
    rOut[i + 1] = roughVal;
    rOut[i + 2] = roughVal;
    rOut[i + 3] = 255;

    // Emissive strictly warm reddish-crimson glow inside the basalt fissures (ZERO turquoise!)
    const peakVein = Math.max(g, bl) * veinGlow;
    eOut[i] = Math.round(Math.min(255, peakVein * 1.48));
    eOut[i + 1] = Math.round(Math.min(255, peakVein * 0.28));
    eOut[i + 2] = Math.round(Math.min(255, peakVein * 0.14));
    eOut[i + 3] = 255;
  }

  aCtx.putImageData(srcData, 0, 0);
  bCtx.putImageData(bumpData, 0, 0);
  rCtx.putImageData(roughData, 0, 0);
  eCtx.putImageData(emisData, 0, 0);
  albedoTex.needsUpdate = true;
  bumpTex.needsUpdate = true;
  roughnessTex.needsUpdate = true;
  emissiveTex.needsUpdate = true;
}

export function createOceanReefMeteoriteTextures(
  registerTex: (t: THREE.Texture) => THREE.Texture
): {
  albedoTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
  roughnessTex: THREE.CanvasTexture;
  emissiveTex: THREE.CanvasTexture;
} {
  const size = 512;
  const aC = document.createElement('canvas');
  const bC = document.createElement('canvas');
  const rC = document.createElement('canvas');
  const eC = document.createElement('canvas');
  aC.width = aC.height = size;
  bC.width = bC.height = size;
  rC.width = rC.height = size;
  eC.width = eC.height = size;
  const aCtx = aC.getContext('2d')!;
  const bCtx = bC.getContext('2d')!;
  const rCtx = rC.getContext('2d')!;
  const eCtx = eC.getContext('2d')!;
  const rand = seededRand(50529);

  aCtx.fillStyle = '#1b2b38';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#7e7e7e';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#8e8e8e';
  rCtx.fillRect(0, 0, size, size);
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rad = 5 + rand() * 24;
    const shade = Math.round(22 + rand() * 44);
    aCtx.fillStyle = `rgba(${shade}, ${shade + 14}, ${shade + 26}, ${0.26 + rand() * 0.28})`;
    aCtx.beginPath();
    aCtx.arc(x, y, rad, 0, Math.PI * 2);
    aCtx.fill();

    const bl = Math.round(52 + rand() * 155);
    bCtx.fillStyle = `rgba(${bl}, ${bl}, ${bl}, 0.28)`;
    bCtx.beginPath();
    bCtx.arc(x, y, rad * 0.9, 0, Math.PI * 2);
    bCtx.fill();
  }

  for (let i = 0; i < 24; i++) {
    let cx = rand() * size;
    let cy = rand() * size;
    let ang = rand() * Math.PI * 2;
    for (let s = 0; s < 4; s++) {
      const nx = cx + Math.cos(ang) * (16 + rand() * 26);
      const ny = cy + Math.sin(ang) * (16 + rand() * 26);
      eCtx.strokeStyle = 'rgba(255, 62, 34, 0.86)';
      eCtx.lineWidth = 2.6 - s * 0.4;
      eCtx.beginPath();
      eCtx.moveTo(cx, cy);
      eCtx.lineTo(nx, ny);
      eCtx.stroke();
      cx = nx;
      cy = ny;
      ang += (rand() - 0.5) * 1.1;
    }
  }

  const wrapTex = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    return registerTex(tex) as THREE.CanvasTexture;
  };

  const albedoTex = wrapTex(aC, true);
  const bumpTex = wrapTex(bC, false);
  const roughnessTex = wrapTex(rC, false);
  const emissiveTex = wrapTex(eC, true);

  if (typeof Image !== 'undefined') {
    if (cachedOceanReefImg && cachedOceanReefImg.complete && cachedOceanReefImg.naturalWidth > 0) {
      applyOceanReefPhotoToCanvases(cachedOceanReefImg, albedoTex, bumpTex, roughnessTex, emissiveTex);
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedOceanReefImg = img;
        applyOceanReefPhotoToCanvases(img, albedoTex, bumpTex, roughnessTex, emissiveTex);
      };
      img.src = OCEAN_REEF_METEORITE_URL;
    }
  }

  return { albedoTex, bumpTex, roughnessTex, emissiveTex };
}

export interface VolumetricCloudSharedResources {
  litCloudTex: THREE.CanvasTexture;
  shadowCloudTex: THREE.CanvasTexture;
}

export interface VolumetricCloudRuntime {
  puffs: Array<{
    sprite: THREE.Sprite;
    baseX: number;
    baseY: number;
    baseZ: number;
    baseScaleX: number;
    baseScaleY: number;
    phase: number;
    driftSpeed: number;
  }>;
}

function applyVolumetricCloudPhotoToCanvases(
  img: HTMLImageElement,
  litTex: THREE.CanvasTexture,
  shadowTex: THREE.CanvasTexture
): void {
  const litC = litTex.image as HTMLCanvasElement;
  const shadowC = shadowTex.image as HTMLCanvasElement;
  const w = litC.width;
  const h = litC.height;
  const lCtx = litC.getContext('2d');
  const sCtx = shadowC.getContext('2d');
  if (!lCtx || !sCtx) return;

  const tmp = document.createElement('canvas');
  tmp.width = w;
  tmp.height = h;
  const tCtx = tmp.getContext('2d')!;
  tCtx.drawImage(img, 0, 0, w, h);
  const src = tCtx.getImageData(0, 0, w, h).data;

  const litImg = lCtx.createImageData(w, h);
  const shadowImg = sCtx.createImageData(w, h);
  const ld = litImg.data;
  const sd = shadowImg.data;
  const halfX = w * 0.5;
  const halfY = h * 0.5;

  for (let y = 0; y < h; y++) {
    const dy = (y - halfY) / halfY;
    for (let x = 0; x < w; x++) {
      const dx = (x - halfX) / halfX;
      const dist = Math.hypot(dx, dy);
      const radialFade = 1 - THREE.MathUtils.smoothstep(dist, 0.78, 0.99);
      const idx = (y * w + x) * 4;
      const r = src[idx];
      const g = src[idx + 1];
      const bl = src[idx + 2];
      const maxCh = Math.max(r, g, bl);

      // Pure pitch-black sky background -> 0 alpha; sunlit cauliflower edges stay razor crisp & fluffy!
      const alphaNorm = THREE.MathUtils.smoothstep(maxCh, 8, 52) * radialFade;
      const alphaByte = Math.round(THREE.MathUtils.clamp(alphaNorm, 0, 1) * 255);

      // Crisp sunlit silver-white cumulus crown variant
      ld[idx] = Math.min(255, Math.round(r * 1.12 + 12));
      ld[idx + 1] = Math.min(255, Math.round(g * 1.13 + 14));
      ld[idx + 2] = Math.min(255, Math.round(bl * 1.14 + 18));
      ld[idx + 3] = alphaByte;

      // Deep realistic slate-blue shadowed cloud base variant
      sd[idx] = Math.round(r * 0.68 + 16);
      sd[idx + 1] = Math.round(g * 0.76 + 24);
      sd[idx + 2] = Math.min(255, Math.round(bl * 0.90 + 36));
      sd[idx + 3] = Math.round(alphaByte * 0.92);
    }
  }

  lCtx.putImageData(litImg, 0, 0);
  sCtx.putImageData(shadowImg, 0, 0);
  litTex.needsUpdate = true;
  shadowTex.needsUpdate = true;
}

export function createVolumetricCloudSharedResources(
  registerTex: (t: THREE.Texture) => THREE.Texture
): VolumetricCloudSharedResources {
  const size = 512;
  const makeFallback = (isShadow: boolean) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d')!;
    const rand = seededRand(isShadow ? 88412 : 55109);
    for (let i = 0; i < 20; i++) {
      const ang = (i / 20) * Math.PI * 2 + rand() * 0.4;
      const dist = i < 6 ? rand() * 24 : 26 + rand() * 44;
      const cx = size * 0.5 + Math.cos(ang) * dist;
      const cy = size * 0.5 + Math.sin(ang) * dist * 0.78;
      const rad = 36 + rand() * 42;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
      if (isShadow) {
        g.addColorStop(0, 'rgba(136, 168, 204, 0.72)');
        g.addColorStop(0.52, 'rgba(84, 118, 158, 0.44)');
        g.addColorStop(1, 'rgba(42, 68, 102, 0)');
      } else {
        g.addColorStop(0, 'rgba(248, 252, 255, 0.84)');
        g.addColorStop(0.48, 'rgba(210, 228, 245, 0.52)');
        g.addColorStop(1, 'rgba(155, 188, 218, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return registerTex(tex) as THREE.CanvasTexture;
  };

  const litCloudTex = makeFallback(false);
  const shadowCloudTex = makeFallback(true);

  if (typeof Image !== 'undefined') {
    if (cachedMap5CloudImg && cachedMap5CloudImg.complete && cachedMap5CloudImg.naturalWidth > 0) {
      applyVolumetricCloudPhotoToCanvases(cachedMap5CloudImg, litCloudTex, shadowCloudTex);
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedMap5CloudImg = img;
        applyVolumetricCloudPhotoToCanvases(img, litCloudTex, shadowCloudTex);
      };
      img.src = MAP5_VOLUMETRIC_CLOUD_URL;
    }
  }

  return { litCloudTex, shadowCloudTex };
}

export function createVolumetricCloudCluster(
  shared: VolumetricCloudSharedResources,
  seed: number,
  radius: number
): THREE.Group {
  const group = new THREE.Group();
  const rand = seededRand(seed * 977 + 31);
  const puffs: VolumetricCloudRuntime['puffs'] = [];

  // Crisp 4-layer billowing cumulus bank preserving photorealistic sunlit tops & shadowed bases
  const puffCount = 4;
  const layout: Array<[number, number, number, number, boolean]> = [
    [-0.38, -0.06, -0.10, 1.38, true],
    [0.36, -0.04, 0.12, 1.34, true],
    [0.0, 0.08, 0.0, 1.78, false],
    [-0.14, 0.22, 0.10, 1.24, false],
  ];
  for (let i = 0; i < puffCount; i++) {
    const [lx, ly, lz, scaleMul, isShadowBase] = layout[i];
    const bx = lx * radius + (rand() - 0.5) * radius * 0.18;
    const by = ly * radius + (rand() - 0.5) * radius * 0.08;
    const bz = lz * radius + (rand() - 0.5) * radius * 0.18;
    const baseScaleX = radius * scaleMul * (0.94 + rand() * 0.16);
    const baseScaleY = baseScaleX * (0.90 + rand() * 0.12);

    const spriteMat = new THREE.SpriteMaterial({
      map: isShadowBase ? shared.shadowCloudTex : shared.litCloudTex,
      color: isShadowBase ? 0xd2e0f0 : 0xffffff,
      transparent: true,
      opacity: isShadowBase ? 0.86 : 0.96,
      rotation: (rand() - 0.5) * 0.08,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.set(bx, by, bz);
    sprite.scale.set(baseScaleX, baseScaleY, 1);
    group.add(sprite);

    puffs.push({
      sprite,
      baseX: bx,
      baseY: by,
      baseZ: bz,
      baseScaleX,
      baseScaleY,
      phase: rand() * Math.PI * 2,
      driftSpeed: 0.36 + rand() * 0.32,
    });
  }

  group.userData.volumetricCloud = { puffs } satisfies VolumetricCloudRuntime;
  return group;
}

export function updateVolumetricCloudCluster(
  runtime: VolumetricCloudRuntime,
  nowSec: number
): void {
  for (let i = 0; i < runtime.puffs.length; i++) {
    const p = runtime.puffs[i];
    const wave = Math.sin(nowSec * p.driftSpeed + p.phase);
    const breathe = 1 + wave * 0.045;
    p.sprite.position.set(
      p.baseX + wave * 0.85,
      p.baseY + Math.cos(nowSec * p.driftSpeed * 0.8 + p.phase) * 0.48,
      p.baseZ
    );
    p.sprite.scale.set(p.baseScaleX * breathe, p.baseScaleY * breathe, 1);
  }
}

