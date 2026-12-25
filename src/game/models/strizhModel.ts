import * as THREE from 'three';
import type { AircraftRig } from '../aircraftBuilder';
import { PLANE_CARD_ART } from '../airAssets';
import {
  blendReferencePhotoDetail,
  createAileronPivot,
  createCanopyGlassMaterial,
  createSculptedPilot,
  createSculptedPropBladeGeometry,
  drawRedStar,
  FuselageStation,
  loftAirfoilWing,
  loftFuselage,
  makeDefaultCockpitFrame,
  mirrorGeometryX,
  pseudoRand,
} from './aircraftGeoUtils';

interface StrizhTextures {
  fuselageAlbedo: THREE.CanvasTexture;
  fuselageBump: THREE.CanvasTexture;
  fuselageRoughness: THREE.CanvasTexture;
  wingAlbedo: THREE.CanvasTexture;
  wingBump: THREE.CanvasTexture;
  tailAlbedo: THREE.CanvasTexture;
  propAlbedo: THREE.CanvasTexture;
}

let cached: StrizhTextures | null = null;

function getStrizhTextures(): StrizhTextures {
  if (cached) return cached;

  // =========================================================================
  // 1. FUSELAGE (Matches 1_9f18f1c1.png: Crimson upper/sides, light sky-blue
  //    underside belly, heavy bare-metal chipping, exhaust soot, white-outlined
  //    Soviet red star on aft flanks)
  // =========================================================================
  const fSize = 1024;
  const fAlbC = document.createElement('canvas');
  fAlbC.width = fSize;
  fAlbC.height = fSize;
  const fa = fAlbC.getContext('2d')!;

  const fBumpC = document.createElement('canvas');
  fBumpC.width = fSize;
  fBumpC.height = fSize;
  const fb = fBumpC.getContext('2d')!;

  const fRoughC = document.createElement('canvas');
  fRoughC.width = fSize;
  fRoughC.height = fSize;
  const fr = fRoughC.getContext('2d')!;

  // Deep crimson base (upper + flanks)
  const baseGrad = fa.createLinearGradient(0, 0, fSize, 0);
  baseGrad.addColorStop(0, '#b5221a');
  baseGrad.addColorStop(0.4, '#a81e17');
  baseGrad.addColorStop(1, '#8f1913');
  fa.fillStyle = baseGrad;
  fa.fillRect(0, 0, fSize, fSize);

  // Light sky-blue Soviet belly (strictly underside v = 0.41 .. 0.59) matching 1_9f18f1c1.png!
  const skyGrad = fa.createLinearGradient(0, fSize * 0.4, 0, fSize * 0.6);
  skyGrad.addColorStop(0, 'rgba(154, 195, 214, 0)');
  skyGrad.addColorStop(0.14, '#9ec3d6');
  skyGrad.addColorStop(0.5, '#a8ccdf');
  skyGrad.addColorStop(0.86, '#9ec3d6');
  skyGrad.addColorStop(1, 'rgba(154, 195, 214, 0)');
  fa.fillStyle = skyGrad;
  fa.fillRect(0, fSize * 0.4, fSize, fSize * 0.2);

  fb.fillStyle = '#808080';
  fb.fillRect(0, 0, fSize, fSize);

  // Calibrated satin-matte WWII paint roughness (~0.62 when paired with roughness: 0.92)
  fr.fillStyle = '#b0b0b0';
  fr.fillRect(0, 0, fSize, fSize);

  // Subtle dark grime mottling
  for (let i = 0; i < 180; i++) {
    const x = pseudoRand(i * 3.7 + 5) * fSize;
    const y = pseudoRand(i * 8.1 + 13) * fSize;
    const r = 14 + pseudoRand(i * 5.3) * 48;
    const g = fa.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(20, 8, 6, 0.14)');
    g.addColorStop(1, 'rgba(20, 8, 6, 0)');
    fa.fillStyle = g;
    fa.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Dark exhaust soot trailing rearward from the 6-stub inline exhaust manifolds (u=0.22..0.58)
  for (const flankV of [0.22, 0.78]) {
    const cy = flankV * fSize;
    const soot = fa.createLinearGradient(fSize * 0.18, cy, fSize * 0.62, cy);
    soot.addColorStop(0, 'rgba(18, 10, 8, 0.62)');
    soot.addColorStop(0.45, 'rgba(24, 12, 8, 0.36)');
    soot.addColorStop(1, 'rgba(24, 12, 8, 0)');
    fa.fillStyle = soot;
    fa.fillRect(fSize * 0.18, cy - 36, fSize * 0.44, 72);
  }

  // Circumferential metal panel lines & flush rivets
  fa.strokeStyle = 'rgba(22, 8, 6, 0.44)';
  fa.lineWidth = 2;
  fb.strokeStyle = '#484848';
  fb.lineWidth = 2.4;
  for (const su of [0.1, 0.22, 0.34, 0.48, 0.62, 0.76, 0.88]) {
    const x = Math.round(su * fSize);
    fa.beginPath();
    fa.moveTo(x, 0);
    fa.lineTo(x, fSize);
    fa.stroke();
    fb.beginPath();
    fb.moveTo(x, 0);
    fb.lineTo(x, fSize);
    fb.stroke();
  }

  // Iconic weathered silver aluminum paint chipping along cowling & upper nose!
  fa.fillStyle = 'rgba(220, 226, 232, 0.65)';
  fr.fillStyle = 'rgba(65, 65, 65, 0.7)';
  for (let i = 0; i < 140; i++) {
    const cx = fSize * (0.06 + pseudoRand(i * 4.3) * 0.48);
    const cy = pseudoRand(i * 9.7 + 2) * fSize;
    if (cy > fSize * 0.36 && cy < fSize * 0.64) continue;
    const cw = 3 + pseudoRand(i * 6.1) * 14;
    const ch = 2 + pseudoRand(i * 2.9) * 5;
    fa.fillRect(cx, cy, cw, ch);
    fr.fillRect(cx, cy, cw, ch);
  }

  // Iconic crisp white-outlined Soviet Red Stars on both rear fuselage flanks
  const starX = Math.round(fSize * 0.68);
  drawRedStar(fa, starX, Math.round(fSize * 0.23), 86, -Math.PI / 2, 0.56, 1.0);
  drawRedStar(fa, starX, Math.round(fSize * 0.77), 86, Math.PI / 2, 0.56, 1.0);

  const fuselageAlbedo = new THREE.CanvasTexture(fAlbC);
  fuselageAlbedo.colorSpace = THREE.SRGBColorSpace;
  fuselageAlbedo.anisotropy = 8;

  const fuselageBump = new THREE.CanvasTexture(fBumpC);
  const fuselageRoughness = new THREE.CanvasTexture(fRoughC);

  // =========================================================================
  // 2. WINGS (Upper half v = 0..0.5 crimson with chipping, Lower half v = 0.5..1 sky-blue!)
  // =========================================================================
  const wSize = 1024;
  const wAlbC = document.createElement('canvas');
  wAlbC.width = wSize;
  wAlbC.height = wSize;
  const wa = wAlbC.getContext('2d')!;

  const wBumpC = document.createElement('canvas');
  wBumpC.width = wSize;
  wBumpC.height = wSize;
  const wb = wBumpC.getContext('2d')!;

  // Upper wing surface (v = 0 .. 0.5)
  const upGrad = wa.createLinearGradient(0, 0, 0, wSize * 0.5);
  upGrad.addColorStop(0, '#b9241b');
  upGrad.addColorStop(1, '#941a14');
  wa.fillStyle = upGrad;
  wa.fillRect(0, 0, wSize, wSize * 0.5);

  // Lower wing surface (v = 0.5 .. 1.0) -> Sky Blue matching 1_9f18f1c1.png!
  const loGrad = wa.createLinearGradient(0, wSize * 0.5, 0, wSize);
  loGrad.addColorStop(0, '#a6cade');
  loGrad.addColorStop(1, '#8fb8ce');
  wa.fillStyle = loGrad;
  wa.fillRect(0, wSize * 0.5, wSize, wSize * 0.5);

  wb.fillStyle = '#808080';
  wb.fillRect(0, 0, wSize, wSize);

  wa.strokeStyle = 'rgba(20, 8, 6, 0.38)';
  wa.lineWidth = 2;
  wb.strokeStyle = '#4a4a4a';
  wb.lineWidth = 2.2;
  for (const ru of [0.16, 0.34, 0.52, 0.7, 0.84]) {
    const x = Math.round(ru * wSize);
    wa.beginPath();
    wa.moveTo(x, 0);
    wa.lineTo(x, wSize);
    wa.stroke();
    wb.beginPath();
    wb.moveTo(x, 0);
    wb.lineTo(x, wSize);
    wb.stroke();
  }

  // Leading-edge aluminum chipping on upper wing
  wa.fillStyle = 'rgba(220, 226, 232, 0.55)';
  for (let i = 0; i < 90; i++) {
    const x = pseudoRand(i * 4.9) * wSize * 0.9;
    const y = pseudoRand(i * 7.3) * 26;
    wa.fillRect(x, y, 4 + pseudoRand(i * 3.1) * 14, 2 + pseudoRand(i * 5.7) * 4);
  }

  const wingAlbedo = new THREE.CanvasTexture(wAlbC);
  wingAlbedo.colorSpace = THREE.SRGBColorSpace;
  wingAlbedo.anisotropy = 8;
  const wingBump = new THREE.CanvasTexture(wBumpC);

  // =========================================================================
  // 3. VERTICAL TAIL FIN (Crimson + crisp white-outlined Red Star!)
  // =========================================================================
  const tSize = 512;
  const tAlbC = document.createElement('canvas');
  tAlbC.width = tSize;
  tAlbC.height = tSize;
  const ta = tAlbC.getContext('2d')!;
  ta.fillStyle = '#a51f17';
  ta.fillRect(0, 0, tSize, tSize);
  ta.fillStyle = 'rgba(20, 6, 5, 0.52)';
  ta.fillRect(Math.round(tSize * 0.58), 0, 4, tSize);
  drawRedStar(ta, Math.round(tSize * 0.52), Math.round(tSize * 0.42), 92, -Math.PI / 2, 1.0, 1.0);
  const tailAlbedo = new THREE.CanvasTexture(tAlbC);
  tailAlbedo.colorSpace = THREE.SRGBColorSpace;

  // =========================================================================
  // 4. WEATHERED BLACK PROPELLER BLADES (scuffed silver leading edge)
  // =========================================================================
  const pSize = 256;
  const pAlbC = document.createElement('canvas');
  pAlbC.width = pSize;
  pAlbC.height = pSize;
  const pa = pAlbC.getContext('2d')!;
  pa.fillStyle = '#1b1e23';
  pa.fillRect(0, 0, pSize, pSize);
  pa.fillStyle = 'rgba(210, 218, 224, 0.55)';
  for (let i = 0; i < 65; i++) {
    const x = pseudoRand(i * 3.9) * 42;
    const y = 24 + pseudoRand(i * 8.3) * (pSize - 32);
    pa.fillRect(x, y, 3 + pseudoRand(i * 5.1) * 14, 2 + pseudoRand(i * 2.7) * 5);
  }
  const propAlbedo = new THREE.CanvasTexture(pAlbC);
  propAlbedo.colorSpace = THREE.SRGBColorSpace;

  const strizhPhoto = PLANE_CARD_ART.strizh_1.src;
  blendReferencePhotoDetail(fuselageAlbedo, strizhPhoto, 0.22);
  blendReferencePhotoDetail(wingAlbedo, strizhPhoto, 0.22);

  cached = {
    fuselageAlbedo,
    fuselageBump,
    fuselageRoughness,
    wingAlbedo,
    wingBump,
    tailAlbedo,
    propAlbedo,
  };
  return cached;
}

/**
 * Builds #1 «Стриж» (ЯК-3Р) faithfully matching reference 1_9f18f1c1.png:
 * - Sleek inline-V12 crimson fuselage with sky-blue underside
 * - Iconic bright WHITE ogive propeller spinner + 3 weathered black blades
 * - 6-stub recessed exhaust row on both nose flanks + wing-root oil cooler intakes
 * - Clear bubble teardrop canopy with crisp metal bows
 * - Sky-blue main landing gear strut doors + ventral radiator scoop
 */
export function buildStrizhRig(isSoftwareGl: boolean): AircraftRig {
  const root = new THREE.Group();
  const tex = getStrizhTextures();

  const fuselageMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.fuselageAlbedo,
    bumpMap: tex.fuselageBump,
    bumpScale: 0.022,
    roughnessMap: tex.fuselageRoughness,
    roughness: 0.92,
    metalness: 0.16,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.wingAlbedo,
    bumpMap: tex.wingBump,
    bumpScale: 0.02,
    roughness: 0.62,
    metalness: 0.16,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.tailAlbedo,
    roughness: 0.64,
    metalness: 0.14,
  });
  const whiteSpinnerMat = new THREE.MeshStandardMaterial({
    color: 0xeff2f6,
    roughness: 0.42,
    metalness: 0.12,
  });
  const skyBlueMat = new THREE.MeshStandardMaterial({
    color: 0x9ec3d6,
    roughness: 0.62,
    metalness: 0.14,
  });
  const crimsonSolidMat = new THREE.MeshStandardMaterial({
    color: 0xa61f17,
    roughness: 0.62,
    metalness: 0.16,
  });
  const propBladeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.propAlbedo,
    roughness: 0.44,
    metalness: 0.58,
  });
  const exhaustMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c26,
    roughness: 0.65,
    metalness: 0.62,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e24,
    roughness: 0.55,
    metalness: 0.7,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd1d8e0,
    roughness: 0.2,
    metalness: 0.9,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x1e2024,
    roughness: 0.92,
    metalness: 0.04,
  });
  const glassMat = createCanopyGlassMaterial(0xaac4d4, isSoftwareGl, 0.4);

  // 1. Sleek Inline-V12 Yak-3 Fuselage (nose at -3.35, tail at +3.55)
  const stations: FuselageStation[] = [
    { z: -3.34, rx: 0.44, ryTop: 0.44, ryBot: 0.44, cy: 0.02, u: 0.02 },
    { z: -3.02, rx: 0.56, ryTop: 0.58, ryBot: 0.52, cy: 0.02, u: 0.08 },
    { z: -2.42, rx: 0.64, ryTop: 0.68, ryBot: 0.58, cy: 0.02, u: 0.18 },
    { z: -1.62, rx: 0.68, ryTop: 0.72, ryBot: 0.62, cy: 0.02, u: 0.3 },
    { z: -0.78, rx: 0.68, ryTop: 0.68, ryBot: 0.64, cy: 0.02, u: 0.42 },
    { z: 0.18, rx: 0.62, ryTop: 0.65, ryBot: 0.58, cy: 0.03, u: 0.55 },
    { z: 1.15, rx: 0.52, ryTop: 0.6, ryBot: 0.48, cy: 0.04, u: 0.68 },
    { z: 2.05, rx: 0.4, ryTop: 0.5, ryBot: 0.37, cy: 0.06, u: 0.8 },
    { z: 2.86, rx: 0.26, ryTop: 0.37, ryBot: 0.25, cy: 0.08, u: 0.91 },
    { z: 3.42, rx: 0.11, ryTop: 0.22, ryBot: 0.14, cy: 0.09, u: 0.98 },
    { z: 3.55, rx: 0.02, ryTop: 0.05, ryBot: 0.04, cy: 0.09, u: 1.0 },
  ];
  const fuselage = new THREE.Mesh(loftFuselage(stations, 36), fuselageMat);
  root.add(fuselage);

  // Ventral Yak-3 coolant radiator scoop under belly (sky-blue!)
  const radiator = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 1.05), skyBlueMat);
  radiator.position.set(0, -0.64, -0.35);
  root.add(radiator);
  const radMouth = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.08), darkMetalMat);
  radMouth.position.set(0, -0.64, -0.88);
  root.add(radMouth);

  // 6-stub inline V-12 exhaust manifold rows recessed cleanly flush on BOTH nose flanks!
  for (const side of [-1, 1]) {
    const channel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.085, 1.32), darkMetalMat);
    channel.position.set(side * 0.57, 0.22, -2.06);
    root.add(channel);

    for (let e = 0; e < 6; e++) {
      const stub = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.1, 8), exhaustMat);
      stub.rotation.z = side * 1.4;
      stub.rotation.y = side * -0.45;
      stub.position.set(side * 0.6, 0.22, -2.6 + e * 0.21);
      root.add(stub);
    }
  }

  // 2. Iconic WHITE Ogive Spinner + 3 Twisted Weathered Black Prop Blades
  const propHub = new THREE.Group();
  propHub.position.set(0, 0.02, -3.34);

  const spinnerPts = [
    new THREE.Vector2(0.01, -0.88),
    new THREE.Vector2(0.11, -0.78),
    new THREE.Vector2(0.24, -0.58),
    new THREE.Vector2(0.36, -0.32),
    new THREE.Vector2(0.43, -0.06),
    new THREE.Vector2(0.44, 0.06),
  ];
  const spinnerGeo = new THREE.LatheGeometry(spinnerPts, 28);
  spinnerGeo.rotateX(Math.PI / 2);
  propHub.add(new THREE.Mesh(spinnerGeo, whiteSpinnerMat));

  // Nose cannon hub barrel tip
  const hubCannon = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.14, 12), darkMetalMat);
  hubCannon.rotation.x = Math.PI / 2;
  hubCannon.position.z = -0.92;
  propHub.add(hubCannon);

  const bladeGeo = createSculptedPropBladeGeometry(0.96);
  for (let i = 0; i < 3; i++) {
    const wrap = new THREE.Group();
    wrap.rotation.z = (i * Math.PI * 2) / 3 + 0.2;
    const blade = new THREE.Mesh(bladeGeo, propBladeMat);
    blade.position.z = -0.14;
    wrap.add(blade);
    propHub.add(wrap);
  }
  root.add(propHub);

  // 3. Low-Mounted Tapered Yak-3 Wings (Crimson Top + Sky-Blue Underside!)
  const rightWingGeo = loftAirfoilWing({
    spanStart: 0.44,
    spanEnd: 4.48,
    rootLeZ: -1.68,
    rootTeZ: 0.42,
    tipLeZ: -1.16,
    tipTeZ: -0.08,
    rootThickness: 0.3,
    tipThickness: 0.08,
    dihedralRise: 0.36,
    camber: 0.038,
    ellipticalTip: true,
    spanStations: 18,
  });
  const rightWing = new THREE.Mesh(rightWingGeo, wingMat);
  rightWing.position.set(0, -0.44, 0);
  const leftWing = new THREE.Mesh(mirrorGeometryX(rightWingGeo), wingMat);
  leftWing.position.set(0, -0.44, 0);
  root.add(rightWing, leftWing);

  const ailerons = [-1, 1].map((side) => {
    const pivot = createAileronPivot(0.96, 0.42, wingMat);
    pivot.position.set(side * 3.62, -0.15, -0.50);
    root.add(pivot);
    return pivot;
  });

  // Wing-root oil-cooler intake mouths (exact detail from 1_9f18f1c1.png!)
  for (const side of [-1, 1]) {
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.45), crimsonSolidMat);
    scoop.position.set(side * 0.8, -0.42, -1.52);
    root.add(scoop);
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.12, 0.06), darkMetalMat);
    mouth.position.set(side * 0.8, -0.42, -1.75);
    root.add(mouth);
  }

  // 4. Clear Teardrop Bubble Canopy + Light Metal Framing + Pilot Silhouette
  const canopyGroup = new THREE.Group();
  const canopyBubble = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    glassMat
  );
  canopyBubble.scale.set(0.76, 0.88, 2.38);
  canopyBubble.position.set(0, 0.62, -0.22);
  canopyGroup.add(canopyBubble);

  const pilot = createSculptedPilot({ style: 'vintage', scale: 1.06, seatColor: 0x3a2a1e });
  pilot.position.set(0, 0.66, -0.10);
  canopyGroup.add(pilot);

  for (const bz of [-0.62, -0.18, 0.24]) {
    const bow = new THREE.Mesh(
      new THREE.TorusGeometry(bz === -0.62 ? 0.28 : 0.31, 0.018, 8, 20, Math.PI),
      whiteSpinnerMat
    );
    bow.position.set(0, 0.63, bz);
    bow.scale.set(1.0, 1.08, 1.0);
    if (bz === -0.62) bow.rotation.x = -0.35;
    canopyGroup.add(bow);
  }
  root.add(canopyGroup);

  // Classic WWII dorsal whip radio mast + tension aerial wire to vertical tail fin + dorsal beacon
  const radioMast = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.024, 0.56, 8), crimsonSolidMat);
  radioMast.position.set(0, 0.72, 0.78);
  radioMast.rotation.x = 0.18;
  root.add(radioMast);

  const wireStart = new THREE.Vector3(0, 0.98, 0.84);
  const wireEnd = new THREE.Vector3(0, 1.96, 3.12);
  const wireDir = wireEnd.clone().sub(wireStart);
  const aerialWire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.004, 0.004, wireDir.length(), 4),
    darkMetalMat
  );
  aerialWire.position.copy(wireStart).add(wireEnd).multiplyScalar(0.5);
  aerialWire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wireDir.normalize());
  root.add(aerialWire);

  const dorsalBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.038, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff3b30 })
  );
  dorsalBeacon.position.set(0, 0.54, 1.24);
  root.add(dorsalBeacon);

  // Starboard wing leading-edge pitot tube + underwing flap actuator fairings
  const pitotMount = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.18, 6), chromeMat);
  pitotMount.position.set(2.85, -0.34, -1.16);
  root.add(pitotMount);
  const pitotNeedle = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.48, 6), chromeMat);
  pitotNeedle.rotation.x = Math.PI / 2;
  pitotNeedle.position.set(2.85, -0.42, -1.36);
  root.add(pitotNeedle);

  for (const fx of [-2.45, -1.42, 1.42, 2.45]) {
    const fairing = new THREE.Mesh(new THREE.CapsuleGeometry(0.034, 0.34, 4, 8), skyBlueMat);
    fairing.rotation.x = Math.PI / 2;
    fairing.position.set(fx, -0.44, 0.24);
    root.add(fairing);
  }

  const { cockpitFrame, cockpitAnchor } = makeDefaultCockpitFrame(0x6b1713);
  root.add(cockpitFrame, cockpitAnchor);

  // 5. Rounded Vertical Tail Fin + Horizontal Tailplanes
  const finShape = new THREE.Shape();
  finShape.moveTo(1.78, 0.24);
  finShape.quadraticCurveTo(2.3, 0.42, 2.58, 1.12);
  finShape.bezierCurveTo(2.74, 1.66, 2.88, 1.98, 3.16, 1.98);
  finShape.bezierCurveTo(3.44, 1.98, 3.58, 1.5, 3.6, 0.86);
  finShape.quadraticCurveTo(3.62, 0.42, 3.48, 0.12);
  finShape.lineTo(1.78, 0.24);
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.028,
    bevelSize: 0.03,
    bevelSegments: 3,
  });
  {
    const pos = finGeo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) - 1.78) / 1.88;
      uvs[i * 2 + 1] = (pos.getY(i) - 0.12) / 1.9;
    }
    finGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  finGeo.rotateY(-Math.PI / 2);
  const vFin = new THREE.Mesh(finGeo, tailMat);
  vFin.position.set(0.03, 0.04, 0);
  root.add(vFin);

  const rightHGeo = loftAirfoilWing({
    spanStart: 0.12,
    spanEnd: 1.72,
    rootLeZ: 2.38,
    rootTeZ: 3.34,
    tipLeZ: 2.66,
    tipTeZ: 3.22,
    rootThickness: 0.12,
    tipThickness: 0.05,
    camber: 0,
    ellipticalTip: true,
    spanStations: 10,
  });
  const rightH = new THREE.Mesh(rightHGeo, wingMat);
  rightH.position.set(0, 0.14, 0);
  const leftH = new THREE.Mesh(mirrorGeometryX(rightHGeo), wingMat);
  leftH.position.set(0, 0.14, 0);
  root.add(rightH, leftH);

  // 6. Sky-Blue Faired Main Landing Gear + Tailwheel (Hangar showcase only!)
  const landingGearGroup = new THREE.Group();
  const tireGeo = new THREE.TorusGeometry(0.24, 0.095, 10, 20);
  tireGeo.rotateY(Math.PI / 2);
  for (const side of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(side * 1.18, -0.42, -1.16);
    leg.rotation.z = side * 0.08;
    leg.rotation.x = -0.14;

    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.96, 10), chromeMat);
    strut.position.y = -0.48;
    leg.add(strut);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.92, 0.34), skyBlueMat);
    door.position.set(side * 0.055, -0.5, 0.02);
    leg.add(door);

    const tire = new THREE.Mesh(tireGeo, rubberMat);
    tire.position.set(-side * 0.08, -0.98, 0);
    leg.add(tire);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.15, 12), darkMetalMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(-side * 0.08, -0.98, 0);
    leg.add(hub);

    landingGearGroup.add(leg);
  }
  // Rear tailwheel connected to fuselage belly by an angled steel strut + fork
  const tailStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.34, 8), chromeMat);
  tailStrut.position.set(0, -0.24, 2.79);
  tailStrut.rotation.x = -0.38;
  landingGearGroup.add(tailStrut);

  const tailFork = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.045), darkMetalMat);
  tailFork.position.set(0, -0.37, 2.86);
  landingGearGroup.add(tailFork);

  const tailWheel = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.045, 8, 16), rubberMat);
  tailWheel.rotation.y = Math.PI / 2;
  tailWheel.position.set(0, -0.38, 2.86);
  landingGearGroup.add(tailWheel);
  root.add(landingGearGroup);

  // 7. Wingtips & Navigation Strobes
  const wingtipLeft = new THREE.Object3D();
  wingtipLeft.position.set(-4.48, -0.08, -0.62);
  const wingtipRight = new THREE.Object3D();
  wingtipRight.position.set(4.48, -0.08, -0.62);
  root.add(wingtipLeft, wingtipRight);

  const strobeGeo = new THREE.SphereGeometry(0.05, 8, 8);
  const strobeLightLeft = new THREE.Mesh(strobeGeo, new THREE.MeshBasicMaterial({ color: 0xff2d55 }));
  strobeLightLeft.position.copy(wingtipLeft.position);
  const strobeLightRight = new THREE.Mesh(strobeGeo, new THREE.MeshBasicMaterial({ color: 0x22c55e }));
  strobeLightRight.position.copy(wingtipRight.position);
  root.add(strobeLightLeft, strobeLightRight);

  return {
    root,
    canopyMesh: canopyGroup,
    cockpitFrame,
    cockpitAnchor,
    landingGearGroup,
    propellers: [propHub],
    afterburners: [],
    muzzleFlashes: [],
    missileMeshes: [],
    gunMuzzles: [],
    wingtipLeft,
    wingtipRight,
    strobeLightLeft,
    strobeLightRight,
    ailerons,
  };
}
