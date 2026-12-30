import * as THREE from 'three';

type RegisterTexFn = (tex: THREE.Texture) => THREE.Texture;

function makeSeededRand(seed: number): () => number {
  let s = (Math.floor(seed * 16807) + 397) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 48271) % 2147483647;
    return (s & 0xfffffff) / 0xfffffff;
  };
}

export interface JellyfishSharedResources {
  bellTex: THREE.CanvasTexture;
  glowSpriteTex: THREE.CanvasTexture;
  nematocystTex: THREE.CanvasTexture;
}

export interface JellyfishRuntime {
  species: number;
  bellMesh: THREE.Mesh;
  bellMat: THREE.ShaderMaterial;
  innerBellMat: THREE.ShaderMaterial;
  gonadGroup: THREE.Group;
  oralArms: Array<{
    mesh: THREE.Mesh;
    mat: THREE.ShaderMaterial;
    phase: number;
    swayAmp: number;
    baseRotZ: number;
    baseRotX: number;
  }>;
  tentacles: Array<{
    mesh: THREE.Mesh;
    mat: THREE.ShaderMaterial;
    phase: number;
    swayAmp: number;
    baseRotZ: number;
    baseRotX: number;
  }>;
  haloSprite: THREE.Sprite;
  baseRadius: number;
  baseY: number;
  pulseRate: number;
  phaseOffset: number;
  driftTiltX: number;
  driftTiltZ: number;
}

const JELLYFISH_BELL_URL = '/assets/images/map5_jellyfish_bell_hd_1798509768072.jpg';
let cachedBellImg: HTMLImageElement | null = null;

const JELLY_BELL_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  uniform float uSpecies;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying float vRimT;

  void main() {
    vUv = uv;
    // y in [0..1] where 1 = apex of umbrella, 0 = scalloped lower bell margin
    float rimT = clamp(1.0 - uv.y, 0.0, 1.0);
    vRimT = rimT;

    // Realistic asymmetric cnidarian jet-propulsion wave traveling apex -> margin
    float travel = sin(uPulse - rimT * 2.45);
    float secondaryWave = sin(uPulse * 2.0 - rimT * 4.2) * 0.025 * rimT;
    float flare = (0.065 + 0.175 * pow(rimT, 1.48)) * travel + secondaryWave;
    float verticalSquash = -0.085 * sin(uPulse) * (1.0 - rimT * 0.42);

    // Organic scalloped lappet margin lobes around the bell skirt
    float angle = atan(position.z, position.x);
    float lobeFreq = uSpecies > 3.5 ? 20.0 : uSpecies > 2.5 ? 16.0 : uSpecies > 1.5 ? 24.0 : 12.0;
    float scallop = sin(angle * lobeFreq) * 0.048 * pow(rimT, 2.35);
    float microRuffle = sin(angle * (lobeFreq * 2.0) + uTime * 1.4) * 0.014 * pow(rimT, 3.2);

    vec3 p = position;
    p.xz *= 1.0 + flare + scallop + microRuffle;
    p.y += verticalSquash + cos(angle * lobeFreq) * 0.028 * pow(rimT, 2.4);
    vLocalPos = p;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const JELLY_BELL_FRAGMENT = /* glsl */ `
  uniform sampler2D uBellTex;
  uniform vec3 uPrimaryColor;
  uniform vec3 uSecondaryColor;
  uniform vec3 uRimColor;
  uniform float uTime;
  uniform float uPulse;
  uniform float uSpecies;
  uniform float uIsInner;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vLocalPos;
  varying float vRimT;

  float hash21j(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 1.85);
    float crispRim = pow(1.0 - ndv, 3.6);

    // Polar radial UV maps macro radial vascular veins cleanly from apex to margin
    float angle = vUv.x * 6.2831853;
    float rad = vRimT * 0.45;
    vec2 radialUv = vec2(0.5 + cos(angle) * rad, 0.5 + sin(angle) * rad);
    vec3 veinSample = texture2D(uBellTex, radialUv).rgb;
    float veinLuma = dot(veinSample, vec3(0.299, 0.587, 0.114));

    // Delicate multi-frequency gastrovascular radial canals & ring canal network
    float primaryFreq = uSpecies > 3.5 ? 16.0 : uSpecies > 2.5 ? 12.0 : uSpecies > 1.5 ? 24.0 : 8.0;
    float mainCanals = pow(abs(cos(angle * primaryFreq * 0.5)), 14.0) * smoothstep(0.06, 0.25, vRimT);
    float fineCanals = pow(abs(cos(angle * primaryFreq)), 20.0) * smoothstep(0.32, 0.72, vRimT) * 0.65;
    float ringCanal = exp(-pow((vRimT - 0.88) * 24.0, 2.0)) * 0.85;
    float innerRing = exp(-pow((vRimT - 0.48) * 20.0, 2.0)) * 0.28;

    // Travelling bioluminescent nerve pulse along radial canals
    float pulseWave = 0.74 + 0.36 * sin(uPulse * 1.4 - vRimT * 7.5 + sin(angle * 3.0) * 0.8);
    float bioWave = 0.82 + 0.18 * sin(uTime * 2.6 + angle * 4.0 - vRimT * 6.0);

    // Delicate bioluminescent rhopalia (sensory dots) along the scalloped margin
    float dotPattern = pow(max(0.0, cos(angle * primaryFreq)), 22.0);
    float rhopalia = dotPattern * exp(-pow((vRimT - 0.94) * 30.0, 2.0)) * (0.65 + 0.35 * sin(uTime * 5.2 + angle * 6.0));

    // Microscopic glassy gelatinous surface speckle/mottling
    float speckle = hash21j(floor(vec2(angle * 28.0, vRimT * 36.0)));
    float spotHighlight = smoothstep(0.86, 0.99, speckle) * smoothstep(0.15, 0.75, vRimT) * 0.45;

    // Subsurface wet dome lighting (overhead key light passing through gelatinous bell)
    vec3 L = normalize(vec3(0.45, 0.82, 0.52));
    vec3 H = normalize(L + V);
    float backScatter = pow(clamp(dot(-V, L) * 0.5 + 0.5, 0.0, 1.0), 2.2) * (1.0 - vRimT * 0.45);
    float wetSpec = pow(max(0.0, dot(N, H)), 72.0) * (uIsInner > 0.5 ? 0.12 : 0.78);
    float secondarySpec = pow(max(0.0, dot(N, normalize(vec3(-0.6, 0.5, 0.6) + V))), 32.0) * 0.22;

    // Iridescent pearlescent sheen on thin translucent membrane edges
    vec3 irid = vec3(
      0.5 + 0.5 * sin(fresnel * 4.2 + uTime * 0.7 + 0.0),
      0.5 + 0.5 * sin(fresnel * 4.2 + uTime * 0.7 + 2.1),
      0.5 + 0.5 * sin(fresnel * 4.2 + uTime * 0.7 + 4.2)
    );

    vec3 mesoglea = mix(uPrimaryColor * 0.88, uSecondaryColor * 1.15, smoothstep(0.12, 0.92, vRimT));
    vec3 col = mix(mesoglea * 0.62, uSecondaryColor * 1.28, clamp(veinLuma * 1.15, 0.0, 1.0));
    col += uPrimaryColor * (backScatter * 0.34 + innerRing * 0.42);
    col += uRimColor * (mainCanals * 0.65 + fineCanals * 0.45 + ringCanal * 0.75) * pulseWave;
    col += mix(uRimColor, irid, 0.36) * (fresnel * 0.85 + crispRim * 0.65) * bioWave;
    col += vec3(0.95, 0.99, 1.0) * (wetSpec + secondarySpec + rhopalia * 1.25 + spotHighlight * 0.55);

    float marginBand = smoothstep(0.80, 0.99, vRimT);
    col += uRimColor * marginBand * 0.62;

    if (uIsInner > 0.5) {
      // Inner subumbrella cavity stays softer and warmer so internal organs read crisply
      col = mix(col, uPrimaryColor * 1.2, 0.38);
      float aInner = clamp(0.14 + (mainCanals + ringCanal) * 0.28 + fresnel * 0.22 + marginBand * 0.16, 0.08, 0.52);
      gl_FragColor = vec4(col, aInner);
      return;
    }

    // Authentic glassy translucent pelagic membrane: crystal-clear middle, luminous dense scalloped edge
    float alpha = clamp(
      0.20 + veinLuma * 0.26 + (mainCanals + fineCanals) * 0.22 + fresnel * 0.52 + marginBand * 0.28 + rhopalia * 0.25,
      0.12,
      0.92
    );
    gl_FragColor = vec4(col, alpha);
  }
`;

const JELLY_RIBBON_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uPulse;
  uniform float uPhase;
  uniform float uLen;
  uniform float uAmp;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vFrac;

  void main() {
    vUv = uv;
    float f = clamp(-position.y / max(0.01, uLen), 0.0, 1.0);
    vFrac = f;

    vec3 p = position;
    // Traveling sinuous water-current wave rippling downward along each oral arm / tentacle
    float wavePhase = uPulse * 0.72 - f * 4.4 + uPhase;
    float sway = pow(f, 1.28) * uAmp * uLen;
    p.x += sin(wavePhase) * sway;
    p.z += cos(wavePhase * 0.86 + 1.1) * sway * 0.78;
    // Subtle ruffled accordion flutter along oral-arm edges
    p.x += sin(f * 26.0 - uTime * 2.8 + uPhase) * (1.0 - f * 0.45) * 0.025 * uLen;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const JELLY_RIBBON_FRAGMENT = /* glsl */ `
  uniform vec3 uBaseColor;
  uniform vec3 uTipColor;
  uniform float uTime;
  uniform float uPhase;
  uniform float uOpacity;
  uniform float uIsTentacle;
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vFrac;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    float edgeFresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 1.45);

    // Frilled lace edge highlight for flat oral arms vs nematocyst stinging beads for tentacles
    float edgeRibbon = abs(vUv.y - 0.5) * 2.0;
    float bead = uIsTentacle > 0.5
      ? pow(max(0.0, sin(vFrac * 68.0 - uTime * 4.5 + uPhase)), 10.0) * 0.75
      : pow(edgeRibbon, 1.8) * (0.55 + 0.45 * sin(vFrac * 42.0 + uTime * 2.2));

    float pulse = 0.78 + 0.22 * sin(uTime * 2.8 - vFrac * 7.0 + uPhase);
    vec3 col = mix(uBaseColor, uTipColor, pow(vFrac, 0.85)) * pulse;
    col += uTipColor * (edgeFresnel * 0.58 + bead * 0.85);

    // Soft gossamer fade-out at distal tips
    float tipFade = smoothstep(1.0, 0.14, vFrac);
    float rootFade = smoothstep(0.0, 0.06, vFrac);
    float alpha = (uOpacity * (0.55 + edgeFresnel * 0.55 + bead * 0.45)) * tipFade * rootFade;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.90));
  }
`;

function createBellCanvasFallback(registerTex: RegisterTexFn): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  const half = size * 0.5;
  ctx.fillStyle = '#071524';
  ctx.fillRect(0, 0, size, size);

  const g = ctx.createRadialGradient(half, half, 4, half, half, half);
  g.addColorStop(0.0, 'rgba(235, 250, 255, 0.96)');
  g.addColorStop(0.38, 'rgba(135, 220, 248, 0.68)');
  g.addColorStop(0.78, 'rgba(72, 160, 232, 0.42)');
  g.addColorStop(1.0, 'rgba(16, 48, 92, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Branching vascular canals radiating from apex
  ctx.strokeStyle = 'rgba(240, 252, 255, 0.78)';
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    ctx.lineWidth = i % 2 === 0 ? 2.1 : 1.0;
    ctx.beginPath();
    ctx.moveTo(half, half);
    const midR = half * 0.52;
    const ctrlA = a + (i % 2 === 0 ? 0.04 : -0.04);
    ctx.quadraticCurveTo(
      half + Math.cos(ctrlA) * midR,
      half + Math.sin(ctrlA) * midR,
      half + Math.cos(a) * half * 0.95,
      half + Math.sin(a) * half * 0.95
    );
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return registerTex(tex) as THREE.CanvasTexture;
}

function createJellyGlowTexture(registerTex: RegisterTexFn): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0.68)');
  g.addColorStop(0.32, 'rgba(205, 238, 255, 0.28)');
  g.addColorStop(0.68, 'rgba(120, 185, 255, 0.08)');
  g.addColorStop(1.0, 'rgba(80, 140, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return registerTex(tex) as THREE.CanvasTexture;
}

function createNematocystBeadTexture(registerTex: RegisterTexFn): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 28);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.38, 'rgba(220,248,255,0.65)');
  g.addColorStop(1.0, 'rgba(150,210,255,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return registerTex(tex) as THREE.CanvasTexture;
}

export function createJellyfishSharedResources(registerTex: RegisterTexFn): JellyfishSharedResources {
  const bellTex = createBellCanvasFallback(registerTex);
  if (typeof Image !== 'undefined') {
    const apply = (img: HTMLImageElement) => {
      const c = bellTex.image as HTMLCanvasElement;
      const ctx = c.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      bellTex.needsUpdate = true;
    };
    if (cachedBellImg && cachedBellImg.complete && cachedBellImg.naturalWidth > 0) {
      apply(cachedBellImg);
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        cachedBellImg = img;
        apply(img);
      };
      img.src = JELLYFISH_BELL_URL;
    }
  }
  return {
    bellTex,
    glowSpriteTex: createJellyGlowTexture(registerTex),
    nematocystTex: createNematocystBeadTexture(registerTex),
  };
}

interface SpeciesProfile {
  primary: number;
  secondary: number;
  rim: number;
  tentacle: number;
  tentacleTip: number;
  oralArm: number;
  oralTip: number;
  gonad: number;
  bellHeight: number;
  bellWidth: number;
  rimTuck: number;
  oralCount: number;
  oralLen: number;
  tentacleCount: number;
  tentacleLen: number;
}

const JELLY_SPECIES: readonly SpeciesProfile[] = [
  // 0. Moon Jellyfish (Aurelia aurita) — pearlescent opal saucer + 4 lavender horseshoe gonads
  {
    primary: 0xdcf4ff,
    secondary: 0x7cbef0,
    rim: 0xbfeaff,
    tentacle: 0xb2dcff,
    tentacleTip: 0xe6d4ff,
    oralArm: 0xe9d4fa,
    oralTip: 0xffffff,
    gonad: 0xd696f0,
    bellHeight: 0.54,
    bellWidth: 1.22,
    rimTuck: 0.88,
    oralCount: 4,
    oralLen: 1.65,
    tentacleCount: 18,
    tentacleLen: 1.28,
  },
  // 1. Pacific Sea Nettle — golden-amber dome + sweeping translucent coral-peach lace curtains
  {
    primary: 0xffb852,
    secondary: 0xdf4e1d,
    rim: 0xffd98a,
    tentacle: 0xff8b47,
    tentacleTip: 0xffe4b8,
    oralArm: 0xffc288,
    oralTip: 0xff6e3a,
    gonad: 0xff6b24,
    bellHeight: 0.78,
    bellWidth: 1.04,
    rimTuck: 0.82,
    oralCount: 4,
    oralLen: 2.55,
    tentacleCount: 14,
    tentacleLen: 3.15,
  },
  // 2. Crystal Bioluminescent Jellyfish (Aequorea victoria) — glassy flat cyan-emerald umbrella
  {
    primary: 0xaefcf6,
    secondary: 0x1aa8be,
    rim: 0x5effe4,
    tentacle: 0x7efbe8,
    tentacleTip: 0xd8fff9,
    oralArm: 0xc2fff5,
    oralTip: 0x45f5dc,
    gonad: 0x3ef0d2,
    bellHeight: 0.42,
    bellWidth: 1.28,
    rimTuck: 0.93,
    oralCount: 4,
    oralLen: 1.45,
    tentacleCount: 20,
    tentacleLen: 2.35,
  },
  // 3. Mauve Stinger / Rose Medusa — tall rose-magenta bell + swirling violet-pink ribbons
  {
    primary: 0xffaad9,
    secondary: 0xb8389e,
    rim: 0xff7ae2,
    tentacle: 0xf48dd6,
    tentacleTip: 0xd2a8ff,
    oralArm: 0xffbce8,
    oralTip: 0xa968ff,
    gonad: 0x9b5de5,
    bellHeight: 0.90,
    bellWidth: 0.92,
    rimTuck: 0.80,
    oralCount: 4,
    oralLen: 2.45,
    tentacleCount: 12,
    tentacleLen: 2.95,
  },
  // 4. Abyssal Golden Crown Jellyfish — warm lantern-gold nucleus + deep sapphire-indigo ruffled skirt
  {
    primary: 0xffe078,
    secondary: 0x2f5fd6,
    rim: 0x6ac8ff,
    tentacle: 0xffca68,
    tentacleTip: 0x70c6ff,
    oralArm: 0xa0c8ff,
    oralTip: 0xffe396,
    gonad: 0xffb328,
    bellHeight: 0.74,
    bellWidth: 1.08,
    rimTuck: 0.84,
    oralCount: 4,
    oralLen: 2.2,
    tentacleCount: 16,
    tentacleLen: 2.75,
  },
];

function createBellLatheGeometry(sp: SpeciesProfile, scaleMult = 1, heightMult = 1): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const segs = 22;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; // 0 = apex, 1 = bottom rim
    const ang = t * Math.PI * 0.54;
    let r = Math.sin(ang) * sp.bellWidth * scaleMult;
    if (t > 0.68) {
      const k = (t - 0.68) / 0.32;
      // Realistic thickened recurved umbrella lip curving gently inward then flaring
      r *= 1.0 - k * (1.0 - sp.rimTuck) + Math.sin(k * Math.PI * 1.1) * 0.055;
    }
    const y = Math.cos(ang) * sp.bellHeight * heightMult;
    pts.push(new THREE.Vector2(Math.max(0.008, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 48);
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  const maxH = Math.max(0.01, sp.bellHeight * heightMult);
  for (let i = 0; i < pos.count; i++) {
    const ny = THREE.MathUtils.clamp(pos.getY(i) / maxH, 0, 1);
    uv.setY(i, ny);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a ruffled flattened twisted ribbon oral arm geometry (looks like authentic gossamer
 * pleated cnidarian lace instead of a thick cylindrical tube).
 */
function createFrilledOralArmGeometry(len: number, width: number, seed: number): THREE.BufferGeometry {
  const rand = makeSeededRand(seed);
  const segsY = 26;
  const segsX = 4;
  const curlAmp = width * 1.7 + rand() * 0.14;
  const curlFreq = 2.4 + rand() * 1.5;
  const phase = rand() * Math.PI * 2;
  const twistRate = 5.5 + rand() * 3.5;

  const positions = new Float32Array((segsY + 1) * (segsX + 1) * 3);
  const uvs = new Float32Array((segsY + 1) * (segsX + 1) * 2);
  const indices: number[] = [];

  for (let iy = 0; iy <= segsY; iy++) {
    const f = iy / segsY;
    const cx = Math.sin(f * curlFreq * Math.PI + phase) * curlAmp * Math.pow(f, 0.78);
    const cz = Math.cos(f * curlFreq * 0.85 * Math.PI + phase) * curlAmp * 0.72 * Math.pow(f, 0.82);
    const cy = -f * len;
    const twist = f * twistRate + phase;
    const cs = Math.cos(twist);
    const sn = Math.sin(twist);
    const taper = Math.max(0.16, (1.0 - f * 0.82) * (1.0 + Math.sin(f * 16.0) * 0.18));

    for (let ix = 0; ix <= segsX; ix++) {
      const u = ix / segsX;
      const side = (u - 0.5) * 2.0;
      const localW = side * width * taper;
      // Pleated ruffle modulation peaks along both outer ribbon edges
      const ruffle = Math.sin(f * 34.0 + side * 2.6 + phase) * Math.abs(side) * width * 0.58 * taper;
      const idx = (iy * (segsX + 1) + ix) * 3;
      positions[idx] = cx + localW * cs - ruffle * sn;
      positions[idx + 1] = cy;
      positions[idx + 2] = cz + localW * sn + ruffle * cs;

      const uIdx = (iy * (segsX + 1) + ix) * 2;
      uvs[uIdx] = f;
      uvs[uIdx + 1] = u;
    }
  }

  for (let iy = 0; iy < segsY; iy++) {
    for (let ix = 0; ix < segsX; ix++) {
      const a = iy * (segsX + 1) + ix;
      const b = a + 1;
      const c = a + (segsX + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a gossamer curving marginal tentacle geometry with natural spiral taper.
 */
function createTentacleGeometry(len: number, width: number, seed: number): THREE.TubeGeometry {
  const rand = makeSeededRand(seed);
  const pts: THREE.Vector3[] = [];
  const segs = 14;
  const curlAmp = width * 8.5 + rand() * 0.25;
  const curlFreq = 2.2 + rand() * 1.8;
  const phase = rand() * Math.PI * 2;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const x = Math.sin(f * curlFreq * Math.PI + phase) * curlAmp * Math.pow(f, 0.95);
    const z = Math.cos(f * curlFreq * 0.78 * Math.PI + phase) * curlAmp * 0.8 * Math.pow(f, 1.0);
    const y = -f * len;
    pts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 20, width, 5, false);
  const pos = geo.attributes.position;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const f = THREE.MathUtils.clamp(-v.y / Math.max(0.01, len), 0, 1);
    curve.getPointAt(f, center);
    const taper = Math.max(0.18, 1.0 - f * 0.82);
    v.sub(center).multiplyScalar(taper).add(center);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds one of 5 distinct photorealistic translucent bioluminescent pelagic jellyfish species
 * with double-layered umbrella mesoglea, gastrovascular canals, horseshoe gonads, manubrium,
 * ruffled pleated oral-arm curtains, and gossamer marginal tentacles with glowing beads.
 */
export function createJellyfishAssembly(
  shared: JellyfishSharedResources,
  seed: number,
  radius: number
): THREE.Group {
  const g = new THREE.Group();
  const r = Math.max(5.5, radius * 0.84);
  const species = Math.abs(Math.floor(seed)) % JELLY_SPECIES.length;
  const sp = JELLY_SPECIES[species];
  const rand = makeSeededRand(seed * 91 + 17);
  const initialPulse = rand() * Math.PI * 2;

  // 1. Outer translucent mesoglea umbrella dome
  const bellGeo = createBellLatheGeometry(sp, 1.0, 1.0);
  const bellMat = new THREE.ShaderMaterial({
    vertexShader: JELLY_BELL_VERTEX,
    fragmentShader: JELLY_BELL_FRAGMENT,
    uniforms: {
      uBellTex: { value: shared.bellTex },
      uPrimaryColor: { value: new THREE.Color(sp.primary) },
      uSecondaryColor: { value: new THREE.Color(sp.secondary) },
      uRimColor: { value: new THREE.Color(sp.rim) },
      uTime: { value: 0 },
      uPulse: { value: initialPulse },
      uSpecies: { value: species },
      uIsInner: { value: 0 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const bellMesh = new THREE.Mesh(bellGeo, bellMat);
  bellMesh.scale.setScalar(r);
  g.add(bellMesh);

  // 2. Inner subumbrella cavity dome (adds realistic thick glassy refractive depth!)
  const innerBellGeo = createBellLatheGeometry(sp, 0.88, 0.86);
  const innerBellMat = new THREE.ShaderMaterial({
    vertexShader: JELLY_BELL_VERTEX,
    fragmentShader: JELLY_BELL_FRAGMENT,
    uniforms: {
      uBellTex: { value: shared.bellTex },
      uPrimaryColor: { value: new THREE.Color(sp.primary) },
      uSecondaryColor: { value: new THREE.Color(sp.secondary) },
      uRimColor: { value: new THREE.Color(sp.rim) },
      uTime: { value: 0 },
      uPulse: { value: initialPulse },
      uSpecies: { value: species },
      uIsInner: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const innerBellMesh = new THREE.Mesh(innerBellGeo, innerBellMat);
  innerBellMesh.scale.setScalar(r);
  innerBellMesh.position.y = r * 0.02;
  g.add(innerBellMesh);

  // 3. Inner glowing horseshoe gonad pouches + central sculpted manubrium stomach stalk
  const gonadGroup = new THREE.Group();
  const gonadMat = new THREE.MeshPhysicalMaterial({
    color: sp.gonad,
    emissive: sp.gonad,
    emissiveIntensity: 0.78,
    roughness: 0.25,
    metalness: 0.05,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    clearcoat: 0.65,
  });
  const horseshoeGeo = new THREE.TorusGeometry(0.165, 0.046, 10, 20, Math.PI * 1.48);
  const ringCount = species === 0 ? 4 : 4;
  for (let i = 0; i < ringCount; i++) {
    const a = (i / ringCount) * Math.PI * 2 + 0.38;
    const lobe = new THREE.Mesh(horseshoeGeo, gonadMat);
    lobe.scale.setScalar(r);
    lobe.position.set(Math.cos(a) * r * 0.26, r * sp.bellHeight * 0.44, Math.sin(a) * r * 0.26);
    lobe.rotation.set(Math.PI * 0.5, 0, a - Math.PI * 0.74);
    gonadGroup.add(lobe);
  }
  const manubriumGeo = new THREE.CylinderGeometry(0.08 * r, 0.16 * r, 0.36 * r, 10, 1, true);
  const manubrium = new THREE.Mesh(manubriumGeo, gonadMat);
  manubrium.position.y = r * sp.bellHeight * 0.26;
  gonadGroup.add(manubrium);
  g.add(gonadGroup);

  // 4. Ruffled pleated gossamer oral-arm curtains flowing from central manubrium
  const oralArms: JellyfishRuntime['oralArms'] = [];
  for (let i = 0; i < sp.oralCount; i++) {
    const a = (i / sp.oralCount) * Math.PI * 2 + rand() * 0.26;
    const armLen = r * sp.oralLen * (0.86 + rand() * 0.30);
    const armWidth = r * (0.145 + rand() * 0.045);
    const phase = rand() * Math.PI * 2;
    const swayAmp = 0.075 + rand() * 0.05;
    const armGeo = createFrilledOralArmGeometry(armLen, armWidth, seed * 41 + i * 19);
    const armMat = new THREE.ShaderMaterial({
      vertexShader: JELLY_RIBBON_VERTEX,
      fragmentShader: JELLY_RIBBON_FRAGMENT,
      uniforms: {
        uBaseColor: { value: new THREE.Color(sp.oralArm) },
        uTipColor: { value: new THREE.Color(sp.oralTip) },
        uTime: { value: 0 },
        uPulse: { value: initialPulse },
        uPhase: { value: phase },
        uLen: { value: armLen },
        uAmp: { value: swayAmp },
        uOpacity: { value: 0.58 },
        uIsTentacle: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const arm = new THREE.Mesh(armGeo, armMat);
    arm.position.set(Math.cos(a) * r * 0.16, r * 0.16, Math.sin(a) * r * 0.16);
    const baseRotZ = (rand() - 0.5) * 0.08;
    const baseRotX = (rand() - 0.5) * 0.08;
    arm.rotation.set(baseRotX, a, baseRotZ);
    g.add(arm);
    oralArms.push({ mesh: arm, mat: armMat, phase, swayAmp, baseRotZ, baseRotX });
  }

  // 5. Fine sweeping marginal tentacles with bioluminescent nematocyst beads
  const tentacles: JellyfishRuntime['tentacles'] = [];
  for (let i = 0; i < sp.tentacleCount; i++) {
    const a = (i / sp.tentacleCount) * Math.PI * 2 + (rand() - 0.5) * 0.14;
    const tLen = r * sp.tentacleLen * (0.72 + rand() * 0.58);
    const tWidth = Math.max(0.055, r * 0.014);
    const phase = rand() * Math.PI * 2;
    const swayAmp = 0.095 + rand() * 0.065;
    const tGeo = createTentacleGeometry(tLen, tWidth, seed * 73 + i * 29);
    const tMat = new THREE.ShaderMaterial({
      vertexShader: JELLY_RIBBON_VERTEX,
      fragmentShader: JELLY_RIBBON_FRAGMENT,
      uniforms: {
        uBaseColor: { value: new THREE.Color(sp.tentacle) },
        uTipColor: { value: new THREE.Color(sp.tentacleTip) },
        uTime: { value: 0 },
        uPulse: { value: initialPulse },
        uPhase: { value: phase },
        uLen: { value: tLen },
        uAmp: { value: swayAmp },
        uOpacity: { value: 0.68 },
        uIsTentacle: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
    });
    const tMesh = new THREE.Mesh(tGeo, tMat);
    const rr = r * sp.bellWidth * sp.rimTuck * (0.91 + rand() * 0.07);
    tMesh.position.set(Math.cos(a) * rr, r * 0.03, Math.sin(a) * rr);
    const baseRotZ = Math.cos(a) * 0.06;
    const baseRotX = Math.sin(a) * 0.06;
    tMesh.rotation.set(baseRotX, a, baseRotZ);
    g.add(tMesh);
    tentacles.push({ mesh: tMesh, mat: tMat, phase, swayAmp, baseRotZ, baseRotX });
  }

  // 6. Soft bioluminescent aura halo hugging the translucent dome
  const haloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: shared.glowSpriteTex,
      color: sp.rim,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  haloSprite.position.y = r * sp.bellHeight * 0.44;
  haloSprite.scale.setScalar(r * 2.85);
  g.add(haloSprite);

  // Subtle organic swimming tilt
  g.rotation.set((rand() - 0.5) * 0.42, rand() * Math.PI * 2, (rand() - 0.5) * 0.42);

  g.userData.jellyfish = {
    species,
    bellMesh,
    bellMat,
    innerBellMat,
    gonadGroup,
    oralArms,
    tentacles,
    haloSprite,
    baseRadius: r,
    baseY: 0,
    pulseRate: 1.45 + rand() * 0.95,
    phaseOffset: initialPulse,
    driftTiltX: (rand() - 0.5) * 0.14,
    driftTiltZ: (rand() - 0.5) * 0.14,
  } satisfies JellyfishRuntime;

  return g;
}

export function updateJellyfish(runtime: JellyfishRuntime, nowSec: number): void {
  // Asymmetric cnidarian propulsion pulse: crisp contraction followed by relaxed drifting glide
  const rawPhase = nowSec * runtime.pulseRate + runtime.phaseOffset;
  const asymmetric = rawPhase - Math.sin(rawPhase) * 0.30;

  runtime.bellMat.uniforms.uTime.value = nowSec;
  runtime.bellMat.uniforms.uPulse.value = asymmetric;
  runtime.innerBellMat.uniforms.uTime.value = nowSec;
  runtime.innerBellMat.uniforms.uPulse.value = asymmetric;

  const breathe = 1.0 + Math.sin(asymmetric) * 0.065;
  runtime.gonadGroup.scale.setScalar(breathe);
  (runtime.haloSprite.material as THREE.SpriteMaterial).opacity =
    0.20 + Math.max(0, Math.sin(asymmetric)) * 0.16;

  // Undulating vertex-shader wave + subtle root pivot drift on pleated oral arms & tentacles
  for (let i = 0; i < runtime.oralArms.length; i++) {
    const a = runtime.oralArms[i];
    a.mat.uniforms.uTime.value = nowSec;
    a.mat.uniforms.uPulse.value = asymmetric;
    a.mesh.rotation.z = a.baseRotZ + Math.sin(asymmetric * 0.65 + a.phase) * 0.045;
    a.mesh.rotation.x = a.baseRotX + Math.cos(asymmetric * 0.52 + a.phase) * 0.04;
  }
  for (let i = 0; i < runtime.tentacles.length; i++) {
    const t = runtime.tentacles[i];
    t.mat.uniforms.uTime.value = nowSec;
    t.mat.uniforms.uPulse.value = asymmetric;
    t.mesh.rotation.z = t.baseRotZ + Math.sin(asymmetric * 0.78 + t.phase) * 0.06;
    t.mesh.rotation.x = t.baseRotX + Math.cos(asymmetric * 0.64 + t.phase) * 0.055;
  }
}
