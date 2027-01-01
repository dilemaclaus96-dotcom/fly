/**
 * Pure free-flight kinematics, balanced per-ship handling profiles, and hull-only (<20% HP)
 * control degradation rules. Decoupled from Three.js rendering for fast deterministic testing.
 */

export interface HullControlModifier {
  /** Multiplier applied to turn authority (1.0 = full control, < 1.0 only when HP < 20%). */
  handlingMult: number;
  /** Multiplier applied to angular damping / stabilization (1.0 = crisp, < 1.0 only when HP < 20%). */
  dampMult: number;
  /** Subtle structural roll/pitch shudder amplitude in radians (0 when HP >= 20%). */
  shudderAmp: number;
  /** True strictly when hull HP ratio is below 20% (never triggered by losing armor). */
  degraded: boolean;
}

export interface ShipHandlingProfile {
  /** Max yaw turn speed in radians/sec — balanced and enjoyable across every model. */
  yawRate: number;
  /** Max pitch rate in radians/sec. */
  pitchRate: number;
  /** Exponential damping for yaw/pitch rate response (higher = snappier). */
  turnDamp: number;
  /** Visual roll & pitch stabilization damping. */
  rollDamp: number;
  /** Maximum wing bank angle in radians when turning. */
  maxBankRad: number;
  /** Maximum nose pitch angle in radians (prevents gimbal flip disorientation). */
  maxPitchRad: number;
}

export interface FreeFlightState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  yawVel: number;
  pitchVel: number;
}

export interface FreeFlightStepInput {
  state: FreeFlightState;
  /** Desired horizontal turn input (-1 left .. +1 right). */
  steerRight: number;
  /** Desired vertical pitch input (-1 nose down .. +1 nose up). */
  steerUp: number;
  /** Forward airspeed in world units/sec. */
  forwardSpeedUnits: number;
  profile: ShipHandlingProfile;
  damageMod: HullControlModifier;
  dt: number;
}

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

/**
 * Exact critically-damped 2nd-order spring (damping ratio = 1.0):
 * - C1-continuous velocity (zero twitching, zero sudden nose/bank jerks, silky sense of 3D space)
 * - Mathematically zero overshoot/swimming past the mouse cursor
 */
function smoothDamp(
  current: number,
  target: number,
  currentVel: number,
  smoothTime: number,
  maxSpeed: number,
  dt: number
): { value: number; velocity: number } {
  const safeTime = Math.max(0.0001, smoothTime);
  const omega = 2 / safeTime;
  const x = omega * dt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);

  let change = current - target;
  const maxChange = maxSpeed * safeTime;
  change = clamp(change, -maxChange, maxChange);
  const clampedTarget = current - change;

  const temp = (currentVel + omega * change) * dt;
  let newVel = (currentVel - omega * temp) * exp;
  let newVal = clampedTarget + (change + temp) * exp;

  // Prevent numerical overshoot at arrival while preserving smooth deceleration
  const origToCurrent = target - current;
  const outMinusOrig = newVal - target;
  if (origToCurrent * outMinusOrig > 0) {
    newVal = target;
    newVel = 0;
  }

  return { value: newVal, velocity: newVel };
}

/**
 * Computes flight control degradation strictly from Hull HP percentage:
 * - Losing armor (even down to 0 armor) NEVER impairs handling.
 * - While HP >= 20% of maxHp, handling stays 100% crisp.
 * - Only when HP < 20% of maxHp does handling noticeably degrade (slower turn response,
 *   looser damping, and mild structural shudder) while still keeping the ship flyable.
 */
export function computeHullControlModifier(
  hp: number,
  maxHp: number,
  _armor: number
): HullControlModifier {
  void _armor;
  const safeMax = Math.max(1, maxHp);
  const ratio = clamp(hp / safeMax, 0, 1);

  if (ratio >= 0.2) {
    return {
      handlingMult: 1,
      dampMult: 1,
      shudderAmp: 0,
      degraded: false,
    };
  }

  // Smoothly ramp impairment from 20% HP down to 0% HP while staying controllable (>= 0.58).
  const severity = clamp((0.2 - ratio) / 0.2, 0, 1);
  return {
    handlingMult: Number((0.78 - severity * 0.2).toFixed(3)),
    dampMult: Number((0.72 - severity * 0.22).toFixed(3)),
    shudderAmp: Number((0.045 + severity * 0.085).toFixed(4)),
    degraded: true,
  };
}

/**
 * Smooth non-linear input shaping with a small deadzone so center cruising is rock-steady
 * and turns ramp cleanly without twitchiness or heavy lag.
 */
export function shapeSteerInput(raw: number, deadzone = 0.06): number {
  const clamped = clamp(raw, -1, 1);
  const abs = Math.abs(clamped);
  if (abs <= deadzone) return 0;
  const norm = (abs - deadzone) / (1 - deadzone);
  const curved = Math.pow(norm, 1.22);
  return Math.sign(clamped) * curved;
}

const SHIP_CHARACTER_BY_ID: Record<
  string,
  { yawMult: number; pitchMult: number; dampMult: number; rollDamp: number; bankMult: number }
> = {
  // Every single ship is tuned to be genuinely fun, responsive, and intuitive — never heavy/uncontrollable!
  strizh_1:     { yawMult: 0.96, pitchMult: 0.96, dampMult: 0.94, rollDamp: 10.8, bankMult: 0.92 }, // Smooth starfleet cruiser
  korsar_2:     { yawMult: 1.00, pitchMult: 0.98, dampMult: 0.98, rollDamp: 11.4, bankMult: 0.96 }, // High-speed straight stability
  typhoon_s:    { yawMult: 1.06, pitchMult: 1.05, dampMult: 1.06, rollDamp: 13.0, bankMult: 1.06 }, // Snappy racing carve
  yastreb_m:    { yawMult: 1.05, pitchMult: 1.06, dampMult: 1.05, rollDamp: 12.8, bankMult: 1.05 }, // Agile dogfighter
  valkyrie_gt:  { yawMult: 1.09, pitchMult: 1.08, dampMult: 1.10, rollDamp: 13.8, bankMult: 1.10 }, // Featherweight twin-boom
  buran_9:      { yawMult: 0.97, pitchMult: 0.97, dampMult: 0.95, rollDamp: 11.0, bankMult: 0.94 }, // Confident armored corvette
  phantom_x:    { yawMult: 1.00, pitchMult: 1.01, dampMult: 1.00, rollDamp: 11.8, bankMult: 0.98 }, // Steady gunship
  mirage_v:     { yawMult: 1.08, pitchMult: 1.06, dampMult: 1.09, rollDamp: 14.0, bankMult: 1.10 }, // Low-drag needle interceptor
  thunder_s:    { yawMult: 1.09, pitchMult: 1.09, dampMult: 1.09, rollDamp: 13.6, bankMult: 1.07 }, // Precision darkstar
  sokol_x_gold: { yawMult: 1.12, pitchMult: 1.11, dampMult: 1.14, rollDamp: 14.4, bankMult: 1.08 }, // Apex flagship
};

/**
 * Returns balanced, joyful free-flight handling characteristics per ship model.
 */
export function getShipHandlingProfile(
  planeId: string,
  planeIndex: number,
  handlingStat: number
): ShipHandlingProfile {
  const tierNorm = clamp((planeIndex - 1) / 9, 0, 1);
  const handNorm = clamp((handlingStat - 70) / 30, 0, 1);
  const ch = SHIP_CHARACTER_BY_ID[planeId] ?? {
    yawMult: 1,
    pitchMult: 1,
    dampMult: 1,
    rollDamp: 12,
    bankMult: 1,
  };

  const baseYaw = 1.28 + tierNorm * 0.22 + handNorm * 0.10;
  const basePitch = 1.02 + tierNorm * 0.18 + handNorm * 0.08;
  const baseDamp = 10.2 + tierNorm * 2.2 + handNorm * 1.0;

  return {
    yawRate: Number((baseYaw * ch.yawMult).toFixed(3)),
    pitchRate: Number((basePitch * ch.pitchMult).toFixed(3)),
    turnDamp: Number((baseDamp * ch.dampMult).toFixed(2)),
    rollDamp: ch.rollDamp,
    maxBankRad: Number(clamp((0.78 + tierNorm * 0.12) * ch.bankMult, 0.72, 1.02).toFixed(3)),
    maxPitchRad: 0.78,
  };
}

/**
 * Computes unit forward vector from free-flight yaw & pitch (matches Three.js right-handed space:
 * yaw = 0 faces -Z, turning right decreases yaw toward -X? Wait: in Three.js rotating around +Y
 * by +angle turns -Z toward -X (left), so turning right decreases yaw!).
 */
export function computeForwardFromYawPitch(yaw: number, pitch: number): Vec3Like {
  const cp = Math.cos(pitch);
  return {
    x: -Math.sin(yaw) * cp,
    y: Math.sin(pitch),
    z: -Math.cos(yaw) * cp,
  };
}

/**
 * Extracts initial free-flight yaw & pitch from any world-space direction vector (e.g., start spline tangent).
 */
export function yawPitchFromForward(dir: Vec3Like): { yaw: number; pitch: number } {
  const len = Math.hypot(dir.x, dir.y, dir.z) || 1;
  const nx = dir.x / len;
  const ny = clamp(dir.y / len, -0.99, 0.99);
  const nz = dir.z / len;
  return {
    yaw: Math.atan2(-nx, -nz),
    pitch: Math.asin(ny),
  };
}

/**
 * Advances true 3D free-flight motion with ZERO rail clamping or automatic centerline pull.
 * The pilot flies freely in any direction they steer — around obstacles, high, low, or looping back for cargo.
 */
export function stepFreeFlightState(input: FreeFlightStepInput): {
  next: FreeFlightState;
  forward: Vec3Like;
} {
  const { state, profile, damageMod, dt } = input;
  const effYawRate = profile.yawRate * damageMod.handlingMult;
  const effPitchRate = profile.pitchRate * damageMod.handlingMult;
  const effDamp = profile.turnDamp * damageMod.dampMult;

  // Turning right decreases yaw in right-handed Y-up space where yaw=0 faces -Z.
  const targetYawVel = -clamp(input.steerRight, -1, 1) * effYawRate;
  const targetPitchVel = clamp(input.steerUp, -1, 1) * effPitchRate;

  const yawVel = damp(state.yawVel, targetYawVel, effDamp, dt);
  const pitchVel = damp(state.pitchVel, targetPitchVel, effDamp, dt);

  const yaw = state.yaw + yawVel * dt;
  const pitch = clamp(state.pitch + pitchVel * dt, -profile.maxPitchRad, profile.maxPitchRad);

  const forward = computeForwardFromYawPitch(yaw, pitch);
  const stepDist = Math.max(0, input.forwardSpeedUnits) * dt;

  return {
    next: {
      x: state.x + forward.x * stepDist,
      y: state.y + forward.y * stepDist,
      z: state.z + forward.z * stepDist,
      yaw,
      pitch,
      yawVel,
      pitchVel,
    },
    forward,
  };
}

/**
 * Checks whether the free-flying ship has reached the finish portal / mothership from ANY approach angle.
 */
export function hasReachedFreeFlightFinish(
  shipPos: Vec3Like,
  finishPos: Vec3Like,
  playerT: number,
  finishRadius = 148
): boolean {
  const dist = Math.hypot(
    shipPos.x - finishPos.x,
    shipPos.y - finishPos.y,
    shipPos.z - finishPos.z
  );
  if (dist <= finishRadius) return true;
  // Also accept crossing right past the finish plane while reasonably close to the finish zone
  if (playerT >= 0.992 && dist <= finishRadius * 1.65) return true;
  return false;
}

/**
 * Generous 3D maneuvering envelope around the space course:
 * ~2x wider and >2x taller than cramped rails so pilots can smoothly go over,
 * under, or wide around meteorites without ever losing the course or diving forever!
 */
export const CORRIDOR_LIMITS = {
  maxOffsetX: 72,
  maxOffsetUp: 52,
  maxOffsetDown: 34,
} as const;

export interface CorridorManeuverState {
  offsetX: number;
  offsetY: number;
  velX: number;
  velY: number;
}

export interface CorridorManeuverInput {
  state: CorridorManeuverState;
  /** True when steering with mouse cursor position (-1..1). */
  mouseActive: boolean;
  /** Normalized cursor X (-1 left .. +1 right). */
  mouseNormX: number;
  /** Normalized cursor Y (-1 down .. +1 up). */
  mouseNormY: number;
  /** Keyboard / touch horizontal input (-1 left .. +1 right). */
  keyRight: number;
  /** Keyboard / touch vertical input (-1 down .. +1 up). */
  keyUp: number;
  profile: ShipHandlingProfile;
  damageMod: HullControlModifier;
  dt: number;
}

/**
 * Silky, anchored, zero-overshoot wide-corridor flight kinematics:
 * - Mouse steering uses a critically-damped 2nd-order spring (damping ratio = 1.0):
 *   velocity evolves continuously so the spacecraft glides smoothly with full 3D space feel
 *   (zero jerking or twitching), yet settles directly on target with ZERO overshoot or swimming.
 * - Keyboard/touch accelerates smoothly and decelerates cleanly on release without drifting
 *   or pulling back to the centerline.
 */
export function stepCorridorManeuverState(input: CorridorManeuverInput): {
  next: CorridorManeuverState;
  /** Normalized horizontal banking effort (-1..+1) for crisp roll visuals. */
  bankNorm: number;
  /** Normalized vertical climb/dive effort (-1..+1) for smooth pitch visuals. */
  pitchNorm: number;
} {
  const { state, profile, damageMod, dt } = input;
  const safeDt = Math.max(1e-4, dt);
  const agilityScale = clamp((profile.yawRate / 1.35) * damageMod.handlingMult, 0.58, 1.38);
  const maxLatSpeed = 72 * agilityScale;
  const maxVertSpeed = 58 * agilityScale;

  let offsetX = state.offsetX;
  let offsetY = state.offsetY;
  let finalVelX = state.velX;
  let finalVelY = state.velY;

  if (input.mouseActive) {
    // Gentle non-linear shaping gives fine precision near center and spacious reach toward edges
    const mx = clamp(input.mouseNormX, -1, 1);
    const my = clamp(input.mouseNormY, -1, 1);
    const shapedX = Math.sign(mx) * Math.pow(Math.abs(mx), 1.14);
    const shapedY = Math.sign(my) * Math.pow(Math.abs(my), 1.14);

    const targetX = shapedX * CORRIDOR_LIMITS.maxOffsetX;
    const targetY =
      shapedY >= 0
        ? shapedY * CORRIDOR_LIMITS.maxOffsetUp
        : shapedY * CORRIDOR_LIMITS.maxOffsetDown;

    // Critically-damped 2nd-order spring: silky spacious arcs + dead-solid arrival with ZERO overshoot
    const dampFactor = Math.sqrt(clamp(damageMod.dampMult, 0.45, 1));
    const smoothTime = clamp(0.175 / (agilityScale * dampFactor), 0.13, 0.28);

    const resX = smoothDamp(state.offsetX, targetX, state.velX, smoothTime, maxLatSpeed, safeDt);
    const resY = smoothDamp(state.offsetY, targetY, state.velY, smoothTime, maxVertSpeed, safeDt);

    offsetX = resX.value;
    offsetY = resY.value;
    finalVelX = resX.velocity;
    finalVelY = resY.velocity;
  } else {
    const keyRight = clamp(input.keyRight, -1, 1);
    const keyUp = clamp(input.keyUp, -1, 1);
    const targetVelX = keyRight * maxLatSpeed;
    const targetVelY = keyUp * maxVertSpeed;

    // Smooth spatial acceleration + clean settling on release (no snapping, no endless coasting)
    const accelDamp = clamp(profile.turnDamp * 0.92 * damageMod.dampMult, 6.2, 13.5);
    const dampX = Math.abs(keyRight) < 1e-3 ? accelDamp * 1.28 : accelDamp;
    const dampY = Math.abs(keyUp) < 1e-3 ? accelDamp * 1.28 : accelDamp;

    finalVelX = damp(state.velX, targetVelX, dampX, safeDt);
    finalVelY = damp(state.velY, targetVelY, dampY, safeDt);

    offsetX = state.offsetX + finalVelX * safeDt;
    offsetY = state.offsetY + finalVelY * safeDt;
  }

  // Soft, clean outer bounds (wide enough to sweep around any meteorite cleanly)
  if (offsetX > CORRIDOR_LIMITS.maxOffsetX) {
    offsetX = CORRIDOR_LIMITS.maxOffsetX;
    if (finalVelX > 0) finalVelX = 0;
  } else if (offsetX < -CORRIDOR_LIMITS.maxOffsetX) {
    offsetX = -CORRIDOR_LIMITS.maxOffsetX;
    if (finalVelX < 0) finalVelX = 0;
  }

  if (offsetY > CORRIDOR_LIMITS.maxOffsetUp) {
    offsetY = CORRIDOR_LIMITS.maxOffsetUp;
    if (finalVelY > 0) finalVelY = 0;
  } else if (offsetY < -CORRIDOR_LIMITS.maxOffsetDown) {
    offsetY = -CORRIDOR_LIMITS.maxOffsetDown;
    if (finalVelY < 0) finalVelY = 0;
  }

  return {
    next: {
      offsetX,
      offsetY,
      velX: finalVelX,
      velY: finalVelY,
    },
    bankNorm: clamp(finalVelX / Math.max(1, maxLatSpeed), -1, 1),
    pitchNorm: clamp(finalVelY / Math.max(1, maxVertSpeed), -1, 1),
  };
}

export interface GuidedFreeFlightInput {
  state: FreeFlightState;
  /** Gentle long-range course horizon yaw (far ahead or finish portal — never sharp local bends). */
  guideYaw: number;
  /** Gentle long-range course horizon pitch. */
  guidePitch: number;
  /** Signed lateral distance from spline (used ONLY for soft far-out safety breeze >190m). */
  lateralFromTrack: number;
  /** Signed vertical distance from spline (used ONLY for soft far-out safety breeze). */
  verticalFromTrack: number;
  /** True when steering via mouse cursor/pointer-lock. */
  mouseActive: boolean;
  /** Normalized mouse X (-1 left .. +1 right). */
  mouseNormX: number;
  /** Normalized mouse Y (-1 down .. +1 up). */
  mouseNormY: number;
  /** Keyboard/touch horizontal steer (-1 left .. +1 right). */
  keyRight: number;
  /** Keyboard/touch vertical steer (-1 down .. +1 up). */
  keyUp: number;
  /** Forward speed in world units/sec. */
  forwardSpeedUnits: number;
  profile: ShipHandlingProfile;
  damageMod: HullControlModifier;
  dt: number;
}

export const FREE_FLIGHT_ENVELOPE = {
  /** Huge wide freedom before even the softest safety breeze starts (>190m off-track). */
  softLateralStart: 190,
  softLateralSpan: 130,
  softUpStart: 135,
  softDownStart: 85,
  softVertSpan: 80,
  /** Maximum player heading deviation relative to the gentle far-horizon/finish direction. */
  maxMouseYawRad: 0.84, // ~48 deg left/right freedom of will
  maxMousePitchRad: 0.52, // ~30 deg up/down
  maxKeyYawRad: 0.96, // ~55 deg left/right freedom of will
  maxKeyPitchRad: 0.56,
} as const;

/**
 * True 3D free-will flight with ultra-soft, non-aggressive far-horizon guidance:
 * - The spacecraft physically flies along its OWN 3D heading (yaw/pitch) through open space —
 *   NEVER bolted to local S-bend spline detours! You can cut straight across bends toward the
 *   finish portal or carve your own wide path around obstacles.
 * - Uses critically-damped smoothDamp on heading angles (C1-continuous angular velocity) so
 *   turns feel spacious, silky, and authoritative with ZERO jerking and ZERO swimming/overshoot.
 * - Soft boundary breeze engages ONLY far beyond normal play (>190m lateral) so you never
 *   wander permanently off the level while enjoying total freedom inside the cosmos.
 */
export function stepGuidedFreeFlightState(input: GuidedFreeFlightInput): {
  next: FreeFlightState;
  forward: Vec3Like;
  bankNorm: number;
  pitchNorm: number;
} {
  const { state, profile, damageMod, dt } = input;
  const safeDt = Math.max(1e-4, dt);
  const agilityScale = clamp((profile.yawRate / 1.35) * damageMod.handlingMult, 0.58, 1.38);
  const dampFactor = Math.sqrt(clamp(damageMod.dampMult, 0.45, 1));

  // Soft far-outer safety nudge ONLY if pilot flies very far (>190m) outside the entire course
  let softYawBias = 0;
  const absLat = Math.abs(input.lateralFromTrack);
  if (absLat > FREE_FLIGHT_ENVELOPE.softLateralStart) {
    const excess = clamp(
      (absLat - FREE_FLIGHT_ENVELOPE.softLateralStart) / FREE_FLIGHT_ENVELOPE.softLateralSpan,
      0,
      1
    );
    // If far right (+lateral), gently nudge yaw left (+yaw); if far left, nudge right (-yaw)
    softYawBias = Math.sign(input.lateralFromTrack) * excess * 0.42;
  }

  let softPitchBias = 0;
  if (input.verticalFromTrack > FREE_FLIGHT_ENVELOPE.softUpStart) {
    const excess = clamp(
      (input.verticalFromTrack - FREE_FLIGHT_ENVELOPE.softUpStart) / FREE_FLIGHT_ENVELOPE.softVertSpan,
      0,
      1
    );
    softPitchBias = -excess * 0.34;
  } else if (input.verticalFromTrack < -FREE_FLIGHT_ENVELOPE.softDownStart) {
    const excess = clamp(
      (-input.verticalFromTrack - FREE_FLIGHT_ENVELOPE.softDownStart) / FREE_FLIGHT_ENVELOPE.softVertSpan,
      0,
      1
    );
    softPitchBias = excess * 0.34;
  }

  let nextYaw = state.yaw;
  let nextPitch = state.pitch;
  let nextYawVel = state.yawVel;
  let nextPitchVel = state.pitchVel;

  const maxYawRate = profile.yawRate * 1.18 * damageMod.handlingMult;
  const maxPitchRate = profile.pitchRate * 1.12 * damageMod.handlingMult;

  if (input.mouseActive) {
    const mx = clamp(input.mouseNormX, -1, 1);
    const my = clamp(input.mouseNormY, -1, 1);
    const shapedX = Math.sign(mx) * Math.pow(Math.abs(mx), 1.15);
    const shapedY = Math.sign(my) * Math.pow(Math.abs(my), 1.15);

    // Desired free 3D heading relative to the gentle far-horizon (right decreases yaw in -Z forward)
    const desiredYawOffset = -shapedX * FREE_FLIGHT_ENVELOPE.maxMouseYawRad + softYawBias;
    const targetYaw = state.yaw + normalizeAngle(input.guideYaw + desiredYawOffset - state.yaw);
    const targetPitch = clamp(
      input.guidePitch + shapedY * FREE_FLIGHT_ENVELOPE.maxMousePitchRad + softPitchBias,
      -profile.maxPitchRad * 0.8,
      profile.maxPitchRad * 0.8
    );

    // Critically-damped smoothTime gives spacious 3D glide, zero jerk, and zero overshoot
    const smoothTime = clamp(0.22 / (agilityScale * dampFactor), 0.16, 0.34);
    const resYaw = smoothDamp(state.yaw, targetYaw, state.yawVel, smoothTime, maxYawRate, safeDt);
    const resPitch = smoothDamp(
      state.pitch,
      targetPitch,
      state.pitchVel,
      smoothTime * 1.05,
      maxPitchRate,
      safeDt
    );

    nextYaw = normalizeAngle(resYaw.value);
    nextPitch = clamp(resPitch.value, -profile.maxPitchRad * 0.82, profile.maxPitchRad * 0.82);
    nextYawVel = resYaw.velocity;
    nextPitchVel = resPitch.velocity;
  } else {
    const keyRight = clamp(input.keyRight, -1, 1);
    const keyUp = clamp(input.keyUp, -1, 1);
    const effDamp = clamp(profile.turnDamp * 0.88 * damageMod.dampMult, 5.8, 13.0);

    // Relative heading from gentle far-horizon
    const relYaw = normalizeAngle(state.yaw - input.guideYaw);
    const relPitch = state.pitch - input.guidePitch;

    // Gentle non-aggressive auto-level ONLY when keys are released (barely noticeable breeze, never fights!)
    const softReturnYawVel = Math.abs(keyRight) < 1e-3 ? (-relYaw + softYawBias) * 0.22 : softYawBias * 0.65;
    const softReturnPitchVel = Math.abs(keyUp) < 1e-3 ? (-relPitch + softPitchBias) * 0.28 : softPitchBias * 0.65;

    const targetYawVel =
      Math.abs(keyRight) >= 1e-3 ? -keyRight * maxYawRate + softYawBias * 0.5 : softReturnYawVel;
    const targetPitchVel =
      Math.abs(keyUp) >= 1e-3 ? keyUp * maxPitchRate + softPitchBias * 0.5 : softReturnPitchVel;

    nextYawVel = damp(state.yawVel, targetYawVel, effDamp, safeDt);
    nextPitchVel = damp(state.pitchVel, targetPitchVel, effDamp, safeDt);

    let candidateRelYaw = normalizeAngle(relYaw + nextYawVel * safeDt);
    if (candidateRelYaw > FREE_FLIGHT_ENVELOPE.maxKeyYawRad) {
      candidateRelYaw = FREE_FLIGHT_ENVELOPE.maxKeyYawRad;
      if (nextYawVel > 0) nextYawVel = 0;
    } else if (candidateRelYaw < -FREE_FLIGHT_ENVELOPE.maxKeyYawRad) {
      candidateRelYaw = -FREE_FLIGHT_ENVELOPE.maxKeyYawRad;
      if (nextYawVel < 0) nextYawVel = 0;
    }

    nextYaw = normalizeAngle(input.guideYaw + candidateRelYaw);
    nextPitch = clamp(
      state.pitch + nextPitchVel * safeDt,
      -FREE_FLIGHT_ENVELOPE.maxKeyPitchRad,
      FREE_FLIGHT_ENVELOPE.maxKeyPitchRad
    );
  }

  const forward = computeForwardFromYawPitch(nextYaw, nextPitch);
  const stepDist = Math.max(0, input.forwardSpeedUnits) * safeDt;

  // Natural spacious banking driven by turn velocity + subtle heading lean
  const turnBank = clamp(-nextYawVel / Math.max(0.5, maxYawRate * 0.72), -1, 1);
  const mouseLean = input.mouseActive ? clamp(input.mouseNormX * 0.35, -0.35, 0.35) : 0;
  const bankNorm = clamp(turnBank * 0.82 + mouseLean, -1, 1);
  const pitchNorm = clamp(nextPitch / Math.max(0.35, FREE_FLIGHT_ENVELOPE.maxMousePitchRad), -1, 1);

  return {
    next: {
      x: state.x + forward.x * stepDist,
      y: state.y + forward.y * stepDist,
      z: state.z + forward.z * stepDist,
      yaw: nextYaw,
      pitch: nextPitch,
      yawVel: nextYawVel,
      pitchVel: nextPitchVel,
    },
    forward,
    bankNorm,
    pitchNorm,
  };
}

/**
 * Resolves the exact number of collectible rockets placed on a map:
 * always 3 to 4 rockets depending on map length and difficulty tier.
 */
export function resolveTrackMissilePickupCount(
  baseEconomyCount: number,
  courseLengthMeters: number,
  difficultyTier: number
): number {
  const scaled =
    baseEconomyCount >= 4 || courseLengthMeters >= 11500 || difficultyTier >= 7 ? 4 : 3;
  return Math.max(3, Math.min(4, scaled));
}

export type RelativeIndicatorDir = 'left' | 'right' | 'up' | 'down';

/**
 * Computes the relative 3D direction ('left' | 'right' | 'up' | 'down') from a free-flying
 * ship to a target (such as a collectible rocket) for the top-only HUD double-arrow indicator.
 */
export function computeRelativeTargetDirection(
  shipPos: Vec3Like,
  shipForward: Vec3Like,
  targetPos: Vec3Like
): { dir: RelativeIndicatorDir; distM: number; isAhead: boolean } {
  const dx = targetPos.x - shipPos.x;
  const dy = targetPos.y - shipPos.y;
  const dz = targetPos.z - shipPos.z;
  const distM = Math.hypot(dx, dy, dz);
  if (distM < 1e-4) {
    return { dir: 'up', distM: 0, isAhead: true };
  }

  const invD = 1 / distM;
  const tx = dx * invD;
  const ty = dy * invD;
  const tz = dz * invD;

  // Normalize shipForward
  const fLen = Math.hypot(shipForward.x, shipForward.y, shipForward.z) || 1;
  const fx = shipForward.x / fLen;
  const fy = shipForward.y / fLen;
  const fz = shipForward.z / fLen;

  // Right = cross(forward, worldUp(0,1,0)) = (-fz, 0, fx)
  let rx = -fz;
  let ry = 0;
  let rz = fx;
  const rLen = Math.hypot(rx, ry, rz);
  if (rLen < 1e-4) {
    rx = 1;
    ry = 0;
    rz = 0;
  } else {
    rx /= rLen;
    rz /= rLen;
  }

  // Up = cross(right, forward)
  const ux = ry * fz - rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy - ry * fx;

  const forwardDot = tx * fx + ty * fy + tz * fz;
  const rightDot = tx * rx + ty * ry + tz * rz;
  const upDot = tx * ux + ty * uy + tz * uz;

  // Prefer horizontal direction when clearly left/right; vertical when clearly above/below
  let dir: RelativeIndicatorDir;
  if (Math.abs(rightDot) >= Math.abs(upDot) * 0.92) {
    dir = rightDot >= 0 ? 'right' : 'left';
  } else {
    dir = upDot >= 0 ? 'up' : 'down';
  }

  return {
    dir,
    distM: Math.round(distM),
    isAhead: forwardDot > -0.15,
  };
}

// ============================================================================
// MAP 5 VOLUMETRIC CLOUD AERODYNAMIC DRAG (SHARED BY PLAYER & RIVALS)
// ============================================================================

export const CLOUD_DRAG_DURATION_SEC = 1.45;
export const CLOUD_DRAG_SPEED_MULTIPLIER = 0.64;

/**
 * Computes effective target flight speed when an aircraft (player OR rival)
 * flies inside or emerges from a Map 5 volumetric storm cloud.
 * Deals ZERO damage — strictly slows aircraft down while inside the cloud
 * and smoothly recovers full speed as cloudDragTimer decays to 0.
 */
export function applyCloudDragSpeed(
  baseSpeedKmh: number,
  cloudDragTimer: number
): number {
  if (cloudDragTimer <= 0) return baseSpeedKmh;
  const activeRatio = Math.min(1, Math.max(0, cloudDragTimer / CLOUD_DRAG_DURATION_SEC));
  // Full drag while deep inside cloud (activeRatio > 0.55), smooth recovery on exit
  const dragBlend = activeRatio >= 0.55 ? 1 : activeRatio / 0.55;
  const speedMult = 1 - (1 - CLOUD_DRAG_SPEED_MULTIPLIER) * dragBlend;
  return baseSpeedKmh * speedMult;
}

// ============================================================================
// MAP 5 JELLYFISH BRIEF CONTACT SLOWDOWN (~10% SPEED DIP FOR ~0.45s, NO SHOCK!)
// ============================================================================

export const JELLYFISH_SLOW_DURATION_SEC = 0.45;
export const JELLYFISH_SLOW_SPEED_MULTIPLIER = 0.90;

/**
 * Computes effective target flight speed when touching a Map 5 jellyfish.
 * Applies strictly a brief ~10% speed slowdown for a fraction of a second (~0.45s)
 * with ZERO electric shock, ZERO damage, and smooth return to 100% speed.
 */
export function applyJellyfishSlowSpeed(
  baseSpeedKmh: number,
  jellyfishSlowTimer: number
): number {
  if (jellyfishSlowTimer <= 0) return baseSpeedKmh;
  const activeRatio = Math.min(1, Math.max(0, jellyfishSlowTimer / JELLYFISH_SLOW_DURATION_SEC));
  const slowBlend = activeRatio >= 0.45 ? 1 : activeRatio / 0.45;
  const speedMult = 1 - (1 - JELLYFISH_SLOW_SPEED_MULTIPLIER) * slowBlend;
  return baseSpeedKmh * speedMult;
}

// ============================================================================
// TRUE ENDLESS 360° OPEN-SPACE FREE FLIGHT (ZERO BOUNDARIES, ZERO FINISH)
// ============================================================================

export interface EndlessFreeFlightInput {
  state: FreeFlightState;
  mouseActive: boolean;
  mouseNormX: number; // -1..1
  mouseNormY: number; // -1..1
  keyRight: number; // -1..1
  keyUp: number; // -1..1
  forwardSpeedUnits: number;
  profile: ShipHandlingProfile;
  dt: number;
}

/**
 * Unconstrained 360-degree open-cosmos free flight kinematics:
 * - ZERO course guide pull, ZERO lateral/vertical walls, ZERO finish line.
 * - Pilot can turn 360° continuously, climb/dive freely, and fly endlessly in any direction.
 */
export function stepEndlessFreeFlightState(input: EndlessFreeFlightInput): {
  next: FreeFlightState;
  forward: Vec3Like;
  bankNorm: number;
  pitchNorm: number;
} {
  const { state, profile, dt } = input;
  const safeDt = Math.max(1e-4, dt);
  const maxYawRate = profile.yawRate * 1.15;
  const maxPitchRate = profile.pitchRate * 1.05;
  const maxPitchRad = Math.min(1.18, Math.max(0.92, profile.maxPitchRad * 1.45));
  const effDamp = clamp(profile.turnDamp * 0.9, 6.0, 12.5);

  let steerX = clamp(input.keyRight, -1, 1);
  let steerY = clamp(input.keyUp, -1, 1);
  if (input.mouseActive && Math.abs(steerX) < 1e-3 && Math.abs(steerY) < 1e-3) {
    const rawX = clamp(input.mouseNormX, -1, 1);
    const rawY = clamp(input.mouseNormY, -1, 1);
    const dz = 0.055;
    const normDz = (v: number) =>
      Math.abs(v) <= dz ? 0 : Math.sign(v) * ((Math.abs(v) - dz) / (1 - dz));
    const sx = normDz(rawX);
    const sy = normDz(rawY);
    steerX = Math.sign(sx) * Math.pow(Math.abs(sx), 1.15);
    steerY = Math.sign(sy) * Math.pow(Math.abs(sy), 1.15);
  }

  const targetYawVel = -steerX * maxYawRate;
  const targetPitchVel = steerY * maxPitchRate;

  const nextYawVel = damp(state.yawVel, targetYawVel, effDamp, safeDt);
  const nextPitchVel = damp(state.pitchVel, targetPitchVel, effDamp, safeDt);

  const nextYaw = normalizeAngle(state.yaw + nextYawVel * safeDt);
  const nextPitch = clamp(state.pitch + nextPitchVel * safeDt, -maxPitchRad, maxPitchRad);

  const cosPitch = Math.cos(nextPitch);
  const forward: Vec3Like = {
    x: -Math.sin(nextYaw) * cosPitch,
    y: Math.sin(nextPitch),
    z: -Math.cos(nextYaw) * cosPitch,
  };

  const next: FreeFlightState = {
    x: state.x + forward.x * input.forwardSpeedUnits * safeDt,
    y: state.y + forward.y * input.forwardSpeedUnits * safeDt,
    z: state.z + forward.z * input.forwardSpeedUnits * safeDt,
    yaw: nextYaw,
    pitch: nextPitch,
    yawVel: nextYawVel,
    pitchVel: nextPitchVel,
  };

  const bankNorm = clamp(-nextYawVel / Math.max(0.4, maxYawRate), -1, 1);
  const pitchNorm = clamp(nextPitchVel / Math.max(0.4, maxPitchRate), -1, 1);

  return { next, forward, bankNorm, pitchNorm };
}

/**
 * Wraps a world coordinate seamlessly inside [anchorCoord - halfSpan, anchorCoord + halfSpan)
 * so scenic cosmic landmarks repeat infinitely in every direction around the flying ship.
 */
export function wrapEndlessCoordinate(
  itemCoord: number,
  anchorCoord: number,
  halfSpan: number
): number {
  const span = Math.max(1, halfSpan * 2);
  let delta = itemCoord - anchorCoord;
  delta = ((((delta + halfSpan) % span) + span) % span) - halfSpan;
  return anchorCoord + delta;
}

