import type { MapId } from '../airCatalog';

export type BabylonHazardPattern =
  | 'lumen-basalt-shelves'
  | 'magma-vent-skewers'
  | 'astra-crane-corridor'
  | 'obsidian-reef-shards'
  | 'pagoda-terraces'
  | 'fortress-shield-slabs'
  | 'mycelial-root-tendrils'
  | 'citadel-radial-fan'
  | 'prism-refraction-fins'
  | 'habitat-spoke-weave'
  | 'nova-wreckage-shards'
  | 'bazaar-terraces'
  | 'event-horizon-shards'
  | 'chronos-gear-planes'
  | 'phantom-beacon-lattice';

export interface BabylonMapHazardLayout {
  pattern: BabylonHazardPattern;
  count: number;
  startFraction: number;
  spanFraction: number;
  laneDrift: number;
  safeHalfWidth: number;
  obstacleOffset: number;
  verticalOffset: number;
  obstacleHeight: number;
  colliderHalfWidth: number;
  colliderHalfDepth: number;
  bodyColor: string;
  glowColor: string;
}

export const BABYLON_MAP_HAZARD_LAYOUTS: Partial<Record<MapId, BabylonMapHazardLayout>> = {
  canyon: {
    pattern: 'lumen-basalt-shelves',
    count: 10,
    startFraction: 0.14,
    spanFraction: 0.72,
    laneDrift: 2.4,
    safeHalfWidth: 10.2,
    obstacleOffset: 4.4,
    verticalOffset: -1.4,
    obstacleHeight: 16,
    colliderHalfWidth: 2.8,
    colliderHalfDepth: 3.4,
    bodyColor: '#253548',
    glowColor: '#38f2ff',
  },
  emerald_bay: {
    pattern: 'magma-vent-skewers',
    count: 10,
    startFraction: 0.14,
    spanFraction: 0.74,
    laneDrift: 2.8,
    safeHalfWidth: 9.8,
    obstacleOffset: 4.1,
    verticalOffset: -2.2,
    obstacleHeight: 20,
    colliderHalfWidth: 2.6,
    colliderHalfDepth: 2.8,
    bodyColor: '#241a1d',
    glowColor: '#ff5c28',
  },
  alpine: {
    pattern: 'astra-crane-corridor',
    count: 11,
    startFraction: 0.13,
    spanFraction: 0.75,
    laneDrift: 3.1,
    safeHalfWidth: 9.5,
    obstacleOffset: 4.5,
    verticalOffset: 0.4,
    obstacleHeight: 19,
    colliderHalfWidth: 2.9,
    colliderHalfDepth: 3.6,
    bodyColor: '#354558',
    glowColor: '#ffb73b',
  },
};
