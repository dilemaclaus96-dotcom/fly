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
 * Ship #6 (buran_9) — Exact hard-surface match to Ref #6 (ship_6.png):
 * Dark navy & steel-blue heavy armored orbital striker with pearl-silver upper prow,
 * electric-blue glowing forward energy vents, tiered wraparound front & side mirror
 * windows, flared heavy side armor pods with side-mounted medium missiles, twin tall
 * rear tail stabilizers, and ONE deep recessed central rear thruster cavity.
 */
export function buildShip06Buran(def: PlaneDef, visibleMissiles: number): AircraftRig {
  const root = new THREE.Group();
  root.name = 'starship-06-buran';

  const navyArmor = makeHullMat(0x1e3556, { metalness: 0.56, roughness: 0.28, clearcoat: 0.5 });
  const steelBlue = makeHullMat(0x365278, { metalness: 0.62, roughness: 0.28, clearcoat: 0.48 });
  const silverProw = makeHullMat(0xdce5f0, { metalness: 0.58, roughness: 0.26, clearcoat: 0.55 });
  const darkSlate = makeSolidMat(0x162133, 0.78, 0.32, 0.28);
  const blueGlow = makeGlowMat(0x38c8ff, 1.25);
  const blueGlass = makeMirrorGlassMat(0x0c2444);

  // 1. Heavy faceted angular armored hull
  const fuseGeo = loftFuselage(
    [
      { z: -4.65, rx: 0.24, ryTop: 0.14, ryBot: 0.14, cy: -0.06, u: 0.0, flatBottom: 0.85, chinePower: 1.6 },
      { z: -2.85, rx: 1.15, ryTop: 0.44, ryBot: 0.34, cy: -0.02, u: 0.25, flatBottom: 0.85, chinePower: 1.5 },
      { z: -0.25, rx: 1.48, ryTop: 0.72, ryBot: 0.46, cy: 0.04, u: 0.55, flatBottom: 0.85, chinePower: 1.4 },
      { z: 2.35, rx: 1.18, ryTop: 0.62, ryBot: 0.42, cy: 0.06, u: 0.8, flatBottom: 0.85 },
      { z: 4.15, rx: 0.88, ryTop: 0.48, ryBot: 0.38, cy: 0.08, u: 1.0, flatBottom: 0.85 },
    ],
    20
  );
  root.add(new THREE.Mesh(fuseGeo, navyArmor));

  // Signature pearl-silver armored prow hood sloped flush along the nose (no flat diving board!)
  const prowLoft = loftFuselage(
    [
      { z: -4.55, rx: 0.22, ryTop: 0.1, ryBot: 0.04, cy: 0.05, u: 0.0, chinePower: 1.6 },
      { z: -3.2, rx: 0.96, ryTop: 0.24, ryBot: 0.06, cy: 0.26, u: 0.45, chinePower: 1.5 },
      { z: -1.75, rx: 0.86, ryTop: 0.18, ryBot: 0.06, cy: 0.44, u: 1.0, chinePower: 1.4 },
    ],
    14
  );
  root.add(new THREE.Mesh(prowLoft, silverProw));

  // Glowing electric-blue nose energy core slit tucked flush under the sloped prow
  const noseGlow = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 0.42), blueGlow);
  noseGlow.position.set(0, -0.02, -3.55);
  root.add(noseGlow);

  // Sleek low-profile sloped armored dorsal bridge with wraparound FRONT + SIDE mirror windows!
  const bridgeLoft = loftFuselage(
    [
      { z: -1.95, rx: 0.56, ryTop: 0.2, ryBot: 0.08, cy: 0.46, u: 0.0, chinePower: 1.6 },
      { z: -0.95, rx: 0.78, ryTop: 0.34, ryBot: 0.12, cy: 0.62, u: 0.32, chinePower: 1.5 },
      { z: 1.15, rx: 0.72, ryTop: 0.32, ryBot: 0.12, cy: 0.62, u: 0.82, chinePower: 1.5 },
      { z: 2.05, rx: 0.48, ryTop: 0.18, ryBot: 0.08, cy: 0.52, u: 1.0 },
    ],
    16
  );
  root.add(new THREE.Mesh(bridgeLoft, steelBlue));

  const frontWindow = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.22, 0.68), blueGlass);
  frontWindow.position.set(0, 0.62, -1.62);
  frontWindow.rotation.x = 0.42;
  root.add(frontWindow);

  // Segmented tiered side mirror windows inset flush along BOTH flanks of the bridge
  addSymmetricPair(root, (s) => {
    const wg = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const pane = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.56), blueGlass);
      pane.position.set(s * 0.7, 0.64, -0.92 + i * 0.72);
      pane.rotation.z = s * -0.28;
      wg.add(pane);
    }
    return wg;
  });

  // 2. Flared heavy armored side wing-pods with glowing electric-blue front plasma vents + twin tall rear tails!
  addSymmetricPair(root, (s) => {
    const side = new THREE.Group();

    // Thick beveled flared side armor wing-pod (exact ref!)
    const podMain = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 1.12, -1.85],
          [s * 2.58, -1.05],
          [s * 2.75, 1.35],
          [s * 1.15, 2.15],
        ],
        0.46,
        0.08
      ),
      navyArmor
    );
    podMain.position.y = -0.08;
    side.add(podMain);

    const podArmorCap = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 1.38, -1.55],
          [s * 2.42, -0.85],
          [s * 2.52, 1.12],
          [s * 1.38, 1.65],
        ],
        0.12,
        0.03
      ),
      steelBlue
    );
    podArmorCap.position.y = 0.2;
    side.add(podArmorCap);

    // Forward pointed wing-blade + electric-blue glowing cheek plasma vent!
    const frontBlade = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 1.55, -2.55],
          [s * 2.48, -1.75],
          [s * 2.28, -0.92],
          [s * 1.35, -1.52],
        ],
        0.16,
        0.04
      ),
      steelBlue
    );
    frontBlade.position.y = -0.08;
    side.add(frontBlade);

    const sideGlow = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.28), blueGlow);
    sideGlow.position.set(s * 1.98, -0.02, -1.58);
    sideGlow.rotation.y = s * -0.4;
    side.add(sideGlow);

    // Twin tall swept rear vertical tail stabilizers with outward-canted armored strakes (exact ref!)
    const rearTail = new THREE.Mesh(
      makeBeveledFinZY(
        [
          [2.25, 0.18],
          [3.75, 1.48],
          [4.38, 1.42],
          [4.05, 0.12],
        ],
        0.14,
        0.028
      ),
      navyArmor
    );
    rearTail.position.set(s * 0.88, 0.06, 0);
    rearTail.rotation.z = s * -0.22;
    side.add(rearTail);

    const tailTrim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 1.25), blueGlow);
    tailTrim.position.set(s * 1.02, 0.65, 3.45);
    tailTrim.rotation.x = 0.55;
    side.add(tailTrim);

    return side;
  });

  // Armored rear thruster bulkhead enclosing the single central deep cavity (monolithic — ZERO floating!)
  const rearBlock = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.96, 0.85), darkSlate);
  rearBlock.position.set(0, 0.08, 3.85);
  root.add(rearBlock);

  // 3. ONE massive deep recessed central rear thruster cavity
  const thr = createIntegratedThruster({
    x: 0,
    y: 0.08,
    z: 4.26,
    radius: 0.44,
    flameColor: 0x38d9ff,
    kind: 'round_recessed',
    bezelColor: 0x1e293b,
    plumeLength: 4.0,
  });
  root.add(thr.group);

  // 4. Medium heavy missiles side-mounted right on the lower-outer edges of the side wing-pods!
  const missileMeshes = attachBespokeMissiles(
    root,
    def,
    visibleMissiles,
    [
      { pos: [-2.72, -0.32, 0.15], attachOffset: [0.32, 0.16, 0] },
      { pos: [2.72, -0.32, 0.15], attachOffset: [-0.32, 0.16, 0] },
      { pos: [-2.82, -0.28, 1.15], attachOffset: [0.32, 0.16, 0] },
      { pos: [2.82, -0.28, 1.15], attachOffset: [-0.32, 0.16, 0] },
    ],
    0.92
  );

  return finalizeStarshipRig(root, def, [thr.flame], missileMeshes, [2.75, -0.05, 1.25], [0, 0.78, -1.25]);
}

/**
 * Ship #7 (phantom_x) — Exact hard-surface match to Ref #7:
 * Matte obsidian-black & electric-cyan tactical fighter with flush front black-mirror
 * fighter cockpit, angular mid-wings with glowing cyan emitter circles, TWO HUGE RAISED
 * CYLINDRICAL MATTE-BLACK TITANIUM MECHANICAL TURBINE BARRELS at top-rear (y=+0.58),
 * and 4 matte-black/cyan stealth rail missiles tucked cleanly beneath wings on twin struts.
 */
export function buildShip07Phantom(def: PlaneDef, visibleMissiles: number): AircraftRig {
  const root = new THREE.Group();
  root.name = 'starship-07-phantom';

  const matteBlack = makeHullMat(0x1c222d, { metalness: 0.58, roughness: 0.34, clearcoat: 0.32, isStealth: true });
  const charcoalArmor = makeSolidMat(0x2b3342, 0.72, 0.34, 0.25);
  const darkMetal = makeSolidMat(0x141922, 0.84, 0.3, 0.22);
  const cyanPaint = makeSolidMat(0x0ea5e9, 0.32, 0.22, 0.65);
  const cyanGlow = makeGlowMat(0x22e8ff, 1.2);
  const mirrorGlass = makeMirrorGlassMat(0x060a12);

  // 1. Sleek matte-black armored tactical fighter fuselage
  const fuseGeo = loftFuselage(
    [
      { z: -4.65, rx: 0.08, ryTop: 0.08, ryBot: 0.08, cy: -0.04, u: 0.0, flatBottom: 0.85, chinePower: 1.5 },
      { z: -3.05, rx: 0.62, ryTop: 0.42, ryBot: 0.32, cy: -0.02, u: 0.24, flatBottom: 0.85, chinePower: 1.4 },
      { z: -0.45, rx: 0.88, ryTop: 0.56, ryBot: 0.44, cy: 0.02, u: 0.56, flatBottom: 0.85 },
      { z: 2.45, rx: 0.82, ryTop: 0.48, ryBot: 0.38, cy: 0.04, u: 0.86, flatBottom: 0.85 },
      { z: 3.45, rx: 0.58, ryTop: 0.34, ryBot: 0.26, cy: 0.04, u: 1.0, flatBottom: 0.85 },
    ],
    24
  );
  root.add(new THREE.Mesh(fuseGeo, matteBlack));

  // Flush front fighter black-mirror cockpit glass with crisp matte-charcoal rim (exact ref!)
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    mirrorGlass
  );
  canopy.scale.set(1.06, 0.68, 2.75);
  canopy.position.set(0, 0.32, -1.65);
  const canopyArch = new THREE.Mesh(new THREE.TorusGeometry(0.57, 0.045, 8, 20, Math.PI), charcoalArmor);
  canopyArch.position.set(0, 0.36, -1.35);
  canopyArch.rotation.x = -0.15;
  root.add(canopy, canopyArch);

  // Cyan forward cheek trim strips on nose (exact ref!)
  addSymmetricPair(root, (s) => {
    const g = new THREE.Group();
    const noseCyan = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.92), cyanGlow);
    noseCyan.position.set(s * 0.48, 0.04, -3.55);
    noseCyan.rotation.y = s * -0.26;
    const midCyan = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.65), cyanPaint);
    midCyan.position.set(s * 0.88, 0.12, -0.55);
    g.add(noseCyan, midCyan);
    return g;
  });

  // 2. Angular compact tactical mid-wings with cyan emitter pods + HUGE RAISED TWIN REAR TURBINES!
  addSymmetricPair(root, (s) => {
    const wg = new THREE.Group();

    // Swept angular matte-black mid-wing
    const wing = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 0.82, -0.45],
          [s * 3.55, 0.85],
          [s * 3.45, 1.85],
          [s * 0.82, 1.75],
        ],
        0.22,
        0.045
      ),
      matteBlack
    );
    wing.position.y = -0.02;
    wg.add(wing);

    // Raised cyan armor pad & circular glowing cyan emitter ring on wing shoulder (exact ref!)
    const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.24, 1.25), charcoalArmor);
    shoulder.position.set(s * 1.48, 0.14, 0.72);
    const cyanPad = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.62), cyanPaint);
    cyanPad.position.set(s * 1.56, 0.28, 0.78);
    const emitterRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 16), cyanGlow);
    emitterRing.rotation.x = Math.PI / 2;
    emitterRing.position.set(s * 2.15, 0.12, 0.55);
    wg.add(shoulder, cyanPad, emitterRing);

    // Wingtip armored gun block
    const tipBlock = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 1.05), darkMetal);
    tipBlock.position.set(s * 3.55, -0.02, 1.32);
    wg.add(tipBlock);

    // HUGE RAISED CYLINDRICAL MATTE-BLACK TITANIUM MECHANICAL TURBINE BARREL ON TOP-REAR (exact ref!)
    const turbX = s * 0.82;
    const turbY = 0.56;
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 1.65), darkMetal);
    pylon.position.set(turbX * 0.82, 0.34, 2.65);
    const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.55, 10), charcoalArmor);
    conduit.rotation.x = Math.PI / 2;
    conduit.position.set(turbX * 0.92, 0.3, 1.55);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.95, 22), charcoalArmor);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(turbX, turbY, 3.22);
    // Ribbed mechanical cooling rings around the turbine barrel
    for (const rz of [2.52, 2.92, 3.32, 3.72]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 8, 22), darkMetal);
      rib.position.set(turbX, turbY, rz);
      wg.add(rib);
    }
    // Small stabilizer fin protruding horizontally from outside of turbine barrel
    const stab = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 1.15, 2.65],
          [s * 1.95, 3.55],
          [s * 1.75, 4.02],
          [s * 1.15, 3.92],
        ],
        0.07,
        0.015
      ),
      matteBlack
    );
    stab.position.y = turbY - 0.14;
    wg.add(pylon, conduit, barrel, stab);

    return wg;
  });

  // 3. Twin recessed deep turbine cavities seated DEAD-CENTER inside the two raised upper barrels!
  const afterburners: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const thr = createIntegratedThruster({
      x: s * 0.82,
      y: 0.56,
      z: 4.2,
      radius: 0.38,
      flameColor: 0x22e8ff,
      kind: 'round_recessed',
      bezelColor: 0x161c26,
      plumeLength: 3.95,
    });
    root.add(thr.group);
    afterburners.push(thr.flame);
  }

  // 4. 4 matte-black & cyan stealth rail missiles cleanly under wings on slim twin micro-struts
  const missileMeshes = attachBespokeMissiles(
    root,
    def,
    visibleMissiles,
    [
      { pos: [-1.72, -0.44, 0.92], attachOffset: [0, 0.32, 0] },
      { pos: [1.72, -0.44, 0.92], attachOffset: [0, 0.32, 0] },
      { pos: [-2.68, -0.44, 1.25], attachOffset: [0, 0.32, 0] },
      { pos: [2.68, -0.44, 1.25], attachOffset: [0, 0.32, 0] },
    ],
    0.92
  );

  return finalizeStarshipRig(root, def, afterburners, missileMeshes, [3.55, -0.02, 1.35], [0, 0.62, -1.65]);
}

/**
 * Ship #8 (mirage_v) — Exact hard-surface match to Ref #8:
 * Mirror-gloss obsidian-black torpedo orbital craft with front delta canards,
 * swept rear wing-booms terminating in conical black pods, signature curved
 * pearl-white ribbed rear collar shroud, tail spike antenna, ONE glossy-black
 * dorsal 3D turbine pod on top emitting ONE bold electric-blue plasma jet,
 * and 4 compact black/chrome orbital missiles tucked under the wings.
 */
export function buildShip08Mirage(def: PlaneDef, visibleMissiles: number): AircraftRig {
  const root = new THREE.Group();
  root.name = 'starship-08-mirage';

  const glossBlack = makeSolidMat(0x0c1018, 0.72, 0.1, 1.0); // Mirror-gloss obsidian torpedo hull!
  const satinBlack = makeHullMat(0x161c28, { metalness: 0.68, roughness: 0.22, clearcoat: 0.85 });
  const pearlWhite = makeSolidMat(0xeef2f7, 0.38, 0.24, 0.6);
  const chromeSteel = makeSolidMat(0x94a3b8, 0.9, 0.16, 0.5);

  // 1. Sleek aerodynamic mirror-gloss black torpedo spindle fuselage
  const fuseGeo = loftFuselage(
    [
      { z: -4.65, rx: 0.04, ryTop: 0.04, ryBot: 0.04, cy: 0.0, u: 0.0 },
      { z: -3.25, rx: 0.44, ryTop: 0.42, ryBot: 0.4, cy: 0.0, u: 0.18 },
      { z: -0.95, rx: 0.74, ryTop: 0.7, ryBot: 0.66, cy: 0.0, u: 0.45 },
      { z: 1.55, rx: 0.76, ryTop: 0.72, ryBot: 0.68, cy: 0.0, u: 0.74 },
      { z: 3.15, rx: 0.56, ryTop: 0.52, ryBot: 0.48, cy: 0.0, u: 0.9 },
      { z: 4.05, rx: 0.08, ryTop: 0.08, ryBot: 0.08, cy: 0.0, u: 1.0 },
    ],
    32
  );
  root.add(new THREE.Mesh(fuseGeo, glossBlack));

  // Signature sharp rear tail antenna spike (exact ref!)
  const tailSpike = new THREE.Mesh(new THREE.ConeGeometry(0.055, 1.45, 12), chromeSteel);
  tailSpike.rotation.x = Math.PI / 2;
  tailSpike.position.set(0, 0.02, 4.68);
  root.add(tailSpike);

  // Signature curved pearl-white ribbed metallic rear collar shroud wrapping aft fuselage (exact ref!)
  const collarGroup = new THREE.Group();
  collarGroup.position.set(0, 0.0, 2.25);
  const collarArc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.78, 0.92, 24, 1, true, -Math.PI * 0.7, Math.PI * 1.4),
    pearlWhite
  );
  collarArc.rotation.x = Math.PI / 2;
  collarGroup.add(collarArc);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.34;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.98), pearlWhite);
    rib.position.set(Math.sin(a) * 0.88, Math.cos(a) * 0.88, 0);
    rib.rotation.z = -a;
    collarGroup.add(rib);
  }
  root.add(collarGroup);

  // 2. Forward black delta canard fins + wide swept rear wing booms with glossy conical pods!
  addSymmetricPair(root, (s) => {
    const g = new THREE.Group();

    // Forward delta canards near nose
    const canard = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 0.45, -3.15],
          [s * 1.72, -1.95],
          [s * 1.52, -1.55],
          [s * 0.56, -1.92],
        ],
        0.09,
        0.025
      ),
      glossBlack
    );
    canard.position.y = -0.05;
    canard.rotation.z = s * -0.18;
    g.add(canard);

    // Swept rear wing boom + sleek conical black wingtip pod (exact ref!)
    const wingBoom = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 0.62, 0.65],
          [s * 3.15, 1.95],
          [s * 3.05, 2.75],
          [s * 0.62, 2.15],
        ],
        0.16,
        0.04
      ),
      satinBlack
    );
    wingBoom.position.y = -0.22;
    wingBoom.rotation.z = s * -0.18;
    g.add(wingBoom);

    const podX = s * 3.18;
    const podY = -0.58;
    const podBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.65, 22), glossBlack);
    podBody.rotation.x = Math.PI / 2;
    podBody.position.set(podX, podY, 2.15);
    const podNose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 22), glossBlack);
    podNose.rotation.x = -Math.PI / 2;
    podNose.position.set(podX, podY, 0.85);
    const podTail = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.65, 22), satinBlack);
    podTail.rotation.x = Math.PI / 2;
    podTail.position.set(podX, podY, 3.28);
    g.add(podBody, podNose, podTail);

    return g;
  });

  // 3. ONE sleek glossy-black 3D dorsal turbine pod mounted monolithically ON TOP (exact user request!)
  const topPylon = new THREE.Mesh(
    makeBeveledFinZY([[0.35, 0.58], [0.85, 1.18], [1.75, 1.18], [1.85, 0.52]], 0.24, 0.04),
    satinBlack
  );
  root.add(topPylon);

  const topTurbBody = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.55, 24), glossBlack);
  topTurbBody.rotation.x = Math.PI / 2;
  topTurbBody.position.set(0, 1.24, 1.18);
  const topTurbNose = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.92, 24), glossBlack);
  topTurbNose.rotation.x = -Math.PI / 2;
  topTurbNose.position.set(0, 1.24, -0.05);
  root.add(topTurbBody, topTurbNose);

  // Single bold cohesive blue plasma jet emerging monolithically straight out of the top turbine bore!
  const thr = createIntegratedThruster({
    x: 0,
    y: 1.24,
    z: 1.96,
    radius: 0.42,
    flameColor: 0x4d9dff,
    kind: 'round_recessed',
    bezelColor: 0x161d2b,
    plumeLength: 4.1,
  });
  root.add(thr.group);

  // 4. 4 compact glossy-black & chrome orbital missiles tucked neatly under the wings
  const missileMeshes = attachBespokeMissiles(
    root,
    def,
    visibleMissiles,
    [
      { pos: [-1.45, -0.68, 1.38], attachOffset: [0, 0.34, 0] },
      { pos: [1.45, -0.68, 1.38], attachOffset: [0, 0.34, 0] },
      { pos: [-2.32, -0.84, 1.85], attachOffset: [0, 0.34, 0] },
      { pos: [2.32, -0.84, 1.85], attachOffset: [0, 0.34, 0] },
    ],
    0.88
  );

  return finalizeStarshipRig(root, def, [thr.flame], missileMeshes, [3.2, -0.58, 2.15], [0, 0.58, -1.8]);
}

/**
 * Ship #9 (thunder_s) — Exact hard-surface match to Ref #9 (SR-72 Darkstar Stealth Delta):
 * Razor-sharp monolithic blended lifting-body stealth triangle in matte-slate charcoal
 * with silver trailing wing trim, ONE continuous seamless flush glossy black-mirror canopy
 * across top & sides (zero split ridge!), twin blended dorsal scramjet humps + canted
 * vertical stealth fins, twin slightly proud stealth nozzles under rear wings, and
 * 4 matte-slate razor-diamond stealth missiles under the delta wings.
 */
export function buildShip09Darkstar(def: PlaneDef, visibleMissiles: number): AircraftRig {
  const root = new THREE.Group();
  root.name = 'starship-09-darkstar';

  const matteSlate = makeHullMat(0x2d3345, { metalness: 0.56, roughness: 0.34, clearcoat: 0.34, isStealth: true });
  const darkCharcoal = makeHullMat(0x1b202e, { metalness: 0.64, roughness: 0.34, clearcoat: 0.3, isStealth: true });
  const silverEdge = makeSolidMat(0xcbd5e1, 0.72, 0.24, 0.5);
  const mirrorGlass = makeMirrorGlassMat(0x050811);

  // 1. Razor-sleek monolithic blended SR-72 Darkstar lifting-body stealth delta fuselage
  const fuseGeo = loftFuselage(
    [
      { z: -4.95, rx: 0.03, ryTop: 0.02, ryBot: 0.02, cy: 0.0, u: 0.0, flatBottom: 0.95, chinePower: 2.0 },
      { z: -3.2, rx: 0.85, ryTop: 0.28, ryBot: 0.14, cy: 0.02, u: 0.2, flatBottom: 0.95, chinePower: 1.9 },
      { z: -1.1, rx: 1.55, ryTop: 0.46, ryBot: 0.2, cy: 0.04, u: 0.45, flatBottom: 0.95, chinePower: 1.8 },
      { z: 1.5, rx: 2.05, ryTop: 0.48, ryBot: 0.22, cy: 0.04, u: 0.75, flatBottom: 0.95, chinePower: 1.7 },
      { z: 3.95, rx: 1.85, ryTop: 0.34, ryBot: 0.18, cy: 0.02, u: 0.95, flatBottom: 0.95, chinePower: 1.6 },
      { z: 4.55, rx: 1.45, ryTop: 0.2, ryBot: 0.14, cy: 0.0, u: 1.0, flatBottom: 0.95 },
    ],
    28
  );
  root.add(new THREE.Mesh(fuseGeo, matteSlate));

  // Razor-crisp sweeping stealth delta outer wings + white/silver trailing edge trim (exact ref!)
  const deltaWing = new THREE.Mesh(
    makeBeveledPlateXZ(
      [
        [0, -4.85],
        [3.88, 2.75],
        [3.42, 3.65],
        [1.92, 4.35],
        [-1.92, 4.35],
        [-3.42, 3.65],
        [-3.88, 2.75],
      ],
      0.1,
      0.035
    ),
    matteSlate
  );
  deltaWing.position.y = -0.02;
  root.add(deltaWing);

  // Crisp silver-white stealth trailing edge highlight along outer delta wings (exact ref detail!)
  addSymmetricPair(root, (s) => {
    const edge = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 2.05, 3.85],
          [s * 3.72, 2.82],
          [s * 3.5, 3.45],
          [s * 1.98, 4.18],
        ],
        0.05,
        0.01
      ),
      silverEdge
    );
    edge.position.y = 0.02;
    return edge;
  });

  // ONE CONTINUOUS SEAMLESS FLUSH BLACK-MIRROR CANOPY integrated cleanly across the top & sides (exact user request!)
  const continuousMirrorCanopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.56, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.54),
    mirrorGlass
  );
  continuousMirrorCanopy.scale.set(1.12, 0.56, 2.65);
  continuousMirrorCanopy.position.set(0, 0.26, -1.65);
  root.add(continuousMirrorCanopy);

  // Twin smoothly blended dorsal scramjet engine humps + twin sharp outward-canted stealth vertical tails!
  addSymmetricPair(root, (s) => {
    const g = new THREE.Group();
    const hump = new THREE.Mesh(new THREE.CapsuleGeometry(0.46, 2.75, 8, 16), darkCharcoal);
    hump.rotation.x = Math.PI / 2;
    hump.scale.set(1.18, 0.58, 1.0);
    hump.position.set(s * 1.05, 0.28, 2.25);
    g.add(hump);

    const vFin = new THREE.Mesh(
      makeBeveledFinZY(
        [
          [2.05, 0.24],
          [3.65, 1.28],
          [4.28, 1.18],
          [4.05, 0.16],
        ],
        0.055,
        0.012
      ),
      darkCharcoal
    );
    vFin.position.set(s * 1.18, 0.08, 0);
    vFin.rotation.z = s * -0.26;
    g.add(vFin);
    return g;
  });

  // 2. Twin slightly proud stealth exhaust nozzles tucked cleanly under the rear wing deck (exact user request!)
  const afterburners: THREE.Mesh[] = [];
  for (const s of [-1, 1]) {
    const thr = createIntegratedThruster({
      x: s * 1.05,
      y: 0.02,
      z: 4.46,
      radius: 0.36,
      flameColor: 0xb68cff,
      kind: 'proud_stealth',
      bezelColor: 0x1b2130,
      plumeLength: 4.1,
    });
    root.add(thr.group);
    afterburners.push(thr.flame);
  }

  // 3. 4 Darkstar matte-slate razor-diamond stealth missiles tucked flush beneath the delta wings
  const missileMeshes = attachBespokeMissiles(
    root,
    def,
    visibleMissiles,
    [
      { pos: [-1.72, -0.34, 1.55], attachOffset: [0, 0.26, 0] },
      { pos: [1.72, -0.34, 1.55], attachOffset: [0, 0.26, 0] },
      { pos: [-2.58, -0.32, 2.38], attachOffset: [0, 0.26, 0] },
      { pos: [2.58, -0.32, 2.38], attachOffset: [0, 0.26, 0] },
    ],
    0.92
  );

  return finalizeStarshipRig(root, def, afterburners, missileMeshes, [3.75, 0.0, 2.95], [0, 0.56, -1.65]);
}

/**
 * Ship #10 (sokol_x_gold) — Exact hard-surface match to Ref #10 (ship_10_clean_v2):
 * Pearl-white, brushed-titanium & crimson-red galactic delta flagship with dark nose radome,
 * flush bubble mirror canopy, glowing electric-blue ribbed dorsal reactor cooling vent,
 * crimson & gold-amber tactical wing panels + cyan wingtip lights, TRIPLE massive heavy
 * titanium rear turbines with electric-blue inner cores & lower fins, and 4 obsidian-gold hyper-darts.
 */
export function buildShip10Flagship(def: PlaneDef, visibleMissiles: number): AircraftRig {
  const root = new THREE.Group();
  root.name = 'starship-10-flagship';

  const pearlWhite = makeHullMat(0xdce3ec, { metalness: 0.42, roughness: 0.28, clearcoat: 0.56, panelStep: 48 });
  const titanium = makeHullMat(0x98a4b3, { metalness: 0.64, roughness: 0.28, clearcoat: 0.42 });
  const darkMech = makeSolidMat(0x262d38, 0.82, 0.3, 0.25);
  const crimson = makeSolidMat(0xb92b36, 0.36, 0.26, 0.55);
  const goldTrim = makeSolidMat(0xe5a23c, 0.65, 0.24, 0.6);
  const blueGlow = makeGlowMat(0x38d8ff, 1.3);
  const mirrorGlass = makeMirrorGlassMat(0x091322);

  // 1. Sleek elongated pearl-white & brushed-titanium galactic flagship fuselage
  const fuseGeo = loftFuselage(
    [
      { z: -5.05, rx: 0.04, ryTop: 0.04, ryBot: 0.04, cy: 0.0, u: 0.0 },
      { z: -3.75, rx: 0.44, ryTop: 0.3, ryBot: 0.22, cy: 0.02, u: 0.16, flatBottom: 0.85, chinePower: 1.5 },
      { z: -1.45, rx: 0.92, ryTop: 0.54, ryBot: 0.36, cy: 0.04, u: 0.42, flatBottom: 0.85, chinePower: 1.4 },
      { z: 1.65, rx: 1.18, ryTop: 0.64, ryBot: 0.44, cy: 0.04, u: 0.76, flatBottom: 0.85 },
      { z: 3.65, rx: 0.94, ryTop: 0.58, ryBot: 0.44, cy: 0.04, u: 1.0, flatBottom: 0.85 },
    ],
    26
  );
  root.add(new THREE.Mesh(fuseGeo, pearlWhite));

  // Crisp dark charcoal radome tip (exact ref!)
  const radome = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.05, 18), darkMech);
  radome.rotation.x = -Math.PI / 2;
  radome.position.set(0, 0.0, -4.65);
  root.add(radome);

  // Flush dark-mirror fighter bubble canopy + crisp metallic frame
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.5, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
    mirrorGlass
  );
  canopy.scale.set(0.92, 0.66, 2.55);
  canopy.position.set(0, 0.42, -1.65);
  const arch = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.038, 8, 20, Math.PI), titanium);
  arch.position.set(0, 0.44, -1.15);
  root.add(canopy, arch);

  // Signature GLOWING ELECTRIC-BLUE RIBBED DORSAL REACTOR COOLING VENT behind cockpit (exact ref!)
  const ventCasing = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 1.55), titanium);
  ventCasing.position.set(0, 0.62, 0.35);
  const ventGlow = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 1.32), blueGlow);
  ventGlow.position.set(0, 0.7, 0.35);
  root.add(ventCasing, ventGlow);
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.06), darkMech);
    slat.position.set(0, 0.77, -0.2 + i * 0.22);
    root.add(slat);
  }

  // 2. Swept pearl-white delta wings with crimson & gold tactical panels + mechanical bay + flanking nacelles!
  addSymmetricPair(root, (s) => {
    const g = new THREE.Group();

    // Recessed mechanical radiator trench between fuselage & outer engine nacelle
    const mechBay = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 2.55), darkMech);
    mechBay.position.set(s * 1.15, 0.14, 1.25);
    g.add(mechBay);

    // Flanking white/titanium heavy outer engine nacelle pod
    const outNac = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.78, 3.25), pearlWhite);
    outNac.position.set(s * 1.52, 0.04, 1.85);
    const outCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 2.85), titanium);
    outCap.position.set(s * 1.52, 0.46, 1.75);
    g.add(outNac, outCap);

    // Lower vertical ventral stabilizer fin beneath outer nacelle (exact ref!)
    const vFin = new THREE.Mesh(
      makeBeveledFinZY([[2.25, -0.25], [3.35, -0.95], [3.62, -0.88], [3.45, -0.22]], 0.08, 0.015),
      darkMech
    );
    vFin.position.set(s * 1.58, 0, 0);
    g.add(vFin);

    // Swept pearl-white outer delta wing
    const wing = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 1.85, 0.25],
          [s * 4.55, 2.65],
          [s * 4.35, 3.32],
          [s * 1.85, 2.95],
        ],
        0.18,
        0.045
      ),
      pearlWhite
    );
    wing.position.y = -0.02;
    g.add(wing);

    // Crisp CRIMSON & GOLD-AMBER tactical wing panels (exact ref!)
    const redPanel = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 2.75, 1.32],
          [s * 3.72, 2.15],
          [s * 3.52, 2.82],
          [s * 2.58, 2.58],
        ],
        0.035,
        0.008
      ),
      crimson
    );
    redPanel.position.y = 0.11;
    const goldPanel = new THREE.Mesh(
      makeBeveledPlateXZ(
        [
          [s * 3.72, 2.15],
          [s * 4.32, 2.65],
          [s * 4.18, 3.08],
          [s * 3.55, 2.85],
        ],
        0.035,
        0.008
      ),
      goldTrim
    );
    goldPanel.position.y = 0.11;
    // Glowing electric-blue wingtip energy strip
    const tipGlow = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.08, 0.12), blueGlow);
    tipGlow.position.set(s * 4.02, -0.02, 3.22);
    tipGlow.rotation.y = s * -0.22;
    g.add(redPanel, goldPanel, tipGlow);

    return g;
  });

  // 3. TRIPLE MASSIVE HEAVY TITANIUM REAR TURBINES with glowing blue inner plasma rings!
  const afterburners: THREE.Mesh[] = [];
  const tripleSpecs: [number, number, number, number][] = [
    [0, 0.06, 3.85, 0.56],
    [-1.52, 0.04, 3.65, 0.44],
    [1.52, 0.04, 3.65, 0.44],
  ];
  for (const [tx, ty, tz, rad] of tripleSpecs) {
    const thr = createIntegratedThruster({
      x: tx,
      y: ty,
      z: tz,
      radius: rad,
      flameColor: 0x38d8ff,
      kind: 'triple_turbine',
      bezelColor: 0x263040,
      plumeLength: 4.3,
    });
    root.add(thr.group);
    afterburners.push(thr.flame);
  }

  // 4. 4 obsidian-black & burnished-gold royal hyper-darts tucked cleanly under delta wings
  const missileMeshes = attachBespokeMissiles(
    root,
    def,
    visibleMissiles,
    [
      { pos: [-2.35, -0.4, 1.75], attachOffset: [0, 0.3, 0] },
      { pos: [2.35, -0.4, 1.75], attachOffset: [0, 0.3, 0] },
      { pos: [-3.28, -0.38, 2.35], attachOffset: [0, 0.3, 0] },
      { pos: [3.28, -0.38, 2.35], attachOffset: [0, 0.3, 0] },
    ],
    0.96
  );

  return finalizeStarshipRig(root, def, afterburners, missileMeshes, [4.45, -0.02, 2.95], [0, 0.68, -1.6]);
}
