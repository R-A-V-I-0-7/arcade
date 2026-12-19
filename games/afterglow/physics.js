import { random } from "../shared/art.js";
export const routes = [
  { name: "Marina", length: 1500, time: 48, bend: 1, traffic: 20, pace: 32 },
  { name: "Skyway", length: 2050, time: 57, bend: 1.25, traffic: 32, pace: 36 },
  {
    name: "Midnight",
    length: 2500,
    time: 64,
    bend: 1.5,
    traffic: 44,
    pace: 39,
  },
];
export function center(z, b = 1) {
  return b * (17 * Math.sin(z / 65) + 6 * Math.sin(z / 31));
}
export function slope(z, b = 1) {
  return b * ((17 / 65) * Math.cos(z / 65) + (6 / 31) * Math.cos(z / 31));
}
export function curve(z, b = 1) {
  return b * ((-17 / 4225) * Math.sin(z / 65) - (6 / 961) * Math.sin(z / 31));
}
export function race(index) {
  const route = routes[index];
  const cars = Array.from({ length: route.traffic }, (_, i) => ({
    start: 65 + (i * (route.length - 60)) / route.traffic,
    x: (((i * 7 + Math.floor(i / 4)) % 4) - 1.5) * 4,
    speed: 12 + ((i * 13) % 11),
    passed: false,
  }));
  cars.unshift({ start: 12, x: 2, speed: route.pace, rival: true });
  return initialState(route, cars);
}
function initialState(route, cars) {
  return {
    route,
    cars,
    z: 0,
    x: -2,
    v: 0,
    speed: 0,
    elapsed: 0,
    boost: 48,
    sliding: false,
    using: false,
    shield: 0,
    hits: 0,
    drift: 0,
    near: 0,
    msg: "",
    notice: 0,
    end: null,
  };
}
const infiniteRoute = { name: "Infinite", bend: 1.21, infinite: true };
export function infiniteRace(
  seed = 1 + Math.floor(Math.random() * 2147483646),
) {
  const s = {
    ...initialState(infiniteRoute, []),
    random: random(seed),
    paint: 0,
  };
  traffic(s);
  return s;
}

// Cars travel in staggered groups at the same pace, so lanes cannot bunch
// into an unavoidable wall. There is always at least one open lane on each side.
function traffic(s) {
  const flow = 16;
  const offset = s.z - flow * s.elapsed;
  while (s.cars.length && s.cars[0].start < offset - 14) s.cars.shift();
  // A driver who stops for a while can let the entire convoy leave the scene.
  if (s.cars.length && s.cars[0].start > offset + 330) s.cars.length = 0;
  const difficulty = Math.min(1, s.z / 5500);
  let front = s.cars.at(-1)?.start ?? offset + (s.elapsed === 0 ? 90 : 255);
  function add(x) {
    s.cars.push({
      start: front,
      x,
      speed: flow,
      paint: s.paint++ % 4,
      passed: false,
    });
  }
  if (!s.cars.length) add(s.random() < 0.5 ? -2 : 2);
  while (front - offset < 245) {
    front += 85 - 24 * difficulty + 20 * s.random();
    const side = s.random() < 0.5 ? -1 : 1;
    add(side * (s.random() < 0.5 ? 2 : 6));
    if (s.random() < 0.17 + 0.51 * difficulty)
      add(-side * (s.random() < 0.5 ? 2 : 6));
  }
}
export function distance(car, t) {
  return car.start + car.speed * t;
}
export function step(s, input, dt) {
  if (s.end) return;
  s.elapsed += dt;
  s.shield -= dt;
  s.notice -= dt;
  const bend = curve(s.z, s.route.bend),
    speed = s.speed;
  s.sliding = input.brake && !!input.turn && speed > 17;
  s.using = input.boost && s.boost > 0 && !input.brake;
  const accel = input.brake
    ? s.sliding
      ? -5
      : -22
    : s.using
      ? 17
      : speed > 45
        ? -6
        : 10 - speed * 0.185;
  s.speed = Math.max(0, Math.min(60, speed + accel * dt));
  const grip = s.sliding ? 1.7 : 4.8;
  s.v +=
    ((input.turn * (s.sliding ? 12 : 8) * Math.min(speed / 10, 1) - s.v) *
      grip -
      bend * speed * speed * (s.sliding ? 0.18 : 0.58)) *
    dt;
  s.x += s.v * dt;
  if (s.using) s.boost = Math.max(0, s.boost - 28 * dt);
  if (s.sliding) {
    s.drift += dt;
    s.boost = Math.min(100, s.boost + 23 * dt);
  }
  const hit = (message) => {
    if (s.shield > 0) return;
    s.shield = 1.35;
    s.hits++;
    s.speed *= 0.52;
    s.msg = message;
    s.notice = 0.88;
  };
  if (Math.abs(s.x) > 7.55) {
    s.x = Math.sign(s.x) * 7.55;
    s.v *= -0.38;
    hit("Barrier hit");
  }
  const previousZ = s.z;
  s.z += s.speed * dt;
  if (s.route.infinite) traffic(s);
  // The rival chooses a clear lane before catching slower traffic.
  const rival = s.cars[0];
  if (rival?.rival) {
    const ahead = s.cars.slice(1).filter((c) => {
      const dz = distance(c, s.elapsed) - distance(rival, s.elapsed);
      return dz > -6 && dz < (rival.speed - c.speed) * 1.14;
    });
    if (ahead.some((c) => Math.abs(c.x - (rival.target ?? rival.x)) < 2.2)) {
      const choices = [2, -2, 6, -6].filter((x) =>
        ahead.every((c) => Math.abs(x - c.x) > 2.2),
      );
      rival.target =
        choices.sort(
          (a, b) => Math.abs(a - rival.x) - Math.abs(b - rival.x),
        )[0] ?? rival.x;
    }
    if (rival.target !== undefined)
      rival.x += Math.max(-6 * dt, Math.min(6 * dt, rival.target - rival.x));
  }
  for (const car of s.cars) {
    const gap = distance(car, s.elapsed) - s.z,
      side = Math.abs(s.x - car.x);
    if (Math.abs(gap) > 6) car.inContact = false;
    if (Math.abs(gap) < 4.25 && side < 2.02 && !car.inContact) {
      car.inContact = true;
      if (s.shield <= 0) {
        hit("Contact");
        car.touched = true;
      }
    }
    if (!car.passed && gap < -4.25) {
      car.passed = true;
      if (side < 3.15 && !car.touched && s.shield <= 0) {
        s.boost = Math.min(100, s.boost + 18);
        s.near++;
        s.msg = "Close pass +18";
        s.notice = 0.95;
      }
    }
  }
  if (s.route.infinite) {
    if (s.hits >= 3) s.end = "wreck";
    else if (
      Math.floor(s.z / 1000) > Math.floor(previousZ / 1000) &&
      s.shield <= 0
    ) {
      s.msg =
        Math.floor(s.z / 1000) +
        " KM · " +
        routes[Math.floor(s.z / 1000) % routes.length].name;
      s.notice = 1.6;
    }
  } else if (s.z >= s.route.length) s.end = "finish";
  else if (s.elapsed >= s.route.time) s.end = "timeout";
}
