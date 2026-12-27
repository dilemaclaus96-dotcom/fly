import * as THREE from 'three';
import type { AircraftRig } from '../../aircraftBuilder';
import type { PlaneDef } from '../../airCatalog';
import { loftFuselage } from '../aircraftGeoUtils';
import {
  addSymmetricPair,
  attachBespokeMissiles,
  createIntegratedThruster,
  finalizeStarshipRig,
  makeBeveledFinZY,
  makeBeveledPlateXZ,
  makeGlowMat,
  makeHullMat,
  makeMirrorGlassMat,
  makeSolidMat,
} from './starshipShared';

/**
 * Ship #1 (strizh_1) — Exact hard-surface match to Ref #1:
 * Pearl-white & grey swept-back wing starfighter with diagonal orange wing chevrons,
 * recessed upper & side dark-mirror cockpit windows, twin rectangular rear cyan thrusters
 * flanking a central radiator vent deck, wing-root cannons, and 1 stout missile forward under chin.
 */
export function buildShip01Iskra(def: PlaneDef, visibleMissiles: number): AircraftRig {
  const root = new THREE.Group();
  root.name = 'starship-01-iskra';

  const whiteHull = makeHullMat(0xd6dee8, { metalness: 0.36, roughness: 0.34, clearcoat: 0.42, panelStep: 48 });
  const lightGrey = makeHullMat(0x6d7b8c, { metalness: 0.46, roughness: 0.34, clearcoat: 0.35 });
  const darkGrey = makeSolidMat(0x3a4452, 0.65, 0.36, 0.24);
  const bronzeMetal = makeSolidMat(0x52453f, 0.78, 0.32, 0.25);
  const orangePaint = makeSolidMat(0xf59e0b, 0.28, 0.28, 0.55);
  const redStripMat = makeGlowMat(0xff3b3b, 1.0);
  const mirrorGlass = makeMirrorGlassMat(0x070e1a);

  // 1. Sleek chamfered lofted forward-cockpit starfighter fuselage (replaces boxy block!)
  const fuseGeo = loftFuselage(
    [
      { z: -3.95, rx: 0.48, ryTop: 0.16, ryBot: 0.18, cy: -0.06, u: 0.0, flatBottom: 0.85, chinePower: 1.7 },
      { z: -2.85, rx: 1.08, ryTop: 0.48, ryBot: 0.34, cy: 0.02, u: 0.22, flatBottom: 0.85, chinePower: 1.6 },
      { z: -1.15, rx: 1.36, ryTop: 0.56, ryBot: 0.36, cy: 0.04, u: 0.48, flatBottom: 0.85, chinePower: 1.5 },
      { z: 1.35, rx: 1.38, ryTop: 0.46, ryBot: 0.32, cy: 0.02, u: 0.82, flatBottom: 0.85, chinePower: 1.4 },
      { z: 2.25, rx: 1.15, ryTop: 0.36, ryBot: 0.28, cy: 0.0, u: 1.0, flatBottom: 0.85 },
    ],
    20
  );
  root.add(new THREE.Mesh(fuseGeo, whiteHull));

  const chinBlock = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.24, 1.45), darkGrey);
  chinBlock.position.set(0, -0.34, -2.65);
  root.add(chinBlock);

  // Sleek tapered armored cockpit cowl + inset flush top & side dark-mirror glass windows!
  const cabinLoft = loftFuselage(
    [
      { z: -3.22, rx: 0.34, ryTop: 0.18, ryBot: 0.08, cy: 0.36, u: 0.0, chinePower: 1.6 },
      { z: -2.25, rx: 0.62, ryTop: 0.36, ryBot: 0.14, cy: 0.46, u: 0.35, chinePower: 1.5 },
      { z: -0.75, rx: 0.58, ryTop: 0.34, ryBot: 0.14, cy: 0.46, u: 0.8, chinePower: 1.5 },
      { z: -0.15, rx: 0.44, ryTop: 0.2, ryBot: 0.1, cy: 0.38, u: 1.0 },
    ],
    14
  );
  root.add(new THREE.Mesh(cabinLoft, whiteHull));

  // Sloped upper forward windshield mirror glass (flush inset!)
  const topGlass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.12, 1.12), mirrorGlass);
  topGlass.position.set(0, 0.66, -2.28);
  topGlass.rotation.x = 0.28;
  root.add(topGlass);

  // Crisp metallic center canopy divider mullion
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 1.16), whiteHull);
  mullion.position.set(0, 0.68, -2.28);
  mullion.rotation.x = 0.28;
  root.add(mullion);

  // Side recessed mirror cockpit windows along both cheeks of the tapered cabin
  addSymmetricPair(root, (s) => {
    const g = new THREE.Group();
    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.22, 1.24), mirrorGlass);
    sideGlass.position.set(s * 0.56, 0.52, -1.96);
    sideGlass.rotation.set(0, s * 0.08, s * -0.26);
    const frameBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.24, 0.07), whiteHull);
    frameBar.position.set(s * 0.57, 0.52, -1.98);
    g.add(sideGlass, frameBar);
    return g;
  });

  // Rear center mechanical vent deck between the two engine nacelles (exact ref detail!)
  const centerDeck = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.44, 1.75), darkGrey);
  centerDeck.position.set(0, 0.28, 1.28);
  root.add(centerDeck);

  // Red-orange heat-sink radiator strips on dorsal rear vent deck
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.95), i % 2 === 0 ? bronzeMetal : orangePaint);
    slat.position.set(i * 0.14, 0.52, 1.48);
    root.add(slat);
  }
  // Rear sub-vent quad exhaust louver below center deck
  const subVent = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.34), bronzeMetal);
  subVent.position.set(0, -0.02, 2.28);
  root.add(subVent);

  // 2. Huge dramatic swept-back wings with grey geometric camo blocks, orange chevrons & vertical wingtip fins!
  addSymmetricPair(root, (s) => {
    const wg = new THREE.Group();
    const wingGeo = makeBeveledPlateXZ(
      [
        [s * 1.15, -1.35],
        [s * 4.88, 2.38],
        [s * 4.62, 2.95],
        [s * 1.15, 0.92],
      ],
      0.16,
      0.04
    );
    const wing = new THREE.Mesh(wingGeo, whiteHull);
    wing.position.y = -0.02;
    wg.add(wing);

    // Dark-grey geometric camouflage panel on outer wing trailing half
    const camoGeo = makeBeveledPlateXZ(
      [
        [s * 2.1, -0.1],
        [s * 4.68, 2.38],
        [s * 4.5, 2.84],
        [s * 1.95, 0.85],
      ],
      0.03,
      0.008
    );
    const camoTop = new THREE.Mesh(camoGeo, lightGrey);
    camoTop.position.y = 0.095;
    wg.add(camoTop);

    // Bright signature ORANGE diagonal wing chevron stripe (exact ref!)
    const chevGeo = makeBeveledPlateXZ(
      [
        [s * 2.22, -0.25],
        [s * 2.74, 0.24],
        [s * 2.48, 0.72],
        [s * 1.96, 0.28],
      ],
      0.035,
      0.005
    );
    const chev = new THREE.Mesh(chevGeo, orangePaint);
    chev.position.y = 0.11;
    wg.add(chev);

    // Crisp outer wingtip angled vertical winglet fin
    const finGeo = makeBeveledFinZY(
      [
        [1.72, -0.04],
        [2.78, 0.28],
        [2.86, 0.04],
        [1.92, -0.14],
      ],
      0.06,
      0.012
    );
    const fin = new THREE.Mesh(finGeo, lightGrey);
    fin.position.set(s * 4.42, 0.06, 0);
    wg.add(fin);

    // Red trailing-edge glowing trim strip next to engine nacelle
    const redEdge = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.08), redStripMat);
    redEdge.position.set(s * 1.85, -0.02, 1.32);
    redEdge.rotation.y = s * -0.45;
    wg.add(redEdge);

    // Wing-root forward laser cannon barrel (exact ref!)
    const gunBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.65, 10), darkGrey);
    gunBase.rotation.x = Math.PI / 2;
    gunBase.position.set(s * 1.82, 0.08, -0.92);
    const gunBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 1.45, 8), bronzeMetal);
    gunBarrel.rotation.x = Math.PI / 2;
    gunBarrel.position.set(s * 1.82, 0.08, -1.88);
    wg.add(gunBase, gunBarrel);

    // Twin elevated armored engine nacelles flanking the rear vent deck
    const nacBody = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.62, 2.48), whiteHull);
    nacBody.position.set(s * 0.88, 0.36, 1.05);
    const nacCowl = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.66, 0.72), bronzeMetal);
    nacCowl.position.set(s * 0.88, 0.36, 2.08);
    const nacCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 2.3, 12), lightGrey);
    nacCap.rotation.x = Math.PI / 2;
    nacCap.scale.set(1.0, 0.45, 1.0);
    nacCap.position.set(s * 0.88, 0.66, 0.92);
    wg.add(nacBody, nacCowl, nacCap);

    return wg;
  });

  // 3. Monolithic twin rectangular glowing cyan thrusters seated flush inside the two nacelles
  const afterburners: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const thr = createIntegratedThruster({
      x: s * 0.88,
      y: 0.36,
      z: 2.44,
      radius: 0.28,
      flameColor: 0x38f2ff,
      kind: 'rect_recessed',
      bezelColor: 0x453b38,
      scaleX: 1.05,
      scaleY: 0.95,
      plumeLength: 3.9,
    });
    root.add(thr.group);
    afterburners.push(thr.flame);
  }

  // 4. Single medium-stout bespoke missile mounted FORWARD under the front chin (nothing blocking its nose!)
  const missileMeshes = attachBespokeMissiles(
    root,
    def,
    visibleMissiles,
    [{ pos: [0, -0.66, -3.38], attachOffset: [0, 0.32, 0.42] }],
    1.05
  );

  return finalizeStarshipRig(root, def, afterburners, missileMeshes, [4.75, 0.02, 2.65], [0, 0.68, -2.1]);
}

/**
 * Ship #2 (korsar_2) — Exact hard-surface match to Ref #2 (Silver & Black SR-71 Blackbird):
 * Sharp black chined needle fuselage, reflective white-silver multi-pane cockpit glass,
 * brushed chrome-silver upper delta wings, TWO massive cylindrical chrome wing nacelles
 * with black conical shock spikes & canted vertical tails, deep dark recessed circular
 * turbine cavities in back, razor-clean flat belly, and 1 sleek Mach-5 dart under belly.
 */
export function buildShip02Blackbird(def: PlaneDef, visibleMissiles: number): AircraftRig {
  const root = new THREE.Group();
  root.name = 'starship-02-blackbird';

  const obsidianBlack = makeHullMat(0x161c26, { metalness: 0.68, roughness: 0.28, clearcoat: 0.55, isStealth: true });
  const brushedSilver = makeHullMat(0xdce6f2, { metalness: 0.82, roughness: 0.22, clearcoat: 0.52 });
  const darkTitanium = makeSolidMat(0x283240, 0.84, 0.28, 0.3);
  const silverGlass = makeMirrorGlassMat(0xcbd8e8, true); // Authentic white-silver reflective SR-71 cockpit glass!

  // 1. Iconic long sculpted SR-71 fuselage (needle black nose -> wide silver dorsal mid-body)
  const fuseGeo = loftFuselage(
    [
      { z: -4.75, rx: 0.02, ryTop: 0.02, ryBot: 0.02, cy: 0.0, u: 0.0 },
      { z: -3.75, rx: 0.36, ryTop: 0.22, ryBot: 0.16, cy: 0.02, u: 0.14, flatBottom: 0.85, chinePower: 1.5 },
      { z: -2.25, rx: 0.68, ryTop: 0.42, ryBot: 0.24, cy: 0.06, u: 0.32, flatBottom: 0.9, chinePower: 1.5 },
      { z: -0.4, rx: 0.72, ryTop: 0.44, ryBot: 0.28, cy: 0.06, u: 0.55, flatBottom: 0.9, chinePower: 1.4 },
      { z: 2.35, rx: 0.62, ryTop: 0.38, ryBot: 0.24, cy: 0.04, u: 0.82, flatBottom: 0.9 },
      { z: 4.15, rx: 0.22, ryTop: 0.14, ryBot: 0.12, cy: 0.04, u: 1.0 },
    ],
    28
  );
  root.add(new THREE.Mesh(fuseGeo, obsidianBlack));

  // Nose pitot needle
  const pitot = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.026, 0.68, 8), brushedSilver);
  pitot.rotation.x = Math.PI / 2;
  pitot.position.set(0, 0.0, -5.05);
  root.add(pitot);

  // Broad black lateral SR-71 aerodynamic chines along forward fuselage
  const chinePlate = new THREE.Mesh(
    makeBeveledPlateXZ(
      [
        [0, -4.65],
        [0.88, -3.15],
        [1.12, -1.25],
        [1.08, 0.95],
        [-1.08, 0.95],
        [-1.12, -1.25],
        [-0.88, -3.15],
      ],
      0.1,
      0.03
    ),
    obsidianBlack
  );
  chinePlate.position.y = -0.02;
  root.add(chinePlate);

  // Brushed chrome-silver upper fuselage spine fairing behind cockpit (exact ref!)
  const silverSpine = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.56, 4.1, 18), brushedSilver);
  silverSpine.rotation.x = Math.PI / 2;
  silverSpine.scale.set(1.06, 0.58, 1.0);
  silverSpine.position.set(0, 0.24, 0.55);
  root.add(silverSpine);

  // Central rear dorsal pod/drone fairing with black nose cone (exact ref detail!)
  const dorsalPod = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 2.35, 16), brushedSilver);
  dorsalPod.rotation.x = Math.PI / 2;
  dorsalPod.position.set(0, 0.58, 2.05);
  const dorsalCone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.68, 16), obsidianBlack);
  dorsalCone.rotation.x = -Math.PI / 2;
  dorsalCone.position.set(0, 0.58, 0.56);
  const dorsalFin = new THREE.Mesh(
    makeBeveledFinZY([[1.55, 0.58], [3.65, 1.25], [3.75, 0.58]], 0.05, 0.01),
    obsidianBlack
  );
  root.add(dorsalPod, dorsalCone, dorsalFin);

  // Crisp black-framed reflective WHITE-SILVER SR-71 V-split multi-pane cockpit glass (flush!)
  const canopyFrame = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.52),
    obsidianBlack
  );
  canopyFrame.scale.set(1.02, 0.68, 2.55);
  canopyFrame.position.set(0, 0.26, -2.05);
  root.add(canopyFrame);

  for (const s of [-1, 1]) {
    const paneFront = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.64), silverGlass);
    paneFront.position.set(s * 0.18, 0.44, -2.42);
    paneFront.rotation.set(0.28, s * -0.22, s * -0.32);
    const paneRear = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.52), silverGlass);
    paneRear.position.set(s * 0.21, 0.46, -1.72);
    paneRear.rotation.z = s * -0.26;
    root.add(paneFront, paneRear);
  }

  // 2. Wide brushed chrome-silver upper delta wings with bold black leading-edge trim
  addSymmetricPair(root, (s) => {
    const wg = new THREE.Group();
    const blackUnderWing = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 0.72, -0.35],
          [s * 4.05, 2.52],
          [s * 3.85, 3.38],
          [s * 0.68, 3.65],
        ],
        0.14,
        0.035
      ),
      obsidianBlack
    );
    blackUnderWing.position.y = -0.02;
    wg.add(blackUnderWing);

    const silverTopWing = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 0.75, 0.12],
          [s * 3.72, 2.65],
          [s * 3.58, 3.22],
          [s * 0.72, 3.45],
        ],
        0.04,
        0.01
      ),
      brushedSilver
    );
    silverTopWing.position.y = 0.085;
    wg.add(silverTopWing);

    // Massive iconic cylindrical chrome-silver SR-71 engine nacelle on each wing!
    const nacX = s * 2.02;
    const nacBody = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.54, 3.85, 24), brushedSilver);
    nacBody.rotation.x = Math.PI / 2;
    nacBody.position.set(nacX, 0.08, 1.95);
    wg.add(nacBody);

    // Dark intake collar + iconic black supersonic conical inlet shock spike in front!
    const intakeRim = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.055, 10, 22), darkTitanium);
    intakeRim.position.set(nacX, 0.08, 0.04);
    const shockSpike = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.15, 20), obsidianBlack);
    shockSpike.rotation.x = -Math.PI / 2;
    shockSpike.position.set(nacX, 0.08, -0.35);
    wg.add(intakeRim, shockSpike);

    // Black heat-band rings around nacelle barrel
    for (const bz of [0.85, 1.85, 2.95]) {
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 0.1, 22), darkTitanium);
      band.rotation.x = Math.PI / 2;
      band.position.set(nacX, 0.08, bz);
      wg.add(band);
    }

    // Iconic inward-canted vertical SR-71 tail fin mounted right atop each nacelle!
    const tailFin = new THREE.Mesh(
      makeBeveledFinZY(
        [
          [1.65, 0.45],
          [3.15, 1.72],
          [3.88, 1.72],
          [3.65, 0.45],
        ],
        0.06,
        0.014
      ),
      obsidianBlack
    );
    tailFin.position.set(nacX, 0.0, 0);
    tailFin.rotation.z = s * 0.24; // canted slightly inward just like real SR-71!
    wg.add(tailFin);

    return wg;
  });

  // 3. Deep dark recessed circular turbine cavities integrated into BOTH SR-71 rear nacelles!
  const afterburners: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const thr = createIntegratedThruster({
      x: s * 2.02,
      y: 0.08,
      z: 3.88,
      radius: 0.44,
      flameColor: 0xff8a3d,
      kind: 'round_recessed',
      bezelColor: 0x202732,
      plumeLength: 3.85,
    });
    root.add(thr.group);
    afterburners.push(thr.flame);
  }

  // 4. Single sleek black/silver SR-71 Mach-5 needle missile cleanly tucked under flat belly centerline!
  const missileMeshes = attachBespokeMissiles(
    root,
    def,
    visibleMissiles,
    [{ pos: [0, -0.52, -0.45], attachOffset: [0, 0.3, 0] }],
    1.0
  );

  return finalizeStarshipRig(root, def, afterburners, missileMeshes, [3.95, 0.0, 2.95], [0, 0.52, -2.05]);
}

/**
 * Ship #3 (typhoon_s) — Exact hard-surface match to Ref #3:
 * Crimson-red & pearl-white long-nose racing starfighter with elevated bridge canopy,
 * curved side-pods flanking twin glowing electric-cyan forward intakes, twin deep
 * recessed rear thruster cavities, and 2 crimson/white spear missiles under wings.
 */
export function buildShip03CrimsonSpear(def: PlaneDef, visibleMissiles: number): AircraftRig {
  const root = new THREE.Group();
  root.name = 'starship-03-crimson-spear';

  const crimson = makeHullMat(0xa81220, { metalness: 0.46, roughness: 0.24, clearcoat: 0.68, panelStep: 48 });
  const pearlWhite = makeHullMat(0xe8eef5, { metalness: 0.36, roughness: 0.28, clearcoat: 0.55 });
  const gunmetal = makeSolidMat(0x232b38, 0.8, 0.28, 0.28);
  const cyanGlow = makeGlowMat(0x38efff, 1.15);
  const mirrorGlass = makeMirrorGlassMat(0x070e1c);

  // 1. Razor-sleek elongated crimson & white needle nose fuselage
  const fuseGeo = loftFuselage(
    [
      { z: -4.95, rx: 0.05, ryTop: 0.04, ryBot: 0.04, cy: 0.0, u: 0.0 },
      { z: -3.45, rx: 0.38, ryTop: 0.16, ryBot: 0.14, cy: 0.0, u: 0.18, flatBottom: 0.7, chinePower: 1.6 },
      { z: -1.45, rx: 0.72, ryTop: 0.32, ryBot: 0.26, cy: 0.02, u: 0.42, flatBottom: 0.7, chinePower: 1.5 },
      { z: 0.85, rx: 0.94, ryTop: 0.48, ryBot: 0.42, cy: 0.04, u: 0.68, flatBottom: 0.6 },
      { z: 3.15, rx: 0.82, ryTop: 0.38, ryBot: 0.32, cy: 0.04, u: 0.9 },
      { z: 4.35, rx: 0.42, ryTop: 0.16, ryBot: 0.14, cy: 0.04, u: 1.0 },
    ],
    26
  );
  root.add(new THREE.Mesh(fuseGeo, crimson));

  // Crisp pearl-white dorsal racing stripe & mechanical spine detail along the needle nose
  const whiteNoseStripe = new THREE.Mesh(
    makeBeveledPlateXZ(
      [
        [-0.14, -4.5],
        [0.14, -4.5],
        [0.36, -1.2],
        [0.44, 0.5],
        [-0.44, 0.5],
        [-0.36, -1.2],
      ],
      0.06,
      0.015
    ),
    pearlWhite
  );
  whiteNoseStripe.position.y = 0.24;
  root.add(whiteNoseStripe);

  const spineChannel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 2.95), gunmetal);
  spineChannel.position.set(0, 0.3, -2.25);
  root.add(spineChannel);

  // Sleek aerodynamic tapered crimson-and-white bridge canopy + flush dark mirror glass (no brick box!)
  const bridgeLoft = loftFuselage(
    [
      { z: -0.35, rx: 0.36, ryTop: 0.14, ryBot: 0.08, cy: 0.36, u: 0.0, chinePower: 1.6 },
      { z: 0.55, rx: 0.56, ryTop: 0.34, ryBot: 0.14, cy: 0.46, u: 0.38, chinePower: 1.5 },
      { z: 1.75, rx: 0.52, ryTop: 0.3, ryBot: 0.14, cy: 0.44, u: 0.82, chinePower: 1.5 },
      { z: 2.35, rx: 0.32, ryTop: 0.16, ryBot: 0.08, cy: 0.36, u: 1.0 },
    ],
    14
  );
  root.add(new THREE.Mesh(bridgeLoft, crimson));

  const bridgeGlass = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mirrorGlass
  );
  bridgeGlass.scale.set(0.95, 0.62, 2.05);
  bridgeGlass.position.set(0, 0.52, 0.32);
  const bridgeRoofTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 1.15), pearlWhite);
  bridgeRoofTrim.position.set(0, 0.74, 1.25);
  root.add(bridgeGlass, bridgeRoofTrim);

  // Forward small red nose canards
  addSymmetricPair(root, (s) => {
    const canard = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 0.24, -4.1],
          [s * 0.88, -3.55],
          [s * 0.75, -3.15],
          [s * 0.32, -3.35],
        ],
        0.07,
        0.015
      ),
      crimson
    );
    canard.position.y = -0.02;
    return canard;
  });

  // 2. Sculpted boomerang crimson/white side wing-pods flanking glowing electric-cyan nacelles!
  addSymmetricPair(root, (s) => {
    const pod = new THREE.Group();

    // Curved connecting wing bridge + sleek swept outer blade
    const wingPlate = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 0.76, 0.55],
          [s * 2.55, 0.25],
          [s * 2.95, 2.85],
          [s * 2.25, 3.85],
          [s * 0.75, 3.25],
        ],
        0.16,
        0.04
      ),
      crimson
    );
    wingPlate.position.y = 0.02;
    pod.add(wingPlate);

    // Crisp pearl-white angular trim accent along outer wing leading edge
    const trim = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 1.45, 0.55],
          [s * 2.48, 0.42],
          [s * 2.75, 2.65],
          [s * 2.2, 2.95],
        ],
        0.04,
        0.008
      ),
      pearlWhite
    );
    trim.position.y = 0.12;
    pod.add(trim);

    // Sculpted side engine pod with brilliant electric-cyan glowing forward intake (exact ref!)
    const podTube = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 2.95, 18), gunmetal);
    podTube.rotation.x = Math.PI / 2;
    podTube.position.set(s * 1.88, -0.04, 1.85);
    const podCowl = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 1.65, 16), crimson);
    podCowl.rotation.x = Math.PI / 2;
    podCowl.position.set(s * 1.88, 0.02, 2.45);
    const cyanIntake = new THREE.Mesh(new THREE.ConeGeometry(0.31, 0.85, 16), cyanGlow);
    cyanIntake.rotation.x = -Math.PI / 2;
    cyanIntake.position.set(s * 1.88, -0.04, 0.15);
    const intakeBezel = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.045, 8, 18), pearlWhite);
    intakeBezel.position.set(s * 1.88, -0.04, 0.56);
    pod.add(podTube, podCowl, cyanIntake, intakeBezel);

    // Swept dorsal tail stabilizer fin on each rear flank
    const fin = new THREE.Mesh(
      makeBeveledFinZY([[1.55, 0.15], [3.55, 0.72], [3.85, 0.12]], 0.06, 0.012),
      crimson
    );
    fin.position.set(s * 1.15, 0.08, 0);
    fin.rotation.z = s * -0.42;
    pod.add(fin);

    return pod;
  });

  // 3. Twin deep recessed rear thruster cavities integrated monolithically into the rear hull!
  const afterburners: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const thr = createIntegratedThruster({
      x: s * 0.78,
      y: 0.04,
      z: 3.72,
      radius: 0.34,
      flameColor: 0x38e8ff,
      kind: 'round_recessed',
      bezelColor: 0x222936,
      plumeLength: 3.85,
    });
    root.add(thr.group);
    afterburners.push(thr.flame);
  }

  // 4. Crimson/white spear missiles tucked cleanly beneath the side wing-pods
  const missileMeshes = attachBespokeMissiles(
    root,
    def,
    visibleMissiles,
    [
      { pos: [-1.52, -0.44, 1.35], attachOffset: [0, 0.38, 0] },
      { pos: [1.52, -0.44, 1.35], attachOffset: [0, 0.38, 0] },
      { pos: [-2.28, -0.42, 1.85], attachOffset: [0, 0.36, 0] },
      { pos: [2.28, -0.42, 1.85], attachOffset: [0, 0.36, 0] },
    ],
    0.94
  );

  return finalizeStarshipRig(root, def, afterburners, missileMeshes, [2.85, 0.04, 2.65], [0, 0.72, 0.35]);
}

/**
 * Ship #4 (yastreb_m) — Exact hard-surface match to Ref #4 (Red & White X-Wing Starfighter):
 * Crisp elongated stepped red-and-white nose, angled trapezoidal dark-mirror cockpit with
 * red frame mullions, 4 beveled X-formation wings with red trapezoid panels, 4 unique red/white
 * proton torpedoes mounted flush right on the 4 wingtips, and 1 massive central rear turbine.
 */
export function buildShip04XWing(def: PlaneDef, visibleMissiles: number): AircraftRig {
  const root = new THREE.Group();
  root.name = 'starship-04-xwing';

  const crimson = makeHullMat(0xc81d25, { metalness: 0.36, roughness: 0.28, clearcoat: 0.52 });
  const crispWhite = makeHullMat(0xeef2f6, { metalness: 0.3, roughness: 0.3, clearcoat: 0.45 });
  const lightSteel = makeHullMat(0xaeb8c4, { metalness: 0.52, roughness: 0.32, clearcoat: 0.35 });
  const gunmetal = makeSolidMat(0x2d343e, 0.78, 0.32, 0.22);
  const darkCasing = makeSolidMat(0x1b2029, 0.72, 0.38, 0.18);
  const mirrorGlass = makeMirrorGlassMat(0x0b1424);

  // 1. Iconic elongated faceted hexagonal X-Wing fuselage (tapered red-and-white nose -> hexagonal rear bulkhead)
  const noseGeo = loftFuselage(
    [
      { z: -4.65, rx: 0.28, ryTop: 0.24, ryBot: 0.24, cy: 0.0, u: 0.0 },
      { z: -3.25, rx: 0.54, ryTop: 0.4, ryBot: 0.36, cy: 0.0, u: 0.22 },
      { z: -0.45, rx: 0.78, ryTop: 0.56, ryBot: 0.52, cy: 0.0, u: 0.58 },
      { z: 2.35, rx: 0.92, ryTop: 0.68, ryBot: 0.64, cy: 0.0, u: 0.88 },
      { z: 3.15, rx: 0.92, ryTop: 0.68, ryBot: 0.64, cy: 0.0, u: 1.0 },
    ],
    6
  );
  root.add(new THREE.Mesh(noseGeo, crimson));

  // Crisp white longitudinal twin cheek stripes & nose chin bumper (exact ref!)
  addSymmetricPair(root, (s) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 6.2), crispWhite);
    stripe.position.set(s * 0.62, 0.22, -0.85);
    stripe.rotation.y = s * -0.075;
    return stripe;
  });
  const noseBumper = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.28, 0.52), lightSteel);
  noseBumper.position.set(0, -0.22, -4.45);
  root.add(noseBumper);

  // Angled faceted red-framed dark-mirror cockpit canopy (inset into fuselage!)
  const canopyBase = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.44, 1.92), crimson);
  canopyBase.position.set(0, 0.58, 0.95);
  const canopyGlass = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.26, 1.48), mirrorGlass);
  canopyGlass.position.set(0, 0.76, 0.92);
  canopyGlass.rotation.x = 0.12;
  const centerRib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.29, 1.52), crimson);
  centerRib.position.set(0, 0.77, 0.92);
  centerRib.rotation.x = 0.12;
  const crossRib = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.29, 0.07), crimson);
  crossRib.position.set(0, 0.79, 0.88);
  root.add(canopyBase, canopyGlass, centerRib, crossRib);

  // Armored hexagonal rear engine bulkhead + central protruding dark reactor housing (exact ref!)
  const rearFrame = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.42, 6), lightSteel);
  rearFrame.rotation.x = Math.PI / 2;
  rearFrame.rotation.y = Math.PI / 6;
  rearFrame.position.set(0, 0.0, 3.22);
  const rearCoreBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.98, 0.62), darkCasing);
  rearCoreBox.position.set(0, 0.0, 3.45);
  const topVentBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.58), gunmetal);
  topVentBox.position.set(0, 0.56, 3.42);
  root.add(rearFrame, rearCoreBox, topVentBox);

  // 2. FOUR razor-crisp beveled X-formation wings with bold crimson trapezoid inlays!
  const wingTipHardpoints: { pos: [number, number, number]; attachOffset: [number, number, number]; collarOnly: boolean }[] = [];
  const xConfigs: { s: 1 | -1; v: 1 | -1 }[] = [
    { s: -1, v: 1 },
    { s: 1, v: 1 },
    { s: -1, v: -1 },
    { s: 1, v: -1 },
  ];

  const wingGeoR = makeBeveledPlateXZ(
    [
      [0.0, -0.78],
      [3.35, -0.25],
      [3.35, 0.62],
      [0.0, 0.92],
    ],
    0.13,
    0.03
  );
  const redPanelR = makeBeveledPlateXZ(
    [
      [0.85, -0.52],
      [2.95, -0.14],
      [2.95, 0.44],
      [0.85, 0.68],
    ],
    0.03,
    0.006
  );

  for (const { s, v } of xConfigs) {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.84, v * 0.22, 1.85);
    const angle = v * 0.34; // ~20 deg crisp X-wing splay!
    pivot.rotation.z = s * angle;

    const wMesh = new THREE.Mesh(wingGeoR, crispWhite);
    if (s < 0) wMesh.scale.x = -1;
    pivot.add(wMesh);

    const pTop = new THREE.Mesh(redPanelR, crimson);
    if (s < 0) pTop.scale.x = -1;
    pTop.position.y = 0.08;
    const pBot = pTop.clone();
    pBot.position.y = -0.08;
    pivot.add(pTop, pBot);

    // Wing-root mechanical detail louver
    const greeble = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.2, 0.72), lightSteel);
    greeble.position.set(s * 0.44, 0, 0.08);
    pivot.add(greeble);

    // Wingtip mounting pod (holds the missile flush right on the tip!)
    const tipPod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.78, 12), lightSteel);
    tipPod.rotation.x = Math.PI / 2;
    tipPod.position.set(s * 3.35, 0, 0.16);
    pivot.add(tipPod);

    root.add(pivot);

    // Compute exact world position of this wingtip mount (fixing sign so lower wings stay at -Y!)
    const splayAbs = Math.abs(angle);
    const tipX = s * (0.84 + Math.cos(splayAbs) * 3.35);
    const tipY = v * (0.22 + Math.sin(splayAbs) * 3.35);
    const tipZ = 1.85 - 0.12;
    wingTipHardpoints.push({ pos: [tipX, tipY, tipZ], attachOffset: [0, 0, 0], collarOnly: true });
  }

  // 3. ONE massive deep recessed central rear turbine strictly dead-center (x=0, y=0)!
  const thr = createIntegratedThruster({
    x: 0,
    y: 0.0,
    z: 3.76,
    radius: 0.48,
    flameColor: 0xff6b4a,
    kind: 'triple_turbine',
    bezelColor: 0x3b434f,
    plumeLength: 4.0,
  });
  root.add(thr.group);

  // 4. 4 unique red-and-white proton torpedoes mounted flush right on the 4 X-wing tips!
  const missileMeshes = attachBespokeMissiles(root, def, visibleMissiles, wingTipHardpoints, 0.96);

  return finalizeStarshipRig(root, def, [thr.flame], missileMeshes, [4.02, 1.35, 2.05], [0, 0.78, 0.92]);
}

/**
 * Ship #5 (valkyrie_gt) — Exact hard-surface match to Ref #5:
 * Faceted metallic titanium-grey stealth interceptor with twin forward cheek intakes,
 * flush dark-mirror cockpit, wide swept-back panel-lined wings, twin long upward-swept
 * parallel tail booms, ultra-narrow rear stealth exhaust slot + luminous wake trail,
 * and 4 medium stealth missiles tucked flush under the wings.
 */
export function buildShip05Valkyrie(def: PlaneDef, visibleMissiles: number): AircraftRig {
  const root = new THREE.Group();
  root.name = 'starship-05-valkyrie';

  const satinSteel = makeHullMat(0x9ca7b5, { metalness: 0.62, roughness: 0.3, clearcoat: 0.4, panelStep: 48 });
  const darkArmor = makeHullMat(0x505a68, { metalness: 0.72, roughness: 0.32, clearcoat: 0.32, isStealth: true });
  const gunmetal = makeSolidMat(0x28303b, 0.84, 0.28, 0.22);
  const mirrorGlass = makeMirrorGlassMat(0x090f1a);

  // 1. Razor-faceted stealth interceptor fuselage
  const fuseGeo = loftFuselage(
    [
      { z: -4.25, rx: 0.14, ryTop: 0.12, ryBot: 0.1, cy: -0.02, u: 0.0, flatBottom: 0.85, chinePower: 1.7 },
      { z: -2.65, rx: 0.56, ryTop: 0.38, ryBot: 0.24, cy: 0.02, u: 0.22, flatBottom: 0.85, chinePower: 1.7 },
      { z: -0.45, rx: 1.18, ryTop: 0.52, ryBot: 0.34, cy: 0.04, u: 0.52, flatBottom: 0.85, chinePower: 1.6 },
      { z: 1.65, rx: 1.05, ryTop: 0.44, ryBot: 0.28, cy: 0.04, u: 0.82, flatBottom: 0.85 },
      { z: 2.35, rx: 0.68, ryTop: 0.26, ryBot: 0.18, cy: 0.06, u: 1.0, flatBottom: 0.9 },
    ],
    24
  );
  root.add(new THREE.Mesh(fuseGeo, satinSteel));

  // Raised angular dorsal spine ridge & nose chin twin cannons
  const spine = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 3.85), darkArmor);
  spine.position.set(0, 0.42, 0.2);
  root.add(spine);

  const noseGun = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.95, 8), gunmetal);
  noseGun.rotation.x = Math.PI / 2;
  noseGun.position.set(0, -0.14, -4.45);
  root.add(noseGun);

  // Flush angular stealth dark-mirror cockpit canopy
  const canopyMeshObj = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mirrorGlass
  );
  canopyMeshObj.scale.set(0.92, 0.72, 2.55);
  canopyMeshObj.position.set(0, 0.34, -2.05);
  const canopyBow = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.032, 8, 20, Math.PI), darkArmor);
  canopyBow.position.set(0, 0.36, -2.42);
  canopyBow.rotation.x = -0.35;
  root.add(canopyMeshObj, canopyBow);

  // 2. Angular forward cheek air intakes + wide swept stealth wings + twin long rear tail booms!
  addSymmetricPair(root, (s) => {
    const side = new THREE.Group();

    // Forward faceted polygonal air intake box on both cheeks (exact ref!)
    const intakeShell = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.48, 2.25), darkArmor);
    intakeShell.position.set(s * 1.18, 0.12, -0.65);
    intakeShell.rotation.y = s * -0.18;
    const intakeMouth = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.12), gunmetal);
    intakeMouth.position.set(s * 1.24, 0.12, -1.78);
    intakeMouth.rotation.y = s * -0.18;
    side.add(intakeShell, intakeMouth);

    // Wide razor-swept stealth main wing with armor root blend & leading-edge gun
    const wing = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 1.05, -0.95],
          [s * 4.78, 1.38],
          [s * 4.55, 1.88],
          [s * 1.05, 1.28],
        ],
        0.13,
        0.035
      ),
      satinSteel
    );
    wing.position.y = -0.02;
    wing.rotation.z = s * -0.04;
    side.add(wing);

    const wingPanel = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 1.45, -0.45],
          [s * 4.25, 1.32],
          [s * 4.1, 1.65],
          [s * 1.45, 0.95],
        ],
        0.03,
        0.008
      ),
      darkArmor
    );
    wingPanel.position.y = 0.08;
    wingPanel.rotation.z = s * -0.04;
    side.add(wingPanel);

    const wingGun = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.15, 8), gunmetal);
    wingGun.rotation.x = Math.PI / 2;
    wingGun.position.set(s * 2.05, -0.06, -0.68);
    side.add(wingGun);

    // Iconic TWIN long sleek upward-swept rear tail booms + outer stealth vertical fins (exact ref!)
    const boom = new THREE.Mesh(
      makeBeveledFinZY(
        [
          [0.65, 0.18],
          [4.05, 0.82],
          [4.15, 0.64],
          [1.45, 0.02],
        ],
        0.14,
        0.025
      ),
      satinSteel
    );
    boom.position.set(s * 0.56, 0.08, 0);
    boom.rotation.z = s * -0.14;
    side.add(boom);

    const vTail = new THREE.Mesh(
      makeBeveledFinZY(
        [
          [1.65, 0.25],
          [2.75, 1.38],
          [3.12, 1.32],
          [2.55, 0.22],
        ],
        0.055,
        0.012
      ),
      darkArmor
    );
    vTail.position.set(s * 0.85, 0.05, 0);
    vTail.rotation.z = s * -0.32;
    side.add(vTail);

    return side;
  });

  // 3. Ultra-narrow sleek recessed rear stealth exhaust slot + LONG luminous wake trail (exact user request!)
  const thr = createIntegratedThruster({
    x: 0,
    y: 0.08,
    z: 2.34,
    radius: 0.34,
    flameColor: 0xa78bfa,
    kind: 'narrow_slit',
    bezelColor: 0x262f3c,
    wakeTrail: true,
    plumeLength: 4.2,
  });
  root.add(thr.group);

  // 4. 4 medium adapted stealth missiles tucked flush beneath the swept wings
  const missileMeshes = attachBespokeMissiles(
    root,
    def,
    visibleMissiles,
    [
      { pos: [-1.85, -0.34, 0.38], attachOffset: [0, 0.28, 0] },
      { pos: [1.85, -0.34, 0.38], attachOffset: [0, 0.28, 0] },
      { pos: [-2.95, -0.4, 0.88], attachOffset: [0, 0.28, 0] },
      { pos: [2.95, -0.4, 0.88], attachOffset: [0, 0.28, 0] },
    ],
    0.92
  );

  return finalizeStarshipRig(root, def, [thr.flame], missileMeshes, [4.65, -0.16, 1.65], [0, 0.56, -2.0]);
}
