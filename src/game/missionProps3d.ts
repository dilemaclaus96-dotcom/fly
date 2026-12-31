import * as THREE from 'three';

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
