export interface BabylonDomainGrade {
  exposure: number;
  contrast: number;
}

export interface BabylonMapLightingGrade {
  space: BabylonDomainGrade;
  planet: BabylonDomainGrade;
  station: BabylonDomainGrade;
  asteroid: BabylonDomainGrade;
  course: BabylonDomainGrade;
  aircraft: BabylonDomainGrade;
  sunScale: number;
  fillScale: number;
  rimScale: number;
  planetKeyScale: number;
  planetFillScale: number;
  planetRimScale: number;
  cameraFov: number;
}

export const BABYLON_RENDERING_PROFILE = {
  environmentPath: '/assets/hdri/cosmic-raceway-ibl.hdr',
  environmentSize: 128,
  environmentIntensity: 1.18,
  pipeline: {
    samples: 4,
    bloomThreshold: 0.78,
    bloomWeight: 0.32,
    bloomKernel: 72,
    bloomScale: 0.5,
    sharpenEdgeAmount: 0.28,
    sharpenColorAmount: 0.35,
  },
  shadows: {
    mapSize: 2048,
    bias: 0.00018,
    normalBias: 0.025,
  },
  highway: {
    width: 30,
    shoulderWidth: 4.4,
    guardrailRadius: 0.62,
    laneOffset: 4.4,
    reflectiveMetallic: 0.78,
    reflectiveRoughness: 0.23,
  },
} as const;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export function getBabylonMapLightingGrade(
  mapIndex: number,
  override?: {
    spaceExposure?: number; spaceContrast?: number;
    planetExposure?: number; planetContrast?: number;
    environmentExposure?: number; environmentContrast?: number;
    courseExposure?: number; courseContrast?: number;
    sunScale?: number; fillScale?: number; rimScale?: number;
    planetKeyScale?: number; planetFillScale?: number; planetRimScale?: number;
    cameraFov?: number;
  }
): BabylonMapLightingGrade {
  const phase = ((Math.max(1, Math.floor(mapIndex)) * 11) % 9) - 4;
  const variation = phase * 0.012;
  const environmentExposure = override?.environmentExposure ?? 1.12;
  const environmentContrast = override?.environmentContrast ?? 1.12;
  return {
    space: {
      exposure: clamp((override?.spaceExposure ?? 1.12) + variation * 0.45, 1.02, 1.24),
      contrast: clamp((override?.spaceContrast ?? 1.1) + variation * 0.15, 1.04, 1.2),
    },
    planet: {
      exposure: clamp((override?.planetExposure ?? 1.1) + variation * 0.35, 1.02, 1.23),
      contrast: clamp((override?.planetContrast ?? 1.14) + variation * 0.12, 1.06, 1.22),
    },
    station: {
      exposure: clamp(environmentExposure + 0.025 + variation * 0.35, 1.04, 1.24),
      contrast: clamp(environmentContrast + 0.035, 1.08, 1.24),
    },
    asteroid: {
      exposure: clamp(environmentExposure + 0.015 + variation * 0.35, 1.03, 1.23),
      contrast: clamp(environmentContrast + 0.055, 1.1, 1.26),
    },
    course: {
      exposure: clamp((override?.courseExposure ?? 1.17) + variation * 0.3, 1.08, 1.28),
      contrast: clamp((override?.courseContrast ?? 1.12) + 0.025, 1.08, 1.24),
    },
    aircraft: { exposure: 1.28, contrast: 1.12 },
    sunScale: override?.sunScale ?? 1.08,
    fillScale: override?.fillScale ?? 1.08,
    rimScale: override?.rimScale ?? 1.16,
    planetKeyScale: override?.planetKeyScale ?? 1.08,
    planetFillScale: override?.planetFillScale ?? 1.04,
    planetRimScale: override?.planetRimScale ?? 1.12,
    cameraFov: override?.cameraFov ?? 0.82,
  };
}
