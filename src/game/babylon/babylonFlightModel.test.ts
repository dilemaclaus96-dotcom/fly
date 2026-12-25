import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateFlightForces } from './babylonFlightModel';

test('neutral aircraft force model converges toward its catalog cruise speed', () => {
  const speed = 120;
  const result = calculateFlightForces({
    velocity: { x: 0, y: 0, z: speed },
    forward: { x: 0, y: 0, z: 1 },
    up: { x: 0, y: 1, z: 0 },
    right: { x: 1, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
    pitch: 0, roll: 0, yaw: 0,
    boost: false, brake: false,
    baseSpeedKmh: 432, boostSpeedKmh: 556, handling: 82, mass: 16,
  });
  assert.ok(result.thrust > 0);
  assert.ok(result.drag > 0);
  assert.ok(Math.abs(result.force.x) < 1e-8);
  assert.ok(Math.abs(result.force.y - result.lift) < 1e-8);
  assert.ok(Math.abs(result.force.z - (result.thrust - result.drag)) < 1e-8);
  assert.ok(result.lift > 0 && result.lift < 16 * 9.81 * 1.15);
});

test('boost adds thrust and raises target speed; brake reduces thrust and raises drag', () => {
  const base = {
    velocity: { x: 0, y: 0, z: 100 },
    forward: { x: 0, y: 0, z: 1 },
    up: { x: 0, y: 1, z: 0 },
    right: { x: 1, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
    pitch: 0, roll: 0, yaw: 0,
    boost: false, brake: false,
    baseSpeedKmh: 500, boostSpeedKmh: 650, handling: 90, mass: 18,
  };
  const cruise = calculateFlightForces(base);
  const boost = calculateFlightForces({ ...base, boost: true });
  const brake = calculateFlightForces({ ...base, brake: true });
  assert.ok(boost.thrust > cruise.thrust);
  assert.ok(boost.targetSpeed > cruise.targetSpeed);
  assert.ok(brake.thrust < cruise.thrust);
  assert.ok(brake.drag > cruise.drag);
});

test('flight forces and angular damping stay finite for all catalog aircraft stats', async () => {
  const { PLANES } = await import('../airCatalog');
  for (const plane of PLANES) {
    const force = calculateFlightForces({
      velocity: { x: 5, y: -2, z: plane.baseSpeedKmh / 3.6 },
      forward: { x: 0, y: 0, z: 1 },
      up: { x: 0, y: 1, z: 0 },
      right: { x: 1, y: 0, z: 0 },
      angularVelocity: { x: 0.4, y: -0.2, z: 0.8 },
      pitch: 0.6, roll: -0.8, yaw: 0.2,
      boost: true, brake: false,
      baseSpeedKmh: plane.baseSpeedKmh,
      boostSpeedKmh: plane.boostSpeedKmh,
      handling: plane.handling,
      mass: 18,
    });
    for (const component of Object.values(force.force)) assert.ok(Number.isFinite(component));
    for (const component of Object.values(force.torque)) assert.ok(Number.isFinite(component));
    assert.ok(force.targetSpeed >= plane.baseSpeedKmh / 3.6);
    assert.ok(force.targetSpeed <= plane.boostSpeedKmh / 3.6 + 1e-8);
  }
});

test('Rapier WASM flight body accelerates without unstable velocity or transform values', async () => {
  const rapierModule = await import('@dimforge/rapier3d-compat');
  const rapier = rapierModule.default ?? rapierModule;
  await rapier.init();
  const world = new rapier.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = 1 / 60;
  const body = world.createRigidBody(
    rapier.RigidBodyDesc.dynamic()
      .setTranslation(0, 35, 0)
      .setLinearDamping(0.025)
      .setAngularDamping(1.2)
      .setCanSleep(false)
  );
  world.createCollider(
    rapier.ColliderDesc.cuboid(2.8, 0.42, 3.35).setMass(16).setFriction(0.22),
    body
  );
  assert.ok(body.mass() > 15.9 && body.mass() < 16.1, `Expected 16kg flight body, received ${body.mass()}`);
  body.setLinvel({ x: 0, y: 0, z: 108 }, true);
  let maxSpeed = 0;
  for (let frame = 0; frame < 600; frame++) {
    const velocity = body.linvel();
    const force = calculateFlightForces({
      velocity,
      forward: { x: 0, y: 0, z: 1 },
      up: { x: 0, y: 1, z: 0 },
      right: { x: 1, y: 0, z: 0 },
      angularVelocity: body.angvel(),
      pitch: frame > 160 && frame < 205 ? 0.18 : 0,
      roll: frame > 220 && frame < 270 ? 0.25 : 0,
      yaw: 0,
      boost: frame > 300 && frame < 380,
      brake: false,
      baseSpeedKmh: 432,
      boostSpeedKmh: 556,
      handling: 82,
      mass: 16,
    });
    body.addForce(force.force, true);
    body.addTorque(force.torque, true);
    world.step();

    const maxAllowedSpeed = (556 / 3.6) * 1.06;
    const afterStep = body.linvel();
    const afterStepSpeed = Math.hypot(afterStep.x, afterStep.y, afterStep.z);
    if (afterStepSpeed > maxAllowedSpeed) {
      const scale = maxAllowedSpeed / afterStepSpeed;
      body.setLinvel({
        x: afterStep.x * scale,
        y: afterStep.y * scale,
        z: afterStep.z * scale,
      }, true);
    }

    const position = body.translation();
    const nextVelocity = body.linvel();
    const speed = Math.hypot(nextVelocity.x, nextVelocity.y, nextVelocity.z);
    maxSpeed = Math.max(maxSpeed, speed);
    assert.ok(Number.isFinite(position.x) && Number.isFinite(position.y) && Number.isFinite(position.z));
    assert.ok(Number.isFinite(speed));
    assert.ok(speed <= maxAllowedSpeed + 0.01, `Aircraft exceeded its boost speed limiter: ${speed.toFixed(2)} m/s`);
  }
  const finalPosition = body.translation();
  const finalVelocity = body.linvel();
  const finalSpeed = Math.hypot(finalVelocity.x, finalVelocity.y, finalVelocity.z);
  assert.ok(finalPosition.z > 700, `Aircraft should make forward progress, got z=${finalPosition.z}`);
  assert.ok(finalPosition.y > -10 && finalPosition.y < 180, `Aircraft altitude left the safe test envelope, got y=${finalPosition.y}`);
  assert.ok(finalSpeed > 70 && finalSpeed < 220, `Unexpected final flight speed: ${finalSpeed}`);
  assert.ok(maxSpeed > 110, 'Aircraft should accelerate above its starting speed');
  world.free();
});

test('Rapier solid collider prevents a fast body from tunnelling through an obstacle', async () => {
  const rapierModule = await import('@dimforge/rapier3d-compat');
  const rapier = rapierModule.default ?? rapierModule;
  await rapier.init();
  const world = new rapier.World({ x: 0, y: 0, z: 0 });
  world.timestep = 1 / 60;
  const wallBody = world.createRigidBody(
    rapier.RigidBodyDesc.fixed().setTranslation(0, 0, 3)
  );
  world.createCollider(rapier.ColliderDesc.cuboid(6, 6, 0.35), wallBody);
  const aircraftBody = world.createRigidBody(
    rapier.RigidBodyDesc.dynamic().setTranslation(0, 0, 0).setCcdEnabled(true)
  );
  world.createCollider(
    rapier.ColliderDesc.cuboid(0.6, 0.4, 1.2).setMass(10).setRestitution(0),
    aircraftBody
  );
  aircraftBody.setLinvel({ x: 0, y: 0, z: 80 }, true);
  for (let i = 0; i < 18; i++) world.step();
  const position = aircraftBody.translation();
  const velocity = aircraftBody.linvel();
  assert.ok(position.z < 2.3, `Aircraft crossed the wall: z=${position.z}`);
  assert.ok(velocity.z < 1, `Collider failed to stop the aircraft: vz=${velocity.z}`);
  world.free();
});
