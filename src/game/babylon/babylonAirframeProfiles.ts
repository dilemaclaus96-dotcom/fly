export type BabylonJetSilhouette =
  | 'orbital_needle'
  | 'ion_twin_boom'
  | 'swept_twin'
  | 'delta_canard'
  | 'forward_swept'
  | 'quad_heavy'
  | 'stealth_diamond'
  | 'supersonic_needle'
  | 'twin_boom'
  | 'hyper_stealth';

export interface BabylonAirframeSpec {
  span: number;
  length: number;
  bodyWidth: number;
  thickness: number;
  mass: number;
  dihedral?: number;
  engines: number[];
  wing: [number, number][];
  canard: boolean;
  tail: 'single' | 'twin' | 'v' | 'twin-boom';
}

export interface BabylonAircraftLightSpec {
  position: [number, number, number];
  color: [number, number, number];
  intensity: number;
  range: number;
}

export interface BabylonAircraftVisualProfile {
  exposure: number;
  contrast: number;
  key: BabylonAircraftLightSpec;
  fill: BabylonAircraftLightSpec;
  rim: {
    position: [number, number, number];
    intensity: number;
    range: number;
  };
}

export const BABYLON_AIRFRAME_PROFILES: Record<BabylonJetSilhouette, BabylonAirframeSpec> = {
  orbital_needle: {
    span: 6.2,
    length: 8.6,
    bodyWidth: 0.96,
    thickness: 0.72,
    mass: 1120,
    dihedral: 0.14,
    engines: [0],
    wing: [
      [0.32, 1.15],
      [1.75, 0.25],
      [3.1, -0.95],
      [2.85, -1.55],
      [0.32, -1.25],
    ],
    canard: false,
    tail: 'single',
  },
  ion_twin_boom: {
    span: 7.6,
    length: 9.2,
    bodyWidth: 1.16,
    thickness: 0.82,
    mass: 1380,
    dihedral: 0.12,
    engines: [-1.26, 1.26],
    wing: [
      [0.42, 1.35],
      [2.25, 0.75],
      [3.8, -0.35],
      [3.55, -1.22],
      [0.42, -1.35],
    ],
    canard: false,
    tail: 'twin-boom',
  },
  swept_twin: {
    span: 7.9,
    length: 9.8,
    bodyWidth: 1.24,
    thickness: 0.84,
    mass: 1460,
    dihedral: 0.16,
    engines: [-0.88, 0.88],
    wing: [
      [0.45, 1.85],
      [2.1, 0.55],
      [3.95, -1.15],
      [3.65, -2.05],
      [0.45, -1.85],
    ],
    canard: false,
    tail: 'twin',
  },
  delta_canard: {
    span: 7.5,
    length: 10.2,
    bodyWidth: 1.2,
    thickness: 0.86,
    mass: 1520,
    dihedral: 0.1,
    engines: [-0.82, 0.82],
    wing: [
      [0.42, 2.05],
      [1.85, 0.35],
      [3.75, -1.85],
      [3.4, -2.42],
      [0.42, -2.25],
    ],
    canard: true,
    tail: 'twin',
  },
  forward_swept: {
    span: 8.4,
    length: 10.5,
    bodyWidth: 1.28,
    thickness: 0.85,
    mass: 1580,
    dihedral: 0.24,
    engines: [-0.94, 0.94],
    wing: [
      [0.46, 0.75],
      [2.35, 1.35],
      [4.2, 1.95],
      [3.95, 0.92],
      [0.46, -1.95],
    ],
    canard: true,
    tail: 'v',
  },
  quad_heavy: {
    span: 9.4,
    length: 11.1,
    bodyWidth: 1.56,
    thickness: 1.02,
    mass: 1890,
    dihedral: 0.13,
    engines: [-1.74, -0.74, 0.74, 1.74],
    wing: [
      [0.6, 1.95],
      [2.65, 0.95],
      [4.7, -0.85],
      [4.4, -1.95],
      [0.6, -2.15],
    ],
    canard: false,
    tail: 'twin',
  },
  stealth_diamond: {
    span: 8.8,
    length: 10.7,
    bodyWidth: 1.46,
    thickness: 0.78,
    mass: 1640,
    dihedral: 0.08,
    engines: [-0.72, 0.72],
    wing: [
      [0.52, 2.55],
      [2.55, 0.85],
      [4.4, -0.65],
      [2.8, -2.15],
      [0.52, -1.65],
    ],
    canard: false,
    tail: 'v',
  },
  supersonic_needle: {
    span: 7.2,
    length: 11.9,
    bodyWidth: 1.12,
    thickness: 0.76,
    mass: 1610,
    dihedral: 0.15,
    engines: [-0.66, 0.66],
    wing: [
      [0.38, 1.55],
      [1.75, -0.25],
      [3.6, -2.15],
      [3.25, -2.95],
      [0.38, -2.65],
    ],
    canard: true,
    tail: 'twin',
  },
  twin_boom: {
    span: 10.4,
    length: 10.9,
    bodyWidth: 1.62,
    thickness: 0.94,
    mass: 1960,
    dihedral: 0.09,
    engines: [-2.05, -0.92, 0.92, 2.05],
    wing: [
      [0.64, 2.15],
      [3.1, 0.65],
      [5.2, -1.25],
      [4.85, -2.18],
      [0.64, -1.75],
    ],
    canard: false,
    tail: 'twin-boom',
  },
  hyper_stealth: {
    span: 9.8,
    length: 11.7,
    bodyWidth: 1.52,
    thickness: 0.84,
    mass: 1790,
    dihedral: 0.21,
    engines: [-1.52, -0.66, 0.66, 1.52],
    wing: [
      [0.56, 2.75],
      [2.7, 1.05],
      [4.9, -0.95],
      [4.35, -2.35],
      [2.1, -1.85],
      [0.56, -2.55],
    ],
    canard: true,
    tail: 'v',
  },
};

export const BABYLON_AIRCRAFT_VISUAL_PROFILE: BabylonAircraftVisualProfile = {
  exposure: 1.24,
  contrast: 1.12,
  key: {
    position: [7.5, 9.2, 6.4],
    color: [0.84, 0.93, 1.0],
    intensity: 68,
    range: 42,
  },
  fill: {
    position: [-8.4, -3.5, 4.2],
    color: [1.0, 0.87, 0.72],
    intensity: 34,
    range: 36,
  },
  rim: {
    position: [0, 4.6, -9.8],
    intensity: 44,
    range: 34,
  },
};
