import { random } from "../shared/art.js";

export const dt = 1 / 120;
const { PI, cos, sin, abs, hypot, max, min } = Math;
const clamp = (n, a, b) => max(a, min(b, n));
export const titans = [
  {
    name: "The Gilded Manta",
    title: "Sea of dawn",
    hp: 205,
    patterns: ["fan", "twin", "skyfall", "fan", "lance"],
  },
  {
    name: "Thorncoil",
    title: "Jade narrows",
    hp: 310,
    patterns: ["helix", "lance", "fan", "fork", "helix", "skyfall"],
  },
  {
    name: "Crown of Ash",
    title: "The last sun",
    hp: 410,
    patterns: ["halo", "fork", "skyfall", "lance", "helix", "twin", "halo"],
  },
];
export const relics = {
  twin: [
    "Forked flame",
    "Two extra streams cover a wider arc.",
    "M12 21V11L4 3m8 8 8-8M4 9V3h6m4 0h6v6",
  ],
  crystal: [
    "Stormglass",
    "Reflected shots deal double damage.",
    "M12 2 3 12l9 10 9-10ZM3 12h18M12 2v20",
  ],
  heart: [
    "Basilisk heart",
    "Gain two hearts and restore full health.",
    "M12 21 3 12C-2 3 8 0 12 7c4-7 14-4 9 5Z",
  ],
  focus: [
    "Sun lance",
    "Stay aligned for a second to fire a continuous beam.",
    "M12 2v20M7 5l-3 7 3 7m10-14 3 7-3 7",
  ],
  after: [
    "Aftershock",
    "A second pulse follows the first after a short delay.",
    "M7 5a9 9 0 1 0 10 0M10 8a5 5 0 1 0 4 0m-2-6v9",
  ],
  frost: [
    "Cold front",
    "Slow every incoming fireball by 25%.",
    "M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3",
  ],
  hunger: [
    "Blood moon",
    "At two hearts or less, triple the damage of your fire.",
    "M12 2Q4 10 4 15a8 8 0 0 0 16 0Q20 10 12 2ZM8 15q0 3 3 3",
  ],
  swift: [
    "Tailwind",
    "Pulse recharges a full second faster.",
    "M3 6h9a2 2 0 1 0-2-2M2 12h17a3 3 0 1 0-3-3M5 18h8a2 2 0 1 1-2 2",
  ],
};
export function voyage(seed, daily = false) {
  return {
    seed,
    daily,
    round: 0,
    life: 5,
    max: 5,
    build: [],
    reflected: 0,
    score: 0,
  };
}
function rngOf(key) {
  const rng = random(1 + (key % 2147483646));
  for (let i = 0; i < 5; i++) rng();
  return rng;
}
export function offers(run) {
  const rng = rngOf(run.seed + run.round * 11521);
  const list = Object.keys(relics).filter((k) => !run.build.includes(k));
  return Array.from(
    { length: Math.min(3, list.length) },
    () => list.splice(Math.floor(list.length * rng()), 1)[0],
  );
}
export function ascend(run, choice) {
  if (choice && !run.build.includes(choice)) {
    run.build.push(choice);
    if (choice === "heart") {
      run.max += 2;
      run.life = run.max;
    }
  }
  run.round++;
  run.life = min(run.max, run.life + 1);
}
export function battle(run) {
  const index = run.round % 3,
    boss = titans[index],
    rng = rngOf(run.seed + run.round * 1543);
  const cycle = Math.floor(run.round / 3);
  const cap = boss.hp + cycle * 94,
    patterns = boss.patterns.slice();
  // The first volley is a fair introduction. The rest of the sequence varies by run.
  for (let i = patterns.length - 1; i > 1; i--) {
    const j = 1 + Math.floor(rng() * i);
    [patterns[i], patterns[j]] = [patterns[j], patterns[i]];
  }
  return {
    run,
    index,
    cycle,
    rng,
    patterns,
    time: 0,
    pattern: 0,
    phase: rng() * 6.28,
    life: run.life,
    max: run.max,
    player: { x: 0.5, y: 0.81, vx: 0, vy: 0 },
    boss: { x: 0.5, y: 0.17, hp: cap, cap },
    bullets: [],
    flames: [],
    beams: [],
    events: [],
    next: 1.4,
    fire: 0.2,
    inv: 0,
    flash: 0,
    charge: 0,
    echo: 0,
    pulse: 0,
    streak: 0,
    reflected: 0,
    focus: 0,
    result: null,
  };
}
const has = (s, k) => s.run.build.includes(k);
export const cooldown = (s) => (has(s, "swift") ? 2.15 : 3.15);
export const aligned = (s) => abs(s.player.x - s.boss.x) < 0.135;
const emit = (s, kind, x, y, n = 0) => s.events.push({ kind, x, y, n });
// In the same coordinate system as reflection, give the player a visual cue
// just before shots enter reach. Position still matters during the pulse.
const distance = (o, p) => hypot((o.x - p.x) * 0.85, o.y - p.y);
export const inReach = (s) =>
  !s.result &&
  s.charge === 0 &&
  s.bullets.some((o) => distance(o, s.player) < 0.22);
function shock(s) {
  s.pulse = 0.51;
  s.volleyReturns = 0;
  emit(s, "pulse", s.player.x, s.player.y);
}
export function parry(s) {
  if (s.result || s.charge > 0) return false;
  shock(s);
  s.charge = cooldown(s);
  if (has(s, "after")) s.echo = 0.87;
  return true;
}
function harm(s) {
  if (s.inv > 0 || s.pulse > 0 || s.result) return;
  s.life--;
  s.streak = 0;
  s.inv = 1.48;
  s.charge = max(0, s.charge - 0.85);
  emit(s, "hurt", s.player.x, s.player.y);
  if (s.life <= 0) s.result = "lost";
}
function orb(s, x, y, angle, v, big = false) {
  s.bullets.push({
    x,
    y,
    vx: v * sin(angle),
    vy: v * cos(angle),
    r: big ? 0.027 : 0.017,
    grazed: false,
  });
}
function volley(s) {
  const { x, y } = s.boss,
    n = s.index,
    p = s.player;
  const base = Math.atan2(p.x - x, p.y - y),
    speed =
      0.305 +
      0.042 * n +
      min(0.14, s.cycle * 0.035) +
      min(0.102, s.time * 0.001);
  const kind = s.patterns[s.pattern++ % s.patterns.length];
  const spread = (X, Y, a, k, v) => {
    for (let j = -k; j <= k; j++) orb(s, X, Y, a + j * 0.225, v);
  };
  const beam = (X, w, delay) =>
    s.beams.push({ x: clamp(X, 0.07, 0.93), w, delay });
  switch (kind) {
    case "fan":
      spread(x, y, base, 2 + n, speed);
      break;
    case "twin":
      for (const side of [-1, 1])
        spread(x + 0.12 * side, y, base - side * 0.13, 1, speed * 0.94);
      break;
    case "skyfall": {
      const gap = Math.floor(s.rng() * 7);
      for (let i = 0; i < 8; i++)
        if (i !== gap && i !== gap + 1)
          orb(s, 0.0625 + 0.125 * i, -0.02, 0, speed * 1.22, true);
      break;
    }
    case "lance":
      beam(p.x, 0.14, 1.1);
      break;
    case "fork":
      beam(p.x - 0.135, 0.125, 1.03);
      beam(p.x + 0.135, 0.125, 1.03);
      spread(x, y, base, 1, speed);
      break;
    case "helix":
      for (let i = 0; i < 9; i++)
        orb(
          s,
          x,
          y,
          (i - 4) * 0.21 + base,
          speed * (i % 2 ? 0.8 : 1.25),
          i % 2 === 1,
        );
      break;
    case "halo":
      for (let i = 0; i < 13; i++)
        orb(s, x, y, (i - 6) * 0.17 + sin(s.time) * 0.22, speed * 0.86);
      beam(p.x, 0.094, 1.34);
      break;
  }
  emit(s, "cast", x, y);
  s.next +=
    max(
      0.79,
      1.82 - 0.22 * n - 0.1 * s.cycle - 0.28 * (1 - s.boss.hp / s.boss.cap),
    ) +
    s.rng() * 0.18;
}
function impact(s, v) {
  s.boss.hp = max(0, s.boss.hp - v);
  s.flash = 0.075;
  emit(s, "hit", s.boss.x, s.boss.y, v);
  if (s.boss.hp <= 0) s.result = "won";
}
function reflect(s, o) {
  s.reflected++;
  s.streak++;
  s.volleyReturns++;
  s.flames.push({ x: o.x, y: o.y, reflected: true, vx: 0 });
  emit(s, "reflect", o.x, o.y, s.streak);
}
function travel(s) {
  const p = s.player,
    b = s.boss;
  s.flames = s.flames.filter((o) => {
    if (o.reflected) {
      const d = hypot(b.x - o.x, b.y - o.y);
      if (d < 0.065) {
        impact(s, has(s, "crystal") ? 20 : 10);
        return false;
      }
      o.x += ((b.x - o.x) / d) * dt * 1.9;
      o.y += ((b.y - o.y) / d) * dt * 1.9;
    } else {
      o.y -= dt * 1.83;
      o.x += dt * o.vx;
      if (o.y <= b.y + 0.046) {
        if (abs(o.x - b.x) < 0.145) impact(s, o.damage);
        return false;
      }
    }
    return true;
  });
  if (s.result) return;
  s.bullets = s.bullets.filter((o) => {
    const rate = has(s, "frost") ? 0.75 : 1;
    o.x += o.vx * dt * rate;
    o.y += o.vy * dt * rate;
    const d = distance(o, p);
    if (s.pulse > 0 && d < 0.16) {
      reflect(s, o);
      return false;
    }
    if (d < o.r + 0.014) {
      harm(s);
      return false;
    }
    if (!o.grazed && d < o.r + 0.052) {
      o.grazed = true;
      s.charge = max(0, s.charge - 0.24);
      emit(s, "graze", o.x, o.y);
    }
    return o.x > -0.1 && o.x < 1.1 && o.y < 1.12 && o.y > -0.1;
  });
  s.beams = s.beams.filter((l) => {
    l.delay -= dt;
    if (l.delay <= 0 && abs(p.x - l.x) < l.w / 2 + 0.01) harm(s);
    return l.delay > -0.36;
  });
}
export function step(s, x, y) {
  if (s.result) return;
  s.time += dt;
  const b = s.boss,
    p = s.player;
  const w = s.time * (0.65 + 0.07 * s.index) + s.phase;
  b.x = 0.5 + (0.165 + 0.053 * s.index) * sin(w) + 0.052 * sin(w * 2.4);
  b.y = 0.169 + 0.022 * sin(w * 2.1);
  for (const k of ["inv", "flash", "charge", "pulse"]) s[k] = max(0, s[k] - dt);
  if (s.echo > 0 && (s.echo -= dt) <= 0) shock(s);
  const v = 0.72 / max(1, hypot(x, y));
  p.vx += (x * v - p.vx) * 0.17;
  p.vy += (y * v * 0.94 - p.vy) * 0.17;
  p.x = clamp(p.x + p.vx * dt, 0.052, 0.948);
  p.y = clamp(p.y + p.vy * dt, 0.364, 0.932);
  if (s.time >= s.next) volley(s);
  s.focus = aligned(s) ? min(s.focus + dt, 1.1) : 0;
  if (s.time >= s.fire) {
    const flame = has(s, "hunger") && s.life <= 2 ? 3 : 1;
    const damage = flame * (s.focus >= 1 && has(s, "focus") ? 5 : 2);
    s.flames.push({ x: p.x, y: p.y - 0.024, vx: 0, damage });
    if (has(s, "twin"))
      for (const side of [-1, 1])
        s.flames.push({
          x: p.x + 0.057 * side,
          y: p.y,
          vx: 0.23 * side,
          damage: flame * 1.5,
        });
    emit(s, "fire", p.x, p.y);
    s.fire += 0.19;
  }
  travel(s);
  if (s.result) {
    s.run.life = s.life;
    s.run.reflected += s.reflected;
    s.run.score +=
      Math.floor(s.boss.cap - s.boss.hp) +
      s.reflected * 20 +
      (s.result === "won" ? 500 + s.life * 50 : 0);
    emit(s, s.result, b.x, b.y);
  }
}
