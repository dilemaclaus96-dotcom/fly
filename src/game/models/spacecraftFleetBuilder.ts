import * as THREE from 'three';
import type { PlaneDef, PlaneId } from '../airCatalog';
import type { AircraftRig } from '../aircraftBuilder';
import {
  createAileronPivot,
  createAngledSupersonicIntake,
  loftAirfoilWing,
  loftFuselage,
  makeDefaultCockpitFrame,
  mirrorGeometryX,
  type FuselageStation,
} from './aircraftGeoUtils';
import {
  addHeatSinkLouvers,
  addNeonConduit,
  addSternDiffuserVanes,
  buildPanoramicCanopy,
  buildSweptTailFinGeo,
  createGiantAnnularRingTurbine,
  createRectangularVectorNozzle,
  createRoundPlasmaTurbine,
  getSpacecraftHullTextures,
} from './spacecraftMaterialsAndParts';
import { buildUniqueSpacecraftMissile, UNIQUE_MISSILE_SPECS } from './spacecraftMissilesBuilder';

export type SternLayoutKind =
  | 'vtail_tight_twin_round'
  | 'wide_delta_triple_row_shroud'
  | 'split_stern_wide_twin_center_fin'
  | 'catamaran_twin_boom_quad_2plus2'
  | 'diamond_stealth_rect_vector_slit'
  | 'gunship_armored_quad_2x2'
  | 'hypersonic_giant_ring_plus_wingtip_boosters'
  | 'xwing_four_corner_nozzles'
  | 'predator_triangle_triple_petals'
  | 'flagship_triplane_five_nozzle_array';

export interface SpacecraftDesignMeta {
  id: PlaneId;
  archetype: string;
  sternLayout: SternLayoutKind;
  nozzleCount: number;
  wingLayersCount: number;
  missileArchetype: string;
  airframeScale: number;
  wingtip: [number, number, number];
  aileron: { x: number; y: number; z: number; width: number; chord: number };
  missileHardpoints: [number, number, number][];
}

export const SPACECRAFT_DESIGN_SPECS: Record<PlaneId, SpacecraftDesignMeta> = {
  strizh_1: {
    id: 'strizh_1',
    archetype: 'narrow_stealth_vtail_interceptor',
    sternLayout: 'vtail_tight_twin_round',
    nozzleCount: 2,
    wingLayersCount: 2,
    missileArchetype: UNIQUE_MISSILE_SPECS.strizh_1.archetype,
    airframeScale: 0.90,
    wingtip: [3.35, 0.04, 1.85],
    aileron: { x: 1.85, y: -0.02, z: 2.02, width: 1.05, chord: 0.34 },
    missileHardpoints: [[0, -0.62, 0.15]],
  },
  korsar_2: {
    id: 'korsar_2',
    archetype: 'wide_aggressive_delta_triple_row',
    sternLayout: 'wide_delta_triple_row_shroud',
    nozzleCount: 3,
    wingLayersCount: 2,
    missileArchetype: UNIQUE_MISSILE_SPECS.korsar_2.archetype,
    airframeScale: 0.88,
    wingtip: [4.55, 0.04, 2.25],
    aileron: { x: 2.75, y: -0.02, z: 2.38, width: 1.38, chord: 0.36 },
    missileHardpoints: [[0, -0.66, 0.05]],
  },
  typhoon_s: {
    id: 'typhoon_s',
    archetype: 'forward_swept_split_stern_nacelles',
    sternLayout: 'split_stern_wide_twin_center_fin',
    nozzleCount: 2,
    wingLayersCount: 2,
    missileArchetype: UNIQUE_MISSILE_SPECS.typhoon_s.archetype,
    airframeScale: 0.88,
    wingtip: [4.25, 0.16, -1.25],
    aileron: { x: 2.65, y: 0.06, z: 0.65, width: 1.15, chord: 0.34 },
    missileHardpoints: [
      [-1.95, -0.34, -0.35],
      [1.95, -0.34, -0.35],
      [-2.85, -0.32, -0.82],
      [2.85, -0.32, -0.82],
    ],
  },
  yastreb_m: {
    id: 'yastreb_m',
    archetype: 'twin_fuselage_catamaran_fangs',
    sternLayout: 'catamaran_twin_boom_quad_2plus2',
    nozzleCount: 4,
    wingLayersCount: 2,
    missileArchetype: UNIQUE_MISSILE_SPECS.yastreb_m.archetype,
    airframeScale: 0.86,
    wingtip: [4.55, 0.08, 1.95],
    aileron: { x: 3.15, y: 0.04, z: 1.98, width: 1.18, chord: 0.34 },
    missileHardpoints: [
      [-2.55, -0.34, 0.35],
      [2.55, -0.34, 0.35],
      [-3.45, -0.32, 0.85],
      [3.45, -0.32, 0.85],
    ],
  },
  valkyrie_gt: {
    id: 'valkyrie_gt',
    archetype: 'flat_diamond_stealth_vector',
    sternLayout: 'diamond_stealth_rect_vector_slit',
    nozzleCount: 2,
    wingLayersCount: 2,
    missileArchetype: UNIQUE_MISSILE_SPECS.valkyrie_gt.archetype,
    airframeScale: 0.88,
    wingtip: [4.65, 0.0, 0.92],
    aileron: { x: 2.45, y: -0.02, z: 2.15, width: 1.32, chord: 0.34 },
    missileHardpoints: [
      [-1.85, -0.30, 0.35],
      [1.85, -0.30, 0.35],
      [-2.78, -0.28, 0.68],
      [2.78, -0.28, 0.68],
    ],
  },
  buran_9: {
    id: 'buran_9',
    archetype: 'heavy_assault_gunship_quad_2x2',
    sternLayout: 'gunship_armored_quad_2x2',
    nozzleCount: 4,
    wingLayersCount: 3,
    missileArchetype: UNIQUE_MISSILE_SPECS.buran_9.archetype,
    airframeScale: 0.85,
    wingtip: [4.55, -0.08, 1.85],
    aileron: { x: 2.75, y: -0.04, z: 1.88, width: 1.28, chord: 0.38 },
    missileHardpoints: [
      [-2.15, -0.44, 0.25],
      [2.15, -0.44, 0.25],
      [-3.15, -0.46, 0.78],
      [3.15, -0.46, 0.78],
    ],
  },
  phantom_x: {
    id: 'phantom_x',
    archetype: 'hypersonic_needle_giant_ring_blade',
    sternLayout: 'hypersonic_giant_ring_plus_wingtip_boosters',
    nozzleCount: 3,
    wingLayersCount: 2,
    missileArchetype: UNIQUE_MISSILE_SPECS.phantom_x.archetype,
    airframeScale: 0.86,
    wingtip: [4.05, 0.02, 2.25],
    aileron: { x: 2.35, y: 0.0, z: 2.08, width: 1.15, chord: 0.32 },
    missileHardpoints: [
      [-1.78, -0.34, 0.55],
      [1.78, -0.34, 0.55],
      [-2.68, -0.32, 1.12],
      [2.68, -0.32, 1.12],
    ],
  },
  mirage_v: {
    id: 'mirage_v',
    archetype: 'split_xwing_four_consoles_quad',
    sternLayout: 'xwing_four_corner_nozzles',
    nozzleCount: 4,
    wingLayersCount: 4,
    missileArchetype: UNIQUE_MISSILE_SPECS.mirage_v.archetype,
    airframeScale: 0.86,
    wingtip: [4.55, 1.55, 1.65],
    aileron: { x: 2.45, y: -0.62, z: 1.85, width: 1.15, chord: 0.32 },
    missileHardpoints: [
      [-2.15, -0.92, 0.52],
      [2.15, -0.92, 0.52],
      [-3.25, -1.32, 0.98],
      [3.25, -1.32, 0.98],
    ],
  },
  thunder_s: {
    id: 'thunder_s',
    archetype: 'predator_dual_deck_triangle_petals',
    sternLayout: 'predator_triangle_triple_petals',
    nozzleCount: 3,
    wingLayersCount: 2,
    missileArchetype: UNIQUE_MISSILE_SPECS.thunder_s.archetype,
    airframeScale: 0.85,
    wingtip: [4.65, 0.12, 1.75],
    aileron: { x: 2.75, y: -0.18, z: 1.98, width: 1.28, chord: 0.34 },
    missileHardpoints: [
      [-2.05, -0.52, 0.35],
      [2.05, -0.52, 0.35],
      [-3.05, -0.54, 0.88],
      [3.05, -0.54, 0.88],
    ],
  },
  sokol_x_gold: {
    id: 'sokol_x_gold',
    archetype: 'flagship_obsidian_gold_triplane_penta',
    sternLayout: 'flagship_triplane_five_nozzle_array',
    nozzleCount: 5,
    wingLayersCount: 3,
    missileArchetype: UNIQUE_MISSILE_SPECS.sokol_x_gold.archetype,
    airframeScale: 0.82,
    wingtip: [4.85, 0.08, 2.25],
    aileron: { x: 2.75, y: 0.02, z: 2.22, width: 1.38, chord: 0.36 },
    missileHardpoints: [
      [-2.15, -0.52, 0.55],
      [2.15, -0.52, 0.55],
      [-3.22, -0.54, 1.18],
      [3.22, -0.54, 1.18],
    ],
  },
};

interface BuildContext {
  def: PlaneDef;
  airframe: THREE.Group;
  wingGroup: THREE.Group;
  neonGroup: THREE.Group;
  afterburners: THREE.Mesh[];
  hullMat: THREE.MeshPhysicalMaterial;
  secondaryMat: THREE.MeshStandardMaterial;
  contrastMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  darkAlloyMat: THREE.MeshStandardMaterial;
  isSoftwareGl: boolean;
}

function addMirroredWing(
  parent: THREE.Object3D,
  loft: Parameters<typeof loftAirfoilWing>[0],
  mat: THREE.Material,
  offsetY = 0,
  rotZ = 0
): void {
  const geoR = loftAirfoilWing(loft);
  const geoL = mirrorGeometryX(geoR);
  const mR = new THREE.Mesh(geoR, mat);
  mR.position.y = offsetY;
  if (rotZ) mR.rotation.z = rotZ;
  const mL = new THREE.Mesh(geoL, mat);
  mL.position.y = offsetY;
  if (rotZ) mL.rotation.z = -rotZ;
  parent.add(mR, mL);
}

function addTailFin(
  parent: THREE.Object3D,
  opts: {
    offsetX: number;
    offsetY: number;
    rootLeZ: number;
    rootTeZ: number;
    tipLeZ: number;
    tipTeZ: number;
    height: number;
    cantAngle: number;
    mirror: boolean;
    mat: THREE.Material;
    neonHex?: number;
    rootThick?: number;
  }
): void {
  const finGeo = buildSweptTailFinGeo(
    opts.rootLeZ,
    opts.rootTeZ,
    opts.tipLeZ,
    opts.tipTeZ,
    opts.height,
    opts.rootThick ?? 0.14
  );
  const sides = opts.mirror ? [1, -1] : [1];
  for (const side of sides) {
    const wrap = new THREE.Group();
    wrap.position.set(side * opts.offsetX, opts.offsetY, 0);
    wrap.rotation.z = -side * opts.cantAngle;
    wrap.add(new THREE.Mesh(finGeo, opts.mat));
    if (opts.neonHex !== undefined) {
      addNeonConduit(
        wrap,
        [
          [0, 0.08, opts.rootLeZ + 0.14],
          [0, opts.height * 0.88, opts.tipLeZ + 0.08],
        ],
        0.025,
        opts.neonHex,
        false
      );
    }
    parent.add(wrap);
  }
}

function addNoseNeedle(parent: THREE.Object3D, zStart: number, y: number, mat: THREE.Material, x = 0): void {
  const needle = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.56, 12), mat);
  needle.rotation.x = -Math.PI / 2;
  needle.position.set(x, y, zStart - 0.24);
  parent.add(needle);
}

function makeFuselageLoft(
  stations: FuselageStation[],
  mat: THREE.Material,
  name = 'fuselage-hull',
  radialSegs = 36
): THREE.Mesh {
  const m = new THREE.Mesh(loftFuselage(stations, radialSegs), mat);
  m.name = name;
  return m;
}

// ============================================================================
// SHIP #1: ISKRA (strizh_1) — Narrow Sleek Stealth Interceptor
// V-Tail, 2 large round plasma nozzles tight side-by-side, light ceramic + graphite + cyan
// ============================================================================
function buildShip01_Iskra(ctx: BuildContext): THREE.Group {
  const { airframe, wingGroup, neonGroup, afterburners, hullMat, secondaryMat, contrastMat, trimMat, darkAlloyMat, isSoftwareGl } = ctx;

  // Razor-narrow aerodynamic ceramic dart hull
  const hullStations: FuselageStation[] = [
    { z: -5.35, rx: 0.025, ryTop: 0.022, ryBot: 0.02, cy: -0.06, u: 0, flatBottom: 0.3, chinePower: 1.15 },
    { z: -4.15, rx: 0.34, ryTop: 0.22, ryBot: 0.17, cy: -0.02, u: 0.14, flatBottom: 0.55, chinePower: 1.38 },
    { z: -2.45, rx: 0.68, ryTop: 0.42, ryBot: 0.30, cy: 0.03, u: 0.34, flatBottom: 0.72, chinePower: 1.48 },
    { z: -0.45, rx: 0.92, ryTop: 0.52, ryBot: 0.38, cy: 0.04, u: 0.56, flatBottom: 0.78, chinePower: 1.44 },
    { z: 1.65, rx: 1.02, ryTop: 0.48, ryBot: 0.36, cy: 0.03, u: 0.78, flatBottom: 0.76, chinePower: 1.34 },
    { z: 3.15, rx: 0.94, ryTop: 0.38, ryBot: 0.30, cy: 0.02, u: 0.94, flatBottom: 0.7, chinePower: 1.24 },
    { z: 3.45, rx: 0.76, ryTop: 0.26, ryBot: 0.22, cy: 0.02, u: 1.0, flatBottom: 0.65, chinePower: 1.15 },
  ];
  airframe.add(makeFuselageLoft(hullStations, hullMat, 'fuselage-hull'));
  addNoseNeedle(airframe, -5.35, -0.06, darkAlloyMat);

  // Contrasting graphite dorsal spine ridge leading directly to rear heat diffuser
  const spineStations: FuselageStation[] = [
    { z: 0.35, rx: 0.04, ryTop: 0.04, ryBot: 0.02, cy: 0.48, u: 0, chinePower: 1.2 },
    { z: 1.25, rx: 0.34, ryTop: 0.26, ryBot: 0.06, cy: 0.44, u: 0.3, chinePower: 1.45 },
    { z: 2.55, rx: 0.28, ryTop: 0.22, ryBot: 0.06, cy: 0.38, u: 0.76, chinePower: 1.4 },
    { z: 3.32, rx: 0.14, ryTop: 0.12, ryBot: 0.04, cy: 0.30, u: 1.0, chinePower: 1.2 },
  ];
  airframe.add(makeFuselageLoft(spineStations, secondaryMat, 'dorsal-spine', 20));

  // Sculpted side stealth air intakes
  const intake = createAngledSupersonicIntake({
    innerX: 0.44,
    width: 0.56,
    halfHeight: 0.22,
    centerY: -0.04,
    frontZ: -1.45,
    rearZ: 2.65,
    bottomRakeZ: 0.45,
    outerSweepZ: 0.42,
  });
  const throatMat = new THREE.MeshStandardMaterial({ color: 0x050912, roughness: 0.9 });
  airframe.add(
    new THREE.Mesh(intake.shellGeo, secondaryMat),
    new THREE.Mesh(mirrorGeometryX(intake.shellGeo), secondaryMat),
    new THREE.Mesh(intake.throatGeo, throatMat),
    new THREE.Mesh(mirrorGeometryX(intake.throatGeo), throatMat)
  );

  // Panoramic canopy
  const canopyMesh = buildPanoramicCanopy(
    { frontZ: -2.45, rearZ: 0.48, width: 0.50, height: 0.45, baseY: 0.34, frameStruts: 1 },
    0x082038,
    0x38f0ff,
    darkAlloyMat,
    isSoftwareGl
  );
  airframe.add(canopyMesh);

  // Narrow razor cranked-delta primary wing + contrasting graphite layered shoulder strake
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.62,
      spanEnd: 3.35,
      rootLeZ: -1.55,
      rootTeZ: 2.25,
      kinkFrac: 0.42,
      kinkLeZ: -0.15,
      kinkTeZ: 1.98,
      tipLeZ: 1.15,
      tipTeZ: 2.15,
      rootThickness: 0.22,
      tipThickness: 0.055,
      dihedralRise: -0.04,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 16,
    },
    hullMat,
    0.0
  );
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.72,
      spanEnd: 2.45,
      rootLeZ: -0.75,
      rootTeZ: 1.45,
      tipLeZ: 0.75,
      tipTeZ: 1.75,
      rootThickness: 0.10,
      tipThickness: 0.036,
      dihedralRise: 0.14,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 10,
    },
    secondaryMat,
    0.15
  );

  // Signature V-Tail (outward canted ceramic/graphite fins) + sharp outward wingtip winglets
  addTailFin(airframe, {
    offsetX: 0.62,
    offsetY: 0.24,
    rootLeZ: 1.25,
    rootTeZ: 3.22,
    tipLeZ: 2.48,
    tipTeZ: 3.68,
    height: 1.38,
    cantAngle: 0.62,
    mirror: true,
    mat: secondaryMat,
    neonHex: 0x38f0ff,
  });
  addTailFin(airframe, {
    offsetX: 3.25,
    offsetY: -0.02,
    rootLeZ: 1.15,
    rootTeZ: 2.12,
    tipLeZ: 1.62,
    tipTeZ: 2.28,
    height: 0.56,
    cantAngle: 0.35,
    mirror: true,
    mat: contrastMat,
    neonHex: 0x38f0ff,
  });

  // BESPOKE STERN #1: 2 large round plasma nozzles mounted TIGHT side-by-side inside graphite collar + ventral diffuser + dorsal radiator!
  const collar = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.72, 0.76), darkAlloyMat);
  collar.position.set(0, 0.02, 2.95);
  airframe.add(collar);
  addHeatSinkLouvers(airframe, 0, 0.44, 2.75, 0.88, 0.22, 0.42, 4, trimMat, 0x38f0ff);
  addSternDiffuserVanes(airframe, -0.34, 2.95, 1.56, 5, 0.22, 0.62, darkAlloyMat);

  for (const sx of [-0.48, 0.48]) {
    const pod = createRoundPlasmaTurbine(
      { x: sx, y: 0.02, z: 3.22, radius: 0.47, length: 1.42 },
      0x38f0ff,
      0x38f0ff,
      secondaryMat,
      darkAlloyMat
    );
    airframe.add(pod.group);
    afterburners.push(pod.flame);
  }

  // Cyan energy strips along ceramic wings and dorsal graphite spine
  addNeonConduit(neonGroup, [[0.68, 0.12, -1.25], [1.92, 0.06, 0.05], [3.18, -0.02, 1.28]], 0.036, 0x38f0ff, true);
  addNeonConduit(neonGroup, [[0.82, 0.22, -0.55], [2.28, 0.28, 0.92]], 0.028, 0x38f0ff, true);
  addNeonConduit(neonGroup, [[0, 0.72, 0.72], [0, 0.58, 3.12]], 0.034, 0x38f0ff, false);

  return canopyMesh;
}

// ============================================================================
// SHIP #2: KORSAR-X (korsar_2) — Wide Aggressive Delta Fighter
// 3 powerful round turbines in a horizontal row inside massive stern shroud, twin canted fins, white-silver + red/cyan
// ============================================================================
function buildShip02_Korsar(ctx: BuildContext): THREE.Group {
  const { airframe, wingGroup, neonGroup, afterburners, hullMat, secondaryMat, contrastMat, darkAlloyMat, isSoftwareGl } = ctx;

  // Broad muscular delta fuselage widening into massive triple-engine stern bay
  const hullStations: FuselageStation[] = [
    { z: -4.95, rx: 0.03, ryTop: 0.026, ryBot: 0.022, cy: -0.05, u: 0, flatBottom: 0.4, chinePower: 1.2 },
    { z: -3.55, rx: 0.52, ryTop: 0.30, ryBot: 0.22, cy: 0.0, u: 0.18, flatBottom: 0.65, chinePower: 1.48 },
    { z: -1.65, rx: 1.15, ryTop: 0.50, ryBot: 0.36, cy: 0.04, u: 0.42, flatBottom: 0.80, chinePower: 1.52 },
    { z: 0.65, rx: 1.65, ryTop: 0.58, ryBot: 0.40, cy: 0.04, u: 0.70, flatBottom: 0.84, chinePower: 1.45 },
    { z: 2.55, rx: 1.82, ryTop: 0.52, ryBot: 0.38, cy: 0.03, u: 0.92, flatBottom: 0.84, chinePower: 1.38 },
    { z: 3.15, rx: 1.74, ryTop: 0.44, ryBot: 0.34, cy: 0.03, u: 1.0, flatBottom: 0.82, chinePower: 1.32 },
  ];
  airframe.add(makeFuselageLoft(hullStations, hullMat, 'fuselage-hull'));
  addNoseNeedle(airframe, -4.95, -0.05, contrastMat);

  // Raised contrasting crimson-accented dorsal armor deck plate
  const deckPlate = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 2.35), secondaryMat);
  deckPlate.position.set(0, 0.52, 1.45);
  airframe.add(deckPlate);

  // Heavy forward chin intakes
  const intake = createAngledSupersonicIntake({
    innerX: 0.75,
    width: 0.78,
    halfHeight: 0.28,
    centerY: -0.05,
    frontZ: -1.65,
    rearZ: 2.45,
    bottomRakeZ: 0.52,
    outerSweepZ: 0.55,
  });
  const throatMat = new THREE.MeshStandardMaterial({ color: 0x050912, roughness: 0.9 });
  airframe.add(
    new THREE.Mesh(intake.shellGeo, secondaryMat),
    new THREE.Mesh(mirrorGeometryX(intake.shellGeo), secondaryMat),
    new THREE.Mesh(intake.throatGeo, throatMat),
    new THREE.Mesh(mirrorGeometryX(intake.throatGeo), throatMat)
  );

  const canopyMesh = buildPanoramicCanopy(
    { frontZ: -2.25, rearZ: 0.42, width: 0.62, height: 0.48, baseY: 0.38, frameStruts: 2 },
    0x101d30,
    0xff3b5c,
    darkAlloyMat,
    isSoftwareGl
  );
  airframe.add(canopyMesh);

  // Broad aggressive wide-chord delta wings + raised crimson-slate beveled shoulder armor plates
  addMirroredWing(
    wingGroup,
    {
      spanStart: 1.05,
      spanEnd: 4.55,
      rootLeZ: -1.85,
      rootTeZ: 2.65,
      kinkFrac: 0.52,
      kinkLeZ: 0.15,
      kinkTeZ: 2.45,
      tipLeZ: 1.45,
      tipTeZ: 2.55,
      rootThickness: 0.28,
      tipThickness: 0.068,
      dihedralRise: 0.04,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 16,
    },
    hullMat,
    0.0
  );
  addMirroredWing(
    wingGroup,
    {
      spanStart: 1.25,
      spanEnd: 3.35,
      rootLeZ: -0.85,
      rootTeZ: 1.85,
      tipLeZ: 0.85,
      tipTeZ: 2.15,
      rootThickness: 0.12,
      tipThickness: 0.045,
      dihedralRise: 0.12,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 10,
    },
    contrastMat,
    0.18
  );

  // Twin stout outward-canted armored tail stabilizers framing the massive 3-engine shroud
  addTailFin(airframe, {
    offsetX: 1.62,
    offsetY: 0.26,
    rootLeZ: 1.05,
    rootTeZ: 3.15,
    tipLeZ: 2.25,
    tipTeZ: 3.55,
    height: 1.38,
    cantAngle: 0.36,
    mirror: true,
    mat: secondaryMat,
    neonHex: 0xff3b5c,
  });

  // BESPOKE STERN #2: MASSIVE TRAPEZOIDAL ARMORED STERN SHROUD housing 3 POWERFUL ROUND TURBINES IN A HORIZONTAL ROW!
  const shroudTop = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.16, 1.05), darkAlloyMat);
  shroudTop.position.set(0, 0.54, 2.98);
  const shroudBot = new THREE.Mesh(new THREE.BoxGeometry(3.32, 0.16, 1.05), darkAlloyMat);
  shroudBot.position.set(0, -0.44, 2.98);
  const shroudLeft = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.02, 1.05), secondaryMat);
  shroudLeft.position.set(-1.68, 0.05, 2.98);
  const shroudRight = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.02, 1.05), secondaryMat);
  shroudRight.position.set(1.68, 0.05, 2.98);
  airframe.add(shroudTop, shroudBot, shroudLeft, shroudRight);

  addHeatSinkLouvers(airframe, 0, 0.62, 2.48, 2.25, 0.24, 0.45, 5, darkAlloyMat, 0x38d9ff);
  addSternDiffuserVanes(airframe, -0.52, 2.95, 2.85, 7, 0.20, 0.72, darkAlloyMat);

  // 3 turbines in a bold horizontal row: [-1.04, 0, +1.04]
  for (const [tx, rad, flame] of [
    [-1.04, 0.44, 0x38d9ff],
    [0.0, 0.48, 0xff4560],
    [1.04, 0.44, 0x38d9ff],
  ] as [number, number, number][]) {
    const pod = createRoundPlasmaTurbine(
      { x: tx, y: 0.04, z: 3.12, radius: rad, length: 1.38 },
      flame,
      0xff3b5c,
      secondaryMat,
      darkAlloyMat
    );
    airframe.add(pod.group);
    afterburners.push(pod.flame);
  }

  // Dual red + ice-blue high-contrast neon accents
  addNeonConduit(neonGroup, [[1.15, 0.12, -1.45], [2.75, 0.08, 0.25], [4.38, 0.04, 1.62]], 0.04, 0xff3b5c, true);
  addNeonConduit(neonGroup, [[1.35, 0.26, -0.55], [3.18, 0.30, 1.05]], 0.03, 0x38d9ff, true);
  addNeonConduit(neonGroup, [[-1.55, 0.62, 3.48], [1.55, 0.62, 3.48]], 0.032, 0x38d9ff, false);

  return canopyMesh;
}

// ============================================================================
// SHIP #3: TYPHOON-SIGMA (typhoon_s) — Forward-Swept Split-Stern Interceptor
// Dramatic FORWARD-SWEPT wings, split stern with 2 widely spaced long cylindrical engine nacelles + 1 tall CENTRAL stabilizer!
// ============================================================================
function buildShip03_Typhoon(ctx: BuildContext): THREE.Group {
  const { airframe, wingGroup, neonGroup, afterburners, hullMat, secondaryMat, contrastMat, darkAlloyMat, isSoftwareGl } = ctx;

  // Tapered central fighter fuselage ending cleanly in a central tail boom + tall dorsal fin
  const hullStations: FuselageStation[] = [
    { z: -5.25, rx: 0.025, ryTop: 0.022, ryBot: 0.02, cy: -0.04, u: 0, flatBottom: 0.35, chinePower: 1.2 },
    { z: -3.65, rx: 0.46, ryTop: 0.28, ryBot: 0.22, cy: 0.01, u: 0.18, flatBottom: 0.6, chinePower: 1.42 },
    { z: -1.65, rx: 0.82, ryTop: 0.48, ryBot: 0.34, cy: 0.04, u: 0.42, flatBottom: 0.72, chinePower: 1.45 },
    { z: 0.55, rx: 0.88, ryTop: 0.46, ryBot: 0.34, cy: 0.04, u: 0.68, flatBottom: 0.7, chinePower: 1.38 },
    { z: 2.35, rx: 0.56, ryTop: 0.34, ryBot: 0.24, cy: 0.05, u: 0.88, flatBottom: 0.6, chinePower: 1.25 },
    { z: 3.35, rx: 0.26, ryTop: 0.20, ryBot: 0.16, cy: 0.08, u: 1.0, flatBottom: 0.5, chinePower: 1.15 },
  ];
  airframe.add(makeFuselageLoft(hullStations, hullMat, 'fuselage-hull'));
  addNoseNeedle(airframe, -5.25, -0.04, contrastMat);

  const canopyMesh = buildPanoramicCanopy(
    { frontZ: -2.45, rearZ: 0.52, width: 0.56, height: 0.48, baseY: 0.36, frameStruts: 1 },
    0x091c2e,
    0x4ff0ff,
    darkAlloyMat,
    isSoftwareGl
  );
  airframe.add(canopyMesh);

  // Forward canard whiskers for aggressive forward-swept aerodynamics
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.52,
      spanEnd: 1.85,
      rootLeZ: -2.95,
      rootTeZ: -2.05,
      tipLeZ: -2.55,
      tipTeZ: -1.85,
      rootThickness: 0.10,
      tipThickness: 0.038,
      dihedralRise: 0.08,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 8,
    },
    contrastMat,
    0.06
  );

  // SIGNATURE FORWARD-SWEPT WINGS (root aft, tips thrusting dramatically FORWARD to z = -1.65!)
  addMirroredWing(
    wingGroup,
    {
      spanStart: 1.35,
      spanEnd: 4.35,
      rootLeZ: -0.15,
      rootTeZ: 1.95,
      kinkFrac: 0.46,
      kinkLeZ: -0.95,
      kinkTeZ: 0.72,
      tipLeZ: -1.78,
      tipTeZ: -0.62,
      rootThickness: 0.24,
      tipThickness: 0.06,
      dihedralRise: 0.14,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 16,
    },
    hullMat,
    0.02
  );
  // Inner armored truss wings bridging central hull to the 2 widely spaced cylindrical nacelles
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.42,
      spanEnd: 1.56,
      rootLeZ: -0.55,
      rootTeZ: 2.35,
      tipLeZ: -0.65,
      tipTeZ: 2.55,
      rootThickness: 0.24,
      tipThickness: 0.22,
      dihedralRise: 0.0,
      sharpLeadingEdge: true,
      spanStations: 8,
    },
    secondaryMat,
    0.0
  );

  // BESPOKE STERN #3: SPLIT STERN with 2 WIDELY SEPARATED LONG CYLINDRICAL ENGINE NACELLES (x = ±1.56) + 1 TALL CENTRAL STABILIZER!
  const nacelleStations: FuselageStation[] = [
    { z: -1.55, rx: 0.34, ryTop: 0.34, ryBot: 0.34, cy: 0, u: 0, chinePower: 1.0 },
    { z: -0.45, rx: 0.52, ryTop: 0.50, ryBot: 0.50, cy: 0, u: 0.22, chinePower: 1.02 },
    { z: 1.55, rx: 0.56, ryTop: 0.54, ryBot: 0.54, cy: 0, u: 0.65, chinePower: 1.02 },
    { z: 3.15, rx: 0.52, ryTop: 0.50, ryBot: 0.50, cy: 0, u: 1.0, chinePower: 1.0 },
  ];
  const nacGeoR = loftFuselage(nacelleStations, 24);
  const nacGeoL = mirrorGeometryX(nacGeoR);
  const nacR = new THREE.Mesh(nacGeoR, secondaryMat);
  nacR.position.set(1.56, 0.02, 0);
  const nacL = new THREE.Mesh(nacGeoL, secondaryMat);
  nacL.position.set(-1.56, 0.02, 0);
  airframe.add(nacR, nacL);

  // Glowing front intake rings on the 2 wide cylindrical nacelles
  for (const side of [-1, 1]) {
    const frontRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.036, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0x4ff0ff, toneMapped: false })
    );
    frontRing.position.set(side * 1.56, 0.02, -1.52);
    airframe.add(frontRing);
  }

  // Tall single CENTRAL vertical dorsal stabilizer fin rising cleanly between the separated nacelles!
  addTailFin(airframe, {
    offsetX: 0,
    offsetY: 0.24,
    rootLeZ: 0.45,
    rootTeZ: 3.25,
    tipLeZ: 1.85,
    tipTeZ: 3.65,
    height: 1.78,
    cantAngle: 0,
    mirror: false,
    mat: contrastMat,
    neonHex: 0x4ff0ff,
    rootThick: 0.16,
  });

  // Open stern diffuser strut & rear radiator bridge between the separated pods
  addHeatSinkLouvers(airframe, 0, 0.04, 2.85, 1.38, 0.26, 0.42, 4, darkAlloyMat, 0x4ff0ff);

  // 2 widely separated massive cylindrical plasma turbines at x = ±1.56
  for (const sx of [-1.56, 1.56]) {
    const pod = createRoundPlasmaTurbine(
      { x: sx, y: 0.02, z: 3.24, radius: 0.50, length: 1.62 },
      0x38bdf8,
      0x4ff0ff,
      darkAlloyMat,
      darkAlloyMat
    );
    airframe.add(pod.group);
    afterburners.push(pod.flame);
  }

  // Bright aqua conduits highlighting the dramatic forward-swept leading edges & wide nacelles
  addNeonConduit(neonGroup, [[1.48, 0.12, -0.05], [2.85, 0.16, -0.82], [4.18, 0.18, -1.58]], 0.038, 0x4ff0ff, true);
  addNeonConduit(neonGroup, [[1.56, 0.54, -0.85], [1.56, 0.52, 2.95]], 0.036, 0x4ff0ff, true);
  addNeonConduit(neonGroup, [[0, 0.48, 0.55], [0, 0.34, 3.15]], 0.032, 0x4ff0ff, false);

  return canopyMesh;
}

// ============================================================================
// SHIP #4: YASTREB-ZENIT (yastreb_m) — Twin-Fuselage Catamaran Interceptor
// 2 parallel needle hulls with SHARP PROTRUDING NOSE FANGS, central command bridge, 4 turbines (2 per stern boom!)
// ============================================================================
function buildShip04_Yastreb(ctx: BuildContext): THREE.Group {
  const { airframe, wingGroup, neonGroup, afterburners, hullMat, secondaryMat, contrastMat, darkAlloyMat, isSoftwareGl } = ctx;

  // Central armored command bridge fuselage (shorter, recessed behind the twin forward fangs!)
  const bridgeStations: FuselageStation[] = [
    { z: -2.65, rx: 0.08, ryTop: 0.08, ryBot: 0.06, cy: 0.18, u: 0, flatBottom: 0.6, chinePower: 1.3 },
    { z: -1.85, rx: 0.72, ryTop: 0.38, ryBot: 0.24, cy: 0.18, u: 0.22, flatBottom: 0.75, chinePower: 1.4 },
    { z: 0.25, rx: 1.12, ryTop: 0.44, ryBot: 0.26, cy: 0.18, u: 0.62, flatBottom: 0.80, chinePower: 1.35 },
    { z: 1.95, rx: 1.02, ryTop: 0.34, ryBot: 0.22, cy: 0.16, u: 1.0, flatBottom: 0.80, chinePower: 1.3 },
  ];
  airframe.add(makeFuselageLoft(bridgeStations, hullMat, 'fuselage-hull'));

  // TRUE TWIN-HULL CATAMARAN BOOMS with sharp protruding forward nose fangs (x = ±1.48, z = -5.45..+3.25)
  const catamaranStations: FuselageStation[] = [
    { z: -5.45, rx: 0.025, ryTop: 0.024, ryBot: 0.02, cy: -0.02, u: 0, flatBottom: 0.4, chinePower: 1.25 },
    { z: -3.95, rx: 0.32, ryTop: 0.26, ryBot: 0.20, cy: 0.0, u: 0.18, flatBottom: 0.65, chinePower: 1.48 },
    { z: -1.65, rx: 0.52, ryTop: 0.40, ryBot: 0.34, cy: 0.02, u: 0.44, flatBottom: 0.72, chinePower: 1.42 },
    { z: 1.25, rx: 0.62, ryTop: 0.48, ryBot: 0.44, cy: 0.02, u: 0.78, flatBottom: 0.74, chinePower: 1.32 },
    { z: 3.15, rx: 0.58, ryTop: 0.52, ryBot: 0.48, cy: 0.02, u: 1.0, flatBottom: 0.72, chinePower: 1.22 },
  ];
  const boomGeoR = loftFuselage(catamaranStations, 28);
  const boomGeoL = mirrorGeometryX(boomGeoR);
  const boomR = new THREE.Mesh(boomGeoR, hullMat);
  boomR.position.set(1.48, 0, 0);
  const boomL = new THREE.Mesh(boomGeoL, hullMat);
  boomL.position.set(-1.48, 0, 0);
  airframe.add(boomR, boomL);

  // Twin sharp dark-alloy nose fang needles
  addNoseNeedle(airframe, -5.45, -0.02, darkAlloyMat, 1.48);
  addNoseNeedle(airframe, -5.45, -0.02, darkAlloyMat, -1.48);

  // Elevated panoramic bridge canopy centered between the twin catamaran hulls
  const canopyMesh = buildPanoramicCanopy(
    { frontZ: -2.05, rearZ: 0.75, width: 0.58, height: 0.48, baseY: 0.50, frameStruts: 2 },
    0x101c2d,
    0xff5e57,
    darkAlloyMat,
    isSoftwareGl
  );
  airframe.add(canopyMesh);

  // Wide central armored cross-wing connecting the two hulls + swept outboard interceptor wings
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.52,
      spanEnd: 1.62,
      rootLeZ: -1.55,
      rootTeZ: 1.95,
      tipLeZ: -1.85,
      tipTeZ: 2.15,
      rootThickness: 0.24,
      tipThickness: 0.24,
      dihedralRise: -0.06,
      sharpLeadingEdge: true,
      spanStations: 8,
    },
    secondaryMat,
    0.12
  );
  addMirroredWing(
    wingGroup,
    {
      spanStart: 1.68,
      spanEnd: 4.55,
      rootLeZ: -1.25,
      rootTeZ: 2.15,
      tipLeZ: 0.75,
      tipTeZ: 2.35,
      rootThickness: 0.24,
      tipThickness: 0.058,
      dihedralRise: 0.10,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 14,
    },
    hullMat,
    0.02
  );

  // Twin tall boom fins mounted right atop each catamaran stern hull + rear cross-bridge horizontal bar
  addTailFin(airframe, {
    offsetX: 1.48,
    offsetY: 0.46,
    rootLeZ: 0.95,
    rootTeZ: 3.15,
    tipLeZ: 2.15,
    tipTeZ: 3.55,
    height: 1.42,
    cantAngle: -0.18,
    mirror: true,
    mat: secondaryMat,
    neonHex: 0xff5e57,
  });

  // High-detail open central rear diffuser bridge + radiator core between the twin catamaran sterns
  const crossBridge = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.16, 0.72), darkAlloyMat);
  crossBridge.position.set(0, 0.28, 2.05);
  airframe.add(crossBridge);
  addHeatSinkLouvers(airframe, 0, 0.24, 2.35, 1.56, 0.30, 0.36, 4, contrastMat, 0xff5e57);

  // BESPOKE STERN #4: 4 TURBINES — 2 vertically stacked/paired turbines on EACH catamaran stern boom!
  for (const bx of [-1.48, 1.48]) {
    for (const by of [0.28, -0.24]) {
      const pod = createRoundPlasmaTurbine(
        { x: bx, y: by, z: 3.18, radius: 0.34, length: 1.42 },
        0xff6b5c,
        0xff5e57,
        secondaryMat,
        darkAlloyMat
      );
      airframe.add(pod.group);
      afterburners.push(pod.flame);
    }
  }

  // Crisp glowing coral-crimson conduits down both nose fangs, bridge, and outboard wings
  addNeonConduit(neonGroup, [[1.48, 0.36, -3.55], [1.48, 0.54, 2.65]], 0.036, 0xff5e57, true);
  addNeonConduit(neonGroup, [[1.85, 0.14, -0.85], [4.35, 0.14, 0.92]], 0.036, 0xff5e57, true);
  addNeonConduit(neonGroup, [[-1.15, 0.38, 2.38], [1.15, 0.38, 2.38]], 0.034, 0xff5e57, false);

  return canopyMesh;
}

// ============================================================================
// SHIP #5: VALKYRIE-NOVA (valkyrie_gt) — Flat Diamond-Wing Stealth Fighter
// Pure low-profile faceted DIAMOND WINGBODY (NO tall vertical fins!), wide 2D RECTANGULAR VECTOR NOZZLES with glowing violet slit!
// ============================================================================
function buildShip05_Valkyrie(ctx: BuildContext): THREE.Group {
  const { airframe, wingGroup, neonGroup, afterburners, hullMat, secondaryMat, contrastMat, darkAlloyMat, isSoftwareGl } = ctx;

  // Sleek low-profile wide diamond stealth centerbody (super flat, crisp razor chines!)
  const hullStations: FuselageStation[] = [
    { z: -5.35, rx: 0.03, ryTop: 0.02, ryBot: 0.018, cy: -0.02, u: 0, flatBottom: 0.65, chinePower: 1.5 },
    { z: -3.55, rx: 0.78, ryTop: 0.24, ryBot: 0.16, cy: 0.0, u: 0.22, flatBottom: 0.85, chinePower: 1.75 },
    { z: -1.15, rx: 1.68, ryTop: 0.42, ryBot: 0.26, cy: 0.02, u: 0.50, flatBottom: 0.90, chinePower: 1.85 },
    { z: 1.25, rx: 1.92, ryTop: 0.38, ryBot: 0.24, cy: 0.02, u: 0.78, flatBottom: 0.92, chinePower: 1.80 },
    { z: 2.85, rx: 1.65, ryTop: 0.28, ryBot: 0.18, cy: 0.01, u: 0.96, flatBottom: 0.92, chinePower: 1.70 },
    { z: 3.18, rx: 1.48, ryTop: 0.22, ryBot: 0.16, cy: 0.01, u: 1.0, flatBottom: 0.92, chinePower: 1.65 },
  ];
  airframe.add(makeFuselageLoft(hullStations, hullMat, 'fuselage-hull'));
  addNoseNeedle(airframe, -5.35, -0.02, contrastMat);

  // Flush ultra-low stealth canopy blended right into the diamond ridge
  const canopyMesh = buildPanoramicCanopy(
    { frontZ: -2.65, rearZ: 0.25, width: 0.58, height: 0.34, baseY: 0.30, frameStruts: 1 },
    0x0d152b,
    0xc084fc,
    darkAlloyMat,
    isSoftwareGl
  );
  airframe.add(canopyMesh);

  // Iconic wide FLAT DIAMOND-KITE wings (sharply swept leading edge AND forward-tapered stealth trailing edge!)
  addMirroredWing(
    wingGroup,
    {
      spanStart: 1.15,
      spanEnd: 4.65,
      rootLeZ: -2.45,
      rootTeZ: 2.85,
      kinkFrac: 0.58,
      kinkLeZ: -0.35,
      kinkTeZ: 1.92,
      tipLeZ: 0.75,
      tipTeZ: 1.32,
      rootThickness: 0.24,
      tipThickness: 0.045,
      dihedralRise: 0.0,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 16,
    },
    hullMat,
    0.0
  );
  // Contrasting raised faceted diamond stealth dorsal armor plates
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.85,
      spanEnd: 3.25,
      rootLeZ: -1.45,
      rootTeZ: 2.15,
      tipLeZ: 0.45,
      tipTeZ: 1.45,
      rootThickness: 0.10,
      tipThickness: 0.032,
      dihedralRise: 0.02,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 10,
    },
    secondaryMat,
    0.16
  );

  // NO TALL VERTICAL FINS! Only razor-low beveled horizontal stealth beaver-tail splitter + tiny canted micro-strakes
  const beaverTail = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.12, 1.15), contrastMat);
  beaverTail.position.set(0, 0.04, 3.18);
  airframe.add(beaverTail);
  addHeatSinkLouvers(airframe, 0, 0.34, 2.25, 1.92, 0.18, 0.65, 5, darkAlloyMat, 0xc084fc);

  // BESPOKE STERN #5: 2 WIDE FLAT 2D RECTANGULAR THRUST-VECTORING NOZZLES with blazing neon violet slits!
  for (const sx of [-1.02, 1.02]) {
    const rectNoz = createRectangularVectorNozzle(
      { x: sx, y: 0.02, z: 2.98, width: 1.34, height: 0.40, length: 1.18 },
      0xa855f7,
      0xd8b4fe,
      secondaryMat,
      darkAlloyMat
    );
    airframe.add(rectNoz.group);
    afterburners.push(rectNoz.flame);
  }

  // Geometric glowing violet circuit conduits tracing the flat diamond stealth deck!
  addNeonConduit(neonGroup, [[0.85, 0.24, -2.05], [2.75, 0.14, -0.15], [4.45, 0.04, 0.92]], 0.038, 0xc084fc, true);
  addNeonConduit(neonGroup, [[0.92, 0.24, 0.45], [2.85, 0.16, 1.25], [4.32, 0.05, 1.12]], 0.032, 0xc084fc, true);
  addNeonConduit(neonGroup, [[-0.45, 0.36, 0.35], [-0.45, 0.32, 2.75]], 0.03, 0xd8b4fe, true);

  return canopyMesh;
}

// ============================================================================
// SHIP #6: BURAN (buran_9) — Heavy Assault Gunship-Fighter
// Massive multi-layered armored stern with a 2x2 QUAD TURBINE BLOCK, heavy bolted blast shields, twin stout tails!
// ============================================================================
function buildShip06_Buran(ctx: BuildContext): THREE.Group {
  const { airframe, wingGroup, neonGroup, afterburners, hullMat, secondaryMat, contrastMat, darkAlloyMat, isSoftwareGl } = ctx;

  // Heavy muscular armored gunship fuselage (tall broad armored torso!)
  const hullStations: FuselageStation[] = [
    { z: -4.85, rx: 0.08, ryTop: 0.06, ryBot: 0.05, cy: -0.05, u: 0, flatBottom: 0.55, chinePower: 1.35 },
    { z: -3.45, rx: 0.64, ryTop: 0.38, ryBot: 0.28, cy: 0.0, u: 0.18, flatBottom: 0.72, chinePower: 1.52 },
    { z: -1.45, rx: 1.18, ryTop: 0.64, ryBot: 0.46, cy: 0.06, u: 0.42, flatBottom: 0.78, chinePower: 1.50 },
    { z: 0.85, rx: 1.46, ryTop: 0.78, ryBot: 0.58, cy: 0.08, u: 0.72, flatBottom: 0.80, chinePower: 1.42 },
    { z: 2.65, rx: 1.48, ryTop: 0.82, ryBot: 0.62, cy: 0.08, u: 0.94, flatBottom: 0.80, chinePower: 1.38 },
    { z: 3.15, rx: 1.42, ryTop: 0.78, ryBot: 0.60, cy: 0.08, u: 1.0, flatBottom: 0.80, chinePower: 1.34 },
  ];
  airframe.add(makeFuselageLoft(hullStations, hullMat, 'fuselage-hull'));

  // Forward twin heavy armor-piercing chin sensor barrels
  for (const sx of [-0.46, 0.46]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.55, 10), darkAlloyMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(sx, -0.22, -4.15);
    airframe.add(barrel);
  }

  // Heavy armored dorsal superstructure cowl over the 2x2 engine reactor
  const reactorCowl = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.34, 2.55), contrastMat);
  reactorCowl.position.set(0, 0.78, 1.55);
  airframe.add(reactorCowl);

  const canopyMesh = buildPanoramicCanopy(
    { frontZ: -2.45, rearZ: 0.18, width: 0.68, height: 0.52, baseY: 0.48, frameStruts: 2 },
    0x1b1024,
    0xffbe55,
    darkAlloyMat,
    isSoftwareGl
  );
  airframe.add(canopyMesh);

  // Heavy multi-layered armored gull wings (3 distinct armored decks!)
  addMirroredWing(
    wingGroup,
    {
      spanStart: 1.08,
      spanEnd: 4.55,
      rootLeZ: -1.25,
      rootTeZ: 2.15,
      kinkFrac: 0.45,
      kinkLeZ: -0.45,
      kinkTeZ: 1.95,
      tipLeZ: 0.85,
      tipTeZ: 2.15,
      rootThickness: 0.34,
      tipThickness: 0.085,
      dihedralRise: -0.18,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 14,
    },
    hullMat,
    0.05
  );
  addMirroredWing(
    wingGroup,
    {
      spanStart: 1.18,
      spanEnd: 3.35,
      rootLeZ: -0.65,
      rootTeZ: 1.55,
      tipLeZ: 0.45,
      tipTeZ: 1.85,
      rootThickness: 0.16,
      tipThickness: 0.06,
      dihedralRise: 0.24,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 10,
    },
    secondaryMat,
    0.34
  );
  addMirroredWing(
    wingGroup,
    {
      spanStart: 1.25,
      spanEnd: 2.85,
      rootLeZ: -0.35,
      rootTeZ: 1.45,
      tipLeZ: 0.55,
      tipTeZ: 1.75,
      rootThickness: 0.14,
      tipThickness: 0.055,
      dihedralRise: -0.26,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 8,
    },
    contrastMat,
    -0.28
  );

  // Twin stout outward-angled armored gunship tail stabilizers
  addTailFin(airframe, {
    offsetX: 1.42,
    offsetY: 0.55,
    rootLeZ: 0.75,
    rootTeZ: 3.15,
    tipLeZ: 1.75,
    tipTeZ: 3.45,
    height: 1.46,
    cantAngle: 0.22,
    mirror: true,
    mat: secondaryMat,
    neonHex: 0xffbe55,
    rootThick: 0.22,
  });

  // BESPOKE STERN #6: HEAVY BOLTED ARMOR BLAST SHIELDS framing a tight 2x2 QUAD-TURBINE BLOCK (2 upper + 2 lower)!
  for (const side of [-1, 1]) {
    const blastShield = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.58, 1.15), contrastMat);
    blastShield.position.set(side * 1.48, 0.08, 3.05);
    airframe.add(blastShield);
  }
  addHeatSinkLouvers(airframe, 0, 0.92, 2.75, 1.72, 0.26, 0.52, 4, darkAlloyMat, 0xff8a3d);
  addSternDiffuserVanes(airframe, -0.68, 2.98, 2.38, 6, 0.22, 0.68, darkAlloyMat);

  // Tight 2x2 quad-turbine block (x = ±0.64, y = +0.44 / -0.28)
  for (const [tx, ty] of [
    [-0.64, 0.44],
    [0.64, 0.44],
    [-0.64, -0.28],
    [0.64, -0.28],
  ] as [number, number][]) {
    const pod = createRoundPlasmaTurbine(
      { x: tx, y: ty, z: 3.18, radius: 0.39, length: 1.48 },
      0xff6b3d,
      0xffbe55,
      darkAlloyMat,
      darkAlloyMat
    );
    airframe.add(pod.group);
    afterburners.push(pod.flame);
  }

  // Amber-gold armor piping across heavy shoulders & blast shields
  addNeonConduit(neonGroup, [[1.25, 0.22, -0.95], [2.95, 0.02, 0.25], [4.35, -0.10, 1.12]], 0.04, 0xffbe55, true);
  addNeonConduit(neonGroup, [[1.35, 0.52, -0.35], [3.18, 0.62, 0.72]], 0.034, 0xffbe55, true);
  addNeonConduit(neonGroup, [[0.92, 0.96, 0.35], [0.92, 0.96, 2.85]], 0.036, 0xffbe55, true);

  return canopyMesh;
}

// ============================================================================
// SHIP #7: PHANTOM-X (phantom_x) — Needle Hypersonic Blade
// Ultra-sleek elongated needle blade + 1 GIANT CENTRAL RING ANNULAR TURBINE + 2 NARROW SIDE WINGTIP BOOSTERS!
// ============================================================================
function buildShip07_Phantom(ctx: BuildContext): THREE.Group {
  const { airframe, wingGroup, neonGroup, afterburners, hullMat, secondaryMat, contrastMat, darkAlloyMat, isSoftwareGl } = ctx;

  // Extra-long hypersonic needle blade fuselage flaring cleanly into the GIANT circular stern ring!
  const hullStations: FuselageStation[] = [
    { z: -6.15, rx: 0.02, ryTop: 0.02, ryBot: 0.018, cy: -0.04, u: 0, flatBottom: 0.25, chinePower: 1.15 },
    { z: -4.45, rx: 0.32, ryTop: 0.22, ryBot: 0.18, cy: -0.01, u: 0.18, flatBottom: 0.45, chinePower: 1.32 },
    { z: -2.15, rx: 0.66, ryTop: 0.42, ryBot: 0.32, cy: 0.02, u: 0.42, flatBottom: 0.6, chinePower: 1.35 },
    { z: 0.35, rx: 0.96, ryTop: 0.62, ryBot: 0.48, cy: 0.04, u: 0.68, flatBottom: 0.52, chinePower: 1.18 },
    { z: 2.35, rx: 1.12, ryTop: 0.98, ryBot: 0.88, cy: 0.06, u: 0.92, flatBottom: 0.25, chinePower: 1.02 },
    { z: 3.05, rx: 1.10, ryTop: 1.04, ryBot: 0.96, cy: 0.06, u: 1.0, flatBottom: 0.15, chinePower: 1.0 },
  ];
  airframe.add(makeFuselageLoft(hullStations, hullMat, 'fuselage-hull'));
  addNoseNeedle(airframe, -6.15, -0.04, contrastMat);

  const canopyMesh = buildPanoramicCanopy(
    { frontZ: -2.85, rearZ: 0.15, width: 0.48, height: 0.40, baseY: 0.34, frameStruts: 1 },
    0x071828,
    0x38f2ff,
    darkAlloyMat,
    isSoftwareGl
  );
  airframe.add(canopyMesh);

  // Razor-thin sweeping crescent/lance hypersonic wings ending in outboard wingtip micro-booster pods
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.82,
      spanEnd: 4.05,
      rootLeZ: -1.95,
      rootTeZ: 2.45,
      kinkFrac: 0.50,
      kinkLeZ: 0.15,
      kinkTeZ: 2.05,
      tipLeZ: 1.45,
      tipTeZ: 2.45,
      rootThickness: 0.22,
      tipThickness: 0.065,
      dihedralRise: 0.0,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 16,
    },
    hullMat,
    0.02
  );
  // Contrasting light silver-ceramic razor leading blade strakes
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.92,
      spanEnd: 3.45,
      rootLeZ: -1.45,
      rootTeZ: 0.85,
      tipLeZ: 1.15,
      tipTeZ: 1.95,
      rootThickness: 0.09,
      tipThickness: 0.032,
      dihedralRise: 0.06,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 10,
    },
    contrastMat,
    0.14
  );

  // Sleek single low-profile dorsal hypersonic blade fin crowning the giant ring housing
  addTailFin(airframe, {
    offsetX: 0,
    offsetY: 0.86,
    rootLeZ: 0.55,
    rootTeZ: 3.05,
    tipLeZ: 2.05,
    tipTeZ: 3.45,
    height: 1.05,
    cantAngle: 0,
    mirror: false,
    mat: secondaryMat,
    neonHex: 0x38f2ff,
  });

  // BESPOKE STERN #7: 1 COLOSSAL CENTRAL ANNULAR RING PLASMA TURBINE + 2 NARROW SIDE WINGTIP BOOSTERS!
  const giantRing = createGiantAnnularRingTurbine(
    { x: 0, y: 0.06, z: 3.15, outerRadius: 1.06, length: 1.42 },
    0x38f2ff,
    0x7cf8ff,
    secondaryMat,
    darkAlloyMat
  );
  airframe.add(giantRing.group);
  afterburners.push(giantRing.flame);

  // 2 narrow supersonic side booster nacelles mounted right on the wingtips (x = ±4.02)!
  for (const side of [-1, 1]) {
    const tipPodBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 2.35, 16), secondaryMat);
    tipPodBody.rotation.x = Math.PI / 2;
    tipPodBody.position.set(side * 4.02, 0.02, 1.75);
    airframe.add(tipPodBody);

    const tipCone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.65, 16), contrastMat);
    tipCone.rotation.x = -Math.PI / 2;
    tipCone.position.set(side * 4.02, 0.02, 0.25);
    airframe.add(tipCone);

    const sideBooster = createRoundPlasmaTurbine(
      { x: side * 4.02, y: 0.02, z: 2.95, radius: 0.25, length: 0.92 },
      0x38f2ff,
      0x38f2ff,
      darkAlloyMat,
      darkAlloyMat
    );
    airframe.add(sideBooster.group);
    afterburners.push(sideBooster.flame);
  }

  // Luminous hyper-cyan plasma channels converging on the giant ring & out to wingtip boosters
  addNeonConduit(neonGroup, [[0.85, 0.14, -1.65], [2.42, 0.08, 0.25], [3.95, 0.04, 1.55]], 0.038, 0x38f2ff, true);
  addNeonConduit(neonGroup, [[0, 0.72, -0.15], [0, 1.06, 2.75]], 0.04, 0x38f2ff, false);

  return canopyMesh;
}

// ============================================================================
// SHIP #8: MIRAGE-V (mirage_v) — True Split X-Wing Starfighter
// 4 dramatic angled split wing consoles (2 upper + 2 lower forming an unmistakable X!),
// 4 spaced round nozzles at the 4 corners of the X, bright neon channels along EVERY console!
// ============================================================================
function buildShip08_Mirage(ctx: BuildContext): THREE.Group {
  const { airframe, wingGroup, neonGroup, afterburners, hullMat, secondaryMat, contrastMat, darkAlloyMat, isSoftwareGl } = ctx;

  // Sleek hexagonal X-fighter central nose & spine hull
  const hullStations: FuselageStation[] = [
    { z: -5.55, rx: 0.03, ryTop: 0.024, ryBot: 0.022, cy: -0.02, u: 0, flatBottom: 0.45, chinePower: 1.3 },
    { z: -3.75, rx: 0.36, ryTop: 0.26, ryBot: 0.22, cy: 0.0, u: 0.20, flatBottom: 0.60, chinePower: 1.48 },
    { z: -1.45, rx: 0.64, ryTop: 0.44, ryBot: 0.36, cy: 0.02, u: 0.46, flatBottom: 0.65, chinePower: 1.45 },
    { z: 0.85, rx: 0.82, ryTop: 0.56, ryBot: 0.50, cy: 0.02, u: 0.74, flatBottom: 0.60, chinePower: 1.38 },
    { z: 2.95, rx: 0.74, ryTop: 0.52, ryBot: 0.46, cy: 0.02, u: 1.0, flatBottom: 0.55, chinePower: 1.32 },
  ];
  airframe.add(makeFuselageLoft(hullStations, hullMat, 'fuselage-hull'));
  addNoseNeedle(airframe, -5.55, -0.02, contrastMat);

  const canopyMesh = buildPanoramicCanopy(
    { frontZ: -2.25, rearZ: 0.55, width: 0.52, height: 0.44, baseY: 0.38, frameStruts: 2 },
    0x0a1c36,
    0x52b4ff,
    darkAlloyMat,
    isSoftwareGl
  );
  airframe.add(canopyMesh);

  // ICONIC SPLIT X-WING: 2 UPPER DIHEDRAL CONSOLES (+1.52 rise!) + 2 LOWER ANHEDRAL CONSOLES (-1.52 drop!)
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.72,
      spanEnd: 4.55,
      rootLeZ: -0.65,
      rootTeZ: 2.35,
      tipLeZ: 0.65,
      tipTeZ: 2.15,
      rootThickness: 0.20,
      tipThickness: 0.058,
      dihedralRise: 1.48,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 14,
    },
    hullMat,
    0.22
  );
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.72,
      spanEnd: 4.55,
      rootLeZ: -0.65,
      rootTeZ: 2.35,
      tipLeZ: 0.65,
      tipTeZ: 2.15,
      rootThickness: 0.20,
      tipThickness: 0.058,
      dihedralRise: -1.48,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 14,
    },
    secondaryMat,
    -0.22
  );
  // Contrasting pearl-silver armored root strakes on upper & lower X-consoles
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.85,
      spanEnd: 2.95,
      rootLeZ: -0.25,
      rootTeZ: 1.85,
      tipLeZ: 0.45,
      tipTeZ: 1.85,
      rootThickness: 0.10,
      tipThickness: 0.04,
      dihedralRise: 0.88,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 10,
    },
    contrastMat,
    0.34
  );
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.85,
      spanEnd: 2.95,
      rootLeZ: -0.25,
      rootTeZ: 1.85,
      tipLeZ: 0.45,
      tipTeZ: 1.85,
      rootThickness: 0.10,
      tipThickness: 0.04,
      dihedralRise: -0.88,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 10,
    },
    contrastMat,
    -0.34
  );

  // Wingtip laser-lance pods on all 4 X-wing console tips!
  for (const sx of [-4.52, 4.52]) {
    for (const sy of [1.66, -1.66]) {
      const tipLance = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 1.95, 10), contrastMat);
      tipLance.rotation.x = Math.PI / 2;
      tipLance.position.set(sx, sy, 0.95);
      airframe.add(tipLance);

      const tipGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x52b4ff, toneMapped: false })
      );
      tipGlow.position.set(sx, sy, -0.05);
      airframe.add(tipGlow);
    }
  }

  // BESPOKE STERN #8: 4 SPACED CIRCULAR NOZZLES AT THE 4 CORNERS OF THE X-SILHOUETTE + central rear armored heat radiator!
  addHeatSinkLouvers(airframe, 0, 0.02, 2.98, 0.98, 0.68, 0.36, 5, darkAlloyMat, 0x52b4ff);

  const cornerMounts: [number, number][] = [
    [-1.18, 0.64],
    [1.18, 0.64],
    [-1.18, -0.64],
    [1.18, -0.64],
  ];
  for (const [cx, cy] of cornerMounts) {
    // Sleek armored engine nacelle sleeve tucked right into each X-wing corner root
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 2.45, 18), darkAlloyMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(cx, cy, 1.65);
    airframe.add(sleeve);

    const pod = createRoundPlasmaTurbine(
      { x: cx, y: cy, z: 3.12, radius: 0.40, length: 1.38 },
      0x4da6ff,
      0x52b4ff,
      secondaryMat,
      darkAlloyMat
    );
    airframe.add(pod.group);
    afterburners.push(pod.flame);
  }

  // Bright electric-blue neon energy channels running cleanly along ALL 4 X-wing consoles!
  addNeonConduit(neonGroup, [[0.92, 0.38, -0.25], [2.65, 1.02, 0.32], [4.42, 1.68, 0.92]], 0.04, 0x52b4ff, true);
  addNeonConduit(neonGroup, [[0.92, -0.38, -0.25], [2.65, -1.02, 0.32], [4.42, -1.68, 0.92]], 0.04, 0x52b4ff, true);
  addNeonConduit(neonGroup, [[0, 0.62, 0.65], [0, 0.56, 2.92]], 0.036, 0x52b4ff, false);

  return canopyMesh;
}

// ============================================================================
// SHIP #9: STRIKER (thunder_s) — Predatory Dual-Deck Interceptor
// Massive sculpted side intakes + stacked dual-deck wings + TRIANGLE TRIPLE NOZZLES (1 top + 2 bottom) with articulated petals!
// ============================================================================
function buildShip09_Striker(ctx: BuildContext): THREE.Group {
  const { airframe, wingGroup, neonGroup, afterburners, hullMat, secondaryMat, contrastMat, darkAlloyMat, isSoftwareGl } = ctx;

  // Aggressive predatory hawk-nose dual-deck fuselage
  const hullStations: FuselageStation[] = [
    { z: -5.65, rx: 0.03, ryTop: 0.024, ryBot: 0.02, cy: -0.06, u: 0, flatBottom: 0.4, chinePower: 1.25 },
    { z: -3.95, rx: 0.46, ryTop: 0.28, ryBot: 0.22, cy: -0.02, u: 0.18, flatBottom: 0.65, chinePower: 1.48 },
    { z: -1.75, rx: 0.98, ryTop: 0.52, ryBot: 0.36, cy: 0.04, u: 0.42, flatBottom: 0.78, chinePower: 1.52 },
    { z: 0.75, rx: 1.38, ryTop: 0.66, ryBot: 0.48, cy: 0.06, u: 0.70, flatBottom: 0.80, chinePower: 1.42 },
    { z: 2.85, rx: 1.32, ryTop: 0.72, ryBot: 0.48, cy: 0.08, u: 0.94, flatBottom: 0.78, chinePower: 1.32 },
    { z: 3.28, rx: 1.24, ryTop: 0.68, ryBot: 0.44, cy: 0.08, u: 1.0, flatBottom: 0.75, chinePower: 1.25 },
  ];
  airframe.add(makeFuselageLoft(hullStations, hullMat, 'fuselage-hull'));
  addNoseNeedle(airframe, -5.65, -0.06, contrastMat);

  // MASSIVE SCULPTED SIDE AIR INTAKES framing the cockpit & mid-hull!
  const giantIntake = createAngledSupersonicIntake({
    innerX: 0.68,
    width: 1.15,
    halfHeight: 0.44,
    centerY: 0.02,
    frontZ: -2.35,
    rearZ: 2.75,
    bottomRakeZ: 0.68,
    outerSweepZ: 0.62,
  });
  const throatMat = new THREE.MeshStandardMaterial({ color: 0x050811, roughness: 0.9 });
  airframe.add(
    new THREE.Mesh(giantIntake.shellGeo, contrastMat),
    new THREE.Mesh(mirrorGeometryX(giantIntake.shellGeo), contrastMat),
    new THREE.Mesh(giantIntake.throatGeo, throatMat),
    new THREE.Mesh(mirrorGeometryX(giantIntake.throatGeo), throatMat),
    new THREE.Mesh(giantIntake.rampGeo, darkAlloyMat),
    new THREE.Mesh(mirrorGeometryX(giantIntake.rampGeo), darkAlloyMat)
  );

  // Glowing intake lip rim accents
  addNeonConduit(neonGroup, [[0.72, 0.44, -2.32], [1.78, 0.44, -1.72], [1.78, -0.40, -1.12]], 0.032, 0xd09eff, true);

  const canopyMesh = buildPanoramicCanopy(
    { frontZ: -2.65, rearZ: 0.45, width: 0.60, height: 0.48, baseY: 0.44, frameStruts: 2 },
    0x130f26,
    0xd09eff,
    darkAlloyMat,
    isSoftwareGl
  );
  airframe.add(canopyMesh);

  // PREDATORY DUAL-DECK WINGS (upper swept predator wing + lower armored wing connected by outer wingtip vertical struts!)
  addMirroredWing(
    wingGroup,
    {
      spanStart: 1.45,
      spanEnd: 4.65,
      rootLeZ: -1.35,
      rootTeZ: 2.05,
      kinkFrac: 0.50,
      kinkLeZ: -0.15,
      kinkTeZ: 1.85,
      tipLeZ: 1.15,
      tipTeZ: 2.15,
      rootThickness: 0.22,
      tipThickness: 0.058,
      dihedralRise: 0.16,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 14,
    },
    hullMat,
    0.32
  );
  addMirroredWing(
    wingGroup,
    {
      spanStart: 1.45,
      spanEnd: 4.55,
      rootLeZ: -0.95,
      rootTeZ: 2.15,
      kinkFrac: 0.50,
      kinkLeZ: 0.05,
      kinkTeZ: 1.95,
      tipLeZ: 1.25,
      tipTeZ: 2.15,
      rootThickness: 0.20,
      tipThickness: 0.055,
      dihedralRise: -0.14,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 14,
    },
    secondaryMat,
    -0.24
  );

  // Sculpted swept aerodynamic wingtip endplates locking the upper & lower predator decks together!
  addTailFin(airframe, {
    offsetX: 4.52,
    offsetY: -0.38,
    rootLeZ: 1.24,
    rootTeZ: 2.15,
    tipLeZ: 1.14,
    tipTeZ: 2.15,
    height: 0.86,
    cantAngle: 0.04,
    mirror: true,
    mat: contrastMat,
    neonHex: 0xd09eff,
    rootThick: 0.10,
  });

  // Forward-raked predatory twin tail fins flanking the upper apex turbine
  addTailFin(airframe, {
    offsetX: 1.32,
    offsetY: 0.42,
    rootLeZ: 1.05,
    rootTeZ: 3.15,
    tipLeZ: 1.55,
    tipTeZ: 3.25,
    height: 1.48,
    cantAngle: 0.34,
    mirror: true,
    mat: secondaryMat,
    neonHex: 0xd09eff,
  });

  // BESPOKE STERN #9: TRIANGULAR TRIPLE NOZZLES (1 TOP APEX + 2 BOTTOM BASE) EACH WITH 12 ARTICULATED CONVERGENT NOZZLE PETALS!
  addSternDiffuserVanes(airframe, -0.58, 3.05, 2.25, 6, 0.24, 0.68, darkAlloyMat);

  const triMounts: [number, number, number][] = [
    [0.0, 0.56, 0.50], // Top apex turbine
    [-0.86, -0.22, 0.46], // Lower-left base turbine
    [0.86, -0.22, 0.46], // Lower-right base turbine
  ];
  for (const [tx, ty, rad] of triMounts) {
    const pod = createRoundPlasmaTurbine(
      { x: tx, y: ty, z: 3.26, radius: rad, length: 1.56, petals: 12 },
      0xb68cff,
      0xd09eff,
      contrastMat,
      darkAlloyMat
    );
    airframe.add(pod.group);
    afterburners.push(pod.flame);
  }

  // Violet-magenta conduits tracing both wing decks and stern triangle
  addNeonConduit(neonGroup, [[1.62, 0.42, -0.95], [3.15, 0.46, 0.25], [4.52, 0.48, 1.35]], 0.04, 0xd09eff, true);
  addNeonConduit(neonGroup, [[1.62, -0.32, -0.65], [3.15, -0.36, 0.35], [4.45, -0.38, 1.42]], 0.036, 0xd09eff, true);
  addNeonConduit(neonGroup, [[0, 0.92, 0.55], [0, 1.06, 2.85]], 0.038, 0xd09eff, false);

  return canopyMesh;
}

// ============================================================================
// SHIP #10: SOKOL-OMEGA FLAGSHIP (sokol_x_gold) — Hyper-Stealth Triplane Flagship
// Forward canards, 3-layer obsidian-and-24K-gold armor wings, glowing energy channels down the ENTIRE spine,
// and an unmistakable 5-NOZZLE STERN PROPULSION ARRAY!
// ============================================================================
function buildShip10_FalconGold(ctx: BuildContext): THREE.Group {
  const { airframe, wingGroup, neonGroup, afterburners, hullMat, secondaryMat, contrastMat, trimMat, darkAlloyMat, isSoftwareGl } = ctx;

  // Regal elongated obsidian-titanium flagship fuselage with gilded beveled crown spine
  const hullStations: FuselageStation[] = [
    { z: -6.15, rx: 0.03, ryTop: 0.026, ryBot: 0.022, cy: -0.05, u: 0, flatBottom: 0.42, chinePower: 1.32 },
    { z: -4.25, rx: 0.52, ryTop: 0.32, ryBot: 0.24, cy: -0.01, u: 0.18, flatBottom: 0.68, chinePower: 1.54 },
    { z: -1.85, rx: 1.18, ryTop: 0.56, ryBot: 0.40, cy: 0.04, u: 0.42, flatBottom: 0.80, chinePower: 1.60 },
    { z: 0.85, rx: 1.68, ryTop: 0.68, ryBot: 0.46, cy: 0.06, u: 0.68, flatBottom: 0.84, chinePower: 1.50 },
    { z: 2.95, rx: 1.92, ryTop: 0.62, ryBot: 0.44, cy: 0.06, u: 0.92, flatBottom: 0.84, chinePower: 1.40 },
    { z: 3.55, rx: 1.86, ryTop: 0.52, ryBot: 0.38, cy: 0.05, u: 1.0, flatBottom: 0.82, chinePower: 1.34 },
  ];
  airframe.add(makeFuselageLoft(hullStations, hullMat, 'fuselage-hull'));
  addNoseNeedle(airframe, -6.15, -0.05, trimMat);

  // Gleaming 24K gold dorsal crown spine armor running from canopy all the way to the 5-nozzle stern!
  const crownSpine: FuselageStation[] = [
    { z: 0.25, rx: 0.14, ryTop: 0.12, ryBot: 0.04, cy: 0.62, u: 0, chinePower: 1.4 },
    { z: 1.55, rx: 0.48, ryTop: 0.28, ryBot: 0.08, cy: 0.62, u: 0.42, chinePower: 1.55 },
    { z: 3.15, rx: 0.52, ryTop: 0.26, ryBot: 0.08, cy: 0.56, u: 0.88, chinePower: 1.45 },
    { z: 3.65, rx: 0.36, ryTop: 0.18, ryBot: 0.06, cy: 0.48, u: 1.0, chinePower: 1.3 },
  ];
  airframe.add(makeFuselageLoft(crownSpine, trimMat, 'flagship-gold-spine', 20));

  // Forward sleek obsidian-and-gold stealth prongs
  const prongStations: FuselageStation[] = [
    { z: -4.85, rx: 0.03, ryTop: 0.025, ryBot: 0.02, cy: 0, u: 0, chinePower: 1.25 },
    { z: -3.25, rx: 0.24, ryTop: 0.18, ryBot: 0.14, cy: 0, u: 0.45, flatBottom: 0.7, chinePower: 1.45 },
    { z: -1.15, rx: 0.34, ryTop: 0.24, ryBot: 0.18, cy: 0, u: 1.0, flatBottom: 0.7, chinePower: 1.4 },
  ];
  const prongGeoR = loftFuselage(prongStations, 16);
  const prongR = new THREE.Mesh(prongGeoR, secondaryMat);
  prongR.position.set(1.02, 0.02, 0);
  const prongL = new THREE.Mesh(mirrorGeometryX(prongGeoR), secondaryMat);
  prongL.position.set(-1.02, 0.02, 0);
  airframe.add(prongR, prongL);

  const canopyMesh = buildPanoramicCanopy(
    { frontZ: -2.85, rearZ: 0.45, width: 0.64, height: 0.52, baseY: 0.46, frameStruts: 2 },
    0x1c222e,
    0xffe074,
    trimMat,
    isSoftwareGl
  );
  airframe.add(canopyMesh);

  // Forward gilded scythe CANARDS
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.72,
      spanEnd: 2.38,
      rootLeZ: -3.45,
      rootTeZ: -2.25,
      tipLeZ: -2.65,
      tipTeZ: -1.95,
      rootThickness: 0.12,
      tipThickness: 0.04,
      dihedralRise: 0.12,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 10,
    },
    trimMat,
    0.10
  );

  // HYPER-STEALTH TRIPLANE: 3 distinct sculpted layered falcon wing decks!
  // Deck 1 (Primary wide obsidian-titanium falcon wing)
  addMirroredWing(
    wingGroup,
    {
      spanStart: 0.95,
      spanEnd: 4.85,
      rootLeZ: -1.95,
      rootTeZ: 2.75,
      kinkFrac: 0.46,
      kinkLeZ: -0.25,
      kinkTeZ: 2.15,
      tipLeZ: 1.35,
      tipTeZ: 2.65,
      rootThickness: 0.28,
      tipThickness: 0.062,
      dihedralRise: 0.08,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 16,
    },
    hullMat,
    0.02
  );
  // Deck 2 (Elevated champagne-titanium upper falcon aero-deck)
  addMirroredWing(
    wingGroup,
    {
      spanStart: 1.05,
      spanEnd: 3.78,
      rootLeZ: -1.15,
      rootTeZ: 1.95,
      kinkFrac: 0.50,
      kinkLeZ: 0.05,
      kinkTeZ: 1.75,
      tipLeZ: 1.15,
      tipTeZ: 2.15,
      rootThickness: 0.13,
      tipThickness: 0.044,
      dihedralRise: 0.42,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 12,
    },
    contrastMat,
    0.24
  );
  // Deck 3 (Lower gleaming 24K gold anhedral battle-foil)
  addMirroredWing(
    wingGroup,
    {
      spanStart: 1.08,
      spanEnd: 3.42,
      rootLeZ: -0.65,
      rootTeZ: 2.05,
      tipLeZ: 0.95,
      tipTeZ: 2.25,
      rootThickness: 0.12,
      tipThickness: 0.042,
      dihedralRise: -0.36,
      sharpLeadingEdge: true,
      knifeTip: true,
      spanStations: 12,
    },
    trimMat,
    -0.18
  );

  // Regal twin canted flagship stealth fins + downward gleaming gold falcon-talon wingtip blades
  addTailFin(airframe, {
    offsetX: 1.65,
    offsetY: 0.34,
    rootLeZ: 1.15,
    rootTeZ: 3.65,
    tipLeZ: 2.55,
    tipTeZ: 4.05,
    height: 1.56,
    cantAngle: 0.36,
    mirror: true,
    mat: secondaryMat,
    neonHex: 0xffe074,
  });
  addTailFin(airframe, {
    offsetX: 4.65,
    offsetY: 0.08,
    rootLeZ: 1.35,
    rootTeZ: 2.55,
    tipLeZ: 2.05,
    tipTeZ: 2.92,
    height: 0.88,
    cantAngle: Math.PI - 0.36,
    mirror: true,
    mat: trimMat,
    neonHex: 0xffe074,
  });

  // BESPOKE STERN #10: 5-NOZZLE FLAGSHIP STERN PROPULSION ARRAY (1 colossal center + 2 mid-flank + 2 outer chevron thrusters!)
  // Framed by gleaming 24K gold armored louvers & ventral diffuser
  addHeatSinkLouvers(airframe, 0, 0.72, 3.05, 1.92, 0.24, 0.56, 5, trimMat, 0xffe074);
  addSternDiffuserVanes(airframe, -0.52, 3.25, 3.35, 8, 0.22, 0.76, trimMat);

  const pentaMounts: [number, number, number, number, number][] = [
    [0.0, 0.18, 3.68, 0.46, 12], // #1 Central royal plasma core (largest, 12 petals!)
    [-0.92, 0.08, 3.52, 0.36, 10], // #2 Mid-left turbine
    [0.92, 0.08, 3.52, 0.36, 10], // #3 Mid-right turbine
    [-1.78, -0.06, 3.28, 0.32, 8], // #4 Outer-left wing-root turbine
    [1.78, -0.06, 3.28, 0.32, 8], // #5 Outer-right wing-root turbine
  ];
  for (const [tx, ty, tz, rad, petals] of pentaMounts) {
    const pod = createRoundPlasmaTurbine(
      { x: tx, y: ty, z: tz, radius: rad, length: 1.52, petals },
      0xffd66e,
      0xffe89e,
      darkAlloyMat,
      trimMat
    );
    airframe.add(pod.group);
    afterburners.push(pod.flame);
  }

  // Glowing solar-gold energy channels running down the ENTIRE dorsal spine AND all 3 wing layers!
  addNeonConduit(neonGroup, [[0, 0.92, 0.45], [0, 0.88, 2.05], [0, 0.76, 3.55]], 0.044, 0xffe074, false);
  addNeonConduit(neonGroup, [[0.38, 0.78, 0.58], [0.42, 0.72, 3.35]], 0.032, 0xffe074, true);
  addNeonConduit(neonGroup, [[1.02, 0.14, -4.45], [1.02, 0.16, -1.35]], 0.036, 0xffe074, true);
  addNeonConduit(neonGroup, [[1.02, 0.16, -1.65], [2.72, 0.12, -0.05], [4.65, 0.10, 1.55]], 0.044, 0xffe074, true);
  addNeonConduit(neonGroup, [[1.15, 0.34, -0.85], [3.62, 0.62, 1.25]], 0.036, 0xffe074, true);
  addNeonConduit(neonGroup, [[1.15, -0.24, -0.45], [3.25, -0.48, 1.12]], 0.032, 0xffe074, true);

  return canopyMesh;
}

/**
 * Builds one of the 10 genuinely distinct, bespoke AAA futuristic spacecraft rigs synchronously.
 * Every single spacecraft has:
 * - Radically different silhouette & bespoke rear stern architecture (matching player's primary rear view)
 * - High-contrast 1024x1024 engraved armor-panel PBR textures (albedo + bump + roughness)
 * - Bespoke unique 3D missile geometry mounted strictly under fuselage (#1 & #2) or under wings (#3..#10)
 */
export function buildSpacecraftFleetRig(
  def: PlaneDef,
  visibleMissiles: number,
  isSoftwareGl: boolean
): AircraftRig {
  const meta = SPACECRAFT_DESIGN_SPECS[def.id];
  const root = new THREE.Group();
  root.name = `spacecraft-aaa-${def.id}`;
  root.userData.sternLayout = meta.sternLayout;
  root.userData.archetype = meta.archetype;

  const airframe = new THREE.Group();
  airframe.name = 'airframe-body';
  airframe.scale.setScalar(meta.airframeScale);
  root.add(airframe);

  // Calibrated per-ship material palette ensuring crisp panel seams, metallic edge contrast & dark-space readability
  const palettes: Record<
    PlaneId,
    {
      hull: number;
      secondary: number;
      contrast: number;
      trim: number;
      style: 'ceramic' | 'titanium' | 'stealth_carbon' | 'armored_steel' | 'obsidian_gold';
      metalness: number;
      roughness: number;
    }
  > = {
    strizh_1: { hull: 0xe4eef8, secondary: 0x2a394e, contrast: 0x526782, trim: 0x213044, style: 'ceramic', metalness: 0.45, roughness: 0.24 },
    korsar_2: { hull: 0xd9e4f0, secondary: 0x2c3c52, contrast: 0x9b2c43, trim: 0x263448, style: 'titanium', metalness: 0.62, roughness: 0.25 },
    typhoon_s: { hull: 0x457ca3, secondary: 0x1f3954, contrast: 0xb7cfe0, trim: 0x233852, style: 'titanium', metalness: 0.66, roughness: 0.24 },
    yastreb_m: { hull: 0x9eb3c7, secondary: 0x2a3b52, contrast: 0x526982, trim: 0x243347, style: 'titanium', metalness: 0.72, roughness: 0.26 },
    valkyrie_gt: { hull: 0x3b5273, secondary: 0x22334f, contrast: 0x677fa3, trim: 0x25324a, style: 'stealth_carbon', metalness: 0.66, roughness: 0.25 },
    buran_9: { hull: 0x913b4b, secondary: 0x3b2c42, contrast: 0x626b80, trim: 0x9e7438, style: 'armored_steel', metalness: 0.64, roughness: 0.28 },
    phantom_x: { hull: 0x4f617a, secondary: 0x253245, contrast: 0xc2d5e8, trim: 0x2b3a4f, style: 'titanium', metalness: 0.74, roughness: 0.22 },
    mirage_v: { hull: 0x4374ab, secondary: 0x223d63, contrast: 0xcfe0f2, trim: 0x263f61, style: 'titanium', metalness: 0.70, roughness: 0.22 },
    thunder_s: { hull: 0x4e4d73, secondary: 0x272a45, contrast: 0xa2acc4, trim: 0x313452, style: 'stealth_carbon', metalness: 0.70, roughness: 0.24 },
    sokol_x_gold: { hull: 0x2b3447, secondary: 0x1e2536, contrast: 0xc4b596, trim: 0xe6ba4e, style: 'obsidian_gold', metalness: 0.68, roughness: 0.22 },
  };

  const pal = palettes[def.id];
  const texPack = getSpacecraftHullTextures(pal.hull, pal.secondary, def.accentColor, pal.style);
  const isGoldFlagship = def.id === 'sokol_x_gold';

  const hullMat = new THREE.MeshPhysicalMaterial({
    color: texPack ? 0xffffff : pal.hull,
    map: texPack?.albedo ?? null,
    bumpMap: texPack?.bump ?? null,
    bumpScale: 0.048,
    roughnessMap: texPack?.roughness ?? null,
    metalness: pal.metalness,
    roughness: pal.roughness,
    clearcoat: isSoftwareGl ? 0 : 0.72,
    clearcoatRoughness: 0.14,
    emissive: new THREE.Color(pal.hull),
    emissiveIntensity: pal.style === 'obsidian_gold' || pal.style === 'stealth_carbon' ? 0.15 : 0.08,
    envMapIntensity: 1.5,
  });

  const secondaryMat = new THREE.MeshStandardMaterial({
    color: pal.secondary,
    bumpMap: texPack?.bump ?? null,
    bumpScale: 0.036,
    metalness: Math.min(0.84, pal.metalness + 0.12),
    roughness: Math.min(0.52, pal.roughness + 0.18),
    emissive: new THREE.Color(pal.secondary),
    emissiveIntensity: 0.18,
    envMapIntensity: 1.35,
  });

  const contrastMat = new THREE.MeshStandardMaterial({
    color: pal.contrast,
    bumpMap: texPack?.bump ?? null,
    bumpScale: 0.03,
    metalness: 0.76,
    roughness: 0.24,
    emissive: new THREE.Color(pal.contrast),
    emissiveIntensity: 0.09,
    envMapIntensity: 1.45,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: pal.trim,
    metalness: isGoldFlagship ? 0.94 : 0.82,
    roughness: isGoldFlagship ? 0.16 : 0.28,
    emissive: isGoldFlagship ? new THREE.Color(0x8a6316) : new THREE.Color(pal.trim),
    emissiveIntensity: isGoldFlagship ? 0.34 : 0.12,
    envMapIntensity: 1.6,
  });

  const darkAlloyMat = new THREE.MeshStandardMaterial({
    color: 0x263347,
    metalness: 0.84,
    roughness: 0.30,
    emissive: new THREE.Color(0x162030),
    emissiveIntensity: 0.22,
    envMapIntensity: 1.35,
  });

  const wingGroup = new THREE.Group();
  wingGroup.name = 'layered-wings';
  const neonGroup = new THREE.Group();
  neonGroup.name = 'neon-energy-strips';
  airframe.add(wingGroup, neonGroup);

  const afterburners: THREE.Mesh[] = [];
  const ctx: BuildContext = {
    def,
    airframe,
    wingGroup,
    neonGroup,
    afterburners,
    hullMat,
    secondaryMat,
    contrastMat,
    trimMat,
    darkAlloyMat,
    isSoftwareGl,
  };

  let canopyMesh: THREE.Group;
  switch (def.id) {
    case 'strizh_1':
      canopyMesh = buildShip01_Iskra(ctx);
      break;
    case 'korsar_2':
      canopyMesh = buildShip02_Korsar(ctx);
      break;
    case 'typhoon_s':
      canopyMesh = buildShip03_Typhoon(ctx);
      break;
    case 'yastreb_m':
      canopyMesh = buildShip04_Yastreb(ctx);
      break;
    case 'valkyrie_gt':
      canopyMesh = buildShip05_Valkyrie(ctx);
      break;
    case 'buran_9':
      canopyMesh = buildShip06_Buran(ctx);
      break;
    case 'phantom_x':
      canopyMesh = buildShip07_Phantom(ctx);
      break;
    case 'mirage_v':
      canopyMesh = buildShip08_Mirage(ctx);
      break;
    case 'thunder_s':
      canopyMesh = buildShip09_Striker(ctx);
      break;
    case 'sokol_x_gold':
      canopyMesh = buildShip10_FalconGold(ctx);
      break;
  }

  // Hinged animated ailerons
  const ailerons: THREE.Object3D[] = [];
  for (const side of [-1, 1]) {
    const ail = createAileronPivot(meta.aileron.width, meta.aileron.chord, secondaryMat);
    ail.position.set(side * meta.aileron.x, meta.aileron.y, meta.aileron.z);
    airframe.add(ail);
    ailerons.push(ail);
  }

  // Strict Unique 3D Missile Loadout Mounting:
  //  - #1 (strizh_1) & #2 (korsar_2): 1 unique missile strictly CENTERLINE UNDER FUSELAGE
  //  - #3..#10: unique missiles on under-wing pylons
  const missileMeshes: THREE.Object3D[] = [];
  const isCenterlineSingle = def.id === 'strizh_1' || def.id === 'korsar_2';
  const baySlots = def.hasMissiles
    ? Math.min(meta.missileHardpoints.length, Math.max(def.baseMissileCapacity, visibleMissiles))
    : 0;
  for (let i = 0; i < baySlots; i++) {
    const [hx, hy, hz] = meta.missileHardpoints[i];
    const pylonShape = new THREE.Shape();
    pylonShape.moveTo(-0.46, 0);
    pylonShape.lineTo(0.44, 0);
    pylonShape.lineTo(0.30, 0.24);
    pylonShape.lineTo(-0.26, 0.24);
    pylonShape.closePath();
    const pylonGeo = new THREE.ExtrudeGeometry(pylonShape, {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    pylonGeo.center();
    pylonGeo.rotateY(Math.PI / 2);
    const pylon = new THREE.Mesh(pylonGeo, darkAlloyMat);
    pylon.position.set(hx, hy + 0.16, hz + 0.02);
    airframe.add(pylon);

    const missile = buildUniqueSpacecraftMissile(def.id, isCenterlineSingle ? 1.15 : 1.05);
    missile.position.set(hx, hy, hz);
    missile.visible = i < visibleMissiles;
    airframe.add(missile);
    missileMeshes.push(missile);
  }

  // Wingtip anchors & recessed micro-lens nav strobe capsules
  const [wtX, wtY, wtZ] = meta.wingtip;
  const wingtipLeft = new THREE.Object3D();
  wingtipLeft.position.set(-wtX, wtY, wtZ);
  const wingtipRight = new THREE.Object3D();
  wingtipRight.position.set(wtX, wtY, wtZ);
  airframe.add(wingtipLeft, wingtipRight);

  const strobeGeo = new THREE.SphereGeometry(0.026, 8, 8);
  strobeGeo.scale(0.75, 0.55, 2.2);
  const strobeLightLeft = new THREE.Mesh(
    strobeGeo,
    new THREE.MeshBasicMaterial({ color: 0xff3b5c, toneMapped: false })
  );
  strobeLightLeft.position.copy(wingtipLeft.position);
  const strobeLightRight = new THREE.Mesh(
    strobeGeo,
    new THREE.MeshBasicMaterial({ color: 0x38e8ff, toneMapped: false })
  );
  strobeLightRight.position.copy(wingtipRight.position);
  airframe.add(strobeLightLeft, strobeLightRight);

  const { cockpitFrame, cockpitAnchor } = makeDefaultCockpitFrame(def.hullColor);
  airframe.add(cockpitFrame, cockpitAnchor);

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
    ailerons,
  };
}
