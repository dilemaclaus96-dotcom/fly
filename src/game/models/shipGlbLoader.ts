import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { AircraftRig } from '../aircraftBuilder';
import type { PlaneDef, PlaneId } from '../airCatalog';
import {
  createJetExhaustNozzle,
  createPlaneMatchedMissile,
  makeDefaultCockpitFrame,
} from './aircraftGeoUtils';

interface StarshipGlbSpec {
  url: string;
  targetLength: number;
  spanHalf: number;
  wingY: number;
  nozzlePositions: [number, number, number][];
  nozzleRadius: number;
  bellyMissileY: number;
  /** Subtle additive emissive accent for sci-fi material crispness */
  emissiveBoost: number;
}

export const STARSHIP_GLB_SPECS: Record<PlaneId, StarshipGlbSpec> = {
  strizh_1: {
    url: '/assets/ships/ship_01_striker.glb',
    targetLength: 8.6,
    spanHalf: 2.45,
    wingY: -0.78,
    nozzlePositions: [[0, 0.05, 3.65]],
    nozzleRadius: 0.42,
    bellyMissileY: -0.82,
    emissiveBoost: 0.08,
  },
  korsar_2: {
    url: '/assets/ships/ship_02_dispatcher.glb',
    targetLength: 8.8,
    spanHalf: 3.4,
    wingY: -0.06,
    nozzlePositions: [[-0.82, 0.02, 3.65], [0.82, 0.02, 3.65]],
    nozzleRadius: 0.36,
    bellyMissileY: -0.86,
    emissiveBoost: 0.08,
  },
  typhoon_s: {
    url: '/assets/ships/ship_03_insurgent.glb',
    targetLength: 9.0,
    spanHalf: 3.7,
    wingY: -0.05,
    nozzlePositions: [[-0.75, 0.04, 3.75], [0.75, 0.04, 3.75]],
    nozzleRadius: 0.38,
    bellyMissileY: -0.85,
    emissiveBoost: 0.1,
  },
  yastreb_m: {
    url: '/assets/ships/ship_04_spitfire.glb',
    targetLength: 9.2,
    spanHalf: 3.85,
    wingY: -0.04,
    nozzlePositions: [[-0.85, 0.04, 3.85], [0.85, 0.04, 3.85]],
    nozzleRadius: 0.4,
    bellyMissileY: -0.88,
    emissiveBoost: 0.1,
  },
  valkyrie_gt: {
    url: '/assets/ships/ship_05_challenger.glb',
    targetLength: 9.3,
    spanHalf: 4.0,
    wingY: -0.02,
    nozzlePositions: [[-0.78, 0.06, 3.9], [0.78, 0.06, 3.9]],
    nozzleRadius: 0.42,
    bellyMissileY: -0.88,
    emissiveBoost: 0.1,
  },
  buran_9: {
    url: '/assets/ships/ship_06_bob.glb',
    targetLength: 9.1,
    spanHalf: 3.8,
    wingY: -0.08,
    nozzlePositions: [[-0.92, 0.02, 3.75], [0.92, 0.02, 3.75]],
    nozzleRadius: 0.44,
    bellyMissileY: -0.92,
    emissiveBoost: 0.1,
  },
  phantom_x: {
    url: '/assets/ships/ship_07_omen.glb',
    targetLength: 9.3,
    spanHalf: 4.1,
    wingY: -0.04,
    nozzlePositions: [[-0.72, 0.05, 3.95], [0.72, 0.05, 3.95]],
    nozzleRadius: 0.4,
    bellyMissileY: -0.88,
    emissiveBoost: 0.12,
  },
  mirage_v: {
    url: '/assets/ships/ship_08_imperial.glb',
    targetLength: 9.5,
    spanHalf: 4.0,
    wingY: -0.04,
    nozzlePositions: [[0, 0.05, 4.05], [-0.95, 0.0, 3.8], [0.95, 0.0, 3.8]],
    nozzleRadius: 0.36,
    bellyMissileY: -0.9,
    emissiveBoost: 0.12,
  },
  thunder_s: {
    url: '/assets/ships/ship_09_executioner.glb',
    targetLength: 9.6,
    spanHalf: 4.25,
    wingY: -0.05,
    nozzlePositions: [[-0.95, 0.05, 4.0], [0.95, 0.05, 4.0]],
    nozzleRadius: 0.46,
    bellyMissileY: -0.92,
    emissiveBoost: 0.12,
  },
  sokol_x_gold: {
    url: '/assets/ships/ship_10_zenith.glb',
    targetLength: 9.8,
    spanHalf: 4.35,
    wingY: -0.02,
    nozzlePositions: [[0, 0.06, 4.1], [-1.08, 0.02, 3.85], [1.08, 0.02, 3.85]],
    nozzleRadius: 0.42,
    bellyMissileY: -0.94,
    emissiveBoost: 0.14,
  },
};

const loader = new GLTFLoader();
const templateCache = new Map<PlaneId, Promise<THREE.Group>>();

function normalizeShipTemplate(rawScene: THREE.Group, def: PlaneDef, spec: StarshipGlbSpec): THREE.Group {
  const wrapper = new THREE.Group();
  rawScene.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rawScene);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Center the raw model at origin, scale uniformly to target length, and face nose toward -Z
  const maxZ = Math.max(0.01, size.z);
  const scale = spec.targetLength / maxZ;
  rawScene.position.sub(center);
  rawScene.scale.setScalar(scale);

  const orientPivot = new THREE.Group();
  // Quaternius spaceships face +Z natively -> rotate 180 deg around Y to face -Z (Fly forward)
  orientPivot.rotation.y = Math.PI;
  orientPivot.add(rawScene);

  const accentColor = new THREE.Color(def.accentColor);
  orientPivot.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const upgraded = mats.map((m) => {
      if (m instanceof THREE.MeshStandardMaterial) {
        const clone = m.clone();
        clone.metalness = Math.min(0.62, Math.max(0.32, clone.metalness || 0.42));
        clone.roughness = Math.min(0.42, Math.max(0.22, clone.roughness || 0.34));
        clone.envMapIntensity = 1.25;
        if (clone.emissive.r + clone.emissive.g + clone.emissive.b < 0.05) {
          clone.emissive.copy(accentColor);
          clone.emissiveIntensity = spec.emissiveBoost;
        }
        clone.needsUpdate = true;
        return clone;
      }
      return m;
    });
    mesh.material = Array.isArray(mesh.material) ? upgraded : upgraded[0];
  });

  wrapper.add(orientPivot);
  return wrapper;
}

function loadShipTemplate(def: PlaneDef): Promise<THREE.Group> {
  const cached = templateCache.get(def.id);
  if (cached) return cached;
  const spec = STARSHIP_GLB_SPECS[def.id];
  const promise = new Promise<THREE.Group>((resolve, reject) => {
    loader.load(
      spec.url,
      (gltf) => {
        const normalized = normalizeShipTemplate(gltf.scene, def, spec);
        resolve(normalized);
      },
      undefined,
      (err) => reject(err)
    );
  });
  templateCache.set(def.id, promise);
  return promise;
}

/**
 * Builds a complete AircraftRig powered by the dedicated CC0 Quaternius 3D `.glb` starship
 * for each of the 10 planes (#1..#10), with glowing plasma thrusters, soft wingtip contrail anchors,
 * and exact missile loadouts (#1-#2 single centerline under-fuselage; #3-#10 under-wing).
 */
export function buildStarshipGlbRig(
  def: PlaneDef,
  visibleMissiles: number
): AircraftRig {
  const spec = STARSHIP_GLB_SPECS[def.id];
  const root = new THREE.Group();
  root.name = `starship-glb-${def.id}`;

  // Container for the loaded GLB starship mesh
  const modelSlot = new THREE.Group();
  modelSlot.name = `starship-mesh-slot-${def.id}`;
  root.add(modelSlot);

  // Instant sleek fallback silhouette only shown during the ~30ms GLB fetch (hidden immediately on load)
  const fallbackMat = new THREE.MeshStandardMaterial({
    color: def.hullColor,
    metalness: 0.55,
    roughness: 0.3,
    emissive: def.accentColor,
    emissiveIntensity: 0.12,
  });
  const fallbackHull = new THREE.Mesh(new THREE.ConeGeometry(1.15, spec.targetLength * 0.85, 6), fallbackMat);
  fallbackHull.rotation.x = -Math.PI / 2;
  fallbackHull.scale.set(1.4, 1.0, 0.38);
  modelSlot.add(fallbackHull);

  // Asynchronously attach the real 3D .glb starship in browser environments
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    void loadShipTemplate(def)
      .then((template) => {
        const instance = template.clone(true);
        modelSlot.remove(fallbackHull);
        fallbackHull.geometry.dispose();
        fallbackMat.dispose();
        modelSlot.add(instance);
      })
      .catch(() => {
        // Keep fallback silhouette if offline
      });
  }

  // Luminous sci-fi plasma afterburners aligned cleanly to each ship's rear thrusters
  const afterburners: THREE.Mesh[] = [];
  for (const [nx, ny, nz] of spec.nozzlePositions) {
    const noz = createJetExhaustNozzle(nx, ny, nz, spec.nozzleRadius, def.flameColor, false);
    root.add(noz.group);
    afterburners.push(noz.flame);
  }

  // Mounted missiles:
  // - Planes #1 (strizh_1) & #2 (korsar_2): 1 centerline missile strictly UNDER THE FUSELAGE
  // - Planes #3..#10: under-wing hardpoints matching catalog capacity
  const titaniumMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    metalness: 0.72,
    roughness: 0.28,
  });
  const missileMeshes: THREE.Object3D[] = [];
  const isCenterlineSingle = def.id === 'strizh_1' || def.id === 'korsar_2';
  const hardpoints: [number, number, number][] = isCenterlineSingle
    ? [[0, spec.bellyMissileY, 0.25]]
    : [
        [-1.75, spec.wingY - 0.52, 0.45],
        [1.75, spec.wingY - 0.52, 0.45],
        [-2.55, spec.wingY - 0.52, 0.82],
        [2.55, spec.wingY - 0.52, 0.82],
        [-3.2, spec.wingY - 0.52, 1.1],
        [3.2, spec.wingY - 0.52, 1.1],
      ];
  const baySlots = def.hasMissiles
    ? Math.min(hardpoints.length, Math.max(def.baseMissileCapacity, visibleMissiles))
    : 0;
  for (let i = 0; i < baySlots; i++) {
    const [hx, hy, hz] = hardpoints[i];
    const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.96), titaniumMat);
    pylon.position.set(hx, hy + 0.18, hz + 0.04);
    root.add(pylon);
    const m = createPlaneMatchedMissile(def.id, isCenterlineSingle ? 1.14 : 1.04);
    m.position.set(hx, hy, hz);
    m.visible = i < visibleMissiles;
    root.add(m);
    missileMeshes.push(m);
  }

  // Wingtip contrail anchors + crisp nav strobes
  const wingtipLeft = new THREE.Object3D();
  wingtipLeft.position.set(-spec.spanHalf, spec.wingY, 1.45);
  const wingtipRight = new THREE.Object3D();
  wingtipRight.position.set(spec.spanHalf, spec.wingY, 1.45);
  root.add(wingtipLeft, wingtipRight);

  const strobeGeo = new THREE.SphereGeometry(0.06, 8, 8);
  const strobeLightLeft = new THREE.Mesh(
    strobeGeo,
    new THREE.MeshBasicMaterial({ color: 0xff2d55, toneMapped: false })
  );
  strobeLightLeft.position.copy(wingtipLeft.position);
  const strobeLightRight = new THREE.Mesh(
    strobeGeo,
    new THREE.MeshBasicMaterial({ color: 0x38e8ff, toneMapped: false })
  );
  strobeLightRight.position.copy(wingtipRight.position);
  root.add(strobeLightLeft, strobeLightRight);

  const { cockpitFrame, cockpitAnchor } = makeDefaultCockpitFrame(def.hullColor);
  root.add(cockpitFrame, cockpitAnchor);

  // Dummy canopy anchor for camera/cockpit compatibility
  const canopyMesh = new THREE.Object3D();
  canopyMesh.position.set(0, 0.65, -1.2);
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
