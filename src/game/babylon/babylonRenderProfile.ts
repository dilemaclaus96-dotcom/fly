import type { MapLightingProfile } from './babylonContentProfile';

export interface DomainImageGrade {
  exposure: number;
  contrast: number;
}

export interface BabylonMapLightingGrade {
  space: DomainImageGrade;
  planet: DomainImageGrade;
  station: DomainImageGrade;
  asteroid: DomainImageGrade;
  course: DomainImageGrade;
  aircraft: DomainImageGrade;
  sunScale: number;
  fillScale: number;
  rimScale: number;
  planetKeyScale: number;
  planetFillScale: number;
  planetRimScale: number;
  cameraFov: number;
}

export const BABYLON_RENDERING_PROFILE = {
  environmentPath: '/assets/hdri/space_studio.hdr',
  environmentSize: 256,
  environmentIntensity: 1.18,
  pipeline: {
    samples: 4,
    bloomThreshold: 0.78,
    bloomWeight: 0.24,
    bloomKernel: 48,
    bloomScale: 0.5,
    sharpenEdgeAmount: 0.16,
    sharpenColorAmount: 1.0,
  },
  shadows: {
    mapSize: 2048,
    bias: 0.0005,
    normalBias: 0.015,
  },
  highway: {
    width: 30,
    shoulderWidth: 5.5,
    laneOffset: 5.2,
    guardrailRadius: 0.22,
    reflectiveMetallic: 0.82,
    reflectiveRoughness: 0.22,
  },
} as const;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export function getBabylonMapLightingGrade(
  mapIndex: number,
  worldLighting?: MapLightingProfile
): BabylonMapLightingGrade {
  const phase = ((Math.max(1, mapIndex) - 1) % 10) / 9;

  const spaceExposure = clamp(
    worldLighting ? worldLighting.spaceExposure : 1.06 + phase * 0.08,
    1.03,
    1.22
  );
  const spaceContrast = clamp(
    worldLighting ? worldLighting.spaceContrast : 1.08 + (mapIndex % 3) * 0.02,
    1.04,
    1.18
  );

  const planetExposure = clamp(
    worldLighting ? Math.max(1.03, worldLighting.planetExposure + 0.03) : 1.05 + (mapIndex % 4) * 0.025,
    1.03,
    1.21
  );
  const planetContrast = clamp(
    worldLighting ? worldLighting.planetContrast : 1.13 + (mapIndex % 3) * 0.015,
    1.08,
    1.22
  );

  const stationExposure = clamp(
    worldLighting ? Math.max(1.06, worldLighting.environmentExposure + 0.02) : 1.09 + (mapIndex % 4) * 0.02,
    1.05,
    1.22
  );
  const stationContrast = clamp(
    worldLighting ? worldLighting.environmentContrast : 1.11 + (mapIndex % 3) * 0.015,
    1.06,
    1.18
  );

  const asteroidExposure = clamp(
    worldLighting ? Math.max(1.05, worldLighting.environmentExposure) : 1.07 + (mapIndex % 5) * 0.02,
    1.04,
    1.21
  );
  const asteroidContrast = clamp(
    Math.max(stationContrast + 0.06, (worldLighting ? worldLighting.environmentContrast : 1.14) + 0.06),
    1.14,
    1.28
  );

  const courseExposure = clamp(
    worldLighting ? Math.max(1.1, worldLighting.courseExposure + 0.02) : 1.14 + (mapIndex % 4) * 0.02,
    1.09,
    1.26
  );
  const courseContrast = clamp(
    worldLighting ? worldLighting.courseContrast : 1.15 + (mapIndex % 3) * 0.015,
    1.1,
    1.24
  );

  const aircraftExposure = clamp(Math.max(spaceExposure + 0.08, 1.24), 1.2, 1.32);
  const aircraftContrast = 1.13;

  return {
    space: { exposure: spaceExposure, contrast: spaceContrast },
    planet: { exposure: planetExposure, contrast: planetContrast },
    station: { exposure: stationExposure, contrast: stationContrast },
    asteroid: { exposure: asteroidExposure, contrast: asteroidContrast },
    course: { exposure: courseExposure, contrast: courseContrast },
    aircraft: { exposure: aircraftExposure, contrast: aircraftContrast },
    sunScale: worldLighting?.sunScale ?? 1.0 + (mapIndex % 3 - 1) * 0.05,
    fillScale: worldLighting?.fillScale ?? 1.04,
    rimScale: worldLighting?.rimScale ?? 1.08 + (mapIndex % 4) * 0.03,
    planetKeyScale: worldLighting?.planetKeyScale ?? 1.04,
    planetFillScale: worldLighting?.planetFillScale ?? 1.02,
    planetRimScale: worldLighting?.planetRimScale ?? 1.08,
    cameraFov: clamp(worldLighting?.cameraFov ?? 0.8 + (mapIndex % 5) * 0.02, 0.75, 0.94),
  };
}
