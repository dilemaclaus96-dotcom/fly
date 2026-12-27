import * as THREE from 'three';
import type { AircraftRig } from '../../aircraftBuilder';
import type { PlaneDef } from '../../airCatalog';
import {
  createPlaneMatchedMissile,
  makeDefaultCockpitFrame,
} from '../aircraftGeoUtils';

export interface PanelTexPack {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

const panelTexCache = new Map<string, PanelTexPack>();

function hexCss(hex: number, alpha = 1): string {
  const r = (hex >> 16) & 255;
  const g = (hex >> 8) & 255;
  const b = hex & 255;
  return alpha < 1 ? `rgba(${r},${g},${b},${alpha})` : `rgb(${r},${g},${b})`;
}

/**
 * Generates razor-sharp vector-drawn 512x512 aerospace hull panel maps with recessed
 * seams, micro-rivets, subtle alloy tone shifts, and optional racing/tactical stripes.
 * Returns null in headless Node test environments where DOM canvas is unavailable.
 */
export function getAerospacePanelPack(
  baseHex: number,
  seamDark = 0.28,
  gridStep = 64,
  isStealth = false
): PanelTexPack | null {
  if (typeof document === 'undefined') return null;
  const key = `${baseHex}_${seamDark}_${gridStep}_${isStealth ? 1 : 0}`;
  const cached = panelTexCache.get(key);
  if (cached) return cached;

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const bc = document.createElement('canvas');
  bc.width = size;
  bc.height = size;
  const bctx = bc.getContext('2d');
  if (!ctx || !bctx) return null;

  const r = (baseHex >> 16) & 255;
  const g = (baseHex >> 8) & 255;
  const b = baseHex & 255;

  // Smooth brushed metallic base gradient
  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, `rgb(${Math.min(255, Math.round(r * 1.08))},${Math.min(255, Math.round(g * 1.08))},${Math.min(255, Math.round(b * 1.08))})`);
  grad.addColorStop(0.5, hexCss(baseHex));
  grad.addColorStop(1, `rgb(${Math.round(r * 0.9)},${Math.round(g * 0.9)},${Math.round(b * 0.9)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bctx.fillStyle = '#828282';
  bctx.fillRect(0, 0, size, size);

  // Subtle individual alloy panel shade variation
  for (let y = 0; y < size; y += gridStep) {
    for (let x = 0; x < size; x += gridStep) {
      const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
      const f = h - Math.floor(h);
      const tone = isStealth ? 0.96 + f * 0.06 : 0.95 + f * 0.09;
      ctx.fillStyle = `rgba(${Math.min(255, Math.round(r * tone))},${Math.min(255, Math.round(g * tone))},${Math.min(255, Math.round(b * tone))},0.34)`;
      ctx.fillRect(x + 2, y + 2, gridStep - 4, gridStep - 4);
      const bv = Math.round(124 + f * 12);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + 2, y + 2, gridStep - 4, gridStep - 4);
    }
  }

  // Crisp recessed aerospace panel lines + subtle bright catch-light chamfer
  ctx.strokeStyle = `rgba(6, 10, 16, ${seamDark})`;
  ctx.lineWidth = isStealth ? 1.5 : 1.25;
  bctx.strokeStyle = '#3c3c3c';
  bctx.lineWidth = 1.6;
  for (let p = 0; p <= size; p += gridStep) {
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
    bctx.beginPath(); bctx.moveTo(0, p); bctx.lineTo(size, p); bctx.stroke();
    bctx.beginPath(); bctx.moveTo(p, 0); bctx.lineTo(p, size); bctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 0.9;
  for (let p = 0; p < size; p += gridStep) {
    ctx.beginPath(); ctx.moveTo(0, p + 1.5); ctx.lineTo(size, p + 1.5); ctx.stroke();
  }

  // Flush aerospace rivets on non-stealth craft
  if (!isStealth) {
    ctx.fillStyle = 'rgba(10,14,22,0.34)';
    bctx.fillStyle = '#505050';
    for (let y = 0; y < size; y += gridStep) {
      for (let x = 8; x < size; x += 16) {
        ctx.fillRect(x, y + 4, 2, 2);
        ctx.fillRect(x, y + gridStep - 6, 2, 2);
        bctx.fillRect(x, y + 4, 2, 2);
      }
    }
  }

  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);

  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  const pack = { map, bumpMap };
  panelTexCache.set(key, pack);
  return pack;
}

export function makeHullMat(
  hex: number,
  opts: {
    metalness?: number;
    roughness?: number;
    clearcoat?: number;
    clearcoatRoughness?: number;
    panelStep?: number;
    isStealth?: boolean;
    emissiveHex?: number;
    emissiveIntensity?: number;
  } = {}
): THREE.MeshPhysicalMaterial {
  const pack = getAerospacePanelPack(hex, opts.isStealth ? 0.34 : 0.24, opts.panelStep ?? 64, opts.isStealth);
  return new THREE.MeshPhysicalMaterial({
    color: pack ? 0xffffff : hex,
    map: pack?.map ?? null,
    bumpMap: pack?.bumpMap ?? null,
    bumpScale: 0.018,
    metalness: opts.metalness ?? 0.46,
    roughness: opts.roughness ?? 0.3,
    clearcoat: opts.clearcoat ?? 0.45,
    clearcoatRoughness: opts.clearcoatRoughness ?? 0.16,
    envMapIntensity: 1.55,
    emissive: new THREE.Color(opts.emissiveHex ?? hex),
    emissiveIntensity: opts.emissiveIntensity ?? 0.04,
  });
}

export function makeSolidMat(
  hex: number,
  metalness = 0.55,
  roughness = 0.28,
  clearcoat = 0.38
): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    metalness,
    roughness,
    clearcoat,
    clearcoatRoughness: 0.15,
    envMapIntensity: 1.5,
  });
}

/** Crisp reflective glass canopy material ("эффект зеркал") integrated into real canopy frames */
export function makeMirrorGlassMat(tintHex = 0x070c16, lightSilver = false): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: tintHex,
    metalness: lightSilver ? 0.88 : 0.94,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    envMapIntensity: lightSilver ? 2.4 : 2.2,
    emissive: new THREE.Color(lightSilver ? 0x64748b : 0x0b1930),
    emissiveIntensity: lightSilver ? 0.16 : 0.12,
  });
}

export function makeGlowMat(hex: number, intensity = 1.0): THREE.MeshBasicMaterial {
  const c = new THREE.Color(hex).multiplyScalar(intensity);
  return new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
}

/**
 * Extrudes a 2D polygon defined in (X, Z) planform coords into a crisp beveled horizontal plate
 * lying in the XZ plane with thickness centered on Y=0.
 */
export function makeBeveledPlateXZ(
  ptsXZ: [number, number][],
  thickness: number,
  bevel = 0.04
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(ptsXZ[0][0], -ptsXZ[0][1]);
  for (let i = 1; i < ptsXZ.length; i++) {
    shape.lineTo(ptsXZ[i][0], -ptsXZ[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -thickness * 0.5, 0);
  // Assign clean planar UVs from XZ so aerospace panel textures map crisply
  const pos = geo.attributes.position;
  const uvs = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    uvs[i * 2] = pos.getX(i) * 0.22 + 0.5;
    uvs[i * 2 + 1] = pos.getZ(i) * 0.22 + 0.5;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Extrudes a 2D polygon defined in (Z, Y) side-profile coords into a crisp beveled vertical fin
 * centered on X=0 (Z positive = tail, Y positive = up).
 */
export function makeBeveledFinZY(
  ptsZY: [number, number][],
  thickness: number,
  bevel = 0.025
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(ptsZY[0][0], ptsZY[0][1]);
  for (let i = 1; i < ptsZY.length; i++) {
    shape.lineTo(ptsZY[i][0], ptsZY[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.8,
    bevelSegments: 2,
  });
  geo.rotateY(-Math.PI / 2);
  geo.translate(thickness * 0.5, 0, 0);
  geo.computeVertexNormals();
  return geo;
}

/** Adds both right (+X) and mirrored left (-X) copies of a mesh/group cleanly. */
export function addSymmetricPair(
  parent: THREE.Object3D,
  buildOne: (side: 1 | -1) => THREE.Object3D
): void {
  parent.add(buildOne(1));
  parent.add(buildOne(-1));
}

export type IntegratedThrusterKind =
  | 'round_recessed'
  | 'rect_recessed'
  | 'narrow_slit'
  | 'proud_stealth'
  | 'triple_turbine';

export interface IntegratedThrusterOpts {
  x: number;
  y: number;
  z: number;
  radius: number;
  flameColor: number;
  kind?: IntegratedThrusterKind;
  bezelColor?: number;
  wakeTrail?: boolean;
  plumeLength?: number;
  scaleX?: number;
  scaleY?: number;
}

/**
 * Builds a monolithic recessed deep-bore thruster cavity integrated cleanly into the ship's
 * hull/nacelle + a bold, cohesive, full-bodied realistic plasma jet plume (with optional long wake trail).
 */
export function createIntegratedThruster(opts: IntegratedThrusterOpts): {
  group: THREE.Group;
  flame: THREE.Mesh;
} {
  const {
    x,
    y,
    z,
    radius,
    flameColor,
    kind = 'round_recessed',
    bezelColor = 0x262d38,
    wakeTrail = false,
    plumeLength = wakeTrail ? 4.4 : 3.65,
  } = opts;

  const g = new THREE.Group();
  g.position.set(x, y, z);

  const isRect = kind === 'rect_recessed';
  const isSlit = kind === 'narrow_slit';
  const isProud = kind === 'proud_stealth';
  const isTriple = kind === 'triple_turbine';

  const sx = opts.scaleX ?? (isSlit ? 2.35 : isRect ? 1.15 : isProud ? 1.32 : 1.0);
  const sy = opts.scaleY ?? (isSlit ? 0.24 : isRect ? 0.85 : isProud ? 0.72 : 1.0);

  const bezelMat = makeSolidMat(bezelColor, 0.86, 0.26, 0.25);
  const boreMat = new THREE.MeshStandardMaterial({
    color: 0x05070c,
    metalness: 0.35,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });

  const rimZ = isProud ? 0.22 : isTriple ? 0.32 : 0.02;

  if (isRect) {
    // Crisp beveled rectangular thruster housing + deep recessed dark interior (Ship #1)
    const w = radius * 2.0 * sx;
    const h = radius * 2.0 * sy;
    const depth = 0.56;
    const frameThick = radius * 0.22;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(w + frameThick, frameThick, depth), bezelMat);
    topBar.position.set(0, h * 0.5, -depth * 0.42);
    const botBar = topBar.clone();
    botBar.position.y = -h * 0.5;
    const sideBarL = new THREE.Mesh(new THREE.BoxGeometry(frameThick, h, depth), bezelMat);
    sideBarL.position.set(-w * 0.5, 0, -depth * 0.42);
    const sideBarR = sideBarL.clone();
    sideBarR.position.x = w * 0.5;
    const darkBack = new THREE.Mesh(new THREE.PlaneGeometry(w, h), boreMat);
    darkBack.position.z = -depth * 0.82;
    g.add(topBar, botBar, sideBarL, sideBarR, darkBack);
  } else {
    const segs = isTriple ? 24 : 20;
    const boreDepth = isSlit ? 0.46 : isTriple ? 0.68 : 0.58;

    // Deep hollow dark combustion chamber extending strictly INWARD into the fuselage/nacelle
    const boreWall = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.95, radius * 0.7, boreDepth, segs, 1, true),
      boreMat
    );
    boreWall.rotation.x = Math.PI / 2;
    boreWall.scale.set(sx, 1.0, sy);
    boreWall.position.z = rimZ - boreDepth * 0.5;
    g.add(boreWall);

    const cavityBack = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.7, segs), boreMat);
    cavityBack.scale.set(sx, sy, 1.0);
    cavityBack.position.z = rimZ - boreDepth + 0.02;
    g.add(cavityBack);

    if (isProud || isTriple) {
      // Sculpted chamfered titanium shroud barrel (for #9 slightly proud stealth & #10 heavy turbines)
      const shroudLen = isTriple ? 0.62 : 0.34;
      const shroud = new THREE.Mesh(
        new THREE.CylinderGeometry(radius * 0.98, radius * 1.16, shroudLen, segs, 1, true),
        bezelMat
      );
      shroud.rotation.x = Math.PI / 2;
      shroud.scale.set(sx, 1.0, sy);
      shroud.position.z = rimZ - shroudLen * 0.5;
      g.add(shroud);

      // Machined iris ring & segmented petals on #10 triple turbines
      const lip = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.98, radius * 0.09, 10, segs),
        bezelMat
      );
      lip.scale.set(sx, sy, 1.0);
      lip.position.z = rimZ;
      g.add(lip);

      if (isTriple) {
        const innerRing = new THREE.Mesh(
          new THREE.TorusGeometry(radius * 0.72, radius * 0.06, 8, segs),
          makeGlowMat(flameColor, 1.2)
        );
        innerRing.position.z = rimZ - 0.16;
        g.add(innerRing);
      }
    } else {
      // Flush recessed chamfered dark rim (monolithic, does NOT stick out like a stubby ring)
      const flushRim = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.96, radius * (isSlit ? 0.14 : 0.085), 8, segs),
        bezelMat
      );
      flushRim.scale.set(sx, sy, 0.5);
      flushRim.position.z = rimZ;
      g.add(flushRim);
    }
  }

  // Deep glowing reactor plasma chamber core inside the cavity
  const cFlame = new THREE.Color(flameColor);
  const cCore = cFlame.clone().lerp(new THREE.Color(0xffffff), 0.55);
  const coreDisc = new THREE.Mesh(
    isRect
      ? new THREE.PlaneGeometry(radius * 1.65 * sx, radius * 1.65 * sy)
      : new THREE.CircleGeometry(radius * 0.8, 20),
    new THREE.MeshBasicMaterial({
      color: cCore,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  if (!isRect) coreDisc.scale.set(sx, sy, 1.0);
  coreDisc.position.z = rimZ - 0.18;
  g.add(coreDisc);

  // Bold, cohesive, full-bodied angled supersonic plasma flame plume with rich color (no flat white blowout)
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.96, plumeLength, 18),
    new THREE.MeshBasicMaterial({
      color: flameColor,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  flame.rotation.x = Math.PI / 2;
  flame.scale.set(sx, 1.0, sy);
  flame.position.z = rimZ + plumeLength * 0.5 - 0.14;

  const midCone = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.68, plumeLength * 0.76, 16),
    new THREE.MeshBasicMaterial({
      color: cFlame.clone().lerp(new THREE.Color(0xffffff), 0.18),
      transparent: true,
      opacity: 0.58,
      blending: THREE.NormalBlending,
      depthWrite: false,
    })
  );
  midCone.position.y = plumeLength * 0.12;
  flame.add(midCone);

  const innerNeedle = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.36, plumeLength * 0.48, 14),
    new THREE.MeshBasicMaterial({
      color: cCore,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  innerNeedle.position.y = plumeLength * 0.26;
  flame.add(innerNeedle);

  // Crisp Mach shock diamonds pulsing inside the jet
  const diamondGeo = new THREE.OctahedronGeometry(radius * 0.2, 1);
  const shockMat = new THREE.MeshBasicMaterial({
    color: cCore,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let d = 0; d < 3; d++) {
    const dm = new THREE.Mesh(diamondGeo, shockMat);
    const s = 1 - d * 0.22;
    dm.scale.set(s * 0.85, s * 1.5, s * 0.85);
    dm.position.y = plumeLength * 0.26 - d * (plumeLength * 0.21);
    flame.add(dm);
  }

  // Long luminous slipstream exhaust wake trail (prominent on Ship #5 as requested)
  if (wakeTrail) {
    const wakeLen = 7.8;
    const wake = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.05, radius * 0.58, wakeLen, 14, 1, true),
      new THREE.MeshBasicMaterial({
        color: flameColor,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    wake.position.y = -wakeLen * 0.5 + plumeLength * 0.22;
    flame.add(wake);
  }

  g.add(flame);
  return { group: g, flame };
}

export interface MissileHardpointSpec {
  pos: [number, number, number];
  /** Anchor point on the ship hull/wing where twin micro-struts terminate */
  attachOffset: [number, number, number];
  collarOnly?: boolean;
}

export function attachBespokeMissiles(
  root: THREE.Group,
  def: PlaneDef,
  visibleMissiles: number,
  hardpoints: MissileHardpointSpec[],
  missileScale = 0.94
): THREE.Object3D[] {
  const strutMat = makeSolidMat(0x526071, 0.85, 0.26, 0.2);
  const rodGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.0, 8);
  const missileMeshes: THREE.Object3D[] = [];
  const baySlots = def.hasMissiles
    ? Math.min(hardpoints.length, Math.max(def.baseMissileCapacity, visibleMissiles))
    : 0;

  for (let i = 0; i < baySlots; i++) {
    const hp = hardpoints[i];
    const [hx, hy, hz] = hp.pos;
    if (hp.collarOnly) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.36, 12), strutMat);
      collar.rotation.x = Math.PI / 2;
      collar.position.set(hx, hy, hz + 0.15);
      root.add(collar);
    } else {
      const [ox, oy, oz] = hp.attachOffset;
      for (const dz of [-0.34, 0.34]) {
        const p0 = new THREE.Vector3(hx, hy + 0.04, hz + dz);
        const p1 = new THREE.Vector3(hx + ox, hy + oy, hz + dz + oz);
        const dir = p1.clone().sub(p0);
        const len = Math.max(0.05, dir.length());
        const rod = new THREE.Mesh(rodGeo, strutMat);
        rod.position.copy(p0).addScaledVector(dir, 0.5);
        rod.scale.set(1, len, 1);
        rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
        root.add(rod);
      }
    }

    const m = createPlaneMatchedMissile(def.id, missileScale);
    m.position.set(hx, hy, hz);
    m.visible = i < visibleMissiles;
    root.add(m);
    missileMeshes.push(m);
  }
  return missileMeshes;
}

export function finalizeStarshipRig(
  root: THREE.Group,
  def: PlaneDef,
  afterburners: THREE.Mesh[],
  missileMeshes: THREE.Object3D[],
  wingtipPos: [number, number, number],
  canopyPos: [number, number, number] = [0, 0.55, -1.2]
): AircraftRig {
  const [wx, wy, wz] = wingtipPos;
  const wingtipLeft = new THREE.Object3D();
  wingtipLeft.position.set(-wx, wy, wz);
  const wingtipRight = new THREE.Object3D();
  wingtipRight.position.set(wx, wy, wz);
  root.add(wingtipLeft, wingtipRight);

  const strobeGeo = new THREE.SphereGeometry(0.06, 8, 8);
  const strobeLightLeft = new THREE.Mesh(strobeGeo, makeGlowMat(0xff2d55));
  strobeLightLeft.position.copy(wingtipLeft.position);
  const strobeLightRight = new THREE.Mesh(strobeGeo, makeGlowMat(0x38e8ff));
  strobeLightRight.position.copy(wingtipRight.position);
  root.add(strobeLightLeft, strobeLightRight);

  const { cockpitFrame, cockpitAnchor } = makeDefaultCockpitFrame(def.hullColor);
  root.add(cockpitFrame, cockpitAnchor);

  const canopyMesh = new THREE.Object3D();
  canopyMesh.position.set(canopyPos[0], canopyPos[1], canopyPos[2]);
  root.add(canopyMesh);

  return {
    root,
    canopyMesh,
    cockpitFrame,
    cockpitAnchor,
    propellers: [],
    afterburners,
    muzzleFlashes: [],
    missileMeshes,
    gunMuzzles: [],
    wingtipLeft,
    wingtipRight,
    strobeLightLeft,
    strobeLightRight,
  };
}
