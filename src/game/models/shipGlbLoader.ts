import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { AircraftRig } from '../aircraftBuilder';
import type { PlaneDef, PlaneId } from '../airCatalog';
import {
  createPlaneMatchedMissile,
  createRecessedStarshipExhaust,
  makeDefaultCockpitFrame,
  type StarshipExhaustStyle,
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
  exhaustStyle: StarshipExhaustStyle;
  wakeTrail?: boolean;
  missileScale: number;
  mountStyle: 'twin_struts' | 'side_struts' | 'wingtip_collar';
  /** Exact surface-measured missile positions [x, y, z] */
  hardpoints: [number, number, number][];
  /** Offset from missile center to the actual hull/wing contact point */
  strutAnchorOffset: [number, number, number];
  /** Subtle self-illumination of baked albedo so dark hulls read clearly in space */
  emissiveBoost: number;
  /** High-gloss ceramic/lacquer hull clearcoat (only for glossy black orbital ships like #8) */
  isGlossyHull?: boolean;
}

export const STARSHIP_GLB_SPECS: Record<PlaneId, StarshipGlbSpec> = {
  strizh_1: {
    url: '/assets/ships/ship_01_striker.glb',
    targetLength: 7.8,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 4.55,
    wingY: -0.1,
    // #1: vivid cyan flames dead-center inside the ship's own twin rear thruster openings (y=0.50)
    nozzlePositions: [
      [-0.73, 0.5, 1.94],
      [0.73, 0.5, 1.94],
    ],
    nozzleRadius: 0.28,
    exhaustStyle: 'clean_flame',
    missileScale: 1.06,
    mountStyle: 'twin_struts',
    // #1: medium-stout bespoke missile hanging forward under the front chin with nothing blocking its nose
    hardpoints: [[0, -1.62, -3.62]],
    strutAnchorOffset: [0, 0.34, 0.34],
    emissiveBoost: 0.12,
  },
  korsar_2: {
    url: '/assets/ships/ship_02_dispatcher.glb',
    targetLength: 9.2,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 3.85,
    wingY: -0.05,
    // #2: flames centered inside the rear bores of both SR-71 engine nacelles (y=-0.34, z=3.74)
    nozzlePositions: [
      [-2.16, -0.34, 3.74],
      [2.16, -0.34, 3.74],
    ],
    nozzleRadius: 0.34,
    exhaustStyle: 'recessed_bore',
    missileScale: 1.0,
    mountStyle: 'twin_struts',
    // #2: single SR-71 stealth dart cleanly tucked under belly centerline (nose whisker & belly nubs removed in GLB)
    hardpoints: [[0, -0.84, -0.3]],
    strutAnchorOffset: [0, 0.26, 0],
    emissiveBoost: 0.14,
  },
  typhoon_s: {
    url: '/assets/ships/ship_03_insurgent.glb',
    targetLength: 9.8,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 2.35,
    wingY: -0.04,
    // #3: twin deep recessed rear thruster openings (no protruding cones)
    nozzlePositions: [
      [-0.76, -0.04, 3.48],
      [0.76, -0.04, 3.48],
    ],
    nozzleRadius: 0.3,
    exhaustStyle: 'recessed_bore',
    missileScale: 0.94,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.56, -0.42, 1.02],
      [1.56, -0.42, 1.02],
      [-1.96, -0.4, 1.42],
      [1.96, -0.4, 1.42],
    ],
    strutAnchorOffset: [0, 0.28, 0],
    emissiveBoost: 0.13,
  },
  yastreb_m: {
    url: '/assets/ships/ship_04_spitfire.glb',
    targetLength: 9.6,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 4.35,
    wingY: -0.04,
    // #4: single central reactor exhaust dead-center in the ship's real rear turbine (y=-0.32)
    nozzlePositions: [[0, -0.32, 4.55]],
    nozzleRadius: 0.42,
    exhaustStyle: 'clean_flame',
    missileScale: 0.94,
    mountStyle: 'wingtip_collar',
    // #4: 4 unique X-wing proton torpedoes mounted flush on the EXACT 4 wingtips (gun spikes trimmed in GLB)
    hardpoints: [
      [-3.98, 1.46, 1.55],
      [3.98, 1.46, 1.55],
      [-3.98, -1.46, 1.55],
      [3.98, -1.46, 1.55],
    ],
    strutAnchorOffset: [0, 0, 0],
    emissiveBoost: 0.14,
  },
  valkyrie_gt: {
    url: '/assets/ships/ship_05_challenger.glb',
    targetLength: 7.8,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 4.8,
    wingY: -0.02,
    // #5: narrow stealth exhaust slot monolithically seated inside the real rear hull edge (z=1.95) + wake trail
    nozzlePositions: [[0, 0.28, 1.95]],
    nozzleRadius: 0.34,
    exhaustStyle: 'narrow_slit',
    wakeTrail: true,
    missileScale: 0.9,
    mountStyle: 'twin_struts',
    // Cleanly suspended below and behind the swept drooping wings (zero clipping into wing undersides)
    hardpoints: [
      [-1.62, -0.74, 0.2],
      [1.62, -0.74, 0.2],
      [-2.75, -1.04, 0.28],
      [2.75, -1.04, 0.28],
    ],
    strutAnchorOffset: [0, 0.28, -0.26],
    emissiveBoost: 0.14,
  },
  buran_9: {
    url: '/assets/ships/ship_06_bob.glb',
    targetLength: 9.6,
    lengthAxis: 'x',
    rotationY: Math.PI / 2,
    spanHalf: 2.65,
    wingY: -0.06,
    // #6: single recessed rear thruster cavity monolithically seated inside the solid rear engine hull (y=0.12, z=4.18)
    nozzlePositions: [[0, 0.12, 4.18]],
    nozzleRadius: 0.34,
    exhaustStyle: 'recessed_bore',
    missileScale: 0.92,
    mountStyle: 'side_struts',
    // #6: medium heavy missiles tucked flush along the lower-outer side pods
    hardpoints: [
      [-2.26, -0.45, 0.35],
      [2.26, -0.45, 0.35],
      [-2.52, -0.38, 1.05],
      [2.52, -0.38, 1.05],
    ],
    strutAnchorOffset: [-0.26, 0.12, 0],
    emissiveBoost: 0.12,
  },
  phantom_x: {
    url: '/assets/ships/ship_07_omen.glb',
    targetLength: 9.2,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 3.55,
    wingY: -0.04,
    // #7: twin flames emerging dead-center out of the ship's own upper round barrels (y=0.59, z=4.42)
    nozzlePositions: [
      [-0.68, 0.59, 4.42],
      [0.68, 0.59, 4.42],
    ],
    nozzleRadius: 0.34,
    exhaustStyle: 'clean_flame',
    missileScale: 0.92,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.7, -0.62, 0.72],
      [1.7, -0.62, 0.72],
      [-2.62, -0.36, 1.05],
      [2.62, -0.36, 1.05],
    ],
    strutAnchorOffset: [0, 0.28, 0],
    emissiveBoost: 0.18,
  },
  mirage_v: {
    url: '/assets/ships/ship_08_imperial.glb',
    targetLength: 9.4,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 3.35,
    wingY: -0.04,
    // #8: flame dead-center straight out of the ship's real top 3D dorsal turbine pod (y=1.22, z=0.94)
    nozzlePositions: [[0, 1.22, 0.94]],
    nozzleRadius: 0.27,
    exhaustStyle: 'clean_flame',
    missileScale: 0.88,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.55, -1.42, 1.42],
      [1.55, -1.42, 1.42],
      [-2.52, -1.26, 1.52],
      [2.52, -1.26, 1.52],
    ],
    strutAnchorOffset: [0, 0.26, 0],
    emissiveBoost: 0.18,
    isGlossyHull: true,
  },
  thunder_s: {
    url: '/assets/ships/ship_09_executioner.glb',
    targetLength: 9.6,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 3.7,
    wingY: -0.04,
    // #9: twin subtle proud stealth rear exhaust openings tucked flush under rear wing deck (z=4.18)
    nozzlePositions: [
      [-1.08, -0.14, 4.18],
      [1.08, -0.14, 4.18],
    ],
    nozzleRadius: 0.34,
    exhaustStyle: 'slight_lip',
    missileScale: 0.9,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.66, -0.5, 1.28],
      [1.66, -0.5, 1.28],
      [-2.35, -0.52, 1.9],
      [2.35, -0.52, 1.9],
    ],
    strutAnchorOffset: [0, 0.26, 0],
    emissiveBoost: 0.16,
  },
  sokol_x_gold: {
    url: '/assets/ships/ship_10_zenith.glb',
    targetLength: 9.8,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 4.35,
    wingY: -0.02,
    nozzlePositions: [
      [0, 0.06, 4.1],
      [-1.08, 0.02, 3.85],
      [1.08, 0.02, 3.85],
    ],
    nozzleRadius: 0.42,
    exhaustStyle: 'recessed_bore',
    missileScale: 1.0,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.75, -0.54, 0.45],
      [1.75, -0.54, 0.45],
      [-2.55, -0.54, 0.82],
      [2.55, -0.54, 0.82],
    ],
    strutAnchorOffset: [0, 0.3, 0],
    emissiveBoost: 0.14,
  },
};

const loader = new GLTFLoader();
const templateCache = new Map<PlaneId, Promise<THREE.Group>>();

/**
 * Slim twin aerodynamic micro-struts ("две палочки") attaching a missile directly to the
 * airframe — completely replaces chunky rectangular pylon boxes.
 */
function createTwinMicroStruts(
  hx: number,
  hy: number,
  hz: number,
  spec: StarshipGlbSpec,
  strutMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  if (spec.mountStyle === 'wingtip_collar') {
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.38, 12), strutMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(hx, hy, hz + 0.12);
    g.add(collar);
    return g;
  }

  const [ox, oy, oz] = spec.strutAnchorOffset;
  const sideSign = hx < 0 ? -1 : hx > 0 ? 1 : 0;
  const targetX = spec.mountStyle === 'side_struts' ? hx - sideSign * Math.abs(ox) : hx;
  const targetY = hy + oy;

  const rodGeo = new THREE.CylinderGeometry(0.02, 0.02, 1.0, 8);
  for (const dz of [-0.34, 0.34]) {
    const pStart = new THREE.Vector3(hx, hy + 0.06, hz + dz);
    const pEnd = new THREE.Vector3(targetX, targetY, hz + dz + oz);
    const dir = pEnd.clone().sub(pStart);
    const len = Math.max(0.06, dir.length());
    const rod = new THREE.Mesh(rodGeo, strutMat);
    rod.position.copy(pStart).addScaledVector(dir, 0.5);
    rod.scale.set(1, len, 1);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    g.add(rod);
  }
  return g;
}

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
    if (!mesh.geometry.attributes.normal) {
      mesh.geometry.computeVertexNormals();
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const upgraded = mats.map((m) => {
      if (m instanceof THREE.MeshStandardMaterial) {
        if (m.map) {
          m.map.anisotropy = 8;
          // Upgrade to realistic MeshPhysicalMaterial: embedded 3D-masked PBR map drives true
          // glass/mirror physics ONLY on windows while keeping hull paint crisp & satin (no oily blobs!)
          const glossy = Boolean(spec.isGlossyHull);
          const phys = new THREE.MeshPhysicalMaterial({
            color: m.color.clone(),
            map: m.map,
            roughnessMap: m.roughnessMap,
            metalnessMap: m.metalnessMap,
            metalness: m.metalnessMap ? 1.0 : 0.32,
            roughness: m.roughnessMap ? 1.0 : 0.38,
            clearcoat: glossy ? 0.78 : 0.1,
            clearcoatRoughness: glossy ? 0.08 : 0.34,
            reflectivity: glossy ? 0.96 : 0.55,
            envMapIntensity: glossy ? 1.55 : 1.05,
            emissive: new THREE.Color(0xffffff),
            emissiveMap: m.map,
            emissiveIntensity: spec.emissiveBoost,
            flatShading: false,
          });
          phys.needsUpdate = true;
          return phys;
        }
        const clone = m.clone();
        clone.flatShading = false;
        clone.metalness = Math.min(0.62, Math.max(0.32, clone.metalness || 0.42));
        clone.roughness = Math.min(0.42, Math.max(0.22, clone.roughness || 0.34));
        clone.envMapIntensity = 1.35;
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
 * Builds a complete AircraftRig powered by each starfighter's remastered 3D `.glb`
 * with embedded per-pixel PBR glass/metal maps, smooth welded normals, cohesive
 * plasma exhausts aligned directly to real engine openings, twin micro-struts, and
 * 10 unique bespoke missiles (ZERO floating caps or fake external turbines).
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

  // Cohesive realistic plasma flames aligned directly to each ship's real engine openings
  const afterburners: THREE.Mesh[] = [];
  for (const [nx, ny, nz] of spec.nozzlePositions) {
    const noz = createRecessedStarshipExhaust(
      nx,
      ny,
      nz,
      spec.nozzleRadius,
      def.flameColor,
      spec.exhaustStyle,
      Boolean(spec.wakeTrail)
    );
    root.add(noz.group);
    afterburners.push(noz.flame);
  }

  // Bespoke per-ship missiles mounted via slim twin micro-struts ("две палочки")
  const strutMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.84,
    roughness: 0.24,
  });
  const missileMeshes: THREE.Object3D[] = [];
  const baySlots = def.hasMissiles
    ? Math.min(spec.hardpoints.length, Math.max(def.baseMissileCapacity, visibleMissiles))
    : 0;
  for (let i = 0; i < baySlots; i++) {
    const [hx, hy, hz] = spec.hardpoints[i];
    const struts = createTwinMicroStruts(hx, hy, hz, spec, strutMat);
    root.add(struts);
    const m = createPlaneMatchedMissile(def.id, spec.missileScale);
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
  strobeLightLeft.visible = false;
  const strobeLightRight = new THREE.Mesh(
    strobeGeo,
    new THREE.MeshBasicMaterial({ color: 0x38e8ff, toneMapped: false })
  );
  strobeLightRight.position.copy(wingtipRight.position);
  strobeLightRight.visible = false;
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
