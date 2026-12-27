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
  lengthAxis: 'x' | 'z';
  rotationY: number;
  spanHalf: number;
  wingY: number;
  nozzlePositions: [number, number, number][];
  nozzleRadius: number;
  bellyMissileY: number;
  /** Subtle self-illumination of baked albedo so dark hulls read clearly in space */
  emissiveBoost: number;
}

export const STARSHIP_GLB_SPECS: Record<PlaneId, StarshipGlbSpec> = {
  strizh_1: {
    url: '/assets/ships/ship_01_striker.glb',
    targetLength: 7.8,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 4.55,
    wingY: -0.1,
    nozzlePositions: [[-0.82, 0.1, 3.1], [0.82, 0.1, 3.1]],
    nozzleRadius: 0.34,
    bellyMissileY: -0.78,
    emissiveBoost: 0.14,
  },
  korsar_2: {
    url: '/assets/ships/ship_02_dispatcher.glb',
    targetLength: 9.2,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 3.85,
    wingY: -0.05,
    nozzlePositions: [[-1.65, 0.04, 3.65], [1.65, 0.04, 3.65]],
    nozzleRadius: 0.34,
    bellyMissileY: -0.78,
    emissiveBoost: 0.16,
  },
  typhoon_s: {
    url: '/assets/ships/ship_03_insurgent.glb',
    targetLength: 9.8,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 2.35,
    wingY: -0.04,
    nozzlePositions: [[-1.25, -0.02, 3.65], [1.25, -0.02, 3.65]],
    nozzleRadius: 0.34,
    bellyMissileY: -0.82,
    emissiveBoost: 0.15,
  },
  yastreb_m: {
    url: '/assets/ships/ship_04_spitfire.glb',
    targetLength: 8.8,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 4.25,
    wingY: -0.04,
    nozzlePositions: [[0, 0.04, 4.15]],
    nozzleRadius: 0.42,
    bellyMissileY: -0.84,
    emissiveBoost: 0.15,
  },
  valkyrie_gt: {
    url: '/assets/ships/ship_05_challenger.glb',
    targetLength: 7.6,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 4.75,
    wingY: -0.02,
    nozzlePositions: [[-0.58, 0.02, 3.35], [0.58, 0.02, 3.35]],
    nozzleRadius: 0.34,
    bellyMissileY: -0.82,
    emissiveBoost: 0.16,
  },
  buran_9: {
    url: '/assets/ships/ship_06_bob.glb',
    targetLength: 9.6,
    lengthAxis: 'x',
    rotationY: Math.PI / 2,
    spanHalf: 2.65,
    wingY: -0.06,
    nozzlePositions: [[-0.85, 0.02, 4.25], [0.85, 0.02, 4.25]],
    nozzleRadius: 0.38,
    bellyMissileY: -0.86,
    emissiveBoost: 0.18,
  },
  phantom_x: {
    url: '/assets/ships/ship_07_omen.glb',
    targetLength: 9.2,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 3.55,
    wingY: -0.04,
    nozzlePositions: [[-0.78, 0.18, 4.1], [0.78, 0.18, 4.1]],
    nozzleRadius: 0.38,
    bellyMissileY: -0.86,
    emissiveBoost: 0.2,
  },
  mirage_v: {
    url: '/assets/ships/ship_08_imperial.glb',
    targetLength: 9.4,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 3.35,
    wingY: -0.04,
    nozzlePositions: [[-2.05, -0.04, 2.35], [2.05, -0.04, 2.35]],
    nozzleRadius: 0.34,
    bellyMissileY: -0.86,
    emissiveBoost: 0.2,
  },
  thunder_s: {
    url: '/assets/ships/ship_09_executioner.glb',
    targetLength: 9.6,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 3.7,
    wingY: -0.04,
    nozzlePositions: [[-0.88, 0.04, 4.25], [0.88, 0.04, 4.25]],
    nozzleRadius: 0.38,
    bellyMissileY: -0.86,
    emissiveBoost: 0.2,
  },
  sokol_x_gold: {
    url: '/assets/ships/ship_10_zenith.glb',
    targetLength: 9.8,
    lengthAxis: 'z',
    rotationY: Math.PI,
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

  // Center the raw model at origin, scale uniformly along its true nose-to-tail axis, and face nose toward -Z
  const rawLength = Math.max(0.01, spec.lengthAxis === 'x' ? size.x : size.z);
  const scale = spec.targetLength / rawLength;
  rawScene.scale.setScalar(scale);
  rawScene.position.set(-center.x * scale, -center.y * scale, -center.z * scale);

  const orientPivot = new THREE.Group();
  orientPivot.rotation.y = spec.rotationY;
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
        if (clone.map) {
          // Preserve exact baked TRELLIS colors & details while keeping dark hulls clearly readable in space
          clone.metalness = Math.min(0.45, Math.max(0.24, clone.metalness || 0.34));
          clone.roughness = Math.min(0.5, Math.max(0.3, clone.roughness || 0.42));
          clone.envMapIntensity = 1.35;
          clone.emissiveMap = clone.map;
          clone.emissive.setHex(0xffffff);
          clone.emissiveIntensity = spec.emissiveBoost;
        } else {
          clone.metalness = Math.min(0.62, Math.max(0.32, clone.metalness || 0.42));
          clone.roughness = Math.min(0.42, Math.max(0.22, clone.roughness || 0.34));
          clone.envMapIntensity = 1.25;
          if (clone.emissive.r + clone.emissive.g + clone.emissive.b < 0.05) {
            clone.emissive.copy(accentColor);
            clone.emissiveIntensity = spec.emissiveBoost;
          }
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
  const innerX = Math.min(1.75, Math.max(1.15, spec.spanHalf * 0.46));
  const midX = Math.min(2.55, Math.max(1.65, spec.spanHalf * 0.68));
  const outerX = Math.min(3.2, Math.max(2.05, spec.spanHalf * 0.84));
  const hardpoints: [number, number, number][] = isCenterlineSingle
    ? [[0, spec.bellyMissileY, 0.25]]
    : [
        [-innerX, spec.wingY - 0.52, 0.45],
        [innerX, spec.wingY - 0.52, 0.45],
        [-midX, spec.wingY - 0.52, 0.82],
        [midX, spec.wingY - 0.52, 0.82],
        [-outerX, spec.wingY - 0.52, 1.1],
        [outerX, spec.wingY - 0.52, 1.1],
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
