import * as THREE from 'three';
import type { AircraftRig } from '../aircraftBuilder';
import { PLANE_CARD_ART } from '../airAssets';
import {
  blendReferencePhotoDetail,
  createAileronPivot,
  createCanopyGlassMaterial,
  createSculptedPilot,
  createSculptedPropBladeGeometry,
  drawUsStarAndBar,
  FuselageStation,
  loftAirfoilWing,
  loftFuselage,
  makeDefaultCockpitFrame,
  mirrorGeometryX,
  pseudoRand,
} from './aircraftGeoUtils';

interface KorsarTextures {
  podAlbedo: THREE.CanvasTexture;
  boomAlbedo: THREE.CanvasTexture;
  wingAlbedo: THREE.CanvasTexture;
  tailAlbedo: THREE.CanvasTexture;
  propAlbedo: THREE.CanvasTexture;
}

let cached: KorsarTextures | null = null;

function paintOliveBase(ctx: CanvasRenderingContext2D, size: number, seed: number): void {
  const g = ctx.createLinearGradient(0, 0, size, size);
  g.addColorStop(0, '#595f44');
  g.addColorStop(0.5, '#4b513a');
  g.addColorStop(1, '#3d4230');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 120; i++) {
    const x = pseudoRand(i * 4.3 + seed) * size;
    const y = pseudoRand(i * 7.9 + seed) * size;
    const r = 14 + pseudoRand(i * 3.1 + seed) * 44;
    const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, 'rgba(20, 22, 14, 0.14)');
    rg.addColorStop(1, 'rgba(20, 22, 14, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  ctx.strokeStyle = 'rgba(20, 22, 16, 0.4)';
  ctx.lineWidth = 2;
  for (let p = 64; p < size; p += 96) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();
  }
}

function getKorsarTextures(): KorsarTextures {
  if (cached) return cached;

  // 1. Central Pod ("162" nose markings matching 2_485590c7.webp!)
  const pSize = 1024;
  const podC = document.createElement('canvas');
  podC.width = pSize;
  podC.height = pSize;
  const pa = podC.getContext('2d')!;
  paintOliveBase(pa, pSize, 11);

  // Right flank (v = 0.25 -> canvas y = 0.75) and Left flank (v = 0.75 -> canvas y = 0.25)
  pa.fillStyle = '#e5e7eb';
  pa.font = 'bold 88px monospace';
  pa.textAlign = 'center';
  pa.textBaseline = 'middle';
  // Left flank (v = 0.75 -> canvas y = 0.25): nose (-Z, u=0) is screen-left, +Y (v->1) is canvas-up
  pa.save();
  pa.translate(pSize * 0.24, pSize * 0.25);
  pa.fillText('162', 0, 0);
  pa.restore();
  // Right flank (v = 0.25 -> canvas y = 0.75): nose (-Z, u=0) is screen-right, +Y (v->0) is canvas-down
  pa.save();
  pa.translate(pSize * 0.24, pSize * 0.75);
  pa.scale(-1, -1);
  pa.fillText('162', 0, 0);
  pa.restore();

  const podAlbedo = new THREE.CanvasTexture(podC);
  podAlbedo.colorSpace = THREE.SRGBColorSpace;
  podAlbedo.anisotropy = 8;

  // 2. Twin Engine Booms (Yellow nose & rear identification bands + US star-and-bar!)
  const bSize = 1024;
  const boomC = document.createElement('canvas');
  boomC.width = bSize;
  boomC.height = bSize;
  const ba = boomC.getContext('2d')!;
  paintOliveBase(ba, bSize, 29);

  // Yellow stripe near nose & twin yellow stripes near tail (2_485590c7.webp!)
  ba.fillStyle = '#eab308';
  ba.fillRect(bSize * 0.14, 0, 14, bSize);
  ba.fillRect(bSize * 0.79, 0, 16, bSize);
  ba.fillRect(bSize * 0.82, 0, 14, bSize);

  drawUsStarAndBar(ba, bSize * 0.56, bSize * 0.25, 42, 0.65, 1.0);
  drawUsStarAndBar(ba, bSize * 0.56, bSize * 0.75, 42, 0.65, 1.0);

  const boomAlbedo = new THREE.CanvasTexture(boomC);
  boomAlbedo.colorSpace = THREE.SRGBColorSpace;
  boomAlbedo.anisotropy = 8;

  // 3. Wings (Olive drab upper + neutral grey underside + US star-and-bar roundel!)
  const wSize = 1024;
  const wingC = document.createElement('canvas');
  wingC.width = wSize;
  wingC.height = wSize;
  const wa = wingC.getContext('2d')!;
  paintOliveBase(wa, wSize, 47);

  // Neutral grey underside on v = 0.5 .. 1.0
  wa.fillStyle = '#7b848c';
  wa.fillRect(0, wSize * 0.5, wSize, wSize * 0.5);

  drawUsStarAndBar(wa, wSize * 0.72, wSize * 0.25, 58, 0.5, 1.0);

  const wingAlbedo = new THREE.CanvasTexture(wingC);
  wingAlbedo.colorSpace = THREE.SRGBColorSpace;
  wingAlbedo.anisotropy = 8;

  // 4. Twin Vertical Tail Fins (Olive drab with bright YELLOW top & bottom tips + "162"!)
  const tSize = 512;
  const tailC = document.createElement('canvas');
  tailC.width = tSize;
  tailC.height = tSize;
  const ta = tailC.getContext('2d')!;
  paintOliveBase(ta, tSize, 71);

  ta.fillStyle = '#eab308';
  ta.fillRect(0, 0, tSize, tSize * 0.16);
  ta.fillRect(0, tSize * 0.86, tSize, tSize * 0.14);

  ta.fillStyle = '#e5e7eb';
  ta.font = 'bold 92px monospace';
  ta.textAlign = 'center';
  ta.textBaseline = 'middle';
  ta.fillText('162', tSize * 0.5, tSize * 0.52);

  const tailAlbedo = new THREE.CanvasTexture(tailC);
  tailAlbedo.colorSpace = THREE.SRGBColorSpace;

  // 5. Black Prop Blades with Yellow Safety Tips!
  const prSize = 256;
  const prC = document.createElement('canvas');
  prC.width = prSize;
  prC.height = prSize;
  const pra = prC.getContext('2d')!;
  pra.fillStyle = '#181b20';
  pra.fillRect(0, 0, prSize, prSize);
  pra.fillStyle = '#eab308';
  pra.fillRect(0, prSize * 0.88, prSize, prSize * 0.12);
  const propAlbedo = new THREE.CanvasTexture(prC);
  propAlbedo.colorSpace = THREE.SRGBColorSpace;

  const korsarPhoto = PLANE_CARD_ART.korsar_2.src;
  blendReferencePhotoDetail(podAlbedo, korsarPhoto, 0.22);
  blendReferencePhotoDetail(boomAlbedo, korsarPhoto, 0.22);
  blendReferencePhotoDetail(wingAlbedo, korsarPhoto, 0.22);

  cached = { podAlbedo, boomAlbedo, wingAlbedo, tailAlbedo, propAlbedo };
  return cached;
}

/**
 * Builds #2 «Корсар» (P-38M) faithfully matching reference 2_485590c7.webp:
 * - Iconic WWII twin-boom P-38 Lightning olive-drab silhouette
 * - Central glazed cockpit pod with nose cannons & "162" markings
 * - Twin long engine booms with yellow nose spinners & black/yellow-tip 3-blade props
 * - Twin rounded vertical tail fins with yellow tips + cross-boom horizontal stabilizer
 */
export function buildKorsarRig(isSoftwareGl: boolean): AircraftRig {
  const root = new THREE.Group();
  const tex = getKorsarTextures();

  const podMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.podAlbedo,
    roughness: 0.64,
    metalness: 0.18,
  });
  const boomMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.boomAlbedo,
    roughness: 0.64,
    metalness: 0.18,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.wingAlbedo,
    roughness: 0.64,
    metalness: 0.18,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.tailAlbedo,
    roughness: 0.64,
    metalness: 0.18,
  });
  const oliveSolidMat = new THREE.MeshStandardMaterial({
    color: 0x4b513a,
    roughness: 0.66,
    metalness: 0.18,
  });
  const yellowMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.45,
    metalness: 0.15,
  });
  const propBladeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.propAlbedo,
    roughness: 0.42,
    metalness: 0.55,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1a1e24,
    roughness: 0.52,
    metalness: 0.72,
  });
  const glassMat = createCanopyGlassMaterial(0x98b2c2, isSoftwareGl, 0.44);

  // 1. Central Cockpit Pod (nose at -2.75, aft fairing at +1.45)
  const podStations: FuselageStation[] = [
    { z: -2.75, rx: 0.04, ryTop: 0.04, ryBot: 0.04, cy: 0.0, u: 0.0 },
    { z: -2.55, rx: 0.28, ryTop: 0.25, ryBot: 0.24, cy: 0.0, u: 0.06 },
    { z: -2.05, rx: 0.48, ryTop: 0.42, ryBot: 0.38, cy: 0.01, u: 0.18 },
    { z: -1.35, rx: 0.56, ryTop: 0.5, ryBot: 0.44, cy: 0.02, u: 0.34 },
    { z: -0.45, rx: 0.58, ryTop: 0.52, ryBot: 0.45, cy: 0.03, u: 0.54 },
    { z: 0.42, rx: 0.52, ryTop: 0.46, ryBot: 0.38, cy: 0.03, u: 0.74 },
    { z: 1.05, rx: 0.34, ryTop: 0.28, ryBot: 0.22, cy: 0.02, u: 0.9 },
    { z: 1.42, rx: 0.06, ryTop: 0.06, ryBot: 0.06, cy: 0.02, u: 1.0 },
  ];
  root.add(new THREE.Mesh(loftFuselage(podStations, 28), podMat));

  // Nose 20mm cannon + 4x .50cal gun barrels
  const mainCannon = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 0.65, 8), darkMetalMat);
  mainCannon.rotation.x = Math.PI / 2;
  mainCannon.position.set(0, 0.04, -2.92);
  root.add(mainCannon);
  for (const gx of [-0.14, 0.14]) {
    const mg = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.42, 8), darkMetalMat);
    mg.rotation.x = Math.PI / 2;
    mg.position.set(gx, 0.08, -2.82);
    root.add(mg);
  }

  // Glazed P-38 Canopy over Central Pod
  const canopyGroup = new THREE.Group();
  const canopyDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55),
    glassMat
  );
  canopyDome.scale.set(0.84, 0.82, 2.25);
  canopyDome.position.set(0, 0.46, -0.35);
  canopyGroup.add(canopyDome);

  for (const bz of [-0.88, -0.4, 0.08]) {
    const bow = new THREE.Mesh(
      new THREE.TorusGeometry(0.37, 0.02, 8, 18, Math.PI),
      oliveSolidMat
    );
    bow.position.set(0, 0.46, bz);
    bow.scale.set(1.0, 0.92, 1.0);
    if (bz === -0.88) bow.rotation.x = -0.32;
    canopyGroup.add(bow);
  }
  const pilot = createSculptedPilot({ style: 'vintage_bearded', scale: 1.05, seatColor: 0x2c3324 });
  pilot.position.set(0, 0.50, -0.42);
  canopyGroup.add(pilot);
  root.add(canopyGroup);

  const { cockpitFrame, cockpitAnchor } = makeDefaultCockpitFrame(0x3a402e);
  root.add(cockpitFrame, cockpitAnchor);

  // 2. Twin Engine Booms (x = +/- 1.85) with Yellow Spinners, Chin Radiators, Superchargers & Twin Tails!
  const boomStations: FuselageStation[] = [
    { z: -2.42, rx: 0.34, ryTop: 0.34, ryBot: 0.36, cy: -0.02, u: 0.02 },
    { z: -1.85, rx: 0.45, ryTop: 0.42, ryBot: 0.54, cy: -0.04, u: 0.12 },
    { z: -0.95, rx: 0.46, ryTop: 0.44, ryBot: 0.48, cy: -0.02, u: 0.27 },
    { z: 0.35, rx: 0.38, ryTop: 0.36, ryBot: 0.36, cy: 0.0, u: 0.48 },
    { z: 1.55, rx: 0.31, ryTop: 0.3, ryBot: 0.28, cy: 0.03, u: 0.68 },
    { z: 2.75, rx: 0.24, ryTop: 0.24, ryBot: 0.22, cy: 0.06, u: 0.87 },
    { z: 3.55, rx: 0.15, ryTop: 0.16, ryBot: 0.14, cy: 0.08, u: 0.98 },
    { z: 3.72, rx: 0.03, ryTop: 0.04, ryBot: 0.04, cy: 0.08, u: 1.0 },
  ];
  const boomGeo = loftFuselage(boomStations, 24);

  // Twin vertical tail fin shape (tall symmetrical olive fins extending above AND below boom!)
  const finShape = new THREE.Shape();
  finShape.moveTo(2.75, 0.02);
  finShape.quadraticCurveTo(3.05, 1.38, 3.36, 1.38);
  finShape.quadraticCurveTo(3.68, 1.38, 3.72, 0.06);
  finShape.quadraticCurveTo(3.68, -0.58, 3.38, -0.58);
  finShape.quadraticCurveTo(3.08, -0.58, 2.75, 0.02);
  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.026,
    bevelSegments: 2,
  });
  {
    const pos = finGeo.attributes.position;
    const uvs = new Float32Array(pos.count * 2);
    for (let i = 0; i < pos.count; i++) {
      uvs[i * 2] = (pos.getX(i) - 2.75) / 0.98;
      // CanvasTexture flipY=true: v=1 maps to canvas y=0 (top yellow tip!), v=0 maps to bottom
      uvs[i * 2 + 1] = (pos.getY(i) + 0.58) / 1.98;
    }
    finGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  }
  finGeo.rotateY(-Math.PI / 2);

  const bladeGeo = createSculptedPropBladeGeometry(0.84);
  const propellers: THREE.Object3D[] = [];

  for (const side of [-1, 1]) {
    const bx = side * 1.85;
    const boom = new THREE.Mesh(boomGeo, boomMat);
    boom.position.set(bx, 0, 0);
    root.add(boom);

    // Smooth rounded aerodynamic chin intake cowling under nose of each boom
    const chinCowl = new THREE.Mesh(new THREE.CapsuleGeometry(0.175, 0.48, 8, 16), oliveSolidMat);
    chinCowl.rotation.x = Math.PI / 2;
    chinCowl.scale.set(1.18, 1.0, 0.74);
    chinCowl.position.set(bx, -0.34, -2.06);
    root.add(chinCowl);

    const chinThroat = new THREE.Mesh(new THREE.CircleGeometry(0.135, 16), darkMetalMat);
    chinThroat.scale.set(1.22, 0.72, 1.0);
    chinThroat.rotation.y = Math.PI;
    chinThroat.position.set(bx, -0.34, -2.47);
    root.add(chinThroat);

    // Side cooling radiator pods aft of wing on each boom (iconic P-38 silhouette!)
    for (const rSide of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 1.05, 12), oliveSolidMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(bx + rSide * 0.36, 0.02, 1.35);
      root.add(pod);
    }

    // Iconic P-38 boom top turbosupercharger exhaust shroud + dorsal aerial wire to each fin
    const turboShroud = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.62, 12), darkMetalMat);
    turboShroud.rotation.x = Math.PI / 2;
    turboShroud.scale.set(1.0, 0.55, 1.0);
    turboShroud.position.set(bx, 0.38, 0.88);
    root.add(turboShroud);

    const mastTip = new THREE.Vector3(0, 0.94, 0.32);
    const finTip = new THREE.Vector3(bx, 1.36, 3.28);
    const wireV = finTip.clone().sub(mastTip);
    const boomWire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, wireV.length(), 4),
      darkMetalMat
    );
    boomWire.position.copy(mastTip).add(finTip).multiplyScalar(0.5);
    boomWire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), wireV.normalize());
    root.add(boomWire);

    // Yellow-Tipped Vertical Tail Fin on each boom
    const vFin = new THREE.Mesh(finGeo, tailMat);
    vFin.position.set(bx + 0.028, 0.06, 0);
    root.add(vFin);

    // Yellow & Olive Two-Tone Spinner + 3-Blade Yellow-Tipped Prop
    const propHub = new THREE.Group();
    propHub.position.set(bx, -0.02, -2.42);

    const yellowCollar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.34, 0.36, 20),
      yellowMat
    );
    yellowCollar.rotation.x = Math.PI / 2;
    yellowCollar.position.z = -0.18;
    propHub.add(yellowCollar);

    const oliveTip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.44, 20), oliveSolidMat);
    oliveTip.rotation.x = -Math.PI / 2;
    oliveTip.position.z = -0.58;
    propHub.add(oliveTip);

    for (let i = 0; i < 3; i++) {
      const wrap = new THREE.Group();
      wrap.rotation.z = (i * Math.PI * 2) / 3 + side * 0.25;
      const b = new THREE.Mesh(bladeGeo, propBladeMat);
      b.position.z = -0.16;
      wrap.add(b);
      propHub.add(wrap);
    }
    root.add(propHub);
    propellers.push(propHub);
  }

  // Pod dorsal radio mast + beacon & port wing pitot probe
  const podMast = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.024, 0.52, 8), oliveSolidMat);
  podMast.position.set(0, 0.68, 0.30);
  podMast.rotation.x = 0.16;
  root.add(podMast);
  const podBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xff3b30 })
  );
  podBeacon.position.set(0, 0.44, 0.62);
  root.add(podBeacon);

  const p38Pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.016, 0.62, 6), darkMetalMat);
  p38Pitot.rotation.x = Math.PI / 2;
  p38Pitot.position.set(-3.35, 0.16, -1.24);
  root.add(p38Pitot);

  // 3. Long Straight-Tapered High-Aspect P-38 Main Wings + Cross-Boom Tailplane
  const rightWingGeo = loftAirfoilWing({
    spanStart: 0.46,
    spanEnd: 5.1,
    rootLeZ: -1.16,
    rootTeZ: 0.62,
    tipLeZ: -0.78,
    tipTeZ: 0.14,
    rootThickness: 0.34,
    tipThickness: 0.085,
    dihedralRise: 0.28,
    camber: 0.036,
    ellipticalTip: true,
    spanStations: 18,
  });
  const rightWing = new THREE.Mesh(rightWingGeo, wingMat);
  rightWing.position.set(0, 0.04, 0);
  const leftWing = new THREE.Mesh(mirrorGeometryX(rightWingGeo), wingMat);
  leftWing.position.set(0, 0.04, 0);
  root.add(rightWing, leftWing);

  const ailerons = [-1, 1].map((side) => {
    const pivot = createAileronPivot(1.02, 0.42, wingMat);
    pivot.position.set(side * 4.12, 0.27, -0.28);
    root.add(pivot);
    return pivot;
  });

  // Fowler flap track fairings beneath P-38 main wing
  for (const fx of [-3.2, -1.1, 1.1, 3.2]) {
    const fTrack = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.48, 4, 8), oliveSolidMat);
    fTrack.rotation.x = Math.PI / 2;
    fTrack.position.set(fx, -0.02 + (Math.abs(fx) / 5.1) * 0.26, 0.44);
    root.add(fTrack);
  }

  // Horizontal stabilizer spanning cleanly between both booms
  const crossTailGeo = loftAirfoilWing({
    spanStart: 0.0,
    spanEnd: 2.24,
    rootLeZ: 2.86,
    rootTeZ: 3.64,
    tipLeZ: 2.94,
    tipTeZ: 3.58,
    rootThickness: 0.13,
    tipThickness: 0.09,
    camber: 0,
    ellipticalTip: true,
    spanStations: 10,
  });
  const crossR = new THREE.Mesh(crossTailGeo, wingMat);
  crossR.position.set(0, 0.12, 0);
  const crossL = new THREE.Mesh(mirrorGeometryX(crossTailGeo), wingMat);
  crossL.position.set(0, 0.12, 0);
  root.add(crossR, crossL);

  // Wingtips & Strobes
  const wingtipLeft = new THREE.Object3D();
  wingtipLeft.position.set(-5.1, 0.32, -0.32);
  const wingtipRight = new THREE.Object3D();
  wingtipRight.position.set(5.1, 0.32, -0.32);
  root.add(wingtipLeft, wingtipRight);

  const strobeGeo = new THREE.SphereGeometry(0.052, 8, 8);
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
    propellers,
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
