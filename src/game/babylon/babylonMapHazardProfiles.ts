import type { MapId } from '../airCatalog';

export type BabylonMapHazardPattern =
  | 'obsidian-reef-shards'
  | 'pagoda-terraces'
  | 'fortress-shield-slabs'
  | 'mycelial-root-tendrils';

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
};
