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
  /** Optional wide soft-cornered rectangular thruster flame [fullWidth, fullHeight] (e.g. #7 unified thruster) */
  wideRectExhaust?: [number, number];
  wakeTrail?: boolean;
  missileScale: number;
  mountStyle: 'twin_struts' | 'side_struts' | 'wingtip_side_rail' | 'top_rail' | 'wingtip_over_under';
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
    missileScale: 0.86,
    mountStyle: 'twin_struts',
    // #1: Mounted cleanly under the center of the rectangular engineering hull (slightly back from saucer!)
    hardpoints: [[0, -0.82, 0.28]],
    strutAnchorOffset: [0, 0.30, 0],
    emissiveBoost: 0.08,
  },
  korsar_2: {
    url: '/assets/ships/ship_02_dispatcher.glb',
    targetLength: 9.2,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 4.1,
    wingY: -0.52,
    // #2: SR-71 Blackbird — twin fiery flames dead-center out of both brushed-titanium J58 nacelles
    nozzlePositions: [
      [-2.23, -0.52, 4.38],
      [2.23, -0.52, 4.38],
    ],
    nozzleRadius: 0.35,
    exhaustStyle: 'clean_flame',
    missileScale: 0.86,
    mountStyle: 'twin_struts',
    // #2: 2 symmetric missiles slung directly midway between the central fuselage and both J58 turbines
    hardpoints: [
      [-1.18, -0.88, 0.65],
      [1.18, -0.88, 0.65],
    ],
    strutAnchorOffset: [0, 0.22, 0],
    emissiveBoost: 0.1,
  },
  typhoon_s: {
    url: '/assets/ships/ship_03_insurgent.glb',
    targetLength: 9.8,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 3.2,
    wingY: -0.08,
    // #3: Crimson-White-Cyan Racer — twin vivid cyan flames dead-center inside flush rear bores
    nozzlePositions: [
      [-0.83, -0.23, 4.17],
      [0.83, -0.23, 4.17],
    ],
    nozzleRadius: 0.3,
    exhaustStyle: 'clean_flame',
    missileScale: 0.94,
    mountStyle: 'top_rail',
    // #3: Mounted cleanly ON TOP-SIDES of the crimson swept wings (zero clash with lower wing contour!)
    hardpoints: [
      [-1.58, 0.18, 1.58],
      [1.58, 0.18, 1.58],
      [-2.18, 0.11, 2.08],
      [2.18, 0.11, 2.08],
    ],
    strutAnchorOffset: [0, -0.22, 0],
    emissiveBoost: 0.1,
  },
  yastreb_m: {
    url: '/assets/ships/ship_04_spitfire.glb',
    targetLength: 9.6,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 4.15,
    wingY: 0.0,
    // #4: Next-Gen Aerodynamic Red-White X-Wing — single bold central reactor flame dead-center at [0, 0, 4.60]
    nozzlePositions: [[0, 0.0, 4.60]],
    nozzleRadius: 0.41,
    exhaustStyle: 'clean_flame',
    missileScale: 0.74,
    mountStyle: 'wingtip_side_rail',
    // #4: 4 clearly separate proton torpedoes clipped onto exterior wingtip launch rail brackets!
    hardpoints: [
      [-4.24, 1.49, 1.72],
      [4.24, 1.49, 1.72],
      [-4.24, -1.49, 1.72],
      [4.24, -1.49, 1.72],
    ],
    strutAnchorOffset: [0.22, 0, 0],
    emissiveBoost: 0.1,
  },
  valkyrie_gt: {
    url: '/assets/ships/ship_05_challenger.glb',
    targetLength: 7.8,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 4.75,
    wingY: -0.45,
    // #5: Stealth Gunmetal Twin-Boom — monolithic rectangular 2D thrust-vectoring slit at [0, -0.07, 1.62]
    nozzlePositions: [[0, -0.07, 1.62]],
    nozzleRadius: 0.28,
    exhaustStyle: 'narrow_slit',
    wakeTrail: true,
    missileScale: 0.72,
    mountStyle: 'twin_struts',
    // Compact proportional stealth darts suspended cleanly beneath the swept wings
    hardpoints: [
      [-1.72, -0.78, 0.72],
      [1.72, -0.78, 0.72],
      [-2.82, -1.02, 0.96],
      [2.82, -1.02, 0.96],
    ],
    strutAnchorOffset: [0, 0.30, -0.18],
    emissiveBoost: 0.1,
  },
  buran_9: {
    url: '/assets/ships/ship_06_bob.glb',
    targetLength: 9.6,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 5.65,
    wingY: -0.66,
    // #6: Futuristic Metallic Sapphire-Steel Interceptor — rounded aerodynamic central rear thruster
    nozzlePositions: [[0, -0.49, 4.64]],
    nozzleRadius: 0.31,
    exhaustStyle: 'clean_flame',
    missileScale: 0.80,
    mountStyle: 'twin_struts',
    // #6: 4 missiles slung forward under the swept wings so all 4 are clearly visible in hangar & flight
    hardpoints: [
      [-2.08, -0.96, -0.28],
      [2.08, -0.96, -0.28],
      [-3.28, -0.98, 0.52],
      [3.28, -0.98, 0.52],
    ],
    strutAnchorOffset: [0, 0.24, 0.24],
    emissiveBoost: 0.1,
  },
  phantom_x: {
    url: '/assets/ships/ship_07_omen.glb',
    targetLength: 9.2,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 5.14,
    wingY: -0.98,
    // #7: Unified Monolithic Soft-Cornered Rectangular Thruster + Single Curved Centerline Shark-Fin!
    nozzlePositions: [[0, -0.44, 4.48]],
    nozzleRadius: 0.48,
    exhaustStyle: 'clean_flame',
    wideRectExhaust: [1.74, 0.58],
    wakeTrail: true,
    missileScale: 0.68,
    mountStyle: 'twin_struts',
    // #7: All 4 missiles cleanly slung UNDERNEATH the elongated swept wings
    hardpoints: [
      [-1.88, -1.26, 0.92],
      [1.88, -1.26, 0.92],
      [-3.22, -1.30, 1.15],
      [3.22, -1.30, 1.15],
    ],
    strutAnchorOffset: [0, 0.26, 0],
    emissiveBoost: 0.12,
  },
  mirage_v: {
    url: '/assets/ships/ship_08_imperial.glb',
    targetLength: 9.4,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 2.8,
    wingY: -0.54,
    // #8: Sleek Glossy Obsidian Orbital Interceptor — twin blue flames strictly out of BOTH side-wing engine pods!
    nozzlePositions: [
      [-2.46, -0.73, 2.16],
      [2.46, -0.73, 2.16],
    ],
    nozzleRadius: 0.24,
    exhaustStyle: 'clean_flame',
    missileScale: 0.58,
    mountStyle: 'twin_struts',
    // #8: 2 compact proportional missiles neatly side-by-side UNDER EACH WING (NEVER under outer turbine pods!)
    hardpoints: [
      [-1.02, -0.56, 1.15],
      [1.02, -0.56, 1.15],
      [-1.58, -0.70, 1.32],
      [1.58, -0.70, 1.32],
    ],
    strutAnchorOffset: [0, 0.20, 0],
    emissiveBoost: 0.12,
    isGlossyHull: true,
  },
  thunder_s: {
    url: '/assets/ships/ship_09_executioner.glb',
    targetLength: 9.6,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 4.62,
    wingY: -0.60,
    // #9: Hypersonic SR-72 Darkstar — twin flush stealth flames tucked neatly inside rear trapezoidal shrouds
    nozzlePositions: [
      [-1.17, -0.66, 4.76],
      [1.17, -0.66, 4.76],
    ],
    nozzleRadius: 0.24,
    exhaustStyle: 'clean_flame',
    missileScale: 0.68,
    mountStyle: 'twin_struts',
    hardpoints: [
      [-1.98, -0.86, 1.85],
      [1.98, -0.86, 1.85],
      [-2.82, -0.84, 2.55],
      [2.82, -0.84, 2.55],
    ],
    strutAnchorOffset: [0, 0.22, 0],
    emissiveBoost: 0.12,
  },
  sokol_x_gold: {
    url: '/assets/ships/ship_10_zenith.glb',
    targetLength: 9.8,
    lengthAxis: 'z',
    rotationY: 0,
    spanHalf: 3.86,
    wingY: -0.39,
    // #10: Ultimate Hypersonic Arrowhead Plasma Waverider — twin recessed solar-gold plasma thrusters inside rounded rear dome
    nozzlePositions: [
      [-0.65, -0.26, 4.70],
      [0.65, -0.26, 4.70],
    ],
    nozzleRadius: 0.28,
    exhaustStyle: 'clean_flame',
    wakeTrail: true,
    missileScale: 0.72,
    mountStyle: 'twin_struts',
    // #10: 4 sleek missiles slung cleanly underneath the flat stealth waverider belly
    hardpoints: [
      [-1.32, -0.78, 0.95],
      [1.32, -0.78, 0.95],
      [-2.25, -0.70, 1.55],
      [2.25, -0.70, 1.55],
    ],
    strutAnchorOffset: [0, 0.22, 0],
    emissiveBoost: 0.12,
    isGlossyHull: true,
  },
};

const loader = new GLTFLoader();
const templateCache = new Map<PlaneId, Promise<THREE.Group>>();
const missileGlbCache = new Map<string, Promise<THREE.Group>>();

const MISSILE_GLB_URLS: Record<PlaneId, string> = {
  strizh_1: '/assets/missiles/missile_01.glb',
  korsar_2: '/assets/missiles/missile_02.glb',
  typhoon_s: '/assets/missiles/missile_03.glb',
  yastreb_m: '/assets/missiles/missile_04.glb',
  valkyrie_gt: '/assets/missiles/missile_05.glb',
  buran_9: '/assets/missiles/missile_06.glb',
  phantom_x: '/assets/missiles/missile_07.glb',
  mirage_v: '/assets/missiles/missile_08.glb',
  thunder_s: '/assets/missiles/missile_09.glb',
  sokol_x_gold: '/assets/missiles/missile_10.glb',
};

function loadMissileGlbTemplate(url: string): Promise<THREE.Group> {
  const cached = missileGlbCache.get(url);
  if (cached) return cached;
  const p = new Promise<THREE.Group>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        gltf.scene.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          const upgraded = mats.map((m) => {
            if (m instanceof THREE.MeshStandardMaterial) {
              const hasEmit = m.emissive.r + m.emissive.g + m.emissive.b > 0.05;
              const phys = new THREE.MeshPhysicalMaterial({
                color: m.color.clone(),
                metalness: m.metalness,
                roughness: Math.max(0.12, m.roughness),
                clearcoat: 0.35,
                clearcoatRoughness: 0.12,
                envMapIntensity: 1.15,
                emissive: hasEmit ? m.emissive.clone() : new THREE.Color(0x000000),
                emissiveIntensity: hasEmit ? m.emissiveIntensity : 0,
              });
              phys.needsUpdate = true;
              return phys;
            }
            return m;
          });
          mesh.material = Array.isArray(mesh.material) ? upgraded : upgraded[0];
        });
        resolve(gltf.scene);
      },
      undefined,
      (err) => reject(err)
    );
  });
  missileGlbCache.set(url, p);
  return p;
}

/**
 * Creates a bespoke futuristic Blender 5.3.1 missile for the given ship (with instant procedural fallback
 * replaced seamlessly once the tiny ~18 KB .glb loads).
 */
export function createBespokeBlenderMissile(planeId: PlaneId, scale = 1.0): THREE.Group {
  const holder = new THREE.Group();
  const fallback = createPlaneMatchedMissile(planeId, scale);
  holder.add(fallback);

  const url = MISSILE_GLB_URLS[planeId];
  if (url && typeof window !== 'undefined' && typeof fetch === 'function') {
    void loadMissileGlbTemplate(url)
      .then((tpl) => {
        const inst = tpl.clone(true);
        inst.scale.setScalar(scale);
        holder.remove(fallback);
        holder.add(inst);
      })
      .catch(() => {});
  }
  return holder;
}

/**
 * Slim twin aerodynamic micro-struts ("две палочки") attaching a missile directly to the
 * airframe — completely replaces chunky rectangular pylon boxes.
 */
function createTwinMicroStruts(
  hx: number,
  hy: number,
  hz: number,
  slotIndex: number,
  spec: StarshipGlbSpec,
  strutMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const sideSign = hx < 0 ? -1 : hx > 0 ? 1 : 0;

  if (spec.mountStyle === 'wingtip_side_rail') {
    // Crisp exterior horizontal wingtip launch rail bracket (#4 X-Wing): clearly shows missile clipped onto tip!
    const railBar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.05, 0.72), strutMat);
    railBar.position.set(hx - sideSign * 0.12, hy, hz);
    g.add(railBar);
    for (const dz of [-0.26, 0.26]) {
      const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.036, 0.06), strutMat);
      clamp.position.set(hx - sideSign * 0.11, hy, hz + dz);
      g.add(clamp);
    }
    return g;
  }

  const [ox, oy, oz] = spec.strutAnchorOffset;
  let targetY = hy + oy;
  let startYOffset = oy >= 0 ? 0.05 : -0.05;

  if (spec.mountStyle === 'wingtip_over_under') {
    // Slots 0,1 sit BELOW wingtip block (struts reach UP); slots 2,3 sit ABOVE wingtip block (struts reach DOWN)
    const isUpperSlot = slotIndex >= 2;
    targetY = isUpperSlot ? hy - Math.abs(oy) : hy + Math.abs(oy);
    startYOffset = isUpperSlot ? -0.05 : 0.05;
  } else if (spec.mountStyle === 'top_rail') {
    targetY = hy - Math.abs(oy);
    startYOffset = -0.05;
  }

  const targetX = spec.mountStyle === 'side_struts' ? hx - sideSign * Math.abs(ox) : hx;
  const rodGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.0, 8);
  const spreadZ = spec.missileScale < 0.7 ? 0.22 : 0.30;
  for (const dz of [-spreadZ, spreadZ]) {
    const pStart = new THREE.Vector3(hx, hy + startYOffset, hz + dz);
    const pEnd = new THREE.Vector3(targetX, targetY, hz + dz + oz);
    const dir = pEnd.clone().sub(pStart);
    const len = Math.max(0.05, dir.length());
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
            roughness: m.roughnessMap ? 1.0 : Math.max(m.roughness, 0.16),
            clearcoat: glossy ? 0.58 : 0.1,
            clearcoatRoughness: glossy ? 0.11 : 0.34,
            reflectivity: glossy ? 0.84 : 0.55,
            envMapIntensity: glossy ? 1.22 : 0.94,
            emissive: new THREE.Color(0xffffff),
            emissiveMap: m.map,
            emissiveIntensity: spec.emissiveBoost,
            flatShading: false,
          });
          phys.needsUpdate = true;
          return phys;
        }
        // Preserve authored Blender PBR materials: authentic metallic alloys & glossy dark hulls
        // with balanced reflections (crisp aerospace feel, never flat matte figurines or blinding glare).
        const isGlassLens = m.transparent || /glasslens/i.test(m.name || '');
        const isMirrorGlass = !isGlassLens && (m.roughness < 0.08 || /glass|window|mirror/i.test(m.name || ''));
        const isTrueMetal =
          !isGlassLens &&
          !isMirrorGlass &&
          (m.metalness >= 0.55 || /silver|titanium|steel|chrome|metal|gunmetal|iron/i.test(m.name || ''));
        const hasOwnEmissive = m.emissive.r + m.emissive.g + m.emissive.b > 0.05;
        const phys = new THREE.MeshPhysicalMaterial({
          color: m.color.clone(),
          metalness: isGlassLens
            ? Math.min(0.25, m.metalness)
            : isMirrorGlass
            ? m.metalness
            : isTrueMetal
            ? Math.min(0.96, Math.max(0.62, m.metalness))
            : Math.min(m.metalness, 0.34),
          roughness: isGlassLens
            ? 0.02
            : isMirrorGlass
            ? m.roughness
            : isTrueMetal
            ? Math.max(0.14, Math.min(0.36, m.roughness))
            : Math.max(m.roughness, 0.26),
          clearcoat: isGlassLens || isMirrorGlass ? 1.0 : spec.isGlossyHull ? 0.65 : isTrueMetal ? 0.34 : 0.2,
          clearcoatRoughness: isGlassLens ? 0.015 : isMirrorGlass ? 0.04 : spec.isGlossyHull ? 0.09 : isTrueMetal ? 0.12 : 0.24,
          reflectivity: isGlassLens || isMirrorGlass ? 0.96 : isTrueMetal ? 0.92 : spec.isGlossyHull ? 0.84 : 0.5,
          envMapIntensity: isGlassLens ? 1.45 : isMirrorGlass ? 1.25 : isTrueMetal ? 1.25 : spec.isGlossyHull ? 0.88 : 0.6,
          transparent: isGlassLens,
          opacity: isGlassLens ? (m.opacity < 0.99 ? m.opacity : 0.54) : 1.0,
          ior: isGlassLens ? 1.52 : 1.5,
          depthWrite: !isGlassLens,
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
  wrapper.updateMatrixWorld(true);

  // Measure the true outermost trailing-edge wingtip coordinates of THIS specific starfighter GLB
  let minX = Infinity;
  let maxX = -Infinity;
  const v = new THREE.Vector3();
  const invWrapper = new THREE.Matrix4().copy(wrapper.matrixWorld).invert();
  const meshToWrapper = new THREE.Matrix4();

  orientPivot.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry?.attributes?.position) return;
    const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
    meshToWrapper.multiplyMatrices(invWrapper, mesh.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(meshToWrapper);
      if (v.x < minX) minX = v.x;
      if (v.x > maxX) maxX = v.x;
    }
  });

  if (Number.isFinite(minX) && Number.isFinite(maxX) && maxX - minX > 0.5) {
    const span = maxX - minX;
    const band = Math.max(0.14, span * 0.055);
    const leftPts: THREE.Vector3[] = [];
    const rightPts: THREE.Vector3[] = [];
    let leftMaxZ = -Infinity;
    let rightMaxZ = -Infinity;

    orientPivot.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.geometry?.attributes?.position) return;
      const pos = mesh.geometry.attributes.position as THREE.BufferAttribute;
      meshToWrapper.multiplyMatrices(invWrapper, mesh.matrixWorld);
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i).applyMatrix4(meshToWrapper);
        if (v.x <= minX + band) {
          leftPts.push(v.clone());
          if (v.z > leftMaxZ) leftMaxZ = v.z;
        } else if (v.x >= maxX - band) {
          rightPts.push(v.clone());
          if (v.z > rightMaxZ) rightMaxZ = v.z;
        }
      }
    });

    const avgTrailing = (pts: THREE.Vector3[], maxZ: number) => {
      const rear = pts.filter((p) => p.z >= maxZ - 0.35);
      const list = rear.length > 0 ? rear : pts;
      let sx = 0;
      let sy = 0;
      let sz = 0;
      for (const p of list) {
        sx += p.x;
        sy += p.y;
        sz += p.z;
      }
      const n = Math.max(1, list.length);
      return { x: sx / n, y: sy / n, z: sz / n };
    };

    if (leftPts.length > 0 && rightPts.length > 0) {
      const lt = avgTrailing(leftPts, leftMaxZ);
      const rt = avgTrailing(rightPts, rightMaxZ);
      const tipX = Math.max(0.6, (Math.abs(lt.x) + Math.abs(rt.x)) * 0.5);
      const tipY = (lt.y + rt.y) * 0.5;
      // Nudge +0.08 behind trailing edge so the vapor line strictly starts right off the tip and never pokes ahead
      const tipZ = (lt.z + rt.z) * 0.5 + 0.08;
      wrapper.userData.measuredWingtip = { x: tipX, y: tipY, z: tipZ };
    }
  }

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

  // Wingtip contrail anchors + crisp nav strobes (snapped to each ship's true measured GLB wingtips on load)
  const fallbackTipZ = Math.max(1.85, spec.targetLength * 0.3);
  const wingtipLeft = new THREE.Object3D();
  wingtipLeft.position.set(-spec.spanHalf, spec.wingY, fallbackTipZ);
  const wingtipRight = new THREE.Object3D();
  wingtipRight.position.set(spec.spanHalf, spec.wingY, fallbackTipZ);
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

  // Asynchronously attach the real 3D .glb starship in browser environments
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    void loadShipTemplate(def)
      .then((template) => {
        const instance = template.clone(true);
        modelSlot.remove(fallbackHull);
        fallbackHull.geometry.dispose();
        fallbackMat.dispose();
        modelSlot.add(instance);
        const tip = template.userData.measuredWingtip as
          | { x: number; y: number; z: number }
          | undefined;
        if (tip) {
          wingtipLeft.position.set(-tip.x, tip.y, tip.z);
          wingtipRight.position.set(tip.x, tip.y, tip.z);
          strobeLightLeft.position.copy(wingtipLeft.position);
          strobeLightRight.position.copy(wingtipRight.position);
        }
      })
      .catch(() => {
        // Keep fallback silhouette if offline
      });
  }

/**
 * Builds ONE massive wide soft-cornered rectangular (superellipse) plasma jet flame
 * matching Ship #7 Specter's unified monolithic rear thruster nozzle 1-to-1.
 */
function createWideRoundedRectExhaust(
  x: number,
  y: number,
  z: number,
  fullW: number,
  fullH: number,
  flameColorHex: number
): { group: THREE.Group; flame: THREE.Mesh } {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const innerColor = new THREE.Color(flameColorHex);
  const hotCoreColor = innerColor.clone().lerp(new THREE.Color(0xffffff), 0.54);
  const plumeLen = 4.4;

  // Helper: 32-segment superellipse tapered plume along local +Y (rotated onto +Z to match engine throttle pulse!)
  const makeSuperellipsePlume = (w0: number, h0: number, w1: number, h1: number, len: number) => {
    const segs = 32;
    const geo = new THREE.CylinderGeometry(1, 1, len, segs, 6, true);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const expP = 2.0 / 3.4;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const ang = Math.atan2(pz, px);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const sx = Math.sign(ca) * Math.pow(Math.abs(ca), expP);
      const sz = Math.sign(sa) * Math.pow(Math.abs(sa), expP);
      const t = THREE.MathUtils.clamp((py + len * 0.5) / len, 0, 1);
      // Smooth aerodynamic bell-curve taper along the jet length
      const taper = Math.pow(1 - t, 0.72);
      const curW = (w1 + (w0 - w1) * taper) * 0.5;
      const curH = (h1 + (h0 - h1) * taper) * 0.5;
      pos.setX(i, sx * curW);
      pos.setZ(i, sz * curH);
    }
    geo.computeVertexNormals();
    return geo;
  };

  // Recessed glowing soft-rounded rectangular throat plate inside nozzle bore
  const throatShape = new THREE.Shape();
  const tw = fullW * 0.48;
  const th = fullH * 0.46;
  const expP = 2.0 / 3.4;
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const vx = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), expP) * tw;
    const vy = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), expP) * th;
    if (i === 0) throatShape.moveTo(vx, vy);
    else throatShape.lineTo(vx, vy);
  }
  const throat = new THREE.Mesh(
    new THREE.ShapeGeometry(throatShape),
    new THREE.MeshBasicMaterial({
      color: hotCoreColor,
      transparent: true,
      opacity: 0.90,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  throat.position.z = -0.02;
  g.add(throat);

  // Outer glowing wide rectangular plasma sheath
  const flame = new THREE.Mesh(
    makeSuperellipsePlume(fullW * 0.96, fullH * 0.94, fullW * 0.14, fullH * 0.16, plumeLen),
    new THREE.MeshBasicMaterial({
      color: flameColorHex,
      transparent: true,
      opacity: 0.58,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  flame.rotation.x = Math.PI / 2;
  flame.position.z = plumeLen * 0.5 - 0.03;

  // Saturated mid rectangular plasma core
  const midCore = new THREE.Mesh(
    makeSuperellipsePlume(fullW * 0.78, fullH * 0.74, fullW * 0.10, fullH * 0.12, plumeLen * 0.74),
    new THREE.MeshBasicMaterial({
      color: innerColor,
      transparent: true,
      opacity: 0.74,
      blending: THREE.NormalBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  midCore.position.y = -plumeLen * 0.13;
  flame.add(midCore);

  // Blazing white-hot inner plasma bar
  const hotCore = new THREE.Mesh(
    makeSuperellipsePlume(fullW * 0.54, fullH * 0.48, fullW * 0.06, fullH * 0.08, plumeLen * 0.44),
    new THREE.MeshBasicMaterial({
      color: hotCoreColor,
      transparent: true,
      opacity: 0.88,
      blending: THREE.NormalBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  hotCore.position.y = -plumeLen * 0.28;
  flame.add(hotCore);

  g.add(flame);
  return { group: g, flame };
}

  // Cohesive realistic plasma flames aligned directly to each ship's real engine openings
  const afterburners: THREE.Mesh[] = [];
  for (const [nx, ny, nz] of spec.nozzlePositions) {
    const noz = spec.wideRectExhaust
      ? createWideRoundedRectExhaust(nx, ny, nz, spec.wideRectExhaust[0], spec.wideRectExhaust[1], def.flameColor)
      : createRecessedStarshipExhaust(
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
    const struts = createTwinMicroStruts(hx, hy, hz, i, spec, strutMat);
    root.add(struts);
    const m = createBespokeBlenderMissile(def.id, spec.missileScale);
    m.position.set(hx, hy, hz);
    m.visible = i < visibleMissiles;
    root.add(m);
    missileMeshes.push(m);
  }

  // Wingtip contrail anchors & strobes already created and wired to measured GLB wingtips above.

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
