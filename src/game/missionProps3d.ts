import * as THREE from 'three';
import type { FinishLandmarkKind } from './missionModes';

export interface FinishLandmarkRuntime {
  kind: FinishLandmarkKind;
  group: THREE.Group;
  update: (
    timeSec: number,
    playerT: number,
    opts?: { generatorsDestroyed?: number; generatorsRequired?: number }
  ) => void;
}

export interface HoloCardCapsuleNode {
  id: number;
  t: number;
  pos: THREE.Vector3;
  group: THREE.Group;
  innerCard: THREE.Mesh;
  outerRing: THREE.Mesh;
  collected: boolean;
}

export interface MissionPropNode {
  id: number;
  kind: 'reactor_ring' | 'energy_core' | 'laser_gate';
  t: number;
  offsetX: number;
  offsetY: number;
  pos: THREE.Vector3;
  radius: number;
  group: THREE.Group;
  spinner: THREE.Object3D;
  resolved: boolean;
}

export interface RiskTwinPortalsNode {
  group: THREE.Group;
  greenCenter: THREE.Vector3;
  redCenter: THREE.Vector3;
  greenRing: THREE.Mesh;
  redRing: THREE.Mesh;
  active: boolean;
}

export function createHoloCardCapsuleMesh(accentHex = 0x38e8ff): {
  group: THREE.Group;
  innerCard: THREE.Mesh;
  outerRing: THREE.Mesh;
} {
  const group = new THREE.Group();

  // Giant unmistakable luminous holographic Ship-Component Crystal Core (visible from 500m+!)
  const coreGeo = new THREE.OctahedronGeometry(4.2, 0);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x0b1d3a,
    emissive: accentHex,
    emissiveIntensity: 2.1,
    metalness: 0.72,
    roughness: 0.16,
  });
  const innerCard = new THREE.Mesh(coreGeo, coreMat);
  innerCard.scale.set(0.95, 1.38, 0.95);
  group.add(innerCard);

  // Inner bright golden energy core
  const innerGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(2.1, 0),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, toneMapped: false })
  );
  innerCard.add(innerGem);

  // Translucent luminous containment cube frame
  const outerShell = new THREE.Mesh(
    new THREE.BoxGeometry(6.8, 6.8, 6.8),
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.16,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  innerCard.add(outerShell);

  // Dual wide luminous gyroscopic beacon rings
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(6.6, 0.36, 10, 36),
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.94,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  outerRing.rotation.x = Math.PI * 0.32;
  group.add(outerRing);

  const beaconRing = new THREE.Mesh(
    new THREE.TorusGeometry(8.4, 0.24, 8, 32),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  beaconRing.rotation.y = Math.PI * 0.44;
  outerRing.add(beaconRing);

  // Vertical glowing light beacon pillar so players immediately spot ship components from afar!
  const beaconBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 1.35, 42, 12, 1, true),
    new THREE.MeshBasicMaterial({
      color: accentHex,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  group.add(beaconBeam);

  return { group, innerCard, outerRing };
}

export function createReactorRingMesh(): { group: THREE.Group; spinner: THREE.Object3D } {
  const group = new THREE.Group();
  const spinner = new THREE.Group();
  group.add(spinner);

  const outer = new THREE.Mesh(
    new THREE.TorusGeometry(13.5, 0.72, 10, 8),
    new THREE.MeshBasicMaterial({
      color: 0x38e8ff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  spinner.add(outer);

  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(11.6, 0.32, 8, 24),
    new THREE.MeshBasicMaterial({
      color: 0xe0f8ff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  spinner.add(inner);

  return { group, spinner };
}

export function createEnergyCoreMesh(): { group: THREE.Group; spinner: THREE.Object3D } {
  const group = new THREE.Group();
  const spinner = new THREE.Group();
  group.add(spinner);

  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(3.8, 1),
    new THREE.MeshStandardMaterial({
      color: 0x2e1065,
      emissive: 0xc084fc,
      emissiveIntensity: 1.85,
      metalness: 0.6,
      roughness: 0.18,
    })
  );
  spinner.add(core);

  const ringA = new THREE.Mesh(
    new THREE.TorusGeometry(6.2, 0.3, 8, 28),
    new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  ringA.rotation.x = Math.PI * 0.35;
  spinner.add(ringA);

  const ringB = new THREE.Mesh(
    new THREE.TorusGeometry(7.6, 0.2, 8, 24),
    new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  ringB.rotation.y = Math.PI * 0.42;
  spinner.add(ringB);

  // Single glowing downward chevron arrow above the core (clear pickup cue, less loud than twin arrows)
  const arrowGroup = new THREE.Group();
  const arrowMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const armGeo = new THREE.BoxGeometry(2.6, 0.52, 0.45);
  const leftArm = new THREE.Mesh(armGeo, arrowMat);
  leftArm.position.set(-0.92, 0.68, 0);
  leftArm.rotation.z = -Math.PI / 4;
  const rightArm = new THREE.Mesh(armGeo, arrowMat);
  rightArm.position.set(0.92, 0.68, 0);
  rightArm.rotation.z = Math.PI / 4;
  arrowGroup.add(leftArm, rightArm);
  arrowGroup.position.set(0, 10.6, 0);
  arrowGroup.scale.setScalar(1.35);
  group.add(arrowGroup);

  return { group, spinner };
}

export function createLaserGateBarrierMesh(): { group: THREE.Group; spinner: THREE.Object3D } {
  const group = new THREE.Group();

  // Outer hexagonal frame showing safe center opening
  const frame = new THREE.Mesh(
    new THREE.TorusGeometry(19.5, 0.65, 8, 6),
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.7,
      metalness: 0.85,
      roughness: 0.25,
    })
  );
  group.add(frame);

  // Rotating laser blades on outer rim (leave center r <= 12 safe!)
  const spinner = new THREE.Group();
  group.add(spinner);

  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xff245c,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });

  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 8.8, 8), beamMat);
    const rad = 14.5;
    blade.position.set(Math.cos(ang) * rad, Math.sin(ang) * rad, 0);
    blade.rotation.z = ang + Math.PI / 2;
    spinner.add(blade);
  }

  return { group, spinner };
}

export function createRiskTwinPortalsNode(
  centerPos: THREE.Vector3,
  tangent: THREE.Vector3
): RiskTwinPortalsNode {
  const group = new THREE.Group();
  const worldUp = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(tangent, worldUp);
  if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
  right.normalize();

  const offset = 28;
  const greenCenter = centerPos.clone().addScaledVector(right, -offset);
  const redCenter = centerPos.clone().addScaledVector(right, offset);

  const buildPortal = (pos: THREE.Vector3, primaryHex: number, coreHex: number): THREE.Mesh => {
    const holder = new THREE.Group();
    holder.position.copy(pos);
    holder.lookAt(pos.clone().add(tangent));

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(18.5, 1.35, 12, 36),
      new THREE.MeshBasicMaterial({
        color: primaryHex,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    holder.add(ring);

    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(17.2, 32),
      new THREE.MeshBasicMaterial({
        color: coreHex,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      })
    );
    holder.add(disc);
    group.add(holder);
    return ring;
  };

  const greenRing = buildPortal(greenCenter, 0x10b981, 0x34d399);
  const redRing = buildPortal(redCenter, 0xff245c, 0xfb7185);

  return {
    group,
    greenCenter,
    redCenter,
    greenRing,
    redRing,
    active: true,
  };
}

/**
 * Builds 10 genuinely DISTINCT 3D finish landmarks (eliminating the repetitive identical tunnel portal!).
 * Each map receives its own unmistakable architectural culmination matching its mission scenario.
 */
export function createUniqueMapFinishLandmark(
  kind: FinishLandmarkKind,
  pos: THREE.Vector3,
  tangent: THREE.Vector3,
  accentHex: number
): FinishLandmarkRuntime {
  const group = new THREE.Group();
  group.position.copy(pos);
  group.lookAt(pos.clone().add(tangent));
  group.name = `unique-finish-${kind}`;

  const metalMat = new THREE.MeshStandardMaterial({
    color: 0x263142,
    metalness: 0.82,
    roughness: 0.28,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x141b29,
    metalness: 0.86,
    roughness: 0.34,
  });
  const accentMat = new THREE.MeshBasicMaterial({
    color: accentHex || 0x38e8ff,
    toneMapped: false,
  });
  const goldMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    toneMapped: false,
  });

  const animatedObjects: Array<(t: number, playerT: number, opts?: { generatorsDestroyed?: number; generatorsRequired?: number }) => void> = [];

  if (kind === 'stadium_arch') {
    // MAP 1: Colossal Golden-Cyan Orbital Racing Stadium Finish Gate (NO round tunnel!)
    for (const side of [-1, 1]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(10, 145, 16), metalMat);
      pylon.position.set(side * 66, 6, 0);
      group.add(pylon);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.6, 132, 17.2), accentMat);
      stripe.position.set(side * 60.5, 6, 0);
      group.add(stripe);

      // Vertical skyward celebration beacon beams
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(1.4, 3.8, 190, 10, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x38e8ff,
          transparent: true,
          opacity: 0.24,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      beam.position.set(side * 66, 140, 0);
      group.add(beam);
    }
    // Overhead sculpted racing truss with checkered light bars
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(144, 12, 14), darkMetalMat);
    crossBar.position.set(0, 74, 0);
    group.add(crossBar);
    const bulbs: THREE.MeshBasicMaterial[] = [];
    for (let i = -5; i <= 5; i++) {
      const bm = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xfde047 : 0x38e8ff, toneMapped: false });
      bulbs.push(bm);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(8.5, 4.5, 15.4), bm);
      bar.position.set(i * 11.5, 74, 0);
      group.add(bar);
    }
    animatedObjects.push((timeSec) => {
      const phase = Math.floor(timeSec * 6);
      bulbs.forEach((bm, idx) => {
        bm.color.setHex((idx + phase) % 2 === 0 ? 0xfde047 : 0x38e8ff);
      });
    });
  } else if (kind === 'cargo_dock') {
    // MAP 2: Heavy Industrial Orbital Cargo Receiving Dock with Tractor Reception Beam!
    const deck = new THREE.Mesh(new THREE.BoxGeometry(156, 14, 96), metalMat);
    deck.position.set(0, -56, 18);
    group.add(deck);

    const padGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(132, 74),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    padGlow.rotation.x = -Math.PI / 2;
    padGlow.position.set(0, -48.2, 18);
    group.add(padGlow);

    // 4 massive industrial docking arms framing the cargo bay
    for (const sx of [-1, 1]) {
      for (const sz of [-18, 42]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(12, 92, 14), darkMetalMat);
        arm.position.set(sx * 72, -10, sz);
        arm.rotation.z = sx * 0.14;
        group.add(arm);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 16), goldMat);
        cap.position.set(sx * 66, 36, sz);
        group.add(cap);
      }
    }
    // Wide upward reception beam guiding the stolen cargo home
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(36, 48, 170, 20, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x38e8ff,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    beam.position.set(0, 28, 16);
    group.add(beam);
    animatedObjects.push((timeSec) => {
      beam.rotation.y = timeSec * 0.45;
      (beam.material as THREE.MeshBasicMaterial).opacity = 0.11 + Math.sin(timeSec * 3.5) * 0.05;
    });
  } else if (kind === 'energy_barrier') {
    // MAP 3: Giant Red Hexagonal Force-Field Wall that SHATTERS & DROPS when generators are destroyed!
    for (const side of [-1, 1]) {
      const emitter = new THREE.Mesh(new THREE.CylinderGeometry(9, 13, 148, 8), darkMetalMat);
      emitter.position.set(side * 76, 0, 0);
      group.add(emitter);
      const emitterCore = new THREE.Mesh(
        new THREE.CylinderGeometry(4.5, 4.5, 128, 8),
        new THREE.MeshBasicMaterial({ color: 0xf43f5e, toneMapped: false })
      );
      emitterCore.position.set(side * 70, 0, 0);
      group.add(emitterCore);
    }

    const wallMat = new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wallMesh = new THREE.Mesh(new THREE.PlaneGeometry(138, 124, 10, 8), wallMat);
    group.add(wallMesh);

    const gridMat = new THREE.MeshBasicMaterial({
      color: 0xff7a90,
      wireframe: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const wallGrid = new THREE.Mesh(new THREE.PlaneGeometry(138, 124, 12, 10), gridMat);
    group.add(wallGrid);

    animatedObjects.push((timeSec, playerT, opts) => {
      const gens = opts?.generatorsDestroyed ?? 0;
      const req = Math.max(1, opts?.generatorsRequired ?? 3);
      const ratio = Math.min(1, gens / req);
      const breached = gens >= req || (gens >= 1 && playerT >= 0.91);
      if (breached) {
        wallMesh.visible = false;
        wallGrid.visible = false;
      } else {
        wallMesh.visible = true;
        wallGrid.visible = true;
        wallMat.opacity = (0.44 - ratio * 0.24) + Math.sin(timeSec * 8) * 0.06;
        gridMat.opacity = 0.72 - ratio * 0.35;
      }
    });
  } else if (kind === 'orbital_dome') {
    // MAP 4: Colossal Geodesic Orbital Sanctuary Dome sheltering from the Meteor Storm!
    const domeShell = new THREE.Mesh(
      new THREE.SphereGeometry(118, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
      new THREE.MeshBasicMaterial({
        color: 0x38e8ff,
        transparent: true,
        opacity: 0.14,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    domeShell.position.set(0, -34, 82);
    group.add(domeShell);

    const domeWire = new THREE.Mesh(
      new THREE.IcosahedronGeometry(119, 2),
      new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        wireframe: true,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    domeWire.position.set(0, -34, 82);
    group.add(domeWire);

    // Wide glowing sanctuary entrance frame
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(62, 3.6, 10, 32, Math.PI),
      new THREE.MeshBasicMaterial({ color: 0x5df4e6, toneMapped: false })
    );
    arch.position.set(0, -18, 0);
    group.add(arch);
    animatedObjects.push((timeSec) => {
      domeWire.rotation.y = timeSec * 0.08;
    });
  } else if (kind === 'boss_takedown_beacon') {
    // MAP 5: Open-Space Extraction Beacons (NO tunnel! Main finish is shooting down the Fugitive mid-air!)
    for (const side of [-1, 1]) {
      const buoy = new THREE.Mesh(new THREE.OctahedronGeometry(14, 0), goldMat);
      buoy.position.set(side * 68, 0, 0);
      group.add(buoy);
      const shaft = new THREE.Mesh(
        new THREE.CylinderGeometry(1.2, 1.2, 160, 8),
        new THREE.MeshBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.36,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      shaft.position.set(side * 68, 0, 0);
      group.add(shaft);
      animatedObjects.push((timeSec) => {
        buoy.rotation.y = timeSec * 1.4 * side;
      });
    }
  } else if (kind === 'hyper_accelerator') {
    // MAP 6: Sequential 5-Frame Hexagonal Hyper-Jump Accelerator Corridor!
    const frames: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const frame = new THREE.Mesh(
        new THREE.TorusGeometry(54 - i * 2.5, 2.6, 8, 6),
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x38bdf8 : 0xfde047,
          transparent: true,
          opacity: 0.86,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        })
      );
      frame.position.set(0, 0, i * 48);
      group.add(frame);
      frames.push(frame);
    }
    animatedObjects.push((timeSec) => {
      frames.forEach((f, idx) => {
        f.rotation.z = timeSec * (idx % 2 === 0 ? 0.55 : -0.55);
        const pulse = 0.55 + 0.45 * Math.sin(timeSec * 7 - idx * 1.1);
        (f.material as THREE.MeshBasicMaterial).opacity = 0.42 + pulse * 0.54;
      });
    });
  } else if (kind === 'beacon_tower') {
    // MAP 7: Colossal Quantum Energy Receiver Spire with Orbiting Condenser Rings!
    const spire = new THREE.Mesh(new THREE.ConeGeometry(18, 220, 6), darkMetalMat);
    spire.position.set(0, -108, 24);
    group.add(spire);

    const skyBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(8, 16, 460, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    skyBeam.position.set(0, 110, 24);
    group.add(skyBeam);

    const rings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(46 + i * 16, 2.2, 10, 36),
        new THREE.MeshBasicMaterial({
          color: i === 1 ? 0xfde047 : 0xc084fc,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          toneMapped: false,
        })
      );
      r.position.set(0, 10, 24);
      r.rotation.x = 0.5 + i * 0.45;
      group.add(r);
      rings.push(r);
    }
    animatedObjects.push((timeSec) => {
      rings.forEach((r, idx) => {
        r.rotation.y = timeSec * (0.65 + idx * 0.28) * (idx % 2 === 0 ? 1 : -1);
      });
    });
  } else if (kind === 'champion_chevrons') {
    // MAP 8: Elimination Last-Survivor V-Chevron Triumph Corridor + Floating Victory Crystal!
    for (let i = 0; i < 3; i++) {
      const zOff = i * 42;
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(10, 128, 12), darkMetalMat);
        wing.position.set(side * (64 - i * 5), 6, zOff);
        wing.rotation.z = side * 0.22;
        group.add(wing);

        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(3.2, 122, 13.5),
          new THREE.MeshBasicMaterial({ color: i === 2 ? 0xfde047 : 0xfb7185, toneMapped: false })
        );
        trim.position.set(side * (59 - i * 5), 6, zOff);
        trim.rotation.z = side * 0.22;
        group.add(trim);
      }
    }
    const trophy = new THREE.Mesh(new THREE.OctahedronGeometry(14, 0), goldMat);
    trophy.position.set(0, 78, 42);
    group.add(trophy);
    animatedObjects.push((timeSec) => {
      trophy.rotation.y = timeSec * 1.6;
      trophy.position.y = 78 + Math.sin(timeSec * 2.5) * 4;
    });
  } else if (kind === 'citadel_blast_doors') {
    // MAP 9: Massive Armored Citadel Blast Doors that ACTIVELY CLOSE as player approaches!
    const doorGeo = new THREE.BoxGeometry(92, 165, 22);
    const leftDoor = new THREE.Mesh(doorGeo, metalMat);
    const rightDoor = new THREE.Mesh(doorGeo, metalMat);
    leftDoor.position.set(-88, 0, 0);
    rightDoor.position.set(88, 0, 0);
    group.add(leftDoor, rightDoor);

    const trimMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, toneMapped: false });
    const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(4, 158, 24), trimMat);
    leftTrim.position.set(45, 0, 0);
    leftDoor.add(leftTrim);
    const rightTrim = new THREE.Mesh(new THREE.BoxGeometry(4, 158, 24), trimMat);
    rightTrim.position.set(-45, 0, 0);
    rightDoor.add(rightTrim);

    // Overhead fortress lintel
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(220, 22, 26), darkMetalMat);
    lintel.position.set(0, 88, 0);
    group.add(lintel);

    animatedObjects.push((timeSec, playerT) => {
      // Smoothly closes from wide open (106m) to tight thrilling 28m clearance as player approaches t=0.85..0.99!
      const closeFactor = THREE.MathUtils.clamp((playerT - 0.80) / 0.19, 0, 1);
      const halfGap = 104 - closeFactor * 36 + Math.sin(timeSec * 3) * 1.2;
      leftDoor.position.x = -halfGap;
      rightDoor.position.x = halfGap;
    });
  } else {
    // MAP 10 (helios_boss_arena): Open Star-Corona Arena with Twin Monumental Golden Helios Obelisks (NO tunnel!)
    for (const side of [-1, 1]) {
      const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(5, 16, 210, 4), darkMetalMat);
      obelisk.position.set(side * 84, 0, 0);
      group.add(obelisk);
      const edge = new THREE.Mesh(
        new THREE.CylinderGeometry(2.2, 5.5, 200, 4),
        new THREE.MeshBasicMaterial({ color: 0xff245c, toneMapped: false })
      );
      edge.position.set(side * 76, 0, 0);
      group.add(edge);
      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(12, 0), goldMat);
      crown.position.set(side * 84, 118, 0);
      group.add(crown);
      animatedObjects.push((timeSec) => {
        crown.rotation.y = timeSec * 1.8 * side;
      });
    }
  }

  return {
    kind,
    group,
    update: (timeSec, playerT, opts) => {
      for (const fn of animatedObjects) fn(timeSec, playerT, opts);
    },
  };
}
