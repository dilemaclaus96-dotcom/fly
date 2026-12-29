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
}

export interface JellyfishRuntime {
  species: number;
  bellMesh: THREE.Mesh;
  bellMat: THREE.ShaderMaterial;
  gonadGroup: THREE.Group;
  oralArms: Array<{ mesh: THREE.Mesh; phase: number; swayAmp: number; baseRotZ: number; baseRotX: number }>;
  tentacles: Array<{ mesh: THREE.Mesh; phase: number; swayAmp: number; baseRotZ: number; baseRotX: number }>;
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
  varying float vRimT;

  void main() {
    vUv = uv;
    // y in [0..1] where 1 = apex of umbrella, 0 = scalloped lower bell margin
    float rimT = clamp(1.0 - uv.y, 0.0, 1.0);
    vRimT = rimT;

    // Authentic rhythmic cnidarian propulsion wave traveling from apex down to flaring rim margin
    float travel = sin(uPulse - rimT * 2.15);
    float flare = (0.08 + 0.16 * pow(rimT, 1.55)) * travel;
    float verticalSquash = -0.07 * sin(uPulse) * (1.0 - rimT * 0.5);

    // Subtle scalloped margin lobes matching real jellyfish umbrellas
    float angle = atan(position.z, position.x);
    float lobeFreq = uSpecies > 2.5 ? 16.0 : 12.0;
    float scallop = sin(angle * lobeFreq) * 0.045 * pow(rimT, 2.2);

    vec3 p = position;
    p.xz *= 1.0 + flare + scallop;
    p.y += verticalSquash + cos(angle * lobeFreq) * 0.025 * pow(rimT, 2.4);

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
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying float vRimT;

  void main() {
    vec3 N = normalize(vNormalView);
    vec3 V = normalize(vViewDir);
    float fresnel = pow(1.0 - clamp(abs(dot(N, V)), 0.0, 1.0), 1.9);

    // Polar radial UV maps the real macro radial vascular veins cleanly from apex to margin!
    float angle = vUv.x * 6.2831853;
    float rad = vRimT * 0.44;
    vec2 radialUv = vec2(0.5 + cos(angle) * rad, 0.5 + sin(angle) * rad);
    vec3 veinSample = texture2D(uBellTex, radialUv).rgb;
    float veinLuma = dot(veinSample, vec3(0.299, 0.587, 0.114));

    // Delicate lacy bioluminescent radial ribbing & sparkling speckles
    float radialRibs = pow(abs(sin(angle * (uSpecies > 2.5 ? 16.0 : 8.0))), 6.0);
    float shimmer = 0.78 + 0.22 * sin(uTime * 3.1 + angle * 4.0 + vRimT * 8.0);

    vec3 innerCore = mix(uPrimaryColor, uSecondaryColor, clamp(vRimT * 1.15, 0.0, 1.0));
    vec3 col = mix(innerCore * 0.72, uSecondaryColor * 1.25, clamp(veinLuma * 1.25, 0.0, 1.0));
    col += uRimColor * (fresnel * 0.92 + radialRibs * 0.28 * vRimT) * shimmer;

    // Bright delicate translucent glowing bell edge lip
    float marginBand = smoothstep(0.76, 0.99, vRimT);
    col += uRimColor * marginBand * 0.75;

    // Authentic glassy translucent pelagic membrane: clear dome middle, glowing denser edges
    float alpha = clamp(0.28 + veinLuma * 0.36 + fresnel * 0.54 + marginBand * 0.28, 0.16, 0.90);
    gl_FragColor = vec4(col, alpha);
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
  g.addColorStop(0.0, 'rgba(225, 248, 255, 0.95)');
  g.addColorStop(0.42, 'rgba(130, 215, 245, 0.65)');
  g.addColorStop(0.85, 'rgba(82, 165, 235, 0.45)');
  g.addColorStop(1.0, 'rgba(20, 60, 110, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(240, 252, 255, 0.72)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(half, half);
    ctx.lineTo(half + Math.cos(a) * half * 0.94, half + Math.sin(a) * half * 0.94);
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
  const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0.0, 'rgba(255, 255, 255, 0.75)');
  g.addColorStop(0.35, 'rgba(210, 238, 255, 0.34)');
  g.addColorStop(1.0, 'rgba(120, 180, 255, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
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
  };
}

interface SpeciesProfile {
  primary: number;
  secondary: number;
  rim: number;
  tentacle: number;
  oralArm: number;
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
  // 0. Moon Jellyfish (Aurelia aurita) — translucent pearlescent opal saucer + 4 lavender horseshoe rings
  {
    primary: 0xdff4ff,
    secondary: 0x8cc7f0,
    rim: 0xc2e9ff,
    tentacle: 0xbfe2ff,
    oralArm: 0xead8f7,
    gonad: 0xd8a8f0,
    bellHeight: 0.56,
    bellWidth: 1.18,
    rimTuck: 0.90,
    oralCount: 4,
    oralLen: 1.45,
    tentacleCount: 12,
    tentacleLen: 1.15,
  },
  // 1. Pacific Sea Nettle — fiery amber-orange bell + long curling coral-peach ribbons
  {
    primary: 0xffb347,
    secondary: 0xe85a24,
    rim: 0xffd27a,
    tentacle: 0xff9452,
    oralArm: 0xffc694,
    gonad: 0xff7b2c,
    bellHeight: 0.78,
    bellWidth: 1.02,
    rimTuck: 0.84,
    oralCount: 4,
    oralLen: 2.35,
    tentacleCount: 10,
    tentacleLen: 2.85,
  },
  // 2. Crystal Bioluminescent Jellyfish — glassy flat aqua-cyan umbrella + gossamer filaments
  {
    primary: 0xaefcf6,
    secondary: 0x26b8c4,
    rim: 0x5effe4,
    tentacle: 0x8efae8,
    oralArm: 0xd0fff8,
    gonad: 0x45f5dc,
    bellHeight: 0.44,
    bellWidth: 1.24,
    rimTuck: 0.94,
    oralCount: 3,
    oralLen: 1.25,
    tentacleCount: 14,
    tentacleLen: 2.05,
  },
  // 3. Mauve Stinger / Rose Medusa — tall sculpted rose-magenta dome + swirling violet-pink ribbons
  {
    primary: 0xffa8da,
    secondary: 0xc248a8,
    rim: 0xff7be2,
    tentacle: 0xf492d8,
    oralArm: 0xffc0ea,
    gonad: 0x9b5de5,
    bellHeight: 0.88,
    bellWidth: 0.92,
    rimTuck: 0.82,
    oralCount: 4,
    oralLen: 2.15,
    tentacleCount: 8,
    tentacleLen: 2.65,
  },
  // 4. Abyssal Golden Crown Jellyfish — warm lantern-gold inner core + deep sapphire-indigo rim skirt
  {
    primary: 0xffdc70,
    secondary: 0x3b68d4,
    rim: 0x70c6ff,
    tentacle: 0xffca68,
    oralArm: 0x9ec4ff,
    gonad: 0xffb830,
    bellHeight: 0.72,
    bellWidth: 1.06,
    rimTuck: 0.86,
    oralCount: 4,
    oralLen: 1.95,
    tentacleCount: 11,
    tentacleLen: 2.45,
  },
];

function createBellLatheGeometry(sp: SpeciesProfile): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const segs = 18;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs; // 0 = apex, 1 = bottom rim
    const ang = t * Math.PI * 0.52;
    let r = Math.sin(ang) * sp.bellWidth;
    if (t > 0.72) {
      const k = (t - 0.72) / 0.28;
      r *= 1.0 - k * (1.0 - sp.rimTuck) + Math.sin(k * Math.PI) * 0.04;
    }
    const y = Math.cos(ang) * sp.bellHeight;
    pts.push(new THREE.Vector2(Math.max(0.008, r), y));
  }
  const geo = new THREE.LatheGeometry(pts, 36);
  // Normalize UV.y so 1 = apex, 0 = rim margin for the bell shader
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ny = THREE.MathUtils.clamp(pos.getY(i) / Math.max(0.01, sp.bellHeight), 0, 1);
    uv.setY(i, ny);
  }
  geo.computeVertexNormals();
  return geo;
}

function createRibbonArmGeometry(len: number, width: number, seed: number): THREE.TubeGeometry {
  const rand = makeSeededRand(seed);
  const pts: THREE.Vector3[] = [];
  const segs = 12;
  const curlAmp = width * 2.2 + rand() * 0.14;
  const curlFreq = 2.6 + rand() * 1.4;
  const phase = rand() * Math.PI * 2;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const x = Math.sin(f * curlFreq * Math.PI + phase) * curlAmp * Math.pow(f, 0.85);
    const z = Math.cos(f * curlFreq * 0.82 * Math.PI + phase) * curlAmp * 0.75 * Math.pow(f, 0.9);
    const y = -f * len;
    pts.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 18, width, 6, false);
  // Taper thickness naturally from thick upper ruffle down to wispy curling tip
  const pos = geo.attributes.position;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const f = THREE.MathUtils.clamp(-v.y / Math.max(0.01, len), 0, 1);
    curve.getPointAt(f, center);
    const taper = 1.0 - f * 0.76 + Math.sin(f * 18.0) * 0.16 * (1 - f);
    v.sub(center).multiplyScalar(Math.max(0.18, taper)).add(center);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds one of 5 distinct photorealistic translucent bioluminescent pelagic jellyfish species
 * with custom pulsating bell shader, glowing inner gonads, frilly oral arms & sweeping tentacles.
 */
export function createJellyfishAssembly(
  shared: JellyfishSharedResources,
  seed: number,
  radius: number
): THREE.Group {
  const g = new THREE.Group();
  const r = Math.max(5.5, radius * 0.82);
  const species = Math.abs(Math.floor(seed)) % JELLY_SPECIES.length;
  const sp = JELLY_SPECIES[species];
  const rand = makeSeededRand(seed * 91 + 17);

  // Translucent pulsating umbrella bell dome
  const bellGeo = createBellLatheGeometry(sp);
  const bellMat = new THREE.ShaderMaterial({
    vertexShader: JELLY_BELL_VERTEX,
    fragmentShader: JELLY_BELL_FRAGMENT,
    uniforms: {
      uBellTex: { value: shared.bellTex },
      uPrimaryColor: { value: new THREE.Color(sp.primary) },
      uSecondaryColor: { value: new THREE.Color(sp.secondary) },
      uRimColor: { value: new THREE.Color(sp.rim) },
      uTime: { value: 0 },
      uPulse: { value: rand() * Math.PI * 2 },
      uSpecies: { value: species },
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const bellMesh = new THREE.Mesh(bellGeo, bellMat);
  bellMesh.scale.setScalar(r);
  g.add(bellMesh);

  // Inner glowing 4-clover gonad rings visible right through the translucent dome!
  const gonadGroup = new THREE.Group();
  const gonadMat = new THREE.MeshBasicMaterial({
    color: sp.gonad,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    toneMapped: false,
  });
  const ringGeo = new THREE.TorusGeometry(0.18, 0.045, 8, 18);
  const ringCount = species === 0 ? 4 : 3;
  for (let i = 0; i < ringCount; i++) {
    const a = (i / ringCount) * Math.PI * 2 + 0.4;
    const ring = new THREE.Mesh(ringGeo, gonadMat);
    ring.scale.setScalar(r);
    ring.position.set(Math.cos(a) * r * 0.25, r * sp.bellHeight * 0.42, Math.sin(a) * r * 0.25);
    ring.rotation.x = Math.PI * 0.5;
    gonadGroup.add(ring);
  }
  g.add(gonadGroup);

  // Ruffled flowing oral arms hanging from central subumbrella
  const oralArms: JellyfishRuntime['oralArms'] = [];
  const oralMat = new THREE.MeshBasicMaterial({
    color: sp.oralArm,
    transparent: true,
    opacity: 0.56,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < sp.oralCount; i++) {
    const a = (i / sp.oralCount) * Math.PI * 2 + rand() * 0.3;
    const armGeo = createRibbonArmGeometry(
      r * sp.oralLen * (0.85 + rand() * 0.32),
      r * (0.065 + rand() * 0.02),
      seed * 41 + i * 19
    );
    const arm = new THREE.Mesh(armGeo, oralMat);
    arm.position.set(Math.cos(a) * r * 0.22, r * 0.14, Math.sin(a) * r * 0.22);
    const baseRotZ = (rand() - 0.5) * 0.12;
    const baseRotX = (rand() - 0.5) * 0.12;
    arm.rotation.set(baseRotX, a, baseRotZ);
    g.add(arm);
    oralArms.push({
      mesh: arm,
      phase: rand() * Math.PI * 2,
      swayAmp: 0.08 + rand() * 0.07,
      baseRotZ,
      baseRotX,
    });
  }

  // Sweeping delicate marginal tentacles spaced around the scalloped bell rim
  const tentacles: JellyfishRuntime['tentacles'] = [];
  const tentacleMat = new THREE.MeshBasicMaterial({
    color: sp.tentacle,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  for (let i = 0; i < sp.tentacleCount; i++) {
    const a = (i / sp.tentacleCount) * Math.PI * 2 + (rand() - 0.5) * 0.15;
    const tGeo = createRibbonArmGeometry(
      r * sp.tentacleLen * (0.72 + rand() * 0.54),
      Math.max(0.06, r * 0.018),
      seed * 73 + i * 29
    );
    const tMesh = new THREE.Mesh(tGeo, tentacleMat);
    const rr = r * sp.bellWidth * sp.rimTuck * (0.88 + rand() * 0.10);
    tMesh.position.set(Math.cos(a) * rr, r * 0.04, Math.sin(a) * rr);
    const baseRotZ = Math.cos(a) * 0.08;
    const baseRotX = Math.sin(a) * 0.08;
    tMesh.rotation.set(baseRotX, a, baseRotZ);
    g.add(tMesh);
    tentacles.push({
      mesh: tMesh,
      phase: rand() * Math.PI * 2,
      swayAmp: 0.12 + rand() * 0.09,
      baseRotZ,
      baseRotX,
    });
  }

  // Soft bioluminescent aura halo around the dome
  const haloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: shared.glowSpriteTex,
      color: sp.rim,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  haloSprite.position.y = r * sp.bellHeight * 0.48;
  haloSprite.scale.setScalar(r * 2.95);
  g.add(haloSprite);

  // Organic swimming tilt
  g.rotation.set((rand() - 0.5) * 0.45, rand() * Math.PI * 2, (rand() - 0.5) * 0.45);

  g.userData.jellyfish = {
    species,
    bellMesh,
    bellMat,
    gonadGroup,
    oralArms,
    tentacles,
    haloSprite,
    baseRadius: r,
    baseY: 0,
    pulseRate: 1.55 + rand() * 1.1,
    phaseOffset: rand() * Math.PI * 2,
    driftTiltX: (rand() - 0.5) * 0.14,
    driftTiltZ: (rand() - 0.5) * 0.14,
  } satisfies JellyfishRuntime;

  return g;
}

export function updateJellyfish(runtime: JellyfishRuntime, nowSec: number): void {
  // Asymmetric propulsion pulse: crisp contraction followed by slower relaxed glide
  const rawPhase = nowSec * runtime.pulseRate + runtime.phaseOffset;
  const asymmetric = rawPhase - Math.sin(rawPhase) * 0.28;
  runtime.bellMat.uniforms.uTime.value = nowSec;
  runtime.bellMat.uniforms.uPulse.value = asymmetric;

  const breathe = 1.0 + Math.sin(asymmetric) * 0.06;
  runtime.gonadGroup.scale.setScalar(breathe);
  (runtime.haloSprite.material as THREE.SpriteMaterial).opacity = 0.26 + Math.max(0, Math.sin(asymmetric)) * 0.16;

  // Undulating sinuous trailing sway for oral arms & tentacles
  for (let i = 0; i < runtime.oralArms.length; i++) {
    const a = runtime.oralArms[i];
    a.mesh.rotation.z = a.baseRotZ + Math.sin(asymmetric * 0.7 + a.phase) * a.swayAmp;
    a.mesh.rotation.x = a.baseRotX + Math.cos(asymmetric * 0.55 + a.phase) * a.swayAmp * 0.85;
  }
  for (let i = 0; i < runtime.tentacles.length; i++) {
    const t = runtime.tentacles[i];
    t.mesh.rotation.z = t.baseRotZ + Math.sin(asymmetric * 0.82 + t.phase) * t.swayAmp;
    t.mesh.rotation.x = t.baseRotX + Math.cos(asymmetric * 0.68 + t.phase) * t.swayAmp * 0.9;
  }
}
