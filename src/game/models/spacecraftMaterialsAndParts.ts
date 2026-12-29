import * as THREE from 'three';
import {
  createCanopyGlassMaterial,
  createSculptedPilot,
  loftAirfoilWing,
  loftFuselage,
  type FuselageStation,
} from './aircraftGeoUtils';

export interface HullTexturePack {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
}

const hullTexCache = new Map<string, HullTexturePack>();

function hexToRgb(hex: number): [number, number, number] {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

function rgbCss(r: number, g: number, b: number, a = 1): string {
  const cr = Math.max(0, Math.min(255, Math.round(r)));
  const cg = Math.max(0, Math.min(255, Math.round(g)));
  const cb = Math.max(0, Math.min(255, Math.round(b)));
  return a >= 0.999 ? `rgb(${cr},${cg},${cb})` : `rgba(${cr},${cg},${cb},${a.toFixed(3)})`;
}

function pseudoRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Generates high-contrast 1024x1024 AAA spacecraft armor-plating PBR textures (albedo + bump + roughness)
 * with bold dark armor panel seams, bright beveled metallic edge highlights, contrasting sub-panels,
 * recessed maintenance hatches, louver vents, and carbon/ceramic micro-texture so even dark or
 * monochrome hulls read with crisp 3D volume and luxury detail in deep space.
 */
export function getSpacecraftHullTextures(
  baseHex: number,
  secondaryHex: number,
  accentHex: number,
  style: 'ceramic' | 'titanium' | 'stealth_carbon' | 'armored_steel' | 'obsidian_gold'
): HullTexturePack | null {
  if (typeof document === 'undefined') return null;
  const key = `${baseHex.toString(16)}_${secondaryHex.toString(16)}_${accentHex.toString(16)}_${style}`;
  const cached = hullTexCache.get(key);
  if (cached) return cached;

  const size = 1024;
  const aCanvas = document.createElement('canvas');
  aCanvas.width = size;
  aCanvas.height = size;
  const aCtx = aCanvas.getContext('2d');

  const bCanvas = document.createElement('canvas');
  bCanvas.width = size;
  bCanvas.height = size;
  const bCtx = bCanvas.getContext('2d');

  const rCanvas = document.createElement('canvas');
  rCanvas.width = size;
  rCanvas.height = size;
  const rCtx = rCanvas.getContext('2d');

  if (!aCtx || !bCtx || !rCtx) return null;

  let [hr, hg, hb] = hexToRgb(baseHex);
  const [sr, sg, sb] = hexToRgb(secondaryHex);
  const [ar, ag, ab] = hexToRgb(accentHex);

  // Lift ultra-dark stealth colors so beveled seams and panel contrast stay crisp in space lighting
  const luma = 0.2126 * hr + 0.7152 * hg + 0.0722 * hb;
  if (luma < 56) {
    const boost = 56 - luma;
    hr = Math.min(255, hr + boost * 0.88);
    hg = Math.min(255, hg + boost * 0.94);
    hb = Math.min(255, hb + boost * 1.1);
  }

  // Base metallic/ceramic gradient
  const grad = aCtx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, rgbCss(hr * 1.18, hg * 1.18, hb * 1.18));
  grad.addColorStop(0.5, rgbCss(hr, hg, hb));
  grad.addColorStop(1, rgbCss(hr * 0.8, hg * 0.8, hb * 0.8));
  aCtx.fillStyle = grad;
  aCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = style === 'ceramic' ? '#4a4a4a' : style === 'stealth_carbon' ? '#686868' : '#585858';
  rCtx.fillRect(0, 0, size, size);

  // Contrasting large armor blocks (creates unmistakable multi-tone aerospace plating even on monochrome hulls!)
  const blockSpecs: Array<[number, number, number, number, number, string]> = [
    [0, 0, 260, 340, 1.12, '#444444'],
    [260, 0, 240, 340, 0.82, '#787878'],
    [500, 0, 264, 340, 1.08, '#4e4e4e'],
    [764, 0, 260, 340, 0.86, '#707070'],
    [0, 340, 320, 320, 0.84, '#767676'],
    [320, 340, 360, 320, 1.14, '#3e3e3e'],
    [680, 340, 344, 320, 0.9, '#6c6c6c'],
    [0, 660, 256, 364, 1.09, '#4c4c4c'],
    [256, 660, 300, 364, 0.8, '#808080'],
    [556, 660, 224, 364, 1.13, '#424242'],
    [780, 660, 244, 364, 0.85, '#727272'],
  ];

  for (const [bx, by, bw, bh, mult, roughFill] of blockSpecs) {
    aCtx.fillStyle = rgbCss(hr * mult, hg * mult, hb * mult, 0.55);
    aCtx.fillRect(bx, by, bw, bh);
    rCtx.fillStyle = roughFill;
    rCtx.fillRect(bx, by, bw, bh);
  }

  // Secondary structural alloy shoulder inserts & chamfered armor hatches
  for (let i = 0; i < 8; i++) {
    const px = 44 + (i % 4) * 246;
    const py = 72 + Math.floor(i / 4) * 460 + (i % 2) * 58;
    const pw = 164;
    const ph = 94;
    const cut = 18;

    const drawChamfer = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      ctx.moveTo(px + cut, py);
      ctx.lineTo(px + pw - cut, py);
      ctx.lineTo(px + pw, py + cut);
      ctx.lineTo(px + pw, py + ph - cut);
      ctx.lineTo(px + pw - cut, py + ph);
      ctx.lineTo(px + cut, py + ph);
      ctx.lineTo(px, py + ph - cut);
      ctx.lineTo(px, py + cut);
      ctx.closePath();
    };

    drawChamfer(aCtx);
    aCtx.fillStyle = rgbCss(sr * 1.15, sg * 1.15, sb * 1.15, 0.58);
    aCtx.fill();
    aCtx.strokeStyle = 'rgba(4, 8, 16, 0.72)';
    aCtx.lineWidth = 4;
    aCtx.stroke();

    // Crisp bright edge catch on top-left bevel
    aCtx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    aCtx.lineWidth = 2;
    aCtx.beginPath();
    aCtx.moveTo(px + cut, py + 3);
    aCtx.lineTo(px + pw - cut, py + 3);
    aCtx.stroke();

    drawChamfer(bCtx);
    bCtx.fillStyle = '#9a9a9a';
    bCtx.fill();
    bCtx.strokeStyle = '#242424';
    bCtx.lineWidth = 5;
    bCtx.stroke();

    // Micro cooling vent louvers inside alternating hatches
    if (i % 2 === 0) {
      for (let v = 0; v < 5; v++) {
        const vy = py + 22 + v * 12;
        aCtx.fillStyle = 'rgba(4, 7, 14, 0.78)';
        aCtx.fillRect(px + 26, vy, pw - 52, 5);
        bCtx.fillStyle = '#202020';
        bCtx.fillRect(px + 26, vy, pw - 52, 5);
      }
    }
  }

  // Deep bold armor panel seams (both longitudinal and transverse) with crisp bevel specular rim
  const vSeams = [0, 128, 260, 384, 500, 640, 764, 896];
  const hSeams = [0, 170, 340, 512, 660, 840];

  for (const x of vSeams) {
    aCtx.fillStyle = 'rgba(4, 7, 14, 0.68)';
    aCtx.fillRect(x, 0, 4, size);
    aCtx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    aCtx.fillRect(x + 4, 0, 2, size);

    bCtx.fillStyle = '#262626';
    bCtx.fillRect(x, 0, 5, size);
    bCtx.fillStyle = '#a8a8a8';
    bCtx.fillRect(x + 5, 0, 2, size);
  }

  for (const y of hSeams) {
    aCtx.fillStyle = 'rgba(4, 7, 14, 0.64)';
    aCtx.fillRect(0, y, size, 4);
    aCtx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    aCtx.fillRect(0, y + 4, size, 2);

    bCtx.fillStyle = '#2a2a2a';
    bCtx.fillRect(0, y, size, 5);
    bCtx.fillStyle = '#a6a6a6';
    bCtx.fillRect(0, y + 5, size, 2);
  }

  // Precision fasteners / rivets near panel corners
  aCtx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  bCtx.fillStyle = '#404040';
  for (const x of vSeams) {
    for (const y of hSeams) {
      for (const [ox, oy] of [[14, 14], [-14, 14], [14, -14], [-14, -14]]) {
        const rx = (x + ox + size) % size;
        const ry = (y + oy + size) % size;
        aCtx.beginPath();
        aCtx.arc(rx, ry, 2.4, 0, Math.PI * 2);
        aCtx.fill();
        bCtx.beginPath();
        bCtx.arc(rx, ry, 3, 0, Math.PI * 2);
        bCtx.fill();
      }
    }
  }

  // Style-specific micro surface finish
  if (style === 'stealth_carbon' || style === 'obsidian_gold') {
    aCtx.strokeStyle = style === 'obsidian_gold' ? 'rgba(240, 200, 100, 0.08)' : 'rgba(200, 225, 255, 0.07)';
    aCtx.lineWidth = 1.5;
    for (let d = -size; d < size * 2; d += 14) {
      aCtx.beginPath();
      aCtx.moveTo(d, 0);
      aCtx.lineTo(d + size, size);
      aCtx.stroke();
    }
  } else {
    // Anisotropic brushed aerospace metal grain
    for (let i = 0; i < 64; i++) {
      const y = (i / 64) * size;
      const bright = pseudoRand(i * 5.3 + baseHex) > 0.5 ? 1.09 : 0.92;
      aCtx.fillStyle = rgbCss(hr * bright, hg * bright, hb * bright, 0.14);
      aCtx.fillRect(0, y, size, 8);
    }
  }

  // Crisp squadron accent micro-piping strip
  aCtx.fillStyle = rgbCss(ar, ag, ab, 0.42);
  aCtx.fillRect(0, 504, size, 10);
  aCtx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  aCtx.fillRect(0, 514, size, 3);

  const albedo = new THREE.CanvasTexture(aCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(1.35, 1.35);
  albedo.needsUpdate = true;

  const bump = new THREE.CanvasTexture(bCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(1.35, 1.35);
  bump.needsUpdate = true;

  const roughness = new THREE.CanvasTexture(rCanvas);
  roughness.wrapS = THREE.RepeatWrapping;
  roughness.wrapT = THREE.RepeatWrapping;
  roughness.repeat.set(1.35, 1.35);
  roughness.needsUpdate = true;

  const pack = { albedo, bump, roughness };
  hullTexCache.set(key, pack);
  return pack;
}

/**
 * Sculpts a sleek aerodynamic swept vertical or canted tail fin with verified outward normals.
 */
export function buildSweptTailFinGeo(
  rootLeZ: number,
  rootTeZ: number,
  tipLeZ: number,
  tipTeZ: number,
  height: number,
  rootThick = 0.15,
  tipThick = 0.036
): THREE.BufferGeometry {
  const geo = loftAirfoilWing({
    spanStart: 0,
    spanEnd: height,
    rootLeZ,
    rootTeZ,
    tipLeZ,
    tipTeZ,
    rootThickness: rootThick,
    tipThickness: tipThick,
    camber: 0,
    sharpLeadingEdge: true,
    knifeTip: true,
    spanStations: 10,
  });
  geo.rotateZ(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Adds a glowing neon plasma energy conduit tube + soft additive halo sleeve along 3D control points.
 */
export function addNeonConduit(
  parent: THREE.Object3D,
  points: [number, number, number][],
  radius: number,
  colorHex: number,
  mirror = false
): void {
  const coreMat = new THREE.MeshBasicMaterial({ color: colorHex, toneMapped: false });
  const haloMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.34,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  const sides = mirror ? [1, -1] : [1];
  for (const side of sides) {
    const vecs = points.map(([x, y, z]) => new THREE.Vector3(side * x, y, z));
    const curve = new THREE.CatmullRomCurve3(vecs);
    parent.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, radius, 8, false), coreMat));
    parent.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, radius * 2.05, 8, false), haloMat));
  }
}

/**
 * Sculpts a flush panoramic dark-glass cockpit canopy with interior tub, pilot, holographic HUD, and flush titanium sill/arch.
 */
export function buildPanoramicCanopy(
  opts: { frontZ: number; rearZ: number; width: number; height: number; baseY: number; frameStruts: 1 | 2 },
  canopyHex: number,
  accentHex: number,
  frameMat: THREE.Material,
  isSoftwareGl: boolean
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'panoramic-canopy';

  const len = opts.rearZ - opts.frontZ;
  const stationCount = 14;
  const canopyStations: FuselageStation[] = [];
  for (let i = 0; i <= stationCount; i++) {
    const u = i / stationCount;
    const z = THREE.MathUtils.lerp(opts.frontZ, opts.rearZ, u);
    const profileX = Math.pow(Math.sin(Math.pow(u, 0.84) * Math.PI), 0.72);
    const profileY = Math.pow(Math.sin(Math.pow(u, 0.76) * Math.PI), 0.78);
    const rx = Math.max(0.02, opts.width * profileX);
    const ryTop = Math.max(0.018, opts.height * profileY);
    const ryBot = Math.max(0.012, opts.height * 0.14 * profileY);
    canopyStations.push({ z, rx, ryTop, ryBot, cy: opts.baseY, u, flatBottom: 0.9, chinePower: 1.08 });
  }

  const tubMat = new THREE.MeshStandardMaterial({ color: 0x070c16, roughness: 0.8, metalness: 0.25 });
  const tubGeo = loftFuselage(
    canopyStations.map((st) => ({
      ...st,
      rx: st.rx * 0.88,
      ryTop: st.ryTop * 0.14,
      ryBot: Math.max(0.04, opts.height * 0.28),
      cy: opts.baseY - 0.02,
    })),
    20
  );
  g.add(new THREE.Mesh(tubGeo, tubMat));

  const pilot = createSculptedPilot({
    style: 'modern_mask',
    scale: Math.min(1.02, Math.max(0.72, opts.width * 1.44)),
    helmetColor: 0x1e293b,
    seatColor: 0x111827,
  });
  pilot.position.set(0, opts.baseY + opts.height * 0.14, opts.frontZ + len * 0.44);
  g.add(pilot);

  const holoHud = new THREE.Mesh(
    new THREE.PlaneGeometry(opts.width * 0.66, opts.height * 0.34),
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  holoHud.position.set(0, opts.baseY + opts.height * 0.36, opts.frontZ + len * 0.24);
  holoHud.rotation.x = -0.32;
  g.add(holoHud);

  const darkTint = new THREE.Color(canopyHex).lerp(new THREE.Color(0x040812), 0.45).getHex();
  const glassMat = createCanopyGlassMaterial(darkTint, isSoftwareGl, isSoftwareGl ? 0.74 : 0.68);
  if (glassMat instanceof THREE.MeshStandardMaterial) {
    glassMat.metalness = isSoftwareGl ? 0.82 : 0.36;
    glassMat.roughness = isSoftwareGl ? 0.1 : 0.04;
    glassMat.emissive = new THREE.Color(accentHex);
    glassMat.emissiveIntensity = 0.09;
    glassMat.envMapIntensity = 1.9;
  }
  const glassMesh = new THREE.Mesh(loftFuselage(canopyStations, 28), glassMat);
  glassMesh.renderOrder = 3;
  g.add(glassMesh);

  for (const side of [-1, 1]) {
    const sillPts = canopyStations.map((st) => new THREE.Vector3(side * st.rx * 0.99, st.cy + 0.015, st.z));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sillPts), 20, 0.028, 8, false), frameMat));
  }

  const strutFracs = opts.frameStruts >= 2 ? [0.32, 0.64] : [0.38];
  for (const frac of strutFracs) {
    const idx = Math.max(1, Math.min(stationCount - 1, Math.round(frac * stationCount)));
    const st = canopyStations[idx];
    const archPts: THREE.Vector3[] = [];
    for (let a = 0; a <= 12; a++) {
      const ang = (a / 12) * Math.PI;
      archPts.push(new THREE.Vector3(Math.cos(ang) * st.rx * 0.975, st.cy + Math.sin(ang) * st.ryTop * 0.965, st.z + Math.sin(ang) * 0.04));
    }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(archPts), 14, 0.018, 8, false), frameMat));
  }

  return g;
}

/**
 * Adds a high-detail armored heat-sink louver / radiator vent block to the rear stern or dorsal deck
 * so the ship reads with intricate mechanical craftsmanship from behind.
 */
export function addHeatSinkLouvers(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  depth: number,
  slatCount: number,
  frameMat: THREE.Material,
  glowHex: number
): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Recessed dark cavity backing with subtle glowing thermal core inside
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.92, height * 0.84, depth * 0.4),
    new THREE.MeshBasicMaterial({ color: glowHex, transparent: true, opacity: 0.48, toneMapped: false })
  );
  back.position.z = -depth * 0.22;
  g.add(back);

  // Outer beveled bezel frame
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.14, depth), frameMat);
  topBar.position.y = height * 0.46;
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(width, height * 0.14, depth), frameMat);
  botBar.position.y = -height * 0.46;
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.09, height, depth), frameMat);
  leftBar.position.x = -width * 0.46;
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.09, height, depth), frameMat);
  rightBar.position.x = width * 0.46;
  g.add(topBar, botBar, leftBar, rightBar);

  // Angled cooling louver blades
  for (let i = 0; i < slatCount; i++) {
    const frac = slatCount === 1 ? 0 : i / (slatCount - 1) - 0.5;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, height * 0.08, depth * 0.85), frameMat);
    slat.position.set(0, frac * height * 0.68, 0.02);
    slat.rotation.x = 0.42;
    g.add(slat);
  }

  parent.add(g);
}

/**
 * Adds sculpted armored stern diffuser fins (ventral or dorsal vertical/angled aerodynamic strakes).
 */
export function addSternDiffuserVanes(
  parent: THREE.Object3D,
  centerY: number,
  zCenter: number,
  width: number,
  vaneCount: number,
  vaneHeight: number,
  vaneDepth: number,
  mat: THREE.Material
): void {
  const plate = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, vaneDepth), mat);
  plate.position.set(0, centerY, zCenter);
  parent.add(plate);

  for (let i = 0; i < vaneCount; i++) {
    const frac = vaneCount === 1 ? 0 : i / (vaneCount - 1) - 0.5;
    const vane = new THREE.Mesh(new THREE.BoxGeometry(0.055, vaneHeight, vaneDepth * 0.92), mat);
    vane.position.set(frac * (width * 0.86), centerY - vaneHeight * 0.45, zCenter + 0.04);
    parent.add(vane);
  }
}

function buildPlasmaPlume(
  radius: number,
  length: number,
  flameHex: number,
  scaleX = 1,
  scaleY = 1
): THREE.Mesh {
  const outerGeo = new THREE.ConeGeometry(radius * 0.78, length, 20, 1, true);
  outerGeo.rotateX(Math.PI / 2);
  outerGeo.translate(0, 0, length * 0.5);
  const flame = new THREE.Mesh(
    outerGeo,
    new THREE.MeshBasicMaterial({
      color: flameHex,
      transparent: true,
      opacity: 0.64,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
  );
  flame.scale.set(scaleX, scaleY, 1);

  const innerGeo = new THREE.ConeGeometry(radius * 0.42, length * 0.72, 16, 1, true);
  innerGeo.rotateX(Math.PI / 2);
  innerGeo.translate(0, 0, length * 0.36);
  const innerFlame = new THREE.Mesh(
    innerGeo,
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
  );
  flame.add(innerFlame);
  return flame;
}

/**
 * TURBINE TYPE A: Machined Round Plasma Turbine with outer armored shroud, radial stator blades,
 * glowing plasma ring, and shock-diamond exhaust plume.
 */
export function createRoundPlasmaTurbine(
  opts: { x: number; y: number; z: number; radius: number; length: number; petals?: number },
  flameHex: number,
  accentHex: number,
  cowlMat: THREE.Material,
  darkAlloyMat: THREE.Material
): { group: THREE.Group; flame: THREE.Mesh } {
  const g = new THREE.Group();
  g.name = 'turbine-round-plasma';
  g.position.set(opts.x, opts.y, opts.z);

  const r = opts.radius;
  const len = opts.length;

  const cowlPts = [
    new THREE.Vector2(r * 0.72, -len * 0.58),
    new THREE.Vector2(r * 1.12, -len * 0.14),
    new THREE.Vector2(r * 1.16, len * 0.18),
    new THREE.Vector2(r * 1.03, len * 0.46),
    new THREE.Vector2(r * 0.86, len * 0.48),
  ];
  const cowlGeo = new THREE.LatheGeometry(cowlPts, 28);
  cowlGeo.rotateX(Math.PI / 2);
  g.add(new THREE.Mesh(cowlGeo, cowlMat));

  // Recessed armored nozzle throat collar
  const throatGeo = new THREE.CylinderGeometry(r * 0.94, r * 0.84, len * 0.32, 24, 1, true);
  throatGeo.rotateX(Math.PI / 2);
  const throat = new THREE.Mesh(throatGeo, darkAlloyMat);
  throat.position.z = len * 0.44;
  g.add(throat);

  // External accent ring + bright circular inner plasma stator ring
  const outerTrim = new THREE.Mesh(
    new THREE.TorusGeometry(r * 1.09, Math.max(0.02, r * 0.052), 8, 28),
    new THREE.MeshBasicMaterial({ color: accentHex, toneMapped: false })
  );
  outerTrim.position.z = len * 0.24;
  g.add(outerTrim);

  const statorRing = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.81, Math.max(0.036, r * 0.095), 10, 28),
    new THREE.MeshBasicMaterial({ color: flameHex, toneMapped: false })
  );
  statorRing.position.z = len * 0.57;
  g.add(statorRing);

  const innerWhiteRing = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.56, Math.max(0.02, r * 0.052), 8, 24),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  );
  innerWhiteRing.position.z = len * 0.55;
  g.add(innerWhiteRing);

  // Glowing turbine chamber disk + 6 metallic turbine vanes inside so it looks deep and engineered
  const coreDisk = new THREE.Mesh(
    new THREE.CircleGeometry(r * 0.78, 24),
    new THREE.MeshBasicMaterial({ color: flameHex, transparent: true, opacity: 0.92, toneMapped: false })
  );
  coreDisk.position.z = len * 0.52;
  g.add(coreDisk);

  for (let v = 0; v < 6; v++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(r * 1.5, r * 0.06, 0.04), darkAlloyMat);
    spoke.rotation.z = (v * Math.PI) / 6;
    spoke.position.z = len * 0.54;
    g.add(spoke);
  }

  // Optional articulated thrust-vectoring nozzle petals
  const petalCount = opts.petals ?? 0;
  if (petalCount > 0) {
    for (let p = 0; p < petalCount; p++) {
      const ang = (p / petalCount) * Math.PI * 2;
      const petalHolder = new THREE.Group();
      petalHolder.rotation.z = ang;
      petalHolder.position.z = len * 0.44;
      const petal = new THREE.Mesh(
        new THREE.BoxGeometry(r * 0.34, r * 0.09, len * 0.34),
        darkAlloyMat
      );
      petal.position.set(0, r * 0.94, len * 0.14);
      petal.rotation.x = -0.18;
      petalHolder.add(petal);
      g.add(petalHolder);
    }
  }

  const flame = buildPlasmaPlume(r, Math.max(1.85, r * 4.4), flameHex);
  flame.position.z = len * 0.56;
  g.add(flame);

  return { group: g, flame };
}

/**
 * TURBINE TYPE B: Wide Flat 2D Rectangular Stealth Thrust-Vectoring Nozzle with angled upper/lower
 * stealth baffles and a razor-bright horizontal neon plasma slit (for Ship #5 Diamond Stealth).
 */
export function createRectangularVectorNozzle(
  opts: { x: number; y: number; z: number; width: number; height: number; length: number },
  flameHex: number,
  accentHex: number,
  cowlMat: THREE.Material,
  darkAlloyMat: THREE.Material
): { group: THREE.Group; flame: THREE.Mesh } {
  const g = new THREE.Group();
  g.name = 'turbine-rect-vector';
  g.position.set(opts.x, opts.y, opts.z);

  const { width: w, height: h, length: len } = opts;

  // Main beveled rectangular armored housing
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, len), cowlMat);
  g.add(body);

  // Upper & lower angled thrust-vectoring stealth paddles protruding aft
  const topLip = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, h * 0.18, len * 0.52), darkAlloyMat);
  topLip.position.set(0, h * 0.46, len * 0.46);
  topLip.rotation.x = 0.14;
  const botLip = new THREE.Mesh(new THREE.BoxGeometry(w * 1.04, h * 0.18, len * 0.52), darkAlloyMat);
  botLip.position.set(0, -h * 0.46, len * 0.46);
  botLip.rotation.x = -0.14;
  g.add(topLip, botLip);

  // Side armored stealth cheeks
  for (const side of [-1, 1]) {
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(w * 0.08, h * 0.94, len * 0.56), darkAlloyMat);
    cheek.position.set(side * w * 0.48, 0, len * 0.44);
    g.add(cheek);
  }

  // Internal vertical ceramic diffuser baffles + razor-bright horizontal neon plasma slit!
  const glowSlit = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.88, h * 0.56),
    new THREE.MeshBasicMaterial({ color: flameHex, toneMapped: false })
  );
  glowSlit.position.set(0, 0, len * 0.52);
  g.add(glowSlit);

  const hotCoreSlit = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.78, h * 0.24),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  );
  hotCoreSlit.position.set(0, 0, len * 0.535);
  g.add(hotCoreSlit);

  // Glowing horizontal accent bar along top lip edge
  const lipGlow = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.94, 0.036, 0.045),
    new THREE.MeshBasicMaterial({ color: accentHex, toneMapped: false })
  );
  lipGlow.position.set(0, h * 0.52, len * 0.68);
  g.add(lipGlow);

  for (let b = -2; b <= 2; b++) {
    const baffle = new THREE.Mesh(new THREE.BoxGeometry(0.04, h * 0.68, 0.18), darkAlloyMat);
    baffle.position.set((b / 2.6) * (w * 0.42), 0, len * 0.56);
    g.add(baffle);
  }

  // Flat ribbon-like wide rectangular plasma plume
  const flame = buildPlasmaPlume(Math.min(w, h) * 0.62, 2.35, flameHex, (w / h) * 0.68, 0.48);
  flame.position.z = len * 0.58;
  g.add(flame);

  return { group: g, flame };
}

/**
 * TURBINE TYPE C: Colossal Central Annular (Hollow-Ring) Magnetic Plasma Turbine
 * (for Ship #7 Hypersonic Needle Blade — giant glowing concentric plasma ring with radial spokes).
 */
export function createGiantAnnularRingTurbine(
  opts: { x: number; y: number; z: number; outerRadius: number; length: number },
  flameHex: number,
  accentHex: number,
  cowlMat: THREE.Material,
  darkAlloyMat: THREE.Material
): { group: THREE.Group; flame: THREE.Mesh } {
  const g = new THREE.Group();
  g.name = 'turbine-giant-annular-ring';
  g.position.set(opts.x, opts.y, opts.z);

  const r = opts.outerRadius;
  const len = opts.length;

  // Massive outer armored annular shroud ring
  const outerCowl = new THREE.Mesh(
    new THREE.CylinderGeometry(r * 1.06, r * 0.98, len, 36, 1, true),
    cowlMat
  );
  outerCowl.rotation.x = Math.PI / 2;
  g.add(outerCowl);

  // Heavy machined metallic torus lip framing the giant ring
  const lipRing = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.98, r * 0.11, 12, 36),
    darkAlloyMat
  );
  lipRing.position.z = len * 0.48;
  g.add(lipRing);

  // Luminous primary outer magnetic plasma halo ring
  const plasmaOuter = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.84, r * 0.09, 12, 36),
    new THREE.MeshBasicMaterial({ color: flameHex, toneMapped: false })
  );
  plasmaOuter.position.z = len * 0.52;
  g.add(plasmaOuter);

  // Inner brilliant white-hot ring
  const plasmaInner = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.56, r * 0.055, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  );
  plasmaInner.position.z = len * 0.54;
  g.add(plasmaInner);

  // Central aerodynamic hypersonic shock spike cone inside the ring!
  const spike = new THREE.Mesh(new THREE.ConeGeometry(r * 0.34, len * 1.15, 20), darkAlloyMat);
  spike.rotation.x = Math.PI / 2;
  spike.position.z = len * 0.32;
  g.add(spike);

  const spikeTipGlow = new THREE.Mesh(
    new THREE.TorusGeometry(r * 0.28, r * 0.032, 8, 20),
    new THREE.MeshBasicMaterial({ color: accentHex, toneMapped: false })
  );
  spikeTipGlow.position.z = len * 0.44;
  g.add(spikeTipGlow);

  // 8 structural radial stator struts locking the spike inside the giant ring
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(r * 1.84, r * 0.055, len * 0.34), darkAlloyMat);
    strut.rotation.z = ang;
    strut.position.z = len * 0.24;
    g.add(strut);
  }

  // Recessed glowing annular backing
  const glowBack = new THREE.Mesh(
    new THREE.RingGeometry(r * 0.3, r * 0.88, 36),
    new THREE.MeshBasicMaterial({
      color: flameHex,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
  );
  glowBack.position.z = len * 0.44;
  g.add(glowBack);

  const flame = buildPlasmaPlume(r * 0.92, r * 4.2, flameHex);
  flame.position.z = len * 0.54;
  g.add(flame);

  return { group: g, flame };
}
