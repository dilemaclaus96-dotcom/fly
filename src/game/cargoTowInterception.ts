export type CargoCarrier = 'platform' | 'player' | 'rival';

export type CargoRaiderApproachStyle =
  | 'high_dive'
  | 'low_skim'
  | 'left_flank'
  | 'right_flank'
  | 'corkscrew_swoop';

export type CargoRaiderEvasionStyle =
  | 'weave_wide'
  | 'altitude_climb'
  | 'low_dash'
  | 'zig_zag'
  | 'spiral_drift';

export interface CargoRaiderVariation {
  id: number;
  code: string;
  rivalSlotIndex: number;
  raiderPlaneIndex: number;
  approachStyle: CargoRaiderApproachStyle;
  entryLeadT: number;
  approachHeightOffset: number;
  approachSideOffset: number;
  approachSpeedMul: number;
  evasionStyle: CargoRaiderEvasionStyle;
}

/**
 * 15 distinct Cargo Raider variations determining WHICH aircraft dives onto the cargo platform,
 * from WHAT angle/trajectory it visibly flies through the pad, and HOW it evades afterward.
 */
export const CARGO_RAIDER_VARIATIONS: readonly CargoRaiderVariation[] = [
  { id: 1,  code: 'swift_high_dive',      rivalSlotIndex: 0, raiderPlaneIndex: 0, approachStyle: 'high_dive',       entryLeadT: 0.085, approachHeightOffset:  26, approachSideOffset:   0, approachSpeedMul: 1.08, evasionStyle: 'weave_wide' },
  { id: 2,  code: 'corsair_left_flank',   rivalSlotIndex: 1, raiderPlaneIndex: 1, approachStyle: 'left_flank',      entryLeadT: 0.090, approachHeightOffset:   6, approachSideOffset: -36, approachSpeedMul: 1.06, evasionStyle: 'altitude_climb' },
  { id: 3,  code: 'typhoon_low_skim',     rivalSlotIndex: 2, raiderPlaneIndex: 2, approachStyle: 'low_skim',        entryLeadT: 0.082, approachHeightOffset: -18, approachSideOffset:  12, approachSpeedMul: 1.10, evasionStyle: 'low_dash' },
  { id: 4,  code: 'hawk_right_flank',     rivalSlotIndex: 3, raiderPlaneIndex: 3, approachStyle: 'right_flank',     entryLeadT: 0.092, approachHeightOffset:   8, approachSideOffset:  38, approachSpeedMul: 1.07, evasionStyle: 'zig_zag' },
  { id: 5,  code: 'valkyrie_corkscrew',   rivalSlotIndex: 4, raiderPlaneIndex: 4, approachStyle: 'corkscrew_swoop', entryLeadT: 0.095, approachHeightOffset:  20, approachSideOffset: -22, approachSpeedMul: 1.09, evasionStyle: 'spiral_drift' },
  { id: 6,  code: 'buran_steep_drop',     rivalSlotIndex: 0, raiderPlaneIndex: 5, approachStyle: 'high_dive',       entryLeadT: 0.088, approachHeightOffset:  32, approachSideOffset:  16, approachSpeedMul: 1.11, evasionStyle: 'low_dash' },
  { id: 7,  code: 'phantom_shadow_left',  rivalSlotIndex: 1, raiderPlaneIndex: 6, approachStyle: 'left_flank',      entryLeadT: 0.096, approachHeightOffset: -10, approachSideOffset: -42, approachSpeedMul: 1.12, evasionStyle: 'zig_zag' },
  { id: 8,  code: 'mirage_razor_skim',    rivalSlotIndex: 2, raiderPlaneIndex: 7, approachStyle: 'low_skim',        entryLeadT: 0.084, approachHeightOffset: -22, approachSideOffset: -14, approachSpeedMul: 1.10, evasionStyle: 'altitude_climb' },
  { id: 9,  code: 'striker_right_slash',  rivalSlotIndex: 3, raiderPlaneIndex: 8, approachStyle: 'right_flank',     entryLeadT: 0.090, approachHeightOffset:  14, approachSideOffset:  44, approachSpeedMul: 1.13, evasionStyle: 'weave_wide' },
  { id: 10, code: 'falcon_apex_spiral',   rivalSlotIndex: 4, raiderPlaneIndex: 9, approachStyle: 'corkscrew_swoop', entryLeadT: 0.100, approachHeightOffset:  28, approachSideOffset:  26, approachSpeedMul: 1.14, evasionStyle: 'spiral_drift' },
  { id: 11, code: 'corsair_high_ambush',  rivalSlotIndex: 2, raiderPlaneIndex: 1, approachStyle: 'high_dive',       entryLeadT: 0.086, approachHeightOffset:  30, approachSideOffset: -18, approachSpeedMul: 1.09, evasionStyle: 'zig_zag' },
  { id: 12, code: 'valkyrie_deck_sweep',  rivalSlotIndex: 0, raiderPlaneIndex: 4, approachStyle: 'low_skim',        entryLeadT: 0.080, approachHeightOffset: -16, approachSideOffset:  22, approachSpeedMul: 1.08, evasionStyle: 'weave_wide' },
  { id: 13, code: 'phantom_helix_raid',   rivalSlotIndex: 3, raiderPlaneIndex: 6, approachStyle: 'corkscrew_swoop', entryLeadT: 0.094, approachHeightOffset:  18, approachSideOffset: -30, approachSpeedMul: 1.11, evasionStyle: 'low_dash' },
  { id: 14, code: 'mirage_starboard_cut', rivalSlotIndex: 1, raiderPlaneIndex: 7, approachStyle: 'right_flank',     entryLeadT: 0.088, approachHeightOffset:  -6, approachSideOffset:  34, approachSpeedMul: 1.12, evasionStyle: 'spiral_drift' },
  { id: 15, code: 'falcon_port_intercept',rivalSlotIndex: 4, raiderPlaneIndex: 9, approachStyle: 'left_flank',      entryLeadT: 0.092, approachHeightOffset:  22, approachSideOffset: -40, approachSpeedMul: 1.13, evasionStyle: 'altitude_climb' },
] as const;

export function selectCargoRaiderVariation(mapIndex: number, runSeed: number): CargoRaiderVariation {
  const safeMap = Math.max(0, Math.floor(mapIndex));
  const safeSeed = Math.abs(Math.floor(runSeed));
  const idx = (safeMap * 3 + safeSeed) % CARGO_RAIDER_VARIATIONS.length;
  return CARGO_RAIDER_VARIATIONS[idx];
}

export interface CargoInterceptionState {
  carrier: CargoCarrier;
  carrierRivalId: number | null;
  stealPressure: number; // 0..100 while rival contests player's cargo
  stealCooldownSec: number; // Grace timer preventing instant ping-pong steals
  stealsSuffered: number;
  recapturesCount: number;
}

export interface CargoInterceptionRivalSample {
  id: number;
  alive: boolean;
  splineT: number;
  distToPlayer: number;
  distToPlatform: number;
}

export interface CargoInterceptionStepInput {
  dt: number;
  playerT: number;
  platformT: number;
  playerDistToPlatform: number;
  platformCaptureRadius: number;
  /** True when the player pressed Shift to actively intercept cargo from a nearby carrier rival. */
  playerInterceptPressed: boolean;
  playerBoosting: boolean;
  /** True when a rival shot just landed on the player from close range. */
  rivalHitPlayerClose: boolean;
  closestThreatRivalId: number | null;
  /** True if player just hit the cargo-carrying rival with weapons/missile (auto-recaptures cargo!). */
  playerHitCarrierRival: boolean;
  /** World distance from player ship to the rival currently carrying the cargo (Infinity if none). */
  distToCarrierRival: number;
  /** True if the rival carrying the cargo was just destroyed/crashed (auto-recaptures cargo!). */
  carrierRivalDowned: boolean;
  /** True when player has caught up into side-by-side formation lock with the cargo-carrying rival. */
  formationLocked?: boolean;
  /** True when the cargo-carrying rival is visibly ahead of the player (default true for legacy callers). */
  rivalAheadOfPlayer?: boolean;
  /** True when the towed cargo crate is visibly inside the player's forward screen (default true for legacy callers). */
  cargoVisibleOnScreen?: boolean;
  rivals: CargoInterceptionRivalSample[];
}

export interface CargoInterceptionEvents {
  playerGrabbedFromPlatform: boolean;
  rivalGrabbedFromPlatform: boolean;
  rivalStoleFromPlayer: boolean;
  playerRecapturedFromRival: boolean;
}

export interface CargoGrabPromptInfo {
  canIntercept: boolean;
  distM: number;
}

export const PLAYER_GRAB_GRACE_SEC = 3.8;
export const RIVAL_STEAL_PROX_COOLDOWN_SEC = 1.55;
export const RIVAL_CONTEST_RADIUS = 36;
/** Generous Shift-interception envelope when catching up to a cargo-carrying rival. */
export const PLAYER_RIVAL_INTERCEPT_RADIUS = 135;
/** Natural full-sized towed cargo scale behind rival aircraft (proportional to ship hull, never tiny). */
export const RIVAL_CARGO_TOW_SCALE = 0.34;
/** Catch-up formation lock band along the track spline so rival cannot escape once caught. */
export const CARGO_LOCK_ENGAGE_GAP_T = 0.024;
export const CARGO_LOCK_HOLD_GAP_T = 0.0075;
export const CARGO_LOCK_TRAIL_GAP_T = 0.0038;
export const CARGO_LOCK_BEHIND_GAP_T = -0.018;
/** Minimum forward lead (~32m on a 9km track) so the rival AND its towed cargo (~20m ahead) ALWAYS stay visibly in front of the player! */
export const CARGO_CARRIER_MIN_AHEAD_T = 0.0036;
/** Ideal comfortable forward formation lead (~42m ahead -> towed cargo ~30m right in front of the player's nose). */
export const CARGO_CARRIER_DESIRED_AHEAD_T = 0.0046;
/** Rival must physically fly DIRECTLY OVER the cargo vault (~6.5m clearance) before latching & hoisting it off the pad! */
export const RIVAL_PLATFORM_PHYSICAL_TOUCH_RADIUS = 20;
/** Pre-hook beam lock distance so the player visibly sees the rival shoot its ventral tractor beam onto the crate while diving over the deck. */
export const RIVAL_PREHOOK_BEAM_RADIUS = 58;
/** Overhead fly-through clearance above the cargo crate center so the spacecraft visibly sweeps right across the landing deck. */
export const RIVAL_PLATFORM_FLYOVER_CLEARANCE_Y = 6.8;
/** Post-grab climb-out duration so the rival continues smoothly over the far edge of the platform instead of snapping sideways. */
export const RIVAL_POST_GRAB_CLIMBOUT_SEC = 1.45;

export interface RivalPlatformFlyoverResult {
  active: boolean;
  offsetX: number;
  offsetY: number;
  bankBoost: number;
  /** 0..1 proximity blend to the pad center (1 = directly overhead over the crate) */
  padAlignment: number;
}

/**
 * Pure physically continuous corridor offset controller for a rival sweeping directly OVER
 * the cargo platform deck and climbing out smoothly across the far edge after scooping the crate.
 * Operating in spline-corridor `(offsetX, offsetY)` guarantees constant forward progression along
 * the spline (no longitudinal freeze/pullback) AND exact continuity at the moment of grab!
 */
export function computeRivalPlatformFlyoverOffset(params: {
  rivalT: number;
  platformT: number;
  entryLeadT: number;
  padOffsetX: number;
  padCrateOffsetY: number;
  baseOffsetX: number;
  baseOffsetY: number;
  approachSideOffset: number;
  approachHeightOffset: number;
  approachStyle: CargoRaiderApproachStyle;
  postGrabElapsedSec?: number;
  grabOffsetX?: number;
  grabOffsetY?: number;
}): RivalPlatformFlyoverResult {
  // Phase B: Smooth post-grab fly-through & climb-out straight across the far deck edge (ZERO sideways snap!)
  if (
    typeof params.postGrabElapsedSec === 'number' &&
    params.postGrabElapsedSec >= 0 &&
    params.postGrabElapsedSec < RIVAL_POST_GRAB_CLIMBOUT_SEC
  ) {
    const u = Math.max(0, Math.min(1, params.postGrabElapsedSec / RIVAL_POST_GRAB_CLIMBOUT_SEC));
    const smoothU = u * u * (3 - 2 * u);
    const startX = params.grabOffsetX ?? params.padOffsetX;
    const startY = params.grabOffsetY ?? params.padCrateOffsetY + RIVAL_PLATFORM_FLYOVER_CLEARANCE_Y;
    // Climb cleanly ~9m upward while holding straight over the platform axis for the first half, then bank into cruise
    const climbY = Math.sin(u * Math.PI * 0.5) * 9.5;
    const driftBlend = u <= 0.4 ? 0 : ((u - 0.4) / 0.6) * ((u - 0.4) / 0.6);
    return {
      active: true,
      offsetX: startX + (params.baseOffsetX - startX) * driftBlend * 0.55,
      offsetY: startY + climbY * (1 - driftBlend * 0.35),
      bankBoost: (params.baseOffsetX >= startX ? -0.22 : 0.22) * smoothU,
      padAlignment: 1 - smoothU,
    };
  }

  // Phase A: Approach & direct overhead pass across the cargo platform
  const distT = params.platformT - params.rivalT; // >0 approaching pad, 0 right over crate, <0 exiting far edge
  const lead = Math.max(0.022, params.entryLeadT);
  const exitTailT = 0.014;
  if (distT > lead || distT < -exitTailT) {
    return {
      active: false,
      offsetX: params.baseOffsetX,
      offsetY: params.baseOffsetY,
      bankBoost: 0,
      padAlignment: 0,
    };
  }

  const targetOverX = params.padOffsetX;
  const targetOverY = params.padCrateOffsetY + RIVAL_PLATFORM_FLYOVER_CLEARANCE_Y;

  if (distT >= 0) {
    // Approaching from behind: smoothly converge from corridor/flank arc directly onto (targetOverX, targetOverY)
    // Reach full lateral alignment slightly BEFORE padT (at 84% of approach) so the rival enters the deck straight and centered!
    const rawProgress = Math.max(0, Math.min(1, 1 - distT / lead));
    const alignProgress = Math.max(0, Math.min(1, rawProgress / 0.84));
    const alignBlend = alignProgress * alignProgress * (3 - 2 * alignProgress);
    const arcEnvelope = Math.sin(alignProgress * Math.PI) * (1 - alignBlend);

    let arcX = params.approachSideOffset * 0.55 * arcEnvelope;
    let arcY = params.approachHeightOffset * 0.65 * arcEnvelope + (1 - alignBlend) * 9.0;
    if (params.approachStyle === 'corkscrew_swoop') {
      arcX = Math.cos(alignProgress * Math.PI * 1.25) * params.approachSideOffset * 0.45 * (1 - alignBlend);
      arcY = Math.abs(Math.sin(alignProgress * Math.PI)) * Math.max(10, Math.abs(params.approachHeightOffset) * 0.55) * (1 - alignBlend);
    }

    const offsetX = params.baseOffsetX + (targetOverX - params.baseOffsetX) * alignBlend + arcX;
    const offsetY = params.baseOffsetY + (targetOverY - params.baseOffsetY) * alignBlend + arcY;
    const bankDir = targetOverX >= params.baseOffsetX ? -1 : 1;
    return {
      active: true,
      offsetX,
      offsetY,
      bankBoost: bankDir * 0.34 * Math.sin(alignProgress * Math.PI),
      padAlignment: alignBlend,
    };
  }

  // Exiting past platformT if not grabbed yet: stay straight over deck and climb gently
  const exitU = Math.max(0, Math.min(1, -distT / exitTailT));
  const smoothExit = exitU * exitU * (3 - 2 * exitU);
  return {
    active: true,
    offsetX: targetOverX + (params.baseOffsetX - targetOverX) * smoothExit * 0.45,
    offsetY: targetOverY + smoothExit * 8.0,
    bankBoost: 0,
    padAlignment: 1 - smoothExit,
  };
}

/**
 * Two-phase physical cargo lift-off curve when a rival sweeps over the cargo pad:
 * - Phase 1 (0..0.42): crate lifts cleanly UP off the pad at near-full scale (zero sudden vanishing!)
 * - Phase 2 (0.42..1.0): crate arcs smoothly into towed formation behind the rival's stern.
 */
export function computeRivalCargoLiftState(
  pullProgress: number,
  platformScale = 1.0
): { scale: number; reelBlend: number; liftArcHeight: number } {
  const p = Math.max(0, Math.min(1, pullProgress));
  if (p <= 0.42) {
    const u = p / 0.42;
    const smoothU = u * u * (3 - 2 * u);
    return {
      scale: platformScale * (1 - 0.14 * smoothU),
      reelBlend: smoothU * 0.28,
      liftArcHeight: smoothU * 6.8,
    };
  }
  const v = (p - 0.42) / 0.58;
  const smoothV = v * v * (3 - 2 * v);
  const startScale = platformScale * 0.86;
  return {
    scale: startScale + (RIVAL_CARGO_TOW_SCALE - startScale) * smoothV,
    reelBlend: 0.28 + 0.72 * smoothV,
    liftArcHeight: (1 - smoothV) * 6.8,
  };
}
/** Final 10% of the track to the finish portal: player carrying cargo cannot be overtaken or robbed. */
export const FINAL_SPRINT_CARGO_LOCK_T = 0.90;
/** Safe trailing margin behind the player during the final 10% cargo sprint. */
export const FINAL_SPRINT_RIVAL_TRAIL_GAP_T = 0.014;

/**
 * Returns true when the player is holding the cargo and within the final 10% of the track to the finish portal.
 */
export function isPlayerInFinalCargoSprint(carrier: CargoCarrier, playerT: number): boolean {
  return carrier === 'player' && playerT >= FINAL_SPRINT_CARGO_LOCK_T;
}

/**
 * During the final 10% to the finish portal while the player holds the cargo, no rival can overtake
 * the player or ride alongside to contest/intercept the cargo — rivals stay cleanly behind so the
 * player can fly safely into the finish portal with the cargo.
 */
export function clampRivalDuringPlayerFinalCargoSprint(params: {
  carrier: CargoCarrier;
  playerT: number;
  rivalT: number;
  playerSpeedKmh: number;
  rivalSpeedKmh: number;
  dt: number;
}): { clampedRivalT: number; clampedRivalSpeedKmh: number; protectedSprint: boolean } {
  if (!isPlayerInFinalCargoSprint(params.carrier, params.playerT)) {
    return {
      clampedRivalT: params.rivalT,
      clampedRivalSpeedKmh: params.rivalSpeedKmh,
      protectedSprint: false,
    };
  }
  const dt = Math.max(0.001, Math.min(0.2, params.dt));
  const maxAllowedT = Math.max(0, params.playerT - FINAL_SPRINT_RIVAL_TRAIL_GAP_T);
  if (params.rivalT <= maxAllowedT) {
    return {
      clampedRivalT: params.rivalT,
      clampedRivalSpeedKmh: Math.min(params.rivalSpeedKmh, params.playerSpeedKmh * 0.94),
      protectedSprint: true,
    };
  }
  // If rival was right beside or slightly behind the player, clamp cleanly behind maxAllowedT so they never draw level or pass.
  if (params.rivalT <= params.playerT + 0.004) {
    return {
      clampedRivalT: maxAllowedT,
      clampedRivalSpeedKmh: Math.min(params.rivalSpeedKmh, params.playerSpeedKmh * 0.86),
      protectedSprint: true,
    };
  }
  // If a rival happened to be slightly ahead when the player entered the final 10% with cargo, ease them smoothly back behind the player.
  const easeBack = Math.max(0.022, (params.rivalT - maxAllowedT) * 4.2) * dt;
  const clampedRivalT = Math.max(maxAllowedT, params.rivalT - easeBack);
  return {
    clampedRivalT,
    clampedRivalSpeedKmh: Math.min(params.rivalSpeedKmh, params.playerSpeedKmh * 0.62),
    protectedSprint: true,
  };
}

export function createInitialCargoInterceptionState(): CargoInterceptionState {
  return {
    carrier: 'platform',
    carrierRivalId: null,
    stealPressure: 0,
    stealCooldownSec: 0,
    stealsSuffered: 0,
    recapturesCount: 0,
  };
}

/**
 * Visibility contract:
 * - Original long red pointer arrow is VISIBLE when cargo sits on the platform OR when a rival carries it.
 * - Arrow is HIDDEN whenever the player carries the cargo or once delivered.
 */
export function shouldShowCargoPointerArrow(carrier: CargoCarrier, collected: boolean): boolean {
  if (collected) return false;
  return carrier === 'platform' || carrier === 'rival';
}

/**
 * Chooses which lateral side (-1 left or +1 right) the cargo-carrying rival holds during
 * formation lock with wide hysteresis so flying near center (offsetX ≈ 0) NEVER flips the rival
 * back and forth across the player's nose!
 */
export function resolveCargoFormationSideSign(
  playerOffsetX: number,
  prevSideSign: -1 | 1,
  flipThreshold = 22
): -1 | 1 {
  if (playerOffsetX >= flipThreshold) return -1;
  if (playerOffsetX <= -flipThreshold) return 1;
  return prevSideSign;
}

/**
 * Pure velocity-driven smooth catch-up controller for a cargo-carrying rival.
 * Instead of yanking `rival.splineT` backward after movement (which caused visible vibration/jitter),
 * this smoothly lowers/matches the rival's speed as the player closes in so the rival glides
 * steadily just ahead/beside the player in the Shift-intercept pocket with ZERO stutter!
 */
export function computeSmoothCargoCatchUpSpeedKmh(params: {
  carrier: CargoCarrier;
  playerT: number;
  rivalT: number;
  playerSpeedKmh: number;
  baseRivalSpeedKmh: number;
  stealCooldownSec: number;
}): { targetSpeedKmh: number; formationLocked: boolean } {
  if (params.carrier !== 'rival') {
    return {
      targetSpeedKmh: params.baseRivalSpeedKmh,
      formationLocked: false,
    };
  }
  const gapT = params.rivalT - params.playerT;
  if (params.stealCooldownSec > 0) {
    // During steal breakaway grace, surge visibly ahead into the player's forward sightline so the chase feels thrilling
    const breakawayLeadT = CARGO_CARRIER_DESIRED_AHEAD_T + 0.0055;
    const floorSpeed =
      gapT < breakawayLeadT
        ? Math.max(params.baseRivalSpeedKmh, params.playerSpeedKmh * 1.2)
        : params.baseRivalSpeedKmh;
    return {
      targetSpeedKmh: floorSpeed,
      formationLocked: false,
    };
  }
  if (gapT > CARGO_LOCK_ENGAGE_GAP_T) {
    return {
      targetSpeedKmh: params.baseRivalSpeedKmh,
      formationLocked: false,
    };
  }

  // Desired visual lead (~5% sightline right in front of the player's nose: rival ~41m ahead, towed cargo ~29m ahead, 100% visible!)
  const desiredGapT = CARGO_CARRIER_DESIRED_AHEAD_T;
  const gapError = desiredGapT - gapT; // <0 when rival is too far ahead -> slow down; >0 when player closes in -> match/pace slightly ahead!
  const minSpeed = Math.max(180, params.playerSpeedKmh * 0.78);
  const maxSpeed = params.playerSpeedKmh * (gapT < CARGO_CARRIER_MIN_AHEAD_T ? 1.24 : 1.14);
  // Smooth deadband around desiredGapT so tiny sub-meter differences stay 100% locked at playerSpeedKmh
  const deadband = 0.00045;
  const adjError =
    Math.abs(gapError) <= deadband
      ? 0
      : gapError - Math.sign(gapError) * deadband;
  const speedCorrection = Math.max(-130, Math.min(165, adjError * 16500));
  const targetSpeedKmh = Math.max(minSpeed, Math.min(maxSpeed, params.playerSpeedKmh + speedCorrection));
  return {
    targetSpeedKmh,
    formationLocked: true,
  };
}

/**
 * Hard forward-visibility invariant for a cargo-carrying rival:
 * As long as a rival carries the cargo, they (and the towed cargo crate) NEVER fall behind
 * the player regardless of plane upgrades or boost — once caught, they stay ~5% right in front
 * of the player's nose so the cargo is ALWAYS clearly visible when pressing [SHIFT]!
 */
export function enforceCargoCarrierAheadOfPlayer(params: {
  carrier: CargoCarrier;
  playerT: number;
  rivalT: number;
  playerSpeedKmh: number;
  rivalSpeedKmh: number;
}): { enforcedRivalT: number; enforcedRivalSpeedKmh: number; pinnedAhead: boolean } {
  if (params.carrier !== 'rival') {
    return {
      enforcedRivalT: params.rivalT,
      enforcedRivalSpeedKmh: params.rivalSpeedKmh,
      pinnedAhead: false,
    };
  }
  const minAheadT = Math.min(0.994, params.playerT + CARGO_CARRIER_MIN_AHEAD_T);
  if (params.rivalT < minAheadT) {
    return {
      enforcedRivalT: minAheadT,
      enforcedRivalSpeedKmh: Math.max(params.rivalSpeedKmh, params.playerSpeedKmh * 1.02),
      pinnedAhead: true,
    };
  }
  return {
    enforcedRivalT: params.rivalT,
    enforcedRivalSpeedKmh: params.rivalSpeedKmh,
    pinnedAhead: false,
  };
}

/**
 * Computes the immediate forward breakaway state when a rival steals the player's cargo,
 * placing the thief visibly ahead inside the player's forward sightline with a surging speed
 * so the cargo NEVER vanishes behind or off-screen and the player feels the chase thrill.
 */
export function computeRivalStealBreakawayState(params: {
  playerT: number;
  playerOffsetX: number;
  playerOffsetY: number;
  playerSpeedKmh: number;
  rivalT: number;
  sideSign: -1 | 1;
}): {
  targetT: number;
  targetOffsetX: number;
  targetOffsetY: number;
  breakawaySpeedKmh: number;
} {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  return {
    targetT: Math.min(0.992, Math.max(params.rivalT, params.playerT + 0.0044)),
    targetOffsetX: clamp(params.playerOffsetX + params.sideSign * 9.5, -30, 30),
    targetOffsetY: clamp(params.playerOffsetY + 2.2, -16, 18),
    breakawaySpeedKmh: Math.max(params.playerSpeedKmh * 1.24, 540),
  };
}

/**
 * Keeps the cargo-carrying rival locked on the same line once the player catches up:
 * the rival cannot pull ahead/outrun the player, and the player cannot accidentally blast past
 * without pressing [SHIFT] to intercept the cargo.
 */
export function applyCargoCatchUpLock(params: {
  carrier: CargoCarrier;
  playerT: number;
  rivalT: number;
  playerSpeedKmh: number;
  rivalSpeedKmh: number;
  stealCooldownSec: number;
  dt?: number;
}): { lockedRivalT: number; formationLocked: boolean; lockedRivalSpeedKmh: number } {
  if (params.carrier !== 'rival' || params.stealCooldownSec > 0) {
    return {
      lockedRivalT: params.rivalT,
      formationLocked: false,
      lockedRivalSpeedKmh: params.rivalSpeedKmh,
    };
  }
  const gapT = params.rivalT - params.playerT;
  if (gapT <= CARGO_LOCK_ENGAGE_GAP_T && gapT >= CARGO_LOCK_BEHIND_GAP_T) {
    const targetT = Math.min(0.994, params.playerT + CARGO_LOCK_TRAIL_GAP_T);
    if (gapT <= CARGO_LOCK_HOLD_GAP_T) {
      // Smoothly ease into the exact formation lead when dt is provided so the rival NEVER teleports/shudders
      const lockedT =
        typeof params.dt === 'number' && params.dt > 0
          ? params.rivalT + (targetT - params.rivalT) * (1 - Math.exp(-4.5 * Math.min(0.1, params.dt)))
          : targetT;
      return {
        lockedRivalT: lockedT,
        formationLocked: true,
        lockedRivalSpeedKmh: params.playerSpeedKmh,
      };
    }
    return {
      lockedRivalT: params.rivalT,
      formationLocked: true,
      lockedRivalSpeedKmh: Math.min(params.rivalSpeedKmh, params.playerSpeedKmh * 0.88),
    };
  }
  return {
    lockedRivalT: params.rivalT,
    formationLocked: false,
    lockedRivalSpeedKmh: params.rivalSpeedKmh,
  };
}

/**
 * Evaluates whether the player is right inside the Shift-interception pocket behind/beside the cargo-carrying rival.
 */
export function evaluateCargoInterceptPrompt(params: {
  carrier: CargoCarrier;
  collected: boolean;
  stealCooldownSec: number;
  distToCarrierRival: number;
  formationLocked?: boolean;
  rivalAheadOfPlayer?: boolean;
  cargoVisibleOnScreen?: boolean;
}): CargoGrabPromptInfo {
  if (params.collected || params.carrier !== 'rival') {
    return { canIntercept: false, distM: Infinity };
  }
  const aheadOk = params.rivalAheadOfPlayer !== false;
  const visibleOk = params.cargoVisibleOnScreen !== false;
  if (
    aheadOk &&
    visibleOk &&
    params.stealCooldownSec <= 0 &&
    (params.formationLocked || params.distToCarrierRival <= PLAYER_RIVAL_INTERCEPT_RADIUS)
  ) {
    return { canIntercept: true, distM: Math.round(params.distToCarrierRival) };
  }
  return { canIntercept: false, distM: Math.round(params.distToCarrierRival) };
}

/**
 * Ensures the player can ALWAYS catch up to a rival carrying the cargo — even without boost!
 */
export function computeCargoCarrierRivalSpeedKmh(params: {
  baseTargetKmh: number;
  rivalT: number;
  playerT: number;
  playerTopSpeedKmh: number;
  playerBoostSpeedKmh: number;
}): number {
  const gapT = params.rivalT - params.playerT; // >0 means rival is ahead of player
  const farCatchCap = params.playerTopSpeedKmh * 0.89;
  const midCatchCap = params.playerTopSpeedKmh * 0.925;
  const closeDuelCap = params.playerTopSpeedKmh * 0.955;

  let desired = params.baseTargetKmh;
  if (gapT > 0.032) {
    // Carrier is noticeably ahead -> clearly slower than player cruise so player steadily reels them in!
    desired = Math.min(desired, farCatchCap);
  } else if (gapT > 0.01) {
    // Closing into sightline -> steady catchable pace
    desired = Math.min(desired, midCatchCap);
  } else if (gapT >= -0.01) {
    // Side-by-side intercept window -> matched pace so player can press Shift cleanly!
    desired = Math.min(Math.max(desired, params.playerTopSpeedKmh * 0.88), closeDuelCap);
  } else {
    // Player is ahead of carrier -> carrier pushes modestly to stay in the race
    desired = Math.min(Math.max(desired, params.playerTopSpeedKmh * 0.97), params.playerBoostSpeedKmh * 0.88);
  }
  return desired;
}

/**
 * Subtle player speed moderation (~0.87x–0.92x) ONLY when catching up right inside the
 * Shift-interception pocket behind a cargo-carrying rival (and not boosting), so the player
 * doesn't overshoot the thief in a split second and has a clean window to hit [SHIFT]!
 */
export function computePlayerInterceptPaceFactor(params: {
  carrier: CargoCarrier;
  playerBoosting: boolean;
  distToCarrierRival: number;
  rivalAheadOfPlayer: boolean;
}): number {
  if (params.carrier !== 'rival' || params.playerBoosting || !params.rivalAheadOfPlayer) {
    return 1.0;
  }
  if (params.distToCarrierRival <= PLAYER_RIVAL_INTERCEPT_RADIUS && params.distToCarrierRival >= 16) {
    // Smoothly ease speed by up to 12% inside the intercept window so the player holds formation & presses Shift!
    const closeness = 1 - params.distToCarrierRival / PLAYER_RIVAL_INTERCEPT_RADIUS;
    return 1.0 - 0.06 - closeness * 0.06; // 0.94 down to 0.88
  }
  return 1.0;
}

/**
 * Balanced hunter speed boost when a nearby rival tries to intercept the player's cargo.
 */
export function computeCargoHunterSpeedBonusKmh(params: {
  rivalT: number;
  playerT: number;
  playerBoosting: boolean;
  isPrimaryHunter: boolean;
}): number {
  if (!params.isPrimaryHunter) return 0;
  // Final 10% finish sprint: rivals cannot surge to overtake or contest the player's cargo!
  if (params.playerT >= FINAL_SPRINT_CARGO_LOCK_T) return 0;
  const behindT = params.playerT - params.rivalT;
  if (behindT > 0.002 && behindT < 0.085) {
    return params.playerBoosting ? 24 : 58;
  }
  if (behindT <= 0.002 && behindT > -0.025) {
    return -18;
  }
  return 0;
}

/**
 * Deterministic pure state machine for Cargo Towing, Visible Platform Fly-Through Raids,
 * Automatic Cargo Pickup on Rival Takedown, and Shift-Key Mid-Flight Interception.
 */
export function stepCargoTowInterception(
  prev: CargoInterceptionState,
  input: CargoInterceptionStepInput
): { state: CargoInterceptionState; events: CargoInterceptionEvents } {
  const dt = Math.max(0, Math.min(0.2, input.dt));
  const events: CargoInterceptionEvents = {
    playerGrabbedFromPlatform: false,
    rivalGrabbedFromPlatform: false,
    rivalStoleFromPlayer: false,
    playerRecapturedFromRival: false,
  };

  const next: CargoInterceptionState = {
    ...prev,
    stealCooldownSec: Math.max(0, prev.stealCooldownSec - dt),
  };

  if (next.carrier === 'platform') {
    // 1. Player grabs cargo cleanly when flying into the platform vault
    if (input.playerDistToPlatform <= input.platformCaptureRadius) {
      next.carrier = 'player';
      next.carrierRivalId = null;
      next.stealPressure = 0;
      next.stealCooldownSec = PLAYER_GRAB_GRACE_SEC;
      events.playerGrabbedFromPlatform = true;
      return { state: next, events };
    }

    // 2. Rival ONLY grabs cargo when physically flying RIGHT THROUGH the cargo vault on the platform!
    let snatchRival: CargoInterceptionRivalSample | null = null;
    let bestDist = RIVAL_PLATFORM_PHYSICAL_TOUCH_RADIUS;
    for (const r of input.rivals) {
      if (!r.alive) continue;
      if (r.distToPlatform <= bestDist) {
        bestDist = r.distToPlatform;
        snatchRival = r;
      }
    }
    if (snatchRival) {
      next.carrier = 'rival';
      next.carrierRivalId = snatchRival.id;
      next.stealPressure = 0;
      next.stealCooldownSec = RIVAL_STEAL_PROX_COOLDOWN_SEC;
      events.rivalGrabbedFromPlatform = true;
      return { state: next, events };
    }

    return { state: next, events };
  }

  if (next.carrier === 'player') {
    // Final 10% finish sprint protection: rivals cannot contest or steal cargo once player is within 10% of the portal!
    if (isPlayerInFinalCargoSprint('player', input.playerT)) {
      next.stealPressure = Math.max(0, next.stealPressure - 90 * dt);
      return { state: next, events };
    }

    let closestId: number | null = null;
    let closestDist = Infinity;
    for (const r of input.rivals) {
      if (!r.alive) continue;
      if (r.distToPlayer < closestDist) {
        closestDist = r.distToPlayer;
        closestId = r.id;
      }
    }

    if (next.stealCooldownSec <= 0) {
      let pressureGain = 0;
      let stealerId: number | null = null;

      if (closestId !== null && closestDist <= RIVAL_CONTEST_RADIUS) {
        const closeness = 1 - Math.min(1, closestDist / RIVAL_CONTEST_RADIUS);
        const baseRate = 48 + closeness * 46;
        pressureGain += baseRate * (input.playerBoosting ? 0.58 : 1.0) * dt;
        stealerId = closestId;
      }

      if (input.rivalHitPlayerClose && (input.closestThreatRivalId !== null || closestId !== null)) {
        pressureGain += input.playerBoosting ? 24 : 38;
        stealerId = input.closestThreatRivalId ?? closestId;
      }

      if (pressureGain > 0 && stealerId !== null) {
        next.stealPressure = Math.min(100, next.stealPressure + pressureGain);
        if (next.stealPressure >= 100) {
          next.carrier = 'rival';
          next.carrierRivalId = stealerId;
          next.stealPressure = 0;
          next.stealCooldownSec = RIVAL_STEAL_PROX_COOLDOWN_SEC;
          next.stealsSuffered += 1;
          events.rivalStoleFromPlayer = true;
          return { state: next, events };
        }
      } else {
        next.stealPressure = Math.max(0, next.stealPressure - (input.playerBoosting ? 50 : 32) * dt);
      }
    } else {
      next.stealPressure = Math.max(0, next.stealPressure - 45 * dt);
    }

    return { state: next, events };
  }

  // next.carrier === 'rival'
  // 1. Shooting down or landing a direct hit on the cargo-carrying rival AUTOMATICALLY picks up the cargo!
  // 2. Catching up into formation lock (or within intercept radius) while cargo is visibly ahead & on-screen and pressing [SHIFT] intercepts the cargo!
  const aheadOk = input.rivalAheadOfPlayer !== false;
  const visibleOk = input.cargoVisibleOnScreen !== false;
  const shiftIntercept =
    input.playerInterceptPressed &&
    aheadOk &&
    visibleOk &&
    next.stealCooldownSec <= 0 &&
    (Boolean(input.formationLocked) || input.distToCarrierRival <= PLAYER_RIVAL_INTERCEPT_RADIUS);

  if (input.carrierRivalDowned || input.playerHitCarrierRival || shiftIntercept) {
    next.carrier = 'player';
    next.carrierRivalId = null;
    next.stealPressure = 0;
    next.stealCooldownSec = PLAYER_GRAB_GRACE_SEC;
    next.recapturesCount += 1;
    events.playerRecapturedFromRival = true;
  }

  return { state: next, events };
}
