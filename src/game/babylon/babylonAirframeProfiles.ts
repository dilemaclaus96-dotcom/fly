import type { PlaneSilhouette } from '../airCatalog';

export type BabylonJetSilhouette = Exclude<PlaneSilhouette, 'prop_single' | 'prop_twin'>;
export type BabylonTailProfile = 'single' | 'twin-boom' | 'twin' | 'canted' | 'v';

export interface BabylonAirframeProfile {
  span: number;
  length: number;
  thickness: number;
  mass: number;
  engines: readonly number[];
  wing: readonly (readonly [number, number])[];
  canard: boolean;
  tail: BabylonTailProfile;
  bodyWidth: number;
}

export const BABYLON_AIRFRAME_PROFILES: Record<BabylonJetSilhouette, BabylonAirframeProfile> = {
  orbital_needle: {
    span: 3.45, length: 9.2, thickness: 0.74, mass: 13,
    engines: [0], wing: [[0.08, 2.2], [0.42, 0.95], [3.15, -1.3], [2.35, -2.2], [0.3, -1.55]],
    canard: false, tail: 'single', bodyWidth: 0.72,
  },
  ion_twin_boom: {
    span: 5.2, length: 8.3, thickness: 0.92, mass: 18,
    engines: [-1.12, 1.12], wing: [[0.4, 1.8], [0.9, 0.85], [4.9, -1.0], [4.55, -2.25], [0.45, -1.55]],
    canard: false, tail: 'twin-boom', bodyWidth: 0.92,
  },
  swept_twin: {
    span: 4.65, length: 8.0, thickness: 0.78, mass: 15,
    engines: [-0.82, 0.82], wing: [[0.22, 1.95], [0.8, 1.0], [4.45, -1.2], [3.85, -2.05], [0.35, -1.48]],
    canard: false, tail: 'twin', bodyWidth: 0.78,
  },
  delta_canard: {
    span: 4.8, length: 8.2, thickness: 0.86, mass: 16,
    engines: [-0.86, 0.86], wing: [[0.38, 1.95], [4.6, -1.1], [4.05, -2.2], [0.25, -1.5]],
    canard: true, tail: 'twin', bodyWidth: 0.82,
  },
  forward_swept: {
    span: 5.1, length: 8.4, thickness: 0.76, mass: 15,
    engines: [-0.9, 0.9], wing: [[0.35, 1.85], [4.85, 1.1], [4.05, -0.75], [0.3, -1.55]],
    canard: false, tail: 'canted', bodyWidth: 0.8,
  },
  quad_heavy: {
    span: 6.2, length: 9.1, thickness: 1.1, mass: 25,
    engines: [-1.55, -0.52, 0.52, 1.55], wing: [[0.55, 1.9], [1.35, 0.8], [5.9, -0.7], [5.7, -2.7], [0.55, -2.0]],
    canard: false, tail: 'twin', bodyWidth: 1.25,
  },
  stealth_diamond: {
    span: 5.6, length: 8.6, thickness: 0.72, mass: 16,
    engines: [-0.95, 0.95], wing: [[0.4, 2.15], [2.8, 0.65], [5.5, -1.6], [3.0, -2.55], [0.4, -1.65]],
    canard: false, tail: 'v', bodyWidth: 0.92,
  },
  supersonic_needle: {
    span: 3.3, length: 10.2, thickness: 0.62, mass: 14,
    engines: [0], wing: [[0.12, 2.1], [0.45, 0.8], [2.75, -1.3], [2.45, -2.1], [0.25, -1.5]],
    canard: true, tail: 'single', bodyWidth: 0.6,
  },
  twin_boom: {
    span: 6.0, length: 8.7, thickness: 1.05, mass: 22,
    engines: [-1.55, 1.55], wing: [[0.55, 1.8], [1.2, 0.9], [5.75, -0.4], [5.5, -2.4], [0.45, -1.95]],
    canard: false, tail: 'twin-boom', bodyWidth: 1.1,
  },
  hyper_stealth: {
    span: 5.4, length: 9.8, thickness: 0.7, mass: 17,
    engines: [-0.8, 0.8], wing: [[0.28, 2.4], [1.0, 0.75], [5.1, -1.5], [4.3, -2.5], [0.25, -1.75]],
    canard: true, tail: 'v', bodyWidth: 0.7,
  },
};;

export const BABYLON_AIRCRAFT_VISUAL_PROFILE = {
  exposure: 1.28,
  contrast: 1.12,
  key: { position: [-9, 7, -5] as const, color: [0.78, 0.9, 1] as const, intensity: 24, range: 68 },
  fill: { position: [9, 2, 1] as const, color: [1, 0.66, 0.38] as const, intensity: 13, range: 48 },
  rim: { position: [0, 5, 14] as const, intensity: 28, range: 58 },
} as const;
