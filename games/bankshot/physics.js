import { clamp, pose } from "./run.js?v=hoops1";
export const dt = 1 / 120,
  hoop = 3.05,
  rim = 0.232,
  radius = 0.119,
  glass = -0.41,
  gravity = 9.81;
const bounce = 0.73;
const impact = glass + radius;
// Unfold the board reflection into a longer flight along the court.
const bankDistance = -impact * (1 + 1 / bounce);
export function aim(s, power, side, rainbow) {
  const u = clamp(power, 0, 1);
  const bank = clamp((u - 0.68) / 0.09, 0, 1);
  const t = (rainbow ? 1.37 : 1.02) + 0.055 * (s.distance - 5) + 0.08 * bank;
  const x = side + s.wind * (rainbow ? 1.32 : 1);
  const length =
    bank * bankDistance +
    (u - (0.595 + bank * 0.265)) * 1.52 -
    Math.max(0, 0.42 - u) * 4 +
    Math.max(0, u - 0.94) * 5;
  const start = rainbow ? 2.44 : 1.83;
  const air = (2 * s.wind * (rainbow ? 1.32 : 1)) / (t * t);
  return {
    x: s.x,
    y: start,
    z: s.z,
    vx: (side - s.x) / t,
    vy: (hoop - start) / t + 0.5 * gravity * t,
    vz: -(s.z + length) / t,
    t,
    air,
    rainbow,
    power: u,
    aimX: x,
    spin: 0,
    time: 0,
    trail: [],
    made: false,
    glass: false,
    rim: false,
    blocked: false,
    long: power > 0.92,
    done: false,
  };
}
// Kick the ball away from the cylindrical iron at the nearest point on the rim.
function iron(b) {
  const d = Math.hypot(b.x, b.z);
  if (d < 0.00001) return;
  const nx = b.x * (1 - rim / d),
    ny = b.y - hoop,
    nz = b.z * (1 - rim / d);
  const r = Math.hypot(nx, ny, nz),
    size = radius + 0.011;
  if (r >= size || r < 0.000001) return;
  const v = (b.vx * nx + b.vy * ny + b.vz * nz) / r;
  if (v >= 0) return;
  b.rim = true;
  b.x += (nx * (size - r)) / r;
  b.y += (ny * (size - r)) / r;
  b.z += (nz * (size - r)) / r;
  b.vx -= (1.57 * v * nx) / r;
  b.vy -= (1.57 * v * ny) / r;
  b.vz -= (1.57 * v * nz) / r;
  b.vx *= 0.81;
  b.vz *= 0.81;
}
function contest(s, b) {
  const sin = s.x / s.distance,
    cos = s.z / s.distance;
  const side = cos * b.x - sin * b.z;
  const traveled = s.distance - sin * b.x - cos * b.z;
  for (const g of s.guards) {
    const p = pose(s, g),
      dx = side - p.offset;
    if (Math.abs(traveled - g.reach) > 0.145) continue;
    const hands = Math.abs(Math.abs(dx) - (0.44 - 0.19 * p.jump)) < 0.27;
    const height = p.feet + (hands ? 2.18 + 0.42 * p.jump : 1.96);
    if (Math.abs(dx) < 0.69 && b.y - radius < height) {
      b.blocked = true;
      b.vy = -2.4;
      b.vx = cos * (dx < 0 ? -2 : 2) + sin * 2;
      b.vz = cos * 2;
      return;
    }
  }
}
export function step(s, b) {
  if (b.done) return;
  const prev = b.y;
  b.time += dt;
  b.x += b.vx * dt + 0.5 * b.air * dt * dt;
  b.vx += b.air * dt;
  b.y += b.vy * dt - 0.5 * gravity * dt * dt;
  b.vy -= gravity * dt;
  b.z += b.vz * dt;
  b.spin -= dt * 5;
  b.trail.push({ x: b.x, y: b.y, z: b.z });
  if (b.trail.length > 18) b.trail.shift();
  if (!b.made && !b.blocked) {
    if (b.time < 0.65) contest(s, b);
    if (
      b.z <= impact &&
      b.vz < 0 &&
      b.z > glass - 0.1 &&
      Math.abs(b.x) < 1.01 &&
      b.y > 2.92 &&
      b.y < 4.25
    ) {
      b.z = impact + (impact - b.z) * bounce;
      b.vz *= -bounce;
      b.glass = true;
    }
    iron(b);
    if (
      prev >= hoop &&
      b.y < hoop &&
      Math.hypot(b.x, b.z) < rim - radius + 0.01
    ) {
      b.made = true;
      b.scoredAt = b.time;
      b.vx *= 0.23;
      b.vz *= 0.23;
    }
  }
  if (b.y < radius) {
    b.y = radius;
    b.vy = Math.abs(b.vy) * 0.53;
    b.vz *= 0.7;
    b.vx *= 0.7;
    b.bouncedAt ??= b.time;
  }
  b.done = !!(
    b.time > 2.65 ||
    (b.bouncedAt && b.time - b.bouncedAt > 0.3) ||
    (b.made && b.time - b.scoredAt > 0.68) ||
    (b.blocked && b.time > 0.82)
  );
}
