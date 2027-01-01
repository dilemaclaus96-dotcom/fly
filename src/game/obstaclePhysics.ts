export type ObstacleKind =
  | 'pillar'
  | 'slit'
  | 'beam'
  | 'chevron_gate'
  | 'drone_wave'
  | 'laser_beacons'
  | 'thermal_vortex'
  | 'convoy_skim'
  | 'blocked_climb_ridge'
  | 'tunnel_shortcut_missile'
  | 'roller_crest_hills'
  | 'razor_canyon_slot'
  | 'aurora_shear_weave'
  | 'obsidian_reef_slalom'
  | 'pagoda_lantern_switchback'
  | 'fortress_shield_sweep'
  | 'mycelial_root_weave'
  | 'citadel_fan_blades'
  | 'habitat_spoke_weave'
  | 'nova_wreckage_drift'
  | 'bazaar_terrace_shear'
  | 'event_horizon_shards'
  | 'chronos_gear_planes'
  | 'phantom_beacon_lattice'
  | 'closing_blast_doors'
  | 'bridge_underpass_skim'
  | 'aa_flak_curtain'
  | 'jetstream_slingshot'
  | 'wall_boost_bank';
export type ObstacleMotionType = 'static' | 'oscillate_x' | 'oscillate_y' | 'fall_loop';

export interface ObstacleLogicSpec {
  id: number;
  kind: ObstacleKind;
  variant?: number; // 0..3 distinct visual & structural archetype per biome
  t: number; // normalized spline position 0..1
  offsetX: number; // lateral offset of a safe lane or obstacle center
  offsetY: number; // vertical offset of a safe lane or obstacle center
  gapRadius: number; // safe radius or half-width of the route corridor
  pillarRadius: number; // solid collision radius ('pillar'/'drone_wave'), half-height ('beam'/'laser_beacons'), or skim height ('convoy_skim')
  pillarTopY: number; // max offsetY where pillar blocks the corridor
  pillarBottomY?: number; // optional min offsetY for suspended sky obstacles (defaults to -Infinity)
  tiltAngle?: number; // roll angle (rad) in (rightVec, upVec) plane for slanted slits, chevrons & laser corridors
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

export type EncounterRewardKind =
  | 'chevron'
  | 'laser'
  | 'thermal'
  | 'convoy_skim'
  | 'drone_dodge'
  | 'climb_ridge'
  | 'tunnel_missile'
  | 'roller_crest'
  | 'razor_slot'
  | 'blast_doors'
  | 'underpass_skim'
  | 'flak_dodge'
  | 'jetstream'
  | 'aurora_weave'
  | 'reef_slalom'
  | 'lantern_switchback'
  | 'fortress_shield'
  | 'root_weave'
  | 'citadel_fan'
  | 'habitat_spokes'
  | 'nova_wreckage'
  | 'bazaar_terraces'
  | 'horizon_shards'
  | 'chronos_gears'
  | 'phantom_beacons'
  | 'wall_boost'
  | 'knife_edge';

export interface ObstacleEvaluation {
  outcome: 'none' | 'clean_pass' | 'near_miss' | 'hit';
  pushX: number;
  pushY: number;
  damage: number;
  rewardKind?: EncounterRewardKind;
  nitroBonus?: number;
  speedImpulseKmh?: number;
  liftVelY?: number;
  flysBonus?: number;
  missileBonus?: number;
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
    obstacleCount: 9,
    archGapRadius: 18.6,
    slitHalfWidth: 16.8,
    pillarRadius: 4.7,
    beamHalfHeight: 2.9,
    stuntOffsetXMax: 12,
    stuntOffsetYMax: 5.0,
    damageScale: 0.86,
    turretCount: 3,
    enemyFireIntervalMul: 1.06,
    enemyBurstDamage: 7.3,
    enemyRocketIntervalSec: 11.4,
    enemyRocketDamage: 21,
  },
  {
    mapIndex: 2,
    obstacleCount: 10,
    archGapRadius: 17.8,
    slitHalfWidth: 16.0,
    pillarRadius: 4.8,
    beamHalfHeight: 3.0,
    stuntOffsetXMax: 13.5,
    stuntOffsetYMax: 5.6,
    damageScale: 0.93,
    turretCount: 3,
    enemyFireIntervalMul: 1.0,
    enemyBurstDamage: 8.3,
    enemyRocketIntervalSec: 10.6,
    enemyRocketDamage: 23,
  },
  {
    mapIndex: 3,
    obstacleCount: 11,
    archGapRadius: 17.0,
    slitHalfWidth: 15.2,
    pillarRadius: 4.9,
    beamHalfHeight: 3.1,
    stuntOffsetXMax: 14.5,
    stuntOffsetYMax: 6.2,
    damageScale: 1.0,
    turretCount: 3,
    enemyFireIntervalMul: 0.94,
    enemyBurstDamage: 9.4,
    enemyRocketIntervalSec: 9.8,
    enemyRocketDamage: 25,
  },
  {
    mapIndex: 4,
    obstacleCount: 12,
    archGapRadius: 16.3,
    slitHalfWidth: 14.6,
    pillarRadius: 5.0,
    beamHalfHeight: 3.2,
    stuntOffsetXMax: 15.5,
    stuntOffsetYMax: 6.8,
    damageScale: 1.06,
    turretCount: 4,
    enemyFireIntervalMul: 0.94,
    enemyBurstDamage: 9.0,
    enemyRocketIntervalSec: 9.5,
    enemyRocketDamage: 25.2,
  },
  {
    mapIndex: 5,
    obstacleCount: 13,
    archGapRadius: 15.6,
    slitHalfWidth: 14.0,
    pillarRadius: 5.1,
    beamHalfHeight: 3.3,
    stuntOffsetXMax: 16.5,
    stuntOffsetYMax: 7.3,
    damageScale: 1.12,
    turretCount: 4,
    enemyFireIntervalMul: 0.91,
    enemyBurstDamage: 9.3,
    enemyRocketIntervalSec: 9.2,
    enemyRocketDamage: 26.0,
  },
  {
    mapIndex: 6,
    obstacleCount: 14,
    archGapRadius: 15.0,
    slitHalfWidth: 13.5,
    pillarRadius: 5.2,
    beamHalfHeight: 3.4,
    stuntOffsetXMax: 17.5,
    stuntOffsetYMax: 7.8,
    damageScale: 1.2,
    turretCount: 5,
    enemyFireIntervalMul: 0.87,
    enemyBurstDamage: 9.9,
    enemyRocketIntervalSec: 8.6,
    enemyRocketDamage: 27.2,
  },
  {
    mapIndex: 7,
    obstacleCount: 15,
    archGapRadius: 14.5,
    slitHalfWidth: 13.0,
    pillarRadius: 5.3,
    beamHalfHeight: 3.5,
    stuntOffsetXMax: 18,
    stuntOffsetYMax: 8.2,
    damageScale: 1.26,
    turretCount: 5,
    enemyFireIntervalMul: 0.85,
    enemyBurstDamage: 10.2,
    enemyRocketIntervalSec: 8.3,
    enemyRocketDamage: 28.0,
  },
  {
    mapIndex: 8,
    obstacleCount: 16,
    archGapRadius: 14.0,
    slitHalfWidth: 12.6,
    pillarRadius: 5.4,
    beamHalfHeight: 3.6,
    stuntOffsetXMax: 18.5,
    stuntOffsetYMax: 8.6,
    damageScale: 1.32,
    turretCount: 6,
    enemyFireIntervalMul: 0.76,
    enemyBurstDamage: 13.2,
    enemyRocketIntervalSec: 7.2,
    enemyRocketDamage: 34.5,
  },
  {
    mapIndex: 9,
    obstacleCount: 17,
    archGapRadius: 13.6,
    slitHalfWidth: 12.2,
    pillarRadius: 5.5,
    beamHalfHeight: 3.6,
    stuntOffsetXMax: 19,
    stuntOffsetYMax: 9.0,
    damageScale: 1.38,
    turretCount: 6,
    enemyFireIntervalMul: 0.73,
    enemyBurstDamage: 12.4,
    enemyRocketIntervalSec: 6.8,
    enemyRocketDamage: 36,
  },
  {
    mapIndex: 10,
    obstacleCount: 18,
    archGapRadius: 13.2,
    slitHalfWidth: 11.8,
    pillarRadius: 5.6,
    beamHalfHeight: 3.7,
    stuntOffsetXMax: 19.5,
    stuntOffsetYMax: 9.4,
    damageScale: 1.44,
    turretCount: 7,
    enemyFireIntervalMul: 0.7,
    enemyBurstDamage: 12.5,
    enemyRocketIntervalSec: 6.5,
    enemyRocketDamage: 36.5,
  },
];

export function getMapDifficultyProfile(mapIndex: number): MapDifficultyProfile {
  const clamped = Math.max(1, Math.min(DIFFICULTY_PROFILES.length, Math.round(mapIndex)));
  return DIFFICULTY_PROFILES[clamped - 1];
}

/**
 * Scales aircraft response while preserving meaningful inertia:
 * higher tiers remain more capable, but control authority and snap are restrained
 * so precision flying takes commitment instead of instant direction changes.
 */
export function computeFlightAgility(planeIndex: number, handling: number): FlightAgilitySpec {
  const clampedTier = Math.max(1, Math.min(10, planeIndex));
  const tierNorm = (clampedTier - 1) / 9;
  const handNorm = Math.max(0, Math.min(1, (handling - 70) / 30));
  const paidBonus = clampedTier >= 3 ? 1 : 0;

  const lateralSpeed = Number(((64 + paidBonus * 18 + tierNorm * 46 + handNorm * 14) * 0.94).toFixed(2));
  const verticalSpeed = Number(((52 + paidBonus * 13 + tierNorm * 38 + handNorm * 12) * 0.95).toFixed(2));
  const responseDamping = Number(((12.0 + paidBonus * 3.4 + tierNorm * 7.5 + handNorm * 2.6) * 0.9).toFixed(2));
  const mouseGain = Number(((6.4 + paidBonus * 1.9 + tierNorm * 3.1 + handNorm * 1.0) * 0.9).toFixed(2));
  const maxBankRad = Number((0.91 + tierNorm * 0.25).toFixed(2));
  const maxPitchRad = Number((0.38 + tierNorm * 0.14).toFixed(2));
  const barrelRollDurationSec = Number((0.4 - tierNorm * 0.12).toFixed(2));
  const barrelEvadeBurst = Number(((30 + paidBonus * 6 + tierNorm * 20) * 0.9).toFixed(1));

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

function evaluateSignatureLane(
  obs: ObstacleLogicSpec, playerOffX: number, playerOffY: number, dmgScale: number,
  rewardKind: EncounterRewardKind, minHalfWidth: number, minHalfHeight: number,
  cleanNitro: number, cleanSpeed: number, nearNitro: number, nearSpeed: number, pushStrength: number
): ObstacleEvaluation {
  const dx = playerOffX - obs.offsetX;
  const dy = playerOffY - obs.offsetY;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  const safeHalfWidth = Math.max(minHalfWidth, obs.gapRadius);
  const verticalHalfSpan = Math.max(minHalfHeight, obs.pillarTopY);
  if (absY > verticalHalfSpan + 5.2 || absX > safeHalfWidth + 7.2) {
    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }
  if (absX <= safeHalfWidth - 1.55 && absY <= verticalHalfSpan - 1.25) {
    return { outcome: 'clean_pass', pushX: 0, pushY: 0, damage: 0, rewardKind, nitroBonus: cleanNitro, speedImpulseKmh: cleanSpeed };
  }
  if (absX <= safeHalfWidth + 1.65 && absY <= verticalHalfSpan + 1.25) {
    return { outcome: 'near_miss', pushX: 0, pushY: 0, damage: 0, rewardKind, nitroBonus: nearNitro, speedImpulseKmh: nearSpeed };
  }
  return {
    outcome: 'hit',
    pushX: (dx >= 0 ? -1 : 1) * pushStrength,
    pushY: (dy >= 0 ? -1 : 1) * Math.max(4, pushStrength * 0.34),
    damage: obs.lethal ? 999 : Math.max(10, Math.round(pushStrength * 1.05 * dmgScale)),
  };
}

export function evaluateObstacleInteraction(
  playerT: number,
  prevPlayerT: number,
  playerOffX: number,
  playerOffY: number,
  obs: ObstacleLogicSpec,
  elapsedSec = 0,
  bankRollRad = 0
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

  if (obs.kind === 'chevron_gate') {
    const dx = playerOffX - dyn.offsetX;
    const dy = playerOffY - dyn.offsetY;
    const tilt = obs.tiltAngle ?? 0;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const rx = tilt !== 0 ? dx * cosT + dy * sinT : dx;
    const ry = tilt !== 0 ? -dx * sinT + dy * cosT : dy;
    const absX = Math.abs(rx);

    if (absX <= obs.gapRadius && ry >= -obs.gapRadius * 0.88 && ry <= obs.gapRadius * 1.15) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'chevron',
        nitroBonus: 11,
        speedImpulseKmh: 20,
      };
    }

    if (absX <= obs.gapRadius + 3.4 && ry >= -obs.gapRadius - 2.4 && ry <= obs.gapRadius * 1.2) {
      return {
        outcome: 'near_miss',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'chevron',
        nitroBonus: 6,
        speedImpulseKmh: 8,
      };
    }

    if (absX > obs.gapRadius + 3.4 && absX <= obs.gapRadius + 6.4 && Math.abs(ry) <= obs.gapRadius * 0.92) {
      const localPushX = (rx >= 0 ? -1 : 1) * 12;
      return {
        outcome: 'hit',
        pushX: tilt !== 0 ? localPushX * cosT : localPushX,
        pushY: tilt !== 0 ? localPushX * sinT + 3 : 3,
        damage: obs.lethal ? 999 : Math.max(8, Math.round(14 * dmgScale)),
      };
    }

    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }

  if (obs.kind === 'laser_beacons') {
    const dx = playerOffX - dyn.offsetX;
    const dy = playerOffY - dyn.offsetY;
    const tilt = obs.tiltAngle ?? 0;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const rx = tilt !== 0 ? dx * cosT + dy * sinT : dx;
    const ry = tilt !== 0 ? -dx * sinT + dy * cosT : dy;
    const absX = Math.abs(rx);
    const halfW = obs.gapRadius;
    const halfH = Math.max(7.2, obs.pillarRadius);

    if (absX <= halfW - 1.4 && Math.abs(ry) <= halfH - 0.9) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'laser',
        nitroBonus: 10,
        speedImpulseKmh: 16,
      };
    }

    const hitPylon = absX >= halfW - 1.4 && absX <= halfW + 2.4 && ry <= halfH + 3.0;
    const hitBeam =
      absX <= halfW + 1.5 && (Math.abs(ry - halfH) <= 1.85 || Math.abs(ry + halfH) <= 1.85);
    if (hitPylon || hitBeam) {
      const localPushX = hitPylon ? (rx >= 0 ? -14 : 14) : 0;
      const localPushY = hitBeam ? (ry >= 0 ? 10 : -10) : 4;
      return {
        outcome: 'hit',
        pushX: tilt !== 0 ? localPushX * cosT - localPushY * sinT : localPushX,
        pushY: tilt !== 0 ? localPushX * sinT + localPushY * cosT : localPushY,
        damage: obs.lethal ? 999 : Math.max(10, Math.round(17 * dmgScale)),
      };
    }

    if (absX <= halfW + 2.2 && ry > halfH + 1.85 && ry <= halfH + 6.0) {
      return {
        outcome: 'near_miss',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'laser',
        nitroBonus: 7,
        speedImpulseKmh: 8,
      };
    }

    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }

  if (obs.kind === 'drone_wave') {
    const dx = playerOffX - dyn.offsetX;
    const dy = playerOffY - dyn.offsetY;
    const dist = Math.hypot(dx, dy);
    const coreR = Math.max(3.6, obs.pillarRadius);
    const nearR = Math.max(coreR + 7.5, obs.gapRadius);

    if (dist <= coreR + 0.6) {
      const safeLen = Math.max(0.001, dist);
      return {
        outcome: 'hit',
        pushX: (dx / safeLen) * 16,
        pushY: (dy / safeLen) * 10 + 3,
        damage: obs.lethal ? 999 : Math.max(10, Math.round(16 * dmgScale)),
      };
    }

    if (dist <= nearR) {
      return {
        outcome: 'near_miss',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'drone_dodge',
        nitroBonus: 9,
        speedImpulseKmh: 12,
      };
    }

    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }

  if (obs.kind === 'thermal_vortex') {
    const absX = Math.abs(playerOffX - dyn.offsetX);
    const insideV = playerOffY >= -22 && playerOffY <= 26;
    if (!insideV) {
      return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
    }
    if (absX <= obs.gapRadius) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'thermal',
        nitroBonus: 16,
        speedImpulseKmh: 24,
        liftVelY: 11,
      };
    }
    if (absX <= obs.gapRadius + 4.5) {
      return {
        outcome: 'near_miss',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'thermal',
        nitroBonus: 7,
        speedImpulseKmh: 10,
        liftVelY: 5,
      };
    }
    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }

  if (obs.kind === 'convoy_skim') {
    const absX = Math.abs(playerOffX - dyn.offsetX);
    const dy = playerOffY - dyn.offsetY;
    const skimHalfW = Math.max(12, obs.gapRadius);
    const skimHeight = Math.max(8, obs.pillarRadius);

    if (absX <= 10.5 && dy >= -4.5 && dy < 1.2) {
      return {
        outcome: 'hit',
        pushX: (playerOffX - dyn.offsetX >= 0 ? 1 : -1) * 10,
        pushY: 12,
        damage: obs.lethal ? 999 : Math.max(9, Math.round(14 * dmgScale)),
      };
    }

    if (absX <= skimHalfW && dy >= 1.2 && dy <= skimHeight) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'convoy_skim',
        nitroBonus: 18,
        speedImpulseKmh: 24,
        flysBonus: 20,
      };
    }

    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }

  if (obs.kind === 'blocked_climb_ridge') {
    const crestY = obs.gapRadius; // blocks full corridor up to crestY (e.g. +7.5..+9.5)
    if (playerOffY > crestY + 3.2) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'climb_ridge',
        nitroBonus: 14,
        speedImpulseKmh: 26,
        liftVelY: -6, // crisp crest dive momentum!
      };
    }
    if (playerOffY > crestY) {
      return {
        outcome: 'near_miss',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'climb_ridge',
        nitroBonus: 10,
        speedImpulseKmh: 16,
      };
    }
    return {
      outcome: 'hit',
      pushX: (playerOffX >= 0 ? -1 : 1) * 6,
      pushY: 16,
      damage: obs.lethal ? 999 : Math.max(11, Math.round(17 * dmgScale)),
    };
  }

  if (obs.kind === 'tunnel_shortcut_missile') {
    const dx = playerOffX - dyn.offsetX;
    const dy = playerOffY - dyn.offsetY;
    const dist = Math.hypot(dx, dy);
    const boreR = Math.max(7.2, obs.gapRadius);

    // Flying inside the carved secret shortcut tunnel awards +1 missile, +25 Flys & nitro burst!
    if (dist <= boreR) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'tunnel_missile',
        nitroBonus: 15,
        speedImpulseKmh: 26,
        flysBonus: 25,
        missileBonus: 1,
      };
    }

    // Grazing the tunnel rock/steel lip deals scaled damage and nudges back out
    if (dist <= boreR + 3.1) {
      const safeLen = Math.max(0.001, dist);
      return {
        outcome: 'hit',
        pushX: (dx / safeLen) * 14,
        pushY: (dy / safeLen) * 10 + 2,
        damage: obs.lethal ? 999 : Math.max(10, Math.round(15 * dmgScale)),
      };
    }

    // Flank barrier cliff guarding the tunnel entrance on the center/far side (fly high above pillarTopY or wide outer flank safely!)
    // Mirror the visual ridge on the opposite flank; leave the center lane open.
    const blockerSign = dyn.offsetX >= 0 ? -1 : 1;
    const blockerCenterX = blockerSign * 30;
    const blockerHalfW = 17.5;
    if (
      Math.abs(playerOffX - blockerCenterX) <= blockerHalfW &&
      playerOffY <= obs.pillarTopY
    ) {
      return {
        outcome: 'hit',
        pushX: (playerOffX >= blockerCenterX ? 1 : -1) * 15,
        pushY: 11,
        damage: obs.lethal ? 999 : Math.max(10, Math.round(16 * dmgScale)),
      };
    }

    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }

  if (obs.kind === 'roller_crest_hills') {
    const absX = Math.abs(playerOffX - dyn.offsetX);
    const waveTopY = dyn.offsetY; // terrain/bridge wave top crest
    if (absX > obs.gapRadius + 2) {
      return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
    }
    const dy = playerOffY - waveTopY;
    if (dy <= 0.4) {
      return {
        outcome: 'hit',
        pushX: (playerOffX >= dyn.offsetX ? 1 : -1) * 8,
        pushY: 15,
        damage: obs.lethal ? 999 : Math.max(10, Math.round(15 * dmgScale)),
      };
    }
    if (dy <= 9.8) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'roller_crest',
        nitroBonus: 16,
        speedImpulseKmh: 32,
        liftVelY: -7,
      };
    }
    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }

  if (obs.kind === 'razor_canyon_slot') {
    const dx = playerOffX - dyn.offsetX;
    const dy = playerOffY - dyn.offsetY;
    const tilt = obs.tiltAngle ?? 0;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);
    const rx = tilt !== 0 ? dx * cosT + dy * sinT : dx;
    const absX = Math.abs(rx);
    const halfW = obs.gapRadius;

    if (playerOffY > obs.pillarTopY) {
      return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
    }

    if (absX <= halfW - 1.0) {
      const isTilted = Math.abs(tilt) >= 0.25;
      const isBanked = Math.abs(bankRollRad) >= 0.22;
      if (isTilted && isBanked) {
        return {
          outcome: 'clean_pass',
          pushX: 0,
          pushY: 0,
          damage: 0,
          rewardKind: 'knife_edge',
          nitroBonus: 24,
          speedImpulseKmh: 40,
        };
      }
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'razor_slot',
        nitroBonus: 16,
        speedImpulseKmh: 28,
      };
    }

    if (absX <= halfW + 1.6) {
      return {
        outcome: 'near_miss',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: Math.abs(bankRollRad) >= 0.22 ? 'knife_edge' : 'razor_slot',
        nitroBonus: Math.abs(bankRollRad) >= 0.22 ? 14 : 9,
        speedImpulseKmh: Math.abs(bankRollRad) >= 0.22 ? 22 : 12,
      };
    }

    if (absX <= halfW + 15.5) {
      const localPushX = (rx >= 0 ? -1 : 1) * 16;
      const localPushY = 4;
      return {
        outcome: 'hit',
        pushX: tilt !== 0 ? localPushX * cosT - localPushY * sinT : localPushX,
        pushY: tilt !== 0 ? localPushX * sinT + localPushY * cosT : localPushY,
        damage: obs.lethal ? 999 : Math.max(10, Math.round(16 * dmgScale)),
      };
    }

    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }

  if (obs.kind === 'aurora_shear_weave') {
    const dx = playerOffX - dyn.offsetX;
    const dy = playerOffY - dyn.offsetY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const safeHalfWidth = Math.max(7.8, obs.gapRadius);
    const fieldHalfWidth = Math.max(34, obs.pillarTopY);
    const fieldHalfHeight = 18.5;

    if (absX > fieldHalfWidth || absY > fieldHalfHeight + 2) {
      return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
    }

    if (absX <= safeHalfWidth - 1.5) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'aurora_weave',
        nitroBonus: 17,
        speedImpulseKmh: 30,
      };
    }

    if (absX <= safeHalfWidth + 2.6) {
      return {
        outcome: 'near_miss',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'aurora_weave',
        nitroBonus: 9,
        speedImpulseKmh: 14,
      };
    }

    return {
      outcome: 'hit',
      pushX: (dx >= 0 ? -1 : 1) * 17,
      pushY: (dy >= 0 ? -1 : 1) * 3.5,
      damage: obs.lethal ? 999 : Math.max(11, Math.round(17 * dmgScale)),
    };
  }

  if (
    obs.kind === 'obsidian_reef_slalom' ||
    obs.kind === 'pagoda_lantern_switchback' ||
    obs.kind === 'fortress_shield_sweep'
  ) {
    const dx = playerOffX - dyn.offsetX;
    const dy = playerOffY - dyn.offsetY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const safeHalfWidth = Math.max(5.4, obs.gapRadius);
    const verticalHalfSpan = Math.max(8, obs.pillarTopY);
    const rewardKind =
      obs.kind === 'obsidian_reef_slalom'
        ? 'reef_slalom'
        : obs.kind === 'pagoda_lantern_switchback'
        ? 'lantern_switchback'
        : 'fortress_shield';

    // The safe flight channel, near-miss band and solid hazard envelope match
    // the bespoke blades, terraces and armor slabs built for these three maps.
    if (absY > verticalHalfSpan + 5.5 || absX > safeHalfWidth + 8.5) {
      return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
    }
    if (absX <= safeHalfWidth - 1.35 && absY <= verticalHalfSpan - 1.2) {
      return {
        outcome: 'clean_pass', pushX: 0, pushY: 0, damage: 0, rewardKind,
        nitroBonus: obs.kind === 'fortress_shield_sweep' ? 19 : 17,
        speedImpulseKmh: obs.kind === 'fortress_shield_sweep' ? 34 : 30,
      };
    }
    if (absX <= safeHalfWidth + 1.8 && absY <= verticalHalfSpan + 1.2) {
      return {
        outcome: 'near_miss', pushX: 0, pushY: 0, damage: 0, rewardKind,
        nitroBonus: 8, speedImpulseKmh: 13,
      };
    }
    return {
      outcome: 'hit',
      pushX: (dx >= 0 ? -1 : 1) * (obs.kind === 'fortress_shield_sweep' ? 18 : 15),
      pushY: (dy >= 0 ? -1 : 1) * 5,
      damage: obs.lethal ? 999 : Math.max(12, Math.round(18 * dmgScale)),
    };
  }

  if (obs.kind === 'citadel_fan_blades') return evaluateSignatureLane(obs, playerOffX, playerOffY, dmgScale, 'citadel_fan', 6.7, 13, 18, 30, 8, 14, 16);
  if (obs.kind === 'habitat_spoke_weave') return evaluateSignatureLane(obs, playerOffX, playerOffY, dmgScale, 'habitat_spokes', 6.5, 12, 17, 28, 8, 13, 15);
  if (obs.kind === 'nova_wreckage_drift') return evaluateSignatureLane(obs, playerOffX, playerOffY, dmgScale, 'nova_wreckage', 7.5, 13, 16, 25, 7, 12, 14);
  if (obs.kind === 'bazaar_terrace_shear') return evaluateSignatureLane(obs, playerOffX, playerOffY, dmgScale, 'bazaar_terraces', 6.4, 12, 17, 27, 8, 13, 16);
  if (obs.kind === 'event_horizon_shards') return evaluateSignatureLane(obs, playerOffX, playerOffY, dmgScale, 'horizon_shards', 6.8, 14, 19, 34, 9, 16, 19);
  if (obs.kind === 'chronos_gear_planes') return evaluateSignatureLane(obs, playerOffX, playerOffY, dmgScale, 'chronos_gears', 6.9, 12, 18, 30, 8, 14, 17);
  if (obs.kind === 'phantom_beacon_lattice') return evaluateSignatureLane(obs, playerOffX, playerOffY, dmgScale, 'phantom_beacons', 7.2, 14, 17, 29, 8, 13, 15);

  if (obs.kind === 'mycelial_root_weave') {
    const dx = playerOffX - dyn.offsetX;
    const dy = playerOffY - dyn.offsetY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const safeHalfWidth = Math.max(6.6, obs.gapRadius);
    const verticalHalfSpan = Math.max(9, obs.pillarTopY);

    if (absY > verticalHalfSpan + 5 || absX > safeHalfWidth + 7.5) {
      return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
    }
    if (absX <= safeHalfWidth - 1.6 && absY <= verticalHalfSpan - 1.5) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'root_weave',
        nitroBonus: 15,
        speedImpulseKmh: 22,
      };
    }
    if (absX <= safeHalfWidth + 1.7 && absY <= verticalHalfSpan + 1.2) {
      return {
        outcome: 'near_miss',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'root_weave',
        nitroBonus: 7,
        speedImpulseKmh: 11,
      };
    }
    return {
      outcome: 'hit',
      pushX: (dx >= 0 ? -1 : 1) * 14,
      pushY: (dy >= 0 ? -1 : 1) * 6,
      damage: obs.lethal ? 999 : Math.max(11, Math.round(16 * dmgScale)),
    };
  }

  if (obs.kind === 'closing_blast_doors') {
    const dx = playerOffX - obs.offsetX;
    const dy = playerOffY - obs.offsetY;
    const absX = Math.abs(dx);
    const amp = obs.motionAmp ?? 6.2;
    const speed = obs.motionSpeed ?? 2.2;
    const phase = obs.motionPhase ?? 0;
    const jawClosure = Math.abs(Math.sin(elapsedSec * speed + phase)) * amp;
    const curHalfGap = Math.max(5.2, obs.gapRadius - jawClosure);

    if (Math.abs(dy) > 16.5 || absX > obs.gapRadius + 18) {
      return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
    }
    if (absX <= curHalfGap - 1.0) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'blast_doors',
        nitroBonus: 16,
        speedImpulseKmh: 28,
      };
    }
    if (absX <= curHalfGap + 1.5) {
      return {
        outcome: 'near_miss',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'blast_doors',
        nitroBonus: 9,
        speedImpulseKmh: 14,
      };
    }
    return {
      outcome: 'hit',
      pushX: (dx >= 0 ? -1 : 1) * 16,
      pushY: 4,
      damage: obs.lethal ? 999 : Math.max(10, Math.round(16 * dmgScale)),
    };
  }

  if (obs.kind === 'bridge_underpass_skim') {
    const absX = Math.abs(playerOffX - dyn.offsetX);
    const dy = playerOffY - dyn.offsetY;
    const deckHalfW = Math.max(14, obs.gapRadius);
    const deckH = Math.max(2.3, obs.pillarRadius) * 2;
    const deckUndersideY = deckH * 0.85;
    const deckTopY = deckUndersideY + 4;
    const deckHalfSpan = deckHalfW + 13;

    const intersectsDeck =
      absX <= deckHalfSpan &&
      dy >= deckUndersideY - 1.1 &&
      dy <= deckTopY + 0.65;
    const intersectsSupport =
      absX >= deckHalfW + 4 &&
      absX <= deckHalfW + 12 &&
      dy >= -43 &&
      dy <= deckUndersideY + 2.5;

    if (intersectsDeck || intersectsSupport) {
      return {
        outcome: 'hit',
        pushX: intersectsSupport ? (playerOffX >= dyn.offsetX ? -14 : 14) : 0,
        pushY: dy >= deckUndersideY ? -10 : 9,
        damage: obs.lethal ? 999 : Math.max(10, Math.round(15 * dmgScale)),
      };
    }

    // Wide open flight channel beneath a single flat deck.
    if (absX <= deckHalfW - 1.6 && dy >= -32 && dy < deckUndersideY - 1.1) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'underpass_skim',
        nitroBonus: 16,
        speedImpulseKmh: 28,
        flysBonus: 25,
      };
    }

    if (absX <= deckHalfW && dy > deckTopY + 0.65 && dy <= deckTopY + 5.45) {
      return {
        outcome: 'near_miss',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'underpass_skim',
        nitroBonus: 8,
        speedImpulseKmh: 12,
      };
    }

    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }

  if (obs.kind === 'aa_flak_curtain') {
    const dx = playerOffX - dyn.offsetX;
    const dy = playerOffY - dyn.offsetY;
    const dist = Math.hypot(dx, dy);
    const coreR = Math.max(3.6, obs.pillarRadius);
    const nearR = Math.max(coreR + 7.5, obs.gapRadius);

    if (dist <= coreR + 0.6) {
      const safeLen = Math.max(0.001, dist);
      return {
        outcome: 'hit',
        pushX: (dx / safeLen) * 16,
        pushY: (dy / safeLen) * 10 + 3,
        damage: obs.lethal ? 999 : Math.max(10, Math.round(16 * dmgScale)),
      };
    }

    if (dist <= nearR) {
      return {
        outcome: 'near_miss',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'flak_dodge',
        nitroBonus: 10,
        speedImpulseKmh: 14,
      };
    }

    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }

  if (obs.kind === 'jetstream_slingshot') {
    const absX = Math.abs(playerOffX - dyn.offsetX);
    const absY = Math.abs(playerOffY - dyn.offsetY);
    if (absX <= obs.gapRadius && absY <= 12.5) {
      return {
        outcome: 'clean_pass',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'jetstream',
        nitroBonus: 18,
        speedImpulseKmh: 38,
      };
    }
    if (absX <= obs.gapRadius + 4.5 && absY <= 15.5) {
      return {
        outcome: 'near_miss',
        pushX: 0,
        pushY: 0,
        damage: 0,
        rewardKind: 'jetstream',
        nitroBonus: 9,
        speedImpulseKmh: 16,
      };
    }
    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
  }

  if (obs.kind === 'wall_boost_bank') {
    // Banked neon speed-wall hugging one flank (side = sign(offsetX)):
    // Riding right alongside the sloped wall triggers a massive wall-boost slingshot!
    const side = obs.offsetX >= 0 ? 1 : -1;
    const distFromWallFace = side * (obs.offsetX - playerOffX); // positive = inside safe track lane
    const verticalOk = Math.abs(playerOffY - obs.offsetY) <= 15.5;
    if (!verticalOk) return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };

    if (distFromWallFace < -0.5 && distFromWallFace > -14) {
      return {
        outcome: 'hit',
        pushX: -side * 16,
        pushY: 4,
        damage: obs.lethal ? 999 : Math.max(9, Math.round(13 * dmgScale)),
      };
    }
    if (distFromWallFace >= -0.5 && distFromWallFace <= obs.gapRadius) {
      const extraBank = Math.abs(bankRollRad) >= 0.16;
      return {
        outcome: 'clean_pass',
        pushX: -side * 4,
        pushY: 0,
        damage: 0,
        rewardKind: 'wall_boost',
        nitroBonus: extraBank ? 24 : 18,
        speedImpulseKmh: extraBank ? 46 : 36,
      };
    }
    return { outcome: 'none', pushX: 0, pushY: 0, damage: 0 };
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
  // Smooth tier-mismatch curve:
  // - Under-leveled plane on tough maps (mapDiff > 0): rivals pull up to +36% faster, strongly rewarding ship upgrades
  // - Upgraded jet on earlier maps (mapDiff < 0): rivals drop down to -16% slower, letting unlocked jets dominate cleanly
  const mismatch =
    mapDiff >= 0
      ? Math.min(0.36, mapDiff * 0.044)
      : Math.max(-0.16, mapDiff * 0.028);

  if (pIdx <= 2) {
    return [
      Number((1.148 + mismatch).toFixed(4)),
      Number((1.106 + mismatch * 0.90).toFixed(4)),
      Number((1.058 + mismatch * 0.74).toFixed(4)),
      Number((0.992 + mismatch * 0.56).toFixed(4)),
      Number((0.935 + mismatch * 0.40).toFixed(4)),
    ];
  }
  if (pIdx <= 5) {
    return [
      Number((1.158 + mismatch).toFixed(4)),
      Number((1.114 + mismatch * 0.90).toFixed(4)),
      Number((1.064 + mismatch * 0.74).toFixed(4)),
      Number((0.994 + mismatch * 0.56).toFixed(4)),
      Number((0.938 + mismatch * 0.40).toFixed(4)),
    ];
  }
  return [
    Number((1.168 + mismatch).toFixed(4)),
    Number((1.122 + mismatch * 0.90).toFixed(4)),
    Number((1.068 + mismatch * 0.74).toFixed(4)),
    Number((0.995 + mismatch * 0.56).toFixed(4)),
    Number((0.940 + mismatch * 0.40).toFixed(4)),
  ];
}

/**
 * Single source of truth for spawning rival aircraft base cruise speeds (km/h).
 * Scales relative to the player's plane and map tier without creating an unwinnable speed wall
 * when starter planes explore later maps, while rewarding higher-tier jets with clear speed supremacy.
 */
export function computeRivalBaseSpeedKmh(
  planeTopSpeedKmh: number,
  planeIndex: number,
  mapIndex: number,
  rankIndex: number
): number {
  const ratios = computeRivalRankRatios(planeIndex, mapIndex);
  const clampedRank = Math.max(0, Math.min(4, Math.round(rankIndex)));
  return Math.round(planeTopSpeedKmh * ratios[clampedRank]);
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
  const mIdx = Math.max(1, Math.min(10, mapIndex));
  const mapDiff = mIdx - pIdx;

  // Under-tiered planes entering tougher tracks suffer real lethal overmatch,
  // while matched/upgraded jets stay thrilling yet rewarding to armor up and master.
  const overmatch = Math.max(0, mapDiff);
  const advantage = Math.max(0, -mapDiff);

  const turretCooldownMul = Number(
    Math.max(0.68, 1.02 - (mIdx - 1) * 0.022 - overmatch * 0.044 + advantage * 0.032).toFixed(3)
  );
  const rivalCooldownMul = Number(
    Math.max(0.7, 1.04 - (mIdx - 1) * 0.022 - overmatch * 0.044 + advantage * 0.032).toFixed(3)
  );
  const rocketCooldownMul = Number(
    Math.max(0.7, 1.06 - (mIdx - 1) * 0.022 - overmatch * 0.045 + advantage * 0.035).toFixed(3)
  );
  const tierDamageMul = Number(
    Math.max(
      0.78,
      Math.min(1.74, 0.92 + (mIdx - 1) * 0.016 + overmatch * 0.08 - advantage * 0.03)
    ).toFixed(3)
  );

  const aimSpread = Number(
    Math.max(4.0, 6.4 - mIdx * 0.16 - overmatch * 0.18 + advantage * 0.22).toFixed(2)
  );
  const burstCount = mIdx >= 9 ? 2 : 1;
  const boltSpeed = 410 + Math.min(72, mIdx * 4.8 + Math.round(overmatch * 4.5));
  const globalFireGapSec = Number(
    Math.max(0.74, 1.24 - mIdx * 0.04 - overmatch * 0.035 + advantage * 0.04).toFixed(2)
  );

  // Calibrated damage envelope for unit & tuning checks (passive vs skilled full-track threat)
  const expectedBurstHits =
    (11.8 + mIdx * 0.36) * (burstCount === 2 ? 1.55 : 1.0) * (1 + overmatch * 0.06 - advantage * 0.03);
  const expectedRocketHits = (32 / Math.max(5.8, p.enemyRocketIntervalSec * rocketCooldownMul)) * 0.74;
  const baseRaceThreat =
    (expectedBurstHits * p.enemyBurstDamage + expectedRocketHits * p.enemyRocketDamage) * tierDamageMul;
  const maxRaw = Math.round(baseRaceThreat);
  const minRaw = Math.round(maxRaw * 0.46);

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
  const speedRatio = packAnchorSpeed / Math.max(1, playerTopSpeedKmh);
  const isOvermatchedTrack = speedRatio >= 1.11;
  const isOverleveledPlane = speedRatio <= 1.04;

  // Far ahead of player:
  // - Top aces hold real speed edge so passive cruising pilots do NOT effortlessly win P1
  // - On much harder tracks with an under-leveled plane, faster rivals pull ahead cleanly
  if (leadT > 0.028) {
    const pullFactor = isTopAce ? (isOvermatchedTrack ? 1.02 : 0.985) : isOvermatchedTrack ? 0.99 : 0.95;
    const cap = isOvermatchedTrack
      ? Math.min(playerBoostSpeedKmh * 1.0, packAnchorSpeed * pullFactor)
      : Math.min(packAnchorSpeed * pullFactor, playerTopSpeedKmh * (isTopAce ? 1.14 : 1.04));
    return Math.round(cap);
  }

  // Far behind player:
  // - Upgraded jets on earlier maps pull away cleanly without artificial rubber-banding!
  // - On matched/hard tracks, Top Aces slipstream back into thrilling photo-finish contention.
  if (leadT < -0.012) {
    if (!isTopAce) {
      const catchupCap = playerTopSpeedKmh * (isOvermatchedTrack ? 1.09 : 0.97);
      const farBehindNudge = leadT < -0.055 ? 1.06 : 1.0;
      return Math.round(Math.min(catchupCap, packAnchorSpeed * farBehindNudge));
    }
    if (isOverleveledPlane) {
      const gentleDraft = rivalBoosting ? packAnchorSpeed * 1.06 : packAnchorSpeed * 0.98;
      return Math.round(Math.min(playerTopSpeedKmh * 1.04, gentleDraft));
    }
    const chaseRef = Math.max(playerSpeedKmh, playerTopSpeedKmh);
    const boostCap = playerBoostSpeedKmh * (playerBoosting ? 0.95 : 1.06);
    const draftMul = rivalBoosting ? 1.18 : 1.08;
    const draftSpeed = chaseRef * draftMul;
    return Math.round(Math.min(boostCap, Math.max(packAnchorSpeed * 1.09, draftSpeed)));
  }

  // Dogfight zone (-0.012 .. +0.028): tactical boosts let player pass cleanly!
  if (playerBoosting) {
    const holdRatio = rivalBoosting ? 0.94 : isTopAce ? (isOvermatchedTrack ? 0.94 : 0.89) : 0.84;
    return Math.round(Math.min(playerBoostSpeedKmh * holdRatio, packAnchorSpeed * 1.12));
  }

  if (rivalBoosting) {
    if (isOverleveledPlane && isTopAce) {
      return Math.round(Math.min(playerTopSpeedKmh * 1.08, packAnchorSpeed * 1.08));
    }
    const surgeFactor = rankIndex === 0 ? 1.14 + aggr * 0.06 : rankIndex === 1 ? 1.11 + aggr * 0.04 : 1.06;
    const surgeSpeed = Math.max(
      packAnchorSpeed * (isTopAce ? 1.13 : 1.06),
      playerTopSpeedKmh * (rankIndex === 0 ? 1.09 + aggr * 0.05 : 0.98)
    );
    return Math.round(Math.min(playerBoostSpeedKmh * 0.99, Math.max(packAnchorSpeed * surgeFactor, surgeSpeed)));
  }

  const elasticDelta = isTopAce && !isOverleveledPlane ? Math.max(-10, Math.min(28, -leadT * 420)) : 0;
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

export type DamageFireZone = 'engine_core' | 'left_wing' | 'right_wing' | 'tail_root';

export interface HullDamageFxPlan {
  armorBroken: boolean;
  emitSmoke: boolean;
  smokeIntervalSec: number;
  fireEligible: boolean;
  fireActive: boolean;
  fireIntensity: number; // 0..1
  fireIntervalSec: number;
  activeZone: DamageFireZone;
}

const DAMAGE_ZONES: readonly DamageFireZone[] = [
  'engine_core',
  'left_wing',
  'right_wing',
  'tail_root',
];

/**
 * Pure deterministic hull damage smoke + intermittent randomized fire plan:
 * - As soon as hull HP drops to or below 80% (20%+ hull damage taken), aircraft trails turbulent smoke.
 * - At or below 20% HP, aircraft intermittently catches variable multi-zone fire
 *   driven by randomized burst seeds so flare-ups & zones shift naturally per wave/hit.
 */
export function computeHullDamageFxPlan(
  armor: number,
  hp: number,
  maxHp: number,
  elapsedSec: number,
  fireSeed: number
): HullDamageFxPlan {
  if (hp <= 0) {
    return {
      armorBroken: armor <= 0,
      emitSmoke: false,
      smokeIntervalSec: 999,
      fireEligible: false,
      fireActive: false,
      fireIntensity: 0,
      fireIntervalSec: 999,
      activeZone: 'engine_core',
    };
  }

  const safeMaxHp = Math.max(1, maxHp);
  const hpFrac = Math.max(0, Math.min(1, hp / safeMaxHp));
  const armorBroken = armor <= 0;
  // Smoke starts after 20% hull damage (<= 80% HP remaining); fire starts at <= 20% HP remaining
  const smokeEligible = hp <= safeMaxHp * 0.8;
  const fireEligible = hp <= safeMaxHp * 0.2;

  const smokeIntervalSec = smokeEligible
    ? Math.max(0.045, 0.12 - Math.max(0, 0.8 - hpFrac) * 0.085)
    : 999;

  if (!fireEligible) {
    return {
      armorBroken,
      emitSmoke: smokeEligible,
      smokeIntervalSec,
      fireEligible: false,
      fireActive: false,
      fireIntensity: 0,
      fireIntervalSec: 999,
      activeZone: 'engine_core',
    };
  }

  // Damage severity grows smoothly from 0 (at 20% HP) to 1 (near 0% HP)
  const severity = Math.max(0.22, Math.min(1, (0.2 - hpFrac) / 0.2));
  const periodSec = 0.85 + ((fireSeed * 0.6180339) % 1) * 1.15;
  const waveIdx = Math.floor((elapsedSec + fireSeed * 0.37) / periodSec);
  const phaseFrac = ((elapsedSec + fireSeed * 0.37) / periodSec) - waveIdx;

  // Pseudo-random per-wave hash determines duty length & emitting hardpoint zone
  const waveHash = Math.abs(Math.sin((waveIdx + 1) * 12.9898 + fireSeed * 78.233) * 43758.5453) % 1;
  const dutyCycle = Math.min(0.92, 0.36 + severity * 0.42 + waveHash * 0.2);
  const fireActive = phaseFrac < dutyCycle;
  const flicker = 0.65 + 0.35 * Math.sin(elapsedSec * (17 + waveHash * 9) + fireSeed);
  const fireIntensity = fireActive ? Math.min(1, (0.45 + severity * 0.55) * flicker) : 0;

  const zoneHash = Math.abs(Math.sin((waveIdx + 3) * 4.17 + fireSeed * 19.31));
  const activeZone = DAMAGE_ZONES[Math.floor(zoneHash * 100) % DAMAGE_ZONES.length];

  return {
    armorBroken: true,
    emitSmoke: true,
    smokeIntervalSec,
    fireEligible: true,
    fireActive,
    fireIntensity,
    fireIntervalSec: Math.max(0.04, 0.095 - severity * 0.045),
    activeZone,
  };
}

export type PortalShapeKind =
  | 'octagon'
  | 'hex'
  | 'delta_triangle'
  | 'chevron_pylons'
  | 'diamond_turbine';

const SCULPTED_PORTALS: readonly PortalShapeKind[] = [
  'octagon',
  'delta_triangle',
  'chevron_pylons',
  'hex',
  'diamond_turbine',
];

/**
 * Selects varied non-circular aerospace portal silhouettes per biome & sequence index
 * so courses never devolve into repetitive identical circular torus rings.
 */
export function selectPortalShapeKind(
  theme: string,
  variant: number,
  obstacleIndex: number
): PortalShapeKind {
  const offset =
    theme === 'city_night'
      ? 3
      : theme === 'forest'
      ? 1
      : theme === 'glacier'
      ? 4
      : theme === 'volcano'
      ? 2
      : 0;
  const idx =
    (Math.abs(obstacleIndex) + offset + (Math.abs(variant) >= 3 ? Math.abs(variant) : 0)) %
    SCULPTED_PORTALS.length;
  return SCULPTED_PORTALS[idx];
}

export interface SolidAsteroidCollisionResult {
  hit: boolean;
  outX: number;
  outY: number;
  outZ: number;
  nx: number;
  ny: number;
  nz: number;
  contactX: number;
  contactY: number;
  contactZ: number;
}

/**
 * True 3D swept-segment vs sphere collision against solid space asteroids, mines,
 * ice meteorites, and lava masses. Prevents high-speed tunneling and computes a
 * clean outward surface push so spacecraft physically bounce off rocks instead of
 * flying straight through them.
 */
export function resolveSolidAsteroidCollision(
  prevX: number,
  prevY: number,
  prevZ: number,
  currX: number,
  currY: number,
  currZ: number,
  rockX: number,
  rockY: number,
  rockZ: number,
  rockRadius: number,
  shipRadius = 3.2
): SolidAsteroidCollisionResult {
  const combinedR = Math.max(1.5, rockRadius) + Math.max(1.0, shipRadius);
  const segX = currX - prevX;
  const segY = currY - prevY;
  const segZ = currZ - prevZ;
  const segLenSq = segX * segX + segY * segY + segZ * segZ;

  // Closest point along the ship's motion segment [prev -> curr] to the rock center
  let t = 1;
  if (segLenSq > 1e-6) {
    t =
      ((rockX - prevX) * segX + (rockY - prevY) * segY + (rockZ - prevZ) * segZ) /
      segLenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }

  const nearX = prevX + segX * t;
  const nearY = prevY + segY * t;
  const nearZ = prevZ + segZ * t;
  const dx = nearX - rockX;
  const dy = nearY - rockY;
  const dz = nearZ - rockZ;
  const distSq = dx * dx + dy * dy + dz * dz;

  if (distSq > combinedR * combinedR) {
    return {
      hit: false,
      outX: currX,
      outY: currY,
      outZ: currZ,
      nx: 0,
      ny: 1,
      nz: 0,
      contactX: rockX,
      contactY: rockY,
      contactZ: rockZ,
    };
  }

  // Compute outward deflection normal so the ship ALWAYS rebounds off the front/grazed face
  // and NEVER teleports through to the far side of an asteroid at high speed!
  const nearDist = Math.sqrt(distSq);
  let nx = 0;
  let ny = 0;
  let nz = 0;

  if (t < 1 && nearDist < combinedR * 0.28) {
    // High-speed near-head-on sweep: deflect cleanly off the approaching front/shoulder face
    let fnx = prevX - rockX;
    let fny = prevY - rockY;
    let fnz = prevZ - rockZ;
    const fLen = Math.hypot(fnx, fny, fnz);
    if (fLen > 1e-4) {
      fnx /= fLen;
      fny /= fLen;
      fnz /= fLen;
    } else {
      fnx = 0;
      fny = 1;
      fnz = 0;
    }

    let snx = 0;
    let sny = 0;
    let snz = 0;
    if (nearDist > 1e-3) {
      snx = dx / nearDist;
      sny = dy / nearDist;
      snz = dz / nearDist;
    } else {
      const horizLen = Math.hypot(-segZ, segX);
      if (horizLen > 1e-4) {
        snx = -segZ / horizLen;
        snz = segX / horizLen;
      } else {
        sny = 1;
      }
    }

    nx = fnx + snx * 0.42;
    ny = fny + sny * 0.42;
    nz = fnz + snz * 0.42;
  } else if (nearDist > 1e-4) {
    // Glancing swipe or front-half penetration: push cleanly outward along closest-point normal
    nx = dx / nearDist;
    ny = dy / nearDist;
    nz = dz / nearDist;
  } else {
    nx = prevX - rockX;
    ny = prevY - rockY;
    nz = prevZ - rockZ;
  }

  const nLen = Math.hypot(nx, ny, nz);
  if (nLen < 1e-4) {
    nx = 0;
    ny = 1;
    nz = 0;
  } else {
    nx /= nLen;
    ny /= nLen;
    nz /= nLen;
  }

  const pushDist = combinedR + 1.85;
  return {
    hit: true,
    outX: rockX + nx * pushDist,
    outY: rockY + ny * pushDist,
    outZ: rockZ + nz * pushDist,
    nx,
    ny,
    nz,
    contactX: rockX + nx * rockRadius,
    contactY: rockY + ny * rockRadius,
    contactZ: rockZ + nz * rockRadius,
  };
}

