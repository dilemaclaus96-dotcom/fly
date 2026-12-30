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
      // Outward CCW winding: (b - a) x (d - a) = (+Z) x (+X) = +Y at top (theta=0)
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Close nose (front, -Z) and tail (rear, +Z) bulkheads with separate cap vertices
  // so no open holes exist and sharp bulkhead edges keep clean normals.
  const appendCap = (stationIdx: number, facingPositiveZ: boolean) => {
    const st = stations[stationIdx];
    if (Math.max(st.rx, st.ryTop, st.ryBot) <= 0.001) return;
    const centerIdx = positions.length / 3;
    positions.push(0, st.cy, st.z);
    uvs.push(st.u, 0.5);

    const rimStart = positions.length / 3;
    const srcRingOffset = stationIdx * ringVerts;
    for (let r = 0; r <= radSegs; r++) {
      const srcIdx = (srcRingOffset + r) * 3;
      const srcUv = (srcRingOffset + r) * 2;
      positions.push(positions[srcIdx], positions[srcIdx + 1], positions[srcIdx + 2]);
      uvs.push(uvs[srcUv], uvs[srcUv + 1]);
    }
    for (let r = 0; r < radSegs; r++) {
      if (facingPositiveZ) {
        indices.push(centerIdx, rimStart + r + 1, rimStart + r);
      } else {
        indices.push(centerIdx, rimStart + r, rimStart + r + 1);
      }
    }
  };

  if (stations.length >= 2) {
    appendCap(0, false);
    appendCap(stations.length - 1, true);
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

  // Close root (-X) and tip (+X) airfoil sections with separate cap vertices
  const appendWingCap = (stationIdx: number, facingPositiveX: boolean) => {
    const srcOffset = stationIdx * profLen;
    let sumX = 0;
    let sumY = 0;
    let sumZ = 0;
    let sumU = 0;
    let sumV = 0;
    const uniqueCount = Math.max(1, profLen - 1);
    for (let p = 0; p < uniqueCount; p++) {
      sumX += positions[(srcOffset + p) * 3];
      sumY += positions[(srcOffset + p) * 3 + 1];
      sumZ += positions[(srcOffset + p) * 3 + 2];
      sumU += uvs[(srcOffset + p) * 2];
      sumV += uvs[(srcOffset + p) * 2 + 1];
    }
    const centerIdx = positions.length / 3;
    positions.push(sumX / uniqueCount, sumY / uniqueCount, sumZ / uniqueCount);
    uvs.push(sumU / uniqueCount, sumV / uniqueCount);

    const rimStart = positions.length / 3;
    for (let p = 0; p < profLen; p++) {
      const si = (srcOffset + p) * 3;
      const su = (srcOffset + p) * 2;
      positions.push(positions[si], positions[si + 1], positions[si + 2]);
      uvs.push(uvs[su], uvs[su + 1]);
    }
    for (let p = 0; p < profLen - 1; p++) {
      if (facingPositiveX) {
        indices.push(centerIdx, rimStart + p, rimStart + p + 1);
      } else {
        indices.push(centerIdx, rimStart + p + 1, rimStart + p);
      }
    }
  };

  appendWingCap(0, false);
  appendWingCap(spanStations, true);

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

export interface AngledIntakeOptions {
  /** Inner fuselage-hug X coordinate (right side, > 0) */
  innerX: number;
  /** Outer cheek width from innerX */
  width: number;
  /** Vertical half-height at mouth */
  halfHeight: number;
  /** Center Y coordinate */
  centerY: number;
  /** Leading top-inner lip Z coordinate (most forward, negative) */
  frontZ: number;
  /** Rear blend Z coordinate (positive) */
  rearZ: number;
  /** How far back the bottom lip rakes relative to top lip (>0 creates sharp overhanging wedge!) */
  bottomRakeZ: number;
  /** How far back the outer lip sweeps relative to inner lip (>0 creates razor-sharp angled outer edge!) */
  outerSweepZ: number;
  /** Inward cant of upper cheek edge (positive tapers top narrower than mid, negative flares top wider) */
  topCantX?: number;
  /** Inward cant of lower cheek edge */
  botCantX?: number;
}

/**
 * Sculpts a razor-sharp, swept, forward-raked supersonic fighter engine intake (right side +X)
 * with chamfered stealth/supersonic chines, an aggressive angled overhang lip, a recessed dark
 * raked turbine mouth, and an internal shock-splitter ramp. Mirror cleanly with mirrorGeometryX.
 */
export function createAngledSupersonicIntake(opts: AngledIntakeOptions): {
  shellGeo: THREE.BufferGeometry;
  throatGeo: THREE.BufferGeometry;
  rampGeo: THREE.BufferGeometry;
} {
  const {
    innerX,
    width,
    halfHeight,
    centerY,
    frontZ,
    rearZ,
    bottomRakeZ,
    outerSweepZ,
    topCantX = 0.08,
    botCantX = 0.14,
  } = opts;

  // 8-point chamfered trapezoidal cross-section (clockwise in XY: Top -> Outer -> Bottom -> Inner)
  // Each point defines (uX in 0..1 across width, uY in -1..1 across height, frontZOffset)
  interface RingPt {
    rx: number; // local X relative to innerX
    ry: number; // local Y relative to centerY
    dzFront: number; // extra +Z rake at the sharp leading mouth
  }

  const chW = width * 0.16;
  const chH = halfHeight * 0.24;
  const baseProfile: RingPt[] = [
    // 0: Top-inner corner (sharpest forward splitter point!)
    { rx: 0, ry: halfHeight, dzFront: 0 },
    // 1: Top-outer chamfer start
    { rx: width - topCantX - chW, ry: halfHeight, dzFront: outerSweepZ * 0.72 },
    // 2: Outer-upper chine
    { rx: width, ry: halfHeight - chH, dzFront: outerSweepZ },
    // 3: Outer-lower chine (swept back by both outerSweepZ and bottomRakeZ!)
    { rx: width - botCantX * 0.45, ry: -halfHeight + chH, dzFront: outerSweepZ + bottomRakeZ * 0.78 },
    // 4: Bottom-outer chamfer
    { rx: width - botCantX - chW, ry: -halfHeight, dzFront: outerSweepZ * 0.65 + bottomRakeZ },
    // 5: Bottom-inner corner (raked back sharply for supersonic shock overhang!)
    { rx: 0, ry: -halfHeight, dzFront: bottomRakeZ },
    // 6: Inner-lower fuselage blend
    { rx: -0.08, ry: -halfHeight * 0.55, dzFront: bottomRakeZ * 0.68 },
    // 7: Inner-upper fuselage blend
    { rx: -0.08, ry: halfHeight * 0.55, dzFront: bottomRakeZ * 0.15 },
  ];

  // Longitudinal stations from razor-thin leading lip (s=0) -> sleek flared trunk -> tapered rear fairing (s=4)
  const stationSpecs = [
    { fracZ: 0.0, scaleW: 0.94, scaleH: 0.96, rakeWeight: 1.0, insetY: 0.03 },
    { fracZ: 0.09, scaleW: 1.03, scaleH: 1.02, rakeWeight: 0.78, insetY: 0.0 },
    { fracZ: 0.36, scaleW: 1.04, scaleH: 1.0, rakeWeight: 0.35, insetY: 0.0 },
    { fracZ: 0.76, scaleW: 0.88, scaleH: 0.84, rakeWeight: 0.08, insetY: -0.02 },
    { fracZ: 1.0, scaleW: 0.58, scaleH: 0.56, rakeWeight: 0.0, insetY: -0.04 },
  ];

  const ringLen = baseProfile.length;
  const ringVerts = ringLen + 1;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s < stationSpecs.length; s++) {
    const st = stationSpecs[s];
    const baseZ = THREE.MathUtils.lerp(frontZ, rearZ, st.fracZ);
    for (let r = 0; r <= ringLen; r++) {
      const pt = baseProfile[r % ringLen];
      const x = innerX + pt.rx * st.scaleW;
      const y = centerY + st.insetY + pt.ry * st.scaleH;
      const z = baseZ + pt.dzFront * st.rakeWeight;
      positions.push(x, y, z);
      uvs.push(st.fracZ, r / ringLen);
    }
  }

  // Outward CCW winding: (a, b, d) and (b, c, d) yields (b-a) x (d-a) pointing strictly outward
  for (let s = 0; s < stationSpecs.length - 1; s++) {
    for (let r = 0; r < ringLen; r++) {
      const a = s * ringVerts + r;
      const b = (s + 1) * ringVerts + r;
      const c = (s + 1) * ringVerts + (r + 1);
      const d = s * ringVerts + (r + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Close rear cap cleanly so no open backface shows from behind
  const rearCenterIdx = positions.length / 3;
  positions.push(innerX + width * 0.28, centerY - 0.04, rearZ);
  uvs.push(1, 0.5);
  const lastRowStart = (stationSpecs.length - 1) * ringVerts;
  for (let r = 0; r < ringLen; r++) {
    indices.push(rearCenterIdx, lastRowStart + r + 1, lastRowStart + r);
  }

  // Subtle sharp inner intake bezel wall (connects razor mouth lip inward to dark recessed throat)
  const lipInwardStart = positions.length / 3;
  const throatDepth = 0.24;
  for (let r = 0; r <= ringLen; r++) {
    const pt = baseProfile[r % ringLen];
    const insetScale = 0.84;
    const x = innerX + 0.05 + pt.rx * insetScale;
    const y = centerY + pt.ry * insetScale;
    const z = frontZ + throatDepth + pt.dzFront * 0.94;
    positions.push(x, y, z);
    uvs.push(0.02, r / ringLen);
  }
  for (let r = 0; r < ringLen; r++) {
    const a = r; // s=0 razor lip
    const b = lipInwardStart + r;
    const c = lipInwardStart + r + 1;
    const d = r + 1;
    // Flip winding because this bezel faces inward/forward
    indices.push(a, d, b);
    indices.push(b, d, c);
  }

  const shellGeo = new THREE.BufferGeometry();
  shellGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shellGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  shellGeo.setIndex(indices);
  shellGeo.computeVertexNormals();

  // Dark recessed throat face tilted at the exact supersonic rake & sweep angle (facing -Z forward!)
  const tPos: number[] = [];
  const tIdx: number[] = [];
  const throatCenter = [
    innerX + width * 0.44,
    centerY,
    frontZ + throatDepth + (bottomRakeZ + outerSweepZ) * 0.45,
  ];
  tPos.push(throatCenter[0], throatCenter[1], throatCenter[2]);
  for (let r = 0; r < ringLen; r++) {
    const pt = baseProfile[r];
    tPos.push(
      innerX + 0.04 + pt.rx * 0.85,
      centerY + pt.ry * 0.85,
      frontZ + throatDepth + pt.dzFront * 0.94
    );
  }
  for (let r = 0; r < ringLen; r++) {
    const cur = 1 + r;
    const next = 1 + ((r + 1) % ringLen);
    // Facing -Z (forward)
    tIdx.push(0, cur, next);
  }
  const throatGeo = new THREE.BufferGeometry();
  throatGeo.setAttribute('position', new THREE.Float32BufferAttribute(tPos, 3));
  throatGeo.setIndex(tIdx);
  throatGeo.computeVertexNormals();

  // Sharp internal supersonic shock-splitter wedge tucked under the jutting upper lip!
  const rPositions = new Float32Array([
    // Top leading razor edge (matches upper intake lip)
    innerX + 0.04, centerY + halfHeight * 0.92, frontZ + 0.04,
    innerX + (width - topCantX - chW) * 0.92, centerY + halfHeight * 0.92, frontZ + outerSweepZ * 0.72 + 0.04,
    // Slanted rear throat edge dropping down at ~26 deg inside the duct
    innerX + (width - topCantX - chW) * 0.88, centerY + halfHeight * 0.34, frontZ + outerSweepZ * 0.72 + 0.56,
    innerX + 0.04, centerY + halfHeight * 0.34, frontZ + 0.56,
  ]);
  const rampGeo = new THREE.BufferGeometry();
  rampGeo.setAttribute('position', new THREE.BufferAttribute(rPositions, 3));
  rampGeo.setIndex([0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]);
  rampGeo.computeVertexNormals();

  return { shellGeo, throatGeo, rampGeo };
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
      // Outward CCW winding: (b - a) x (d - a) = (+Y) x (+Z) = +X at a=0
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Close blade root (-Y) and tip (+Y) caps
  const appendBladeCap = (stationIdx: number, facingPositiveY: boolean) => {
    const st = stations[stationIdx];
    const centerIdx = positions.length / 3;
    positions.push(0, st.y * lengthScale, 0);
    uvs.push(0.5, stationIdx / (stations.length - 1));
    const rimStart = positions.length / 3;
    const srcOffset = stationIdx * row;
    for (let r = 0; r <= ringSegs; r++) {
      const si = (srcOffset + r) * 3;
      const su = (srcOffset + r) * 2;
      positions.push(positions[si], positions[si + 1], positions[si + 2]);
      uvs.push(uvs[su], uvs[su + 1]);
    }
    for (let r = 0; r < ringSegs; r++) {
      if (facingPositiveY) {
        indices.push(centerIdx, rimStart + r + 1, rimStart + r);
      } else {
        indices.push(centerIdx, rimStart + r, rimStart + r + 1);
      }
    }
  };
  appendBladeCap(0, false);
  appendBladeCap(stations.length - 1, true);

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

export interface PlaneMissileStyleSpec {
  bodyHex: number;
  noseHex: number;
  bandHex: number;
  band2Hex: number;
  finHex: number;
  finTrimHex?: number;
  plasmaHex?: number;
  metalness: number;
  roughness: number;
  radialSegs: number;
  radius: number;
  length: number;
  noseLen: number;
  xCruciform: boolean;
  stealthChined?: boolean;
  goldGlowTip?: boolean;
  finStyle?:
    | 'stubby_pod'
    | 'needle_strake'
    | 'spear_blade'
    | 'proton_pod'
    | 'stealth_forward'
    | 'heavy_pod'
    | 'stealth_rail'
    | 'orbital_dart'
    | 'diamond_blade'
    | 'royal_hyper';
}

const PLANE_MISSILE_STYLES: Record<string, PlaneMissileStyleSpec> = {
  // #1 Strizh: Medium stout white-titanium tactical pod missile with orange warhead & cyan collar
  strizh_1: {
    bodyHex: 0xe6edf5,
    noseHex: 0xf97316,
    bandHex: 0x38e8ff,
    band2Hex: 0x334155,
    finHex: 0x475569,
    finTrimHex: 0xf97316,
    plasmaHex: 0x38e8ff,
    metalness: 0.62,
    roughness: 0.26,
    radialSegs: 12,
    radius: 0.104,
    length: 1.48,
    noseLen: 0.34,
    xCruciform: true,
    finStyle: 'stubby_pod',
  },
  // #2 Korsar / SR-71: Ultra-sleek carbon-black & brushed-titanium Mach-5 needle interceptor dart
  korsar_2: {
    bodyHex: 0x1a1f28,
    noseHex: 0xdbe4ef,
    bandHex: 0x94a3b8,
    band2Hex: 0xff8c42,
    finHex: 0x262e3a,
    finTrimHex: 0xe2e8f0,
    plasmaHex: 0xffa64d,
    metalness: 0.88,
    roughness: 0.20,
    radialSegs: 10,
    radius: 0.068,
    length: 1.92,
    noseLen: 0.54,
    xCruciform: false,
    stealthChined: true,
    finStyle: 'needle_strake',
  },
  // #3 Typhoon: Bold crimson-red & pearl-white dorsal spear torpedo with glowing cyan ion rings
  typhoon_s: {
    bodyHex: 0xcc182c,
    noseHex: 0xf8fafc,
    bandHex: 0x38e8ff,
    band2Hex: 0xe2e8f0,
    finHex: 0x8f1424,
    finTrimHex: 0x38e8ff,
    plasmaHex: 0x38e8ff,
    metalness: 0.62,
    roughness: 0.24,
    radialSegs: 10,
    radius: 0.082,
    length: 1.86,
    noseLen: 0.46,
    xCruciform: false,
    finStyle: 'spear_blade',
  },
  // #4 Yastreb / X-Wing: Compact crisp pearl-white & crimson wingtip proton torpedo with accelerator shroud
  yastreb_m: {
    bodyHex: 0xf1f5f9,
    noseHex: 0xdc2626,
    bandHex: 0x1e293b,
    band2Hex: 0xdc2626,
    finHex: 0xdc2626,
    finTrimHex: 0xf8fafc,
    plasmaHex: 0xff6b4a,
    metalness: 0.56,
    roughness: 0.28,
    radialSegs: 12,
    radius: 0.084,
    length: 1.54,
    noseLen: 0.34,
    xCruciform: true,
    finStyle: 'proton_pod',
  },
  // #5 Valkyrie: Faceted hexagonal stealth gunmetal-titanium dart with forward-swept violet canards
  valkyrie_gt: {
    bodyHex: 0x5c6678,
    noseHex: 0x1a202c,
    bandHex: 0xa78bfa,
    band2Hex: 0x333c4c,
    finHex: 0x262e3d,
    finTrimHex: 0xc4b5fd,
    plasmaHex: 0xa78bfa,
    metalness: 0.78,
    roughness: 0.26,
    radialSegs: 6,
    radius: 0.074,
    length: 1.58,
    noseLen: 0.40,
    xCruciform: true,
    stealthChined: true,
    finStyle: 'stealth_forward',
  },
  // #6 Buran: Armored silver-steel & deep-navy plasma-vent twin-blade heavy torpedo (keeps 0xe2e8f0 hull)
  buran_9: {
    bodyHex: 0xe2e8f0,
    noseHex: 0x172554,
    bandHex: 0x38bdf8,
    band2Hex: 0x1e40af,
    finHex: 0x1d4ed8,
    finTrimHex: 0x7dd3fc,
    plasmaHex: 0x38bdf8,
    metalness: 0.76,
    roughness: 0.22,
    radialSegs: 8,
    radius: 0.090,
    length: 1.56,
    noseLen: 0.32,
    xCruciform: false,
    finStyle: 'heavy_pod',
  },
  // #7 Phantom: Compact matte-black & glowing electric-cyan octagonal wingtip rail-missile
  phantom_x: {
    bodyHex: 0x181d27,
    noseHex: 0x0c1322,
    bandHex: 0x22d3ee,
    band2Hex: 0x334155,
    finHex: 0x0f172a,
    finTrimHex: 0x22d3ee,
    plasmaHex: 0x22d3ee,
    metalness: 0.80,
    roughness: 0.26,
    radialSegs: 8,
    radius: 0.076,
    length: 1.54,
    noseLen: 0.38,
    xCruciform: true,
    stealthChined: true,
    finStyle: 'stealth_rail',
  },
  // #8 Mirage: Ultra-compact sleek obsidian-chrome tri-fin orbital micro-torpedo
  mirage_v: {
    bodyHex: 0x10141c,
    noseHex: 0xe2e8f0,
    bandHex: 0x60a5fa,
    band2Hex: 0xf8fafc,
    finHex: 0x1e293b,
    finTrimHex: 0xe2e8f0,
    plasmaHex: 0x60a5fa,
    metalness: 0.90,
    roughness: 0.14,
    radialSegs: 14,
    radius: 0.072,
    length: 1.42,
    noseLen: 0.36,
    xCruciform: false,
    finStyle: 'orbital_dart',
  },
  // #9 Thunder / Darkstar: Razor-chined square-section hypersonic slate-violet stealth blade-dart
  thunder_s: {
    bodyHex: 0x252b3a,
    noseHex: 0x101420,
    bandHex: 0xc084fc,
    band2Hex: 0x475569,
    finHex: 0x181d2c,
    finTrimHex: 0xe2e8f0,
    plasmaHex: 0xc084fc,
    metalness: 0.84,
    roughness: 0.24,
    radialSegs: 4,
    radius: 0.074,
    length: 1.72,
    noseLen: 0.46,
    xCruciform: true,
    stealthChined: true,
    finStyle: 'diamond_blade',
  },
  // #10 Falcon Gold (X-99 GOLD): Obsidian-black & burnished-gold stealth hyper-dart (keeps 0x161923 hull)
  sokol_x_gold: {
    bodyHex: 0x161923,
    noseHex: 0xe5c07b,
    bandHex: 0xf5c249,
    band2Hex: 0xd4a64a,
    finHex: 0x11151e,
    finTrimHex: 0xe5c07b,
    plasmaHex: 0xfbbf24,
    metalness: 0.88,
    roughness: 0.22,
    radialSegs: 6,
    radius: 0.084,
    length: 1.92,
    noseLen: 0.46,
    xCruciform: true,
    stealthChined: true,
    goldGlowTip: true,
    finStyle: 'royal_hyper',
  },
  // Korsar-X (#2): Brushed slate orbital raider missile with glowing amber-gold guidance bands
  korsar_2: {
    bodyHex: 0x334155,
    noseHex: 0x1e293b,
    bandHex: 0xffb35c,
    band2Hex: 0xf59e0b,
    finHex: 0x1e293b,
    finTrimHex: 0xffb35c,
    metalness: 0.72,
    roughness: 0.28,
    radialSegs: 10,
    radius: 0.078,
    length: 1.96,
    noseLen: 0.42,
    xCruciform: true,
    stealthChined: true,
  },
  // Iskra (#1): Sleek pearl-titanium orbital dart missile with cyan plasma seeker collar
  strizh_1: {
    bodyHex: 0xe2ecf8,
    noseHex: 0x172538,
    bandHex: 0x38e8ff,
    band2Hex: 0x0ea5e9,
    finHex: 0x1e3a5f,
    finTrimHex: 0x38e8ff,
    metalness: 0.64,
    roughness: 0.24,
    radialSegs: 10,
    radius: 0.072,
    length: 1.92,
    noseLen: 0.42,
    xCruciform: true,
  },
};

function createSweptDeltaFinGeo(chordFront: number, chordRear: number, span: number, thick: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(chordFront, 0);
  shape.lineTo(chordFront - chordRear * 0.22, span);
  shape.lineTo(chordFront * 0.52, span);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thick,
    bevelEnabled: false,
  });
  geo.center();
  return geo;
}

export function createPlaneMatchedMissile(planeId?: string, scale = 1.0): THREE.Group {
  const spec: PlaneMissileStyleSpec =
    (planeId && PLANE_MISSILE_STYLES[planeId]) || PLANE_MISSILE_STYLES.buran_9;

  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: spec.bodyHex,
    metalness: spec.metalness,
    roughness: spec.roughness,
  });

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(spec.radius, spec.radius * 0.96, spec.length, spec.radialSegs),
    bodyMat
  );
  body.rotation.x = Math.PI / 2;
  if (spec.stealthChined) {
    body.scale.set(1.14, 1.0, 0.88);
  }
  g.add(body);

  // Nose radome / faceted warhead cone
  const noseMat = new THREE.MeshStandardMaterial({
    color: spec.noseHex,
    metalness: Math.min(0.92, spec.metalness + 0.08),
    roughness: Math.max(0.16, spec.roughness - 0.08),
  });
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(spec.radius, spec.noseLen, spec.radialSegs),
    noseMat
  );
  nose.rotation.x = -Math.PI / 2;
  if (spec.stealthChined) {
    nose.scale.set(1.14, 1.0, 0.88);
  }
  nose.position.z = -(spec.length * 0.5 + spec.noseLen * 0.5);
  g.add(nose);

  // Optional glowing seeker dome tip on stealth hyper-missiles (e.g. Falcon Gold)
  if (spec.goldGlowTip) {
    const tip = new THREE.Mesh(
      new THREE.OctahedronGeometry(spec.radius * 0.34, 0),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    tip.position.z = -(spec.length * 0.5 + spec.noseLen + 0.02);
    g.add(tip);
  }

  // Dual tactical warhead / motor collars
  const bandMat = new THREE.MeshStandardMaterial({
    color: spec.bandHex,
    metalness: 0.72,
    roughness: 0.24,
  });
  const band2Mat = new THREE.MeshStandardMaterial({
    color: spec.band2Hex,
    metalness: 0.6,
    roughness: 0.3,
  });

  const band1 = new THREE.Mesh(
    new THREE.CylinderGeometry(spec.radius * 1.045, spec.radius * 1.045, 0.13, spec.radialSegs),
    bandMat
  );
  band1.rotation.x = Math.PI / 2;
  band1.position.z = -spec.length * 0.34;
  if (spec.stealthChined) band1.scale.set(1.14, 1.0, 0.88);
  g.add(band1);

  const band2 = new THREE.Mesh(
    new THREE.CylinderGeometry(spec.radius * 1.04, spec.radius * 1.04, 0.09, spec.radialSegs),
    band2Mat
  );
  band2.rotation.x = Math.PI / 2;
  band2.position.z = -spec.length * 0.12;
  if (spec.stealthChined) band2.scale.set(1.14, 1.0, 0.88);
  g.add(band2);

  // Sculpted swept delta rear & forward aero fins
  const finMat = new THREE.MeshStandardMaterial({
    color: spec.finHex,
    metalness: 0.72,
    roughness: 0.28,
  });
  const trimMat = spec.finTrimHex
    ? new THREE.MeshStandardMaterial({
        color: spec.finTrimHex,
        metalness: 0.82,
        roughness: 0.22,
      })
    : finMat;

  // Glowing plasma energy collar / warhead rings customized per ship silhouette
  const plasmaGlowMat = spec.plasmaHex
    ? new THREE.MeshBasicMaterial({ color: spec.plasmaHex, toneMapped: false })
    : null;

  const finCluster = new THREE.Group();
  const isStubby = spec.finStyle === 'stubby_pod' || spec.finStyle === 'proton_pod' || spec.finStyle === 'heavy_pod';
  const isLongStrake = spec.finStyle === 'needle_strake' || spec.finStyle === 'diamond_blade' || spec.finStyle === 'stealth_rail';
  const rearFinGeo = isStubby
    ? createSweptDeltaFinGeo(0.28, 0.2, 0.14, 0.022)
    : isLongStrake
    ? createSweptDeltaFinGeo(0.46, 0.14, 0.15, 0.015)
    : createSweptDeltaFinGeo(0.32, 0.16, 0.17, 0.016);
  const foreFinGeo = createSweptDeltaFinGeo(0.2, 0.1, 0.11, 0.014);
  const finCount = spec.finStyle === 'heavy_pod' ? 2 : spec.finStyle === 'orbital_dart' ? 3 : 4;

  for (let i = 0; i < finCount; i++) {
    const angle = (i * Math.PI * 2) / finCount + (spec.finStyle === 'heavy_pod' ? Math.PI / 2 : 0);
    const arm = new THREE.Group();
    arm.rotation.z = angle;

    const rFin = new THREE.Mesh(rearFinGeo, finMat);
    rFin.rotation.y = Math.PI / 2;
    rFin.position.set(0, spec.radius * 0.92 + (isStubby ? 0.06 : 0.08), spec.length * 0.36);
    arm.add(rFin);

    if (spec.finTrimHex) {
      const tipStrip = new THREE.Mesh(
        new THREE.BoxGeometry(0.019, 0.024, isLongStrake ? 0.24 : 0.16),
        plasmaGlowMat && (spec.finStyle === 'stealth_rail' || spec.finStyle === 'spear_blade') ? plasmaGlowMat : trimMat
      );
      tipStrip.position.set(0, spec.radius * 0.92 + (isStubby ? 0.13 : 0.165), spec.length * 0.38);
      arm.add(tipStrip);
    }

    if (spec.finStyle !== 'orbital_dart') {
      const fFin = new THREE.Mesh(foreFinGeo, trimMat);
      fFin.rotation.y = Math.PI / 2;
      if (spec.finStyle === 'stealth_forward') {
        fFin.scale.z = -1;
      }
      fFin.position.set(0, spec.radius * 0.92 + 0.048, -spec.length * 0.26);
      arm.add(fFin);
    }

    finCluster.add(arm);
  }
  if (spec.xCruciform) {
    finCluster.rotation.z = Math.PI / 4;
  }
  g.add(finCluster);

  // Bespoke silhouette hardware: accelerator ring on #4, glowing ion rail on #1/#3/#6/#7
  if (plasmaGlowMat) {
    const glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(spec.radius * 1.03, spec.radius * 0.1, 8, 16),
      plasmaGlowMat
    );
    glowRing.position.z = spec.finStyle === 'proton_pod' ? -spec.length * 0.42 : spec.length * 0.16;
    g.add(glowRing);
  }

  // Recessed metallic rocket motor nozzle at rear
  const nozzleRing = new THREE.Mesh(
    new THREE.CylinderGeometry(spec.radius * 0.72, spec.radius * 0.92, 0.12, spec.radialSegs),
    new THREE.MeshStandardMaterial({ color: 0x222731, metalness: 0.85, roughness: 0.3 })
  );
  nozzleRing.rotation.x = Math.PI / 2;
  nozzleRing.position.z = spec.length * 0.5 + 0.05;
  g.add(nozzleRing);

  const nozzleCore = new THREE.Mesh(
    new THREE.CircleGeometry(spec.radius * 0.58, 10),
    new THREE.MeshBasicMaterial({
      color: spec.plasmaHex ?? (spec.goldGlowTip ? 0xfbbf24 : 0xf97316),
      side: THREE.DoubleSide,
    })
  );
  nozzleCore.position.z = spec.length * 0.5 + 0.112;
  g.add(nozzleCore);

  if (scale !== 1.0) {
    g.scale.setScalar(scale);
  }
  return g;
}

export function createTacticalMissile(finHex = 0x334155): THREE.Group {
  if (finHex === 0xd4b26a) {
    return createPlaneMatchedMissile('sokol_x_gold');
  }
  if (finHex === 0xdc2626) {
    return createPlaneMatchedMissile('buran_9');
  }
  return createPlaneMatchedMissile('typhoon_s');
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
    // Sleek rounded-oval flattened stealth nozzle shroud (NO square BoxGeometry blocks!)
    const shroud = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.98, radius * 1.14, 0.86, 16),
      titaniumMat
    );
    shroud.rotation.x = Math.PI / 2;
    shroud.scale.set(1.48, 0.72, 1.0);
    g.add(shroud);

    // Chamfered outer titanium stealth rim forming smooth rounded exhaust edges
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.94, radius * 0.14, 10, 20),
      titaniumMat
    );
    rim.scale.set(1.44, 0.68, 0.88);
    rim.position.z = 0.41;
    g.add(rim);

    // Recessed pitch-black internal nozzle cavity ("дырка") so flame visibly emerges from inside!
    const innerCavity = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.86, radius * 0.90, 0.72, 16),
      darkNozzleMat
    );
    innerCavity.rotation.x = Math.PI / 2;
    innerCavity.scale.set(1.38, 0.62, 1.0);
    innerCavity.position.z = 0.14;
    g.add(innerCavity);

    const deepHoleMat = new THREE.MeshStandardMaterial({
      color: 0x05070b,
      roughness: 0.96,
      metalness: 0.1,
    });
    const holeBacking = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.82, 16), deepHoleMat);
    holeBacking.scale.set(1.35, 0.60, 1.0);
    holeBacking.position.z = 0.28;
    g.add(holeBacking);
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

  // Individually segmented convergent nozzle petals. A single indexed mesh keeps
  // the mechanical iris detail readable without multiplying draw calls per petal.
  const petalPositions: number[] = [];
  const petalSegments = 12;
  const petalHalfAngle = (Math.PI * 2 / petalSegments) * 0.37;
  const petalZ0 = 0.22;
  const petalZ1 = 0.66;
  const petalR0 = radius * 0.88;
  const petalR1 = radius * 1.025;
  for (let i = 0; i < petalSegments; i++) {
    const center = (i / petalSegments) * Math.PI * 2;
    const a0 = center - petalHalfAngle;
    const a1 = center + petalHalfAngle;
    const outerR0 = petalR0 + radius * 0.055;
    const outerR1 = petalR1 + radius * 0.055;
    const v0 = [Math.cos(a0) * outerR0, Math.sin(a0) * outerR0, petalZ0];
    const v1 = [Math.cos(a1) * outerR0, Math.sin(a1) * outerR0, petalZ0];
    const v2 = [Math.cos(a1) * outerR1, Math.sin(a1) * outerR1, petalZ1];
    const v3 = [Math.cos(a0) * outerR1, Math.sin(a0) * outerR1, petalZ1];
    petalPositions.push(...v0, ...v1, ...v2, ...v0, ...v2, ...v3);
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.Float32BufferAttribute(petalPositions, 3));
  petalGeo.computeVertexNormals();
  const petalMat = new THREE.MeshStandardMaterial({
    color: 0x89939f,
    metalness: 0.88,
    roughness: 0.3,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  const petalSleeve = new THREE.Mesh(petalGeo, petalMat);
  if (flatStealth) petalSleeve.scale.set(1.42, 0.62, 1.0);
  g.add(petalSleeve);

  // Retaining band at the nozzle exit gives the petals a crisp machined edge.
  const petalRetainer = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 1.015, radius * 0.045, 6, 24),
    titaniumMat
  );
  if (flatStealth) petalRetainer.scale.set(1.42, 0.62, 1.0);
  petalRetainer.position.z = petalZ1;
  g.add(petalRetainer);

  const flameMat = new THREE.MeshBasicMaterial({
    color: flameColorHex,
    transparent: true,
    opacity: 0.82,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const midFlameMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(flameColorHex).lerp(new THREE.Color(0xffbd72), 0.18),
    transparent: true,
    opacity: 0.62,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  // Keep the hottest part tinted by the engine's own plasma instead of clipping to pure white.
  const coreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(flameColorHex).lerp(new THREE.Color(0xffa64d), 0.12),
    transparent: true,
    opacity: 0.68,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });
  const shockMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(flameColorHex).lerp(new THREE.Color(0xc9d9e8), 0.2),
    transparent: true,
    opacity: 0.3,
    blending: THREE.NormalBlending,
    depthWrite: false,
  });

  // Outer volumetric afterburner plume group driven as a single animated unit
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(radius * (flatStealth ? 0.64 : 0.76), 3.15, 16),
    flameMat
  );
  flame.rotation.x = Math.PI / 2;
  if (flatStealth) flame.scale.set(1.34, 0.56, 1.0);
  flame.position.z = flatStealth ? 1.98 : 2.22;

  // Inner hot plasma cone nested directly inside flame mesh so it pulses in sync
  const midCone = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.52, 2.15, 14),
    midFlameMat
  );
  midCone.position.y = 0.25;
  flame.add(midCone);

  const core = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.34, 1.35, 12),
    coreMat
  );
  core.position.y = 0.68;
  flame.add(core);

  // Crisp Mach shock diamonds spaced along the supersonic exhaust core
  const diamondGeo = new THREE.OctahedronGeometry(radius * 0.21, 0);
  for (let d = 0; d < 3; d++) {
    const diamond = new THREE.Mesh(diamondGeo, shockMat);
    const shrink = 1 - d * 0.22;
    diamond.scale.set(shrink * 0.9, shrink * 1.45, shrink * 0.9);
    diamond.position.y = 0.62 - d * 0.62;
    flame.add(diamond);
  }
  g.add(flame);

  // Subtle internal glowing burner liner recessed inside the nozzle cavity
  const throatGlow = new THREE.Mesh(
    new THREE.CircleGeometry(radius * (flatStealth ? 0.66 : 0.76), 16),
    new THREE.MeshBasicMaterial({
      color: flameColorHex,
      transparent: true,
      opacity: flatStealth ? 0.78 : 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  if (flatStealth) throatGlow.scale.set(1.24, 0.50, 1.0);
  throatGlow.position.z = flatStealth ? 0.35 : 0.72;
  g.add(throatGlow);

  return { group: g, flame };
}

export type StarshipExhaustStyle =
  | 'clean_flame'
  | 'recessed_bore'
  | 'narrow_slit'
  | 'slight_lip';

/**
 * Emits a bold, cohesive, full-bodied realistic supersonic plasma jet plume directly
 * from a starship's own 3D engine opening (ZERO chunky floating external turbine rings).
 * Supports flush recessed dark bores, ultra-narrow stealth slits with wake trail (#5),
 * and subtle proud lips (#9).
 */
export function createRecessedStarshipExhaust(
  x: number,
  y: number,
  z: number,
  radius: number,
  flameColorHex: number,
  style: StarshipExhaustStyle = 'clean_flame',
  wakeTrail = false
): { group: THREE.Group; flame: THREE.Mesh } {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const isSlit = style === 'narrow_slit';
  const isProud = style === 'slight_lip';
  const hasBore = style !== 'clean_flame' && !isSlit;
  const sx = isProud ? 1.24 : 1.0;
  const sy = isProud ? 0.78 : 1.0;

  const rimZ = isProud ? 0.16 : 0.0;

  const innerColor = new THREE.Color(flameColorHex);
  const hotCoreColor = innerColor.clone().lerp(new THREE.Color(0xffffff), 0.48);

  const glowTex = getNozzleGlowTexture();

  // TRUE RECTANGULAR 2D THRUST-VECTORING VOLUMETRIC PLASMA PLUME (Ship #5 rectangular slit nozzle)
  if (isSlit) {
    const slotW = radius * 2.85;
    const slotH = radius * 0.54;
    const plumeLen = wakeTrail ? 4.6 : 3.6;

    // Soft glowing throat band nestled inside the rectangular stealth nozzle
    const rectThroat = new THREE.Mesh(
      new THREE.PlaneGeometry(slotW * 1.15, slotH * 1.55),
      new THREE.MeshBasicMaterial({
        map: glowTex ?? undefined,
        color: hotCoreColor,
        transparent: true,
        opacity: 0.68,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    rectThroat.position.z = -0.02;
    g.add(rectThroat);

    const flame = buildPlasmaPlume(
      radius * 0.56,
      plumeLen,
      flameColorHex,
      2.65,
      0.66,
      wakeTrail
    );
    flame.position.z = -0.02;
    g.add(flame);
    return { group: g, flame };
  }

  // Recessed dark cavity ("дырка вглубь") ONLY where the model's rear face needs an opening
  if (hasBore) {
    const boreWallMat = new THREE.MeshStandardMaterial({
      color: 0x05070c,
      metalness: 0.35,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    const boreDepth = 0.52;
    const boreWall = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.94, radius * 0.72, boreDepth, 20, 1, true),
      boreWallMat
    );
    boreWall.rotation.x = Math.PI / 2;
    boreWall.scale.set(sx, 1.0, sy);
    boreWall.position.z = rimZ - boreDepth * 0.5;
    g.add(boreWall);

    const cavityBack = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.72, 20), boreWallMat);
    cavityBack.scale.set(sx, sy, 1.0);
    cavityBack.position.z = rimZ - boreDepth + 0.02;
    g.add(cavityBack);

    if (isProud) {
      const lipMat = new THREE.MeshStandardMaterial({
        color: 0x1e2532,
        metalness: 0.86,
        roughness: 0.26,
      });
      const lip = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.96, radius * 1.06, 0.26, 20, 1, true),
        lipMat
      );
      lip.rotation.x = Math.PI / 2;
      lip.scale.set(sx, 1.0, sy);
      lip.position.z = 0.04;
      g.add(lip);
    }
  }

  // Soft internal burner core glow recessed cleanly inside the engine exit (no rim clipping)
  const throatGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 1.95, radius * 1.95),
    new THREE.MeshBasicMaterial({
      map: glowTex ?? undefined,
      color: flameColorHex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
  );
  throatGlow.scale.set(sx, sy, 1.0);
  throatGlow.position.z = rimZ - 0.06;
  g.add(throatGlow);

  // Cohesive soft volumetric GLSL plasma plume aligned directly along +Z out of the nozzle lip
  const plumeLen = wakeTrail ? 4.8 : 3.75;
  const flame = buildPlasmaPlume(
    radius * 0.92,
    plumeLen,
    flameColorHex,
    sx,
    sy,
    wakeTrail
  );
  flame.position.z = rimZ - 0.02;

  g.add(flame);
  return { group: g, flame };
}

const PLASMA_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vAxisView;

  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vNormalView = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPosition.xyz);
    vAxisView = normalize((modelViewMatrix * vec4(0.0, 0.0, 1.0, 0.0)).xyz);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const PLASMA_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uColor;
  uniform vec3 uCoreColor;
  uniform float uEdgePow;
  uniform float uOpacityScale;
  uniform float uShockStrength;

  varying vec2 vUv;
  varying vec3 vNormalView;
  varying vec3 vViewDir;
  varying vec3 vAxisView;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float amp = 0.52;
    for (int i = 0; i < 3; i++) {
      v += amp * valueNoise(p);
      p = p * 2.07 + vec2(17.1, 31.7);
      amp *= 0.48;
    }
    return v;
  }

  void main() {
    float t = clamp(vUv.y, 0.0, 1.0);

    vec3 nView = normalize(vNormalView);
    vec3 vDir = normalize(vViewDir);
    float ndv = abs(dot(nView, vDir));

    // Side-view soft Fresnel eliminates harsh cone silhouettes;
    // when looking down the exhaust axis from behind, softly relax the falloff exponent
    // so the interior stays visible while the outer edge ALWAYS fades smoothly to 0.0 (zero contour!).
    float axisAlign = abs(dot(vDir, normalize(vAxisView)));
    float rearFactor = pow(axisAlign, 1.5);
    float edgePow = mix(uEdgePow, max(0.85, uEdgePow * 0.55), rearFactor);
    float edge = pow(ndv, edgePow);

    // Seamless cylindrical noise flowing rapidly downstream along the exhaust axis
    float ang = vUv.x * 6.2831853;
    vec2 flowUv1 = vec2(cos(ang) * 1.45 + sin(ang) * 0.45, t * 4.4 - uTime * 9.5);
    vec2 flowUv2 = vec2(sin(ang) * 2.2 - cos(ang) * 0.85, t * 8.8 - uTime * 15.0);
    float turb = fbm(flowUv1) * 0.65 + fbm(flowUv2) * 0.35;

    // Smooth ignition out of the nozzle collar + feathery wispy dissolution toward the tail
    float enter = smoothstep(0.0, 0.11, t);
    float tailDissolve = pow(max(0.0, 1.0 - t), 1.85);
    float wispCut = smoothstep(0.08 + t * 0.52, 0.9, turb + (1.0 - t) * 0.58);
    float axial = enter * tailDissolve * mix(0.62, 1.15, wispCut);

    // Soft standing supersonic Mach shock diamonds pulsing inside the nozzle core
    float shockWave = pow(0.5 + 0.5 * cos(t * 20.0 - uTime * 2.1), 3.6);
    float shock = shockWave * pow(max(0.0, 1.0 - t), 2.2) * uShockStrength;

    // Natural temperature gradient: bright tinted core -> rich engine plasma -> translucent wisp tail
    float coreMix = pow(max(0.0, 1.0 - t), 3.1) * pow(ndv, mix(1.6, 0.95, rearFactor));
    vec3 tailTint = uColor * vec3(0.42, 0.58, 1.12);
    vec3 col = mix(tailTint, uColor, smoothstep(0.0, 0.65, 1.0 - t));
    col = mix(col, uCoreColor, clamp(coreMix * 0.82 + shock * 0.65, 0.0, 1.0));

    float pulse = 0.94 + 0.06 * sin(uTime * 26.0 + turb * 2.8);
    float alpha = clamp((axial * edge + shock * edge * 0.36) * uOpacityScale * uIntensity * pulse, 0.0, 0.9);
    if (alpha < 0.004) discard;

    gl_FragColor = vec4(col * (0.9 + shock * 0.45 + coreMix * 0.28), alpha);
  }
`;

function createPlumeLatheGeometry(radius: number, length: number, radialSegs = 28): THREE.BufferGeometry {
  const steps = 18;
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    // Slight supersonic expansion right after nozzle lip, then smooth rounded teardrop taper
    const swell = Math.sin(Math.min(1, t * 4.2) * Math.PI * 0.5) * 0.14 * (1 - t);
    const taper = Math.pow(1 - t, 0.62);
    const r = Math.max(0.018 * radius, radius * (0.86 * taper + swell));
    const z = -length * 0.05 + t * length * 1.18;
    pts.push(new THREE.Vector2(r, z));
  }
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  geo.rotateX(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

let cachedNozzleGlowTex: THREE.CanvasTexture | null = null;
function getNozzleGlowTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedNozzleGlowTex) return cachedNozzleGlowTex;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.26, 'rgba(255, 255, 255, 0.58)');
    grad.addColorStop(0.6, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  cachedNozzleGlowTex = new THREE.CanvasTexture(canvas);
  cachedNozzleGlowTex.colorSpace = THREE.SRGBColorSpace;
  return cachedNozzleGlowTex;
}

export function buildPlasmaPlume(
  radius: number,
  length: number,
  flameHex: number,
  scaleX = 1,
  scaleY = 1,
  wakeTrail = false
): THREE.Mesh {
  const baseColor = new THREE.Color(flameHex);
  const coreColor = baseColor.clone().lerp(new THREE.Color(0xffffff), 0.72);
  const uniformsList: Array<Record<string, THREE.IUniform>> = [];

  const outerMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.9 },
      uColor: { value: baseColor.clone() },
      uCoreColor: { value: coreColor.clone() },
      uEdgePow: { value: 2.0 },
      uOpacityScale: { value: 0.8 },
      uShockStrength: { value: 0.52 },
    },
    vertexShader: PLASMA_VERTEX_SHADER,
    fragmentShader: PLASMA_FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
    toneMapped: false,
  });
  uniformsList.push(outerMat.uniforms);

  const outerGeo = createPlumeLatheGeometry(radius * 1.02, length * 1.1, 28);
  const flame = new THREE.Mesh(outerGeo, outerMat);
  flame.scale.set(scaleX, scaleY, 1);
  flame.renderOrder = 12;

  // Soft wide outer atmospheric halo sheath so edges dissolve gently into space
  const haloMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.9 },
      uColor: { value: baseColor.clone() },
      uCoreColor: { value: baseColor.clone().lerp(new THREE.Color(0xe0f2fe), 0.3) },
      uEdgePow: { value: 2.8 },
      uOpacityScale: { value: 0.42 },
      uShockStrength: { value: 0.14 },
    },
    vertexShader: PLASMA_VERTEX_SHADER,
    fragmentShader: PLASMA_FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
    toneMapped: false,
  });
  uniformsList.push(haloMat.uniforms);
  const haloGeo = createPlumeLatheGeometry(radius * 1.48, length * 1.28, 24);
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.renderOrder = 11;
  flame.add(haloMesh);

  // Hot incandescent inner ion core with soft standing Mach shock diamonds
  const innerMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0.9 },
      uColor: { value: baseColor.clone().lerp(new THREE.Color(0xffffff), 0.28) },
      uCoreColor: { value: new THREE.Color(0xffffff) },
      uEdgePow: { value: 2.4 },
      uOpacityScale: { value: 0.85 },
      uShockStrength: { value: 0.88 },
    },
    vertexShader: PLASMA_VERTEX_SHADER,
    fragmentShader: PLASMA_FRAGMENT_SHADER,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.FrontSide,
    toneMapped: false,
  });
  uniformsList.push(innerMat.uniforms);
  const innerGeo = createPlumeLatheGeometry(radius * 0.56, length * 0.64, 22);
  const innerFlame = new THREE.Mesh(innerGeo, innerMat);
  innerFlame.renderOrder = 13;
  flame.add(innerFlame);

  // Optional long feathery slipstream wake trail (for Ship #5)
  if (wakeTrail) {
    const wakeMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.9 },
        uColor: { value: baseColor.clone() },
        uCoreColor: { value: baseColor.clone().lerp(new THREE.Color(0xffffff), 0.2) },
        uEdgePow: { value: 3.1 },
        uOpacityScale: { value: 0.28 },
        uShockStrength: { value: 0.08 },
      },
      vertexShader: PLASMA_VERTEX_SHADER,
      fragmentShader: PLASMA_FRAGMENT_SHADER,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
      toneMapped: false,
    });
    uniformsList.push(wakeMat.uniforms);
    const wakeGeo = createPlumeLatheGeometry(radius * 0.88, length * 1.95, 22);
    const wakeMesh = new THREE.Mesh(wakeGeo, wakeMat);
    wakeMesh.renderOrder = 10;
    flame.add(wakeMesh);
  }

  // Soft radial nozzle-lip flare anchoring the plasma stream into the recessed turbine cavity
  const nozzleTex = getNozzleGlowTexture();
  if (nozzleTex) {
    const flare = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2.55, radius * 2.55),
      new THREE.MeshBasicMaterial({
        map: nozzleTex,
        color: baseColor.clone().lerp(new THREE.Color(0xffffff), 0.42),
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      })
    );
    flare.position.z = length * 0.01;
    flare.renderOrder = 14;
    flame.add(flare);
  }

  flame.userData.baseScaleX = scaleX;
  flame.userData.baseScaleY = scaleY;
  flame.userData.plasmaUniforms = uniformsList;
  return flame;
}

/**
 * Compact hinged trailing-edge control surface shared by prop and jet aircraft.
 * The pivot sits on the leading hinge line; local +Z points toward the trailing edge.
 */
export function createAileronPivot(
  width: number,
  chord: number,
  surfaceMaterial: THREE.Material
): THREE.Group {
  const pivot = new THREE.Group();
  const shape = new THREE.Shape();
  shape.moveTo(-width * 0.5, 0);
  shape.lineTo(width * 0.5, 0);
  shape.lineTo(width * 0.41, chord);
  shape.lineTo(-width * 0.41, chord);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  geometry.rotateX(Math.PI / 2);
  pivot.add(new THREE.Mesh(geometry, surfaceMaterial));

  const hingeMaterial = new THREE.MeshStandardMaterial({
    color: 0x202832,
    metalness: 0.72,
    roughness: 0.42,
  });
  const hingeLine = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.94, 0.018, 0.026),
    hingeMaterial
  );
  hingeLine.position.set(0, 0.018, 0.028);
  pivot.add(hingeLine);
  return pivot;
}

export interface SculptedPilotOptions {
  style: 'vintage' | 'vintage_bearded' | 'modern_mask';
  scale?: number;
  seatColor?: number;
  helmetColor?: number;
}

/**
 * Reusable sculpted cockpit pilot + rounded cushioned headrest seat.
 * Built facing -Z (aircraft nose direction). Origin sits at shoulder/chest base.
 */
export function createSculptedPilot(opts: SculptedPilotOptions): THREE.Group {
  const g = new THREE.Group();
  const s = opts.scale ?? 1.0;
  g.scale.setScalar(s);

  const skinMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.68, metalness: 0.04 });
  const darkSeatMat = new THREE.MeshStandardMaterial({
    color: opts.seatColor ?? 0x262930,
    roughness: 0.74,
    metalness: 0.18,
  });

  // Rounded cushioned seat backrest + twin ejection-seat shoulder bolsters
  const backrest = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.115, 0.17, 6, 12),
    darkSeatMat
  );
  backrest.scale.set(1.05, 1.0, 0.48);
  backrest.position.set(0, 0.08, 0.155);
  backrest.rotation.x = -0.14;
  g.add(backrest);

  if (opts.style === 'vintage' || opts.style === 'vintage_bearded') {
    const jacketColor = opts.style === 'vintage_bearded' ? 0x3b4730 : 0x5c3a21;
    const jacketMat = new THREE.MeshStandardMaterial({ color: jacketColor, roughness: 0.8 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x4b2e1d, roughness: 0.62, metalness: 0.08 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc99c4c, roughness: 0.32, metalness: 0.82 });
    const lensMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.12,
      metalness: 0.85,
      emissive: 0x0f172a,
      emissiveIntensity: 0.25,
    });

    // Shoulders & aviator collar
    const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.12, 6, 10), jacketMat);
    shoulders.rotation.z = Math.PI / 2;
    shoulders.position.set(0, -0.02, 0.01);
    g.add(shoulders);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.024, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xf1ece3, roughness: 0.86 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 0.055, 0.0);
    g.add(collar);

    // Classic billowing white aviator scarf trailing slightly aft
    if (opts.style === 'vintage') {
      const scarf = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.022, 0.12, 4, 8),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.88 })
      );
      scarf.rotation.x = 1.25;
      scarf.position.set(0.06, 0.045, 0.08);
      g.add(scarf);
    }

    // Head + leather aviator earflap cap
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.092, 14, 12), skinMat);
    head.scale.set(0.95, 1.04, 1.02);
    head.position.set(0, 0.145, -0.01);
    g.add(head);

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.099, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      leatherMat
    );
    cap.position.set(0, 0.155, -0.004);
    cap.rotation.x = -0.18;
    g.add(cap);

    // Earflaps on both cheeks
    for (const side of [-1, 1]) {
      const flap = new THREE.Mesh(new THREE.CapsuleGeometry(0.024, 0.058, 5, 8), leatherMat);
      flap.scale.set(0.62, 1.0, 1.25);
      flap.position.set(side * 0.092, 0.115, 0.008);
      flap.rotation.z = side * 0.12;
      g.add(flap);
    }

    // Brass-rimmed vintage aviator goggles
    for (const side of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 14), brassMat);
      rim.position.set(side * 0.036, 0.162, -0.092);
      g.add(rim);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.025, 12), lensMat);
      lens.position.set(side * 0.036, 0.162, -0.096);
      lens.rotation.y = Math.PI;
      g.add(lens);
    }

    // Full sculpted military beard for Corsair pilot
    if (opts.style === 'vintage_bearded') {
      const beardMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.92 });
      const beard = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), beardMat);
      beard.scale.set(1.02, 0.95, 0.85);
      beard.position.set(0, 0.096, -0.055);
      g.add(beard);
      const mustache = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.055, 4, 8), beardMat);
      mustache.rotation.z = Math.PI / 2;
      mustache.position.set(0, 0.122, -0.094);
      g.add(mustache);
    }

    // Classic WWII reflector gunsight ring & tinted glass ahead of pilot
    const sightBase = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.04, 10), darkSeatMat);
    sightBase.position.set(0, 0.095, -0.22);
    g.add(sightBase);
    const sightGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.052, 0.006),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.42,
        side: THREE.DoubleSide,
      })
    );
    sightGlass.position.set(0, 0.145, -0.21);
    sightGlass.rotation.x = 0.45;
    g.add(sightGlass);
  } else {
    // Modern supersonic jet fighter pilot: flight suit, high-gloss helmet, dark visor, oxygen mask + ejection seat & HUD
    const suitMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72 });
    const helmetMat = new THREE.MeshStandardMaterial({
      color: opts.helmetColor ?? 0xe2e8f0,
      roughness: 0.24,
      metalness: 0.42,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x0b1220,
      roughness: 0.08,
      metalness: 0.94,
      emissive: 0x1e3a8a,
      emissiveIntensity: 0.18,
    });
    const maskMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.52, metalness: 0.25 });
    const ejectLoopMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      roughness: 0.35,
      emissive: 0x713f12,
      emissiveIntensity: 0.22,
    });

    // Twin ejection-seat headrest grab loops & side drogue chutes
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.11, 0.08), darkSeatMat);
      ear.position.set(side * 0.115, 0.19, 0.145);
      g.add(ear);
      const pullLoop = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 6, 12), ejectLoopMat);
      pullLoop.position.set(side * 0.044, 0.265, 0.13);
      pullLoop.rotation.x = 0.22;
      g.add(pullLoop);
    }

    // Flight suit shoulders & harness straps
    const shoulders = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.13, 6, 10), suitMat);
    shoulders.rotation.z = Math.PI / 2;
    shoulders.position.set(0, -0.02, 0.015);
    g.add(shoulders);

    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.025), darkSeatMat);
      strap.position.set(side * 0.052, 0.015, -0.068);
      strap.rotation.x = -0.35;
      g.add(strap);
    }

    // Modern flight helmet shell
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.112, 16, 12), helmetMat);
    helmet.scale.set(0.96, 1.0, 1.08);
    helmet.position.set(0, 0.145, -0.005);
    g.add(helmet);

    // Swept dark tinted visor wrapping the front
    const visor = new THREE.Mesh(
      new THREE.SphereGeometry(0.106, 14, 10, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.26, Math.PI * 0.28),
      visorMat
    );
    visor.rotation.y = Math.PI;
    visor.position.set(0, 0.15, -0.025);
    g.add(visor);

    // Molded oxygen mask covering lower face + curved breather hose
    const mask = new THREE.Mesh(new THREE.ConeGeometry(0.054, 0.088, 10), maskMat);
    mask.rotation.x = -Math.PI * 0.48;
    mask.scale.set(1.05, 1.0, 0.85);
    mask.position.set(0, 0.095, -0.105);
    g.add(mask);

    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.075, -0.132),
      new THREE.Vector3(0.042, 0.028, -0.122),
      new THREE.Vector3(0.06, -0.035, -0.065),
    ]);
    const hose = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 10, 0.012, 8, false), maskMat);
    g.add(hose);

    // Angled holographic green-cyan HUD combiner glass + projector shroud inside cockpit!
    const hudMount = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.09), darkSeatMat);
    hudMount.position.set(0, 0.065, -0.245);
    g.add(hudMount);
    const hudGlass = new THREE.Mesh(
      new THREE.BoxGeometry(0.125, 0.095, 0.008),
      new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
      })
    );
    hudGlass.position.set(0, 0.132, -0.242);
    hudGlass.rotation.x = 0.56;
    g.add(hudGlass);
  }

  return g;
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

