export interface VectorLike {
  x: number;
  y: number;
  z: number;
}

export interface FlightForceInput {
  velocity: VectorLike;
  forward: VectorLike;
  up: VectorLike;
  right: VectorLike;
  angularVelocity: VectorLike;
  pitch: number;
  roll: number;
  yaw: number;
  boost: boolean;
  brake: boolean;
  baseSpeedKmh: number;
  boostSpeedKmh: number;
  handling: number;
  mass: number;
}

export interface FlightForceOutput {
  force: VectorLike;
  torque: VectorLike;
  speed: number;
  lift: number;
  thrust: number;
  drag: number;
  targetSpeed: number;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

const dot = (a: VectorLike, b: VectorLike): number =>
  a.x * b.x + a.y * b.y + a.z * b.z;

export function calculateFlightForces(input: FlightForceInput): FlightForceOutput {
  const speed = Math.hypot(input.velocity.x, input.velocity.y, input.velocity.z);
  const forwardSpeed = Math.max(0, dot(input.velocity, input.forward));
  const mass = Math.max(1, input.mass);
  const handling = clamp(input.handling, 60, 110) / 85;
  const cruiseSpeed = Math.max(1, input.baseSpeedKmh / 3.6);
  const boostSpeed = Math.max(cruiseSpeed, input.boostSpeedKmh / 3.6);

  // The quadratic drag coefficient is tuned so the neutral-throttle terminal
  // speed is close to the aircraft's catalog cruise speed.
  const dragCoefficient = 0.0082;
  const cruiseThrust = cruiseSpeed * cruiseSpeed * dragCoefficient;
  const thrust = input.brake ? cruiseThrust * 0.24 : input.boost ? cruiseThrust * (boostSpeed / cruiseSpeed) ** 2 : cruiseThrust;
  const drag = speed * speed * dragCoefficient * (input.brake ? 1.8 : 1);
  const velocityScale = speed > 0.001 ? drag / speed : 0;
  const liftAuthority = clamp((forwardSpeed - cruiseSpeed * 0.45) / (cruiseSpeed * 0.55), 0, 1.08);
  const lift = mass * 9.81 * liftAuthority;

  const force = {
    x: input.forward.x * thrust - input.velocity.x * velocityScale +
      input.up.x * lift - input.right.x * dot(input.velocity, input.right) * mass * 0.58,
    y: input.forward.y * thrust - input.velocity.y * velocityScale +
      input.up.y * lift - input.right.y * dot(input.velocity, input.right) * mass * 0.58,
    z: input.forward.z * thrust - input.velocity.z * velocityScale +
      input.up.z * lift - input.right.z * dot(input.velocity, input.right) * mass * 0.58,
  };

  const torque = {
    x: -input.pitch * (10.5 + handling * 3.4) - input.angularVelocity.x * 6.2,
    y: input.yaw * (5.5 + handling * 1.7) - input.angularVelocity.y * 5.4,
    z: -input.roll * (17.5 + handling * 4.2) - input.angularVelocity.z * 7.2,
  };

  return {
    force,
    torque,
    speed,
    lift,
    thrust,
    drag,
    targetSpeed: input.boost ? boostSpeed : cruiseSpeed,
  };
}
