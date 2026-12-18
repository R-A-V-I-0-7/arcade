import { random } from "../shared/art.js";

export const courts = [
  {
    name: "Sunset Park",
    target: 8,
    clock: 12,
    info: "A single defender. Tap to fake, then shoot as he lands.",
  },
  {
    name: "Neon Heights",
    target: 12,
    clock: 10,
    info: "Crosswinds bend the ball. Move the aiming dot back to the center of the rim.",
  },
  {
    name: "Midnight Pier",
    target: 15,
    clock: 9,
    info: "Two defenders and shifting winds. Save a rainbow for the double team.",
  },
];
export const balls = 6;
export const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
export const swipeLength = (w, h) => Math.min(260, h * 0.31, w * 0.64);
export const today = (date = new Date()) =>
  Number(date.toISOString().slice(0, 10).replaceAll("-", ""));
export function create(seed, mode = "tour") {
  return {
    seed,
    mode,
    level: 0,
    shot: 0,
    total: 0,
    lives: 3,
    hits: 0,
    lastCall: "",
    points: 0,
    chain: 0,
    peak: 0,
    made: 0,
    taken: 0,
    charge: 2,
    rainbow: false,
    started: false,
  };
}
export function trick(run, rng) {
  if (run.mode !== "called") return "";
  let choices = ["Bank", "Swish", "Fake"];
  if (run.charge === 2) choices.push("Rainbow");
  if (run.hits >= 5) {
    choices.push("Fake + Bank", "Fake + Swish");
    if (run.charge === 2) choices.push("Rainbow + Bank", "Rainbow + Swish");
  }
  choices = choices.filter((name) => name !== run.lastCall);
  return choices[Math.floor(rng() * choices.length)];
}
export function possession(run) {
  const rng = random(
    1 + ((run.seed + 31891 * run.shot + 17077 * run.level) % 2147483646),
  );
  for (let k = 0; k < 4; k++) rng();
  const n = run.level;
  const opener = !run.shot && !n,
    far = run.shot % 3 === 2;
  const side = run.shot % 2 ? 1 : -1;
  const x = opener ? 0 : side * (0.65 + rng() * 2.7);
  const distance = far ? 7.1 : opener ? 5.2 : 4.8 + rng() * 1.35;
  const wind =
    n === 0 ? 0 : (rng() < 0.5 ? -1 : 1) * (0.17 + 0.23 * rng() + n * 0.06);
  const guards = Array.from({ length: n === 2 ? 2 : 1 }, (_, i) => ({
    i,
    phase: opener ? 1.2 : rng() * Math.PI * 2,
    reach: i ? 1.03 : 0.87,
    frequency: 1.65 + rng() * 0.8 + n * 0.12,
    delay: i ? 0.55 : 0.15 + rng() * 0.1,
    leap: -5,
    next: opener ? 2.2 : 0.6 + rng() * 1.9,
  }));
  return {
    call: trick(run, rng),
    x,
    z: Math.sqrt(distance ** 2 - x * x),
    distance,
    far,
    wind,
    guards,
    level: n,
    age: 0,
    clock: courts[n].clock,
    launched: false,
    fooled: false,
    flash: 0,
  };
}
export function provoke(s) {
  for (const g of s.guards) {
    if (s.age - g.leap > 1.38) {
      g.leap = s.age + g.delay;
      g.next = g.leap + 2.1 + g.i * 0.3;
    }
  }
}
export function moveGuards(s, dt) {
  s.age += dt;
  s.flash = Math.max(0, s.flash - dt);
  for (const g of s.guards) {
    if (!s.launched && s.age >= g.next) {
      g.leap = s.age;
      g.next = s.age + 2.55 + g.i * 0.37;
    }
  }
}
export function pose(s, g) {
  const elapsed = s.age - g.leap;
  const jump =
    elapsed < 0 || elapsed > 0.88 ? 0 : Math.sin((elapsed * Math.PI) / 0.88);
  const wave = Math.sin(s.age * g.frequency + g.phase);
  const offset =
    s.guards.length === 1
      ? wave * 1.23
      : g.i
        ? -0.57 + 0.75 * wave
        : 0.57 + 0.75 * wave;
  const yaw = Math.atan2(s.x, s.z);
  const r = s.distance - g.reach;
  const x = Math.sin(yaw) * r + Math.cos(yaw) * offset;
  const z = Math.cos(yaw) * r - Math.sin(yaw) * offset;
  return {
    x,
    z,
    offset,
    jump,
    feet: jump * (g.i ? 0.66 : 0.77),
    reach: g.reach,
    i: g.i,
    wave,
    elapsed,
  };
}
export function score(run, s, result) {
  run.shot++;
  run.taken++;
  run.started = true;
  let pts = 0,
    labels = [];
  if (result.made) {
    run.made++;
    run.chain++;
    run.peak = Math.max(run.peak, run.chain);
    pts = s.far ? 3 : 2;
    if (result.rainbow) {
      labels.push("Rainbow");
      pts++;
    }
    if (result.glass) {
      labels.push("Off the glass");
      pts++;
    } else if (!result.rim) {
      labels.push("Swish");
      pts++;
    }
    if (s.fooled) {
      labels.push("Fake out");
      pts++;
    }
    if (s.far) labels.push("Deep three");
    if (run.chain >= 3) {
      pts++;
      labels.push("On fire");
    }
    if (!labels.length) labels.push("Bucket");
    if (!result.rainbow) run.charge = Math.min(2, run.charge + 1);
  } else {
    run.chain = 0;
    labels.push(
      result.blocked
        ? "Blocked"
        : result.timeout
          ? "Shot clock"
          : result.rim
            ? "Rim out"
            : result.long
              ? "Too strong"
              : "Miss",
    );
  }
  if (s.call) {
    const moves = {
      Bank: result.glass,
      Swish: !result.rim && !result.glass,
      Rainbow: result.rainbow,
      Fake: s.fooled,
    };
    const matched = result.made && s.call.split(" + ").every((m) => moves[m]);
    run.lastCall = s.call;
    if (matched) {
      run.hits++;
      run.level = Math.min(2, Math.floor(run.hits / 4));
    } else {
      run.lives--;
      run.chain = 0;
      pts = 0;
      if (result.made) labels = ["Wrong trick", "Wanted " + s.call];
    }
    run.total += pts;
    run.points += pts;
    return { pts, labels, done: run.lives === 0, pass: false };
  }
  run.total += pts;
  run.points += pts;
  const done = run.shot >= balls && run.mode !== "free";
  const pass = run.points >= courts[run.level].target;
  return { pts, labels, done, pass };
}
export function advance(run) {
  run.level++;
  run.shot = 0;
  run.points = 0;
  run.charge = 2;
  run.rainbow = false;
  run.started = false;
}
