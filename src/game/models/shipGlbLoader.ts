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
    targetLength: 9.2,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 3.1,
    wingY: -0.44,
    // #1: White Starfleet Cruiser — twin cyan flames emerging straight from both long warp nacelles
    nozzlePositions: [
      [-2.64, -0.44, 4.53],
      [2.64, -0.44, 4.53],
    ],
    nozzleRadius: 0.22,
    exhaustStyle: 'clean_flame',
    missileScale: 1.0,
    mountStyle: 'twin_struts',
    hardpoints: [[0, -1.04, -1.85]],
    strutAnchorOffset: [0, 0.34, 0],
    emissiveBoost: 0.08,
  },
  korsar_2: {
    url: '/assets/ships/ship_02_dispatcher.glb',
    targetLength: 9.2,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 4.1,
    wingY: -0.58,
    // #2: SR-71 Blackbird — twin fiery flames dead-center out of both silver J58 engine nacelles
    nozzlePositions: [
      [-2.24, -0.53, 4.24],
      [2.24, -0.53, 4.24],
    ],
    nozzleRadius: 0.36,
    exhaustStyle: 'clean_flame',
    missileScale: 1.0,
    mountStyle: 'twin_struts',
    hardpoints: [[0, -0.96, -0.2]],
    strutAnchorOffset: [0, 0.28, 0],
    emissiveBoost: 0.1,
  },
  typhoon_s: {
    url: '/assets/ships/ship_03_insurgent.glb',
    targetLength: 9.8,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 3.1,
    wingY: -0.05,
    // #3: Crimson-White-Cyan Racer — twin vivid cyan flames dead-center inside recessed rear bores
    nozzlePositions: [
      [-0.83, -0.05, 4.21],
      [0.83, -0.05, 4.21],
    ],
    nozzleRadius: 0.3,
    exhaustStyle: 'clean_flame',
    missileScale: 0.94,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.56, -0.52, 1.35],
      [1.56, -0.52, 1.35],
      [-2.15, -0.52, 1.95],
      [2.15, -0.52, 1.95],
    ],
    strutAnchorOffset: [0, 0.3, 0],
    emissiveBoost: 0.1,
  },
  yastreb_m: {
    url: '/assets/ships/ship_04_spitfire.glb',
    targetLength: 9.6,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 4.2,
    wingY: 0.0,
    // #4: Crisp Red-White X-Wing — single bold central reactor flame dead-center at [0, 0, 4.57]
    nozzlePositions: [[0, 0.0, 4.57]],
    nozzleRadius: 0.42,
    exhaustStyle: 'clean_flame',
    missileScale: 0.94,
    mountStyle: 'wingtip_collar',
    // #4: 4 unique X-wing proton torpedoes mounted flush on all 4 exact wingtip mounts
    hardpoints: [
      [-4.07, 1.49, 1.77],
      [4.07, 1.49, 1.77],
      [-4.07, -1.49, 1.77],
      [4.07, -1.49, 1.77],
    ],
    strutAnchorOffset: [0, 0, 0],
    emissiveBoost: 0.1,
  },
  valkyrie_gt: {
    url: '/assets/ships/ship_05_challenger.glb',
    targetLength: 7.8,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 4.75,
    wingY: -0.45,
    // #5: Stealth Gunmetal Twin-Boom — monolithic rear shroud slit at [0, -0.08, 1.73] (ZERO gap!)
    nozzlePositions: [[0, -0.08, 1.73]],
    nozzleRadius: 0.28,
    exhaustStyle: 'narrow_slit',
    wakeTrail: true,
    missileScale: 0.9,
    mountStyle: 'twin_struts',
    // Cleanly suspended below & behind the drooping swept wings
    hardpoints: [
      [-1.72, -0.82, 0.72],
      [1.72, -0.82, 0.72],
      [-2.85, -1.08, 0.98],
      [2.85, -1.08, 0.98],
    ],
    strutAnchorOffset: [0, 0.34, -0.22],
    emissiveBoost: 0.1,
  },
  buran_9: {
    url: '/assets/ships/ship_06_bob.glb',
    targetLength: 9.6,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 2.65,
    wingY: -0.45,
    // #6: Midnight-Navy & Electric-Blue Corvette — monolithic central rear thruster at [0, -0.37, 4.29]
    nozzlePositions: [[0, -0.37, 4.29]],
    nozzleRadius: 0.36,
    exhaustStyle: 'clean_flame',
    missileScale: 0.92,
    mountStyle: 'side_struts',
    hardpoints: [
      [-2.15, -0.92, 0.65],
      [2.15, -0.92, 0.65],
      [-2.42, -0.88, 1.45],
      [2.42, -0.88, 1.45],
    ],
    strutAnchorOffset: [-0.26, 0.24, 0],
    emissiveBoost: 0.1,
  },
  phantom_x: {
    url: '/assets/ships/ship_07_omen.glb',
    targetLength: 9.2,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 3.55,
    wingY: -0.32,
    // #7: Matte-Black & Electric-Cyan Gunship — twin vivid cyan flames dead-center out of upper ribbed barrels
    nozzlePositions: [
      [-0.73, 0.32, 4.48],
      [0.73, 0.32, 4.48],
    ],
    nozzleRadius: 0.33,
    exhaustStyle: 'clean_flame',
    missileScale: 0.92,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.7, -0.78, 0.72],
      [1.7, -0.78, 0.72],
      [-2.62, -0.68, 1.05],
      [2.62, -0.68, 1.05],
    ],
    strutAnchorOffset: [0, 0.32, 0],
    emissiveBoost: 0.12,
  },
  mirage_v: {
    url: '/assets/ships/ship_08_imperial.glb',
    targetLength: 9.4,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 3.1,
    wingY: -0.92,
    // #8: Glossy Obsidian Orbital Interceptor — twin blue flames strictly out of BOTH side-wing engine pods!
    nozzlePositions: [
      [-2.46, -1.12, 2.19],
      [2.46, -1.12, 2.19],
    ],
    nozzleRadius: 0.34,
    exhaustStyle: 'clean_flame',
    missileScale: 0.88,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.45, -1.05, 1.38],
      [1.45, -1.05, 1.38],
      [-2.46, -1.78, 0.85],
      [2.46, -1.78, 0.85],
    ],
    strutAnchorOffset: [0, 0.28, 0],
    emissiveBoost: 0.12,
    isGlossyHull: true,
  },
  thunder_s: {
    url: '/assets/ships/ship_09_executioner.glb',
    targetLength: 9.6,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 4.15,
    wingY: -0.65,
    // #9: Hypersonic Matte-Slate Darkstar — twin flush stealth flames tucked neatly under trailing deck
    nozzlePositions: [
      [-1.14, -0.71, 4.46],
      [1.14, -0.71, 4.46],
    ],
    nozzleRadius: 0.3,
    exhaustStyle: 'clean_flame',
    missileScale: 0.9,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.66, -1.05, 1.35],
      [1.66, -1.05, 1.35],
      [-2.45, -1.05, 2.1],
      [2.45, -1.05, 2.1],
    ],
    strutAnchorOffset: [0, 0.28, 0],
    emissiveBoost: 0.12,
  },
  sokol_x_gold: {
    url: '/assets/ships/ship_10_zenith.glb',
    targetLength: 9.8,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 4.6,
    wingY: -0.18,
    // #10: White-Grey-Red-Gold Flagship — TRIPLE segmented turbines with glowing electric-cyan cores
    nozzlePositions: [
      [0, -0.04, 4.81],
      [-1.29, -0.1, 4.49],
      [1.29, -0.1, 4.49],
    ],
    nozzleRadius: 0.42,
    exhaustStyle: 'clean_flame',
    missileScale: 1.0,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-2.15, -0.58, 1.45],
      [2.15, -0.58, 1.45],
      [-3.15, -0.58, 2.15],
      [3.15, -0.58, 2.15],
    ],
    strutAnchorOffset: [0, 0.32, 0],
    emissiveBoost: 0.1,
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
          // Upgrade textured hull material cleanly while preserving Blender PBR parameters
          const glossy = Boolean(spec.isGlossyHull);
          const phys = new THREE.MeshPhysicalMaterial({
            color: m.color.clone(),
            map: m.map,
            roughnessMap: m.roughnessMap,
            metalnessMap: m.metalnessMap,
            metalness: m.metalnessMap ? 1.0 : m.metalness,
            roughness: m.roughnessMap ? 1.0 : m.roughness,
            clearcoat: glossy ? 0.72 : 0.1,
            clearcoatRoughness: glossy ? 0.08 : 0.34,
            reflectivity: glossy ? 0.95 : 0.55,
            envMapIntensity: glossy ? 1.5 : 1.05,
            emissive: new THREE.Color(0xffffff),
            emissiveMap: m.map,
            emissiveIntensity: spec.emissiveBoost,
            flatShading: false,
          });
          phys.needsUpdate = true;
          return phys;
        }
        // Preserve authored Blender PBR materials (e.g. White Cruiser #1, CockpitMirrorGlass, TitaniumNozzleRim)
        const isMirrorGlass = m.roughness < 0.08 || /glass|window|mirror/i.test(m.name || '');
        const hasOwnEmissive = m.emissive.r + m.emissive.g + m.emissive.b > 0.05;
        // Painted hull: keep the authored paint color rich & saturated (no color-mixed glow,
        // tamed metal/env reflections so red stays red, navy stays navy, black stays black).
        const phys = new THREE.MeshPhysicalMaterial({
          color: m.color.clone(),
          metalness: isMirrorGlass ? m.metalness : Math.min(m.metalness, 0.35),
          roughness: isMirrorGlass ? m.roughness : Math.max(m.roughness, 0.32),
          clearcoat: isMirrorGlass ? 1.0 : spec.isGlossyHull ? 0.7 : 0.18,
          clearcoatRoughness: isMirrorGlass ? 0.03 : 0.22,
          reflectivity: isMirrorGlass ? 0.98 : 0.45,
          envMapIntensity: isMirrorGlass ? 1.6 : spec.isGlossyHull ? 0.9 : 0.55,
          emissive: hasOwnEmissive ? m.emissive.clone() : new THREE.Color(0x000000),
          emissiveIntensity: hasOwnEmissive ? m.emissiveIntensity : 0,
          flatShading: false,
        });
        phys.needsUpdate = true;
        return phys;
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
