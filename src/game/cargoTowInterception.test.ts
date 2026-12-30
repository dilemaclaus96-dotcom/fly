import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCargoCatchUpLock,
  CARGO_CARRIER_DESIRED_AHEAD_T,
  CARGO_CARRIER_MIN_AHEAD_T,
  CARGO_LOCK_TRAIL_GAP_T,
  CARGO_RAIDER_VARIATIONS,
  type CargoInterceptionState,
  clampRivalDuringPlayerFinalCargoSprint,
  computeCargoCarrierRivalSpeedKmh,
  computeCargoHunterSpeedBonusKmh,
  computePlayerInterceptPaceFactor,
  computeRivalCargoLiftState,
  computeRivalPlatformFlyoverOffset,
  computeRivalStealBreakawayState,
  computeSmoothCargoCatchUpSpeedKmh,
  createInitialCargoInterceptionState,
  enforceCargoCarrierAheadOfPlayer,
  evaluateCargoInterceptPrompt,
  FINAL_SPRINT_CARGO_LOCK_T,
  FINAL_SPRINT_RIVAL_TRAIL_GAP_T,
  isPlayerInFinalCargoSprint,
  PLAYER_GRAB_GRACE_SEC,
  PLAYER_RIVAL_INTERCEPT_RADIUS,
  RIVAL_CARGO_TOW_SCALE,
  RIVAL_PLATFORM_FLYOVER_CLEARANCE_Y,
  RIVAL_PLATFORM_PHYSICAL_TOUCH_RADIUS,
  RIVAL_POST_GRAB_CLIMBOUT_SEC,
  RIVAL_PREHOOK_BEAM_RADIUS,
  resolveCargoFormationSideSign,
  selectCargoRaiderVariation,
  shouldShowCargoPointerArrow,
  stepCargoTowInterception,
} from './cargoTowInterception';

test('defines exactly 15 distinct cargo raider variations across aircraft and approach trajectories', () => {
  assert.equal(CARGO_RAIDER_VARIATIONS.length, 15);
  const ids = new Set(CARGO_RAIDER_VARIATIONS.map((v) => v.id));
  const codes = new Set(CARGO_RAIDER_VARIATIONS.map((v) => v.code));
  assert.equal(ids.size, 15);
  assert.equal(codes.size, 15);
  assert.notEqual(selectCargoRaiderVariation(1, 0).id, selectCargoRaiderVariation(1, 1).id);
});

test('red arrow visibility: visible on platform & rival carrier, hidden on player & collected', () => {
  assert.equal(shouldShowCargoPointerArrow('platform', false), true);
  assert.equal(shouldShowCargoPointerArrow('rival', false), true);
  assert.equal(shouldShowCargoPointerArrow('player', false), false);
  assert.equal(shouldShowCargoPointerArrow('platform', true), false);
  assert.equal(shouldShowCargoPointerArrow('rival', true), false);
});

test('player grabs cargo from platform cleanly and receives fair steal grace period', () => {
  const init = createInitialCargoInterceptionState();
  const res = stepCargoTowInterception(init, {
    dt: 0.016,
    playerT: 0.34,
    platformT: 0.34,
    playerDistToPlatform: 42,
    platformCaptureRadius: 96,
    playerInterceptPressed: false,
    playerBoosting: false,
    rivalHitPlayerClose: false,
    closestThreatRivalId: null,
    playerHitCarrierRival: false,
    distToCarrierRival: Infinity,
    carrierRivalDowned: false,
    rivals: [],
  });
  assert.equal(res.state.carrier, 'player');
  assert.equal(res.events.playerGrabbedFromPlatform, true);
  assert.equal(res.state.stealCooldownSec, PLAYER_GRAB_GRACE_SEC);
});

test('rival only grabs cargo from platform when physically flying through the cargo vault', () => {
  const init = createInitialCargoInterceptionState();
  const farPass = stepCargoTowInterception(init, {
    dt: 0.05,
    playerT: 0.25,
    platformT: 0.34,
    playerDistToPlatform: 420,
    platformCaptureRadius: 96,
    playerInterceptPressed: false,
    playerBoosting: false,
    rivalHitPlayerClose: false,
    closestThreatRivalId: null,
    playerHitCarrierRival: false,
    distToCarrierRival: Infinity,
    carrierRivalDowned: false,
    rivals: [{ id: 2, alive: true, splineT: 0.34, distToPlayer: 400, distToPlatform: 60 }],
  });
  assert.equal(farPass.state.carrier, 'platform');

  const physicalPass = stepCargoTowInterception(farPass.state, {
    dt: 0.05,
    playerT: 0.26,
    platformT: 0.34,
    playerDistToPlatform: 380,
    platformCaptureRadius: 96,
    playerInterceptPressed: false,
    playerBoosting: false,
    rivalHitPlayerClose: false,
    closestThreatRivalId: null,
    playerHitCarrierRival: false,
    distToCarrierRival: Infinity,
    carrierRivalDowned: false,
    rivals: [
      {
        id: 2,
        alive: true,
        splineT: 0.34,
        distToPlayer: 360,
        distToPlatform: RIVAL_PLATFORM_PHYSICAL_TOUCH_RADIUS - 3,
      },
    ],
  });
  assert.equal(physicalPass.state.carrier, 'rival');
  assert.equal(physicalPass.state.carrierRivalId, 2);
  assert.equal(physicalPass.events.rivalGrabbedFromPlatform, true);
});

test('shooting down cargo-carrying rival automatically picks up cargo onto player', () => {
  const rivalCarrying: CargoInterceptionState = {
    ...createInitialCargoInterceptionState(),
    carrier: 'rival',
    carrierRivalId: 3,
    stealCooldownSec: 0,
  };

  const takedown = stepCargoTowInterception(rivalCarrying, {
    dt: 0.05,
    playerT: 0.48,
    platformT: 0.34,
    playerDistToPlatform: 500,
    platformCaptureRadius: 96,
    playerInterceptPressed: false,
    playerBoosting: false,
    rivalHitPlayerClose: false,
    closestThreatRivalId: null,
    playerHitCarrierRival: true,
    distToCarrierRival: 180,
    carrierRivalDowned: true,
    rivals: [],
  });
  assert.equal(takedown.state.carrier, 'player');
  assert.equal(takedown.state.carrierRivalId, null);
  assert.equal(takedown.events.playerRecapturedFromRival, true);
  assert.equal(takedown.state.recapturesCount, 1);
  assert.equal(shouldShowCargoPointerArrow(takedown.state.carrier, false), false);
});

test('catching up to cargo-carrying rival shows Shift prompt and pressing Shift intercepts cargo', () => {
  const rivalCarrying: CargoInterceptionState = {
    ...createInitialCargoInterceptionState(),
    carrier: 'rival',
    carrierRivalId: 4,
    stealCooldownSec: 0,
  };

  const prompt = evaluateCargoInterceptPrompt({
    carrier: rivalCarrying.carrier,
    collected: false,
    stealCooldownSec: 0,
    distToCarrierRival: PLAYER_RIVAL_INTERCEPT_RADIUS - 20,
  });
  assert.equal(prompt.canIntercept, true);

  // Without pressing Shift, cargo stays with rival so Shift feels deliberate
  const noShift = stepCargoTowInterception(rivalCarrying, {
    dt: 0.05,
    playerT: 0.52,
    platformT: 0.34,
    playerDistToPlatform: 600,
    platformCaptureRadius: 96,
    playerInterceptPressed: false,
    playerBoosting: false,
    rivalHitPlayerClose: false,
    closestThreatRivalId: null,
    playerHitCarrierRival: false,
    distToCarrierRival: 65,
    carrierRivalDowned: false,
    rivals: [{ id: 4, alive: true, splineT: 0.52, distToPlayer: 65, distToPlatform: 600 }],
  });
  assert.equal(noShift.state.carrier, 'rival');

  // Pressing Shift immediately intercepts cargo!
  const withShift = stepCargoTowInterception(noShift.state, {
    dt: 0.05,
    playerT: 0.52,
    platformT: 0.34,
    playerDistToPlatform: 600,
    platformCaptureRadius: 96,
    playerInterceptPressed: true,
    playerBoosting: false,
    rivalHitPlayerClose: false,
    closestThreatRivalId: null,
    playerHitCarrierRival: false,
    distToCarrierRival: 65,
    carrierRivalDowned: false,
    rivals: [{ id: 4, alive: true, splineT: 0.52, distToPlayer: 65, distToPlatform: 600 }],
  });
  assert.equal(withShift.state.carrier, 'player');
  assert.equal(withShift.events.playerRecapturedFromRival, true);
});

test('carrier rival stays reliably catchable and player approach pace eases gently inside intercept pocket', () => {
  const farCarrierSpeed = computeCargoCarrierRivalSpeedKmh({
    baseTargetKmh: 760,
    rivalT: 0.56,
    playerT: 0.45,
    playerTopSpeedKmh: 620,
    playerBoostSpeedKmh: 780,
  });
  assert.ok(farCarrierSpeed <= 620 * 0.9, `Expected catchable carrier speed <= 558, got ${farCarrierSpeed}`);

  const approachPace = computePlayerInterceptPaceFactor({
    carrier: 'rival',
    playerBoosting: false,
    distToCarrierRival: 72,
    rivalAheadOfPlayer: true,
  });
  assert.ok(approachPace < 0.95 && approachPace >= 0.87, `Expected gentle pace ease, got ${approachPace}`);

  const normalPace = computePlayerInterceptPaceFactor({
    carrier: 'rival',
    playerBoosting: false,
    distToCarrierRival: 260,
    rivalAheadOfPlayer: true,
  });
  assert.equal(normalPace, 1.0);

  const hunterBoost = computeCargoHunterSpeedBonusKmh({
    rivalT: 0.42,
    playerT: 0.45,
    playerBoosting: false,
    isPrimaryHunter: true,
  });
  assert.ok(hunterBoost > 40);
});

test('catching up locks cargo-carrying rival on the same line, guarantees Shift prompt, and releases on Shift', () => {
  assert.ok(RIVAL_CARGO_TOW_SCALE >= 0.20, `Expected natural rival tow scale >= 0.20, got ${RIVAL_CARGO_TOW_SCALE}`);

  // When player closes right up to the carrier rival, rival locks onto the exact same line (cannot pull ahead)
  const lockClose = applyCargoCatchUpLock({
    carrier: 'rival',
    playerT: 0.50,
    rivalT: 0.504,
    playerSpeedKmh: 580,
    rivalSpeedKmh: 650,
    stealCooldownSec: 0,
  });
  assert.equal(lockClose.formationLocked, true);
  assert.ok(Math.abs(lockClose.lockedRivalT - (0.50 + CARGO_LOCK_TRAIL_GAP_T)) < 1e-6);
  assert.equal(lockClose.lockedRivalSpeedKmh, 580);

  // Even if player tries to pass rival without pressing Shift, rival stays pinned on the same line slightly ahead
  const lockTryPass = applyCargoCatchUpLock({
    carrier: 'rival',
    playerT: 0.51,
    rivalT: 0.505,
    playerSpeedKmh: 620,
    rivalSpeedKmh: 590,
    stealCooldownSec: 0,
  });
  assert.equal(lockTryPass.formationLocked, true);
  assert.ok(lockTryPass.lockedRivalT > 0.51);

  // Formation lock guarantees the Shift prompt appears and Shift immediately intercepts cargo
  const prompt = evaluateCargoInterceptPrompt({
    carrier: 'rival',
    collected: false,
    stealCooldownSec: 0,
    distToCarrierRival: PLAYER_RIVAL_INTERCEPT_RADIUS + 40,
    formationLocked: true,
  });
  assert.equal(prompt.canIntercept, true);

  const rivalCarrying: CargoInterceptionState = {
    ...createInitialCargoInterceptionState(),
    carrier: 'rival',
    carrierRivalId: 2,
    stealCooldownSec: 0,
  };
  const intercepted = stepCargoTowInterception(rivalCarrying, {
    dt: 0.016,
    playerT: 0.51,
    platformT: 0.34,
    playerDistToPlatform: 500,
    platformCaptureRadius: 96,
    playerInterceptPressed: true,
    playerBoosting: false,
    rivalHitPlayerClose: false,
    closestThreatRivalId: null,
    playerHitCarrierRival: false,
    distToCarrierRival: PLAYER_RIVAL_INTERCEPT_RADIUS + 20,
    carrierRivalDowned: false,
    formationLocked: true,
    rivals: [{ id: 2, alive: true, splineT: 0.5128, distToPlayer: 155, distToPlatform: 500 }],
  });
  assert.equal(intercepted.state.carrier, 'player');
  assert.equal(intercepted.events.playerRecapturedFromRival, true);
});

test('final 10% finish sprint protects player carrying cargo from overtakes and steals', () => {
  assert.equal(FINAL_SPRINT_CARGO_LOCK_T, 0.90);
  assert.equal(isPlayerInFinalCargoSprint('player', 0.899), false);
  assert.equal(isPlayerInFinalCargoSprint('rival', 0.94), false);
  assert.equal(isPlayerInFinalCargoSprint('player', 0.90), true);
  assert.equal(isPlayerInFinalCargoSprint('player', 0.96), true);

  // Hunter speed bonus drops to 0 in the final 10%
  assert.equal(
    computeCargoHunterSpeedBonusKmh({
      rivalT: 0.89,
      playerT: 0.91,
      playerBoosting: false,
      isPrimaryHunter: true,
    }),
    0
  );

  // A rival trying to pull abreast or overtake is strictly held behind playerT - trail gap
  const clamped = clampRivalDuringPlayerFinalCargoSprint({
    carrier: 'player',
    playerT: 0.92,
    rivalT: 0.922,
    playerSpeedKmh: 540,
    rivalSpeedKmh: 620,
    dt: 0.016,
  });
  assert.equal(clamped.protectedSprint, true);
  assert.ok(clamped.clampedRivalT <= 0.92 - FINAL_SPRINT_RIVAL_TRAIL_GAP_T + 1e-6);
  assert.ok(clamped.clampedRivalSpeedKmh < 540);

  // A rival already slightly ahead when player enters final 10% with cargo eases back smoothly
  const easedBack = clampRivalDuringPlayerFinalCargoSprint({
    carrier: 'player',
    playerT: 0.91,
    rivalT: 0.935,
    playerSpeedKmh: 540,
    rivalSpeedKmh: 580,
    dt: 0.05,
  });
  assert.equal(easedBack.protectedSprint, true);
  assert.ok(easedBack.clampedRivalT < 0.935);
  assert.ok(easedBack.clampedRivalSpeedKmh < 540);

  // Even if a rival is right next to the player and lands a shot in the final 10%, cargo cannot be stolen
  const playerHolding: CargoInterceptionState = {
    ...createInitialCargoInterceptionState(),
    carrier: 'player',
    stealPressure: 85,
    stealCooldownSec: 0,
  };
  const shielded = stepCargoTowInterception(playerHolding, {
    dt: 0.1,
    playerT: 0.92,
    platformT: 0.34,
    playerDistToPlatform: 2000,
    platformCaptureRadius: 96,
    playerInterceptPressed: false,
    playerBoosting: false,
    rivalHitPlayerClose: true,
    closestThreatRivalId: 1,
    playerHitCarrierRival: false,
    distToCarrierRival: Infinity,
    carrierRivalDowned: false,
    rivals: [{ id: 1, alive: true, splineT: 0.905, distToPlayer: 8, distToPlatform: 2000 }],
  });
  assert.equal(shielded.state.carrier, 'player');
  assert.equal(shielded.events.rivalStoleFromPlayer, false);
  assert.ok(shielded.state.stealPressure < 85);
});

test('rival cargo pickup lifts crate physically off pad at near-full scale before smoothly reeling into tow', () => {
  assert.ok(RIVAL_PREHOOK_BEAM_RADIUS > RIVAL_PLATFORM_PHYSICAL_TOUCH_RADIUS);
  const start = computeRivalCargoLiftState(0, 1.0);
  const midLift = computeRivalCargoLiftState(0.32, 1.0);
  const midReel = computeRivalCargoLiftState(0.68, 1.0);
  const settled = computeRivalCargoLiftState(1.0, 1.0);

  // Phase 1: stays large (>= 80% scale) while visibly rising UP off the platform!
  assert.equal(start.scale, 1.0);
  assert.ok(midLift.scale >= 0.80, `Expected near-full scale during lift phase, got ${midLift.scale}`);
  assert.ok(midLift.liftArcHeight >= 5.0, `Expected visible upward lift arc, got ${midLift.liftArcHeight}`);
  assert.ok(midLift.reelBlend < 0.35, `Crate should lift vertically first before zipping into tow`);

  // Phase 2: smoothly transitions to full tow scale & position
  assert.ok(midReel.scale < midLift.scale && midReel.scale > RIVAL_CARGO_TOW_SCALE);
  assert.ok(Math.abs(settled.scale - RIVAL_CARGO_TOW_SCALE) < 1e-6);
  assert.equal(settled.reelBlend, 1);
  assert.equal(settled.liftArcHeight, 0);
});

test('formation side hysteresis prevents rival carrier from flipping left-right near track center', () => {
  // Small oscillations around offsetX = 0 must preserve previous side sign without jitter
  assert.equal(resolveCargoFormationSideSign(4, 1), 1);
  assert.equal(resolveCargoFormationSideSign(-4, 1), 1);
  assert.equal(resolveCargoFormationSideSign(18, -1), -1);
  assert.equal(resolveCargoFormationSideSign(-18, 1), 1);
  // Crossing decisively past threshold flips cleanly to the opposite side
  assert.equal(resolveCargoFormationSideSign(26, 1), -1);
  assert.equal(resolveCargoFormationSideSign(-26, -1), 1);

  // Smooth dt catch-up lock converges gradually instead of teleporting in one tick
  const smooth = applyCargoCatchUpLock({
    carrier: 'rival',
    playerT: 0.50,
    rivalT: 0.506,
    playerSpeedKmh: 580,
    rivalSpeedKmh: 640,
    stealCooldownSec: 0,
    dt: 0.016,
  });
  assert.equal(smooth.formationLocked, true);
  const targetT = 0.50 + CARGO_LOCK_TRAIL_GAP_T;
  assert.ok(smooth.lockedRivalT < 0.506 && smooth.lockedRivalT > targetT);
});

test('velocity-matching cargo catch-up slows rival smoothly and holds steady pace with zero oscillation', () => {
  // Outside engagement distance -> not locked, preserves target speed
  const far = computeSmoothCargoCatchUpSpeedKmh({
    carrier: 'rival',
    playerT: 0.50,
    rivalT: 0.54,
    playerSpeedKmh: 600,
    baseRivalSpeedKmh: 540,
    stealCooldownSec: 0,
  });
  assert.equal(far.formationLocked, false);
  assert.equal(far.targetSpeedKmh, 540);

  // Within catch-up pocket ahead of desired gap -> smoothly slows below player speed without stopping
  const ahead = computeSmoothCargoCatchUpSpeedKmh({
    carrier: 'rival',
    playerT: 0.50,
    rivalT: 0.509,
    playerSpeedKmh: 600,
    baseRivalSpeedKmh: 650,
    stealCooldownSec: 0,
  });
  assert.equal(ahead.formationLocked, true);
  assert.ok(
    ahead.targetSpeedKmh < 600 && ahead.targetSpeedKmh >= 600 * 0.78,
    `Expected smooth deceleration in [468, 600), got ${ahead.targetSpeedKmh}`
  );

  // Inside steady deadband -> holds exact player speed (zero back-and-forth jitter)
  const steady = computeSmoothCargoCatchUpSpeedKmh({
    carrier: 'rival',
    playerT: 0.50,
    rivalT: 0.50 + CARGO_CARRIER_DESIRED_AHEAD_T,
    playerSpeedKmh: 600,
    baseRivalSpeedKmh: 650,
    stealCooldownSec: 0,
  });
  assert.equal(steady.formationLocked, true);
  assert.equal(steady.targetSpeedKmh, 600);

  // If player creeps too close -> paces smoothly ahead so cargo stays visible right in front of player
  const close = computeSmoothCargoCatchUpSpeedKmh({
    carrier: 'rival',
    playerT: 0.50,
    rivalT: 0.5005,
    playerSpeedKmh: 600,
    baseRivalSpeedKmh: 540,
    stealCooldownSec: 0,
  });
  assert.equal(close.formationLocked, true);
  assert.ok(
    close.targetSpeedKmh > 600 && close.targetSpeedKmh <= 600 * 1.24,
    `Expected forward pace in (600, 744], got ${close.targetSpeedKmh}`
  );
});

test('cargo-carrying rival NEVER falls behind player and Shift prompt only shows when cargo is visibly ahead', () => {
  // Even if player blasts forward at 920 km/h boost, rival is pinned visibly ahead of player's nose
  const pinned = enforceCargoCarrierAheadOfPlayer({
    carrier: 'rival',
    playerT: 0.55,
    rivalT: 0.542,
    playerSpeedKmh: 920,
    rivalSpeedKmh: 640,
  });
  assert.equal(pinned.pinnedAhead, true);
  assert.ok(
    pinned.enforcedRivalT >= 0.55 + CARGO_CARRIER_MIN_AHEAD_T - 1e-6,
    `Expected rival pinned >= ${0.55 + CARGO_CARRIER_MIN_AHEAD_T}, got ${pinned.enforcedRivalT}`
  );
  assert.ok(pinned.enforcedRivalSpeedKmh > 920);

  // When rival is already comfortably ahead, leave splineT untouched
  const alreadyAhead = enforceCargoCarrierAheadOfPlayer({
    carrier: 'rival',
    playerT: 0.55,
    rivalT: 0.58,
    playerSpeedKmh: 620,
    rivalSpeedKmh: 540,
  });
  assert.equal(alreadyAhead.pinnedAhead, false);
  assert.equal(alreadyAhead.enforcedRivalT, 0.58);

  // Shift prompt MUST stay hidden if rival is behind the player (not visibly in front)
  const hiddenBehind = evaluateCargoInterceptPrompt({
    carrier: 'rival',
    collected: false,
    stealCooldownSec: 0,
    distToCarrierRival: 45,
    formationLocked: true,
    rivalAheadOfPlayer: false,
  });
  assert.equal(hiddenBehind.canIntercept, false);

  // Shift prompt MUST also stay hidden if towed cargo is off-screen (even when close!)
  const hiddenOffScreen = evaluateCargoInterceptPrompt({
    carrier: 'rival',
    collected: false,
    stealCooldownSec: 0,
    distToCarrierRival: 45,
    formationLocked: true,
    rivalAheadOfPlayer: true,
    cargoVisibleOnScreen: false,
  });
  assert.equal(hiddenOffScreen.canIntercept, false);
});

test('when rival steals cargo from player, thief immediately breaks away visibly ahead in forward sightline', () => {
  const breakaway = computeRivalStealBreakawayState({
    playerT: 0.42,
    playerOffsetX: 6,
    playerOffsetY: -2,
    playerSpeedKmh: 580,
    rivalT: 0.415,
    sideSign: 1,
  });
  assert.ok(breakaway.targetT >= 0.42 + 0.0044 - 1e-6);
  assert.ok(Math.abs(breakaway.targetOffsetX - 6) <= 12);
  assert.ok(Math.abs(breakaway.targetOffsetY - -2) <= 4);
  assert.ok(breakaway.breakawaySpeedKmh >= 580 * 1.24 - 1e-6);

  // During steal cooldown, thief surges ahead when still close to player so player feels the chase
  const surge = computeSmoothCargoCatchUpSpeedKmh({
    carrier: 'rival',
    playerT: 0.42,
    rivalT: 0.425,
    playerSpeedKmh: 580,
    baseRivalSpeedKmh: 560,
    stealCooldownSec: 1.2,
  });
  assert.equal(surge.formationLocked, false);
  assert.ok(surge.targetSpeedKmh >= 580 * 1.2 - 1e-6);

  // Pressing Shift while cargo is off-screen MUST NOT magically intercept it
  const rivalCarrying: CargoInterceptionState = {
    ...createInitialCargoInterceptionState(),
    carrier: 'rival',
    carrierRivalId: 3,
    stealCooldownSec: 0,
  };
  const blocked = stepCargoTowInterception(rivalCarrying, {
    dt: 0.016,
    playerT: 0.45,
    platformT: 0.34,
    playerDistToPlatform: 400,
    platformCaptureRadius: 96,
    playerInterceptPressed: true,
    playerBoosting: false,
    rivalHitPlayerClose: false,
    closestThreatRivalId: null,
    playerHitCarrierRival: false,
    distToCarrierRival: 50,
    carrierRivalDowned: false,
    formationLocked: true,
    rivalAheadOfPlayer: true,
    cargoVisibleOnScreen: false,
    rivals: [{ id: 3, alive: true, splineT: 0.454, distToPlayer: 50, distToPlatform: 400 }],
  });
  assert.equal(blocked.state.carrier, 'rival');
  assert.equal(blocked.events.playerRecapturedFromRival, false);
});

test('rival platform fly-over aligns directly over cargo crate and climbs out smoothly with zero sideways snap', () => {
  assert.ok(RIVAL_PLATFORM_PHYSICAL_TOUCH_RADIUS <= 22, `Expected tight physical flyover touch radius <= 22, got ${RIVAL_PLATFORM_PHYSICAL_TOUCH_RADIUS}`);
  assert.ok(RIVAL_CARGO_TOW_SCALE >= 0.32, `Expected proportional towed cargo scale >= 0.32, got ${RIVAL_CARGO_TOW_SCALE}`);

  const padX = -28;
  const padY = 4;
  // At t === platformT, rival is centered directly over the cargo crate at exact clearance height
  const overPad = computeRivalPlatformFlyoverOffset({
    rivalT: 0.41,
    platformT: 0.41,
    entryLeadT: 0.085,
    padOffsetX: padX,
    padCrateOffsetY: padY,
    baseOffsetX: 22,
    baseOffsetY: -6,
    approachSideOffset: 36,
    approachHeightOffset: 24,
    approachStyle: 'high_dive',
  });
  assert.equal(overPad.active, true);
  assert.ok(Math.abs(overPad.offsetX - padX) < 0.05, `Expected direct lateral alignment over pad, got ${overPad.offsetX}`);
  assert.ok(
    Math.abs(overPad.offsetY - (padY + RIVAL_PLATFORM_FLYOVER_CLEARANCE_Y)) < 0.05,
    `Expected overhead clearance ${padY + RIVAL_PLATFORM_FLYOVER_CLEARANCE_Y}, got ${overPad.offsetY}`
  );

  // Immediately after grab (postGrabElapsedSec = 0), rival starts at EXACT grab position (zero teleport/snap!)
  const grabStart = computeRivalPlatformFlyoverOffset({
    rivalT: 0.411,
    platformT: 0.41,
    entryLeadT: 0.085,
    padOffsetX: padX,
    padCrateOffsetY: padY,
    baseOffsetX: 22,
    baseOffsetY: -6,
    approachSideOffset: 36,
    approachHeightOffset: 24,
    approachStyle: 'high_dive',
    postGrabElapsedSec: 0,
    grabOffsetX: overPad.offsetX,
    grabOffsetY: overPad.offsetY,
  });
  assert.equal(grabStart.active, true);
  assert.ok(Math.abs(grabStart.offsetX - overPad.offsetX) < 1e-6);
  assert.ok(Math.abs(grabStart.offsetY - overPad.offsetY) < 1e-6);

  // Mid climb-out: climbs smoothly upward while staying near the platform axis over the far deck edge
  const midClimb = computeRivalPlatformFlyoverOffset({
    rivalT: 0.415,
    platformT: 0.41,
    entryLeadT: 0.085,
    padOffsetX: padX,
    padCrateOffsetY: padY,
    baseOffsetX: 22,
    baseOffsetY: -6,
    approachSideOffset: 36,
    approachHeightOffset: 24,
    approachStyle: 'high_dive',
    postGrabElapsedSec: RIVAL_POST_GRAB_CLIMBOUT_SEC * 0.35,
    grabOffsetX: overPad.offsetX,
    grabOffsetY: overPad.offsetY,
  });
  assert.equal(midClimb.active, true);
  assert.ok(midClimb.offsetY > overPad.offsetY + 3.5, `Expected upward climb-out, got ${midClimb.offsetY}`);
  assert.ok(Math.abs(midClimb.offsetX - overPad.offsetX) < 0.5, `Expected straight pass across far deck edge before banking`);
});




