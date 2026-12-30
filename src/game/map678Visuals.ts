import * as THREE from 'three';

type RegisterTexFn = (tex: THREE.Texture) => THREE.Texture;

function makeSeededRand(seed: number): () => number {
  let s = (Math.floor(seed * 16807) + 137) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s & 0xfffffff) / 0xfffffff;
  };
}

// ============================================================================
// 1. MAP 6 — WAR-SHATTERED CRACKED PLANET SHADERS + TWO SPACE MINE TYPES
// ============================================================================

export const WAR_SHATTERED_PLANET_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayTex;
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  // Seamless triplanar sample so alien war craters & glowing fissures have zero pole pinching
  vec3 sampleTriplanar(sampler2D tex, vec3 nDir, float scale) {
    vec3 w = pow(abs(nDir), vec3(4.0));
    w /= max(0.0001, w.x + w.y + w.z);
    vec2 uvX = nDir.zy * scale + vec2(0.5);
    vec2 uvY = nDir.xz * scale + vec2(0.5);
    vec2 uvZ = nDir.xy * scale + vec2(0.5);
    vec3 cx = texture2D(tex, uvX).rgb;
    vec3 cy = texture2D(tex, uvY).rgb;
    vec3 cz = texture2D(tex, uvZ).rgb;
    return cx * w.x + cy * w.y + cz * w.z;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    // Subtle slow spin offset in local-aligned sphere coords
    float spin = uTime * 0.004;
    float cs = cos(spin);
    float sn = sin(spin);
    vec3 pDir = normalize(vec3(N.x * cs - N.z * sn, N.y, N.x * sn + N.z * cs));

    vec3 texCol = sampleTriplanar(uDayTex, pDir, 0.85);
    // Estimate micro-relief slope from nearby triplanar samples for sharp craters & tectonic fractures
    float eps = 0.014;
    float hC = dot(texCol, vec3(0.3, 0.59, 0.11));
    float hX = dot(sampleTriplanar(uDayTex, normalize(pDir + vec3(eps, 0.0, 0.0)), 0.85), vec3(0.3, 0.59, 0.11));
    float hY = dot(sampleTriplanar(uDayTex, normalize(pDir + vec3(0.0, eps, 0.0)), 0.85), vec3(0.3, 0.59, 0.11));
    vec3 bumpedN = normalize(N + vec3((hC - hX) * 2.6, (hC - hY) * 2.6, 0.0));

    // Isolate incandescent molten war-scar cracks directly from the photographic magma fissures
    float warmth = texCol.r - texCol.b;
    float crackMask = smoothstep(0.12, 0.45, warmth) * smoothstep(0.22, 0.62, texCol.r);
    float coreHeat = smoothstep(0.32, 0.70, warmth) * smoothstep(0.42, 0.85, texCol.r);

    // Subtle living ember pulse inside the planetary fractures
    float emberPulse = 0.86 + 0.18 * sin(uTime * 1.85 + pDir.x * 7.0 + pDir.y * 5.0);

    // Dramatic orbital sun lighting across charred rocky crust
    float ndl = dot(bumpedN, L);
    float dayLight = smoothstep(-0.18, 0.52, ndl);
    float diffuse = max(0.0, ndl);

    // Guaranteed visible charred basalt crust (never crushed to pure black even before texture decode!)
    vec3 fallbackRock = vec3(0.22, 0.19, 0.17) * (0.82 + 0.28 * sin(pDir.x * 11.0 + pDir.z * 9.0) * cos(pDir.y * 10.0));
    float texLoaded = smoothstep(0.005, 0.04, dot(texCol, vec3(1.0)));
    vec3 rockAlbedo = mix(fallbackRock, max(texCol * vec3(1.12, 1.06, 1.0), vec3(0.08, 0.075, 0.072)), texLoaded);
    vec3 litRock = rockAlbedo * (0.20 + 0.96 * diffuse + 0.16 * dayLight);

    // Incandescent molten tectonic fissures glow fiercely even across the dark hemisphere!
    vec3 lavaColor = mix(vec3(0.98, 0.24, 0.03), vec3(1.0, 0.76, 0.26), coreHeat) * (1.65 + 0.72 * coreHeat) * emberPulse;
    vec3 col = mix(litRock, litRock * 0.35 + lavaColor, crackMask);

    // Keep planet silhouette natural and sharp against space (ZERO artificial contour outline!)
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const WAR_SHATTERED_ATMO_FRAGMENT = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;
  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(uSunDir);
    float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
    float daySide = smoothstep(-0.35, 0.65, dot(-N, L));
    float halo = pow(clamp(1.0 - ndv, 0.0, 1.0), 3.4) * smoothstep(0.0, 0.32, ndv);
    vec3 col = mix(vec3(0.55, 0.12, 0.04), vec3(0.95, 0.38, 0.14), daySide);
    float alpha = halo * (0.28 + 0.42 * daySide);
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.52));
  }
`;

export interface SpaceMineRuntime {
  kind: 'blinking_5dot' | 'spiked_naval';
  dotMats: THREE.MeshBasicMaterial[];
  dotHalos: THREE.Sprite[];
  phaseOffset: number;
  blinkRate: number;
}

export interface SpaceMineSharedResources {
  armorMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  spikeMat: THREE.MeshStandardMaterial;
  seamGlowMat: THREE.MeshBasicMaterial;
  sphereGeo: THREE.SphereGeometry;
  ringBandGeo: THREE.TorusGeometry;
  bezelGeo: THREE.CylinderGeometry;
  ledDomeGeo: THREE.SphereGeometry;
  spikeBaseGeo: THREE.CylinderGeometry;
  spikeTipGeo: THREE.ConeGeometry;
  haloTex: THREE.CanvasTexture;
}

function createRadialGlowTexture(
  registerTex: RegisterTexFn,
  innerRgba: string,
  midRgba: string,
  outerRgba: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(48, 48, 2, 48, 48, 46);
    g.addColorStop(0.0, innerRgba);
    g.addColorStop(0.32, midRgba);
    g.addColorStop(1.0, outerRgba);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 96, 96);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return registerTex(tex) as THREE.CanvasTexture;
}

function createMineArmorTexture(registerTex: RegisterTexFn): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#252b34';
    ctx.fillRect(0, 0, 256, 256);
    const rand = makeSeededRand(606);
    // Riveted military hull panel lines & subtle worn metallic scratches
    ctx.strokeStyle = 'rgba(10, 14, 18, 0.72)';
    ctx.lineWidth = 3;
    for (let y = 32; y < 256; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y);
      ctx.stroke();
    }
    for (let x = 32; x < 256; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 256);
      ctx.stroke();
    }
    for (let i = 0; i < 420; i++) {
      const px = rand() * 256;
      const py = rand() * 256;
      const v = Math.floor(28 + rand() * 44);
      ctx.fillStyle = `rgba(${v},${v + 3},${v + 7},0.28)`;
      ctx.fillRect(px, py, 2 + rand() * 8, 1 + rand() * 3);
    }
    // Crisp bolts along seams
    ctx.fillStyle = '#55606e';
    for (let y = 38; y < 256; y += 64) {
      for (let x = 10; x < 256; x += 16) {
        ctx.beginPath();
        ctx.arc(x, y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return registerTex(tex) as THREE.CanvasTexture;
}

const MAP6_MINE_ARMOR_URL = '/assets/images/map6_mine_armor_hd_1798507401461.jpg';
const MAP6_NAVAL_SPIKE_URL = '/assets/images/map6_naval_spike_metal_hd_1798507402580.jpg';
let cachedMineArmorImg: HTMLImageElement | null = null;
let cachedNavalSpikeImg: HTMLImageElement | null = null;

function applyMetalPhotoToCanvases(
  img: HTMLImageElement,
  albedoTex: THREE.CanvasTexture,
  bumpTex: THREE.CanvasTexture,
  roughTex: THREE.CanvasTexture,
  contrast: number,
  roughBase: number
): void {
  const aC = albedoTex.image as HTMLCanvasElement;
  const bC = bumpTex.image as HTMLCanvasElement;
  const rC = roughTex.image as HTMLCanvasElement;
  const w = aC.width;
  const h = aC.height;
  const aCtx = aC.getContext('2d');
  const bCtx = bC.getContext('2d');
  const rCtx = rC.getContext('2d');
  if (!aCtx || !bCtx || !rCtx) return;

  aCtx.clearRect(0, 0, w, h);
  aCtx.drawImage(img, 0, 0, w, h);
  const src = aCtx.getImageData(0, 0, w, h);
  const bumpData = bCtx.createImageData(w, h);
  const roughData = rCtx.createImageData(w, h);
  const s = src.data;
  const b = bumpData.data;
  const rOut = roughData.data;

  for (let i = 0; i < s.length; i += 4) {
    const luma = s[i] * 0.299 + s[i + 1] * 0.587 + s[i + 2] * 0.114;
    const norm = THREE.MathUtils.clamp((luma - 22) / 185, 0, 1);
    const bv = Math.round(THREE.MathUtils.clamp(Math.pow(norm, contrast) * 255, 8, 255));
    b[i] = bv;
    b[i + 1] = bv;
    b[i + 2] = bv;
    b[i + 3] = 255;

    // Pitted scratches & oxidized recesses stay rougher; worn steel ridges gleam cleanly
    const rv = Math.round(THREE.MathUtils.clamp(roughBase - norm * 112, 68, 224));
    rOut[i] = rv;
    rOut[i + 1] = rv;
    rOut[i + 2] = rv;
    rOut[i + 3] = 255;
  }

  bCtx.putImageData(bumpData, 0, 0);
  rCtx.putImageData(roughData, 0, 0);
  albedoTex.needsUpdate = true;
  bumpTex.needsUpdate = true;
  roughTex.needsUpdate = true;
}

function createMinePbrTextures(
  registerTex: RegisterTexFn,
  url: string,
  cachedGetter: () => HTMLImageElement | null,
  cachedSetter: (img: HTMLImageElement) => void,
  seed: number,
  fillHex: string,
  contrast: number,
  roughBase: number,
  repeat: number
): { albedoTex: THREE.CanvasTexture; bumpTex: THREE.CanvasTexture; roughTex: THREE.CanvasTexture } {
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
  aCtx.fillStyle = fillHex;
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#7c7c7c';
  rCtx.fillRect(0, 0, size, size);
  const rand = makeSeededRand(seed);
  for (let i = 0; i < 420; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const v = Math.floor(38 + rand() * 58);
    aCtx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.28)`;
    aCtx.fillRect(px, py, 3 + rand() * 14, 1 + rand() * 4);
  }
  const wrap = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    return registerTex(t) as THREE.CanvasTexture;
  };
  const albedoTex = wrap(aC, true);
  const bumpTex = wrap(bC, false);
  const roughTex = wrap(rC, false);

  if (typeof Image !== 'undefined') {
    const cached = cachedGetter();
    if (cached && cached.complete && cached.naturalWidth > 0) {
      applyMetalPhotoToCanvases(cached, albedoTex, bumpTex, roughTex, contrast, roughBase);
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedSetter(img);
        applyMetalPhotoToCanvases(img, albedoTex, bumpTex, roughTex, contrast, roughBase);
      };
      img.src = url;
    }
  }
  return { albedoTex, bumpTex, roughTex };
}

export function createSpaceMineSharedResources(registerTex: RegisterTexFn): SpaceMineSharedResources {
  const armorPbr = createMinePbrTextures(
    registerTex,
    MAP6_MINE_ARMOR_URL,
    () => cachedMineArmorImg,
    (img) => { cachedMineArmorImg = img; },
    606,
    '#343b44',
    1.05,
    208,
    2
  );
  const spikePbr = createMinePbrTextures(
    registerTex,
    MAP6_NAVAL_SPIKE_URL,
    () => cachedNavalSpikeImg,
    (img) => { cachedNavalSpikeImg = img; },
    619,
    '#66605a',
    0.95,
    188,
    1
  );

  // Distinct machined gunmetal steel body + BRIGHT brushed grey metallic spikes (NOT black meteorite stone!)
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x768290,
    map: armorPbr.albedoTex,
    bumpMap: armorPbr.bumpTex,
    bumpScale: 0.72,
    roughness: 0.36,
    metalness: 0.86,
    envMapIntensity: 2.1,
    emissive: 0x161b22,
    emissiveIntensity: 0.18,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xa2acb8,
    bumpMap: spikePbr.bumpTex,
    bumpScale: 0.38,
    roughness: 0.28,
    metalness: 0.92,
    envMapIntensity: 2.35,
    emissive: 0x1c222a,
    emissiveIntensity: 0.18,
  });
  const spikeMat = new THREE.MeshStandardMaterial({
    color: 0xc8d2de,
    bumpMap: spikePbr.bumpTex,
    bumpScale: 0.32,
    roughness: 0.22,
    metalness: 0.94,
    envMapIntensity: 2.55,
    emissive: 0x222830,
    emissiveIntensity: 0.20,
  });
  const seamGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff2f14,
    toneMapped: false,
  });
  const haloTex = createRadialGlowTexture(
    registerTex,
    'rgba(255, 195, 165, 1.0)',
    'rgba(255, 36, 20, 0.78)',
    'rgba(180, 6, 4, 0.0)'
  );

  return {
    armorMat,
    trimMat,
    spikeMat,
    seamGlowMat,
    sphereGeo: new THREE.SphereGeometry(1, 36, 28),
    ringBandGeo: new THREE.TorusGeometry(1.005, 0.052, 12, 38),
    bezelGeo: new THREE.CylinderGeometry(0.14, 0.18, 0.08, 14),
    ledDomeGeo: new THREE.SphereGeometry(0.105, 16, 12),
    spikeBaseGeo: new THREE.CylinderGeometry(0.10, 0.21, 0.24, 14),
    spikeTipGeo: new THREE.ConeGeometry(0.102, 0.62, 14),
    haloTex,
  };
}

/**
 * Strictly symmetric 6-dot cardinal pole directions (top, bottom, right, left, front, back).
 * All unit-length; sum equals (0, 0, 0) so the mine appears identical from every cardinal axis.
 */
export const SIX_DOT_MINE_DIRECTIONS: ReadonlyArray<readonly [number, number, number]> = [
  [0, 1, 0],   // Top
  [0, -1, 0],  // Bottom
  [1, 0, 0],   // Right
  [-1, 0, 0],  // Left
  [0, 0, 1],   // Front center
  [0, 0, -1],  // Back center
];

/**
 * Map 6 Mine Type A: Seamless photorealistic battle-scarred armored sphere (NO hoops, NO bezels!)
 * with EXACTLY 6 strictly symmetric red blinking lights: Top, Bottom, Right, Left, Front, Back.
 */
export function createBlinkingFiveDotMine(
  shared: SpaceMineSharedResources,
  seed: number,
  radius: number
): THREE.Group {
  const g = new THREE.Group();
  const r = Math.max(2.6, radius);

  // Clean battle-worn riveted cast-iron sphere — ZERO protruding hoops or ring frames!
  const hull = new THREE.Mesh(shared.sphereGeo, shared.armorMat);
  hull.scale.setScalar(r);
  g.add(hull);

  const dotMats: THREE.MeshBasicMaterial[] = [];
  const dotHalos: THREE.Sprite[] = [];

  for (let i = 0; i < SIX_DOT_MINE_DIRECTIONS.length; i++) {
    const [dx, dy, dz] = SIX_DOT_MINE_DIRECTIONS[i];
    const dir = new THREE.Vector3(dx, dy, dz);

    // Flush glowing red dot directly on the armored hull — ZERO collar/bezel!
    const ledMat = new THREE.MeshBasicMaterial({
      color: 0xff2214,
      toneMapped: false,
    });
    dotMats.push(ledMat);

    const led = new THREE.Mesh(shared.ledDomeGeo, ledMat);
    led.scale.setScalar(r);
    led.position.copy(dir).multiplyScalar(r * 0.99);
    g.add(led);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: shared.haloTex,
        color: 0xff2a18,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.copy(dir).multiplyScalar(r * 1.12);
    halo.scale.setScalar(r * 0.72);
    g.add(halo);
    dotHalos.push(halo);
  }

  g.userData.spaceMine = {
    kind: 'blinking_5dot',
    dotMats,
    dotHalos,
    phaseOffset: (seed * 1.37) % 6.28,
    blinkRate: 2.6 + (Math.abs(seed) % 4) * 0.45,
  } satisfies SpaceMineRuntime;

  return g;
}

/**
 * Map 6 Mine Type B: Photorealistic heavy weathered cast-iron naval contact mine
 * with machined aged steel/bronze flanged horns and razor-sharp contact spikes.
 */
export function createSpikedNavalMine(
  shared: SpaceMineSharedResources,
  seed: number,
  radius: number
): THREE.Group {
  const g = new THREE.Group();
  const r = Math.max(2.6, radius) * 0.84;

  const hull = new THREE.Mesh(shared.sphereGeo, shared.armorMat);
  hull.scale.setScalar(r);
  g.add(hull);

  // Subtle heavy welded equatorial armor seam + thin recessed red danger slit
  const collar = new THREE.Mesh(shared.ringBandGeo, shared.trimMat);
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(r * 1.005, r * 1.005, r * 1.12);
  g.add(collar);

  const glowSeam = new THREE.Mesh(shared.ringBandGeo, shared.seamGlowMat);
  glowSeam.rotation.x = Math.PI / 2;
  glowSeam.scale.set(r * 1.008, r * 1.008, r * 0.24);
  g.add(glowSeam);

  // 14 radiating razor-sharp forged naval contact horns (6 cardinal + 8 diagonal octants)
  const spikeDirs: Array<[number, number, number]> = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
    [1, 1, 1],
    [-1, 1, 1],
    [1, -1, 1],
    [-1, -1, 1],
    [1, 1, -1],
    [-1, 1, -1],
    [1, -1, -1],
    [-1, -1, -1],
  ];

  const upAxis = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < spikeDirs.length; i++) {
    const dir = new THREE.Vector3(spikeDirs[i][0], spikeDirs[i][1], spikeDirs[i][2]).normalize();
    const spikeGroup = new THREE.Group();
    spikeGroup.position.copy(dir).multiplyScalar(r * 0.94);
    spikeGroup.quaternion.setFromUnitVectors(upAxis, dir);

    const base = new THREE.Mesh(shared.spikeBaseGeo, shared.trimMat);
    base.scale.setScalar(r);
    base.position.y = r * 0.08;
    spikeGroup.add(base);

    const tip = new THREE.Mesh(shared.spikeTipGeo, shared.spikeMat);
    tip.scale.setScalar(r);
    tip.position.y = r * 0.48;
    spikeGroup.add(tip);

    g.add(spikeGroup);
  }

  g.userData.spaceMine = {
    kind: 'spiked_naval',
    dotMats: [],
    dotHalos: [],
    phaseOffset: (seed * 1.13) % 6.28,
    blinkRate: 2.0,
  } satisfies SpaceMineRuntime;

  return g;
}

export function updateSpaceMine(runtime: SpaceMineRuntime, nowSec: number): void {
  if (runtime.kind !== 'blinking_5dot' || runtime.dotMats.length === 0) return;
  const cyc = ((nowSec * runtime.blinkRate + runtime.phaseOffset) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  // Crisp tactical double-blink pattern (sharp ON flash -> brief dip -> second flash -> dark rest)
  const flashA = Math.exp(-Math.pow((cyc - 0.75) * 3.1, 2));
  const flashB = Math.exp(-Math.pow((cyc - 1.75) * 3.1, 2));
  const globalBlink = Math.max(flashA, flashB);

  for (let i = 0; i < runtime.dotMats.length; i++) {
    const stagger = 0.85 + 0.15 * Math.sin(nowSec * 6.0 + i * 1.25);
    const intensity = Math.min(1, 0.12 + globalBlink * 0.95 * stagger);
    runtime.dotMats[i].color.setRGB(
      0.24 + intensity * 0.76,
      0.03 + intensity * 0.16,
      0.02 + intensity * 0.06
    );
    const halo = runtime.dotHalos[i];
    if (halo) {
      const sm = halo.material as THREE.SpriteMaterial;
      sm.opacity = 0.08 + intensity * 0.88;
    }
  }
}

// ============================================================================
// 2. MAP 7 — BRUTAL BUMPY ELECTRIC DISCHARGE PLANET + VARIED ELECTRIC STONES
// ============================================================================

/**
 * Deterministic multi-scale craggy tectonic bump displacement factor for Map 7's
 * non-spherical brutal electric discharge planet (pronounced protruding ridges & craters!).
 */
export function computeBrutalElectricPlanetRadiusFactor(
  nx: number,
  ny: number,
  nz: number
): number {
  // Organic non-axis-aligned tectonic massifs & subtle rocky bumps so the planet stays
  // unmistakably ROUND with natural imperfections (zero periodic checkerboard/waffle grid!)
  const p1 = nx * 2.13 + ny * 1.47 - nz * 1.81;
  const p2 = -nx * 1.62 + ny * 2.41 + nz * 1.93;
  const p3 = nx * 1.79 - ny * 1.98 + nz * 2.34;
  const macro =
    Math.sin(p1) * 0.011 +
    Math.cos(p2 + Math.sin(p3) * 0.85) * 0.010 +
    Math.sin(p3 * 1.35 - p1 * 0.7) * 0.008;

  // Gentle organic craggy uplifts & shallow basin depressions (no grid creases)
  const c1 = nx * 4.71 - ny * 3.19 + nz * 3.83;
  const c2 = nx * 3.37 + ny * 5.13 - nz * 2.91;
  const c3 = -nx * 6.17 + ny * 4.29 + nz * 5.41;
  const bumps =
    Math.sin(c1 + Math.cos(c2) * 0.6) * 0.007 +
    Math.cos(c2 - Math.sin(c1) * 0.5) * 0.006 +
    Math.sin(c3) * 0.004;

  return 1.0 + macro + bumps;
}

/**
 * Builds the round, subtly craggy rocky-tectonic sphere geometry for Map 7's Electric Planet.
 */
export function createBrutalElectricPlanetGeometry(radius: number): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(radius, 96, 72);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const factor = computeBrutalElectricPlanetRadiusFactor(v.x, v.y, v.z);
    pos.setXYZ(i, v.x * radius * factor, v.y * radius * factor, v.z * radius * factor);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

export const PLASMA_GLOBE_PLANET_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayTex;
  uniform float uTime;
  uniform vec3 uSunDir;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  float hash13e(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }

  float vnoiseE(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash13e(i + vec3(0,0,0)), hash13e(i + vec3(1,0,0)), f.x),
          mix(hash13e(i + vec3(0,1,0)), hash13e(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash13e(i + vec3(0,0,1)), hash13e(i + vec3(1,0,1)), f.x),
          mix(hash13e(i + vec3(0,1,1)), hash13e(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  // Fast ridged branching lightning vein inside deep planetary cloud strata
  float internalLightningBolt(vec3 p, float t) {
    float wx = vnoiseE(p * 3.2 + vec3(0.0, t * 0.35, 0.0)) - 0.5;
    float wy = vnoiseE(p * 3.2 + vec3(5.2, -t * 0.28, 1.9)) - 0.5;
    vec3 q = p * 5.6 + vec3(wx, wy, -wx) * 2.15;
    float r1 = 1.0 - abs(vnoiseE(q) * 2.0 - 1.0);
    float r2 = 1.0 - abs(vnoiseE(q * 2.25 + vec3(4.1, -2.9, t * 0.9)) * 2.0 - 1.0);
    return pow(clamp(r1 * 0.66 + r2 * 0.34, 0.0, 1.0), 13.0);
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    // Phase-shift longitude (+0.52) so the sculpted silver-white super-cyclone & electric storm vortex face the player
    vec2 uv = vec2(fract(vUv.x + 0.52 + uTime * 0.0011), clamp(vUv.y, 0.004, 0.996));
    vec3 rawPhoto = texture2D(uDayTex, uv).rgb;

    // Subtle tangent-space cloud-top relief so towering thunderhead banks catch directional sunlight naturally
    vec2 eps = vec2(1.0 / 2048.0, 1.0 / 1024.0);
    float hC = dot(rawPhoto, vec3(0.299, 0.587, 0.114));
    float hR = dot(texture2D(uDayTex, vec2(fract(uv.x + eps.x), uv.y)).rgb, vec3(0.299, 0.587, 0.114));
    float hU = dot(texture2D(uDayTex, vec2(uv.x, clamp(uv.y + eps.y, 0.004, 0.996))).rgb, vec3(0.299, 0.587, 0.114));
    vec3 upRef = abs(N.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
    vec3 tangentX = normalize(cross(upRef, N));
    vec3 tangentY = normalize(cross(N, tangentX));
    vec3 Nsurf = normalize(N + (tangentX * (hC - hR) + tangentY * (hC - hU)) * 2.4);

    // Crisp NASA-grade deep storm-atmosphere shading (smooth spherical illumination + rich shadow depth)
    float ndl = dot(Nsurf, L);
    float sunWrap = smoothstep(-0.48, 0.88, ndl);
    float diffuse = mix(0.32, 1.14, sunWrap);
    float terminator = smoothstep(-0.18, 0.48, ndl);

    // Spherical 3D coordinate locked to the rotating storm surface for animated internal lightning cells
    float lon = uv.x * 6.28318530718;
    float lat = (uv.y - 0.5) * 3.14159265359;
    vec3 pDir = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon));

    // 1. Detect the razor-sharp electric-cyan lightning networks baked inside the storm texture
    float cyanExcess = max(0.0, (rawPhoto.b * 1.18 + rawPhoto.g * 0.45) - rawPhoto.r * 1.30);
    float texBoltMask = smoothstep(0.06, 0.30, cyanExcess) * smoothstep(0.24, 0.74, hC);
    float cellNoise = vnoiseE(pDir * 4.4 + vec3(uTime * 0.10, -uTime * 0.07, 0.0));
    float texCellPhase = cellNoise * 18.0;
    float texPulseA = pow(0.5 + 0.5 * sin(uTime * 5.6 + texCellPhase), 2.2);
    float texPulseB = pow(0.5 + 0.5 * sin(uTime * 11.4 - texCellPhase * 1.6), 5.0);
    float texFlash = 0.72 + 0.78 * texPulseA + 0.65 * texPulseB;

    // 2. Live animated branching lightning bolts crackling & diffusing INSIDE the planet's deep storm clouds
    float stormCellA = smoothstep(0.46, 0.76, cellNoise);
    float strobeA = pow(0.5 + 0.5 * sin(uTime * 8.2 + cellNoise * 16.0), 3.0);
    float stormEnergy = stormCellA * (0.35 + 0.95 * strobeA);
    float liveBolt = stormEnergy > 0.06 ? internalLightningBolt(pDir, uTime) * stormEnergy * 1.75 : 0.0;

    // Subsurface under-cloud thunderhead scatter glow (illuminates cloud banks from WITHIN when lightning strikes!)
    float cloudSubsurface = stormEnergy * 0.34 * smoothstep(0.12, 0.62, hC);

    // Preserve natural crisp storm-cloud contrast while keeping dark cloud decks rich midnight sapphire
    vec3 cloudAlbedo = pow(clamp(rawPhoto, 0.0, 1.0), vec3(0.92)) * vec3(0.96, 1.00, 1.08);
    vec3 basePlanet = cloudAlbedo * diffuse;

    // Add glowing internal lightning networks + live flickering forked bolts + subsurface cloud illumination
    vec3 texLightningGlow = mix(vec3(0.26, 0.78, 1.0), vec3(0.88, 0.97, 1.0), clamp(texBoltMask * 1.3, 0.0, 1.0)) * texBoltMask * texFlash * 1.28;
    vec3 liveBoltGlow = vec3(0.78, 0.95, 1.0) * liveBolt * 2.2 + vec3(0.20, 0.66, 1.0) * cloudSubsurface;

    // Luminous thin atmospheric Rayleigh horizon limb scattering
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float rim = pow(1.0 - ndv, 3.4);
    vec3 rimCol = mix(vec3(0.14, 0.42, 0.78), vec3(0.54, 0.86, 1.0), terminator) * rim * (0.42 + 0.56 * terminator);

    vec3 col = basePlanet + texLightningGlow + liveBoltGlow + rimCol;
    gl_FragColor = vec4(col, 1.0);
  }
`;

export const PLASMA_GLOBE_OUTER_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;
  void main() {
    float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
    float falloff = pow(clamp(ndv * 1.92, 0.0, 1.0), 6.2) * smoothstep(0.0, 0.24, ndv);
    vec3 col = mix(vec3(0.14, 0.28, 0.48), vec3(0.46, 0.68, 0.88), clamp(falloff * 1.3, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(falloff * 0.20, 0.0, 0.22));
  }
`;

export interface ElectricPlanetCoronaRuntime {
  group: THREE.Group;
  radius: number;
  arcs: Array<{
    kind: 'arch' | 'streamer';
    mesh: THREE.Mesh;
    posAttr: THREE.BufferAttribute;
    mat: THREE.ShaderMaterial;
    pts: Float32Array;
    startDir: THREE.Vector3;
    endDir: THREE.Vector3;
    archLift: number;
    streamerReach: number;
    halfWidth: number;
    seedOffset: number;
    strobeHz: number;
    lastSnap: number;
  }>;
}

const _pArcFrom = new THREE.Vector3();
const _pArcTo = new THREE.Vector3();
const _pArcMid = new THREE.Vector3();
const _pArcDir = new THREE.Vector3();
const _pArcPerpA = new THREE.Vector3();
const _pArcPerpB = new THREE.Vector3();
const _pArcLocalCam = new THREE.Vector3();
const _pArcSide = new THREE.Vector3();
const _pArcDiff = new THREE.Vector3();
const _pArcToCam = new THREE.Vector3();

/**
 * Creates 18 dramatic 3D crackling volumetric lightning arcs & coronal discharge streamers
 * erupting straight off the brutal bumpy ridges of Map 7's Electric Planet!
 */
export function createElectricPlanetCoronaArcs(radius: number): ElectricPlanetCoronaRuntime {
  const group = new THREE.Group();
  group.name = 'electric-planet-corona-arcs';
  const rand = makeSeededRand(7771);
  const segs = 1 << 4; // 16 segments => 17 vertices
  const arcs: ElectricPlanetCoronaRuntime['arcs'] = [];

  for (let i = 0; i < 18; i++) {
    const isStreamer = i >= 10;
    const theta = (i / 18) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    const phi = Math.acos(2 * (0.14 + rand() * 0.72) - 1);
    const startDir = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta)
    ).normalize();

    let endDir: THREE.Vector3;
    if (isStreamer) {
      endDir = startDir
        .clone()
        .add(new THREE.Vector3((rand() - 0.5) * 0.42, (rand() - 0.5) * 0.42, (rand() - 0.5) * 0.42))
        .normalize();
    } else {
      const span = 0.45 + rand() * 0.55;
      const dTheta = theta + (rand() > 0.5 ? 1 : -1) * span;
      const dPhi = THREE.MathUtils.clamp(phi + (rand() - 0.5) * 0.52, 0.25, Math.PI - 0.25);
      endDir = new THREE.Vector3(
        Math.sin(dPhi) * Math.cos(dTheta),
        Math.cos(dPhi),
        Math.sin(dPhi) * Math.sin(dTheta)
      ).normalize();
    }

    const vertCount = (segs + 1) * 2;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices: number[] = [];
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      uvs[s * 4] = u;
      uvs[s * 4 + 1] = 0;
      uvs[s * 4 + 2] = u;
      uvs[s * 4 + 3] = 1;
      if (s < segs) {
        const a = s * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', posAttr);
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const isVioletTint = i % 3 === 0;
    const mat = new THREE.ShaderMaterial({
      vertexShader: ORB_LIGHTNING_RIBBON_VERTEX,
      fragmentShader: ORB_LIGHTNING_RIBBON_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: isStreamer ? 1.25 : 1.15 },
        uColorCore: { value: new THREE.Color(0xf8fdff) },
        uColorOuter: { value: new THREE.Color(isVioletTint ? 0x6366f1 : 0x22d3ee) },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    group.add(mesh);

    arcs.push({
      kind: isStreamer ? 'streamer' : 'arch',
      mesh,
      posAttr,
      mat,
      pts: new Float32Array((segs + 1) * 3),
      startDir,
      endDir,
      archLift: radius * (0.24 + rand() * 0.22),
      streamerReach: radius * (1.28 + rand() * 0.28),
      halfWidth: radius * (isStreamer ? 0.028 : 0.024) * (0.85 + rand() * 0.45),
      seedOffset: i * 31.7 + rand() * 19.3,
      strobeHz: 9.0 + rand() * 8.0,
      lastSnap: -999,
    });
  }

  return { group, radius, arcs };
}

/**
 * Animates Map 7's 3D planetary lightning arches & outward coronal discharge streamers every frame.
 */
export function updateElectricPlanetCoronaArcs(
  runtime: ElectricPlanetCoronaRuntime,
  nowSec: number,
  worldCamPos?: THREE.Vector3
): void {
  const segs = 1 << 4;
  if (worldCamPos) {
    _pArcLocalCam.copy(worldCamPos);
    runtime.group.worldToLocal(_pArcLocalCam);
  } else {
    _pArcLocalCam.set(0, 0, runtime.radius * 4);
  }

  for (let i = 0; i < runtime.arcs.length; i++) {
    const arc = runtime.arcs[i];
    arc.mat.uniforms.uTime.value = nowSec;

    // Dramatic intermittent high-voltage surge pulsing per bolt
    const burstWave = Math.sin(nowSec * (2.6 + (i % 5) * 0.75) + arc.seedOffset);
    const activeIntensity = burstWave > -0.25 ? 0.85 + Math.max(0, burstWave) * 0.65 : 0.28;
    arc.mat.uniforms.uIntensity.value = activeIntensity;

    const snap = Math.floor(nowSec * arc.strobeHz);
    if (snap !== arc.lastSnap) {
      arc.lastSnap = snap;
      const seed = snap * 23.7 + arc.seedOffset;

      const fStart = computeBrutalElectricPlanetRadiusFactor(arc.startDir.x, arc.startDir.y, arc.startDir.z);
      _pArcFrom.copy(arc.startDir).multiplyScalar(runtime.radius * (fStart + 0.01));

      if (arc.kind === 'streamer') {
        // Outward violent electric bolt blasting into space with randomized jittered tip!
        const reach = arc.streamerReach * (0.86 + orbPseudoRand(seed + 4.1) * 0.28);
        _pArcTo
          .copy(arc.endDir)
          .addScaledVector(_orbWorldUp, (orbPseudoRand(seed + 8.3) - 0.5) * 0.25)
          .normalize()
          .multiplyScalar(reach);
      } else {
        const fEnd = computeBrutalElectricPlanetRadiusFactor(arc.endDir.x, arc.endDir.y, arc.endDir.z);
        _pArcTo.copy(arc.endDir).multiplyScalar(runtime.radius * (fEnd + 0.01));
      }

      _pArcDir.subVectors(_pArcTo, _pArcFrom);
      const len = Math.max(10, _pArcDir.length());
      _pArcDir.divideScalar(len);
      _pArcPerpA.crossVectors(_pArcDir, _orbWorldUp);
      if (_pArcPerpA.lengthSq() < 0.01) _pArcPerpA.set(1, 0, 0);
      _pArcPerpA.normalize();
      _pArcPerpB.crossVectors(_pArcDir, _pArcPerpA).normalize();

      buildOrbMidpointBolt(
        _pArcFrom,
        _pArcTo,
        arc.pts,
        4,
        len * (arc.kind === 'streamer' ? 0.22 : 0.17),
        _pArcPerpA,
        _pArcPerpB,
        seed,
        0
      );

      // For surface-to-surface arches, bow outward clearly above the craggy mountain peaks
      if (arc.kind === 'arch') {
        _pArcMid.copy(arc.startDir).add(arc.endDir).normalize();
        for (let s = 1; s < segs; s++) {
          const u = s / segs;
          const lift = Math.sin(u * Math.PI) * arc.archLift;
          arc.pts[s * 3] += _pArcMid.x * lift;
          arc.pts[s * 3 + 1] += _pArcMid.y * lift;
          arc.pts[s * 3 + 2] += _pArcMid.z * lift;
        }
      }
    }

    const arr = arc.posAttr.array as Float32Array;
    for (let s = 0; s <= segs; s++) {
      const idx = s * 3;
      const px = arc.pts[idx];
      const py = arc.pts[idx + 1];
      const pz = arc.pts[idx + 2];
      const pPrev = Math.max(0, s - 1) * 3;
      const pNext = Math.min(segs, s + 1) * 3;
      _pArcDiff.set(
        arc.pts[pNext] - arc.pts[pPrev],
        arc.pts[pNext + 1] - arc.pts[pPrev + 1],
        arc.pts[pNext + 2] - arc.pts[pPrev + 2]
      );
      if (_pArcDiff.lengthSq() < 1e-6) _pArcDiff.set(0, 1, 0);
      else _pArcDiff.normalize();

      _pArcToCam.set(_pArcLocalCam.x - px, _pArcLocalCam.y - py, _pArcLocalCam.z - pz);
      _pArcSide.crossVectors(_pArcDiff, _pArcToCam);
      if (_pArcSide.lengthSq() < 1e-6) _pArcSide.set(1, 0, 0);
      else _pArcSide.normalize();

      const u = s / segs;
      const taper =
        arc.kind === 'streamer'
          ? (1.0 - u * 0.72) * (0.45 + 0.55 * Math.sin(Math.min(1, u * 4.0) * Math.PI * 0.5))
          : 0.45 + 0.65 * Math.sin(u * Math.PI);
      const w = arc.halfWidth * taper;
      const v0 = s * 6;
      arr[v0] = px - _pArcSide.x * w;
      arr[v0 + 1] = py - _pArcSide.y * w;
      arr[v0 + 2] = pz - _pArcSide.z * w;
      arr[v0 + 3] = px + _pArcSide.x * w;
      arr[v0 + 4] = py + _pArcSide.y * w;
      arr[v0 + 5] = pz + _pArcSide.z * w;
    }
    arc.posAttr.needsUpdate = true;
  }
}

const ORB_LIGHTNING_RIBBON_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const ORB_LIGHTNING_RIBBON_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColorCore;
  uniform vec3 uColorOuter;
  varying vec2 vUv;

  void main() {
    float distFromCenter = abs(vUv.y - 0.5) * 2.0;
    float core = exp(-distFromCenter * distFromCenter * 18.0);
    float innerGlow = exp(-distFromCenter * distFromCenter * 5.2);
    float outerAura = exp(-distFromCenter * distFromCenter * 1.9);
    float pulse = 0.8 + 0.2 * sin(vUv.x * 26.0 - uTime * 38.0);
    float endFade = smoothstep(0.0, 0.06, vUv.x) * smoothstep(1.0, 0.94, vUv.x);
    float alpha = (core * 1.15 + innerGlow * 0.65 + outerAura * 0.28) * uIntensity * pulse * endFade;
    vec3 col = mix(uColorOuter, uColorCore, clamp(core * 1.25 + innerGlow * 0.25, 0.0, 1.0));
    gl_FragColor = vec4(col * (0.95 + core * 0.95), clamp(alpha, 0.0, 1.0));
  }
`;

function orbPseudoRand(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

const _orbSide = new THREE.Vector3();
const _orbDiff = new THREE.Vector3();
const _orbToCam = new THREE.Vector3();
const _orbPerpA = new THREE.Vector3();
const _orbPerpB = new THREE.Vector3();
const _orbStart = new THREE.Vector3();
const _orbEnd = new THREE.Vector3();
const _orbWorldUp = new THREE.Vector3(0, 1, 0);
const _orbLocalCam = new THREE.Vector3();

function buildOrbMidpointBolt(
  from: THREE.Vector3,
  to: THREE.Vector3,
  outPts: Float32Array,
  levels: number,
  initialAmp: number,
  perpA: THREE.Vector3,
  perpB: THREE.Vector3,
  seedBase: number,
  outwardRadius: number
): void {
  const count = 1 << levels;
  outPts[0] = from.x;
  outPts[1] = from.y;
  outPts[2] = from.z;
  outPts[count * 3] = to.x;
  outPts[count * 3 + 1] = to.y;
  outPts[count * 3 + 2] = to.z;

  let step = count;
  let amp = initialAmp;
  let seed = seedBase;
  for (let lv = 0; lv < levels; lv++) {
    const half = step >> 1;
    for (let i = 0; i < count; i += step) {
      const i0 = i * 3;
      const i1 = (i + step) * 3;
      const im = (i + half) * 3;
      let mx = (outPts[i0] + outPts[i1]) * 0.5;
      let my = (outPts[i0 + 1] + outPts[i1 + 1]) * 0.5;
      let mz = (outPts[i0 + 2] + outPts[i1 + 2]) * 0.5;
      const j1 = (orbPseudoRand(seed++) - 0.5) * 2.0 * amp;
      const j2 = (orbPseudoRand(seed++) - 0.5) * 2.0 * amp;
      mx += perpA.x * j1 + perpB.x * j2;
      my += perpA.y * j1 + perpB.y * j2;
      mz += perpA.z * j1 + perpB.z * j2;
      // Keep surface-crawling arcs arcing just outside the crystalline rock silhouette
      const len = Math.hypot(mx, my, mz);
      if (outwardRadius > 0 && len < outwardRadius && len > 1e-4) {
        const push = outwardRadius / len;
        mx *= push;
        my *= push;
        mz *= push;
      }
      outPts[im] = mx;
      outPts[im + 1] = my;
      outPts[im + 2] = mz;
    }
    step = half;
    amp *= 0.52;
  }
}

interface OrbLightningRibbon {
  mesh: THREE.Mesh;
  posAttr: THREE.BufferAttribute;
  mat: THREE.ShaderMaterial;
  pts: Float32Array;
  halfWidth: number;
  startDir: THREE.Vector3;
  endDir: THREE.Vector3;
  shellMult: number;
}

export interface ElectricChargeOrbRuntime {
  group: THREE.Group;
  ribbons: OrbLightningRibbon[];
  coreMat: THREE.MeshPhysicalMaterial;
  haloSprite: THREE.Sprite;
  sparks: THREE.Mesh[];
  baseRadius: number;
  seed: number;
  sparkBoost: number;
  lastSnap: number;
}

export interface ElectricChargeOrbSharedResources {
  coreGeo: THREE.BufferGeometry;
  coreGeos: THREE.BufferGeometry[];
  albedoTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
  roughTex: THREE.CanvasTexture;
  emissiveTex: THREE.CanvasTexture;
  haloTex: THREE.CanvasTexture;
}

const MAP7_ELECTRIC_CORE_URL = '/assets/images/map7_electric_rock_photo_1798599020724.jpg';
let cachedElectricCoreImg: HTMLImageElement | null = null;

function applyElectricCorePhotoToCanvases(
  img: HTMLImageElement,
  albedoTex: THREE.CanvasTexture,
  bumpTex: THREE.CanvasTexture,
  roughTex: THREE.CanvasTexture,
  emissiveTex: THREE.CanvasTexture
): void {
  const aC = albedoTex.image as HTMLCanvasElement;
  const bC = bumpTex.image as HTMLCanvasElement;
  const rC = roughTex.image as HTMLCanvasElement;
  const eC = emissiveTex.image as HTMLCanvasElement;
  const w = aC.width;
  const h = aC.height;
  const aCtx = aC.getContext('2d');
  const bCtx = bC.getContext('2d');
  const rCtx = rC.getContext('2d');
  const eCtx = eC.getContext('2d');
  if (!aCtx || !bCtx || !rCtx || !eCtx) return;

  aCtx.clearRect(0, 0, w, h);
  aCtx.drawImage(img, 0, 0, w, h);
  const src = aCtx.getImageData(0, 0, w, h);
  const aOut = aCtx.createImageData(w, h);
  const bumpData = bCtx.createImageData(w, h);
  const roughData = rCtx.createImageData(w, h);
  const emisData = eCtx.createImageData(w, h);
  const s = src.data;
  const aD = aOut.data;
  const b = bumpData.data;
  const rOut = roughData.data;
  const eOut = emisData.data;

  for (let i = 0; i < s.length; i += 4) {
    const r = s[i];
    const g = s[i + 1];
    const bl = s[i + 2];
    const luma = r * 0.299 + g * 0.587 + bl * 0.114;

    // Preserve authentic dark volcanic iron-basalt meteorite rock coloration & metallic flecks (NO cyan paint!)
    aD[i] = Math.round(THREE.MathUtils.clamp(r * 1.06 + 8, 12, 235));
    aD[i + 1] = Math.round(THREE.MathUtils.clamp(g * 1.06 + 9, 14, 238));
    aD[i + 2] = Math.round(THREE.MathUtils.clamp(bl * 1.08 + 12, 16, 245));
    aD[i + 3] = 255;

    // Extract ONLY narrow ionized blue mineral crevices deep inside fractures for subtle electric crack luminescence
    const elecSignal = Math.max(0, bl * 1.25 + g * 0.18 - r * 1.22);
    const mask = THREE.MathUtils.clamp((elecSignal - 18) / 72, 0, 1);
    const glow = mask * mask;

    const bv = Math.round(THREE.MathUtils.clamp(luma * 1.35 * (1 - mask * 0.65), 10, 255));
    b[i] = bv;
    b[i + 1] = bv;
    b[i + 2] = bv;
    b[i + 3] = 255;

    // Realistic matte volcanic stone with semi-metallic iron mineral glints
    const rv = Math.round(THREE.MathUtils.clamp(228 - (luma / 255) * 115, 78, 242));
    rOut[i] = rv;
    rOut[i + 1] = rv;
    rOut[i + 2] = rv;
    rOut[i + 3] = 255;

    eOut[i] = Math.round(Math.min(255, glow * 85));
    eOut[i + 1] = Math.round(Math.min(255, glow * 205));
    eOut[i + 2] = Math.round(Math.min(255, glow * 255));
    eOut[i + 3] = 255;
  }

  aCtx.putImageData(aOut, 0, 0);
  bCtx.putImageData(bumpData, 0, 0);
  rCtx.putImageData(roughData, 0, 0);
  eCtx.putImageData(emisData, 0, 0);
  albedoTex.needsUpdate = true;
  bumpTex.needsUpdate = true;
  roughTex.needsUpdate = true;
  emissiveTex.needsUpdate = true;
}

/**
 * Generates an authentic rugged sculpted dark iron-basalt space asteroid (smooth-shaded organic ridges,
 * asymmetric rocky lobes & impact craters — ZERO faceted disco-ball triangles!).
 */
function createElectricCrystalRockGeometry(seed: number): THREE.BufferGeometry {
  const rand = makeSeededRand(seed * 73 + 11);
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position;

  const craters: Array<{ nx: number; ny: number; nz: number; rad: number; depth: number }> = [];
  for (let c = 0; c < 6; c++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    craters.push({
      nx: Math.sin(phi) * Math.cos(theta),
      ny: Math.cos(phi),
      nz: Math.sin(phi) * Math.sin(theta),
      rad: 0.24 + rand() * 0.24,
      depth: 0.10 + rand() * 0.12,
    });
  }

  const ax = 0.78 + rand() * 0.48;
  const ay = 0.66 + rand() * 0.42;
  const az = 0.78 + rand() * 0.48;
  const pA = rand() * 6.28;
  const pB = rand() * 6.28;

  const colors = new Float32Array(pos.count * 3);
  const pitCol = new THREE.Color(0x525864);
  const midCol = new THREE.Color(0x9ca4b0);
  const ridgeCol = new THREE.Color(0xd2d8e0);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const ox = pos.getX(i);
    const oy = pos.getY(i);
    const oz = pos.getZ(i);
    const len = Math.hypot(ox, oy, oz) || 1;
    const nx = ox / len;
    const ny = oy / len;
    const nz = oz / len;

    // Asymmetric multi-frequency rocky ridges (non-axis-aligned, natural asteroid silhouette)
    const ridge1 = Math.sin(nx * 2.9 + ny * 2.1 - nz * 1.7 + pA) * 0.16;
    const ridge2 = Math.cos(ny * 4.4 - nx * 3.1 + nz * 2.8 + pB) * 0.095;
    const crag = Math.abs(Math.sin(nx * 6.7 + nz * 5.9 + pA)) * 0.065;

    let craterIndent = 0;
    for (let c = 0; c < craters.length; c++) {
      const cr = craters[c];
      const d = Math.acos(THREE.MathUtils.clamp(nx * cr.nx + ny * cr.ny + nz * cr.nz, -1, 1));
      if (d < cr.rad) {
        const u = d / cr.rad;
        const bowl = (1 - u * u) * cr.depth;
        const rim = Math.exp(-Math.pow((u - 0.88) * 9, 2)) * cr.depth * 0.28;
        craterIndent += bowl - rim;
      }
    }

    const r = Math.max(0.55, 0.96 + ridge1 + ridge2 + crag - craterIndent);
    pos.setXYZ(i, nx * r * ax, ny * r * ay, nz * r * az);

    const t = THREE.MathUtils.clamp((r - 0.72) / 0.48, 0, 1);
    if (t < 0.5) tmp.copy(pitCol).lerp(midCol, t * 2);
    else tmp.copy(midCol).lerp(ridgeCol, (t - 0.5) * 2);
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

export function createElectricChargeOrbSharedResources(
  registerTex: RegisterTexFn
): ElectricChargeOrbSharedResources {
  const size = 512;
  const makeC = (fill: string) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, size, size);
    return c;
  };
  const aC = makeC('#30353e');
  const bC = makeC('#888888');
  const rC = makeC('#c8c8c8');
  const eC = makeC('#000000');

  const wrap = (c: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    return registerTex(t) as THREE.CanvasTexture;
  };
  const albedoTex = wrap(aC, true);
  const bumpTex = wrap(bC, false);
  const roughTex = wrap(rC, false);
  const emissiveTex = wrap(eC, true);

  if (typeof Image !== 'undefined') {
    if (cachedElectricCoreImg && cachedElectricCoreImg.complete && cachedElectricCoreImg.naturalWidth > 0) {
      applyElectricCorePhotoToCanvases(cachedElectricCoreImg, albedoTex, bumpTex, roughTex, emissiveTex);
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedElectricCoreImg = img;
        applyElectricCorePhotoToCanvases(img, albedoTex, bumpTex, roughTex, emissiveTex);
      };
      img.src = MAP7_ELECTRIC_CORE_URL;
    }
  }

  const coreGeos = [
    createElectricCrystalRockGeometry(701),
    createElectricCrystalRockGeometry(719),
    createElectricCrystalRockGeometry(743),
    createElectricCrystalRockGeometry(769),
    createElectricCrystalRockGeometry(797),
    createElectricCrystalRockGeometry(821),
  ];

  return {
    coreGeo: coreGeos[0],
    coreGeos,
    albedoTex,
    bumpTex,
    roughTex,
    emissiveTex,
    haloTex: createRadialGlowTexture(
      registerTex,
      'rgba(186, 234, 255, 0.55)',
      'rgba(56, 189, 248, 0.18)',
      'rgba(30, 58, 138, 0.0)'
    ),
  };
}

/**
 * Map 7 Realistic Charged Iron-Basalt Meteorite: photorealistic dark volcanic asteroid rock
 * with subtle ionized crevice veins and razor-thin intermittent high-voltage surface discharges.
 */
export function createElectricChargeOrb(
  shared: ElectricChargeOrbSharedResources,
  seed: number,
  radius: number
): THREE.Group {
  const g = new THREE.Group();
  const r = Math.max(2.6, radius);
  const rand = makeSeededRand(seed * 53 + 29);

  const coreMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: shared.albedoTex,
    bumpMap: shared.bumpTex,
    bumpScale: 1.95,
    roughnessMap: shared.roughTex,
    roughness: 0.74,
    metalness: 0.34,
    clearcoat: 0.08,
    clearcoatRoughness: 0.62,
    emissive: 0x38bdf8,
    emissiveMap: shared.emissiveTex,
    emissiveIntensity: 0.95,
  });

  const geo = shared.coreGeos[Math.abs(Math.floor(seed)) % shared.coreGeos.length];
  const coreMesh = new THREE.Mesh(geo, coreMat);
  coreMesh.scale.set(
    r * (0.86 + rand() * 0.34),
    r * (0.76 + rand() * 0.34),
    r * (0.86 + rand() * 0.32)
  );
  g.add(coreMesh);

  // Subtle tight electrostatic ionization shimmer (NOT a cartoon glowing orb bubble!)
  const auraSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: shared.haloTex,
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.13,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  auraSprite.scale.setScalar(r * 1.95);
  g.add(auraSprite);

  // 3 crisp razor-thin realistic high-voltage lightning discharge arcs snapping across rock ridges
  const levels = 4; // 16 segments => sharp realistic jagged electric arcs
  const segs = 1 << levels;
  const ribbonPalette: Array<{ core: number; outer: number; hw: number; intensity: number }> = [
    { core: 0xffffff, outer: 0x38bdf8, hw: Math.max(0.15, r * 0.054), intensity: 1.38 },
    { core: 0xf0f9ff, outer: 0x60a5fa, hw: Math.max(0.12, r * 0.044), intensity: 1.18 },
    { core: 0xe0f2fe, outer: 0x818cf8, hw: Math.max(0.10, r * 0.038), intensity: 1.06 },
  ];

  const ribbons: OrbLightningRibbon[] = [];
  for (let i = 0; i < ribbonPalette.length; i++) {
    const cfg = ribbonPalette[i];
    const vertCount = (segs + 1) * 2;
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices: number[] = [];
    for (let s = 0; s <= segs; s++) {
      const u = s / segs;
      uvs[s * 4] = u;
      uvs[s * 4 + 1] = 0;
      uvs[s * 4 + 2] = u;
      uvs[s * 4 + 3] = 1;
      if (s < segs) {
        const a = s * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
    const rbGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(positions, 3);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    rbGeo.setAttribute('position', posAttr);
    rbGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    rbGeo.setIndex(indices);

    const mat = new THREE.ShaderMaterial({
      vertexShader: ORB_LIGHTNING_RIBBON_VERTEX,
      fragmentShader: ORB_LIGHTNING_RIBBON_FRAGMENT,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: cfg.intensity },
        uColorCore: { value: new THREE.Color(cfg.core) },
        uColorOuter: { value: new THREE.Color(cfg.outer) },
      },
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(rbGeo, mat);
    mesh.frustumCulled = false;
    g.add(mesh);

    const a1 = rand() * Math.PI * 2;
    const p1 = Math.acos(2 * rand() - 1);
    const startDir = new THREE.Vector3(Math.sin(p1) * Math.cos(a1), Math.cos(p1), Math.sin(p1) * Math.sin(a1));
    const endDir = startDir
      .clone()
      .negate()
      .add(new THREE.Vector3((rand() - 0.5) * 0.95, (rand() - 0.5) * 0.95, (rand() - 0.5) * 0.95))
      .normalize();

    ribbons.push({
      mesh,
      posAttr,
      mat,
      pts: new Float32Array((segs + 1) * 3),
      halfWidth: cfg.hw,
      startDir,
      endDir,
      shellMult: 1.12 + (i % 2) * 0.14,
    });
  }

  // Tiny pinpoint contact arc sparks where bolts touch iron-rich rock facets
  const sparkGeo = new THREE.OctahedronGeometry(Math.max(0.11, r * 0.032), 0);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: 0xe0faff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const sparks: THREE.Mesh[] = [];
  for (let k = 0; k < 2; k++) {
    const sp = new THREE.Mesh(sparkGeo, sparkMat);
    g.add(sp);
    sparks.push(sp);
  }

  const runtime: ElectricChargeOrbRuntime = {
    group: g,
    ribbons,
    coreMat,
    haloSprite: auraSprite,
    sparks,
    baseRadius: r,
    seed,
    sparkBoost: 0,
    lastSnap: -1,
  };
  g.userData.electricChargeOrb = runtime;
  updateElectricChargeOrb(runtime, seed * 0.13);

  return g;
}

export function updateElectricChargeOrb(
  runtime: ElectricChargeOrbRuntime,
  nowSec: number,
  camWorldPos?: THREE.Vector3
): void {
  const boost = runtime.sparkBoost;
  const r = runtime.baseRadius;
  const flicker = 0.65 + 0.35 * Math.sin(nowSec * 16.0 + runtime.seed * 2.1);
  runtime.coreMat.emissiveIntensity = 0.65 + flicker * 0.45 + boost * 1.15;
  const sm = runtime.haloSprite.material as THREE.SpriteMaterial;
  sm.opacity = Math.min(0.45, 0.08 + flicker * 0.06 + boost * 0.28);
  runtime.haloSprite.scale.setScalar(r * (1.88 + flicker * 0.10 + boost * 0.55));

  // Crisp realistic ~18 Hz electrostatic discharge snapping
  const snapIndex = Math.floor(nowSec * 18.0 + runtime.seed * 0.73);
  const segs = 16;

  if (camWorldPos) {
    _orbLocalCam.copy(camWorldPos);
    runtime.group.worldToLocal(_orbLocalCam);
  } else {
    _orbLocalCam.set(0, r * 1.5, r * 4.5);
  }

  for (let i = 0; i < runtime.ribbons.length; i++) {
    const rb = runtime.ribbons[i];
    rb.mat.uniforms.uTime.value = nowSec;
    // Realistic intermittent high-voltage arc bursts clearly readable against dark iron-basalt rock
    const burst = Math.sin(nowSec * (5.2 + i * 2.9) + runtime.seed * 1.7 + i * 2.4);
    const arcVisible = boost > 0.08 || i === 0 || burst > -0.45;
    rb.mesh.visible = arcVisible;
    if (!arcVisible) continue;
    const burstGain = boost > 0.08 ? 1.45 + boost * 0.72 : 1.02 + Math.max(0, burst) * 0.62;
    rb.mat.uniforms.uIntensity.value = burstGain;

    const snapSeed = snapIndex * 37.3 + runtime.seed * 19.1 + i * 113.7;
    if (snapIndex !== runtime.lastSnap) {
      const a1 = orbPseudoRand(snapSeed + 1.3) * Math.PI * 2;
      const p1 = Math.acos(2 * orbPseudoRand(snapSeed + 2.7) - 1);
      rb.startDir.set(Math.sin(p1) * Math.cos(a1), Math.cos(p1), Math.sin(p1) * Math.sin(a1));
      const a2 = a1 + Math.PI * (0.55 + orbPseudoRand(snapSeed + 4.1) * 0.90);
      const p2 = Math.acos(THREE.MathUtils.clamp(-Math.cos(p1) + (orbPseudoRand(snapSeed + 5.9) - 0.5) * 0.95, -1, 1));
      rb.endDir.set(Math.sin(p2) * Math.cos(a2), Math.cos(p2), Math.sin(p2) * Math.sin(a2));
    }

    _orbStart.copy(rb.startDir).multiplyScalar(r * 0.98);
    _orbEnd.copy(rb.endDir).multiplyScalar(r * 0.98);
    _orbDiff.subVectors(_orbEnd, _orbStart);
    const dist = Math.max(0.5, _orbDiff.length());
    _orbDiff.divideScalar(dist);
    _orbPerpA.crossVectors(_orbDiff, _orbWorldUp);
    if (_orbPerpA.lengthSq() < 0.01) _orbPerpA.set(1, 0, 0);
    _orbPerpA.normalize();
    _orbPerpB.crossVectors(_orbDiff, _orbPerpA).normalize();

    buildOrbMidpointBolt(
      _orbStart,
      _orbEnd,
      rb.pts,
      4,
      dist * (0.24 + boost * 0.07),
      _orbPerpA,
      _orbPerpB,
      snapSeed + 9.0,
      r * rb.shellMult
    );

    const arr = rb.posAttr.array as Float32Array;
    for (let s = 0; s <= segs; s++) {
      const idx = s * 3;
      const px = rb.pts[idx];
      const py = rb.pts[idx + 1];
      const pz = rb.pts[idx + 2];
      const prevIdx = Math.max(0, s - 1) * 3;
      const nextIdx = Math.min(segs, s + 1) * 3;
      _orbDiff.set(
        rb.pts[nextIdx] - rb.pts[prevIdx],
        rb.pts[nextIdx + 1] - rb.pts[prevIdx + 1],
        rb.pts[nextIdx + 2] - rb.pts[prevIdx + 2]
      );
      if (_orbDiff.lengthSq() < 1e-6) _orbDiff.set(0, 1, 0);
      else _orbDiff.normalize();

      _orbToCam.set(_orbLocalCam.x - px, _orbLocalCam.y - py, _orbLocalCam.z - pz);
      _orbSide.crossVectors(_orbDiff, _orbToCam);
      if (_orbSide.lengthSq() < 1e-6) _orbSide.copy(_orbPerpA);
      else _orbSide.normalize();

      const u = s / segs;
      const w = rb.halfWidth * (0.38 + 0.62 * Math.sin(u * Math.PI)) * (1 + boost * 0.25);
      const v0 = s * 6;
      arr[v0] = px - _orbSide.x * w;
      arr[v0 + 1] = py - _orbSide.y * w;
      arr[v0 + 2] = pz - _orbSide.z * w;
      arr[v0 + 3] = px + _orbSide.x * w;
      arr[v0 + 4] = py + _orbSide.y * w;
      arr[v0 + 5] = pz + _orbSide.z * w;
    }
    rb.posAttr.needsUpdate = true;
  }

  if (runtime.ribbons.length > 0 && runtime.sparks.length >= 2) {
    runtime.sparks[0].position.copy(runtime.ribbons[0].startDir).multiplyScalar(r * 1.0);
    runtime.sparks[0].rotation.set(nowSec * 14, nowSec * 11, nowSec * 7);
    runtime.sparks[0].scale.setScalar(0.55 + orbPseudoRand(snapIndex + 3.0) * 0.55 + boost * 0.45);
    runtime.sparks[1].position.copy(runtime.ribbons[0].endDir).multiplyScalar(r * 1.0);
    runtime.sparks[1].rotation.set(-nowSec * 12, nowSec * 16, nowSec * 9);
    runtime.sparks[1].scale.setScalar(0.55 + orbPseudoRand(snapIndex + 9.0) * 0.55 + boost * 0.45);
  }

  runtime.lastSnap = snapIndex;
}

// ============================================================================
// 3. MAP 8 — INDUSTRIAL TRASH / RECYCLING PLANET + REALISTIC FLYING SPACE JUNK
// ============================================================================

export const TRASH_PLANET_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayTex;
  uniform vec3 uSunDir;
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  vec2 rot2d(vec2 p, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  }

  float hash13t(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }

  float vnoiseT(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash13t(i + vec3(0,0,0)), hash13t(i + vec3(1,0,0)), f.x),
          mix(hash13t(i + vec3(0,1,0)), hash13t(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash13t(i + vec3(0,0,1)), hash13t(i + vec3(1,0,1)), f.x),
          mix(hash13t(i + vec3(0,1,1)), hash13t(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }

  // Non-mirrored seamless tile sample keeping crisp center details with zero butterfly seams
  vec3 sampleTrashTile(sampler2D tex, vec2 uv) {
    vec2 f = fract(uv);
    vec2 uvA = mix(vec2(0.04), vec2(0.96), f);
    vec2 uvB = mix(vec2(0.04), vec2(0.96), fract(rot2d(f, 0.73) + vec2(0.41, 0.63)));
    vec2 e = smoothstep(0.0, 0.22, f) * smoothstep(1.0, 0.78, f);
    return mix(texture2D(tex, uvB).rgb, texture2D(tex, uvA).rgb, clamp(e.x * e.y, 0.0, 1.0));
  }

  vec3 sampleTrashTriplanar(sampler2D tex, vec3 nDir, float scale, float rotAng) {
    vec3 w = pow(abs(nDir), vec3(4.0));
    w /= max(0.0001, w.x + w.y + w.z);
    vec2 uvX = rot2d(nDir.zy * scale, rotAng) + vec2(0.13, 0.29);
    vec2 uvY = rot2d(nDir.xz * scale, rotAng + 1.07) + vec2(0.47, 0.11);
    vec2 uvZ = rot2d(nDir.xy * scale, rotAng - 0.64) + vec2(0.31, 0.59);
    return sampleTrashTile(tex, uvX) * w.x
         + sampleTrashTile(tex, uvY) * w.y
         + sampleTrashTile(tex, uvZ) * w.z;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    float spin = uTime * 0.0026;
    float cs = cos(spin);
    float sn = sin(spin);
    vec3 pDir = normalize(vec3(N.x * cs - N.z * sn, N.y, N.x * sn + N.z * cs));

    // Domain warp eliminates visible grid repetition across the orbital junkyard planet
    vec3 warp = vec3(
      vnoiseT(pDir * 3.1 + vec3(1.2, 4.7, 2.3)),
      vnoiseT(pDir * 3.1 + vec3(5.8, 0.4, 3.9)),
      vnoiseT(pDir * 3.1 + vec3(2.5, 6.1, 8.2))
    ) - 0.5;
    vec3 warped = normalize(pDir + warp * 0.14);

    // 3 non-commensurate scales + rotated axes for rich non-repeating planetary landfills
    vec3 scrapFine = sampleTrashTriplanar(uDayTex, warped, 1.38, 0.35);
    vec3 scrapMid = sampleTrashTriplanar(uDayTex, normalize(vec3(warped.z, warped.y, -warped.x)), 0.72, 1.84);
    vec3 scrapMacro = sampleTrashTriplanar(uDayTex, normalize(vec3(-warped.y, warped.z, warped.x)), 0.36, 2.61);

    float regionA = smoothstep(0.28, 0.72, vnoiseT(pDir * 2.6 + vec3(3.3, 1.1, 4.2)));
    float regionB = smoothstep(0.32, 0.76, vnoiseT(pDir * 5.8 + vec3(7.1, 2.4, 0.9)));
    vec3 scrapTex = mix(scrapFine, scrapMid, regionB * 0.48);
    scrapTex = mix(scrapTex, scrapMacro * 0.92 + scrapFine * 0.08, regionA * 0.38);

    // Regional industrial biome tinting: oxidized rust heaps, ash dumps, crushed steel plates & dark slag basins
    float biomeNoise = vnoiseT(pDir * 4.1 + vec3(0.7, 3.8, 6.1));
    vec3 rustTint = vec3(1.08, 0.86, 0.72);
    vec3 steelTint = vec3(0.84, 0.90, 0.96);
    vec3 ashTint = vec3(0.76, 0.73, 0.68);
    vec3 biomeTint = mix(rustTint, steelTint, smoothstep(0.32, 0.68, biomeNoise));
    biomeTint = mix(biomeTint, ashTint, smoothstep(0.62, 0.92, regionA));
    scrapTex *= biomeTint;

    // Deep high-relief canyon & trash mountain bump gradient + valley AO
    float eps = 0.0085;
    float hC = dot(scrapFine, vec3(0.3, 0.59, 0.11));
    float hX = dot(sampleTrashTriplanar(uDayTex, normalize(warped + vec3(eps, 0.0, 0.0)), 1.38, 0.35), vec3(0.3, 0.59, 0.11));
    float hY = dot(sampleTrashTriplanar(uDayTex, normalize(warped + vec3(0.0, eps, 0.0)), 1.38, 0.35), vec3(0.3, 0.59, 0.11));
    vec3 bumpedN = normalize(N + vec3((hC - hX) * 4.6, (hC - hY) * 4.6, 0.0));
    float valleyAO = mix(0.42, 1.0, smoothstep(0.08, 0.68, hC));

    float ndl = dot(bumpedN, L);
    float diffuse = max(0.0, ndl);
    float daySide = smoothstep(-0.22, 0.44, ndl);

    // Realistic patchy metallic glints off crushed hull plates & foil mounds
    vec3 H = normalize(L + V);
    float glintMask = smoothstep(0.46, 0.80, vnoiseT(pDir * 11.5)) * valleyAO;
    float metalGlint = pow(max(0.0, dot(bumpedN, H)), 28.0) * 0.32 * daySide * glintMask;

    // Sparse smoldering waste-incinerator furnace clusters visible on dusk/dark limb
    float warmDiff = scrapFine.r - scrapFine.b;
    float orangeCore = warmDiff * smoothstep(0.58, 0.94, scrapFine.r) * smoothstep(0.20, 0.50, scrapFine.r - scrapFine.g * 0.55);
    float furnaceCluster = smoothstep(0.48, 0.78, vnoiseT(pDir * 7.4 + vec3(2.1, 5.4, 1.7)));
    float furnaceGlow = smoothstep(0.18, 0.46, orangeCore) * furnaceCluster;
    float flicker = 0.82 + 0.18 * sin(uTime * 3.1 + pDir.x * 13.0 + pDir.z * 9.0);

    vec3 litScrap = scrapTex * valleyAO * (0.11 + 1.04 * diffuse) + vec3(0.86, 0.78, 0.68) * metalGlint;
    litScrap += vec3(1.0, 0.42, 0.06) * furnaceGlow * (0.95 + 1.15 * (1.0 - daySide)) * flicker;

    // Subtle dusty amber-grey industrial smog haze hugging the outer rim
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float smogBand = pow(1.0 - ndv, 2.9);
    float smogWisp = 0.75 + 0.25 * vnoiseT(pDir * 4.5 + vec3(uTime * 0.01, 0.0, 0.0));
    vec3 smogColor = mix(vec3(0.24, 0.20, 0.17), vec3(0.68, 0.56, 0.42), daySide);
    vec3 col = mix(litScrap, smogColor, smogBand * smogWisp * (0.14 + 0.34 * daySide));

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const TRASH_ATMO_OUTER_FRAGMENT = /* glsl */ `
  uniform vec3 uSunDir;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;
  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 L = normalize(uSunDir);
    float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
    float daySide = smoothstep(-0.35, 0.65, dot(-N, L));
    float halo = pow(clamp(1.0 - ndv, 0.0, 1.0), 4.2) * smoothstep(0.0, 0.44, ndv);
    vec3 col = mix(vec3(0.32, 0.24, 0.16), vec3(0.66, 0.52, 0.36), daySide);
    gl_FragColor = vec4(col, clamp(halo * (0.14 + 0.22 * daySide), 0.0, 0.30));
  }
`;

export interface SpaceJunkSharedResources {
  garbageBagMat: THREE.MeshStandardMaterial;
  garbageBagBlueMat: THREE.MeshStandardMaterial;
  takeoutBoxMat: THREE.MeshStandardMaterial;
  foodPackMat: THREE.MeshStandardMaterial;
  tetrapakOrangeMat: THREE.MeshStandardMaterial;
  tetrapakBerryMat: THREE.MeshStandardMaterial;
  chipsRedMat: THREE.MeshStandardMaterial;
  chipsBlueMat: THREE.MeshStandardMaterial;
  sodaCanRedMat: THREE.MeshStandardMaterial;
  sodaCanCyanMat: THREE.MeshStandardMaterial;
  petBottleMat: THREE.MeshPhysicalMaterial;
  bottleCapMat: THREE.MeshStandardMaterial;
  paperCupMat: THREE.MeshStandardMaterial;
  cellophaneMat: THREE.MeshPhysicalMaterial;
  groceryBagMat: THREE.MeshPhysicalMaterial;
  silverFoilWrapMat: THREE.MeshStandardMaterial;
  rocketHullMat: THREE.MeshStandardMaterial;
  goldFoilMat: THREE.MeshStandardMaterial;
  satCircuitMat: THREE.MeshStandardMaterial;
  solarCellMat: THREE.MeshPhysicalMaterial;
  nozzleMat: THREE.MeshStandardMaterial;
  darkSteelMat: THREE.MeshStandardMaterial;
  brushedAlumMat: THREE.MeshStandardMaterial;
  cableMat: THREE.MeshStandardMaterial;
  boxGeo: THREE.BoxGeometry;
  crinkledPouchGeo: THREE.BoxGeometry;
  tornSheetGeo: THREE.PlaneGeometry;
  groceryBagGeo: THREE.BufferGeometry;
  petBottleGeo: THREE.LatheGeometry;
  sodaCanGeo: THREE.LatheGeometry;
  paperCupGeo: THREE.CylinderGeometry;
  cylGeo: THREE.CylinderGeometry;
  fairingGeo: THREE.CylinderGeometry;
  nozzleGeo: THREE.CylinderGeometry;
  dishGeo: THREE.LatheGeometry;
  domeCapGeo: THREE.SphereGeometry;
  lumpBagGeo: THREE.IcosahedronGeometry;
  strapGeo: THREE.TorusGeometry;
  handleLoopGeo: THREE.TorusGeometry;
}

const MAP8_WASTE_URLS = {
  bag: '/assets/images/map8_garbage_bag_hd_1798508267167.jpg',
  rocket: '/assets/images/map8_rocket_debris_hd_1798509766296.jpg',
  chipsFront: '/assets/images/map8_chips_bag_front_1798601144464.jpg',
  chipsFoil: '/assets/images/map8_chips_foil_photo_1798599023727.jpg',
  foodPack: '/assets/images/map8_food_pack_photo_1798601143776.jpg',
  cellophane: '/assets/images/map8_cellophane_photo_1798599021288.jpg',
  satellite: '/assets/images/map8_satellite_hull_photo_1798599021530.jpg',
} as const;

const cachedWasteImgs = new Map<string, HTMLImageElement>();

function applyWastePhotoToPbr(
  img: HTMLImageElement,
  albedoTex: THREE.CanvasTexture,
  bumpTex: THREE.CanvasTexture,
  roughTex: THREE.CanvasTexture,
  bumpContrast: number,
  roughMin: number,
  roughMax: number,
  cropFrac = 0
): void {
  const aC = albedoTex.image as HTMLCanvasElement;
  const bC = bumpTex.image as HTMLCanvasElement;
  const rC = roughTex.image as HTMLCanvasElement;
  const w = aC.width;
  const h = aC.height;
  const aCtx = aC.getContext('2d');
  const bCtx = bC.getContext('2d');
  const rCtx = rC.getContext('2d');
  if (!aCtx || !bCtx || !rCtx) return;

  aCtx.clearRect(0, 0, w, h);
  if (cropFrac > 0 && img.naturalWidth > 0 && img.naturalHeight > 0) {
    const sx = img.naturalWidth * cropFrac;
    const sy = img.naturalHeight * cropFrac;
    const sw = img.naturalWidth * (1 - cropFrac * 2);
    const sh = img.naturalHeight * (1 - cropFrac * 2);
    aCtx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  } else {
    aCtx.drawImage(img, 0, 0, w, h);
  }
  const src = aCtx.getImageData(0, 0, w, h);
  const bData = bCtx.createImageData(w, h);
  const rData = rCtx.createImageData(w, h);
  const s = src.data;

  for (let i = 0; i < s.length; i += 4) {
    const luma = s[i] * 0.299 + s[i + 1] * 0.587 + s[i + 2] * 0.114;
    const norm = THREE.MathUtils.clamp((luma - 18) / 205, 0, 1);
    const bv = Math.round(THREE.MathUtils.clamp(Math.pow(norm, bumpContrast) * 255, 10, 255));
    bData.data[i] = bv;
    bData.data[i + 1] = bv;
    bData.data[i + 2] = bv;
    bData.data[i + 3] = 255;

    const rv = Math.round(THREE.MathUtils.lerp(roughMax, roughMin, norm));
    rData.data[i] = rv;
    rData.data[i + 1] = rv;
    rData.data[i + 2] = rv;
    rData.data[i + 3] = 255;
  }

  bCtx.putImageData(bData, 0, 0);
  rCtx.putImageData(rData, 0, 0);
  albedoTex.needsUpdate = true;
  bumpTex.needsUpdate = true;
  roughTex.needsUpdate = true;
}

function createWastePbrSet(
  registerTex: RegisterTexFn,
  url: string,
  fallbackHex: string,
  repeatX: number,
  repeatY: number,
  bumpContrast: number,
  roughMin: number,
  roughMax: number,
  cropFrac = 0,
  texSize = 384
): { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture; rough: THREE.CanvasTexture } {
  const size = texSize;
  const makeC = (fill: string) => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, size, size);
    }
    return c;
  };
  const wrap = (c: HTMLCanvasElement, isColor: boolean) => {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeatX, repeatY);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    return registerTex(t) as THREE.CanvasTexture;
  };
  const albedo = wrap(makeC(fallbackHex), true);
  const bump = wrap(makeC('#808080'), false);
  const rough = wrap(makeC('#b8b8b8'), false);

  if (typeof Image !== 'undefined') {
    const cached = cachedWasteImgs.get(url);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      applyWastePhotoToPbr(cached, albedo, bump, rough, bumpContrast, roughMin, roughMax, cropFrac);
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedWasteImgs.set(url, img);
        applyWastePhotoToPbr(img, albedo, bump, rough, bumpContrast, roughMin, roughMax, cropFrac);
      };
      img.src = url;
    }
  }
  return { albedo, bump, rough };
}

function makeCanvasTex(
  registerTex: RegisterTexFn,
  w: number,
  h: number,
  isColor: boolean,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return registerTex(t) as THREE.CanvasTexture;
}

function createSodaCanTexture(
  registerTex: RegisterTexFn,
  mainHex: string,
  stripeHex: string,
  title: string
): THREE.CanvasTexture {
  return makeCanvasTex(registerTex, 256, 256, true, (ctx, w, h) => {
    ctx.fillStyle = mainHex;
    ctx.fillRect(0, 0, w, h);
    // Silver aluminum top & bottom bevel rims
    ctx.fillStyle = '#d4dce4';
    ctx.fillRect(0, 0, w, 22);
    ctx.fillRect(0, h - 18, w, 18);
    // Crisp white/silver graphic wave
    ctx.fillStyle = stripeHex;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.34);
    ctx.bezierCurveTo(w * 0.33, h * 0.16, w * 0.66, h * 0.56, w, h * 0.32);
    ctx.lineTo(w, h * 0.58);
    ctx.bezierCurveTo(w * 0.66, h * 0.78, w * 0.33, h * 0.38, 0, h * 0.60);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '900 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, w * 0.5, h * 0.47);
  });
}

function createTakeoutBoxTexture(registerTex: RegisterTexFn): THREE.CanvasTexture {
  return makeCanvasTex(registerTex, 512, 512, true, (ctx, w, h) => {
    ctx.fillStyle = '#d6b385';
    ctx.fillRect(0, 0, w, h);
    // Subtle kraft cardboard fiber speckles
    const rand = makeSeededRand(814);
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = rand() > 0.5 ? 'rgba(110,74,40,0.16)' : 'rgba(248,232,204,0.16)';
      ctx.fillRect(rand() * w, rand() * h, 4 + rand() * 14, 2);
    }
    // Classic red & cream pizza/takeout lid print
    ctx.strokeStyle = '#c42929';
    ctx.lineWidth = 14;
    ctx.strokeRect(32, 32, w - 64, h - 64);
    ctx.fillStyle = '#f8eedc';
    ctx.fillRect(46, 46, w - 92, h - 92);
    ctx.fillStyle = '#c42929';
    ctx.fillRect(46, 178, w - 92, 118);
    ctx.fillStyle = '#fff5e0';
    ctx.font = '900 66px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('HOT FOOD', w * 0.5, 238);
    // Subtle grease spot & fold crease
    const g = ctx.createRadialGradient(w * 0.34, h * 0.72, 6, w * 0.34, h * 0.72, 74);
    g.addColorStop(0, 'rgba(128,84,38,0.28)');
    g.addColorStop(1, 'rgba(128,84,38,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function createTetrapakTexture(
  registerTex: RegisterTexFn,
  bandHex: string,
  fruitHex: string,
  label: string
): THREE.CanvasTexture {
  return makeCanvasTex(registerTex, 256, 256, true, (ctx, w, h) => {
    ctx.fillStyle = '#f6f5ef';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = bandHex;
    ctx.fillRect(0, 0, w, h * 0.42);
    ctx.fillStyle = fruitHex;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.66, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, w * 0.5, h * 0.22);
    // Fold seam line
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, w - 4, h - 4);
  });
}

function createSolarCellTexture(registerTex: RegisterTexFn): THREE.CanvasTexture {
  return makeCanvasTex(registerTex, 512, 512, true, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#0d224c');
    bg.addColorStop(0.5, '#173b7a');
    bg.addColorStop(1, '#0b1c3e');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Individual silicon wafer cells & silver busbar grid
    const cols = 4;
    const rows = 8;
    const cw = w / cols;
    const ch = h / rows;
    ctx.strokeStyle = '#9cc4e8';
    ctx.lineWidth = 3;
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath();
      ctx.moveTo(c * cw, 0);
      ctx.lineTo(c * cw, h);
      ctx.stroke();
    }
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * ch);
      ctx.lineTo(w, r * ch);
      ctx.stroke();
    }
    // Fine metallic collector fingers inside each PV cell
    ctx.strokeStyle = 'rgba(195,224,255,0.45)';
    ctx.lineWidth = 1.2;
    for (let c = 0; c < cols; c++) {
      const bx1 = c * cw + cw * 0.3;
      const bx2 = c * cw + cw * 0.7;
      ctx.beginPath();
      ctx.moveTo(bx1, 0);
      ctx.lineTo(bx1, h);
      ctx.moveTo(bx2, 0);
      ctx.lineTo(bx2, h);
      ctx.stroke();
    }
    // Micrometeoroid impact shatter crack across one cell
    ctx.strokeStyle = 'rgba(235,246,255,0.82)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(190, 210);
    ctx.lineTo(255, 255);
    ctx.lineTo(315, 232);
    ctx.moveTo(255, 255);
    ctx.lineTo(222, 330);
    ctx.moveTo(255, 255);
    ctx.lineTo(295, 315);
    ctx.stroke();
  });
}

function createKaptonGoldTextures(registerTex: RegisterTexFn): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const albedo = makeCanvasTex(registerTex, 512, 512, true, (ctx, w, h) => {
    ctx.fillStyle = '#d99a1e';
    ctx.fillRect(0, 0, w, h);
    const rand = makeSeededRand(887);
    // Crinkled multi-layer insulation (MLI) quilted foil facets
    for (let i = 0; i < 180; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const s = 26 + rand() * 58;
      ctx.fillStyle =
        rand() > 0.45
          ? `rgba(255,216,96,${0.18 + rand() * 0.34})`
          : `rgba(125,74,10,${0.16 + rand() * 0.30})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * s, y + (rand() - 0.5) * s);
      ctx.lineTo(x + (rand() - 0.5) * s, y + (rand() - 0.5) * s);
      ctx.closePath();
      ctx.fill();
    }
    // Kapton seam tape lines
    ctx.strokeStyle = 'rgba(255,235,155,0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.moveTo(w * 0.5, 0);
    ctx.lineTo(w * 0.5, h);
    ctx.stroke();
  });

  const bump = makeCanvasTex(registerTex, 256, 256, false, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    const rand = makeSeededRand(889);
    for (let i = 0; i < 160; i++) {
      const x = rand() * w;
      const y = rand() * h;
      const s = 18 + rand() * 44;
      const lum = Math.floor(60 + rand() * 175);
      ctx.fillStyle = `rgb(${lum},${lum},${lum})`;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (rand() - 0.5) * s, y + (rand() - 0.5) * s);
      ctx.lineTo(x + (rand() - 0.5) * s, y + (rand() - 0.5) * s);
      ctx.closePath();
      ctx.fill();
    }
  });
  return { albedo, bump };
}

function createSatCircuitTexture(registerTex: RegisterTexFn): THREE.CanvasTexture {
  return makeCanvasTex(registerTex, 512, 512, true, (ctx, w, h) => {
    ctx.fillStyle = '#124a36';
    ctx.fillRect(0, 0, w, h);
    // Gold PCB circuit bus traces
    ctx.strokeStyle = '#d4aa42';
    ctx.lineWidth = 3;
    for (let i = 1; i < 12; i++) {
      const p = (i / 12) * w;
      ctx.beginPath();
      ctx.moveTo(20, p);
      ctx.lineTo(w * 0.42, p);
      ctx.lineTo(w * 0.52, p + 18);
      ctx.lineTo(w - 20, p + 18);
      ctx.stroke();
    }
    // Black IC microchips & metallic capacitors
    const chips: Array<[number, number, number, number]> = [
      [84, 72, 110, 92],
      [295, 96, 126, 86],
      [112, 268, 134, 112],
      [310, 290, 96, 118],
    ];
    for (const [x, y, cw, ch] of chips) {
      ctx.fillStyle = '#1c2026';
      ctx.fillRect(x, y, cw, ch);
      ctx.strokeStyle = '#c8d2dc';
      ctx.lineWidth = 3;
      ctx.strokeRect(x, y, cw, ch);
    }
    // Outer brushed aluminum avionics bay bezel
    ctx.strokeStyle = '#9aa6b4';
    ctx.lineWidth = 22;
    ctx.strokeRect(11, 11, w - 22, h - 22);
  });
}

function createCellophaneTextures(registerTex: RegisterTexFn): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const albedo = makeCanvasTex(registerTex, 512, 512, true, (ctx, w, h) => {
    ctx.fillStyle = '#d8e8f5';
    ctx.fillRect(0, 0, w, h);
    const rand = makeSeededRand(904);
    // Crisp high-contrast crinkled plastic specular fold lines
    for (let i = 0; i < 90; i++) {
      const x0 = rand() * w;
      const y0 = rand() * h;
      const x1 = x0 + (rand() - 0.5) * 210;
      const y1 = y0 + (rand() - 0.5) * 210;
      ctx.strokeStyle =
        rand() > 0.35
          ? `rgba(255,255,255,${0.28 + rand() * 0.45})`
          : `rgba(110,148,182,${0.22 + rand() * 0.25})`;
      ctx.lineWidth = 1.5 + rand() * 5.5;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    }
  });
  const bump = makeCanvasTex(registerTex, 256, 256, false, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    const rand = makeSeededRand(905);
    for (let i = 0; i < 110; i++) {
      const lum = Math.floor(40 + rand() * 210);
      ctx.strokeStyle = `rgb(${lum},${lum},${lum})`;
      ctx.lineWidth = 2 + rand() * 6;
      ctx.beginPath();
      const x0 = rand() * w;
      const y0 = rand() * h;
      ctx.moveTo(x0, y0);
      ctx.lineTo(x0 + (rand() - 0.5) * 110, y0 + (rand() - 0.5) * 110);
      ctx.stroke();
    }
  });
  return { albedo, bump };
}

function createLumpyGarbageBagGeometry(): THREE.IcosahedronGeometry {
  const geo = new THREE.IcosahedronGeometry(0.5, 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.sqrt(x * x + y * y + z * z) || 1;
    const nx = x / r;
    const ny = y / r;
    const nz = z / r;
    const lumps =
      Math.sin(nx * 5.2 + nz * 3.8) * 0.095 +
      Math.cos(ny * 4.7 - nx * 4.1) * 0.08 +
      Math.sin(nz * 6.5 + ny * 3.1) * 0.055;
    const pinchTop = ny > 0.55 ? 1.0 - (ny - 0.55) * 0.58 : 1.0;
    const flatBase = ny < -0.55 ? -0.55 + (ny + 0.55) * 0.35 : ny;
    const s = 1.0 + lumps;
    pos.setXYZ(i, x * s * pinchTop, flatBase * 0.5 * (1.0 + lumps * 0.55), z * s * pinchTop);
  }
  geo.computeVertexNormals();
  return geo;
}

function createCrinkledPouchGeometry(): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(1.0, 0.30, 1.38, 7, 3, 9);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const edgePinch = Math.exp(-Math.pow((Math.abs(z) - 0.69) * 14, 2));
    const puff = Math.cos(x * 2.4) * Math.cos(z * 1.85) * 0.28;
    const crinkle =
      Math.sin(x * 15.0 + z * 10.5) * 0.042 + Math.cos(z * 18.0 - x * 12.5) * 0.032;
    pos.setXYZ(
      i,
      x * (1.0 + edgePinch * 0.07),
      y * (1.0 - edgePinch * 0.78 + Math.abs(puff)) + crinkle,
      z
    );
  }
  geo.computeVertexNormals();
  return geo;
}

function createTornPlasticSheetGeometry(): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(1.5, 1.25, 9, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const wave =
      Math.sin(x * 4.5 + y * 2.1) * 0.24 +
      Math.cos(y * 5.8 - x * 3.4) * 0.15 +
      Math.sin((x + y) * 9.5) * 0.065;
    pos.setXYZ(i, x, y, wave);
  }
  geo.computeVertexNormals();
  return geo;
}

function createPetBottleGeometry(): THREE.LatheGeometry {
  // Authentic ribbed clear PET plastic water bottle profile
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -0.58),
    new THREE.Vector2(0.24, -0.56),
    new THREE.Vector2(0.28, -0.46),
    new THREE.Vector2(0.25, -0.34),
    new THREE.Vector2(0.28, -0.22),
    new THREE.Vector2(0.24, -0.10),
    new THREE.Vector2(0.27, 0.02),
    new THREE.Vector2(0.25, 0.14),
    new THREE.Vector2(0.27, 0.26),
    new THREE.Vector2(0.22, 0.37),
    new THREE.Vector2(0.11, 0.48),
    new THREE.Vector2(0.105, 0.56),
    new THREE.Vector2(0.12, 0.57),
    new THREE.Vector2(0.10, 0.59),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  geo.computeVertexNormals();
  return geo;
}

function createDentedSodaCanGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.01, -0.44),
    new THREE.Vector2(0.23, -0.44),
    new THREE.Vector2(0.28, -0.36),
    new THREE.Vector2(0.28, 0.34),
    new THREE.Vector2(0.23, 0.43),
    new THREE.Vector2(0.21, 0.44),
    new THREE.Vector2(0.01, 0.41),
  ];
  const geo = new THREE.LatheGeometry(pts, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r < 0.05) continue;
    const ang = Math.atan2(z, x);
    const crush = Math.max(0, Math.cos(ang - 0.5)) * Math.exp(-Math.pow(y * 3.8, 2)) * 0.28;
    const nr = r * (1.0 - crush);
    pos.setXYZ(i, (x / r) * nr, y, (z / r) * nr);
  }
  geo.computeVertexNormals();
  return geo;
}

function createBillowingGroceryBagGeometry(): THREE.BufferGeometry {
  // Open-top crinkled plastic shopping bag pouch
  const geo = new THREE.CylinderGeometry(0.46, 0.38, 1.02, 18, 6, true);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ang = Math.atan2(z, x);
    // Flatten slightly into a shopping bag silhouette + crinkled billows
    const squeezeZ = 0.64;
    const crinkle =
      1.0 +
      Math.sin(ang * 5.0 + y * 6.0) * 0.14 +
      Math.cos(y * 9.0 - ang * 3.0) * 0.08;
    // Dip front/back top edges slightly so side handle ears rise naturally
    const earDip = y > 0.32 ? -Math.abs(Math.sin(ang)) * 0.18 : 0;
    const baseClose = y < -0.45 ? 0.35 : 1.0;
    pos.setXYZ(i, x * crinkle * baseClose, y + earDip, z * squeezeZ * crinkle * baseClose);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createSpaceJunkSharedResources(registerTex: RegisterTexFn): SpaceJunkSharedResources {
  const bag = createWastePbrSet(registerTex, MAP8_WASTE_URLS.bag, '#262b33', 1.3, 1.3, 1.05, 58, 172, 0, 256);
  const rocket = createWastePbrSet(registerTex, MAP8_WASTE_URLS.rocket, '#d9d8d4', 1, 1, 1.2, 92, 212, 0, 384);
  const chipsFrontPhoto = createWastePbrSet(registerTex, MAP8_WASTE_URLS.chipsFront, '#c82027', 1, 1, 1.12, 34, 126, 0.055, 512);
  const chipsFoilPhoto = createWastePbrSet(registerTex, MAP8_WASTE_URLS.chipsFoil, '#1b4f9c', 1, 1, 1.15, 36, 130, 0, 512);
  const foodPackPhoto = createWastePbrSet(registerTex, MAP8_WASTE_URLS.foodPack, '#e87822', 1, 1, 1.08, 62, 168, 0, 512);
  const celloPhoto = createWastePbrSet(registerTex, MAP8_WASTE_URLS.cellophane, '#c6d6e6', 1, 1, 1.25, 18, 96, 0, 384);
  const satPhoto = createWastePbrSet(registerTex, MAP8_WASTE_URLS.satellite, '#8e96a0', 1, 1, 1.15, 48, 165, 0, 384);

  const sodaRedTex = createSodaCanTexture(registerTex, '#c81c28', '#f5f6f8', 'COLA');
  const sodaCyanTex = createSodaCanTexture(registerTex, '#0d7894', '#b8f2ff', 'FIZZ');
  const takeoutTex = createTakeoutBoxTexture(registerTex);
  const tetraOrangeTex = createTetrapakTexture(registerTex, '#ea791c', '#f5a623', 'JUICE');
  const tetraBerryTex = createTetrapakTexture(registerTex, '#2a6bb8', '#7ac7f8', 'MILK');
  const solarTex = createSolarCellTexture(registerTex);
  const kapton = createKaptonGoldTextures(registerTex);
  const circuitTex = createSatCircuitTexture(registerTex);
  const cello = createCellophaneTextures(registerTex);

  const garbageBagMat = new THREE.MeshStandardMaterial({
    color: 0xd0d9e4,
    map: bag.albedo,
    bumpMap: bag.bump,
    bumpScale: 1.35,
    roughnessMap: bag.rough,
    roughness: 0.34,
    metalness: 0.14,
    emissive: 0x161c24,
    emissiveIntensity: 0.26,
  });
  const garbageBagBlueMat = new THREE.MeshStandardMaterial({
    color: 0x6292c4,
    map: bag.albedo,
    bumpMap: bag.bump,
    bumpScale: 1.3,
    roughnessMap: bag.rough,
    roughness: 0.36,
    metalness: 0.14,
    emissive: 0x122234,
    emissiveIntensity: 0.26,
  });
  const takeoutBoxMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: takeoutTex,
    roughness: 0.88,
    metalness: 0.02,
    emissive: 0x2c2016,
    emissiveIntensity: 0.28,
    side: THREE.DoubleSide,
  });
  const foodPackMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: foodPackPhoto.albedo,
    bumpMap: foodPackPhoto.bump,
    bumpScale: 0.85,
    roughnessMap: foodPackPhoto.rough,
    roughness: 0.42,
    metalness: 0.08,
    emissive: 0x342214,
    emissiveIntensity: 0.34,
    side: THREE.DoubleSide,
  });
  const tetrapakOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tetraOrangeTex,
    roughness: 0.42,
    metalness: 0.05,
    emissive: 0x2e1a08,
    emissiveIntensity: 0.28,
  });
  const tetrapakBerryMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tetraBerryTex,
    roughness: 0.42,
    metalness: 0.05,
    emissive: 0x142236,
    emissiveIntensity: 0.28,
  });
  const chipsRedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: chipsFrontPhoto.albedo,
    bumpMap: chipsFrontPhoto.bump,
    bumpScale: 1.15,
    roughnessMap: chipsFrontPhoto.rough,
    roughness: 0.26,
    metalness: 0.32,
    emissive: 0x3a1810,
    emissiveIntensity: 0.38,
    side: THREE.DoubleSide,
  });
  const chipsBlueMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: chipsFoilPhoto.albedo,
    bumpMap: chipsFoilPhoto.bump,
    bumpScale: 1.25,
    roughnessMap: chipsFoilPhoto.rough,
    roughness: 0.25,
    metalness: 0.36,
    emissive: 0x221c14,
    emissiveIntensity: 0.36,
    side: THREE.DoubleSide,
  });
  const sodaCanRedMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sodaRedTex,
    roughness: 0.22,
    metalness: 0.84,
    emissive: 0x260c0e,
    emissiveIntensity: 0.20,
  });
  const sodaCanCyanMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: sodaCyanTex,
    roughness: 0.22,
    metalness: 0.84,
    emissive: 0x0a1e26,
    emissiveIntensity: 0.20,
  });
  const petBottleMat = new THREE.MeshPhysicalMaterial({
    color: 0xdaf2ff,
    roughness: 0.08,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.56,
    emissive: 0x244a66,
    emissiveIntensity: 0.20,
    side: THREE.DoubleSide,
  });
  const bottleCapMat = new THREE.MeshStandardMaterial({
    color: 0x1a78dc,
    roughness: 0.35,
    metalness: 0.05,
    emissive: 0x0a2244,
    emissiveIntensity: 0.24,
  });
  const paperCupMat = new THREE.MeshStandardMaterial({
    color: 0xf4eee4,
    roughness: 0.82,
    metalness: 0.02,
    emissive: 0x221e18,
    emissiveIntensity: 0.20,
    side: THREE.DoubleSide,
  });
  const cellophaneMat = new THREE.MeshPhysicalMaterial({
    color: 0xf0f8ff,
    map: celloPhoto.albedo,
    bumpMap: celloPhoto.bump,
    bumpScale: 1.55,
    roughnessMap: celloPhoto.rough,
    roughness: 0.10,
    metalness: 0.10,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.64,
    side: THREE.DoubleSide,
    emissive: 0x243648,
    emissiveIntensity: 0.24,
  });
  const groceryBagMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f8fc,
    map: celloPhoto.albedo,
    bumpMap: celloPhoto.bump,
    bumpScale: 1.15,
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.72,
    transparent: true,
    opacity: 0.80,
    side: THREE.DoubleSide,
    emissive: 0x202a36,
    emissiveIntensity: 0.22,
  });
  const silverFoilWrapMat = new THREE.MeshStandardMaterial({
    color: 0xe0e6ec,
    bumpMap: cello.bump,
    bumpScale: 1.35,
    roughness: 0.24,
    metalness: 0.88,
    emissive: 0x1c2026,
    emissiveIntensity: 0.18,
    side: THREE.DoubleSide,
  });
  const rocketHullMat = new THREE.MeshStandardMaterial({
    color: 0xf4f2ec,
    map: rocket.albedo,
    bumpMap: rocket.bump,
    bumpScale: 1.25,
    roughnessMap: rocket.rough,
    roughness: 0.50,
    metalness: 0.58,
    emissive: 0x1e2024,
    emissiveIntensity: 0.24,
    side: THREE.DoubleSide,
  });
  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xffd060,
    map: satPhoto.albedo,
    bumpMap: satPhoto.bump,
    bumpScale: 1.55,
    roughnessMap: satPhoto.rough,
    roughness: 0.28,
    metalness: 0.84,
    emissive: 0x302008,
    emissiveIntensity: 0.24,
    side: THREE.DoubleSide,
  });
  const satCircuitMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: circuitTex,
    bumpMap: kapton.bump,
    bumpScale: 0.55,
    roughness: 0.36,
    metalness: 0.48,
    emissive: 0x0a2018,
    emissiveIntensity: 0.24,
  });
  const solarCellMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: solarTex,
    bumpMap: satPhoto.bump,
    bumpScale: 0.45,
    roughness: 0.16,
    metalness: 0.66,
    clearcoat: 0.92,
    clearcoatRoughness: 0.08,
    emissive: 0x0a1e44,
    emissiveIntensity: 0.26,
    side: THREE.DoubleSide,
  });
  const nozzleMat = new THREE.MeshStandardMaterial({
    color: 0x747c88,
    bumpMap: rocket.bump,
    bumpScale: 0.9,
    roughness: 0.38,
    metalness: 0.88,
    emissive: 0x14171c,
    emissiveIntensity: 0.22,
    side: THREE.DoubleSide,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x4b535e,
    roughness: 0.44,
    metalness: 0.78,
  });
  const brushedAlumMat = new THREE.MeshStandardMaterial({
    color: 0xcbd4de,
    roughness: 0.30,
    metalness: 0.82,
    emissive: 0x1a2028,
    emissiveIntensity: 0.20,
  });
  const cableMat = new THREE.MeshStandardMaterial({
    color: 0x22262c,
    roughness: 0.78,
    metalness: 0.25,
  });

  const dishPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 10; i++) {
    const f = i / 10;
    dishPts.push(new THREE.Vector2(Math.max(0.01, f * 0.92), f * f * 0.34));
  }
  const dishGeo = new THREE.LatheGeometry(dishPts, 20);
  const domeCapGeo = new THREE.SphereGeometry(0.5, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);

  return {
    garbageBagMat,
    garbageBagBlueMat,
    takeoutBoxMat,
    foodPackMat,
    tetrapakOrangeMat,
    tetrapakBerryMat,
    chipsRedMat,
    chipsBlueMat,
    sodaCanRedMat,
    sodaCanCyanMat,
    petBottleMat,
    bottleCapMat,
    paperCupMat,
    cellophaneMat,
    groceryBagMat,
    silverFoilWrapMat,
    rocketHullMat,
    goldFoilMat,
    satCircuitMat,
    solarCellMat,
    nozzleMat,
    darkSteelMat,
    brushedAlumMat,
    cableMat,
    boxGeo: new THREE.BoxGeometry(1, 1, 1),
    crinkledPouchGeo: createCrinkledPouchGeometry(),
    tornSheetGeo: createTornPlasticSheetGeometry(),
    groceryBagGeo: createBillowingGroceryBagGeometry(),
    petBottleGeo: createPetBottleGeometry(),
    sodaCanGeo: createDentedSodaCanGeometry(),
    paperCupGeo: new THREE.CylinderGeometry(0.32, 0.21, 0.78, 16),
    cylGeo: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
    fairingGeo: new THREE.CylinderGeometry(0.18, 0.62, 1.55, 16, 2, true, 0, Math.PI * 1.05),
    nozzleGeo: new THREE.CylinderGeometry(0.28, 0.64, 1.18, 18, 4, true),
    dishGeo,
    domeCapGeo,
    lumpBagGeo: createLumpyGarbageBagGeometry(),
    strapGeo: new THREE.TorusGeometry(0.5, 0.032, 6, 20),
    handleLoopGeo: new THREE.TorusGeometry(0.24, 0.042, 6, 16, Math.PI),
  };
}

/**
 * Map 8: Builds 18 ultra-realistic orbital satellite debris modules & INDIVIDUAL unglued everyday food/household waste objects.
 * - Broken satellite/spacecraft hardware (`kind: 'satellite'`): authentic aerospace scale (`radius`, 4m–28m across).
 * - Everyday household waste (`kind: 'household'`): STRICT 1:1 REAL-WORLD HUMAN SCALE (~0.20m–0.95m relative to a ~12m jet —
 *   NEVER giant plane-sized bottles, chips bags, or boxes! Zero glued multi-item clumps!).
 */
export function createSpaceJunkAssembly(
  shared: SpaceJunkSharedResources,
  seed: number,
  radius: number,
  kind: 'any' | 'satellite' | 'household' = 'any'
): THREE.Group {
  const g = new THREE.Group();
  const s = Math.max(2.6, radius);
  const rand = makeSeededRand(seed * 137 + 19);
  const absSeed = Math.abs(Math.floor(seed));
  const SAT_VARIANTS = [0, 2, 4, 6, 8, 10, 12, 15] as const;
  const HOUSEHOLD_VARIANTS = [1, 3, 5, 7, 9, 11, 13, 14, 16, 17] as const;
  const variant =
    kind === 'satellite'
      ? SAT_VARIANTS[absSeed % SAT_VARIANTS.length]
      : kind === 'household'
      ? HOUSEHOLD_VARIANTS[absSeed % HOUSEHOLD_VARIANTS.length]
      : absSeed % 18;

  // True 1:1 human-scale base unit (~1.0 world unit ≈ 1 meter; spacecraft is ~10–14m long!)
  const hRand = 0.86 + rand() * 0.28;

  if (variant === 0) {
    // 1. Broken Gold-MLI Communications Satellite Core Bus with Exposed Avionics PCB & Snapped Antennas
    const bus = new THREE.Mesh(shared.boxGeo, shared.goldFoilMat);
    bus.scale.set(s * 1.12, s * 0.98, s * 1.04);
    g.add(bus);

    const pcbBay = new THREE.Mesh(shared.boxGeo, shared.satCircuitMat);
    pcbBay.scale.set(s * 0.88, s * 0.72, s * 0.12);
    pcbBay.position.set(0, 0, s * 0.52);
    g.add(pcbBay);

    const topCollar = new THREE.Mesh(shared.cylGeo, shared.brushedAlumMat);
    topCollar.scale.set(s * 0.58, s * 0.24, s * 0.58);
    topCollar.position.set(0, s * 0.60, 0);
    g.add(topCollar);

    const stubWing = new THREE.Mesh(shared.boxGeo, shared.solarCellMat);
    stubWing.scale.set(s * 1.22, s * 0.05, s * 0.70);
    stubWing.position.set(s * 1.08, s * 0.08, 0);
    stubWing.rotation.z = -0.24;
    g.add(stubWing);

    for (const ax of [-0.36, 0.34]) {
      const ant = new THREE.Mesh(shared.cylGeo, shared.brushedAlumMat);
      ant.scale.set(s * 0.045, s * 1.32, s * 0.045);
      ant.position.set(ax * s, s * 0.94, -s * 0.22);
      ant.rotation.set(0.24, 0, ax * 0.65);
      g.add(ant);
    }
    const cable = new THREE.Mesh(shared.strapGeo, shared.cableMat);
    cable.scale.set(s * 0.68, s * 0.48, s * 0.68);
    cable.position.set(-s * 0.58, -s * 0.44, s * 0.32);
    cable.rotation.set(0.9, 0.3, 0.5);
    g.add(cable);
  } else if (variant === 1) {
    // 2. ONE SINGLE 1:1 Glossy Red-and-Gold Potato Chips Bag (~0.45m tall real-world scale!)
    const pouch = new THREE.Mesh(shared.crinkledPouchGeo, shared.chipsRedMat);
    pouch.scale.set(0.46 * hRand, 0.52 * hRand, 0.42 * hRand);
    g.add(pouch);
  } else if (variant === 2) {
    // 3. Shattered Satellite Solar Array Wing with Gridded Cobalt PV Panels & Aluminum Rails
    const railTop = new THREE.Mesh(shared.boxGeo, shared.brushedAlumMat);
    railTop.scale.set(s * 2.65, s * 0.08, s * 0.08);
    railTop.position.set(0, 0, s * 0.56);
    g.add(railTop);
    const railBot = new THREE.Mesh(shared.boxGeo, shared.brushedAlumMat);
    railBot.scale.set(s * 2.38, s * 0.08, s * 0.08);
    railBot.position.set(-s * 0.12, s * 0.06, -s * 0.56);
    railBot.rotation.z = 0.05;
    g.add(railBot);

    for (let k = -1; k <= 1; k++) {
      const cell = new THREE.Mesh(shared.boxGeo, shared.solarCellMat);
      cell.scale.set(s * 0.80, s * 0.045, s * 1.02);
      cell.position.set(k * s * 0.84, (k === 0 ? 0.05 : -0.04) * s, (rand() - 0.5) * s * 0.1);
      cell.rotation.set((rand() - 0.5) * 0.22, (rand() - 0.5) * 0.12, k === 1 ? -0.34 : 0.08);
      g.add(cell);
    }
    const hinge = new THREE.Mesh(shared.cylGeo, shared.goldFoilMat);
    hinge.scale.set(s * 0.18, s * 1.08, s * 0.18);
    hinge.position.set(-s * 1.34, 0, 0);
    hinge.rotation.x = Math.PI * 0.5;
    g.add(hinge);
  } else if (variant === 3) {
    // 4. ONE SINGLE 1:1 Fast-Food / Instant Meal Cardboard Box (~0.44m wide real-world scale!)
    const mealBox = new THREE.Mesh(shared.boxGeo, shared.foodPackMat);
    mealBox.scale.set(0.46 * hRand, 0.17 * hRand, 0.36 * hRand);
    g.add(mealBox);

    const openFlap = new THREE.Mesh(shared.boxGeo, shared.foodPackMat);
    openFlap.scale.set(0.44 * hRand, 0.018 * hRand, 0.18 * hRand);
    openFlap.position.set(0, 0.13 * hRand, -0.18 * hRand);
    openFlap.rotation.x = -0.62;
    g.add(openFlap);
  } else if (variant === 4) {
    // 5. Crushed Orbital Satellite Parabolic Dish & Gold Feed Horn Tripod
    const dish = new THREE.Mesh(shared.dishGeo, shared.rocketHullMat);
    dish.scale.set(s * 1.35, s * 1.22, s * (0.98 + rand() * 0.22));
    dish.rotation.set(0.42, 0.25, -0.2);
    g.add(dish);
    const rim = new THREE.Mesh(shared.strapGeo, shared.brushedAlumMat);
    rim.scale.setScalar(1.84);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.34;
    dish.add(rim);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(shared.cylGeo, shared.darkSteelMat);
      leg.scale.set(s * 0.05, s * 1.20, s * 0.05);
      leg.position.set(Math.cos(a) * s * 0.42, s * 0.60, Math.sin(a) * s * 0.42);
      leg.rotation.set(Math.sin(a) * 0.58, 0, -Math.cos(a) * 0.58);
      g.add(leg);
    }
    const horn = new THREE.Mesh(shared.cylGeo, shared.goldFoilMat);
    horn.scale.set(s * 0.26, s * 0.48, s * 0.26);
    horn.position.set(s * 0.14, s * 1.08, -s * 0.10);
    horn.rotation.z = 0.24;
    g.add(horn);
  } else if (variant === 5) {
    // 6. ONE SINGLE 1:1 Foil Snack / Tortilla Chips Bag (~0.42m tall real-world scale!)
    const pouch = new THREE.Mesh(shared.crinkledPouchGeo, shared.chipsBlueMat);
    pouch.scale.set(0.42 * hRand, 0.48 * hRand, 0.38 * hRand);
    g.add(pouch);
  } else if (variant === 6) {
    // 7. Scorched Orbital Rocket Nosecone Fairing Half with Internal Bulkhead Ribs
    const fairing = new THREE.Mesh(shared.fairingGeo, shared.rocketHullMat);
    fairing.scale.setScalar(s * 1.28);
    fairing.rotation.set(0.32, 0.4, 0.18);
    g.add(fairing);
    for (const ry of [-0.38, 0.12, 0.54]) {
      const rib = new THREE.Mesh(shared.strapGeo, shared.darkSteelMat);
      rib.scale.setScalar(s * (ry < 0 ? 1.32 : ry < 0.3 ? 1.04 : 0.72));
      rib.rotation.x = Math.PI * 0.5;
      rib.position.y = ry * s;
      g.add(rib);
    }
  } else if (variant === 7) {
    // 8. ONE SINGLE 1:1 Clear Ribbed PET Plastic Water Bottle (~0.34m tall real-world scale!)
    const bottle = new THREE.Mesh(shared.petBottleGeo, shared.petBottleMat);
    bottle.scale.setScalar(0.36 * hRand);
    g.add(bottle);

    const labelBand = new THREE.Mesh(shared.cylGeo, shared.chipsBlueMat);
    labelBand.scale.set(0.56, 0.34, 0.56);
    labelBand.position.y = -0.02;
    bottle.add(labelBand);

    const cap = new THREE.Mesh(shared.cylGeo, shared.bottleCapMat);
    cap.scale.set(0.24, 0.12, 0.24);
    cap.position.y = 0.62;
    bottle.add(cap);
  } else if (variant === 8) {
    // 9. Sheared Rocket Engine Thruster Nozzle Bell with Cooling Rings & Feed Manifold
    const bell = new THREE.Mesh(shared.nozzleGeo, shared.nozzleMat);
    bell.scale.setScalar(s * 1.26);
    bell.rotation.set(0.52, 0.2, 0.34);
    g.add(bell);
    for (const ry of [-0.44, -0.04, 0.32]) {
      const coolingRing = new THREE.Mesh(shared.strapGeo, shared.brushedAlumMat);
      coolingRing.scale.setScalar(s * (ry < -0.2 ? 1.46 : ry < 0.1 ? 1.10 : 0.82));
      coolingRing.rotation.x = Math.PI * 0.5;
      coolingRing.position.y = ry * s;
      g.add(coolingRing);
    }
    const feedPipe = new THREE.Mesh(shared.cylGeo, shared.goldFoilMat);
    feedPipe.scale.set(s * 0.16, s * 1.64, s * 0.16);
    feedPipe.position.set(s * 0.42, s * 0.44, 0);
    feedPipe.rotation.z = -0.52;
    g.add(feedPipe);
  } else if (variant === 9) {
    // 10. ONE SINGLE 1:1 Crushed Aluminum Soda Can (~0.22m tall real-world scale!)
    const can = new THREE.Mesh(
      shared.sodaCanGeo,
      absSeed % 2 === 0 ? shared.sodaCanRedMat : shared.sodaCanCyanMat
    );
    can.scale.setScalar(0.24 * hRand);
    g.add(can);
  } else if (variant === 10) {
    // 11. Pressurized Orbital Propellant Tank & Bent Thermal Radiator Wing
    const tank = new THREE.Mesh(shared.cylGeo, shared.brushedAlumMat);
    tank.scale.set(s * 0.88, s * 1.42, s * 0.88);
    g.add(tank);
    const capTop = new THREE.Mesh(shared.domeCapGeo, shared.goldFoilMat);
    capTop.scale.set(s * 0.88, s * 0.72, s * 0.88);
    capTop.position.y = s * 0.71;
    g.add(capTop);
    const capBot = new THREE.Mesh(shared.domeCapGeo, shared.darkSteelMat);
    capBot.scale.set(s * 0.88, s * 0.64, s * 0.88);
    capBot.position.y = -s * 0.71;
    capBot.rotation.x = Math.PI;
    g.add(capBot);
    for (const ry of [-0.36, 0.36]) {
      const band = new THREE.Mesh(shared.strapGeo, shared.darkSteelMat);
      band.scale.setScalar(s * 0.90);
      band.rotation.x = Math.PI * 0.5;
      band.position.y = ry * s;
      g.add(band);
    }
    const radWing = new THREE.Mesh(shared.boxGeo, shared.rocketHullMat);
    radWing.scale.set(s * 1.38, s * 0.06, s * 0.76);
    radWing.position.set(s * 0.96, s * 0.12, 0);
    radWing.rotation.set(0.22, 0, -0.28);
    g.add(radWing);
  } else if (variant === 11) {
    // 12. ONE SINGLE 1:1 Floating Crinkled Clear Cellophane Plastic Film Sheet (~0.62m across!)
    const sheet = new THREE.Mesh(shared.tornSheetGeo, shared.cellophaneMat);
    sheet.scale.set(0.68 * hRand, 0.56 * hRand, 0.52 * hRand);
    g.add(sheet);
  } else if (variant === 12) {
    // 13. Broken Satellite Truss Boom with Optical Sensor Drum & Torn Kapton Foil Flap
    const boomA = new THREE.Mesh(shared.boxGeo, shared.brushedAlumMat);
    boomA.scale.set(s * 2.45, s * 0.12, s * 0.12);
    boomA.position.set(0, s * 0.24, 0);
    g.add(boomA);
    const boomB = new THREE.Mesh(shared.boxGeo, shared.darkSteelMat);
    boomB.scale.set(s * 2.15, s * 0.10, s * 0.10);
    boomB.position.set(-s * 0.14, -s * 0.24, s * 0.14);
    boomB.rotation.z = -0.09;
    g.add(boomB);
    const opticDrum = new THREE.Mesh(shared.cylGeo, shared.rocketHullMat);
    opticDrum.scale.set(s * 0.68, s * 0.88, s * 0.68);
    opticDrum.position.set(-s * 0.84, 0, 0);
    opticDrum.rotation.z = Math.PI * 0.5;
    g.add(opticDrum);
    const lensRing = new THREE.Mesh(shared.strapGeo, shared.solarCellMat);
    lensRing.scale.setScalar(s * 0.66);
    lensRing.position.set(-s * 1.28, 0, 0);
    lensRing.rotation.y = Math.PI * 0.5;
    g.add(lensRing);
    const foilFlap = new THREE.Mesh(shared.tornSheetGeo, shared.goldFoilMat);
    foilFlap.scale.set(s * 0.78, s * 0.62, s * 0.62);
    foilFlap.position.set(s * 0.74, s * 0.16, -s * 0.12);
    g.add(foilFlap);
  } else if (variant === 13) {
    // 14. ONE SINGLE 1:1 Half-Open Pizza / Takeout Cardboard Box (~0.50m square real-world scale!)
    const boxBase = new THREE.Mesh(shared.boxGeo, shared.takeoutBoxMat);
    boxBase.scale.set(0.52 * hRand, 0.08 * hRand, 0.50 * hRand);
    g.add(boxBase);

    const boxLid = new THREE.Mesh(shared.boxGeo, shared.takeoutBoxMat);
    boxLid.scale.set(0.52 * hRand, 0.022 * hRand, 0.50 * hRand);
    boxLid.position.set(0, 0.16 * hRand, -0.15 * hRand);
    boxLid.rotation.x = -0.68;
    g.add(boxLid);
  } else if (variant === 14) {
    // 15. ONE SINGLE 1:1 Instant Noodle / Takeout Cup with Popped Foil Lid (~0.28m tall real-world scale!)
    const cup = new THREE.Mesh(shared.paperCupGeo, shared.foodPackMat);
    cup.scale.setScalar(0.32 * hRand);
    g.add(cup);

    const rim = new THREE.Mesh(shared.strapGeo, shared.paperCupMat);
    rim.scale.setScalar(0.66);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.39;
    cup.add(rim);

    const poppedLid = new THREE.Mesh(shared.cylGeo, shared.silverFoilWrapMat);
    poppedLid.scale.set(0.64, 0.03, 0.64);
    poppedLid.position.set(0.08, 0.48, -0.14);
    poppedLid.rotation.x = -0.52;
    cup.add(poppedLid);
  } else if (variant === 15) {
    // 16. Fractured Orbital Docking Bulkhead Ring with Recessed Viewport & Avionics Plate
    const ring = new THREE.Mesh(shared.strapGeo, shared.rocketHullMat);
    ring.scale.set(s * 2.15, s * 2.15, s * 3.1);
    g.add(ring);

    const collar = new THREE.Mesh(shared.cylGeo, shared.brushedAlumMat);
    collar.scale.set(s * 1.38, s * 0.24, s * 1.38);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.z = -s * 0.08;
    g.add(collar);

    const viewport = new THREE.Mesh(shared.cylGeo, shared.solarCellMat);
    viewport.scale.set(s * 0.64, s * 0.28, s * 0.64);
    viewport.rotation.x = Math.PI * 0.5;
    g.add(viewport);

    const pcbPanel = new THREE.Mesh(shared.boxGeo, shared.satCircuitMat);
    pcbPanel.scale.set(s * 0.72, s * 0.54, s * 0.14);
    pcbPanel.position.set(s * 0.86, -s * 0.46, s * 0.14);
    pcbPanel.rotation.z = -0.32;
    g.add(pcbPanel);
  } else if (variant === 16) {
    // 17. ONE SINGLE 1:1 Translucent Billowing Plastic Grocery Bag (~0.58m tall real-world scale!)
    const bagBody = new THREE.Mesh(shared.groceryBagGeo, shared.groceryBagMat);
    bagBody.scale.setScalar(0.58 * hRand);
    g.add(bagBody);

    for (const side of [-1, 1]) {
      const handle = new THREE.Mesh(shared.handleLoopGeo, shared.groceryBagMat);
      handle.scale.set(0.76, 0.92, 0.76);
      handle.position.set(side * 0.26, 0.44, 0);
      handle.rotation.y = Math.PI * 0.5;
      bagBody.add(handle);
    }
  } else {
    // 18. ONE SINGLE 1:1 Juice Tetrapak Carton (~0.32m) OR Tied Garbage Sack (~0.76m)
    if (Math.floor(absSeed / 10) % 2 === 0) {
      const carton = new THREE.Mesh(
        shared.boxGeo,
        absSeed % 4 === 1 ? shared.tetrapakOrangeMat : shared.tetrapakBerryMat
      );
      carton.scale.set(0.18 * hRand, 0.34 * hRand, 0.16 * hRand);
      g.add(carton);

      const spout = new THREE.Mesh(shared.cylGeo, shared.paperCupMat);
      spout.scale.set(0.24, 0.14, 0.24);
      spout.position.set(0.14, 0.54, 0);
      carton.add(spout);
    } else {
      const mainBag = new THREE.Mesh(
        shared.lumpBagGeo,
        absSeed % 4 === 1 ? shared.garbageBagMat : shared.garbageBagBlueMat
      );
      mainBag.scale.set(0.72 * hRand, 0.68 * hRand, 0.68 * hRand);
      g.add(mainBag);

      const knot = new THREE.Mesh(shared.lumpBagGeo, shared.garbageBagBlueMat);
      knot.scale.set(0.22 * hRand, 0.20 * hRand, 0.22 * hRand);
      knot.position.set(0, 0.36 * hRand, 0);
      g.add(knot);
    }
  }

  // Satellite hardware keeps authentic wide aerospace size diversity; everyday household items stay strictly 1:1 human scale!
  const isSatelliteHardware =
    variant === 0 ||
    variant === 2 ||
    variant === 4 ||
    variant === 6 ||
    variant === 8 ||
    variant === 10 ||
    variant === 12 ||
    variant === 15;
  if (isSatelliteHardware) {
    const sizeTier = Math.abs(Math.floor(seed * 19 + 3)) % 5;
    const tierScale =
      sizeTier === 0
        ? 0.54
        : sizeTier === 1
        ? 0.86
        : sizeTier === 2
        ? 1.16
        : sizeTier === 3
        ? 1.48
        : 1.82;
    g.scale.set(
      tierScale * (0.90 + rand() * 0.20),
      tierScale * (0.88 + rand() * 0.22),
      tierScale * (0.90 + rand() * 0.20)
    );
  } else {
    // Realistic modest variation strictly around true 1:1 real-world size (0.85x..1.25x, NEVER jet-sized!)
    const microVar = 0.88 + rand() * 0.34;
    g.scale.setScalar(microVar);
  }

  return g;
}
