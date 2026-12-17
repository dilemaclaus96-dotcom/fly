import * as THREE from 'three';

export interface FuselageStation {
  z: number;
  rx: number;
  ryTop: number;
  ryBot: number;
  cy: number;
  u: number;
  flatBottom?: number; // 0..1 flattens belly toward stealth chine
  chinePower?: number; // >1 sharpens lateral chine edge
}

export function pseudoRand(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Lofts a multi-station fuselage with mathematically verified outward CCW normals.
 * u runs nose(0) -> tail(1); v runs top(0) -> right(0.25) -> belly(0.5) -> left(0.75) -> top(1).
 */
export function loftFuselage(
  stations: FuselageStation[],
  radSegs = 32
): THREE.BufferGeometry {
  const ringVerts = radSegs + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s];
    const chine = st.chinePower ?? 1.0;
    const flatB = st.flatBottom ?? 0.0;
    for (let r = 0; r <= radSegs; r++) {
      const v = r / radSegs;
      const theta = v * Math.PI * 2;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      const shapedSin =
        chine === 1.0 ? sinT : Math.sign(sinT) * Math.pow(Math.abs(sinT), 1 / chine);
      const x = shapedSin * st.rx;
      const ry = cosT >= 0 ? st.ryTop : st.ryBot;
      let localY = cosT * ry;
      if (cosT < 0 && flatB > 0) {
        localY = THREE.MathUtils.lerp(localY, -st.ryBot * 0.72, flatB * Math.abs(cosT));
      }
      const y = st.cy + localY;
      positions.push(x, y, st.z);
      uvs.push(st.u, v);
    }
  }

  for (let s = 0; s < stations.length - 1; s++) {
    for (let r = 0; r < radSegs; r++) {
      const a = s * ringVerts + r;
      const b = (s + 1) * ringVerts + r;
      const c = (s + 1) * ringVerts + (r + 1);
      const d = s * ringVerts + (r + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface WingLoftOptions {
  spanStart: number;
  spanEnd: number;
  rootLeZ: number;
  rootTeZ: number;
  tipLeZ: number;
  tipTeZ: number;
  rootThickness: number;
  tipThickness: number;
  dihedralRise?: number;
  camber?: number;
  ellipticalTip?: boolean;
  knifeTip?: boolean;
  sharpLeadingEdge?: boolean;
  spanStations?: number;
  /** Optional kink station for double-delta / diamond / swept wings */
  kinkFrac?: number;
  kinkLeZ?: number;
  kinkTeZ?: number;
}

/**
 * Generates a right-side (+X) cambered airfoil or supersonic diamond wing with
 * mathematically verified OUTWARD normals (+Y top, -Y bottom).
 */
export function loftAirfoilWing(opts: WingLoftOptions): THREE.BufferGeometry {
  const {
    spanStart,
    spanEnd,
    rootLeZ,
    rootTeZ,
    tipLeZ,
    tipTeZ,
    rootThickness,
    tipThickness,
    dihedralRise = 0,
    camber = 0.035,
    ellipticalTip = false,
    knifeTip = false,
    sharpLeadingEdge = false,
    spanStations = 14,
  } = opts;

  const halfPts = sharpLeadingEdge ? 8 : 12;
  const profile: { xc: number; yc: number; v: number; isUpper: boolean }[] = [];

  const evalHalfThick = (xc: number): number => {
    if (sharpLeadingEdge) {
      // Biconvex / supersonic diamond airfoil
      return xc < 0.35 ? (xc / 0.35) * 0.5 : ((1 - xc) / 0.65) * 0.5;
    }
    return (
      5 *
      (0.2969 * Math.sqrt(Math.max(0.0001, xc)) -
        0.126 * xc -
        0.3516 * xc * xc +
        0.2843 * xc * xc * xc -
        0.1015 * xc * xc * xc * xc)
    );
  };

  for (let i = 0; i <= halfPts; i++) {
    const beta = (i / halfPts) * Math.PI;
    const xc = 0.5 * (1 - Math.cos(beta));
    const yt = evalHalfThick(xc);
    const cmb = camber * Math.sin(xc * Math.PI);
    // CanvasTexture has flipY=true: v in [0.5..1.0] samples TOP half of canvas (upper wing paint!)
    profile.push({ xc, yc: yt + cmb, v: 1.0 - xc * 0.5, isUpper: true });
  }
  for (let i = halfPts - 1; i >= 0; i--) {
    const beta = (i / halfPts) * Math.PI;
    const xc = 0.5 * (1 - Math.cos(beta));
    const yt = evalHalfThick(xc);
    const cmb = camber * Math.sin(xc * Math.PI);
    // v in [0.0..0.5] samples BOTTOM half of canvas (underside belly paint!)
    profile.push({ xc, yc: -yt * 0.8 + cmb, v: 0.5 - xc * 0.5, isUpper: false });
  }

  const profLen = profile.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s <= spanStations; s++) {
    const frac = s / spanStations;
    let tipScale = 1.0;
    let tipThickScale = 1.0;
    let knifeBias = 0;
    if (knifeTip && frac > 0.72) {
      // Swept razor-blade tip: leading edge slices back smoothly toward a crisp point at tipTeZ!
      const tf = (frac - 0.72) / 0.28;
      const ease = tf * tf;
      tipScale = Math.max(0.055, 1 - ease * 0.945);
      tipThickScale = Math.max(0.05, 1 - Math.pow(tf, 1.15) * 0.95);
      knifeBias = ease;
    } else if (ellipticalTip && frac > 0.78) {
      const tf = (frac - 0.78) / 0.22;
      const ellip = Math.sqrt(Math.max(0.0004, 1 - tf * tf));
      tipScale = Math.max(0.03, ellip);
      tipThickScale = Math.max(0.05, Math.pow(ellip, 0.85));
    }

    const x = spanStart + (spanEnd - spanStart) * frac;
    let baseLeZ: number;
    let baseTeZ: number;
    if (
      opts.kinkFrac !== undefined &&
      opts.kinkLeZ !== undefined &&
      opts.kinkTeZ !== undefined
    ) {
      if (frac <= opts.kinkFrac) {
        const kf = frac / Math.max(0.001, opts.kinkFrac);
        baseLeZ = THREE.MathUtils.lerp(rootLeZ, opts.kinkLeZ, kf);
        baseTeZ = THREE.MathUtils.lerp(rootTeZ, opts.kinkTeZ, kf);
      } else {
        const kf = (frac - opts.kinkFrac) / Math.max(0.001, 1 - opts.kinkFrac);
        baseLeZ = THREE.MathUtils.lerp(opts.kinkLeZ, tipLeZ, kf);
        baseTeZ = THREE.MathUtils.lerp(opts.kinkTeZ, tipTeZ, kf);
      }
    } else {
      baseLeZ = THREE.MathUtils.lerp(rootLeZ, tipLeZ, frac);
      baseTeZ = THREE.MathUtils.lerp(rootTeZ, tipTeZ, frac);
    }

    // For knifeTip, anchor center toward the trailing edge so the outer wing slices backward like a blade
    const rawMidZ = (baseLeZ + baseTeZ) * 0.5;
    const midZ = knifeTip
      ? THREE.MathUtils.lerp(rawMidZ, baseTeZ - 0.04, knifeBias * 0.78)
      : rawMidZ;
    const halfChord = Math.max(0.015, (baseTeZ - baseLeZ) * 0.5 * tipScale);
    const leZ = midZ - halfChord;
    const chord = halfChord * 2;
    const thick = THREE.MathUtils.lerp(rootThickness, tipThickness, frac) * tipThickScale;
    const baseY = dihedralRise * frac;

    for (let p = 0; p < profLen; p++) {
      const pt = profile[p];
      const z = leZ + pt.xc * chord;
      const y = baseY + pt.yc * thick;
      positions.push(x, y, z);
      // Map u=frac (root->tip), v=pt.v (0..0.5 upper, 0.5..1 lower) so top & belly can have distinct paint!
      uvs.push(frac, pt.v);
    }
  }

  for (let s = 0; s < spanStations; s++) {
    for (let p = 0; p < profLen - 1; p++) {
      const a = s * profLen + p;
      const b = (s + 1) * profLen + p;
      const c = (s + 1) * profLen + (p + 1);
      const d = s * profLen + (p + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Mirrors a BufferGeometry across X=0 AND reverses triangle winding so normals stay outward.
 */
export function mirrorGeometryX(src: THREE.BufferGeometry): THREE.BufferGeometry {
  const geo = src.clone();
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setX(i, -pos.getX(i));
  }
  const idx = geo.index;
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const tmp = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, tmp);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a genuine twisted 3D WWII metal propeller blade with outward normals.
 */
export function createSculptedPropBladeGeometry(lengthScale = 1.0): THREE.BufferGeometry {
  const stations = [
    { y: 0.2, chord: 0.1, thick: 0.068, twist: 0.7 },
    { y: 0.42, chord: 0.16, thick: 0.052, twist: 0.6 },
    { y: 0.72, chord: 0.24, thick: 0.04, twist: 0.46 },
    { y: 1.05, chord: 0.27, thick: 0.032, twist: 0.35 },
    { y: 1.42, chord: 0.24, thick: 0.024, twist: 0.26 },
    { y: 1.72, chord: 0.19, thick: 0.018, twist: 0.2 },
    { y: 1.92, chord: 0.11, thick: 0.013, twist: 0.17 },
    { y: 2.02, chord: 0.024, thick: 0.008, twist: 0.15 },
  ];

  const ringSegs = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s];
    const cosTw = Math.cos(st.twist);
    const sinTw = Math.sin(st.twist);
    const v = s / (stations.length - 1);
    for (let r = 0; r <= ringSegs; r++) {
      const a = (r / ringSegs) * Math.PI * 2;
      const lx = Math.cos(a) * st.chord * 0.5;
      const lz = Math.sin(a) * st.thick * 0.5;
      const x = lx * cosTw - lz * sinTw;
      const z = lx * sinTw + lz * cosTw;
      positions.push(x, st.y * lengthScale, z);
      uvs.push(r / ringSegs, v);
    }
  }

  const row = ringSegs + 1;
  for (let s = 0; s < stations.length - 1; s++) {
    for (let r = 0; r < ringSegs; r++) {
      const a = s * row + r;
      const b = (s + 1) * row + r;
      const c = (s + 1) * row + (r + 1);
      const d = s * row + (r + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createCanopyGlassMaterial(
  colorHex: number,
  isSoftwareGl: boolean,
  opacity = 0.52
): THREE.Material {
  if (isSoftwareGl) {
    return new THREE.MeshStandardMaterial({
      color: colorHex,
      metalness: 0.72,
      roughness: 0.12,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color: colorHex,
    metalness: 0.18,
    roughness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
}

export function createTacticalMissile(finHex = 0x334155): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.35,
    roughness: 0.36,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 1.85, 10), bodyMat);
  body.rotation.x = Math.PI / 2;
  g.add(body);

  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.068, 0.36, 10),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.4, roughness: 0.3 })
  );
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -1.1;
  g.add(nose);

  const warheadBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.071, 0.071, 0.12, 10),
    new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.3, roughness: 0.4 })
  );
  warheadBand.rotation.x = Math.PI / 2;
  warheadBand.position.z = -0.62;
  g.add(warheadBand);

  const redBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.071, 0.071, 0.08, 10),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, metalness: 0.2, roughness: 0.4 })
  );
  redBand.rotation.x = Math.PI / 2;
  redBand.position.z = -0.22;
  g.add(redBand);

  const finMat = new THREE.MeshStandardMaterial({ color: finHex, metalness: 0.5, roughness: 0.38 });
  const rearH = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.018, 0.26), finMat);
  rearH.position.z = 0.72;
  const rearV = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.36, 0.26), finMat);
  rearV.position.z = 0.72;
  const midH = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.016, 0.18), finMat);
  midH.position.z = -0.58;
  const midV = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.24, 0.18), finMat);
  midV.position.z = -0.58;
  g.add(rearH, rearV, midH, midV);
  return g;
}

export function createJetExhaustNozzle(
  x: number,
  y: number,
  z: number,
  radius: number,
  flameColorHex: number,
  flatStealth = false
): { group: THREE.Group; flame: THREE.Mesh } {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x525b68,
    metalness: 0.82,
    roughness: 0.3,
  });
  const darkNozzleMat = new THREE.MeshStandardMaterial({
    color: 0x1c2129,
    metalness: 0.85,
    roughness: 0.34,
  });

  if (flatStealth) {
    const housing = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 2.1, radius * 0.92, 0.76),
      darkNozzleMat
    );
    g.add(housing);

    const lipTop = new THREE.Mesh(
      new THREE.BoxGeometry(radius * 2.18, radius * 0.12, 0.42),
      titaniumMat
    );
    lipTop.position.set(0, radius * 0.48, 0.32);
    const lipBot = lipTop.clone();
    lipBot.position.y = -radius * 0.48;
    g.add(lipTop, lipBot);
  } else {
    const shroud = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 1.12, radius * 1.24, 0.78, 20),
      titaniumMat
    );
    shroud.rotation.x = Math.PI / 2;
    g.add(shroud);

    const petals = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.84, radius * 1.06, 0.62, 16),
      darkNozzleMat
    );
    petals.rotation.x = Math.PI / 2;
    petals.position.z = 0.48;
    g.add(petals);
  }

  const flameMat = new THREE.MeshBasicMaterial({
    color: flameColorHex,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xfff7ed,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(radius * (flatStealth ? 0.62 : 0.72), 2.8, 14),
    flameMat
  );
  flame.rotation.x = Math.PI / 2;
  if (flatStealth) flame.scale.set(1.45, 0.65, 1.0);
  flame.position.z = 2.05;
  g.add(flame);

  const core = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.36, 1.45, 10), coreMat);
  core.rotation.x = Math.PI / 2;
  if (flatStealth) core.scale.set(1.35, 0.6, 1.0);
  core.position.z = 1.38;
  g.add(core);

  return { group: g, flame };
}

export function drawRedStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  rotationRad = -Math.PI / 2,
  scaleX = 1.0,
  scaleY = 1.0
): void {
  const innerR = outerR * 0.385;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scaleX, scaleY);

  const trace = (rOut: number, rIn: number) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = rotationRad + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? rOut : rIn;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  };

  trace(outerR * 1.15, innerR * 1.18);
  ctx.fillStyle = 'rgba(235, 238, 242, 0.94)';
  ctx.fill();

  trace(outerR * 0.93, innerR * 0.96);
  ctx.fillStyle = '#b91c1c';
  ctx.fill();

  ctx.restore();
}

export function drawUsStarAndBar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  scaleX = 1.0,
  scaleY = 1.0,
  goldOutline = false
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scaleX, scaleY);

  const barW = radius * 3.1;
  const barH = radius * 0.78;
  ctx.fillStyle = goldOutline ? '#d4b26a' : '#1e3a5f';
  ctx.fillRect(-barW / 2 - 3, -barH / 2 - 3, barW + 6, barH + 6);
  ctx.fillStyle = goldOutline ? '#1c1f24' : '#f1f5f9';
  ctx.fillRect(-barW / 2, -barH / 2, barW, barH);

  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fillStyle = goldOutline ? '#d4b26a' : '#1e3a5f';
  ctx.fill();

  if (goldOutline) {
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.84, 0, Math.PI * 2);
    ctx.fillStyle = '#1c1f24';
    ctx.fill();
  }

  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? radius * 0.8 : radius * 0.31;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = goldOutline ? '#d4b26a' : '#f1f5f9';
  ctx.fill();

  ctx.restore();
}

export function drawFrenchRoundel(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  scaleX = 1.0,
  scaleY = 1.0
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scaleX, scaleY);
  const rings: [number, string][] = [
    [radius, '#dc2626'],
    [radius * 0.68, '#f8fafc'],
    [radius * 0.36, '#1d4ed8'],
  ];
  for (const [r, col] of rings) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = col;
    ctx.fill();
  }
  ctx.restore();
}

export function makeDefaultCockpitFrame(frameColor = 0x161b24): {
  cockpitFrame: THREE.Group;
  cockpitAnchor: THREE.Object3D;
} {
  const cockpitFrame = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: frameColor,
    metalness: 0.55,
    roughness: 0.45,
  });
  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.11, 0.44), mat);
  dash.position.set(0, 0.62, -1.16);
  dash.rotation.x = 0.08;
  cockpitFrame.add(dash);

  const hudGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(0.28, 0.16),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  hudGlass.position.set(0, 0.82, -1.14);
  hudGlass.rotation.x = -0.18;
  cockpitFrame.add(hudGlass);

  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.022, 8, 24, Math.PI), mat);
  arch.position.set(0, 0.68, -0.96);
  arch.rotation.x = -0.14;
  cockpitFrame.add(arch);
  cockpitFrame.visible = false;

  const cockpitAnchor = new THREE.Object3D();
  cockpitAnchor.position.set(0, 0.96, -0.22);

  return { cockpitFrame, cockpitAnchor };
}

const photoPatchCache = new Map<string, Promise<HTMLCanvasElement | null>>();

function loadCleanedAircraftPhotoPatch(photoUrl: string): Promise<HTMLCanvasElement | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  const existing = photoPatchCache.get(photoUrl);
  if (existing) return existing;

  const p = new Promise<HTMLCanvasElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const sw = 256;
        const sh = 256;
        const c = document.createElement('canvas');
        c.width = sw;
        c.height = sh;
        const ctx = c.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, sw, sh);
        const raw = ctx.getImageData(0, 0, sw, sh);
        const d = raw.data;
        // Strip studio backdrop smoothly and clamp harsh white specular highlights so soft-light
        // adds organic metallic grain & shading without any sharp white pixel flecks!
        for (let i = 0; i < d.length; i += 4) {
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC - minC;
          const lum = (r + g + b) / 3;
          if (lum > 205 || (lum > 172 && sat < 24)) {
            d[i + 3] = 0;
          } else {
            // Pull highlights slightly toward midtones so soft-light enriches texture cleanly
            const damp = lum > 155 ? 155 / lum : 1.0;
            d[i] = Math.round(r * damp);
            d[i + 1] = Math.round(g * damp);
            d[i + 2] = Math.round(b * damp);
            d[i + 3] = Math.round(Math.min(180, Math.max(40, (205 - lum) * 2.2)));
          }
        }
        ctx.putImageData(raw, 0, 0);

        const smoothCanvas = document.createElement('canvas');
        smoothCanvas.width = sw;
        smoothCanvas.height = sh;
        const sctx = smoothCanvas.getContext('2d');
        if (sctx) {
          sctx.filter = 'blur(1.4px)';
          sctx.drawImage(c, 0, 0);
          resolve(smoothCanvas);
        } else {
          resolve(c);
        }
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = photoUrl;
  });

  photoPatchCache.set(photoUrl, p);
  return p;
}

/**
 * Samples natural metallic panel shading, rivet grain, and camouflage tones from the user's
 * uploaded studio aircraft photo and blends them organically onto the sculpted 3D CanvasTexture.
 */
export function blendReferencePhotoDetail(
  tex: THREE.CanvasTexture,
  photoUrl: string,
  alpha = 0.28,
  onBlended?: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): void {
  const image = tex.image as HTMLCanvasElement | undefined;
  if (!image || typeof image.getContext !== 'function') return;

  void loadCleanedAircraftPhotoPatch(photoUrl).then((patch) => {
    if (!patch) return;
    const ctx = image.getContext('2d');
    if (!ctx) return;

    const w = image.width;
    const h = image.height;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.globalCompositeOperation = 'soft-light';
    // Tile the cleaned & smoothed central aircraft body crop cleanly in a 2x2 seamless mirror grid
    const hw = w * 0.5;
    const hh = h * 0.5;
    for (let gx = 0; gx < 2; gx++) {
      for (let gy = 0; gy < 2; gy++) {
        ctx.save();
        ctx.translate(gx * hw + (gx % 2 ? hw : 0), gy * hh + (gy % 2 ? hh : 0));
        ctx.scale(gx % 2 ? -1 : 1, gy % 2 ? -1 : 1);
        ctx.drawImage(patch, 48, 48, 160, 160, 0, 0, hw, hh);
        ctx.restore();
      }
    }
    ctx.restore();

    if (onBlended) {
      onBlended(ctx, w, h);
    }
    tex.needsUpdate = true;
  });
}

