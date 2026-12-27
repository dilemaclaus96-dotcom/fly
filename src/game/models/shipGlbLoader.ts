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

interface CanopyOverlaySpec {
  pos: [number, number, number];
  scale: [number, number, number];
  rotX?: number;
  sideMirrors?: boolean;
  wraparound?: boolean;
}

interface StarshipGlbSpec {
  url: string;
  targetLength: number;
  lengthAxis: 'x' | 'z';
  rotationY: number;
  rotationX?: number;
  spanHalf: number;
  wingY: number;
  nozzlePositions: [number, number, number][];
  nozzleRadius: number;
  exhaustStyle: StarshipExhaustStyle;
  wakeTrail?: boolean;
  missileScale: number;
  mountStyle: 'twin_struts' | 'side_struts' | 'wingtip_collar';
  /** Exact missile positions [x, y, z] + attachment anchor offset [dx, dy, dz] to ship body */
  hardpoints: [number, number, number][];
  strutAnchorOffset: [number, number, number];
  /** Glossy mirrored dark-obsidian cockpit canopy overlay */
  canopyMirror?: CanopyOverlaySpec;
  /** Subtle self-illumination of baked albedo so dark hulls read clearly in space */
  emissiveBoost: number;
}

export const STARSHIP_GLB_SPECS: Record<PlaneId, StarshipGlbSpec> = {
  strizh_1: {
    url: '/assets/ships/ship_01_striker.glb',
    targetLength: 7.8,
    lengthAxis: 'z',
    rotationY: Math.PI,
    rotationX: 0.14,
    spanHalf: 4.55,
    wingY: -0.1,
    nozzlePositions: [
      [-0.72, 0.42, 1.45],
      [0.72, 0.42, 1.45],
    ],
    nozzleRadius: 0.34,
    exhaustStyle: 'recessed_round',
    missileScale: 1.06,
    mountStyle: 'twin_struts',
    // #1: single medium-stout missile mounted forward underneath the chin bulge
    hardpoints: [[0, -0.94, -1.78]],
    strutAnchorOffset: [0, 0.34, 0.1],
    canopyMirror: { pos: [0, 0.42, -1.35], scale: [0.62, 0.34, 1.15], rotX: 0.18, sideMirrors: true },
    emissiveBoost: 0.14,
  },
  korsar_2: {
    url: '/assets/ships/ship_02_dispatcher.glb',
    targetLength: 9.2,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 3.85,
    wingY: -0.05,
    // #2: recessed deep cavities directly on the rear of both SR-71 engine nacelles
    nozzlePositions: [
      [-2.12, 0.06, 3.86],
      [2.12, 0.06, 3.86],
    ],
    nozzleRadius: 0.4,
    exhaustStyle: 'recessed_round',
    missileScale: 1.0,
    mountStyle: 'twin_struts',
    // #2: single SR-71 stealth dart cleanly tucked under belly centerline
    hardpoints: [[0, -0.58, -0.25]],
    strutAnchorOffset: [0, 0.24, 0],
    canopyMirror: { pos: [0, 0.38, -2.05], scale: [0.46, 0.24, 1.18], rotX: 0.08 },
    emissiveBoost: 0.16,
  },
  typhoon_s: {
    url: '/assets/ships/ship_03_insurgent.glb',
    targetLength: 9.8,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 2.35,
    wingY: -0.04,
    // #3: twin deep recessed rear thruster cavities
    nozzlePositions: [
      [-0.86, -0.02, 3.32],
      [0.86, -0.02, 3.32],
    ],
    nozzleRadius: 0.34,
    exhaustStyle: 'recessed_round',
    missileScale: 0.94,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.46, -0.46, 0.85],
      [1.46, -0.46, 0.85],
      [-1.92, -0.44, 1.28],
      [1.92, -0.44, 1.28],
    ],
    strutAnchorOffset: [0, 0.3, 0],
    canopyMirror: { pos: [0, 0.48, -0.15], scale: [0.5, 0.26, 1.05], rotX: 0.06 },
    emissiveBoost: 0.15,
  },
  yastreb_m: {
    url: '/assets/ships/ship_04_spitfire.glb',
    targetLength: 9.6,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 4.35,
    wingY: -0.04,
    // #4: single central rear reactor turbine dead-center
    nozzlePositions: [[0, -0.04, 3.85]],
    nozzleRadius: 0.48,
    exhaustStyle: 'recessed_round',
    missileScale: 0.94,
    mountStyle: 'wingtip_collar',
    // #4: 4 bespoke proton torpedoes mounted right on the 4 X-wing tips (no floating pylons!)
    hardpoints: [
      [-4.12, 0.92, 1.38],
      [4.12, 0.92, 1.38],
      [-4.12, -0.68, 1.38],
      [4.12, -0.68, 1.38],
    ],
    strutAnchorOffset: [0, 0, 0],
    canopyMirror: { pos: [0, 0.48, 0.65], scale: [0.54, 0.3, 1.15], rotX: 0.04, sideMirrors: true },
    emissiveBoost: 0.15,
  },
  valkyrie_gt: {
    url: '/assets/ships/ship_05_challenger.glb',
    targetLength: 7.8,
    lengthAxis: 'z',
    rotationY: Math.PI,
    rotationX: 0.08,
    spanHalf: 4.8,
    wingY: -0.02,
    // #5: razor-narrow stealth rear exhaust slot + luminous jet wake trail
    nozzlePositions: [[0, 0.14, 2.32]],
    nozzleRadius: 0.36,
    exhaustStyle: 'narrow_slit',
    wakeTrail: true,
    missileScale: 0.92,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.68, -0.44, 0.22],
      [1.68, -0.44, 0.22],
      [-2.74, -0.64, 0.48],
      [2.74, -0.64, 0.48],
    ],
    strutAnchorOffset: [0, 0.32, 0],
    canopyMirror: { pos: [0, 0.44, -1.25], scale: [0.46, 0.26, 1.12], rotX: 0.14 },
    emissiveBoost: 0.16,
  },
  buran_9: {
    url: '/assets/ships/ship_06_bob.glb',
    targetLength: 9.6,
    lengthAxis: 'x',
    rotationY: Math.PI / 2,
    spanHalf: 2.65,
    wingY: -0.06,
    // #6: single deep recessed central thruster cavity at rear
    nozzlePositions: [[0, 0.08, 4.18]],
    nozzleRadius: 0.46,
    exhaustStyle: 'recessed_round',
    missileScale: 0.92,
    mountStyle: 'side_struts',
    // #6: medium heavy missiles side-mounted right on the lower-outer edges of the side pods
    hardpoints: [
      [-2.14, -0.32, 0.42],
      [2.14, -0.32, 0.42],
      [-2.44, -0.26, 1.08],
      [2.44, -0.26, 1.08],
    ],
    strutAnchorOffset: [-0.28, 0.12, 0],
    canopyMirror: { pos: [0, 0.62, -1.05], scale: [0.68, 0.3, 1.38], rotX: 0.1 },
    emissiveBoost: 0.18,
  },
  phantom_x: {
    url: '/assets/ships/ship_07_omen.glb',
    targetLength: 9.2,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 3.55,
    wingY: -0.04,
    // #7: twin rear cylindrical turbines lifted accurately to y=+0.56
    nozzlePositions: [
      [-0.72, 0.56, 4.18],
      [0.72, 0.56, 4.18],
    ],
    nozzleRadius: 0.38,
    exhaustStyle: 'recessed_round',
    missileScale: 0.92,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.72, -0.44, 0.78],
      [1.72, -0.44, 0.78],
      [-2.62, -0.44, 1.04],
      [2.62, -0.44, 1.04],
    ],
    strutAnchorOffset: [0, 0.3, 0],
    canopyMirror: { pos: [0, 0.54, -1.15], scale: [0.56, 0.28, 1.25], rotX: 0.12 },
    emissiveBoost: 0.2,
  },
  mirage_v: {
    url: '/assets/ships/ship_08_imperial.glb',
    targetLength: 9.4,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 3.35,
    wingY: -0.04,
    // #8: single top dorsal turbine cavity on upper pod
    nozzlePositions: [[0, 0.86, 1.92]],
    nozzleRadius: 0.34,
    exhaustStyle: 'recessed_round',
    missileScale: 0.88,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.52, -0.74, 0.55],
      [1.52, -0.74, 0.55],
      [-2.3, -0.88, 1.15],
      [2.3, -0.88, 1.15],
    ],
    strutAnchorOffset: [0, 0.28, 0],
    canopyMirror: { pos: [0, 0.42, -1.65], scale: [0.44, 0.22, 1.08], rotX: 0.08 },
    emissiveBoost: 0.2,
  },
  thunder_s: {
    url: '/assets/ships/ship_09_executioner.glb',
    targetLength: 9.6,
    lengthAxis: 'z',
    rotationY: Math.PI,
    spanHalf: 3.7,
    wingY: -0.04,
    // #9: twin slightly proud rear stealth nozzles tucked under rear wings
    nozzlePositions: [
      [-0.95, -0.06, 4.35],
      [0.95, -0.06, 4.35],
    ],
    nozzleRadius: 0.36,
    exhaustStyle: 'protruding_stealth',
    missileScale: 0.9,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.68, -0.42, 1.18],
      [1.68, -0.42, 1.18],
      [-2.42, -0.42, 1.72],
      [2.42, -0.42, 1.72],
    ],
    strutAnchorOffset: [0, 0.28, 0],
    // #9: continuous seamless flush black-mirror canopy capping the top ridge cleanly
    canopyMirror: { pos: [0, 0.36, -1.42], scale: [0.72, 0.26, 1.48], rotX: 0.06, wraparound: true },
    emissiveBoost: 0.2,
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
    exhaustStyle: 'recessed_round',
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

function createMirroredCanopyOverlay(spec: CanopyOverlaySpec): THREE.Group {
  const grp = new THREE.Group();
  const mirrorMat = new THREE.MeshPhysicalMaterial({
    color: 0x050810,
    metalness: 0.96,
    roughness: 0.03,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    reflectivity: 1.0,
    envMapIntensity: 2.25,
  });

  const domeGeo = new THREE.SphereGeometry(
    1.0,
    28,
    18,
    0,
    Math.PI * 2,
    0,
    spec.wraparound ? Math.PI * 0.58 : Math.PI * 0.5
  );
  const dome = new THREE.Mesh(domeGeo, mirrorMat);
  dome.position.set(spec.pos[0], spec.pos[1], spec.pos[2]);
  dome.scale.set(spec.scale[0], spec.scale[1], spec.scale[2]);
  if (spec.rotX) dome.rotation.x = spec.rotX;
  grp.add(dome);

  if (spec.sideMirrors) {
    const sideGeo = new THREE.SphereGeometry(0.5, 16, 12);
    for (const side of [-1, 1]) {
      const visor = new THREE.Mesh(sideGeo, mirrorMat);
      visor.position.set(
        side * (spec.scale[0] * 0.88),
        spec.pos[1] - spec.scale[1] * 0.22,
        spec.pos[2] - spec.scale[2] * 0.08
      );
      visor.scale.set(0.24, spec.scale[1] * 0.55, spec.scale[2] * 0.65);
      grp.add(visor);
    }
  }
  return grp;
}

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
    // Sleek wingtip rail collar for Ship #4 X-wing tip torpedoes (no protruding vertical strut!)
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.42, 12), strutMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(hx, hy, hz + 0.08);
    g.add(collar);
    return g;
  }

  const [ox, oy, oz] = spec.strutAnchorOffset;
  const sideSign = hx < 0 ? -1 : hx > 0 ? 1 : 0;
  const targetX = spec.mountStyle === 'side_struts' ? hx - sideSign * Math.abs(ox) : hx;
  const targetY = hy + oy;

  const rodGeo = new THREE.CylinderGeometry(0.021, 0.021, 1.0, 8);
  for (const dz of [-0.36, 0.36]) {
    const pStart = new THREE.Vector3(hx, hy + 0.06, hz + dz);
    const pEnd = new THREE.Vector3(targetX, targetY, hz + dz + oz);
    const dir = pEnd.clone().sub(pStart);
    const len = Math.max(0.08, dir.length());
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
  if (spec.rotationX) orientPivot.rotation.x = spec.rotationX;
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
        const clone = m.clone();
        // Force smooth shading (eliminates low-poly diamond/faceted look)
        clone.flatShading = false;
        if (clone.map) {
          clone.map.anisotropy = 8;
          // Preserve exact baked TRELLIS colors & details while keeping dark hulls clearly readable in space
          clone.metalness = Math.min(0.42, Math.max(0.24, clone.metalness || 0.34));
          clone.roughness = Math.min(0.46, Math.max(0.28, clone.roughness || 0.36));
          clone.envMapIntensity = 1.45;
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
 * Builds a complete AircraftRig powered by each starfighter's dedicated remastered 3D `.glb`
 * with welded smooth normals, mirrored dark-glass canopies, recessed futuristic plasma thrusters,
 * twin micro-strut mounts (zero bulky pylons), and bespoke per-ship missiles.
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

  // Glossy mirrored dark-obsidian cockpit glass overlay ("эффект зеркал")
  if (spec.canopyMirror) {
    root.add(createMirroredCanopyOverlay(spec.canopyMirror));
  }

  // Recessed deep-bore plasma thrusters aligned directly into each ship's real engine cavities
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

  // Bespoke per-ship missiles mounted via twin slim titanium micro-struts ("две палочки")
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
