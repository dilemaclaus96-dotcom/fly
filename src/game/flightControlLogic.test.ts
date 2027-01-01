import test from 'node:test';
import assert from 'node:assert/strict';
import { PLANES } from './airCatalog';
import { getLocalizedPlane } from './airI18n';
import {
  applyCloudDragSpeed,
  CLOUD_DRAG_DURATION_SEC,
  CLOUD_DRAG_SPEED_MULTIPLIER,
  applyJellyfishSlowSpeed,
  JELLYFISH_SLOW_DURATION_SEC,
  JELLYFISH_SLOW_SPEED_MULTIPLIER,
  computeHullControlModifier,
  getShipHandlingProfile,
  shapeSteerInput,
  stepFreeFlightState,
  yawPitchFromForward,
  hasReachedFreeFlightFinish,
  resolveTrackMissilePickupCount,
  computeRelativeTargetDirection,
  CORRIDOR_LIMITS,
  stepCorridorManeuverState,
  stepEndlessFreeFlightState,
  stepGuidedFreeFlightState,
  wrapEndlessCoordinate,
} from './flightControlLogic';

test('losing armor never degrades handling; degradation triggers strictly below 20% hull HP', () => {
  // Full armor + full HP => crisp 100% handling
  const full = computeHullControlModifier(100, 100, 80);
  assert.equal(full.degraded, false);
  assert.equal(full.handlingMult, 1);
  assert.equal(full.shudderAmp, 0);

  // Armor completely stripped (0 armor) while HP is healthy => still 100% handling!
  const noArmorFullHp = computeHullControlModifier(100, 100, 0);
  assert.equal(noArmorFullHp.degraded, false);
  assert.equal(noArmorFullHp.handlingMult, 1);
  assert.equal(noArmorFullHp.dampMult, 1);
  assert.equal(noArmorFullHp.shudderAmp, 0);

  // Armor stripped + exactly 20% HP => still 100% handling (threshold is strictly < 20%)
  const atTwentyPct = computeHullControlModifier(20, 100, 0);
  assert.equal(atTwentyPct.degraded, false);
  assert.equal(atTwentyPct.handlingMult, 1);

  // Below 20% HP => handling noticeably degrades + shudder appears, yet remains controllable
  const atFifteenPct = computeHullControlModifier(15, 100, 0);
  assert.equal(atFifteenPct.degraded, true);
  assert.ok(atFifteenPct.handlingMult < 0.8 && atFifteenPct.handlingMult >= 0.55);
  assert.ok(atFifteenPct.dampMult < 0.75);
  assert.ok(atFifteenPct.shudderAmp > 0);

  const critical = computeHullControlModifier(2, 100, 0);
  assert.equal(critical.degraded, true);
  assert.ok(critical.handlingMult < atFifteenPct.handlingMult);
  assert.ok(critical.handlingMult >= 0.55, 'Ship must remain flyable even at critical HP');
});

test('all 10 ships have balanced, enjoyable handling without sluggish outliers', () => {
  for (const plane of PLANES) {
    const prof = getShipHandlingProfile(plane.id, plane.index, plane.handling);
    assert.ok(
      prof.yawRate >= 1.2 && prof.yawRate <= 1.85,
      `${plane.name} yawRate (${prof.yawRate}) must feel responsive and controllable`
    );
    assert.ok(
      prof.pitchRate >= 0.95 && prof.pitchRate <= 1.5,
      `${plane.name} pitchRate (${prof.pitchRate}) must feel smooth and balanced`
    );
    assert.ok(
      prof.turnDamp >= 9.0 && prof.turnDamp <= 16.0,
      `${plane.name} turnDamp (${prof.turnDamp}) must avoid heavy sluggish lag`
    );
  }
});

test('free-flight steering allows unrestricted 3D flight far off centerline without rail clamping', () => {
  const prof = getShipHandlingProfile('strizh_1', 1, 72);
  const fullControl = computeHullControlModifier(100, 100, 0);
  const startAngles = yawPitchFromForward({ x: 0, y: 0, z: -1 });
  let state = {
    x: 0,
    y: 0,
    z: 0,
    yaw: startAngles.yaw,
    pitch: startAngles.pitch,
    yawVel: 0,
    pitchVel: 0,
  };

  // Bank hard right and climb for 2.5 seconds — ship should fly far beyond the old 38m rail clamp!
  for (let i = 0; i < 150; i++) {
    const res = stepFreeFlightState({
      state,
      steerRight: 1,
      steerUp: 0.65,
      forwardSpeedUnits: 180,
      profile: prof,
      damageMod: fullControl,
      dt: 1 / 60,
    });
    state = res.next;
  }

  assert.ok(state.x > 100, `Expected free flight far right of centerline (>100m), got x=${state.x.toFixed(1)}`);
  assert.ok(state.y > 80, `Expected free climb far above old 24m ceiling (>80m), got y=${state.y.toFixed(1)}`);

  // Releasing controls should NOT pull ship back toward centerline!
  const headingBeforeRelease = state.yaw;
  for (let i = 0; i < 60; i++) {
    const res = stepFreeFlightState({
      state,
      steerRight: 0,
      steerUp: 0,
      forwardSpeedUnits: 180,
      profile: prof,
      damageMod: fullControl,
      dt: 1 / 60,
    });
    state = res.next;
  }
  assert.ok(
    Math.abs(state.yaw - headingBeforeRelease) < 0.25,
    'Releasing controls must hold the pilot heading instead of snapping back to a rail'
  );
});

test('wide-corridor mouse steering glides smoothly to altitude and levels out (zero runaway dive/climb)', () => {
  const prof = getShipHandlingProfile('strizh_1', 1, 72);
  const fullControl = computeHullControlModifier(100, 100, 0);
  let state = { offsetX: 0, offsetY: 0, velX: 0, velY: 0 };

  // Slight downward mouse nudge (-0.25) for 3 full seconds should settle gently around ~ -7m and level out!
  for (let i = 0; i < 180; i++) {
    state = stepCorridorManeuverState({
      state,
      mouseActive: true,
      mouseNormX: 0,
      mouseNormY: -0.25,
      keyRight: 0,
      keyUp: 0,
      profile: prof,
      damageMod: fullControl,
      dt: 1 / 60,
    }).next;
  }
  assert.ok(
    state.offsetY < -4 && state.offsetY > -12,
    `Expected gentle settled downward offset around -7m, got ${state.offsetY.toFixed(2)}`
  );
  assert.ok(
    Math.abs(state.velY) < 0.5,
    `Ship must level out cleanly instead of diving forever (velY=${state.velY.toFixed(2)})`
  );

  // Moving mouse up (+0.9) climbs cleanly over tall meteorites (>40m) and holds steady!
  for (let i = 0; i < 180; i++) {
    state = stepCorridorManeuverState({
      state,
      mouseActive: true,
      mouseNormX: 0.9,
      mouseNormY: 0.9,
      keyRight: 0,
      keyUp: 0,
      profile: prof,
      damageMod: fullControl,
      dt: 1 / 60,
    }).next;
  }
  assert.ok(state.offsetY > 40 && state.offsetY <= CORRIDOR_LIMITS.maxOffsetUp);
  assert.ok(state.offsetX > 55 && state.offsetX <= CORRIDOR_LIMITS.maxOffsetX);
  assert.ok(Math.abs(state.velY) < 0.5 && Math.abs(state.velX) < 0.5);
});

test('wide-corridor keyboard steering holds position on release without snapping back to center', () => {
  const prof = getShipHandlingProfile('typhoon_s', 3, 80);
  const fullControl = computeHullControlModifier(100, 100, 0);
  let state = { offsetX: 0, offsetY: 0, velX: 0, velY: 0 };

  // Climb up and right for 0.8s to fly over an asteroid
  for (let i = 0; i < 48; i++) {
    state = stepCorridorManeuverState({
      state,
      mouseActive: false,
      mouseNormX: 0,
      mouseNormY: 0,
      keyRight: 1,
      keyUp: 1,
      profile: prof,
      damageMod: fullControl,
      dt: 1 / 60,
    }).next;
  }
  const climbedY = state.offsetY;
  assert.ok(climbedY > 20, `Expected crisp climb over asteroid (>20m), got ${climbedY.toFixed(1)}`);

  // Release keys for 1.5s — ship should level out and STAY at high altitude (no pull back to 0!)
  for (let i = 0; i < 90; i++) {
    state = stepCorridorManeuverState({
      state,
      mouseActive: false,
      mouseNormX: 0,
      mouseNormY: 0,
      keyRight: 0,
      keyUp: 0,
      profile: prof,
      damageMod: fullControl,
      dt: 1 / 60,
    }).next;
  }
  assert.ok(state.offsetY >= climbedY, 'Releasing keys must hold altitude rather than pulling back down');
  assert.ok(Math.abs(state.velY) < 0.25, 'Vertical velocity must damp smoothly to level flight');
});

test('mouse steering glides smoothly with continuous velocity, zero jerk, and zero overshoot', () => {
  const prof = getShipHandlingProfile('strizh_1', 1, 72);
  const fullControl = computeHullControlModifier(100, 100, 0);
  let state = { offsetX: 0, offsetY: 0, velX: 0, velY: 0 };
  const targetX = Math.pow(0.55, 1.14) * CORRIDOR_LIMITS.maxOffsetX;

  let maxSeenX = 0;
  let maxVelStep = 0;
  for (let i = 0; i < 90; i++) {
    const prevVelX = state.velX;
    state = stepCorridorManeuverState({
      state,
      mouseActive: true,
      mouseNormX: 0.55,
      mouseNormY: 0,
      keyRight: 0,
      keyUp: 0,
      profile: prof,
      damageMod: fullControl,
      dt: 1 / 60,
    }).next;
    maxVelStep = Math.max(maxVelStep, Math.abs(state.velX - prevVelX));
    maxSeenX = Math.max(maxSeenX, state.offsetX);
    if (i === 23) {
      // Smooth spatial glide reaches >60% of target within ~0.4s without jerking
      assert.ok(
        state.offsetX > targetX * 0.6,
        `Expected responsive smooth glide (> ${(targetX * 0.6).toFixed(1)}m), got ${state.offsetX.toFixed(1)}m`
      );
    }
  }
  // C1-continuous velocity: frame-to-frame velocity delta stays silky (no 40+ m/s single-frame snap!)
  assert.ok(
    maxVelStep < 25,
    `Velocity must ramp smoothly without single-frame jerks (maxVelStep=${maxVelStep.toFixed(1)} m/s)`
  );
  assert.ok(
    maxSeenX <= targetX + 1e-6,
    `Mouse steering must NEVER overshoot target (${targetX.toFixed(2)}m), saw ${maxSeenX.toFixed(2)}m`
  );
});

test('guided free flight lets player choose their own 3D path freely without aggressive detour pull or jerk', () => {
  const prof = getShipHandlingProfile('strizh_1', 1, 72);
  const fullControl = computeHullControlModifier(100, 100, 0);
  let state = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, yawVel: 0, pitchVel: 0 };

  // Pilot chooses a diagonal left path (mouseNormX = -0.65) for 2s -> flies cleanly far left (>95m) in 3D space!
  let maxYawVelStep = 0;
  for (let i = 0; i < 120; i++) {
    const prevYawVel = state.yawVel;
    const res = stepGuidedFreeFlightState({
      state,
      guideYaw: 0,
      guidePitch: 0,
      lateralFromTrack: state.x,
      verticalFromTrack: state.y,
      mouseActive: true,
      mouseNormX: -0.65,
      mouseNormY: 0.25,
      keyRight: 0,
      keyUp: 0,
      forwardSpeedUnits: 180,
      profile: prof,
      damageMod: fullControl,
      dt: 1 / 60,
    });
    state = res.next;
    maxYawVelStep = Math.max(maxYawVelStep, Math.abs(state.yawVel - prevYawVel));
  }
  assert.ok(state.x < -95, `Expected full freedom to fly far left (>95m), got x=${state.x.toFixed(1)}`);
  assert.ok(state.y > 20, `Expected smooth free climb, got y=${state.y.toFixed(1)}`);
  assert.ok(state.z < -250, `Expected forward progress in 3D space, got z=${state.z.toFixed(1)}`);
  assert.ok(maxYawVelStep < 0.42, `Expected silky C1 angular acceleration, got maxYawVelStep=${maxYawVelStep.toFixed(3)}`);

  // Keyboard release holds pilot's chosen diagonal heading gently instead of violently snapping back!
  let kState = { x: 0, y: 0, z: 0, yaw: 0.55, pitch: 0, yawVel: 0, pitchVel: 0 };
  for (let i = 0; i < 60; i++) {
    kState = stepGuidedFreeFlightState({
      state: kState,
      guideYaw: 0,
      guidePitch: 0,
      lateralFromTrack: -40,
      verticalFromTrack: 0,
      mouseActive: false,
      mouseNormX: 0,
      mouseNormY: 0,
      keyRight: 0,
      keyUp: 0,
      forwardSpeedUnits: 180,
      profile: prof,
      damageMod: fullControl,
      dt: 1 / 60,
    }).next;
  }
  assert.ok(
    kState.yaw > 0.38,
    `Releasing keys must respect pilot's chosen path instead of aggressively snapping back (yaw=${kState.yaw.toFixed(2)})`
  );
});

test('steer input shaping applies clean deadzone and monotonic smooth curve', () => {
  assert.equal(shapeSteerInput(0.03), 0);
  assert.equal(shapeSteerInput(-0.04), 0);
  assert.ok(shapeSteerInput(0.5) > 0 && shapeSteerInput(0.5) < 0.5);
  assert.equal(shapeSteerInput(1), 1);
  assert.equal(shapeSteerInput(-1), -1);
});

test('finish detection triggers from any free-flight approach angle around finish portal', () => {
  const finish = { x: 0, y: 120, z: -5000 };
  // Approaching from wide left/above within portal capture radius
  assert.equal(hasReachedFreeFlightFinish({ x: -110, y: 170, z: -4980 }, finish, 0.94), true);
  // Far away should not trigger
  assert.equal(hasReachedFreeFlightFinish({ x: -400, y: 120, z: -4800 }, finish, 0.94), false);
});

test('track missile pickup count always spawns 3 to 4 rockets depending on map', () => {
  assert.equal(resolveTrackMissilePickupCount(2, 7200, 1), 3);
  assert.equal(resolveTrackMissilePickupCount(3, 9800, 4), 3);
  assert.equal(resolveTrackMissilePickupCount(3, 12200, 6), 4);
  assert.equal(resolveTrackMissilePickupCount(4, 14000, 9), 4);
});

test('relative 3D target direction resolves left/right/up/down accurately during free flight', () => {
  const ship = { x: 0, y: 50, z: 0 };
  const fwd = { x: 0, y: 0, z: -1 };

  const rightRocket = computeRelativeTargetDirection(ship, fwd, { x: 45, y: 52, z: -120 });
  assert.equal(rightRocket.dir, 'right');
  assert.equal(rightRocket.isAhead, true);

  const leftRocket = computeRelativeTargetDirection(ship, fwd, { x: -42, y: 49, z: -110 });
  assert.equal(leftRocket.dir, 'left');
  assert.equal(leftRocket.isAhead, true);

  const highRocket = computeRelativeTargetDirection(ship, fwd, { x: 4, y: 95, z: -110 });
  assert.equal(highRocket.dir, 'up');

  const lowRocket = computeRelativeTargetDirection(ship, fwd, { x: -2, y: 5, z: -110 });
  assert.equal(lowRocket.dir, 'down');

  const behindRocket = computeRelativeTargetDirection(ship, fwd, { x: 0, y: 50, z: 120 });
  assert.equal(behindRocket.isAhead, false);
});

test('Map 5 volumetric cloud drag reduces speed cleanly inside cloud and recovers to 100% outside', () => {
  assert.equal(applyCloudDragSpeed(600, 0), 600);
  const deepInCloud = applyCloudDragSpeed(600, CLOUD_DRAG_DURATION_SEC);
  assert.ok(
    Math.abs(deepInCloud - 600 * CLOUD_DRAG_SPEED_MULTIPLIER) < 1e-6,
    `Expected full cloud drag speed ${600 * CLOUD_DRAG_SPEED_MULTIPLIER}, got ${deepInCloud}`
  );
  const exitingCloud = applyCloudDragSpeed(600, CLOUD_DRAG_DURATION_SEC * 0.25);
  assert.ok(exitingCloud > deepInCloud && exitingCloud < 600);
});

test('Map 5 jellyfish contact applies strictly a brief ~10% speed slowdown and recovers cleanly', () => {
  assert.equal(applyJellyfishSlowSpeed(600, 0), 600);
  const fullTouch = applyJellyfishSlowSpeed(600, JELLYFISH_SLOW_DURATION_SEC);
  assert.ok(
    Math.abs(fullTouch - 600 * JELLYFISH_SLOW_SPEED_MULTIPLIER) < 1e-6,
    `Expected ~10% slowdown (${600 * JELLYFISH_SLOW_SPEED_MULTIPLIER}), got ${fullTouch}`
  );
  assert.ok(JELLYFISH_SLOW_DURATION_SEC > 0.2 && JELLYFISH_SLOW_DURATION_SEC <= 0.65);
  const recovering = applyJellyfishSlowSpeed(600, JELLYFISH_SLOW_DURATION_SEC * 0.3);
  assert.ok(recovering > fullTouch && recovering < 600);
});

test('all 10 spaceships have unique cohesive sci-fi names and hull codes in both EN and RU', () => {
  assert.equal(PLANES.length, 10);
  const enNames = new Set<string>();
  const ruNames = new Set<string>();
  const codes = new Set<string>();
  const legacyNames = new Set([
    'Swift',
    'Corsair',
    'Typhoon',
    'Hawk',
    'Valkyrie',
    'Buran',
    'Phantom',
    'Mirage',
    'Striker',
    'Falcon Gold',
    'Искра',
    'Корсар-X',
    'Тайфун-Сигма',
    'Ястреб-Зенит',
    'Валькирия-Нова',
    'Буран',
    'Фантом-X',
    'Мираж-В',
    'Страйкер',
    'Сокол-Омега',
  ]);
  for (const plane of PLANES) {
    const en = getLocalizedPlane(plane, 'en');
    const ru = getLocalizedPlane(plane, 'ru');
    assert.ok(!legacyNames.has(en.name), `Legacy EN ship name still present: ${en.name}`);
    assert.ok(!legacyNames.has(ru.name), `Legacy RU ship name still present: ${ru.name}`);
    assert.ok(!/[0-9]/.test(en.name), `EN ship name must not contain digits: ${en.name}`);
    assert.ok(!/[0-9]/.test(ru.name), `RU ship name must not contain digits: ${ru.name}`);
    assert.ok(!/-[A-Za-zА-Яа-я0-9]+$/.test(en.name), `EN ship name must not have trailing suffix: ${en.name}`);
    assert.ok(!/-[A-Za-zА-Яа-я0-9]+$/.test(ru.name), `RU ship name must not have trailing suffix: ${ru.name}`);
    assert.equal(en.modelCode, ru.modelCode, `Hull code mismatch for ${plane.id}`);
    enNames.add(en.name);
    ruNames.add(ru.name);
    codes.add(en.modelCode);
  }
  assert.equal(enNames.size, 10);
  assert.equal(ruNames.size, 10);
  assert.equal(codes.size, 10);
});

test('endless Free Flight allows 360-degree unrestricted turning, 1-hour continuous flight without boundaries, and toroidal cosmic wrapping', () => {
  const profile = getShipHandlingProfile(PLANES[0].id, PLANES[0].index, PLANES[0].handling);
  let state = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, yawVel: 0, pitchVel: 0 };

  // 1. Hold Right turn until aircraft completes a full 180+ degree turn (proving ZERO yaw clamp / ZERO spline pull!)
  let totalTurn = 0;
  let prevYaw = state.yaw;
  for (let i = 0; i < 240; i++) {
    const res = stepEndlessFreeFlightState({
      state,
      mouseActive: false,
      mouseNormX: 0,
      mouseNormY: 0,
      keyRight: 1,
      keyUp: 0,
      forwardSpeedUnits: 180,
      profile,
      dt: 1 / 60,
    });
    let dy = res.next.yaw - prevYaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    totalTurn += Math.abs(dy);
    prevYaw = res.next.yaw;
    state = res.next;
  }
  assert.ok(totalTurn > Math.PI * 1.5, `Expected unconstrained >270° turn in endless free flight, got ${totalTurn.toFixed(2)} rad`);

  // 2. Fly straight for 1 full simulated hour (3600s) — must never stall, clamp, or NaN!
  for (let s = 0; s < 3600; s++) {
    const res = stepEndlessFreeFlightState({
      state,
      mouseActive: false,
      mouseNormX: 0,
      mouseNormY: 0,
      keyRight: 0,
      keyUp: 0,
      forwardSpeedUnits: 200,
      profile,
      dt: 1.0,
    });
    state = res.next;
  }
  const distFromOrigin = Math.hypot(state.x, state.y, state.z);
  assert.ok(Number.isFinite(distFromOrigin) && distFromOrigin > 500_000, `Expected >500km endless flight after 1h, got ${distFromOrigin}`);

  // 3. Toroidal cosmic prop wrapping keeps every scenic asteroid within [-halfSpan, +halfSpan) of the ship
  const wrapped = wrapEndlessCoordinate(120, state.x, 1550);
  assert.ok(Math.abs(wrapped - state.x) <= 1550, `Wrapped coord must stay within 1550m of ship, delta=${wrapped - state.x}`);
});




