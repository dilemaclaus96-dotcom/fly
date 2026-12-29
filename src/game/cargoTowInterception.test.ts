import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCargoCatchUpLock,
  CARGO_LOCK_TRAIL_GAP_T,
  CARGO_RAIDER_VARIATIONS,
  type CargoInterceptionState,
  clampRivalDuringPlayerFinalCargoSprint,
  computeCargoCarrierRivalSpeedKmh,
  computeCargoHunterSpeedBonusKmh,
  computePlayerInterceptPaceFactor,
  computeRivalCargoLiftState,
  createInitialCargoInterceptionState,
  evaluateCargoInterceptPrompt,
  FINAL_SPRINT_CARGO_LOCK_T,
  FINAL_SPRINT_RIVAL_TRAIL_GAP_T,
  isPlayerInFinalCargoSprint,
  PLAYER_GRAB_GRACE_SEC,
  PLAYER_RIVAL_INTERCEPT_RADIUS,
  RIVAL_CARGO_TOW_SCALE,
  RIVAL_PLATFORM_PHYSICAL_TOUCH_RADIUS,
  RIVAL_PREHOOK_BEAM_RADIUS,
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

