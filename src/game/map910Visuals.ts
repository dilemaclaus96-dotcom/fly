import * as THREE from 'three';
import { computeMoltenLavaDripState } from './asteroidMotion';

type RegisterTexFn = (tex: THREE.Texture) => THREE.Texture;

function makeSeededRand(seed: number): () => number {
  let s = (Math.floor(seed * 16807) + 271) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s & 0xfffffff) / 0xfffffff;
  };
}

// ============================================================================
// 1. MAP 9 — FROSTY SNOWSTORM SKY + SNOW PLANET SHADERS + PURE 3D SNOWFALL
// ============================================================================

/**
 * Generates a cold frosty winter snowstorm overcast sky dome texture
 * fading to pale glacier-slate mist — zero stars, zero dots.
 */
export function createStormOvercastSkyTexture(registerTex: RegisterTexFn): THREE.CanvasTexture {
  const width = 1024;
  const height = 512;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Crisp frosty winter storm sky gradient from deep arctic blue zenith to icy blizzard mist horizon
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0.0, '#102033');
    grad.addColorStop(0.24, '#1b3149');
    grad.addColorStop(0.48, '#2d4b69');
    grad.addColorStop(0.64, '#365675');
    grad.addColorStop(0.82, '#223850');
    grad.addColorStop(1.0, '#112132');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    const rand = makeSeededRand(909);
    // Soft swirling frosty snowcloud banks across the entire sky
    for (let i = 0; i < 92; i++) {
      const x = rand() * width;
      const y = rand() * height * 0.88;
      const rx = 75 + rand() * 210;
      const ry = 22 + rand() * 68;
      const base = Math.floor(62 + rand() * 68);
      const alpha = 0.06 + rand() * 0.13;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, ry / rx);
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, rx);
      g.addColorStop(0, `rgba(${base + 12},${base + 30},${base + 52},${alpha})`);
      g.addColorStop(1, 'rgba(30,52,78,0)');
      ctx.fillStyle = g;
      ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
      ctx.restore();
    }

    // Soft pale glacier horizon snow-mist veil
    const mist = ctx.createLinearGradient(0, height * 0.34, 0, height * 0.72);
    mist.addColorStop(0, 'rgba(130,172,208,0.0)');
    mist.addColorStop(0.5, 'rgba(168,205,235,0.28)');
    mist.addColorStop(1, 'rgba(72,108,142,0.0)');
    ctx.fillStyle = mist;
    ctx.fillRect(0, height * 0.34, width, height * 0.38);

    // Subtle stochastic dither eliminates 8-bit sky gradient banding
    const img = ctx.getImageData(0, 0, width, height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const jitter = Math.round((rand() - 0.5) * 4.0);
      d[i] = Math.max(0, Math.min(255, d[i] + jitter));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + jitter));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + jitter));
    }
    ctx.putImageData(img, 0, 0);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return registerTex(tex) as THREE.CanvasTexture;
}

/**
 * Photorealistic frosty glacial snow-covered planet surface shader for Map 9.
 * Uses seamless non-mirrored spherical triplanar-blended sampling to eliminate poles/seams,
 * with crisp icy ridges, subtle glacial specular sheen, and soft drifting snow-cloud wisps.
 */
export const SNOW_PLANET_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayTex;
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  float hash13s(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }

  float vnoiseS(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash13s(i + vec3(0,0,0)), hash13s(i + vec3(1,0,0)), f.x),
          mix(hash13s(i + vec3(0,1,0)), hash13s(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash13s(i + vec3(0,0,1)), hash13s(i + vec3(1,0,1)), f.x),
          mix(hash13s(i + vec3(0,1,1)), hash13s(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbmS(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * vnoiseS(p);
      p = p * 2.05 + vec3(3.1, 1.7, 5.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    // Seamless spherical triplanar sample (ZERO equirectangular seam or polar pinch!)
    vec3 blend = pow(abs(N), vec3(4.0));
    blend /= max(0.0001, blend.x + blend.y + blend.z);
    vec3 tx = texture2D(uDayTex, N.zy * 0.55 + vec2(0.5)).rgb;
    vec3 ty = texture2D(uDayTex, N.xz * 0.55 + vec2(0.5)).rgb;
    vec3 tz = texture2D(uDayTex, N.xy * 0.55 + vec2(0.5)).rgb;
    vec3 rawTex = tx * blend.x + ty * blend.y + tz * blend.z;

    // Enhance crisp frosty ice-sheet & arctic snowfield contrast
    float luma = dot(rawTex, vec3(0.299, 0.587, 0.114));
    vec3 deepGlacier = vec3(0.16, 0.34, 0.54);
    vec3 arcticIce = vec3(0.54, 0.78, 0.94);
    vec3 pureSnow = vec3(0.95, 0.98, 1.0);
    vec3 graded = mix(deepGlacier, arcticIce, smoothstep(0.12, 0.56, luma));
    graded = mix(graded, pureSnow, smoothstep(0.52, 0.90, luma));
    vec3 albedo = mix(rawTex * vec3(0.90, 0.97, 1.08), graded, 0.45);

    // Fine crystalline drift & blizzard cloud wisps scrolling over the frozen globe
    vec3 driftPos = N * 3.8 + vec3(uTime * 0.012, -uTime * 0.004, uTime * 0.008);
    float clouds = smoothstep(0.47, 0.80, fbmS(driftPos + fbmS(driftPos * 1.6) * 0.65));
    albedo = mix(albedo, vec3(0.93, 0.97, 1.0), clouds * 0.44);

    // Soft diffuse solar illumination + frosty terminator wrap
    float ndl = dot(N, L);
    float diffuse = smoothstep(-0.28, 0.88, ndl);
    float nightSide = 0.24;

    // Sparkling glacial ice specular sheen on sunlit side
    vec3 H = normalize(L + V);
    float spec = pow(max(dot(N, H), 0.0), 42.0) * smoothstep(0.1, 0.65, luma) * smoothstep(-0.05, 0.3, ndl);

    // Crisp icy cyan-white atmospheric rim scattering
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float rim = pow(1.0 - ndv, 2.8);
    vec3 rimCol = vec3(0.68, 0.90, 1.0) * rim * (0.45 + 0.55 * diffuse);

    vec3 col = albedo * (nightSide + (1.0 - nightSide) * diffuse) + vec3(0.82, 0.95, 1.0) * spec * 0.42 + rimCol * 0.62;

    // Subtle soft blizzard-mist aerial perspective so planet sits authentically in snowy storm haze
    col = mix(col, vec3(0.24, 0.37, 0.50), 0.22);

    gl_FragColor = vec4(col, 1.0);
  }
`;

/**
 * Soft frosty ice-cyan outer atmospheric glow fading smoothly into the Map 9 snowstorm sky.
 */
export const SNOW_ATMO_OUTER_FRAGMENT = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    // On BackSide sphere, facing away from camera gives smooth outward radial fade to 0 at edge
    float edge = clamp(dot(-N, V), 0.0, 1.0);
    float glow = pow(edge, 3.2);
    float sunBias = 0.52 + 0.48 * smoothstep(-0.4, 0.8, dot(N, L));
    vec3 col = mix(vec3(0.32, 0.64, 0.92), vec3(0.78, 0.94, 1.0), glow);
    gl_FragColor = vec4(col, glow * 0.54 * sunBias);
  }
`;

export interface SnowLayerRuntime {
  points: THREE.Points;
  mat: THREE.ShaderMaterial;
  count: number;
  pos: Float32Array;
  baseSpeed: Float32Array;
  phase: Float32Array;
  swayAmp: Float32Array;
  box: { w: number; h: number; d: number };
}

export interface HeavyRainSystem {
  group: THREE.Group;
  layers: SnowLayerRuntime[];
  mistSprites: THREE.Sprite[];
  mistWorldPos: THREE.Vector3[];
  primed: boolean;
  lastCamPos: THREE.Vector3;
  smoothedJetVel: THREE.Vector3;
  snowTex: THREE.CanvasTexture;
  mistTex: THREE.CanvasTexture;
}

const SNOW_PARTICLE_VERTEX = /* glsl */ `
  attribute float aSize;
  attribute float aAlpha;
  attribute float aSpin;
  varying float vAlpha;
  varying float vSpin;
  void main() {
    vAlpha = aAlpha;
    vSpin = aSpin;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float dist = max(1.0, -mvPosition.z);
    // Gentle distance-scaled soft snowflake bokeh — stays crisp and delicate, never blocky blobs
    gl_PointSize = clamp(aSize * (340.0 / dist), 1.6, 22.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const SNOW_PARTICLE_FRAGMENT = /* glsl */ `
  uniform sampler2D uSnowTex;
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vAlpha;
  varying float vSpin;
  void main() {
    vec2 centered = gl_PointCoord - 0.5;
    float c = cos(vSpin);
    float s = sin(vSpin);
    vec2 rotated = vec2(centered.x * c - centered.y * s, centered.x * s + centered.y * c) + 0.5;
    vec4 tex = texture2D(uSnowTex, rotated);
    float a = tex.a * vAlpha * uOpacity;
    if (a < 0.015) discard;
    gl_FragColor = vec4(uColor * tex.rgb, clamp(a, 0.0, 0.92));
  }
`;

function createSnowflakeTexture(): THREE.CanvasTexture {
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    const cx = size * 0.5;
    const cy = size * 0.5;

    // Soft glowing crystalline powder core halo
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 29);
    g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
    g.addColorStop(0.28, 'rgba(235,246,255,0.82)');
    g.addColorStop(0.62, 'rgba(205,232,255,0.24)');
    g.addColorStop(1.0, 'rgba(180,220,255,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    // Delicate 6-pointed frost crystal arms (subtle so snowflakes read organically up close)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 3);
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -21);
      ctx.stroke();

      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.lineTo(-5.2, -14.5);
      ctx.moveTo(0, -10);
      ctx.lineTo(5.2, -14.5);
      ctx.moveTo(0, -15.5);
      ctx.lineTo(-3.6, -18.5);
      ctx.moveTo(0, -15.5);
      ctx.lineTo(3.6, -18.5);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMistCloudSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0.0, 'rgba(182, 212, 236, 0.22)');
    g.addColorStop(0.48, 'rgba(116, 152, 186, 0.10)');
    g.addColorStop(1.0, 'rgba(32, 54, 78, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function wrapAround(val: number, center: number, span: number): number {
  const half = span * 0.5;
  let d = val - center;
  while (d > half) d -= span;
  while (d < -half) d += span;
  return center + d;
}

function createSnowLayer(
  count: number,
  box: { w: number; h: number; d: number },
  sizeMin: number,
  sizeMax: number,
  fallMin: number,
  fallMax: number,
  alphaMin: number,
  alphaMax: number,
  colorHex: number,
  opacity: number,
  snowTex: THREE.CanvasTexture,
  rand: () => number
): SnowLayerRuntime {
  const pos = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);
  const spins = new Float32Array(count);
  const baseSpeed = new Float32Array(count);
  const phase = new Float32Array(count);
  const swayAmp = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rand() - 0.5) * box.w;
    pos[i * 3 + 1] = (rand() - 0.5) * box.h;
    pos[i * 3 + 2] = (rand() - 0.5) * box.d;
    sizes[i] = sizeMin + rand() * (sizeMax - sizeMin);
    alphas[i] = alphaMin + rand() * (alphaMax - alphaMin);
    spins[i] = rand() * Math.PI * 2;
    baseSpeed[i] = fallMin + rand() * (fallMax - fallMin);
    phase[i] = rand() * Math.PI * 2;
    swayAmp[i] = 2.6 + rand() * 5.2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));
  geo.setAttribute('aSpin', new THREE.BufferAttribute(spins, 1));

  const mat = new THREE.ShaderMaterial({
    vertexShader: SNOW_PARTICLE_VERTEX,
    fragmentShader: SNOW_PARTICLE_FRAGMENT,
    uniforms: {
      uSnowTex: { value: snowTex },
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  return { points, mat, count, pos, baseSpeed, phase, swayAmp, box };
}

/**
 * Builds a pure, serene world-space crystalline snowfall system for Map 9:
 * - Zero rain streaks, ZERO splash puffs around the aircraft, ZERO canopy droplet blobs.
 * - Three depth-layered drifting snowflake curtains gently fluttering in arctic wind.
 * - Soft horizon-level winter mist banks drifting through the snowstorm.
 */
export function createHeavyRainSystem(flakeCount = 1900): HeavyRainSystem {
  const group = new THREE.Group();
  group.name = 'map9-snowfall-system';

  const snowTex = createSnowflakeTexture();
  const mistTex = createMistCloudSpriteTexture();
  const rand = makeSeededRand(9911);

  const nearCount = Math.max(700, Math.round(flakeCount * 0.45));
  const midCount = Math.max(850, Math.round(flakeCount * 0.55));
  const farCount = Math.max(600, Math.round(flakeCount * 0.40));

  const layers: SnowLayerRuntime[] = [
    createSnowLayer(
      farCount,
      { w: 300, h: 190, d: 340 },
      1.6, 3.2,
      3.5, 6.5,
      0.34, 0.56,
      0xcde3f7,
      0.72,
      snowTex,
      rand
    ),
    createSnowLayer(
      midCount,
      { w: 185, h: 120, d: 220 },
      1.1, 2.3,
      5.0, 9.2,
      0.52, 0.80,
      0xe4f3ff,
      0.86,
      snowTex,
      rand
    ),
    createSnowLayer(
      nearCount,
      { w: 105, h: 72, d: 135 },
      0.75, 1.55,
      6.2, 11.2,
      0.66, 0.94,
      0xffffff,
      0.95,
      snowTex,
      rand
    ),
  ];

  for (const layer of layers) {
    group.add(layer.points);
  }

  // Gentle drifting arctic snow-mist banks (soft ambient haze, never close puffs around jet)
  const mistSprites: THREE.Sprite[] = [];
  const mistWorldPos: THREE.Vector3[] = [];
  for (let i = 0; i < 12; i++) {
    const sm = new THREE.SpriteMaterial({
      map: mistTex,
      color: 0x98bad8,
      transparent: true,
      opacity: 0.11 + (i % 3) * 0.035,
      depthWrite: false,
      fog: false,
    });
    const sp = new THREE.Sprite(sm);
    const wp = new THREE.Vector3(
      (rand() - 0.5) * 300,
      (rand() - 0.5) * 120,
      (rand() - 0.5) * 320
    );
    sp.position.copy(wp);
    sp.scale.set(190 + rand() * 210, 100 + rand() * 95, 1);
    group.add(sp);
    mistSprites.push(sp);
    mistWorldPos.push(wp);
  }

  return {
    group,
    layers,
    mistSprites,
    mistWorldPos,
    primed: false,
    lastCamPos: new THREE.Vector3(),
    smoothedJetVel: new THREE.Vector3(0, 0, -140),
    snowTex,
    mistTex,
  };
}

export function disposeHeavyRainSystem(rain: HeavyRainSystem): void {
  for (const layer of rain.layers) {
    layer.points.geometry.dispose();
    layer.mat.dispose();
  }
  rain.snowTex.dispose();
  rain.mistTex.dispose();
  for (const sp of rain.mistSprites) {
    (sp.material as THREE.SpriteMaterial).dispose();
  }
}

export function updateHeavyRainSystem(
  rain: HeavyRainSystem,
  camPos: THREE.Vector3,
  _camQuat: THREE.Quaternion,
  dt: number,
  nowSec: number,
  windRatio: number,
  _lightningFlash: number,
  playerPos?: THREE.Vector3,
  _playerQuat?: THREE.Quaternion,
  playerVelHint?: THREE.Vector3
): void {
  // Strictly world-space identity transform so snowflakes drift organically past pitch/roll
  rain.group.position.set(0, 0, 0);
  rain.group.quaternion.identity();

  const safeDt = Math.min(0.05, Math.max(0.001, dt));
  const anchor = playerPos ?? camPos;

  if (!rain.primed) {
    rain.lastCamPos.copy(anchor);
    if (playerVelHint && playerVelHint.lengthSq() > 1) {
      rain.smoothedJetVel.copy(playerVelHint);
    }
    for (const layer of rain.layers) {
      for (let i = 0; i < layer.count; i++) {
        layer.pos[i * 3] += anchor.x;
        layer.pos[i * 3 + 1] += anchor.y;
        layer.pos[i * 3 + 2] += anchor.z;
      }
    }
    for (let i = 0; i < rain.mistWorldPos.length; i++) {
      rain.mistWorldPos[i].add(anchor);
    }
    rain.primed = true;
  } else {
    rain.lastCamPos.copy(anchor);
  }

  // Gentle swirling arctic crosswind carrying snowflakes smoothly across the flight corridor
  const windX = windRatio * 14 + Math.sin(nowSec * 0.55) * 6.5;
  const windZ = Math.cos(nowSec * 0.42) * 5.2;

  for (const layer of rain.layers) {
    const posAttr = layer.points.geometry.attributes.position as THREE.BufferAttribute;
    const spinAttr = layer.points.geometry.attributes.aSpin as THREE.BufferAttribute;
    const spins = spinAttr.array as Float32Array;
    const { box, count, pos, baseSpeed, phase, swayAmp } = layer;

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      const ph = phase[i];
      const flutterX = Math.sin(nowSec * 1.45 + ph) * swayAmp[i];
      const flutterZ = Math.cos(nowSec * 1.15 + ph * 1.3) * swayAmp[i] * 0.72;

      let x = pos[idx] + (windX + flutterX) * safeDt;
      let y = pos[idx + 1] - baseSpeed[i] * safeDt;
      let z = pos[idx + 2] + (windZ + flutterZ) * safeDt;

      x = wrapAround(x, anchor.x, box.w);
      y = wrapAround(y, anchor.y, box.h);
      z = wrapAround(z, anchor.z, box.d);

      pos[idx] = x;
      pos[idx + 1] = y;
      pos[idx + 2] = z;
      spins[i] += (0.55 + (i % 5) * 0.14) * safeDt * (i % 2 === 0 ? 1 : -1);
    }

    posAttr.needsUpdate = true;
    spinAttr.needsUpdate = true;
  }

  // Gentle horizon-level arctic mist banks wrapping smoothly around player
  for (let i = 0; i < rain.mistSprites.length; i++) {
    const wp = rain.mistWorldPos[i];
    wp.x = wrapAround(wp.x + windX * 0.25 * safeDt, anchor.x, 300);
    wp.y = wrapAround(wp.y - 1.1 * safeDt, anchor.y, 130);
    wp.z = wrapAround(wp.z + windZ * 0.25 * safeDt, anchor.z, 320);
    rain.mistSprites[i].position.copy(wp);
  }
}

// ============================================================================
// 2. MAP 10 — DIVERSE LEVITATING DRIPPING LAVA MASSES + SOLIDIFIED MAGMA STONE
// ============================================================================

const MOLTEN_LAVA_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uSpeed;
  uniform float uWobbleAmp;
  varying vec3 vNormalDir;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;
  void main() {
    float t = uTime * uSpeed;
    // Unique per-blob organic viscous liquid breathing/sloshing deformation
    float w1 = sin(position.x * (2.6 + fract(uSeed) * 1.6) + t * 1.8 + uSeed) *
               cos(position.y * (2.3 + fract(uSeed * 2.3) * 1.5) - t * 1.4);
    float w2 = sin(position.z * (3.1 + fract(uSeed * 3.7) * 1.7) - t * 2.1 + uSeed * 1.7) * 0.52;
    float sag = max(0.0, -position.y) * 0.12 * (0.55 + 0.45 * sin(t * 1.35 + uSeed));
    vec3 displaced = position * (1.0 + (w1 + w2) * uWobbleAmp) + vec3(0.0, -sag, 0.0);

    vec4 worldPos = modelMatrix * vec4(displaced, 1.0);
    vNormalDir = normalize(mat3(modelMatrix) * normal);
    vLocalPos = displaced;
    vViewDir = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const MOLTEN_LAVA_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uSeed;
  uniform float uSpeed;
  uniform float uHeatBias;
  uniform float uColorShift;
  uniform float uCellScale;
  uniform vec3 uFlowDir;
  varying vec3 vNormalDir;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;

  float hash13(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }

  float vnoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash13(i + vec3(0,0,0)), hash13(i + vec3(1,0,0)), f.x),
          mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x),
          mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  float fbm(vec3 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = p * 2.08 + vec3(1.7, 9.2, 4.3);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 N = normalize(vNormalDir);
    vec3 V = normalize(vViewDir);
    float ndv = clamp(dot(N, V), 0.0, 1.0);

    float t = uTime * uSpeed;
    vec3 p = vLocalPos * uCellScale + uFlowDir * t + vec3(uSeed * 3.1, uSeed * 0.9, uSeed * 1.7);
    float n1 = fbm(p);
    float n2 = fbm(p * 1.9 + vec3(n1 * 1.4, t * 0.28, -n1 * 1.1));
    float heat = clamp(n2 * 1.18 + uHeatBias + (1.0 - ndv) * 0.14, 0.0, 1.0);

    // Distinct molten palettes per blob: deep blood-magma -> fiery orange -> incandescent solar-gold
    vec3 darkCrust = mix(vec3(0.28, 0.03, 0.01), vec3(0.62, 0.08, 0.01), uColorShift);
    vec3 midLava = mix(vec3(0.92, 0.14, 0.01), vec3(1.0, 0.36, 0.02), uColorShift);
    vec3 brightBand = mix(vec3(1.0, 0.44, 0.04), vec3(1.0, 0.78, 0.14), uColorShift);
    vec3 hotCore = mix(vec3(1.0, 0.84, 0.28), vec3(1.0, 0.99, 0.72), uColorShift);

    vec3 col = mix(darkCrust, midLava, smoothstep(0.10, 0.40, heat));
    col = mix(col, brightBand, smoothstep(0.38, 0.68, heat));
    col = mix(col, hotCore, smoothstep(0.68, 0.93, heat));

    // Incandescent viscous rim glow
    float rim = pow(1.0 - ndv, 2.35);
    vec3 rimTone = mix(vec3(1.0, 0.30, 0.04), vec3(1.0, 0.62, 0.14), uColorShift);
    col += rimTone * rim * 0.72;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export interface MoltenLavaDropEntry {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  anchorX: number;
  anchorY: number;
  anchorZ: number;
  phaseOffset: number;
  periodSec: number;
  dropDistance: number;
  baseScale: number;
  heatTint: number;
}

export interface MoltenLavaMassRuntime {
  coreMat: THREE.ShaderMaterial;
  coreMesh: THREE.Mesh;
  haloSprite: THREE.Sprite;
  drops: MoltenLavaDropEntry[];
  baseRadius: number;
  bobSpeed: number;
  bobAmp: number;
  seed: number;
}

export interface Map10LavaSharedResources {
  dropGeo: THREE.BufferGeometry;
  cooledMagmaGeos: THREE.BufferGeometry[];
  cooledMagmaMats: THREE.MeshStandardMaterial[];
  haloTex: THREE.CanvasTexture;
}

function createLavaHaloTexture(registerTex: RegisterTexFn): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(48, 48, 4, 48, 48, 46);
    g.addColorStop(0.0, 'rgba(255, 220, 120, 0.9)');
    g.addColorStop(0.35, 'rgba(255, 92, 16, 0.48)');
    g.addColorStop(1.0, 'rgba(180, 18, 0, 0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 96, 96);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return registerTex(tex) as THREE.CanvasTexture;
}

/**
 * Generates high-relief dark solidified cooled magma stone textures
 * (ropy folded volcanic basalt crust with subtle cooling ember hairline cracks).
 */
function createCooledMagmaTextures(registerTex: RegisterTexFn): {
  albedoTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
  emissiveTex: THREE.CanvasTexture;
} {
  const size = 256;
  const aCan = document.createElement('canvas');
  const bCan = document.createElement('canvas');
  const eCan = document.createElement('canvas');
  aCan.width = bCan.width = eCan.width = size;
  aCan.height = bCan.height = eCan.height = size;
  const aCtx = aCan.getContext('2d')!;
  const bCtx = bCan.getContext('2d')!;
  const eCtx = eCan.getContext('2d')!;

  const aImg = aCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const eImg = eCtx.createImageData(size, size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const warp = Math.sin(u * 12.566 + Math.cos(v * 6.283) * 1.6) * 0.45;
      const fold1 = Math.sin(v * 25.132 + warp * 2.4 + Math.sin(u * 18.849) * 0.9);
      const fold2 = Math.cos(u * 37.699 - v * 18.849 + warp * 1.8);
      const grain = Math.sin(x * 1.7 + y * 2.3) * Math.cos(x * 3.1 - y * 1.3) * 0.14;
      const h = THREE.MathUtils.clamp(0.5 + fold1 * 0.25 + fold2 * 0.15 + grain, 0, 1);

      const crack = Math.max(0, 1 - Math.abs(fold1 + fold2 * 0.35) * 9.5);
      const ember = Math.pow(crack, 2.2) * (0.35 + 0.65 * (1 - h));

      const i = (y * size + x) * 4;
      const rockR = Math.round(32 + h * 46 + ember * 115);
      const rockG = Math.round(28 + h * 40 + ember * 28);
      const rockB = Math.round(30 + h * 38 + ember * 6);
      aImg.data[i] = Math.min(255, rockR);
      aImg.data[i + 1] = Math.min(255, rockG);
      aImg.data[i + 2] = Math.min(255, rockB);
      aImg.data[i + 3] = 255;

      const bv = Math.round(h * 255);
      bImg.data[i] = bImg.data[i + 1] = bImg.data[i + 2] = bv;
      bImg.data[i + 3] = 255;

      eImg.data[i] = Math.min(255, Math.round(ember * 255));
      eImg.data[i + 1] = Math.min(255, Math.round(ember * 78));
      eImg.data[i + 2] = Math.min(255, Math.round(ember * 10));
      eImg.data[i + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  eCtx.putImageData(eImg, 0, 0);

  const prep = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    return registerTex(t) as THREE.CanvasTexture;
  };
  return {
    albedoTex: prep(aCan, true),
    bumpTex: prep(bCan, false),
    emissiveTex: prep(eCan, true),
  };
}

/**
 * Generates an algorithmically unique sculpted molten lava silhouette per seed
 * (elongated teardrops, twisted twin-lobes, flattened molten splashes, sagging bulbous cores).
 */
function createUniqueMoltenLavaGeo(seed: number): THREE.BufferGeometry {
  const rand = makeSeededRand(seed * 97 + 31);
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position;

  const archetype = Math.abs(Math.floor(seed)) % 5;
  const f1 = 1.6 + rand() * 1.9;
  const f2 = 2.4 + rand() * 2.1;
  const f3 = 3.2 + rand() * 2.4;
  const p1 = rand() * Math.PI * 2;
  const p2 = rand() * Math.PI * 2;
  const p3 = rand() * Math.PI * 2;
  const stretchX = archetype === 1 ? 1.42 : archetype === 3 ? 0.72 : 0.82 + rand() * 0.45;
  const stretchY = archetype === 0 ? 1.38 : archetype === 2 ? 0.68 : 0.82 + rand() * 0.48;
  const stretchZ = archetype === 4 ? 1.34 : 0.80 + rand() * 0.46;
  const taperAmt = (archetype === 0 ? 0.34 : (rand() - 0.3) * 0.38);
  const pinchAmt = archetype === 1 || archetype === 3 ? 0.22 + rand() * 0.14 : rand() * 0.10;
  const lobeCount = 2 + Math.floor(rand() * 3);

  for (let i = 0; i < pos.count; i++) {
    const ox = pos.getX(i);
    const oy = pos.getY(i);
    const oz = pos.getZ(i);

    const n1 = Math.sin(ox * f1 + p1) * Math.cos(oy * f2 + p2);
    const n2 = Math.sin(oz * f3 + ox * 1.8 + p3) * 0.55;
    const ang = Math.atan2(oz, ox);
    const lobe = Math.sin(ang * lobeCount + oy * 1.9 + p1) * 0.14;
    const pinch = 1.0 - Math.exp(-oy * oy * 4.5) * pinchAmt;
    // Asymmetric viscous gravity sag forming teardrop / hanging belly shapes
    const taper = 1.0 - oy * taperAmt;
    const scale = Math.max(0.45, (0.94 + n1 * 0.20 + n2 * 0.13 + lobe) * pinch);

    pos.setXYZ(
      i,
      ox * scale * stretchX * taper,
      oy * (0.96 + Math.abs(n1) * 0.16) * stretchY,
      oz * scale * stretchZ * taper
    );
  }
  geo.computeVertexNormals();
  return geo;
}

function createRuggedMagmaStoneGeo(seed: number): THREE.BufferGeometry {
  const rand = makeSeededRand(seed * 61 + 17);
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const pos = geo.attributes.position;
  const sx = 0.72 + rand() * 0.62;
  const sy = 0.58 + rand() * 0.56;
  const sz = 0.72 + rand() * 0.60;
  const f1 = 2.8 + rand() * 2.6;
  const f2 = 3.9 + rand() * 3.1;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n1 = Math.sin(x * f1 + seed) * Math.cos(y * f2 - seed * 0.7);
    const n2 = Math.sin(z * 5.3 + x * 2.9 + seed * 1.3) * 0.5;
    const ridge = Math.abs(Math.cos(y * 6.2 + z * 3.8 + seed * 0.3)) * 0.18;
    const s = 0.78 + n1 * 0.19 + n2 * 0.12 + ridge;
    pos.setXYZ(i, x * s * sx, y * s * sy, z * s * sz);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createMap10LavaSharedResources(registerTex: RegisterTexFn): Map10LavaSharedResources {
  const tex = createCooledMagmaTextures(registerTex);
  const emberColors = [0xff2e04, 0xff4e08, 0xff7010, 0xc82204];
  const intensities = [0.28, 0.62, 0.95, 0.44];
  const cooledMagmaMats = emberColors.map(
    (col, idx) =>
      new THREE.MeshStandardMaterial({
        color: idx === 3 ? 0xcad0d8 : 0xffffff,
        map: tex.albedoTex,
        bumpMap: tex.bumpTex,
        bumpScale: 2.3 + idx * 0.35,
        roughness: 0.84 + (idx % 2) * 0.08,
        metalness: 0.08 + (idx % 3) * 0.04,
        emissive: col,
        emissiveMap: tex.emissiveTex,
        emissiveIntensity: intensities[idx],
      })
  );

  const dropGeo = new THREE.SphereGeometry(0.22, 10, 8);

  return {
    dropGeo,
    cooledMagmaGeos: Array.from({ length: 10 }, (_, k) => createRuggedMagmaStoneGeo(101 + k * 29)),
    cooledMagmaMats,
    haloTex: createLavaHaloTexture(registerTex),
  };
}

/**
 * Map 10 Type A: Unique sculpted glowing liquid molten lava mass (each seed has its own
 * organic shape, convection speed/color temperature, and 2–7 asynchronous dripping teardrops!).
 */
export function createPureMoltenLavaMass(
  shared: Map10LavaSharedResources,
  seed: number,
  radius: number
): THREE.Group {
  const g = new THREE.Group();
  const r = Math.max(3.0, radius);
  const rand = makeSeededRand(seed * 73 + 19);

  const colorShift = rand();
  const speed = 0.36 + rand() * 0.78;
  const heatBias = -0.11 + rand() * 0.26;
  const wobbleAmp = 0.048 + rand() * 0.082;
  const cellScale = 1.45 + rand() * 1.7;
  const flowDir = new THREE.Vector3(
    (rand() - 0.5) * 0.35,
    0.42 + rand() * 0.38,
    (rand() - 0.5) * 0.35
  );

  const coreMat = new THREE.ShaderMaterial({
    vertexShader: MOLTEN_LAVA_VERTEX,
    fragmentShader: MOLTEN_LAVA_FRAGMENT,
    uniforms: {
      uTime: { value: 0 },
      uSeed: { value: seed * 1.37 + rand() * 10 },
      uSpeed: { value: speed },
      uHeatBias: { value: heatBias },
      uColorShift: { value: colorShift },
      uWobbleAmp: { value: wobbleAmp },
      uCellScale: { value: cellScale },
      uFlowDir: { value: flowDir },
    },
    toneMapped: false,
  });

  const uniqueGeo = createUniqueMoltenLavaGeo(seed);
  const coreMesh = new THREE.Mesh(uniqueGeo, coreMat);
  coreMesh.scale.set(
    r * (0.86 + rand() * 0.34),
    r * (0.82 + rand() * 0.36),
    r * (0.84 + rand() * 0.34)
  );
  coreMesh.rotation.set(rand() * 0.45 - 0.22, rand() * Math.PI * 2, rand() * 0.45 - 0.22);
  g.add(coreMesh);

  const haloColor = new THREE.Color().setHSL(0.03 + colorShift * 0.055, 1.0, 0.56);
  const haloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: shared.haloTex,
      color: haloColor,
      transparent: true,
      opacity: 0.48 + rand() * 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  haloSprite.scale.setScalar(r * (2.6 + rand() * 0.85));
  g.add(haloSprite);

  // 2 to 7 completely independent asynchronous dripping molten teardrops!
  const dropCount = 2 + Math.floor(rand() * 6);
  const drops: MoltenLavaDropEntry[] = [];
  for (let i = 0; i < dropCount; i++) {
    const heatTint = rand();
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffa828,
      transparent: true,
      opacity: 0.95,
      toneMapped: false,
    });
    const mesh = new THREE.Mesh(shared.dropGeo, mat);
    const ang = rand() * Math.PI * 2;
    const radOff = r * (0.06 + rand() * 0.58);
    const anchorX = Math.cos(ang) * radOff;
    const anchorY = -r * (0.58 + rand() * 0.32);
    const anchorZ = Math.sin(ang) * radOff;
    mesh.position.set(anchorX, anchorY, anchorZ);
    g.add(mesh);

    drops.push({
      mesh,
      mat,
      anchorX,
      anchorY,
      anchorZ,
      phaseOffset: rand() * 4.4,
      periodSec: 1.35 + rand() * 3.05,
      dropDistance: r * (1.15 + rand() * 1.95),
      baseScale: Math.max(0.65, r * (0.11 + rand() * 0.22)),
      heatTint,
    });
  }

  g.userData.moltenLavaMass = {
    coreMat,
    coreMesh,
    haloSprite,
    drops,
    baseRadius: r,
    bobSpeed: 0.95 + rand() * 1.45,
    bobAmp: 0.06 + rand() * 0.12,
    seed,
  } satisfies MoltenLavaMassRuntime;

  return g;
}

/**
 * Map 10 Type B: Rugged cooled solidified magma stone (10 distinct craggy shapes
 * and 4 ember-crack intensity/hue variations).
 */
export function createCooledMagmaStone(
  shared: Map10LavaSharedResources,
  seed: number,
  radius: number
): THREE.Mesh {
  const idx = Math.abs(Math.floor(seed));
  const geo = shared.cooledMagmaGeos[idx % shared.cooledMagmaGeos.length];
  const mat = shared.cooledMagmaMats[(idx * 3 + 1) % shared.cooledMagmaMats.length];
  const mesh = new THREE.Mesh(geo, mat);
  const r = Math.max(3.0, radius);
  const rand = makeSeededRand(seed * 43 + 7);
  mesh.scale.set(
    r * (0.76 + rand() * 0.48),
    r * (0.68 + rand() * 0.44),
    r * (0.76 + rand() * 0.48)
  );
  return mesh;
}

export function updateMoltenLavaMass(runtime: MoltenLavaMassRuntime, nowSec: number): void {
  runtime.coreMat.uniforms.uTime.value = nowSec;
  const pulse = 1.0 + Math.sin(nowSec * (runtime.bobSpeed * 1.25) + runtime.seed) * 0.045;
  runtime.coreMesh.position.y =
    Math.sin(nowSec * runtime.bobSpeed + runtime.seed * 0.8) * runtime.baseRadius * runtime.bobAmp;
  runtime.haloSprite.position.y = runtime.coreMesh.position.y;
  runtime.haloSprite.scale.setScalar(runtime.baseRadius * (2.75 + pulse * 0.25));

  for (let i = 0; i < runtime.drops.length; i++) {
    const d = runtime.drops[i];
    const st = computeMoltenLavaDripState(nowSec, d.phaseOffset, d.periodSec, d.dropDistance);
    d.mesh.position.set(
      d.anchorX,
      d.anchorY + runtime.coreMesh.position.y + st.offsetY,
      d.anchorZ
    );
    d.mesh.scale.set(
      d.baseScale * st.scaleX,
      d.baseScale * st.scaleY,
      d.baseScale * st.scaleX
    );
    d.mat.opacity = st.opacity;
    d.mat.color.setRGB(
      1.0,
      0.26 + (0.34 + d.heatTint * 0.34) * st.opacity,
      0.03 + (0.08 + d.heatTint * 0.14) * st.opacity
    );
  }
}

