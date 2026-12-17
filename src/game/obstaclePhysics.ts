export type ObstacleKind = 'arch' | 'pillar' | 'slit' | 'beam';
export type ObstacleMotionType = 'static' | 'oscillate_x' | 'oscillate_y' | 'fall_loop';

export interface ObstacleLogicSpec {
  id: number;
  kind: ObstacleKind;
  variant?: number; // 0..3 distinct visual & structural archetype per biome
  t: number; // normalized spline position 0..1
  offsetX: number; // lateral offset of opening (arch/slit) or center (pillar)
  offsetY: number; // vertical offset of opening (arch) or barrier center (beam/pillar)
  gapRadius: number; // safe opening radius ('arch') or half-width ('slit')
  pillarRadius: number; // solid collision radius ('pillar') or half-height ('beam')
  pillarTopY: number; // max offsetY where pillar blocks the corridor
  pillarBottomY?: number; // optional min offsetY for suspended sky obstacles (defaults to -Infinity)
  tiltAngle?: number; // roll angle (rad) in (rightVec, upVec) plane for slanted slits & diagonal skybridges
  motionType?: ObstacleMotionType;
  motionAmp?: number;
  motionSpeed?: number;
  motionPhase?: number;
  surpriseShift?: boolean; // adds non-uniform weave harmonics so obstacle motion feels spontaneous
  spinSpeed?: number;
  damageMultiplier?: number; // scales collision damage on harder maps
  lethal?: boolean; // Map 9 molten lava obstacles kill immediately on touch
  resolved: boolean;
}

export interface ObstacleEvaluation {
  outcome: 'none' | 'clean_pass' | 'near_miss' | 'hit';
  pushX: number;
  pushY: number;
  damage: number;
}

export interface FlightAgilitySpec {
  lateralSpeed: number;
  verticalSpeed: number;
  responseDamping: number;
  mouseGain: number;
  maxBankRad: number;
  maxPitchRad: number;
  barrelRollDurationSec: number;
  barrelEvadeBurst: number;
}

export interface SurpriseEventSpec {
  id: string;
  triggerT: number;
  kind: 'crosswind' | 'thermal' | 'shear' | 'turbulence';
  impulseX: number;
  impulseY: number;
  banner: string;
  tone: 'cyan' | 'gold' | 'rose';
}

export interface MapDifficultyProfile {
  mapIndex: number;
  obstacleCount: number;
  archGapRadius: number;
  slitHalfWidth: number;
  pillarRadius: number;
  beamHalfHeight: number;
  stuntOffsetXMax: number;
  stuntOffsetYMax: number;
  damageScale: number;
  turretCount: number;
  enemyFireIntervalMul: number;
  enemyBurstDamage: number;
  enemyRocketIntervalSec: number;
  enemyRocketDamage: number;
}

/**
 * Balanced 10-map progression:
 * Difficulty scales through tighter stunt maneuvers, obstacle density, dynamic motion,
 * and corridor geometry while keeping every map playable and finishable.
 */
const DIFFICULTY_PROFILES: MapDifficultyProfile[] = [
  {
    mapIndex: 1,
    obstacleCount: 10,
    archGapRadius: 18.2,
    slitHalfWidth: 16.5,
    pillarRadius: 4.8,
    beamHalfHeight: 3.0,
    stuntOffsetXMax: 12,
    stuntOffsetYMax: 5.0,
    damageScale: 0.96,
    turretCount: 3,
    enemyFireIntervalMul: 1.04,
    enemyBurstDamage: 8.2,
    enemyRocketIntervalSec: 12.2,
    enemyRocketDamage: 20,
  },
  {
    mapIndex: 2,
    obstacleCount: 11,
    archGapRadius: 17.2,
    slitHalfWidth: 15.6,
    pillarRadius: 4.9,
    beamHalfHeight: 3.1,
    stuntOffsetXMax: 14,
    stuntOffsetYMax: 5.8,
    damageScale: 1.02,
    turretCount: 3,
    enemyFireIntervalMul: 0.99,
    enemyBurstDamage: 8.8,
    enemyRocketIntervalSec: 11.4,
    enemyRocketDamage: 22,
  },
  {
    mapIndex: 3,
    obstacleCount: 12,
    archGapRadius: 16.4,
    slitHalfWidth: 14.8,
    pillarRadius: 5.0,
    beamHalfHeight: 3.2,
    stuntOffsetXMax: 15,
    stuntOffsetYMax: 6.5,
    damageScale: 1.08,
    turretCount: 4,
    enemyFireIntervalMul: 0.94,
    enemyBurstDamage: 9.5,
    enemyRocketIntervalSec: 10.6,
    enemyRocketDamage: 23,
  },
  {
    mapIndex: 4,
    obstacleCount: 13,
    archGapRadius: 15.6,
    slitHalfWidth: 14.2,
    pillarRadius: 5.1,
    beamHalfHeight: 3.3,
    stuntOffsetXMax: 16,
    stuntOffsetYMax: 7.2,
    damageScale: 1.14,
    turretCount: 4,
    enemyFireIntervalMul: 0.9,
    enemyBurstDamage: 10.2,
    enemyRocketIntervalSec: 10.0,
    enemyRocketDamage: 25,
  },
  {
    mapIndex: 5,
    obstacleCount: 14,
    archGapRadius: 15.0,
    slitHalfWidth: 13.6,
    pillarRadius: 5.2,
    beamHalfHeight: 3.4,
    stuntOffsetXMax: 17,
    stuntOffsetYMax: 7.8,
    damageScale: 1.2,
    turretCount: 4,
    enemyFireIntervalMul: 0.86,
    enemyBurstDamage: 11.0,
    enemyRocketIntervalSec: 9.4,
    enemyRocketDamage: 26,
  },
  {
    mapIndex: 6,
    obstacleCount: 15,
    archGapRadius: 14.4,
    slitHalfWidth: 13.2,
    pillarRadius: 5.3,
    beamHalfHeight: 3.5,
    stuntOffsetXMax: 18,
    stuntOffsetYMax: 8.2,
    damageScale: 1.26,
    turretCount: 4,
    enemyFireIntervalMul: 0.82,
    enemyBurstDamage: 11.8,
    enemyRocketIntervalSec: 8.9,
    enemyRocketDamage: 28,
  },
  {
    mapIndex: 7,
    obstacleCount: 16,
    archGapRadius: 13.8,
    slitHalfWidth: 12.6,
    pillarRadius: 5.4,
    beamHalfHeight: 3.6,
    stuntOffsetXMax: 18,
    stuntOffsetYMax: 8.6,
    damageScale: 1.34,
    turretCount: 5,
    enemyFireIntervalMul: 0.78,
    enemyBurstDamage: 12.6,
    enemyRocketIntervalSec: 8.4,
    enemyRocketDamage: 29,
  },
  {
    mapIndex: 8,
    obstacleCount: 17,
    archGapRadius: 13.4,
    slitHalfWidth: 12.2,
    pillarRadius: 5.5,
    beamHalfHeight: 3.6,
    stuntOffsetXMax: 19,
    stuntOffsetYMax: 9.0,
    damageScale: 1.42,
    turretCount: 5,
    enemyFireIntervalMul: 0.75,
    enemyBurstDamage: 13.4,
    enemyRocketIntervalSec: 7.9,
    enemyRocketDamage: 31,
  },
  {
    mapIndex: 9,
    obstacleCount: 18,
    archGapRadius: 13.0,
    slitHalfWidth: 11.8,
    pillarRadius: 5.6,
    beamHalfHeight: 3.7,
    stuntOffsetXMax: 19,
    stuntOffsetYMax: 9.5,
    damageScale: 1.5,
    turretCount: 5,
    enemyFireIntervalMul: 0.71,
    enemyBurstDamage: 14.2,
    enemyRocketIntervalSec: 7.4,
    enemyRocketDamage: 33,
  },
  {
    mapIndex: 10,
    obstacleCount: 19,
    archGapRadius: 12.6,
    slitHalfWidth: 11.4,
    pillarRadius: 5.8,
    beamHalfHeight: 3.8,
    stuntOffsetXMax: 20,
    stuntOffsetYMax: 9.8,
    damageScale: 1.58,
    turretCount: 5,
    enemyFireIntervalMul: 0.68,
    enemyBurstDamage: 15.2,
    enemyRocketIntervalSec: 6.9,
    enemyRocketDamage: 35,
  },
];

export function getMapDifficultyProfile(mapIndex: number): MapDifficultyProfile {
  const clamped = Math.max(1, Math.min(DIFFICULTY_PROFILES.length, Math.round(mapIndex)));
  return DIFFICULTY_PROFILES[clamped - 1];
}

/**
 * Scales responsiveness, lateral/vertical turn velocity, and snap damping:
 * Free starter planes (Tiers 1-2) handle steadily, while ad-unlocked & flagship jets (Tiers 3-10)
 * deliver razor-sharp, tireless maneuverability from start to finish.
 */
export function computeFlightAgility(planeIndex: number, handling: number): FlightAgilitySpec {
  const clampedTier = Math.max(1, Math.min(10, planeIndex));
  const tierNorm = (clampedTier - 1) / 9;
  const handNorm = Math.max(0, Math.min(1, (handling - 70) / 30));
  const paidBonus = clampedTier >= 3 ? 1 : 0;

  const lateralSpeed = Number((64 + paidBonus * 18 + tierNorm * 46 + handNorm * 14).toFixed(2));
  const verticalSpeed = Number((52 + paidBonus * 13 + tierNorm * 38 + handNorm * 12).toFixed(2));
  const responseDamping = Number((12.0 + paidBonus * 3.4 + tierNorm * 7.5 + handNorm * 2.6).toFixed(2));
  const mouseGain = Number((6.4 + paidBonus * 1.9 + tierNorm * 3.1 + handNorm * 1.0).toFixed(2));
  const maxBankRad = Number((0.94 + tierNorm * 0.28).toFixed(2));
  const maxPitchRad = Number((0.4 + tierNorm * 0.16).toFixed(2));
  const barrelRollDurationSec = Number((0.38 - tierNorm * 0.12).toFixed(2));
  const barrelEvadeBurst = Number((30 + paidBonus * 6 + tierNorm * 20).toFixed(1));

  return {
    lateralSpeed,
    verticalSpeed,
    responseDamping,
    mouseGain,
    maxBankRad,
    maxPitchRad,
    barrelRollDurationSec,
    barrelEvadeBurst,
  };
}

/**
 * Evaluates live animated lateral/vertical offset of dynamic aerial obstacles
 * (swaying gondolas, hovering patrol drones, shifting laser gates, floating thermal rings).
 */
export function getDynamicObstacleOffsets(
  obs: ObstacleLogicSpec,
  elapsedSec: number
): { offsetX: number; offsetY: number } {
  const amp = obs.motionAmp ?? 0;
  if (!obs.motionType || obs.motionType === 'static' || amp === 0) {
    return { offsetX: obs.offsetX, offsetY: obs.offsetY };
  }
  const spd = obs.motionSpeed ?? 1.4;
  const ph = obs.motionPhase ?? 0;
  if (obs.motionType === 'fall_loop') {
    const cycle = (((elapsedSec * spd + ph) % 1) + 1) % 1;
    const dropY = amp * (0.75 - cycle * 1.55);
    return { offsetX: obs.offsetX, offsetY: obs.offsetY + dropY };
  }
  const baseSin = Math.sin(elapsedSec * spd + ph);
  const wave = obs.surpriseShift
    ? (baseSin * 0.72 + Math.sin(elapsedSec * spd * 2.35 + ph * 1.7) * 0.36)
    : baseSin;
  const delta = Math.max(-1.05, Math.min(1.05, wave)) * amp;
  if (obs.motionType === 'oscillate_x') {
    return { offsetX: obs.offsetX + delta, offsetY: obs.offsetY };
  }
  return { offsetX: obs.offsetX, offsetY: obs.offsetY + delta };
}

/**
 * Deterministic unexpected mid-flight weather/turbulence moments so races stay alive and test pilot reflexes.
 */
export function getTrackSurpriseEvents(
  mapIndex: number,
  lang: 'ru' | 'en' = 'ru'
): SurpriseEventSpec[] {
  if (mapIndex <= 1) return [];
  const scale = 1 + (mapIndex - 2) * 0.08;
  const dir = mapIndex % 2 === 0 ? 1 : -1;
  const en = lang === 'en';

  if (mapIndex === 2) {
    return [
      {
        id: 'wind_1',
        triggerT: 0.48,
        kind: 'crosswind',
        impulseX: dir * 24,
        impulseY: 4,
        banner: en
          ? 'CROSSWIND GUST! HOLD STEADY'
          : 'БОКОВОЙ ПОРЫВ ВЕТРА! ВЫРАВНИВАЙТЕ КУРС',
        tone: 'cyan',
      },
    ];
  }

  if (mapIndex === 9) {
    return [
      {
        id: 'thermal_1',
        triggerT: 0.34,
        kind: 'thermal',
        impulseX: dir * 22,
        impulseY: 20,
        banner: en ? 'THERMAL UPDRAFT BELOW!' : 'ТЕРМИЧЕСКИЙ ВЫБРОС СНИЗУ!',
        tone: 'rose',
      },
      {
        id: 'shear_2',
        triggerT: 0.69,
        kind: 'shear',
        impulseX: -dir * 34,
        impulseY: -10,
        banner: en ? 'FIRE VORTEX! COUNTER-STEER!' : 'ОГНЕННЫЙ ВИХРЬ! КОНТРМАНЁВР!',
        tone: 'rose',
      },
    ];
  }

  if (mapIndex === 3) {
    return [
      {
        id: 'alpine_storm_1',
        triggerT: 0.34,
        kind: 'crosswind',
        impulseX: dir * 27,
        impulseY: -7,
        banner: en ? 'ALPINE STORM! STRONG CROSSWIND' : 'ГОРНЫЙ ШТОРМ! СИЛЬНЫЙ ПОРЫВ ВЕТРА',
        tone: 'cyan',
      },
      {
        id: 'alpine_storm_2',
        triggerT: 0.68,
        kind: 'shear',
        impulseX: -dir * 29,
        impulseY: 8,
        banner: en ? 'PASS TURBULENCE! HOLD COURSE' : 'НЕПОГОДА НА ПЕРЕВАЛЕ! УДЕРЖИТЕ КУРС',
        tone: 'gold',
      },
    ];
  }

  if (mapIndex === 6) {
    return [
      {
        id: 'sandstorm_1',
        triggerT: 0.35,
        kind: 'crosswind',
        impulseX: dir * 17,
        impulseY: 4,
        banner: en ? 'DESERT CROSSWIND! STEADY COURSE' : 'ПУСТЫННЫЙ ПОРЫВ! ДЕРЖИТЕ КУРС',
        tone: 'gold',
      },
      {
        id: 'sandstorm_2',
        triggerT: 0.7,
        kind: 'shear',
        impulseX: -dir * 19,
        impulseY: -5,
        banner: en ? 'THERMAL SHEAR OVER DUNES!' : 'ТЕРМИЧЕСКИЙ СДВИГ НАД ДЮНАМИ!',
        tone: 'cyan',
      },
    ];
  }

  if (mapIndex === 8) {
    return [
      {
        id: 'squall_1',
        triggerT: 0.21,
        kind: 'turbulence',
        impulseX: dir * 24 * scale,
        impulseY: -8,
        banner: en ? 'SEA SQUALL ABOVE WAVES!' : 'ШТОРМОВОЙ ШКВАЛ НАД МОРЕМ!',
        tone: 'cyan',
      },
      {
        id: 'squall_2',
        triggerT: 0.78,
        kind: 'crosswind',
        impulseX: -dir * 30 * scale,
        impulseY: 8 * scale,
        banner: en ? 'STORM SHEAR ON SURFACING!' : 'ШТОРМОВОЙ СДВИГ НА ВЫХОДЕ!',
        tone: 'gold',
      },
    ];
  }

  if (mapIndex === 4 || mapIndex === 10) {
    return [
      {
        id: 'turbulence_1',
        triggerT: 0.32,
        kind: 'turbulence',
        impulseX: dir * 26 * scale,
        impulseY: -10 * scale,
        banner: en ? 'AIR POCKET! STEADY STICK' : 'ВОЗДУШНАЯ ЯМА! ДЕРЖИТЕ ШТУРВАЛ',
        tone: 'cyan',
      },
      {
        id: 'crosswind_2',
        triggerT: 0.68,
        kind: 'crosswind',
        impulseX: -dir * 30 * scale,
        impulseY: 8 * scale,
        banner: en ? 'SUDDEN JETSTREAM GUST!' : 'РЕЗКИЙ ПОРЫВ ПОТОКА!',
        tone: 'gold',
      },
    ];
  }

  return [
    {
      id: 'wind_1',
      triggerT: 0.35,
      kind: 'crosswind',
      impulseX: dir * 25 * scale,
      impulseY: 6,
      banner: en ? 'SUDDEN WIND GUST!' : 'НЕОЖИДАННЫЙ ПОРЫВ ВЕТРА!',
      tone: 'cyan',
    },
    {
      id: 'shear_2',
      triggerT: 0.7,
      kind: 'shear',
      impulseX: -dir * 27 * scale,
      impulseY: -7,
      banner: en ? 'TURBULENT WIND SHEAR!' : 'ТУРБУЛЕНТНЫЙ СДВИГ!',
      tone: 'gold',
    },
  ];
}

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

/**
 * Pure forward-weapon constraint for enemy aircraft:
 * Fighter jets can ONLY shoot or launch missiles at a player who is AHEAD of them along the track
 * and inside their forward weapon cone — NEVER backwards!
 */
export function canEnemyFireForward(
  shooterT: number,
  targetT: number,
  shooterPos: Vec3Like,
  shooterForward: Vec3Like,
  targetPos: Vec3Like,
  minDist = 28,
  maxDist = 280
): boolean {
  if (targetT <= shooterT + 0.0035) {
    return false;
  }
  const dx = targetPos.x - shooterPos.x;
  const dy = targetPos.y - shooterPos.y;
  const dz = targetPos.z - shooterPos.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist < minDist || dist > maxDist) {
    return false;
  }
  const fwdLen = Math.hypot(shooterForward.x, shooterForward.y, shooterForward.z) || 1;
  const dot = (dx * shooterForward.x + dy * shooterForward.y + dz * shooterForward.z) / (dist * fwdLen);
  return dot >= 0.62;
}

/**
 * Pure deterministic collision & fly-through evaluation for sky portals, floating drones/turbines, twin slits, and skybridges.
 * Decoupled from Three.js so unit tests verify safe clearance, dynamic oscillation, hit detection, and fly-through rewards.
 */
export function evaluateObstacleInteraction(
  playerT: number,
  prevPlayerT: number,
  playerOffX: number,
  playerOffY: number,
  obs: ObstacleLogicSpec,
  elapsedSec = 0
): ObstacleEvaluation {
  if (obs.resolved) {
    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }

  const crossed =
    (prevPlayerT <= obs.t && playerT >= obs.t) || Math.abs(playerT - obs.t) <= 0.0042;
  if (!crossed) {
    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }

  const dmgScale = obs.damageMultiplier ?? 1;
  const dyn = getDynamicObstacleOffsets(obs, elapsedSec);

  if (obs.kind === 'arch') {
    const dx = playerOffX - dyn.offsetX;
    const dy = playerOffY - dyn.offsetY;
    const dist = Math.hypot(dx, dy);

    if (dist <= obs.gapRadius) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
      };
    }

    const safeLen = Math.max(0.001, dist);
    return {
      outcome: 'hit',
      pushX: (-dx / safeLen) * 14,
      pushY: (-dy / safeLen) * 8,
      damage: obs.lethal ? 999 : Math.round(24 * dmgScale),
    };
  }

  if (obs.kind === 'slit') {
    const dx = playerOffX - dyn.offsetX;
    const dy = playerOffY - dyn.offsetY;
    const tilt = obs.tiltAngle ?? 0;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const rx = tilt !== 0 ? dx * cosT + dy * sinT : dx;
    const absX = Math.abs(rx);
    if (absX <= obs.gapRadius) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
      };
    }
    const localPushX = (rx >= 0 ? -1 : 1) * 16;
    const localPushY = 3;
    return {
      outcome: 'hit',
      pushX: tilt !== 0 ? localPushX * cosT - localPushY * sinT : localPushX,
      pushY: tilt !== 0 ? localPushX * sinT + localPushY * cosT : localPushY,
      damage: obs.lethal ? 999 : Math.round(26 * dmgScale),
    };
  }

  if (obs.kind === 'beam') {
    const dx = playerOffX - dyn.offsetX;
    const dy = playerOffY - dyn.offsetY;
    const tilt = obs.tiltAngle ?? 0;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const ry = tilt !== 0 ? -dx * sinT + dy * cosT : dy;
    const absY = Math.abs(ry);
    if (absY <= obs.pillarRadius) {
      const localPushY = (ry >= 0 ? 1 : -1) * 12;
      return {
        outcome: 'hit',
        pushX: tilt !== 0 ? -localPushY * sinT : 0,
        pushY: tilt !== 0 ? localPushY * cosT : localPushY,
        damage: obs.lethal ? 999 : Math.round(25 * dmgScale),
      };
    }
    if (absY <= obs.pillarRadius + 5.5) {
      return {
        outcome: 'near_miss',
        pushX: 0,
        pushY: 0,
        damage: 0,
      };
    }
    return {
      outcome: 'clean_pass',
      pushX: 0,
      pushY: 0,
      damage: 0,
    };
  }

  // 'pillar': falling rock boulder, timber bundle, cyber patrol drone, sea mine, or lava spire
  const dx = playerOffX - dyn.offsetX;
  const absX = Math.abs(dx);
  const shiftY = obs.motionType === 'oscillate_y' || obs.motionType === 'fall_loop';
  const bottomLimit = obs.pillarBottomY ?? -Infinity;
  const topLimit = shiftY ? obs.pillarTopY + (dyn.offsetY - obs.offsetY) : obs.pillarTopY;
  const effBottom =
    shiftY && Number.isFinite(bottomLimit) ? bottomLimit + (dyn.offsetY - obs.offsetY) : bottomLimit;
  const insideVertical = playerOffY >= effBottom && playerOffY <= topLimit;

  if (insideVertical && absX < obs.pillarRadius) {
    const pushDir = dx >= 0 ? 1 : -1;
    return {
      outcome: 'hit',
      pushX: pushDir * 18,
      pushY: 5,
      damage: obs.lethal ? 999 : Math.round(26 * dmgScale),
    };
  }

  if (insideVertical && absX < obs.pillarRadius + 7.5) {
    return {
      outcome: 'near_miss',
      pushX: 0,
      pushY: 0,
      damage: 0,
    };
  }

  return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
}

export interface BoostCombatDefense {
  damageMultiplier: number;
  enemyMissileSpeedUnits: number;
  enemyMissileTurnRate: number;
  enemyMissileHitDistSq: number;
  enemyBoltHitDistSq: number;
}

/**
 * Balanced combat threat:
 * Active maneuvering and afterburner boost weaken enemy tracking and tighten hitboxes
 * across all planes so evasive piloting avoids hits, while straight passive flight takes full fire.
 */
export function getBoostCombatDefense(
  isBoosting: boolean,
  playerSpeedKmh: number,
  isManeuvering = false
): BoostCombatDefense {
  const playerWorldSpeed = Math.max(120, playerSpeedKmh * 0.32);
  if (isBoosting) {
    return {
      damageMultiplier: 1.0,
      enemyMissileSpeedUnits: Math.max(285, playerWorldSpeed * 1.02),
      enemyMissileTurnRate: isManeuvering ? 1.65 : 2.4,
      enemyMissileHitDistSq: isManeuvering ? 50 : 58,
      enemyBoltHitDistSq: isManeuvering ? 28 : 44,
    };
  }
  return {
    damageMultiplier: 1.0,
    enemyMissileSpeedUnits: Math.max(345, playerWorldSpeed + 125),
    enemyMissileTurnRate: isManeuvering ? 3.85 : 5.0,
    enemyMissileHitDistSq: isManeuvering ? 64 : 72,
    enemyBoltHitDistSq: isManeuvering ? 44 : 60,
  };
}

export function computeRivalRankRatios(
  planeIndex: number,
  mapIndex: number
): [number, number, number, number, number] {
  const pIdx = Math.max(1, Math.min(10, planeIndex));
  const mIdx = Math.max(1, Math.min(10, mapIndex));
  const mapDiff = mIdx - pIdx;
  const mismatch = Math.max(-0.025, Math.min(0.045, mapDiff * 0.01));

  if (pIdx <= 2) {
    return [
      Number((1.054 + mismatch).toFixed(4)),
      Number((1.028 + mismatch * 0.85).toFixed(4)),
      Number((0.996 + mismatch * 0.7).toFixed(4)),
      Number((0.958 + mismatch * 0.5).toFixed(4)),
      Number((0.918 + mismatch * 0.35).toFixed(4)),
    ];
  }
  if (pIdx <= 5) {
    return [
      Number((1.028 + mismatch).toFixed(4)),
      Number((1.004 + mismatch * 0.85).toFixed(4)),
      Number((0.976 + mismatch * 0.7).toFixed(4)),
      Number((0.94 + mismatch * 0.5).toFixed(4)),
      Number((0.904 + mismatch * 0.35).toFixed(4)),
    ];
  }
  return [
    Number((1.004 + mismatch).toFixed(4)),
    Number((0.982 + mismatch * 0.85).toFixed(4)),
    Number((0.948 + mismatch * 0.7).toFixed(4)),
    Number((0.914 + mismatch * 0.5).toFixed(4)),
    Number((0.88 + mismatch * 0.35).toFixed(4)),
  ];
}

export interface CombatPressureSpec {
  boltSpeed: number;
  aimSpread: number;
  burstCount: number;
  turretCooldownMul: number;
  rivalCooldownMul: number;
  globalFireGapSec: number;
  rocketCooldownMul: number;
  tierDamageMul: number;
  expectedRawDamageRange: [number, number];
}

export function computeCombatIntensityProfile(
  planeIndex: number,
  mapIndex: number
): CombatPressureSpec {
  const p = getMapDifficultyProfile(mapIndex);
  const pIdx = Math.max(1, Math.min(10, planeIndex));
  const isStarter1 = pIdx === 1;
  const isStarter2 = pIdx === 2;

  // Starter prop planes (1-2) lack missiles & high speed: ease enemy fire rate and spread
  // so skilled pilots can reach the finish line (still losing armor to motivate upgrading),
  // while Planes 3..10 preserve their exact combat pressure.
  const turretCooldownMul = Number(
    (isStarter1 ? 1.35 : isStarter2 ? 1.22 : 1 / (1 + (pIdx - 1) * 0.048)).toFixed(3)
  );
  const rivalCooldownMul = Number(
    (isStarter1 ? 1.38 : isStarter2 ? 1.24 : 1 / (1 + (pIdx - 1) * 0.042)).toFixed(3)
  );
  const rocketCooldownMul = Number(
    (isStarter1 ? 1.48 : isStarter2 ? 1.3 : 1 / (1 + (pIdx - 1) * 0.036)).toFixed(3)
  );
  const tierDamageMul = Number(
    (isStarter1 ? 0.72 : isStarter2 ? 0.8 : 1 + (pIdx - 1) * 0.042).toFixed(3)
  );
  const starterSpreadBonus = isStarter1 ? 1.4 : isStarter2 ? 0.9 : 0;
  const aimSpread = Number(
    Math.max(3.6, 6.8 + starterSpreadBonus - mapIndex * 0.24 - (pIdx - 1) * 0.1).toFixed(2)
  );
  const burstCount = mapIndex >= 7 ? 2 : 1;
  const boltSpeed = 415 + Math.min(55, mapIndex * 4 + Math.round(pIdx * 1.5));
  const starterGapBonus = isStarter1 ? 0.4 : isStarter2 ? 0.24 : 0;
  const globalFireGapSec = Number(
    Math.max(0.95, 1.48 + starterGapBonus - mapIndex * 0.045).toFixed(2)
  );

  // Full-race attrition:
  // - Planes 6..10 deplete base armor around halfway (~45-55%) and finish near critical HP only with maneuvers + boost.
  // - Planes 3..5 survive with sharp dodging/upgrades.
  // - Planes 1..2 can realistically finish early tracks with broken armor & low HP when dodging well,
  //   while passive flight on tougher tracks (Map 3+) still gets shot down.
  const passiveScale = isStarter1
    ? 0.88
    : isStarter2
    ? 0.92
    : 0.94 + (pIdx - 1) * 0.044;
  const baseRaceThreat = 13.6 * p.enemyBurstDamage + 2.6 * p.enemyRocketDamage;
  const maxRaw = Math.round(baseRaceThreat * passiveScale);
  const minRaw = Math.round(maxRaw * (pIdx <= 2 ? 0.56 : 0.6));

  return {
    boltSpeed,
    aimSpread,
    burstCount,
    turretCooldownMul,
    rivalCooldownMul,
    globalFireGapSec,
    rocketCooldownMul,
    tierDamageMul,
    expectedRawDamageRange: [minRaw, maxRaw],
  };
}

export interface RivalPaceInput {
  rivalBaseSpeedKmh: number;
  rivalT: number;
  playerT: number;
  playerSpeedKmh: number;
  playerTopSpeedKmh: number;
  playerBoostSpeedKmh: number;
  playerBoosting: boolean;
  rivalBoosting: boolean;
  aggression: number;
  rankIndex?: number; // 0 = Ace Leader, 1 = Hunter, 2 = Midpack, 3-4 = Backmarkers
}

/**
 * Tiered skill-rewarding AI race controller:
 * - Respects each rival's rank pace so backmarkers stay behind when you fly cleanly without boost spam.
 * - Top aces (Ranks 0..1) stay fast enough to challenge P1/P2, pressuring your tail on surges.
 * - Player boost gives a decisive overtake window; rival boosts create dynamic back-and-forth battles.
 */
export function computeRivalTargetSpeedKmh(input: RivalPaceInput): number {
  const {
    rivalBaseSpeedKmh,
    rivalT,
    playerT,
    playerSpeedKmh,
    playerTopSpeedKmh,
    playerBoostSpeedKmh,
    playerBoosting,
    rivalBoosting,
    aggression,
    rankIndex = 0,
  } = input;

  const leadT = rivalT - playerT;
  const aggr = Math.max(0.3, Math.min(0.95, aggression));
  const isTopAce = rankIndex <= 1;
  const packAnchorSpeed = rivalBaseSpeedKmh;

  // Far ahead of player: keep top aces within thrilling chase distance while still punishing slow runs
  if (leadT > 0.028) {
    const pullFactor = isTopAce ? 0.96 : 0.92;
    return Math.round(Math.min(packAnchorSpeed * pullFactor, playerTopSpeedKmh * (isTopAce ? 1.03 : 0.98)));
  }

  // Far behind player: only top aces (Striker/Mirage class) slipstream hard onto your tail; backmarkers stay earned behind you!
  if (leadT < -0.012) {
    if (!isTopAce) {
      const catchupCap = playerTopSpeedKmh * 0.97;
      const farBehindNudge = leadT < -0.055 ? 1.08 : 1.0;
      return Math.round(Math.min(catchupCap, packAnchorSpeed * farBehindNudge));
    }
    const chaseRef = Math.max(playerSpeedKmh, playerTopSpeedKmh);
    const boostCap = playerBoostSpeedKmh * (playerBoosting ? 0.95 : 1.06);
    const draftSpeed = chaseRef * (rivalBoosting ? 1.18 : 1.08);
    return Math.round(Math.min(boostCap, Math.max(packAnchorSpeed * 1.08, draftSpeed)));
  }

  // Dogfight zone (-0.012 .. +0.028): tactical boosts let player pass cleanly!
  if (playerBoosting) {
    const holdRatio = rivalBoosting ? 0.92 : isTopAce ? 0.88 : 0.83;
    return Math.round(Math.min(playerBoostSpeedKmh * holdRatio, packAnchorSpeed * 1.12));
  }

  if (rivalBoosting) {
    const surgeFactor = rankIndex === 0 ? 1.13 + aggr * 0.06 : rankIndex === 1 ? 1.1 + aggr * 0.04 : 1.06;
    const surgeSpeed = Math.max(
      packAnchorSpeed * (isTopAce ? 1.12 : 1.06),
      playerTopSpeedKmh * (rankIndex === 0 ? 1.08 + aggr * 0.05 : 0.98)
    );
    return Math.round(Math.min(playerBoostSpeedKmh * 0.99, Math.max(packAnchorSpeed * surgeFactor, surgeSpeed)));
  }

  const elasticDelta = isTopAce ? Math.max(-18, Math.min(28, -leadT * 420)) : 0;
  return Math.round(packAnchorSpeed + elasticDelta);
}

/**
 * Picks 5 strictly unique rival aircraft indices (0-based into PLANES), excluding the player's
 * own plane index so every race displays 6 distinct silhouettes and liveries ordered from
 * Ace Leader (rank 0) down to Backmarker (rank 4).
 */
export function selectDistinctRivalModelIndices(
  planeIndex: number,
  mapIndex: number,
  totalPlanes = 10
): [number, number, number, number, number] {
  const count = Math.max(6, Math.round(totalPlanes));
  const playerIdx0 = Math.max(0, Math.min(count - 1, Math.round(planeIndex) - 1));
  const anchorTier0 = Math.max(0, Math.min(count - 1, Math.round(Math.max(mapIndex, planeIndex)) - 1));

  const picked: number[] = [];
  const offsets = [2, 1, 0, -1, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8, 9, -9];
  for (const d of offsets) {
    const cand = anchorTier0 + d;
    if (cand >= 0 && cand < count && cand !== playerIdx0 && !picked.includes(cand)) {
      picked.push(cand);
      if (picked.length === 5) break;
    }
  }
  for (let fallback = count - 1; fallback >= 0 && picked.length < 5; fallback--) {
    if (fallback !== playerIdx0 && !picked.includes(fallback)) {
      picked.push(fallback);
    }
  }

  picked.sort((a, b) => b - a);
  return [picked[0], picked[1], picked[2], picked[3], picked[4]];
}
