import type { MapId } from '../airCatalog';

export type BabylonMapHazardPattern =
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
  pattern: BabylonMapHazardPattern;
  count: number;
  startFraction: number;
  spanFraction: number;
  safeHalfWidth: number;
  laneDrift: number;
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
    count: 8, startFraction: 0.12, spanFraction: 0.76,
    safeHalfWidth: 7.2, laneDrift: 2.8, obstacleOffset: 3.2,
    verticalOffset: -1.5, obstacleHeight: 18,
    colliderHalfWidth: 2.9, colliderHalfDepth: 3.8,
    bodyColor: '#566b80', glowColor: '#45dcff',
  },
  emerald_bay: {
    pattern: 'magma-vent-skewers',
    count: 8, startFraction: 0.12, spanFraction: 0.76,
    safeHalfWidth: 6.6, laneDrift: 2.6, obstacleOffset: 3.4,
    verticalOffset: -2.0, obstacleHeight: 22,
    colliderHalfWidth: 2.5, colliderHalfDepth: 3.1,
    bodyColor: '#482a35', glowColor: '#ff7546',
  },
  alpine: {
    pattern: 'astra-crane-corridor',
    count: 8, startFraction: 0.1, spanFraction: 0.8,
    safeHalfWidth: 7.4, laneDrift: 2.4, obstacleOffset: 3.2,
    verticalOffset: 1.5, obstacleHeight: 17,
    colliderHalfWidth: 3.2, colliderHalfDepth: 3.8,
    bodyColor: '#657d94', glowColor: '#ffc16a',
  },
  obsidian_canyon: {
    pattern: 'obsidian-reef-shards',
    count: 8, startFraction: 0.14, spanFraction: 0.72,
    safeHalfWidth: 5.8, laneDrift: 2.4, obstacleOffset: 2.5,
    verticalOffset: 0, obstacleHeight: 29,
    colliderHalfWidth: 2.4, colliderHalfDepth: 2.5,
    bodyColor: '#171b2c', glowColor: '#a78bfa',
  },
  crimson_pagoda: {
    pattern: 'pagoda-terraces',
    count: 8, startFraction: 0.13, spanFraction: 0.74,
    safeHalfWidth: 5.5, laneDrift: 2.3, obstacleOffset: 3.5,
    verticalOffset: 4.2, obstacleHeight: 6.5,
    colliderHalfWidth: 2.3, colliderHalfDepth: 3.4,
    bodyColor: '#8f1d2c', glowColor: '#ffc56b',
  },
  iron_fortress: {
    pattern: 'fortress-shield-slabs',
    count: 8, startFraction: 0.12, spanFraction: 0.76,
    safeHalfWidth: 6.2, laneDrift: 2.2, obstacleOffset: 2.5,
    verticalOffset: 0, obstacleHeight: 18,
    colliderHalfWidth: 2.6, colliderHalfDepth: 3.7,
    bodyColor: '#435363', glowColor: '#ff7b45',
  },
  cyber_grid: {
    pattern: 'mycelial-root-tendrils',
    count: 8, startFraction: 0.13, spanFraction: 0.74,
    safeHalfWidth: 7.1, laneDrift: 2.1, obstacleOffset: 3.8,
    verticalOffset: 0, obstacleHeight: 17,
    colliderHalfWidth: 1.8, colliderHalfDepth: 2.4,
    bodyColor: '#34564d', glowColor: '#8df5c7',
  },
  pine_avalanche: {
    pattern: 'citadel-radial-fan',
    count: 8, startFraction: 0.12, spanFraction: 0.76,
    safeHalfWidth: 6.7, laneDrift: 2.0, obstacleOffset: 3.1,
    verticalOffset: 0, obstacleHeight: 20,
    colliderHalfWidth: 2.3, colliderHalfDepth: 3.0,
    bodyColor: '#526b83', glowColor: '#74dcff',
  },
  aurora_drift: {
    pattern: 'prism-refraction-fins',
    count: 8, startFraction: 0.12, spanFraction: 0.76,
    safeHalfWidth: 6.9, laneDrift: 2.2, obstacleOffset: 3.2,
    verticalOffset: 0, obstacleHeight: 25,
    colliderHalfWidth: 2.0, colliderHalfDepth: 2.8,
    bodyColor: '#456fbd', glowColor: '#f1aaff',
  },
  mirage_dunes: {
    pattern: 'habitat-spoke-weave',
    count: 9, startFraction: 0.1, spanFraction: 0.8,
    safeHalfWidth: 6.5, laneDrift: 2.3, obstacleOffset: 3.4,
    verticalOffset: 0, obstacleHeight: 19,
    colliderHalfWidth: 2.0, colliderHalfDepth: 3.2,
    bodyColor: '#697889', glowColor: '#ffcb83',
  },
  maelstrom_dive: {
    pattern: 'nova-wreckage-shards',
    count: 8, startFraction: 0.13, spanFraction: 0.74,
    safeHalfWidth: 7.5, laneDrift: 2.6, obstacleOffset: 3.6,
    verticalOffset: 0, obstacleHeight: 17,
    colliderHalfWidth: 2.8, colliderHalfDepth: 3.6,
    bodyColor: '#536274', glowColor: '#ff8b61',
  },
  magma_ridge: {
    pattern: 'bazaar-terraces',
    count: 8, startFraction: 0.12, spanFraction: 0.76,
    safeHalfWidth: 6.4, laneDrift: 2.4, obstacleOffset: 4.0,
    verticalOffset: 3.6, obstacleHeight: 10,
    colliderHalfWidth: 2.9, colliderHalfDepth: 4.6,
    bodyColor: '#8a3c2b', glowColor: '#ffba61',
  },
  solar_ring: {
    pattern: 'event-horizon-shards',
    count: 9, startFraction: 0.1, spanFraction: 0.8,
    safeHalfWidth: 6.8, laneDrift: 2.5, obstacleOffset: 3.5,
    verticalOffset: 0, obstacleHeight: 24,
    colliderHalfWidth: 2.4, colliderHalfDepth: 3.0,
    bodyColor: '#28334d', glowColor: '#66dfff',
  },
  bunker_gauntlet: {
    pattern: 'chronos-gear-planes',
    count: 9, startFraction: 0.1, spanFraction: 0.8,
    safeHalfWidth: 6.9, laneDrift: 2.3, obstacleOffset: 3.4,
    verticalOffset: 0, obstacleHeight: 17,
    colliderHalfWidth: 2.5, colliderHalfDepth: 3.2,
    bodyColor: '#687a86', glowColor: '#f5bc63',
  },
  thunder_peaks: {
    pattern: 'phantom-beacon-lattice',
    count: 9, startFraction: 0.1, spanFraction: 0.8,
    safeHalfWidth: 7.2, laneDrift: 2.2, obstacleOffset: 3.3,
    verticalOffset: 0, obstacleHeight: 22,
    colliderHalfWidth: 1.9, colliderHalfDepth: 2.8,
    bodyColor: '#465b82', glowColor: '#b8a5ff',
  },
};
