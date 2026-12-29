import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ASTEROID_MOTION_PRESETS,
  ASTEROID_MOTION_PRESET_COUNT,
  computeElectricShockShudder,
  computeMoltenLavaDripState,
  computePlanetDayNightSunDir,
  computeStormRainAerodynamics,
  evaluateAsteroidMotion,
  evaluateGasMeteoriteCycle,
  stepElectricOrbRepulsion,
  type ElectricOrbRepulsionNode,
} from './asteroidMotion.ts';

test('defines exactly 15 distinct asteroid motion simulation presets', () => {
  assert.equal(ASTEROID_MOTION_PRESET_COUNT, 15);
  assert.equal(ASTEROID_MOTION_PRESETS.length, 15);
  const unique = new Set(ASTEROID_MOTION_PRESETS);
  assert.equal(unique.size, 15);
});

test('all 15 asteroid motion presets stay bounded, finite, and produce distinct paths', () => {
  const out = { x: 0, y: 0, z: 0 };
  const signatures = new Set<string>();

  for (let p = 0; p < ASTEROID_MOTION_PRESET_COUNT; p++) {
    const samples: string[] = [];
    for (let s = 0; s < 6; s++) {
      const timeSec = s * 0.73 + 0.4;
      evaluateAsteroidMotion(p, 100, -40, 220, 18, 12, 10, timeSec, 1.0, 0.35, out);
      assert.ok(Number.isFinite(out.x) && Number.isFinite(out.y) && Number.isFinite(out.z));
      assert.ok(Math.abs(out.x - 100) <= 30, `preset ${p} x out of bound: ${out.x}`);
      assert.ok(Math.abs(out.y + 40) <= 22, `preset ${p} y out of bound: ${out.y}`);
      assert.ok(Math.abs(out.z - 220) <= 20, `preset ${p} z out of bound: ${out.z}`);
      samples.push(`${out.x.toFixed(2)},${out.y.toFixed(2)},${out.z.toFixed(2)}`);
    }
    signatures.add(samples.join('|'));
  }

  assert.equal(signatures.size, 15, 'all 15 motion presets must produce distinct trajectories');
});

test('computePlanetDayNightSunDir returns normalized vector that rotates over time and varies by map', () => {
  const a = { x: 0, y: 0, z: 0 };
  const b = { x: 0, y: 0, z: 0 };
  const c = { x: 0, y: 0, z: 0 };

  computePlanetDayNightSunDir(1, 0, 0, a);
  computePlanetDayNightSunDir(1, 0, 120, b);
  computePlanetDayNightSunDir(2, 0, 0, c);

  for (const v of [a, b, c]) {
    const len = Math.hypot(v.x, v.y, v.z);
    assert.ok(Math.abs(len - 1) < 1e-6, `expected unit vector, got length ${len}`);
  }

  const timeDelta = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const mapDelta = Math.hypot(a.x - c.x, a.y - c.y, a.z - c.z);
  assert.ok(timeDelta > 0.25, 'sun direction must progress smoothly over time');
  assert.ok(mapDelta > 0.25, 'sun direction must vary across maps');
});

test('evaluateGasMeteoriteCycle transitions cleanly through pressurizing, bursting, and reforming', () => {
  const period = 6.8;
  const early = evaluateGasMeteoriteCycle(period * 0.12, 0, period);
  const preBurst = evaluateGasMeteoriteCycle(period * 0.53, 0, period);
  const midBurst = evaluateGasMeteoriteCycle(period * 0.72, 0, period);
  const reform = evaluateGasMeteoriteCycle(period * 0.94, 0, period);

  assert.equal(early.phase, 'pressurizing');
  assert.equal(preBurst.phase, 'pressurizing');
  assert.ok(preBurst.pressure > early.pressure && preBurst.tremor > 0.5);
  assert.ok(preBurst.coreScale > 1.05, 'pressurized shell should swell slightly before rupture');

  assert.equal(midBurst.phase, 'bursting');
  assert.ok(midBurst.burstProgress > 0.35 && midBurst.burstProgress < 0.65);
  assert.ok(midBurst.coreScale < 0.05, 'intact rock shell should shatter away during burst');

  assert.equal(reform.phase, 'reforming');
  assert.ok(reform.coreScale > 0.1 && reform.coreScale < 1.0);
});

test('stepElectricOrbRepulsion pushes nearby Map 7 charge orbs apart and emits a discharge arc', () => {
  const orbs: ElectricOrbRepulsionNode[] = [
    { x: 0, y: 0, z: 0, radius: 8, repelX: 0, repelY: 0, repelZ: 0, velX: 0, velY: 0, velZ: 0, sparkTimer: 0 },
    { x: 18, y: 0, z: 0, radius: 8, repelX: 0, repelY: 0, repelZ: 0, velX: 0, velY: 0, velZ: 0, sparkTimer: 0 },
  ];

  const initialDist = Math.abs((orbs[1].x + orbs[1].repelX) - (orbs[0].x + orbs[0].repelX));
  let emittedArcs = 0;
  for (let step = 0; step < 12; step++) {
    const arcs = stepElectricOrbRepulsion(orbs, 1 / 60, 22, 65, 24);
    emittedArcs += arcs.length;
  }

  const finalDist = Math.abs((orbs[1].x + orbs[1].repelX) - (orbs[0].x + orbs[0].repelX));
  assert.ok(emittedArcs > 0, 'nearby charge orbs must emit repulsion arcs');
  assert.ok(finalDist > initialDist + 1.0, `expected orbs to repel apart (${initialDist} -> ${finalDist})`);
  assert.ok(orbs[0].repelX < 0 && orbs[1].repelX > 0, 'orbs must push away in opposite directions');
  assert.ok(orbs[0].sparkTimer > 0 && orbs[1].sparkTimer > 0, 'repelling orbs must activate spark timers');
});

test('computeElectricShockShudder vibrates sharply when shocked and resets cleanly to zero when clear', () => {
  const clear = computeElectricShockShudder(0, 12.5);
  assert.equal(clear.rollRad, 0);
  assert.equal(clear.pitchRad, 0);
  assert.equal(clear.yawRad, 0);
  assert.equal(clear.jitterX, 0);
  assert.equal(clear.jitterY, 0);
  assert.equal(clear.intensity, 0);

  const peak = computeElectricShockShudder(0.85, 1.04);
  const fading = computeElectricShockShudder(0.2, 1.04);
  assert.ok(peak.intensity > 0.95);
  assert.ok(Math.abs(peak.rollRad) > 0.02 || Math.abs(peak.pitchRad) > 0.02);
  assert.ok(fading.intensity < peak.intensity && fading.intensity > 0);
});

test('computeStormRainAerodynamics generates gusts, drag, control damping, and periodic lightning flashes', () => {
  const calm = computeStormRainAerodynamics(1.15, 0.4, 0);
  assert.equal(calm.gustVelX, 0);
  assert.equal(calm.gustVelY, 0);
  assert.equal(calm.controlDampMult, 1);
  assert.equal(calm.speedDragMult, 1);
  assert.equal(calm.lightningFlash, 0);

  const storm = computeStormRainAerodynamics(1.15, 0.4, 1);
  assert.ok(Number.isFinite(storm.gustVelX) && Number.isFinite(storm.gustVelY));
  assert.ok(storm.controlDampMult < 0.95 && storm.controlDampMult >= 0.62);
  assert.ok(storm.speedDragMult < 0.98 && storm.speedDragMult >= 0.86);
  assert.ok(storm.lightningFlash > 0.7, `expected lightning peak around t=1.15s, got ${storm.lightningFlash}`);

  const quietGap = computeStormRainAerodynamics(3.5, 0.4, 1);
  assert.ok(quietGap.lightningFlash < 0.05);
});

test('computeMoltenLavaDripState swells beneath blob then detaches, accelerates downward, and fades', () => {
  const period = 3.0;
  const swelling = computeMoltenLavaDripState(0.5, 0, period, 14);
  const falling = computeMoltenLavaDripState(2.0, 0, period, 14);
  const fading = computeMoltenLavaDripState(2.9, 0, period, 14);

  assert.ok(swelling.offsetY < 0 && swelling.offsetY > -1.0);
  assert.ok(falling.offsetY < -2.5 && falling.scaleY > swelling.scaleY);
  assert.ok(fading.offsetY < falling.offsetY);
  assert.ok(fading.opacity < falling.opacity && fading.opacity >= 0);
});
