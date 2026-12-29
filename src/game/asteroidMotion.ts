/**
 * Pure, zero-allocation deterministic asteroid motion simulations (15 distinct presets)
 * and algorithmic planetary day/night terminator sun direction calculation.
 */

export type AsteroidMotionPresetId =
  | 'orbital_drift'
  | 'counter_shear'
  | 'lissajous_eight'
  | 'harmonic_wave'
  | 'tumble_cluster'
  | 'elliptical_arc'
  | 'helix_corkscrew'
  | 'pendulum_sweep'
  | 'tidal_pulse'
  | 'diagonal_cross'
  | 'binary_orbit'
  | 'ring_breathe'
  | 'serpentine_s'
  | 'drift_gust'
  | 'meteor_cascade';

export const ASTEROID_MOTION_PRESETS: readonly AsteroidMotionPresetId[] = [
  'orbital_drift',
  'counter_shear',
  'lissajous_eight',
  'harmonic_wave',
  'tumble_cluster',
  'elliptical_arc',
  'helix_corkscrew',
  'pendulum_sweep',
  'tidal_pulse',
  'diagonal_cross',
  'binary_orbit',
  'ring_breathe',
  'serpentine_s',
  'drift_gust',
  'meteor_cascade',
] as const;

export const ASTEROID_MOTION_PRESET_COUNT = ASTEROID_MOTION_PRESETS.length;

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface OrbitAsteroidSpec {
  presetIndex: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  ampX: number;
  ampY: number;
  ampZ: number;
  speed: number;
  phase: number;
  rotX: number;
  rotY: number;
  rotZ: number;
}

/**
 * Evaluates one of 15 distinct smooth, bounded mathematical asteroid trajectories.
 * Writes directly into `out` to guarantee zero GC allocations per frame.
 */
export function evaluateAsteroidMotion(
  presetIndex: number,
  baseX: number,
  baseY: number,
  baseZ: number,
  ampX: number,
  ampY: number,
  ampZ: number,
  timeSec: number,
  speed: number,
  phase: number,
  out: Vec3Like
): void {
  const idx = ((Math.floor(presetIndex) % ASTEROID_MOTION_PRESET_COUNT) + ASTEROID_MOTION_PRESET_COUNT) % ASTEROID_MOTION_PRESET_COUNT;
  const t = timeSec * speed + phase;

  let ox = 0;
  let oy = 0;
  let oz = 0;

  switch (idx) {
    case 0: // orbital_drift — clean tilted orbit
      ox = Math.cos(t) * ampX;
      oy = Math.sin(t) * ampY * 0.52;
      oz = Math.sin(t) * ampZ;
      break;
    case 1: // counter_shear — counter-rotating elliptical drift
      ox = Math.sin(t * 0.92) * ampX;
      oy = Math.sin(t * 0.92 + 0.65) * ampY;
      oz = -Math.cos(t * 0.78) * ampZ;
      break;
    case 2: // lissajous_eight — classic 3D figure-8 harmonic loop
      ox = Math.sin(t) * ampX;
      oy = Math.sin(t * 2.0) * ampY * 0.68;
      oz = Math.cos(t * 1.5 + 0.4) * ampZ * 0.75;
      break;
    case 3: // harmonic_wave — layered sinusoidal ocean swell
      ox = Math.sin(t * 0.65) * ampX * 0.8 + Math.sin(t * 1.95) * ampX * 0.25;
      oy = Math.cos(t * 1.15) * ampY * 0.7 + Math.sin(t * 2.3) * ampY * 0.3;
      oz = Math.sin(t * 0.85 + 1.1) * ampZ;
      break;
    case 4: // tumble_cluster — tight epicyclic cluster wobble
      ox = Math.cos(t * 1.4) * ampX * 0.55 + Math.cos(t * 3.1) * ampX * 0.32;
      oy = Math.sin(t * 1.2) * ampY * 0.5 + Math.sin(t * 2.9) * ampY * 0.3;
      oz = Math.sin(t * 1.55) * ampZ * 0.55 + Math.cos(t * 3.3) * ampZ * 0.25;
      break;
    case 5: // elliptical_arc — wide crescent arc sweeping vertically
      ox = Math.sin(t * 0.7) * ampX * 1.15;
      oy = (Math.cos(t * 0.7) * 0.5 + Math.cos(t * 1.4) * 0.35) * ampY;
      oz = Math.sin(t * 0.7 + 1.57) * ampZ * 0.65;
      break;
    case 6: // helix_corkscrew — corkscrew spiral pulsing along Z
      ox = Math.cos(t * 1.35) * ampX * 0.78;
      oy = Math.sin(t * 1.35) * ampY * 0.78;
      oz = Math.sin(t * 0.45) * ampZ * 1.25;
      break;
    case 7: // pendulum_sweep — broad pendulum arc with gentle rise at apex
      {
        const swing = Math.sin(t * 0.82);
        ox = swing * ampX * 1.18;
        oy = (swing * swing - 0.5) * ampY * 1.15;
        oz = Math.cos(t * 0.41) * ampZ * 0.5;
      }
      break;
    case 8: // tidal_pulse — breathing radial expansion/contraction
      {
        const breath = 0.55 + 0.45 * Math.sin(t * 0.52);
        ox = Math.cos(t * 1.18) * ampX * breath;
        oy = Math.sin(t * 0.94) * ampY * breath;
        oz = Math.sin(t * 1.18 + 0.8) * ampZ * breath;
      }
      break;
    case 9: // diagonal_cross — slanted cross-corridor glide
      {
        const diag = Math.sin(t * 0.76) * 0.85 + Math.sin(t * 1.52) * 0.15;
        ox = diag * ampX;
        oy = diag * ampY * 0.82;
        oz = -Math.cos(t * 0.76) * ampZ * 0.72;
      }
      break;
    case 10: // binary_orbit — slow primary orbit + brisk secondary moonlet epicycle
      ox = Math.cos(t * 0.52) * ampX * 0.68 + Math.cos(t * 2.25) * ampX * 0.32;
      oy = Math.sin(t * 0.52 + 0.5) * ampY * 0.45 + Math.sin(t * 2.25) * ampY * 0.28;
      oz = Math.sin(t * 0.52) * ampZ * 0.68 + Math.sin(t * 2.25) * ampZ * 0.32;
      break;
    case 11: // ring_breathe — flat orbital ring with rhythmic inclination tilt
      {
        const tilt = Math.sin(t * 0.36) * 0.65;
        const rx = Math.cos(t * 1.05);
        const rz = Math.sin(t * 1.05);
        ox = rx * ampX;
        oy = rz * ampY * tilt;
        oz = rz * ampZ;
      }
      break;
    case 12: // serpentine_s — flowing S-curve drift across all 3 axes
      ox = Math.sin(t * 0.68) * ampX;
      oy = Math.sin(t * 1.36 + 0.9) * ampY * 0.72;
      oz = Math.sin(t * 0.68 + Math.cos(t * 0.68) * 0.7) * ampZ;
      break;
    case 13: // drift_gust — smooth wave-packet gusts (eased acceleration)
      {
        const u = t * 0.62;
        const warped = u + Math.sin(u) * 0.55;
        ox = Math.sin(warped) * ampX;
        oy = Math.cos(warped * 0.75 + 0.4) * ampY * 0.78;
        oz = Math.sin(warped * 1.15 - 0.6) * ampZ * 0.84;
      }
      break;
    case 14: // meteor_cascade — slanted looping swoop with slow high apex
    default:
      {
        const s = Math.sin(t * 0.9);
        const c = Math.cos(t * 0.9);
        ox = (s + 0.28 * Math.sin(t * 1.8)) * ampX * 0.88;
        oy = (c - 0.24 * Math.cos(t * 1.8)) * ampY * 0.92;
        oz = Math.sin(t * 0.45 + c * 0.5) * ampZ;
      }
      break;
  }

  out.x = baseX + ox;
  out.y = baseY + oy;
  out.z = baseZ + oz;
}

/**
 * Computes an algorithmic unit sun-direction vector for planetary day/night shading.
 * Ensures planets organically cycle between dramatic sunlit, twilight terminator, and night
 * city-light views based on map index, wall-clock hour/day seed, and elapsed flight time.
 */
export function computePlanetDayNightSunDir(
  mapIndex: number,
  seedMs: number,
  elapsedSec: number,
  out: Vec3Like
): void {
  // Cycle smoothly based on time-of-day seed + deterministic map offset.
  // Offset chosen so Map 1 starts in a cinematic twilight half-lit terminator angle
  // showing BOTH sunlit blue oceans/clouds AND night-side glowing amber city lights!
  const dayFraction = ((seedMs / 86_400_000) % 1 + 1) % 1;
  const baseAngle = dayFraction * Math.PI * 2;
  const mapOffset = (Math.max(1, mapIndex) - 1) * 0.83 + 1.18;
  // Subtle slow rotation during flight so the terminator noticeably feels alive without whiplash
  const azimuth = baseAngle * 0.35 + mapOffset + elapsedSec * 0.022;
  const elevation = 0.26 + Math.sin(mapOffset * 1.3 + elapsedSec * 0.008) * 0.16;

  const cosEl = Math.cos(elevation);
  out.x = Math.cos(azimuth) * cosEl;
  out.y = Math.sin(elevation);
  out.z = Math.sin(azimuth) * cosEl;

  const len = Math.hypot(out.x, out.y, out.z) || 1;
  out.x /= len;
  out.y /= len;
  out.z /= len;
}

export interface GasMeteoriteCycleState {
  phase: 'pressurizing' | 'bursting' | 'reforming';
  /** 0..1 internal gas pressure before rupture */
  pressure: number;
  /** 0..1 high-frequency micro-tremor right before bursting */
  tremor: number;
  /** 0..1 explosion expansion progress while bursting */
  burstProgress: number;
  /** Multiplier for the intact rock shell scale (swells before burst, vanishes during blast, smoothly reforms) */
  coreScale: number;
  /** 0..1 intensity of pressurized glowing gas fissures */
  glowIntensity: number;
}

/**
 * Pure deterministic pressure-buildup -> violent particle rupture -> vapor reform kinematics
 * for Map 3 AAA+ Pressurized Gas Meteorites.
 */
export function evaluateGasMeteoriteCycle(
  timeSec: number,
  phaseOffset: number,
  periodSec = 6.8,
  out: GasMeteoriteCycleState = {
    phase: 'pressurizing',
    pressure: 0,
    tremor: 0,
    burstProgress: 0,
    coreScale: 1,
    glowIntensity: 0.25,
  }
): GasMeteoriteCycleState {
  const safePeriod = Math.max(3.2, periodSec);
  const u = (((timeSec + phaseOffset) / safePeriod) % 1 + 1) % 1;

  // 0.00 -> 0.56: pressurizing (internal gas builds, fissures brighten, shell swells slightly & trembles)
  // 0.56 -> 0.88: bursting (violent pressurized explosion scattering gas plumes & shadowed rock shards!)
  // 0.88 -> 1.00: reforming (dust clears and next pressurized gas meteorite coalesces smoothly)
  if (u < 0.56) {
    const p = u / 0.56;
    const pEase = p * p;
    const preBurst = Math.max(0, (p - 0.68) / 0.32);
    out.phase = 'pressurizing';
    out.pressure = pEase;
    out.tremor = preBurst * preBurst;
    out.burstProgress = 0;
    out.coreScale = 1 + pEase * 0.095 + preBurst * 0.04;
    out.glowIntensity = 0.22 + pEase * 0.78;
  } else if (u < 0.88) {
    const b = (u - 0.56) / 0.32;
    out.phase = 'bursting';
    out.pressure = Math.max(0, 1 - b * 2.5);
    out.tremor = 0;
    out.burstProgress = b;
    out.coreScale = b < 0.08 ? Math.max(0.01, (1 - b / 0.08) * 1.12) : 0.01;
    out.glowIntensity = Math.max(0.1, 1 - b * 0.9);
  } else {
    const r = (u - 0.88) / 0.12;
    const smooth = r * r * (3 - 2 * r);
    out.phase = 'reforming';
    out.pressure = 0;
    out.tremor = 0;
    out.burstProgress = 0;
    out.coreScale = Math.max(0.02, smooth);
    out.glowIntensity = 0.22 * smooth;
  }

  return out;
}

export interface ElectricOrbRepulsionNode {
  /** Base / current nominal world position before repulsion recoil */
  x: number;
  y: number;
  z: number;
  /** Physical radius of the electric charge orb */
  radius: number;
  /** Live repulsion offset applied on top of nominal orbit/track position */
  repelX: number;
  repelY: number;
  repelZ: number;
  /** Live repulsion velocity (decays smoothly with spring-damper) */
  velX: number;
  velY: number;
  velZ: number;
  /** Countdown timer (>0 while discharging a repulsion arc) */
  sparkTimer: number;
}

export interface ElectricRepulsionArc {
  ax: number;
  ay: number;
  az: number;
  bx: number;
  by: number;
  bz: number;
  intensity: number;
}

/**
 * Pure deterministic Map 7 electrostatic mutual repulsion simulation.
 * Whenever two electric charge orbs come within `extraClearance` of each other,
 * they emit a discharge arc and physically repel/bounce away while smoothly
 * springing back toward their bounded corridor envelope.
 */
export function stepElectricOrbRepulsion(
  orbs: ElectricOrbRepulsionNode[],
  dt: number,
  extraClearance = 22,
  impulseStrength = 52,
  maxOffset = 26
): ElectricRepulsionArc[] {
  const safeDt = Math.max(0, Math.min(0.05, dt));
  const arcs: ElectricRepulsionArc[] = [];
  if (safeDt <= 0 || orbs.length === 0) return arcs;

  // 1. Pairwise electrostatic repulsion forces & discharge arcs
  for (let i = 0; i < orbs.length; i++) {
    const a = orbs[i];
    const ax = a.x + a.repelX;
    const ay = a.y + a.repelY;
    const az = a.z + a.repelZ;
    for (let j = i + 1; j < orbs.length; j++) {
      const b = orbs[j];
      const bx = b.x + b.repelX;
      const by = b.y + b.repelY;
      const bz = b.z + b.repelZ;

      const dx = bx - ax;
      const dy = by - ay;
      const dz = bz - az;
      const minSep = a.radius + b.radius + extraClearance;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq >= minSep * minSep) continue;

      const dist = Math.sqrt(distSq);
      // Deterministic non-zero fallback normal if centers coincide exactly
      let nx = 1;
      let ny = 0;
      let nz = 0;
      if (dist > 1e-4) {
        nx = dx / dist;
        ny = dy / dist;
        nz = dz / dist;
      } else {
        const angle = (i * 1.7 + j * 2.3);
        nx = Math.cos(angle);
        ny = Math.sin(angle) * 0.5;
        nz = Math.sin(angle);
        const len = Math.hypot(nx, ny, nz) || 1;
        nx /= len;
        ny /= len;
        nz /= len;
      }

      const overlap = 1 - Math.min(1, dist / Math.max(1, minSep));
      const pushAccel = (0.35 + overlap * 1.65) * impulseStrength;
      const dv = pushAccel * safeDt;

      a.velX -= nx * dv;
      a.velY -= ny * dv;
      a.velZ -= nz * dv;
      b.velX += nx * dv;
      b.velY += ny * dv;
      b.velZ += nz * dv;

      // Instant slight positional separation if deeply overlapping so orbs never clip through each other
      const minHardDist = a.radius + b.radius + 3.0;
      if (dist < minHardDist) {
        const halfPush = (minHardDist - dist) * 0.42;
        a.repelX -= nx * halfPush;
        a.repelY -= ny * halfPush;
        a.repelZ -= nz * halfPush;
        b.repelX += nx * halfPush;
        b.repelY += ny * halfPush;
        b.repelZ += nz * halfPush;
      }

      a.sparkTimer = Math.max(a.sparkTimer, 0.34);
      b.sparkTimer = Math.max(b.sparkTimer, 0.34);

      if (arcs.length < 10) {
        arcs.push({
          ax,
          ay,
          az,
          bx,
          by,
          bz,
          intensity: Math.min(1, 0.45 + overlap * 0.85),
        });
      }
    }
  }

  // 2. Integrate velocity, spring-return toward nominal orbit, and damp smoothly
  const springK = 2.15;
  const damping = Math.exp(-3.4 * safeDt);
  for (let i = 0; i < orbs.length; i++) {
    const o = orbs[i];
    o.sparkTimer = Math.max(0, o.sparkTimer - safeDt);

    o.velX = (o.velX - o.repelX * springK * safeDt) * damping;
    o.velY = (o.velY - o.repelY * springK * safeDt) * damping;
    o.velZ = (o.velZ - o.repelZ * springK * safeDt) * damping;

    o.repelX += o.velX * safeDt;
    o.repelY += o.velY * safeDt;
    o.repelZ += o.velZ * safeDt;

    const offLen = Math.hypot(o.repelX, o.repelY, o.repelZ);
    if (offLen > maxOffset) {
      const s = maxOffset / offLen;
      o.repelX *= s;
      o.repelY *= s;
      o.repelZ *= s;
    }
  }

  return arcs;
}

export interface ElectricShockShudder {
  rollRad: number;
  pitchRad: number;
  yawRad: number;
  jitterX: number;
  jitterY: number;
  intensity: number;
}

/**
 * Pure deterministic high-frequency aircraft electrical shudder when jolted by a Map 7 charge orb.
 */
export function computeElectricShockShudder(
  shockTimerSec: number,
  clockSec: number,
  maxDurationSec = 0.85
): ElectricShockShudder {
  if (!Number.isFinite(shockTimerSec) || shockTimerSec <= 0) {
    return { rollRad: 0, pitchRad: 0, yawRad: 0, jitterX: 0, jitterY: 0, intensity: 0 };
  }
  const safeMax = Math.max(0.15, maxDurationSec);
  const norm = Math.max(0, Math.min(1, shockTimerSec / safeMax));
  const envelope = Math.pow(norm, 0.72);
  const t = Number.isFinite(clockSec) ? clockSec : 0;

  // High-frequency crisp electric spasm vibration across roll, pitch, yaw & micro-lateral jitter
  const s1 = Math.sin(t * 58.0) * 0.65 + Math.sin(t * 97.0 + 1.1) * 0.35;
  const s2 = Math.cos(t * 64.0 + 0.7) * 0.62 + Math.sin(t * 113.0) * 0.38;
  const s3 = Math.sin(t * 73.0 + 2.3);

  return {
    rollRad: s1 * 0.145 * envelope,
    pitchRad: s2 * 0.085 * envelope,
    yawRad: s3 * 0.052 * envelope,
    jitterX: s1 * 0.42 * envelope,
    jitterY: s2 * 0.34 * envelope,
    intensity: envelope,
  };
}

export interface StormRainAerodynamics {
  gustVelX: number;
  gustVelY: number;
  turbulenceRollRad: number;
  turbulencePitchRad: number;
  controlDampMult: number;
  speedDragMult: number;
  lightningFlash: number;
}

/**
 * Pure deterministic aerodynamic disturbance model for Map 9's torrential rainstorm.
 * Produces shifting crosswind/downdraft gusts, airframe buffeting, heavier drag,
 * slightly damped turn response, and occasional brief lightning pulses.
 */
export function computeStormRainAerodynamics(
  clockSec: number,
  playerT: number,
  rainIntensity = 1
): StormRainAerodynamics {
  const k = Math.max(0, Math.min(1.5, Number.isFinite(rainIntensity) ? rainIntensity : 1));
  if (k <= 0.001) {
    return {
      gustVelX: 0,
      gustVelY: 0,
      turbulenceRollRad: 0,
      turbulencePitchRad: 0,
      controlDampMult: 1,
      speedDragMult: 1,
      lightningFlash: 0,
    };
  }
  const t = Number.isFinite(clockSec) ? clockSec : 0;
  const p = Number.isFinite(playerT) ? playerT : 0;

  const squall = 0.65 + 0.35 * Math.sin(t * 0.47 + p * 14.0);
  const crossWave = Math.sin(t * 0.92 + p * 9.5) * 0.62 + Math.sin(t * 2.15 + 0.8) * 0.38;
  const downdraftWave = -0.28 + Math.cos(t * 1.18 + p * 11.0) * 0.48 + Math.sin(t * 2.65) * 0.24;

  const gustVelX = crossWave * 22.0 * squall * k;
  const gustVelY = downdraftWave * 15.5 * squall * k;

  const buffR = Math.sin(t * 9.4 + 0.5) * 0.55 + Math.sin(t * 17.8 + 1.9) * 0.45;
  const buffP = Math.cos(t * 7.8 + 1.2) * 0.6 + Math.sin(t * 15.3) * 0.4;

  const flashPhase = ((t % 5.8) + 5.8) % 5.8;
  const boltA = Math.exp(-Math.pow((flashPhase - 1.15) * 18.0, 2));
  const boltB = Math.exp(-Math.pow((flashPhase - 1.32) * 24.0, 2)) * 0.65;
  const lightningFlash = Math.min(1, Math.max(boltA, boltB) * k);

  return {
    gustVelX,
    gustVelY,
    turbulenceRollRad: buffR * (0.042 + 0.03 * squall) * k,
    turbulencePitchRad: buffP * (0.022 + 0.016 * squall) * k,
    controlDampMult: Math.max(0.62, 1 - 0.22 * k * squall),
    speedDragMult: Math.max(0.86, 1 - 0.075 * k * squall),
    lightningFlash,
  };
}

export interface MoltenLavaDripState {
  offsetY: number;
  scaleX: number;
  scaleY: number;
  opacity: number;
}

/**
 * Pure animation state for a single molten lava droplet hanging beneath a levitating
 * Map 10 pure-lava mass: slowly swells -> stretches -> detaches & falls -> fades & resets.
 */
export function computeMoltenLavaDripState(
  nowSec: number,
  phaseOffset: number,
  periodSec = 2.8,
  dropDistance = 12
): MoltenLavaDripState {
  const safePeriod = Math.max(0.8, Number.isFinite(periodSec) ? periodSec : 2.8);
  const u = ((((nowSec + phaseOffset) % safePeriod) + safePeriod) % safePeriod) / safePeriod;
  const safeDist = Math.max(2, Number.isFinite(dropDistance) ? dropDistance : 12);

  if (u < 0.45) {
    const grow = u / 0.45;
    return {
      offsetY: -0.05 * safeDist * grow,
      scaleX: 0.35 + grow * 0.65,
      scaleY: 0.35 + grow * 1.15,
      opacity: 0.96,
    };
  }
  const fall = (u - 0.45) / 0.55;
  return {
    offsetY: -0.05 * safeDist - fall * fall * safeDist,
    scaleX: Math.max(0.28, 1.0 - fall * 0.52),
    scaleY: Math.min(2.4, 1.5 + fall * 0.95),
    opacity: fall < 0.65 ? 0.98 : Math.max(0, 1 - (fall - 0.65) / 0.35),
  };
}


