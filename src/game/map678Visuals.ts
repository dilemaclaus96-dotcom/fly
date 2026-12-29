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
    float crackMask = smoothstep(0.14, 0.48, warmth) * smoothstep(0.24, 0.65, texCol.r);
    float coreHeat = smoothstep(0.34, 0.72, warmth) * smoothstep(0.45, 0.88, texCol.r);

    // Subtle living ember pulse inside the planetary fractures
    float emberPulse = 0.86 + 0.18 * sin(uTime * 1.85 + pDir.x * 7.0 + pDir.y * 5.0);

    // Dramatic orbital sun lighting across charred rocky crust
    float ndl = dot(bumpedN, L);
    float dayLight = smoothstep(-0.18, 0.52, ndl);
    float diffuse = max(0.0, ndl);

    // Desaturated scorched basalt & ash rock on crust, vivid incandescent magma inside war cracks
    vec3 rockAlbedo = texCol * vec3(1.06, 1.02, 0.98);
    vec3 litRock = rockAlbedo * (0.14 + 0.92 * diffuse + 0.12 * dayLight);

    // Incandescent molten tectonic fissures glow fiercely even across the dark hemisphere!
    vec3 lavaColor = mix(vec3(0.95, 0.22, 0.03), vec3(1.0, 0.72, 0.24), coreHeat) * (1.55 + 0.65 * coreHeat) * emberPulse;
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
 * Map 6 Mine Type A: Seamless photorealistic battle-scarred armored sphere (NO hoops, NO bezels!)
 * with EXACTLY 5 red blinking lights: Top, Bottom, Right, Left, Center.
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

  // EXACT 5 blinking crimson indicator light positions:
  // 1) Top, 2) Bottom, 3) Right, 4) Left, 5) Center (all cleanly visible facing approaching pilot!)
  const fiveDotDirs: Array<[number, number, number]> = [
    [0.0, 0.90, 0.435],   // 1. Top
    [0.0, -0.90, 0.435],  // 2. Bottom
    [0.90, 0.0, 0.435],   // 3. Right
    [-0.90, 0.0, 0.435],  // 4. Left
    [0.0, 0.0, 1.0],      // 5. Center
  ];

  const dotMats: THREE.MeshBasicMaterial[] = [];
  const dotHalos: THREE.Sprite[] = [];

  for (let i = 0; i < fiveDotDirs.length; i++) {
    const dir = new THREE.Vector3(fiveDotDirs[i][0], fiveDotDirs[i][1], fiveDotDirs[i][2]).normalize();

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
// 2. MAP 7 — GIANT GLASS PLASMA LAMP GLOBE PLANET + ELECTRIC CHARGE ORBS
// ============================================================================

export const PLASMA_GLOBE_PLANET_FRAGMENT = /* glsl */ `
  uniform sampler2D uDayTex;
  uniform float uTime;
  uniform vec3 uSunDir;
  varying vec2 vUv;
  varying vec3 vWorldNormal;
  varying vec3 vViewDir;

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    float ndv = clamp(dot(N, V), 0.0, 1.0);
    // Camera-aligned disk coordinates across the visible glass plasma globe
    vec3 refUp = abs(V.y) > 0.95 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
    vec3 camRight = normalize(cross(refUp, V));
    vec3 camUp = normalize(cross(V, camRight));
    vec2 diskPos = vec2(dot(N, camRight), dot(N, camUp));
    float diskR = length(diskPos);

    // Subtle slow living plasma swirl rotation
    float rotA = sin(uTime * 0.35) * 0.14 + uTime * 0.04;
    float cs = cos(rotA);
    float sn = sin(rotA);
    vec2 rotDisk = vec2(diskPos.x * cs - diskPos.y * sn, diskPos.x * sn + diskPos.y * cs);

    // Map cleanly into the real Tesla glass sphere photo (zero black border, zero pedestal stem!)
    float stemMask = smoothstep(-0.04, -0.18, rotDisk.y) * smoothstep(0.24, 0.09, abs(rotDisk.x));
    // Replace the bottom vertical glass pedestal column by blending seamlessly from a 90°-rotated stem-free plasma sector!
    vec2 uvClean = vec2(0.5) + rotDisk * 0.365;
    vec2 rot90 = vec2(-rotDisk.y, rotDisk.x);
    vec2 uvFill = vec2(0.5) + rot90 * 0.365;
    vec3 photoMain = mix(
      texture2D(uDayTex, clamp(uvClean, 0.10, 0.90)).rgb,
      texture2D(uDayTex, clamp(uvFill, 0.10, 0.90)).rgb,
      stemMask
    );

    // Also mask the stem inside the secondary counter-rotating filament echo
    float rotB = -uTime * 0.18 + 1.15;
    float cb = cos(rotB);
    float sb = sin(rotB);
    vec2 echoDisk = vec2(diskPos.x * cb - diskPos.y * sb, diskPos.x * sb + diskPos.y * cb);
    float stemEcho = smoothstep(-0.04, -0.18, echoDisk.y) * smoothstep(0.24, 0.09, abs(echoDisk.x));
    vec2 uvEchoClean = vec2(0.5) + echoDisk * 0.352;
    vec2 uvEchoFill = vec2(0.5) + vec2(-echoDisk.y, echoDisk.x) * 0.352;
    vec3 photoEcho = mix(
      texture2D(uDayTex, clamp(uvEchoClean, 0.10, 0.90)).rgb,
      texture2D(uDayTex, clamp(uvEchoFill, 0.10, 0.90)).rgb,
      stemEcho
    );
    float flickerA = 0.88 + 0.16 * sin(uTime * 6.8 + diskPos.x * 5.0);
    float flickerB = 0.30 + 0.18 * sin(uTime * 9.2 - diskPos.y * 7.0);

    vec3 plasmaCol = photoMain * flickerA + photoEcho * vec3(0.75, 0.55, 1.0) * flickerB * (1.0 - smoothstep(0.78, 0.98, diskR));

    // Authentic subtle dark smoked-glass depth & crisp outer glass specular optics (zero flat cartoon border!)
    float fresnel = pow(1.0 - ndv, 3.8);
    vec3 H = normalize(L + V);
    float spec = pow(max(0.0, dot(N, H)), 92.0) * 0.45;
    vec3 glassEdge = vec3(0.32, 0.68, 0.98) * fresnel * 0.28 + vec3(0.95, 0.97, 1.0) * spec;

    vec3 finalCol = plasmaCol * 1.18 + glassEdge;
    gl_FragColor = vec4(finalCol, 1.0);
  }
`;

export const PLASMA_GLOBE_OUTER_FRAGMENT = /* glsl */ `
  uniform float uTime;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vWorldNormal;
  void main() {
    float ndv = clamp(abs(dot(normalize(vNormalView), normalize(vViewDir))), 0.0, 1.0);
    float pulse = 0.90 + 0.10 * sin(uTime * 2.8);
    float falloff = pow(clamp(ndv * 2.02, 0.0, 1.0), 6.2) * smoothstep(0.0, 0.18, ndv);
    vec3 col = mix(vec3(0.42, 0.12, 0.88), vec3(0.28, 0.66, 0.98), clamp(falloff * 1.4, 0.0, 1.0));
    gl_FragColor = vec4(col, clamp(falloff * 0.28 * pulse, 0.0, 0.30));
  }
`;

export interface ElectricChargeOrbRuntime {
  arcLines: THREE.Object3D[];
  arcMats: Array<THREE.MeshBasicMaterial | THREE.LineBasicMaterial>;
  coreMat: THREE.MeshStandardMaterial;
  haloSprite: THREE.Sprite;
  baseRadius: number;
  seed: number;
  sparkBoost: number;
}

export interface ElectricChargeOrbSharedResources {
  coreGeo: THREE.BufferGeometry;
  albedoTex: THREE.CanvasTexture;
  bumpTex: THREE.CanvasTexture;
  roughTex: THREE.CanvasTexture;
  emissiveTex: THREE.CanvasTexture;
  haloTex: THREE.CanvasTexture;
}

const MAP7_ELECTRIC_CORE_URL = '/assets/images/map7_electric_core_hd_1798507402771.jpg';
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
  const bumpData = bCtx.createImageData(w, h);
  const roughData = rCtx.createImageData(w, h);
  const emisData = eCtx.createImageData(w, h);
  const s = src.data;
  const b = bumpData.data;
  const rOut = roughData.data;
  const eOut = emisData.data;

  for (let i = 0; i < s.length; i += 4) {
    const r = s[i];
    const g = s[i + 1];
    const bl = s[i + 2];
    const luma = r * 0.299 + g * 0.587 + bl * 0.114;

    // Isolate razor-sharp electric cyan & violet lightning fissures inside the dark rock
    const elecSignal = Math.max(0, (bl * 1.15 + g * 0.45) - r * 0.95);
    const mask = THREE.MathUtils.clamp((elecSignal - 24) / 96, 0, 1);
    const glow = mask * mask;

    const bv = Math.round(THREE.MathUtils.clamp((luma * (1 - mask * 0.85)) * 1.4, 8, 255));
    b[i] = bv;
    b[i + 1] = bv;
    b[i + 2] = bv;
    b[i + 3] = 255;

    const rv = Math.round(THREE.MathUtils.clamp(212 - (luma / 255) * 90, 96, 218));
    rOut[i] = rv;
    rOut[i + 1] = rv;
    rOut[i + 2] = rv;
    rOut[i + 3] = 255;

    eOut[i] = Math.round(Math.min(255, r * glow * 1.35 + glow * 45));
    eOut[i + 1] = Math.round(Math.min(255, g * glow * 1.48 + glow * 75));
    eOut[i + 2] = Math.round(Math.min(255, bl * glow * 1.65 + glow * 110));
    eOut[i + 3] = 255;
  }

  bCtx.putImageData(bumpData, 0, 0);
  rCtx.putImageData(roughData, 0, 0);
  eCtx.putImageData(emisData, 0, 0);
  albedoTex.needsUpdate = true;
  bumpTex.needsUpdate = true;
  roughTex.needsUpdate = true;
  emissiveTex.needsUpdate = true;
}

function createElectricClumpGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1, 3);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n1 = Math.sin(x * 4.7 + y * 3.3) * Math.cos(z * 5.1 - x * 2.4);
    const n2 = Math.sin(y * 8.2 + z * 6.9) * 0.5;
    const scale = 0.86 + n1 * 0.14 + n2 * 0.08;
    pos.setXYZ(i, x * scale, y * scale, z * scale);
  }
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
  const aC = makeC('#222634');
  const bC = makeC('#808080');
  const rC = makeC('#a8a8a8');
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

  return {
    coreGeo: createElectricClumpGeometry(),
    albedoTex,
    bumpTex,
    roughTex,
    emissiveTex,
    haloTex: createRadialGlowTexture(
      registerTex,
      'rgba(220, 248, 255, 0.92)',
      'rgba(116, 86, 255, 0.44)',
      'rgba(48, 16, 140, 0.0)'
    ),
  };
}

function buildJaggedArcTubeGeometry(radius: number, seed: number): THREE.TubeGeometry {
  const rand = makeSeededRand(seed);
  const pts: THREE.Vector3[] = [];
  const segs = 16;
  const span = Math.PI * (1.25 + rand() * 0.55);
  const startA = rand() * Math.PI * 2;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const a = startA + f * span;
    const env = Math.sin(f * Math.PI);
    const rr = radius * (1.10 + env * 0.16) + (rand() - 0.5) * radius * 0.24 * env;
    const lift = (rand() - 0.5) * radius * 0.46 * env;
    pts.push(new THREE.Vector3(Math.cos(a) * rr, lift, Math.sin(a) * rr));
  }
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.15);
  return new THREE.TubeGeometry(curve, 22, Math.max(0.035, radius * 0.032), 6, false);
}

/**
 * Map 7 Electric Charge Orb: photorealistic charred magnetite core veined with glowing
 * high-voltage cyan & violet cracks + real volumetric 3D jagged lightning bolt ribbons!
 */
export function createElectricChargeOrb(
  shared: ElectricChargeOrbSharedResources,
  seed: number,
  radius: number
): THREE.Group {
  const g = new THREE.Group();
  const r = Math.max(2.8, radius);

  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xd0daee,
    map: shared.albedoTex,
    bumpMap: shared.bumpTex,
    bumpScale: 1.85,
    roughnessMap: shared.roughTex,
    roughness: 0.88,
    metalness: 0.62,
    envMapIntensity: 1.65,
    emissive: 0x80d8ff,
    emissiveMap: shared.emissiveTex,
    emissiveIntensity: 1.85,
  });
  const coreMesh = new THREE.Mesh(shared.coreGeo, coreMat);
  coreMesh.scale.set(r, r * 0.92, r);
  g.add(coreMesh);

  // Soft translucent ionized plasma aura hugging the storm rock
  const auraSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: shared.haloTex,
      color: 0x6dd6ff,
      transparent: true,
      opacity: 0.44,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  auraSprite.scale.setScalar(r * 3.15);
  g.add(auraSprite);

  // 5 real volumetric 3D jagged lightning arcs (crisp glowing tubes, NOT thin 1px wireframes!)
  const arcLines: THREE.Object3D[] = [];
  const arcMats: Array<THREE.MeshBasicMaterial | THREE.LineBasicMaterial> = [];
  const arcColors = [0xd8f8ff, 0x72ebff, 0xc084fc, 0xe879f9, 0x52e5ff];

  for (let i = 0; i < 5; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: arcColors[i % arcColors.length],
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const tube = new THREE.Mesh(buildJaggedArcTubeGeometry(r * (0.98 + (i % 2) * 0.08), seed * 19 + i * 37), mat);
    tube.rotation.set(i * 0.92 + seed * 0.25, i * 1.24, i * 0.72);
    g.add(tube);
    arcLines.push(tube);
    arcMats.push(mat);
  }

  g.userData.electricChargeOrb = {
    arcLines,
    arcMats,
    coreMat,
    haloSprite: auraSprite,
    baseRadius: r,
    seed,
    sparkBoost: 0,
  } satisfies ElectricChargeOrbRuntime;

  return g;
}

export function updateElectricChargeOrb(runtime: ElectricChargeOrbRuntime, nowSec: number): void {
  const boost = runtime.sparkBoost;
  const flicker = 0.70 + 0.30 * Math.sin(nowSec * 19.0 + runtime.seed * 2.1);
  runtime.coreMat.emissiveIntensity = 1.55 + flicker * 0.55 + boost * 1.45;
  const sm = runtime.haloSprite.material as THREE.SpriteMaterial;
  sm.opacity = Math.min(0.88, 0.34 + flicker * 0.16 + boost * 0.42);
  runtime.haloSprite.scale.setScalar(runtime.baseRadius * (3.0 + flicker * 0.22 + boost * 0.92));

  for (let i = 0; i < runtime.arcLines.length; i++) {
    const arc = runtime.arcLines[i];
    const mat = runtime.arcMats[i];
    arc.rotation.x += 0.048 * (i % 2 === 0 ? 1 : -1) * (1 + boost * 2.4);
    arc.rotation.y += 0.068 * (i % 3 === 0 ? -1 : 1) * (1 + boost * 2.4);
    arc.rotation.z += 0.040 * (1 + boost * 2.0);
    const pulse = 0.94 + 0.12 * Math.sin(nowSec * (15 + i * 5) + runtime.seed + i) + boost * 0.22;
    arc.scale.setScalar(pulse);
    mat.opacity = Math.min(1.0, (0.45 + 0.52 * Math.abs(Math.sin(nowSec * (12 + i * 4.9) + runtime.seed))) + boost * 0.42);
  }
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

  // Non-mirrored periodic seamless tile blend (keeps 72%+ of each trash mound razor sharp with ZERO butterfly mirror seams!)
  vec3 sampleTrashTile(sampler2D tex, vec2 uv) {
    vec2 f = fract(uv);
    // Keep strictly inside the crisp photo frame (avoiding any edge border darkening)
    vec2 uvA = mix(vec2(0.03), vec2(0.97), f);
    vec2 uvB = mix(vec2(0.03), vec2(0.97), fract(f + vec2(0.5, 0.37)));
    // Soft mask only within the outer ~18% wrap border so textures never double-blur in the middle
    vec2 e = smoothstep(0.0, 0.18, f) * smoothstep(1.0, 0.82, f);
    float mask = clamp(e.x * e.y, 0.0, 1.0);
    vec3 cA = texture2D(tex, uvA).rgb;
    vec3 cB = texture2D(tex, uvB).rgb;
    return mix(cB, cA, mask);
  }

  // Orthogonal 3-axis spherical projection for seamless organic planetary waste coverage
  vec3 sampleTrashTriplanar(sampler2D tex, vec3 nDir, float scale) {
    vec3 w = pow(abs(nDir), vec3(3.4));
    w /= max(0.0001, w.x + w.y + w.z);
    vec2 uvX = nDir.zy * scale + vec2(0.11, 0.23);
    vec2 uvY = nDir.xz * scale + vec2(0.41, 0.07);
    vec2 uvZ = nDir.xy * scale + vec2(0.27, 0.53);
    return sampleTrashTile(tex, uvX) * w.x
         + sampleTrashTile(tex, uvY) * w.y
         + sampleTrashTile(tex, uvZ) * w.z;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewDir);
    vec3 L = normalize(uSunDir);

    float spin = uTime * 0.0028;
    float cs = cos(spin);
    float sn = sin(spin);
    vec3 pDir = normalize(vec3(N.x * cs - N.z * sn, N.y, N.x * sn + N.z * cs));

    // Primary sprawling orbital landfill heaps + secondary macro variation so no repetition reads from afar
    vec3 scrapFine = sampleTrashTriplanar(uDayTex, pDir, 0.78);
    vec3 scrapMacro = sampleTrashTriplanar(uDayTex, normalize(vec3(pDir.z, pDir.y, -pDir.x)), 0.34);
    float macroMix = smoothstep(0.28, 0.74, 0.5 + 0.5 * sin(pDir.x * 5.2 + pDir.y * 3.9 - pDir.z * 4.4));
    vec3 scrapTex = mix(scrapFine, scrapMacro * 0.88 + scrapFine * 0.12, macroMix * 0.32);

    // High-relief canyon & trash mountain bump gradient
    float eps = 0.009;
    float hC = dot(scrapFine, vec3(0.3, 0.59, 0.11));
    float hX = dot(sampleTrashTriplanar(uDayTex, normalize(pDir + vec3(eps, 0.0, 0.0)), 0.78), vec3(0.3, 0.59, 0.11));
    float hY = dot(sampleTrashTriplanar(uDayTex, normalize(pDir + vec3(0.0, eps, 0.0)), 0.78), vec3(0.3, 0.59, 0.11));
    vec3 bumpedN = normalize(N + vec3((hC - hX) * 3.4, (hC - hY) * 3.4, 0.0));

    float ndl = dot(bumpedN, L);
    float diffuse = max(0.0, ndl);
    float daySide = smoothstep(-0.24, 0.48, ndl);

    // Faint dull specular glint off crushed metal valleys & plastic sheet hills
    vec3 H = normalize(L + V);
    float metalGlint = pow(max(0.0, dot(bumpedN, H)), 20.0) * 0.18 * daySide;

    // Extract glowing orange waste-incinerator pits so furnaces smolder visibly across the dusk/dark limb
    float warmDiff = scrapFine.r - scrapFine.b;
    float orangeCore = warmDiff * smoothstep(0.56, 0.94, scrapFine.r) * smoothstep(0.18, 0.48, scrapFine.r - scrapFine.g * 0.55);
    float furnaceGlow = smoothstep(0.16, 0.44, orangeCore);
    float flicker = 0.84 + 0.16 * sin(uTime * 3.3 + pDir.x * 13.0 + pDir.z * 9.0);

    vec3 litScrap = scrapTex * (0.16 + 0.98 * diffuse) + vec3(0.84, 0.70, 0.52) * metalGlint;
    litScrap += vec3(1.0, 0.44, 0.08) * furnaceGlow * (0.85 + 0.9 * (1.0 - daySide)) * flicker;

    // Polluted amber-grey industrial smog haze hugging the outer sphere subtly
    float ndv = clamp(dot(N, V), 0.0, 1.0);
    float smogBand = pow(1.0 - ndv, 2.7);
    vec3 smogColor = mix(vec3(0.28, 0.23, 0.19), vec3(0.72, 0.58, 0.42), daySide);
    vec3 col = mix(litScrap, smogColor, smogBand * (0.16 + 0.34 * daySide));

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
  trashBaleMat: THREE.MeshStandardMaterial;
  garbageBagMat: THREE.MeshStandardMaterial;
  garbageBagBlueMat: THREE.MeshStandardMaterial;
  cardboardMat: THREE.MeshStandardMaterial;
  rustBarrelMat: THREE.MeshStandardMaterial;
  tireScrapMat: THREE.MeshStandardMaterial;
  chipWrappersMat: THREE.MeshStandardMaterial;
  cellophaneMat: THREE.MeshStandardMaterial;
  rocketHullMat: THREE.MeshStandardMaterial;
  goldFoilMat: THREE.MeshStandardMaterial;
  nozzleMat: THREE.MeshStandardMaterial;
  scrapHullMat: THREE.MeshStandardMaterial;
  rustIronMat: THREE.MeshStandardMaterial;
  darkSteelMat: THREE.MeshStandardMaterial;
  applianceCasingMat: THREE.MeshStandardMaterial;
  plasticJugMat: THREE.MeshStandardMaterial;
  crackedScreenMat: THREE.MeshStandardMaterial;
  boxGeo: THREE.BoxGeometry;
  crushedBaleGeo: THREE.BoxGeometry;
  crinkledPouchGeo: THREE.BoxGeometry;
  tornSheetGeo: THREE.PlaneGeometry;
  cylGeo: THREE.CylinderGeometry;
  dentedDrumGeo: THREE.CylinderGeometry;
  fairingGeo: THREE.CylinderGeometry;
  nozzleGeo: THREE.CylinderGeometry;
  lumpBagGeo: THREE.IcosahedronGeometry;
  tireGeo: THREE.TorusGeometry;
  strapGeo: THREE.TorusGeometry;
}

const MAP8_WASTE_URLS = {
  bale: '/assets/images/map8_trash_bale_hd_1798508266216.jpg',
  bag: '/assets/images/map8_garbage_bag_hd_1798508267167.jpg',
  cardboard: '/assets/images/map8_cardboard_waste_hd_1798508267456.jpg',
  barrel: '/assets/images/map8_rust_barrel_hd_1798508268886.jpg',
  tire: '/assets/images/map8_tire_scrap_hd_1798508269185.jpg',
  chip: '/assets/images/map8_chip_wrappers_hd_1798509766158.jpg',
  cello: '/assets/images/map8_cellophane_wrap_hd_1798509766544.jpg',
  rocket: '/assets/images/map8_rocket_debris_hd_1798509766296.jpg',
  scrap: '/assets/images/map8_scrap_metal.jpg',
} as const;

const cachedWasteImgs = new Map<string, HTMLImageElement>();

function applyWastePhotoToPbr(
  img: HTMLImageElement,
  albedoTex: THREE.CanvasTexture,
  bumpTex: THREE.CanvasTexture,
  roughTex: THREE.CanvasTexture,
  bumpContrast: number,
  roughMin: number,
  roughMax: number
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
  roughMax: number
): { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture; rough: THREE.CanvasTexture } {
  const size = 256;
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
      applyWastePhotoToPbr(cached, albedo, bump, rough, bumpContrast, roughMin, roughMax);
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedWasteImgs.set(url, img);
        applyWastePhotoToPbr(img, albedo, bump, rough, bumpContrast, roughMin, roughMax);
      };
      img.src = url;
    }
  }
  return { albedo, bump, rough };
}

function createCrushedBaleGeometry(): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(1, 1, 1, 5, 5, 5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    // Subtle bulging between two horizontal steel baling straps at y = +-0.26
    const strapIndent =
      Math.exp(-Math.pow((y - 0.26) * 14, 2)) + Math.exp(-Math.pow((y + 0.26) * 14, 2));
    const organic =
      Math.sin(x * 10.4 + z * 8.1) * 0.032 + Math.cos(y * 11.2 - x * 6.5) * 0.025;
    const radialScale = 1.0 - strapIndent * 0.075 + organic;
    pos.setXYZ(i, x * radialScale, y + Math.sin(x * 7.2 + z * 6.1) * 0.028, z * radialScale);
  }
  geo.computeVertexNormals();
  return geo;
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
    // Bulgy contents pressing outward against crinkled taut plastic + flattened sagging base
    const lumps =
      Math.sin(nx * 5.2 + nz * 3.8) * 0.095 +
      Math.cos(ny * 4.7 - nx * 4.1) * 0.08 +
      Math.sin(nz * 6.5 + ny * 3.1) * 0.055;
    const pinchTop = ny > 0.55 ? 1.0 - (ny - 0.55) * 0.52 : 1.0;
    const flatBase = ny < -0.55 ? -0.55 + (ny + 0.55) * 0.35 : ny;
    const s = 1.0 + lumps;
    pos.setXYZ(i, x * s * pinchTop, flatBase * 0.5 * (1.0 + lumps * 0.55), z * s * pinchTop);
  }
  geo.computeVertexNormals();
  return geo;
}

function createDentedDrumGeometry(): THREE.CylinderGeometry {
  const geo = new THREE.CylinderGeometry(0.5, 0.5, 1, 16, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.sqrt(x * x + z * z);
    if (r < 0.05) continue;
    // Embossed rolling hoops at y = +-0.18 + crushed side dent
    const hoop =
      (Math.exp(-Math.pow((y - 0.18) * 20, 2)) + Math.exp(-Math.pow((y + 0.18) * 20, 2))) * 0.065;
    const dentAngle = Math.atan2(z, x);
    const dent =
      Math.max(0, Math.cos(dentAngle - 0.7)) *
      Math.exp(-Math.pow(y * 3.2, 2)) *
      0.16;
    const nr = (r + hoop) * (1.0 - dent);
    pos.setXYZ(i, (x / r) * nr, y, (z / r) * nr);
  }
  geo.computeVertexNormals();
  return geo;
}

function createCrinkledPouchGeometry(): THREE.BoxGeometry {
  const geo = new THREE.BoxGeometry(1, 0.28, 1.38, 6, 3, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const edgePinch = Math.exp(-Math.pow((Math.abs(z) - 0.69) * 14, 2));
    const puff = Math.cos(x * 2.5) * Math.cos(z * 1.9) * 0.22;
    const crinkle =
      Math.sin(x * 16.0 + z * 11.0) * 0.04 + Math.cos(z * 19.0 - x * 13.0) * 0.032;
    pos.setXYZ(
      i,
      x * (1.0 + edgePinch * 0.06),
      y * (1.0 - edgePinch * 0.72 + Math.abs(puff)) + crinkle,
      z
    );
  }
  geo.computeVertexNormals();
  return geo;
}

function createTornPlasticSheetGeometry(): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(1.5, 1.25, 8, 7);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const wave =
      Math.sin(x * 4.5 + y * 2.1) * 0.22 +
      Math.cos(y * 5.8 - x * 3.4) * 0.14 +
      Math.sin((x + y) * 9.0) * 0.06;
    pos.setXYZ(i, x, y, wave);
  }
  geo.computeVertexNormals();
  return geo;
}

export function createSpaceJunkSharedResources(registerTex: RegisterTexFn): SpaceJunkSharedResources {
  const bale = createWastePbrSet(registerTex, MAP8_WASTE_URLS.bale, '#7c7568', 1, 1, 1.15, 95, 225);
  const bag = createWastePbrSet(registerTex, MAP8_WASTE_URLS.bag, '#262b33', 1.3, 1.3, 1.05, 58, 172);
  const card = createWastePbrSet(registerTex, MAP8_WASTE_URLS.cardboard, '#8c6e50', 1.2, 1.2, 1.2, 185, 244);
  const barrel = createWastePbrSet(registerTex, MAP8_WASTE_URLS.barrel, '#9f7b38', 1, 1, 1.25, 108, 228);
  const tire = createWastePbrSet(registerTex, MAP8_WASTE_URLS.tire, '#242426', 2, 1, 1.3, 190, 246);
  const chip = createWastePbrSet(registerTex, MAP8_WASTE_URLS.chip, '#d45a3a', 1, 1, 1.15, 36, 130);
  const cello = createWastePbrSet(registerTex, MAP8_WASTE_URLS.cello, '#b8d4ea', 1.2, 1.2, 1.1, 24, 105);
  const rocket = createWastePbrSet(registerTex, MAP8_WASTE_URLS.rocket, '#d9d8d4', 1, 1, 1.2, 92, 212);
  const scrap = createWastePbrSet(registerTex, MAP8_WASTE_URLS.scrap, '#7a7570', 1, 1, 1.1, 102, 212);

  const trashBaleMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: bale.albedo,
    bumpMap: bale.bump,
    bumpScale: 1.45,
    roughnessMap: bale.rough,
    roughness: 0.88,
    metalness: 0.24,
    emissive: 0x1e1b18,
    emissiveIntensity: 0.34,
  });
  const garbageBagMat = new THREE.MeshStandardMaterial({
    color: 0xd0d9e4,
    map: bag.albedo,
    bumpMap: bag.bump,
    bumpScale: 1.35,
    roughnessMap: bag.rough,
    roughness: 0.48,
    metalness: 0.12,
    emissive: 0x181f28,
    emissiveIntensity: 0.36,
  });
  const garbageBagBlueMat = new THREE.MeshStandardMaterial({
    color: 0x7499be,
    map: bag.albedo,
    bumpMap: bag.bump,
    bumpScale: 1.3,
    roughnessMap: bag.rough,
    roughness: 0.46,
    metalness: 0.12,
    emissive: 0x122233,
    emissiveIntensity: 0.34,
  });
  const cardboardMat = new THREE.MeshStandardMaterial({
    color: 0xf4e4cd,
    map: card.albedo,
    bumpMap: card.bump,
    bumpScale: 1.15,
    roughnessMap: card.rough,
    roughness: 0.94,
    metalness: 0.02,
    emissive: 0x241b12,
    emissiveIntensity: 0.32,
  });
  const rustBarrelMat = new THREE.MeshStandardMaterial({
    color: 0xfaf2e8,
    map: barrel.albedo,
    bumpMap: barrel.bump,
    bumpScale: 1.25,
    roughnessMap: barrel.rough,
    roughness: 0.72,
    metalness: 0.42,
    emissive: 0x261d10,
    emissiveIntensity: 0.30,
  });
  const tireScrapMat = new THREE.MeshStandardMaterial({
    color: 0xd4d4d8,
    map: tire.albedo,
    bumpMap: tire.bump,
    bumpScale: 1.5,
    roughnessMap: tire.rough,
    roughness: 0.90,
    metalness: 0.08,
    emissive: 0x18181b,
    emissiveIntensity: 0.34,
  });
  const chipWrappersMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: chip.albedo,
    bumpMap: chip.bump,
    bumpScale: 1.2,
    roughnessMap: chip.rough,
    roughness: 0.32,
    metalness: 0.68,
    emissive: 0x221a16,
    emissiveIntensity: 0.36,
    side: THREE.DoubleSide,
  });
  const cellophaneMat = new THREE.MeshStandardMaterial({
    color: 0xdff2ff,
    map: cello.albedo,
    bumpMap: cello.bump,
    bumpScale: 1.0,
    roughnessMap: cello.rough,
    roughness: 0.16,
    metalness: 0.12,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    emissive: 0x1e2c38,
    emissiveIntensity: 0.28,
  });
  const rocketHullMat = new THREE.MeshStandardMaterial({
    color: 0xf4f2ec,
    map: rocket.albedo,
    bumpMap: rocket.bump,
    bumpScale: 1.15,
    roughnessMap: rocket.rough,
    roughness: 0.56,
    metalness: 0.54,
    emissive: 0x1e2024,
    emissiveIntensity: 0.32,
    side: THREE.DoubleSide,
  });
  const goldFoilMat = new THREE.MeshStandardMaterial({
    color: 0xe6ad36,
    bumpMap: cello.bump,
    bumpScale: 1.2,
    roughness: 0.24,
    metalness: 0.88,
    emissive: 0x2b1e06,
    emissiveIntensity: 0.26,
    side: THREE.DoubleSide,
  });
  const nozzleMat = new THREE.MeshStandardMaterial({
    color: 0x727882,
    bumpMap: rocket.bump,
    bumpScale: 0.9,
    roughness: 0.42,
    metalness: 0.86,
    emissive: 0x14171c,
    emissiveIntensity: 0.22,
    side: THREE.DoubleSide,
  });
  const scrapHullMat = new THREE.MeshStandardMaterial({
    color: 0xd8cfc4,
    map: scrap.albedo,
    bumpMap: scrap.bump,
    bumpScale: 1.0,
    roughnessMap: scrap.rough,
    roughness: 0.68,
    metalness: 0.48,
    emissive: 0x1e1b18,
    emissiveIntensity: 0.26,
  });
  const rustIronMat = new THREE.MeshStandardMaterial({
    color: 0x9c5f3f,
    map: barrel.albedo,
    bumpMap: barrel.bump,
    bumpScale: 0.9,
    roughness: 0.82,
    metalness: 0.36,
    emissive: 0x24150c,
    emissiveIntensity: 0.24,
  });
  const darkSteelMat = new THREE.MeshStandardMaterial({
    color: 0x525a64,
    roughness: 0.48,
    metalness: 0.72,
  });
  const applianceCasingMat = new THREE.MeshStandardMaterial({
    color: 0xc8c0ae,
    map: scrap.albedo,
    bumpMap: scrap.bump,
    bumpScale: 0.55,
    roughness: 0.74,
    metalness: 0.14,
    emissive: 0x201d18,
    emissiveIntensity: 0.26,
  });
  const plasticJugMat = new THREE.MeshStandardMaterial({
    color: 0x4ea2dc,
    roughness: 0.38,
    metalness: 0.04,
    emissive: 0x0e283a,
    emissiveIntensity: 0.22,
  });
  const crackedScreenMat = new THREE.MeshStandardMaterial({
    color: 0x1a2c38,
    roughness: 0.18,
    metalness: 0.42,
  });

  return {
    trashBaleMat,
    garbageBagMat,
    garbageBagBlueMat,
    cardboardMat,
    rustBarrelMat,
    tireScrapMat,
    chipWrappersMat,
    cellophaneMat,
    rocketHullMat,
    goldFoilMat,
    nozzleMat,
    scrapHullMat,
    rustIronMat,
    darkSteelMat,
    applianceCasingMat,
    plasticJugMat,
    crackedScreenMat,
    boxGeo: new THREE.BoxGeometry(1, 1, 1),
    crushedBaleGeo: createCrushedBaleGeometry(),
    crinkledPouchGeo: createCrinkledPouchGeometry(),
    tornSheetGeo: createTornPlasticSheetGeometry(),
    cylGeo: new THREE.CylinderGeometry(0.5, 0.5, 1, 14),
    dentedDrumGeo: createDentedDrumGeometry(),
    fairingGeo: new THREE.CylinderGeometry(0.18, 0.62, 1.55, 16, 2, true, 0, Math.PI * 1.05),
    nozzleGeo: new THREE.CylinderGeometry(0.28, 0.64, 1.18, 18, 4, true),
    lumpBagGeo: createLumpyGarbageBagGeometry(),
    tireGeo: new THREE.TorusGeometry(0.5, 0.21, 10, 24),
    strapGeo: new THREE.TorusGeometry(0.5, 0.032, 6, 20),
  };
}

/**
 * Map 8: Builds 12 COMPLETELY DIVERSE garbage, household waste, packaging & rocket/spacecraft debris assemblies (ZERO gears!).
 */
export function createSpaceJunkAssembly(
  shared: SpaceJunkSharedResources,
  seed: number,
  radius: number
): THREE.Group {
  const g = new THREE.Group();
  const s = Math.max(3.4, radius);
  const rand = makeSeededRand(seed * 137 + 19);
  const variant = Math.abs(Math.floor(seed)) % 12;

  if (variant === 0) {
    // 1. Compressed Industrial Recycling Trash Bale Cube
    const bale = new THREE.Mesh(shared.crushedBaleGeo, shared.trashBaleMat);
    bale.scale.set(s * (1.15 + rand() * 0.26), s * (0.95 + rand() * 0.25), s * 1.16);
    g.add(bale);
    for (const sy of [-0.28, 0.28]) {
      const strapX = new THREE.Mesh(shared.boxGeo, shared.darkSteelMat);
      strapX.scale.set(s * 1.32, s * 0.04, s * 1.22);
      strapX.position.y = sy * s;
      g.add(strapX);
    }
    const flap = new THREE.Mesh(shared.boxGeo, shared.cardboardMat);
    flap.scale.set(s * 0.62, s * 0.07, s * 0.56);
    flap.position.set(s * 0.56, s * 0.26, s * 0.22);
    flap.rotation.set(0.32, 0.2, -0.58);
    g.add(flap);
  } else if (variant === 1) {
    // 2. Torn Wet Black & Slate-Blue Garbage Bag Cluster
    const bagSpecs: Array<[number, number, number, number, number, number, boolean]> = [
      [-0.28, 0.05, 0.08, 1.05, 0.88, 0.96, false],
      [0.34, -0.14, -0.12, 0.92, 0.78, 0.86, true],
      [0.06, 0.42, -0.18, 0.84, 0.72, 0.82, false],
      [-0.14, -0.38, -0.26, 0.76, 0.68, 0.72, true],
    ];
    for (let i = 0; i < bagSpecs.length; i++) {
      const [px, py, pz, sx, sy, sz, isBlue] = bagSpecs[i];
      const bag = new THREE.Mesh(
        shared.lumpBagGeo,
        isBlue ? shared.garbageBagBlueMat : shared.garbageBagMat
      );
      bag.scale.set(s * sx * (0.9 + rand() * 0.22), s * sy, s * sz);
      bag.position.set(px * s, py * s, pz * s);
      bag.rotation.set(rand() * 2, rand() * 3, rand() * 2);
      g.add(bag);
    }
    const jug = new THREE.Mesh(shared.cylGeo, shared.plasticJugMat);
    jug.scale.set(s * 0.24, s * 0.48, s * 0.24);
    jug.position.set(-s * 0.52, s * 0.22, s * 0.32);
    jug.rotation.set(1.1, 0.4, 0.5);
    g.add(jug);
  } else if (variant === 2) {
    // 3. Dented Rusted Chemical / Oil Waste Barrel Cluster
    const drums: Array<[number, number, number, number, number, boolean]> = [
      [-0.36, 0.14, 0.08, 0.28, 0.12, true],
      [0.34, -0.06, -0.1, -0.18, 0.42, false],
      [0.02, -0.34, 0.28, 1.38, -0.26, true],
    ];
    for (let i = 0; i < drums.length; i++) {
      const [px, py, pz, rx, rz, isYellow] = drums[i];
      const drum = new THREE.Mesh(
        shared.dentedDrumGeo,
        isYellow ? shared.rustBarrelMat : shared.rustIronMat
      );
      drum.scale.set(s * 0.66, s * (0.95 + rand() * 0.3), s * 0.66);
      drum.position.set(px * s, py * s, pz * s);
      drum.rotation.set(rx + rand() * 0.3, rand() * 3, rz);
      g.add(drum);
    }
    const bentPipe = new THREE.Mesh(shared.cylGeo, shared.darkSteelMat);
    bentPipe.scale.set(s * 0.14, s * 1.75, s * 0.14);
    bentPipe.position.set(0.08 * s, s * 0.32, -0.22 * s);
    bentPipe.rotation.set(0.32, 0.15, 1.18);
    g.add(bentPipe);
  } else if (variant === 3) {
    // 4. Ripped Soggy Corrugated Cardboard Heap
    const box1 = new THREE.Mesh(shared.boxGeo, shared.cardboardMat);
    box1.scale.set(s * 1.24, s * 0.72, s * 0.98);
    g.add(box1);
    const flatSheet = new THREE.Mesh(shared.tornSheetGeo, shared.cardboardMat);
    flatSheet.scale.setScalar(s * 1.05);
    flatSheet.position.set(-s * 0.22, s * 0.42, s * 0.18);
    flatSheet.rotation.set(-0.5, 0.3, 0.25);
    g.add(flatSheet);
    const trashBag = new THREE.Mesh(shared.lumpBagGeo, shared.garbageBagMat);
    trashBag.scale.set(s * 0.74, s * 0.58, s * 0.68);
    trashBag.position.set(-s * 0.42, -s * 0.28, s * 0.24);
    g.add(trashBag);
  } else if (variant === 4) {
    // 5. Busted Discarded CRT Monitor / Household Appliance Casing
    const shell = new THREE.Mesh(shared.boxGeo, shared.applianceCasingMat);
    shell.scale.set(s * 1.18, s * 0.96, s * 0.92);
    g.add(shell);
    const rearBox = new THREE.Mesh(shared.boxGeo, shared.darkSteelMat);
    rearBox.scale.set(s * 0.76, s * 0.66, s * 0.58);
    rearBox.position.set(0, 0.02 * s, -s * 0.62);
    g.add(rearBox);
    const screen = new THREE.Mesh(shared.boxGeo, shared.crackedScreenMat);
    screen.scale.set(s * 0.94, s * 0.72, s * 0.12);
    screen.position.set(0, 0.04 * s, s * 0.44);
    g.add(screen);
    const cable = new THREE.Mesh(shared.tireGeo, shared.tireScrapMat);
    cable.scale.set(s * 0.56, s * 0.56, s * 0.24);
    cable.position.set(s * 0.48, -s * 0.44, -s * 0.36);
    cable.rotation.set(0.8, 0.4, 0.3);
    g.add(cable);
  } else if (variant === 5) {
    // 6. Crushed Shredded Scrap-Metal Cube & Bent Salvage Rail
    const core = new THREE.Mesh(shared.crushedBaleGeo, shared.scrapHullMat);
    core.scale.set(s * 1.32, s * 0.82, s * 1.04);
    g.add(core);
    const rippedDoor = new THREE.Mesh(shared.boxGeo, shared.rustBarrelMat);
    rippedDoor.scale.set(s * 1.05, s * 0.12, s * 0.78);
    rippedDoor.position.set(s * 0.26, s * 0.46, -s * 0.16);
    rippedDoor.rotation.set(0.36, 0.18, -0.46);
    g.add(rippedDoor);
    const bentBar = new THREE.Mesh(shared.boxGeo, shared.darkSteelMat);
    bentBar.scale.set(s * 2.05, s * 0.14, s * 0.14);
    bentBar.position.set(0.18 * s, -s * 0.16, s * 0.34);
    bentBar.rotation.set(0.24, 0.42, 0.26);
    g.add(bentBar);
  } else if (variant === 6) {
    // 7. Worn Cracked Rubber Tire + Plastic Jug + Waste Pipe Bundle
    const tireA = new THREE.Mesh(shared.tireGeo, shared.tireScrapMat);
    tireA.scale.set(s * 1.18, s * 1.18, s * 1.12);
    g.add(tireA);
    const tireB = new THREE.Mesh(shared.tireGeo, shared.tireScrapMat);
    tireB.scale.set(s * 0.94, s * 0.94, s * 0.96);
    tireB.position.set(s * 0.46, -s * 0.22, -s * 0.24);
    tireB.rotation.set(-0.55, 0.85, 0.42);
    g.add(tireB);
    const stuffedBag = new THREE.Mesh(shared.lumpBagGeo, shared.garbageBagBlueMat);
    stuffedBag.scale.set(s * 0.76, s * 0.70, s * 0.72);
    g.add(stuffedBag);
    const pipe = new THREE.Mesh(shared.cylGeo, shared.rustIronMat);
    pipe.scale.set(s * 0.18, s * 1.65, s * 0.18);
    pipe.rotation.set(0.45, -0.3, 1.08);
    g.add(pipe);
  } else if (variant === 7) {
    // 8. Crinkled Colorful Potato Chip Bags & Foil Snack Wrappers!
    const count = 3 + Math.floor(rand() * 2);
    for (let i = 0; i < count; i++) {
      const pouch = new THREE.Mesh(shared.crinkledPouchGeo, shared.chipWrappersMat);
      pouch.scale.setScalar(s * (0.72 + rand() * 0.48));
      pouch.position.set(
        (rand() - 0.5) * s * 0.9,
        (rand() - 0.5) * s * 0.65,
        (rand() - 0.5) * s * 0.85
      );
      pouch.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      g.add(pouch);
    }
    const wrapperSheet = new THREE.Mesh(shared.tornSheetGeo, shared.chipWrappersMat);
    wrapperSheet.scale.setScalar(s * 0.92);
    wrapperSheet.position.set(s * 0.35, -s * 0.2, 0);
    wrapperSheet.rotation.set(0.6, 0.8, 0.3);
    g.add(wrapperSheet);
  } else if (variant === 8) {
    // 9. Translucent Crumpled Cellophane Wrap & Plastic Shopping Bag Cloud!
    for (let i = 0; i < 4; i++) {
      const sheet = new THREE.Mesh(shared.tornSheetGeo, shared.cellophaneMat);
      sheet.scale.set(
        s * (0.85 + rand() * 0.62),
        s * (0.75 + rand() * 0.55),
        s * (0.9 + rand() * 0.45)
      );
      sheet.position.set(
        (rand() - 0.5) * s * 0.75,
        (rand() - 0.5) * s * 0.65,
        (rand() - 0.5) * s * 0.75
      );
      sheet.rotation.set(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI);
      g.add(sheet);
    }
    const trappedBottle = new THREE.Mesh(shared.cylGeo, shared.plasticJugMat);
    trappedBottle.scale.set(s * 0.26, s * 0.68, s * 0.26);
    trappedBottle.rotation.set(0.8, 0.3, 1.1);
    g.add(trappedBottle);
  } else if (variant === 9) {
    // 10. Scorched Orbital Rocket Nosecone Fairing Half!
    const fairing = new THREE.Mesh(shared.fairingGeo, shared.rocketHullMat);
    fairing.scale.setScalar(s * 1.18);
    fairing.rotation.set(0.32, 0.4, 0.18);
    g.add(fairing);

    // Internal structural aerospace bulkhead ribs + gold thermal insulation patch
    for (const ry of [-0.36, 0.12, 0.52]) {
      const rib = new THREE.Mesh(shared.strapGeo, shared.darkSteelMat);
      rib.scale.setScalar(s * (ry < 0 ? 1.24 : ry < 0.3 ? 0.96 : 0.68));
      rib.rotation.x = Math.PI * 0.5;
      rib.position.y = ry * s;
      g.add(rib);
    }
    const kapton = new THREE.Mesh(shared.tornSheetGeo, shared.goldFoilMat);
    kapton.scale.setScalar(s * 0.58);
    kapton.position.set(-s * 0.2, -s * 0.18, s * 0.12);
    kapton.rotation.set(0.4, 1.2, 0.3);
    g.add(kapton);
  } else if (variant === 10) {
    // 11. Sheared Rocket Engine Thruster Nozzle Bell!
    const bell = new THREE.Mesh(shared.nozzleGeo, shared.nozzleMat);
    bell.scale.setScalar(s * 1.16);
    bell.rotation.set(0.55, 0.2, 0.35);
    g.add(bell);

    for (const ry of [-0.42, -0.05, 0.30]) {
      const coolingRing = new THREE.Mesh(shared.strapGeo, shared.darkSteelMat);
      coolingRing.scale.setScalar(s * (ry < -0.2 ? 1.38 : ry < 0.1 ? 1.04 : 0.78));
      coolingRing.rotation.x = Math.PI * 0.5;
      coolingRing.position.y = ry * s;
      g.add(coolingRing);
    }
    const feedPipe = new THREE.Mesh(shared.cylGeo, shared.rocketHullMat);
    feedPipe.scale.set(s * 0.16, s * 1.55, s * 0.16);
    feedPipe.position.set(s * 0.38, s * 0.42, 0);
    feedPipe.rotation.z = -0.52;
    g.add(feedPipe);
  } else {
    // 12. Broken Spacecraft Thermal Gold-Foil Panel & Bent Strut Debris!
    const panel = new THREE.Mesh(shared.boxGeo, shared.rocketHullMat);
    panel.scale.set(s * 1.48, s * 0.18, s * 0.88);
    g.add(panel);
    const goldWrap = new THREE.Mesh(shared.tornSheetGeo, shared.goldFoilMat);
    goldWrap.scale.setScalar(s * 0.92);
    goldWrap.position.set(s * 0.22, s * 0.22, -s * 0.08);
    goldWrap.rotation.set(-0.35, 0.2, 0.28);
    g.add(goldWrap);
    const strut = new THREE.Mesh(shared.cylGeo, shared.darkSteelMat);
    strut.scale.set(s * 0.1, s * 2.1, s * 0.1);
    strut.position.set(-s * 0.25, -s * 0.24, s * 0.32);
    strut.rotation.set(0.45, 0.2, 1.12);
    g.add(strut);
    const filmScrap = new THREE.Mesh(shared.tornSheetGeo, shared.cellophaneMat);
    filmScrap.scale.setScalar(s * 0.76);
    filmScrap.position.set(-s * 0.52, s * 0.34, 0.12 * s);
    filmScrap.rotation.set(0.7, -0.5, 0.4);
    g.add(filmScrap);
  }

  return g;
}
