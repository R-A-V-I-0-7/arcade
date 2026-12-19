import { random } from "../shared/art.js";

const { cos, sin, hypot, abs, min, max, PI } = Math;
export const DT = 1 / 60,
  SLAP = 1.42,
  HOP = 2.75,
  MAX = 8,
  END = 180;
export const distance = (a, b) => hypot(a.x - b.x, a.y - b.y);
export const clamp = (v, a, b) => min(b, max(a, v));
const ring = (q, r) => max(abs(q), abs(r), abs(q + r));
const choose = (arr, rng) => arr[Math.floor(rng() * arr.length)];
export const actions = () => ({ x: 0, y: 0, slap: false, hop: false });
export function move(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return { x: 0, y: 0 };
  const norm = max(1, hypot(x, y));
  return { x: x / norm, y: y / norm };
}

// Seed the coastline and sink it from the outside in. Every remaining tile
// has a neighbor one ring closer to the center, right up to sudden death.
export function island(seed) {
  const rng = random(seed || 1),
    tiles = [];
  for (let r = -4; r <= 4; r++)
    for (let q = -4; q <= 4; q++) {
      const layer = ring(q, r);
      if (layer > 4 || (layer === 4 && rng() < 0.28)) continue;
      tiles.push({
        x: Math.sqrt(3) * (q + r / 2),
        y: 1.5 * r,
        layer,
        order: layer + rng(),
        style: rng(),
      });
    }
  const order = tiles.slice().sort((a, b) => b.order - a.order);
  order.forEach((tile, i) => {
    tile.end =
      i === order.length - 1
        ? END
        : 10 +
          Math.floor(i / 3) *
            Math.floor(151 / Math.ceil((order.length - 1) / 3));
  });
  return tiles;
}
export function onLand(tiles, p, t) {
  for (const h of tiles) {
    if (h.end <= t) continue;
    const dx = abs(h.x - p.x),
      dy = abs(h.y - p.y);
    if (dx <= 0.876 && dy + dx / Math.sqrt(3) <= 1.01) return h;
  }
  return null;
}
export function create(seed, players) {
  if (players.length < 2 || players.length > MAX)
    throw new RangeError("Use 2 to 8 players");
  const rng = random(seed),
    phase = rng() * PI * 2;
  const tiles = island(seed);
  const crabs = players.map((p, i) => {
    const a = phase + (2 * PI * i) / players.length;
    const point = { x: cos(a) * 3.85, y: sin(a) * 3.85 };
    return {
      id: p.id,
      bot: p.bot,
      ...point,
      vx: 0,
      vy: 0,
      face: point.x < 0 ? 1 : -1,
      lives: 3,
      hits: 0,
      outs: 0,
      lastHit: -1,
      credit: 0,
      slap: 0,
      hop: 0,
      air: 0,
      stun: 0,
      safe: 0,
      wet: 0,
      out: 0,
      item: "",
      brain: 0,
    };
  });
  return {
    seed,
    rng,
    tiles,
    crabs,
    t: -3,
    finished: false,
    winner: null,
    events: [],
    hazard: null,
    loot: [],
    nextLoot: 2,
    nextRisk: 9,
    risk: Math.floor(3 * rng()),
  };
}
function event(s, type, p, extra = {}) {
  s.events.push({ type, x: p.x, y: p.y, id: p.id, ...extra });
}
function push(s, p, dx, dy, speed, source) {
  if (p.safe > 0 || p.air > 0 || p.out) return;
  if (p.item === "shield") {
    p.item = "";
    p.safe = 0.65;
    event(s, "block", p);
    return;
  }
  const len = hypot(dx, dy) || 1;
  p.vx = (dx / len) * speed;
  p.vy = (dy / len) * speed;
  p.stun = 0.24;
  p.safe = 0.49;
  if (source) {
    source.hits++;
    p.lastHit = source.id;
    p.credit = 2.2;
  }
  event(s, "hit", p);
}
function act(s, p, i) {
  if (p.out || p.air > 0 || (p.stun > 0 && !(p.wet && i.hop && !p.hop))) return;
  const dir = move(i.x, i.y);
  if (i.hop && !p.hop) {
    p.hop = HOP;
    p.air = 0.49;
    p.wet = 0;
    p.stun = 0;
    p.vx = dir.x * 6.45;
    p.vy = dir.y * 6.45;
    event(s, "hop", p);
  } else if (i.slap && !p.slap && p.wet === 0) {
    p.slap = SLAP;
    const strong = p.item === "claw";
    if (strong) p.item = "";
    const reach = strong ? 3.3 : 2.22;
    event(s, "slap", p, { reach });
    for (const other of s.crabs) {
      if (other === p || distance(other, p) > reach) continue;
      push(s, other, other.x - p.x, other.y - p.y, strong ? 26 : 17, p);
    }
  }
}
export function advance(p, input, dt) {
  const dir = move(input.x, input.y);
  if (abs(dir.x) > 0.12) p.face = Math.sign(dir.x);
  const k = p.stun > 0 ? 2.5 : p.air > 0 ? 0.94 : 12;
  const speed = p.stun > 0 ? 0 : p.air > 0 ? 5.6 : 4.2;
  const ease = 1 - Math.exp(-k * dt);
  p.vx += (dir.x * speed - p.vx) * ease;
  p.vy += (dir.y * speed - p.vy) * ease;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
}
function splash(s, p) {
  p.lives--;
  p.out = p.lives ? 1.65 : 999;
  p.item = "";
  if (p.credit > 0) {
    const hitter = s.crabs.find((q) => q.id === p.lastHit);
    if (hitter) hitter.outs++;
  }
  event(s, "splash", p, { lives: p.lives });
}
function respawn(s, p) {
  const safe = s.tiles.filter((h) => h.end > s.t + 2.7);
  const viable = safe.length ? safe : [s.tiles.find((h) => h.layer === 0)];
  const others = s.crabs.filter((q) => !q.out && q !== p);
  const score = (h) =>
    min(4, ...others.map((q) => distance(h, q))) - h.layer * 0.43;
  const tile = viable.sort((a, b) => score(b) - score(a))[0];
  Object.assign(p, {
    x: tile.x,
    y: tile.y,
    vx: 0,
    vy: 0,
    air: 0,
    stun: 0,
    wet: 0,
    safe: 1.8,
    credit: 0,
    slap: 0,
    hop: 0,
    out: 0,
  });
  event(s, "return", p);
}
function hazards(s) {
  const living = s.crabs.filter((p) => !p.out);
  if (s.t >= s.nextLoot) {
    const free = s.tiles.filter(
      (h) =>
        h.end > s.t + 8 &&
        h.layer <= 3 &&
        s.loot.every((l) => distance(l, h) > 1),
    );
    if (free.length && s.loot.length < 3) {
      const { x, y } = choose(free, s.rng);
      s.loot.push({
        x,
        y,
        item: s.rng() < 0.5 ? "shield" : "claw",
        until: s.t + 13,
      });
    }
    s.nextLoot += 6;
  }
  s.loot = s.loot.filter((l) => {
    if (s.t > l.until || !onLand(s.tiles, l, s.t)) return false;
    const p = living.find((p) => !p.item && !p.air && distance(p, l) < 0.69);
    if (!p) return true;
    p.item = l.item;
    event(s, l.item, p);
    return false;
  });
  if (s.t >= s.nextRisk && living.length) {
    const type = ["eruption", "wave", "quake"][s.risk++ % 3];
    const target = choose(living, s.rng);
    const spots = [{ x: target.x, y: target.y }];
    if (type === "eruption") {
      for (const q of living)
        if (
          q !== target &&
          spots.length < 4 &&
          spots.every((t) => distance(q, t) > 2.7)
        )
          spots.push({ x: q.x, y: q.y });
    }
    s.hazard = {
      type,
      spots,
      sign: s.rng() < 0.5 ? 1 : -1,
      at: s.t + 2,
      done: false,
    };
    s.nextRisk += max(5.8, 12 - s.t * 0.044);
    event(s, "warning", target, { label: type });
  }
  const h = s.hazard;
  if (!h) return;
  if (s.t >= h.at && !h.done) {
    h.done = true;
    for (const p of living) {
      if (h.type === "wave") push(s, p, h.sign, 0, 11);
      else if (h.type === "quake") push(s, p, p.x || 0.15, p.y, 8);
      else
        for (const spot of h.spots)
          if (distance(p, spot) < 1.85)
            push(s, p, p.x - spot.x || 0.12, p.y - spot.y, 17);
    }
    event(s, h.type, h.spots[0]);
  }
  if (s.t > h.at + 0.65) s.hazard = null;
}
function botInput(s, p) {
  const safe = s.tiles.filter((h) => h.end > s.t + 1.75 && h.layer < 4);
  const near = safe.sort((a, b) => distance(a, p) - distance(b, p))[0] || {
    x: 0,
    y: 0,
  };
  const rival = s.crabs
    .filter((q) => q !== p && !q.out)
    .sort((a, b) => distance(p, a) - distance(p, b))[0];
  const bonus = s.loot.find((l) => !p.item && distance(l, p) < 3.8);
  const risk = s.hazard,
    threat =
      risk &&
      !risk.done &&
      risk.at - s.t < 0.36 &&
      (risk.type !== "eruption" || risk.spots.some((h) => distance(p, h) < 2));
  let target = bonus || rival || near;
  if (!onLand(s.tiles, p, s.t + 1.2) || Math.hypot(p.x, p.y) > 5.15 || p.wet)
    target = near;
  const d = max(1, distance(target, p)),
    k = s.rng() * 0.48 + 0.45;
  const hop = (p.wet || threat) && s.rng() < 0.67;
  const dir = move(
    ((target.x - p.x) / d) * k + (s.rng() - 0.5) * 0.45,
    ((target.y - p.y) / d) * k + (s.rng() - 0.5) * 0.45,
  );
  return {
    ...dir,
    hop,
    slap: !!rival && distance(rival, p) < 2.08 && s.rng() < 0.38,
  };
}
export function step(s, inputs = {}) {
  if (s.finished) return;
  s.t += DT;
  if (s.t < 0) return;
  const live = s.crabs;
  for (const p of live) {
    if (!p.lives) continue;
    if (p.out) {
      if ((p.out -= DT) <= 0) respawn(s, p);
      continue;
    }
    for (const k of ["slap", "hop", "stun", "safe", "credit", "air"])
      p[k] = max(0, p[k] - DT);
    if (p.bot && (p.brain -= DT) <= 0) {
      p.intent = botInput(s, p);
      p.brain = 0.13 + s.rng() * 0.125;
    }
    const input = (p.bot ? p.intent : inputs[p.id]) || actions();
    act(s, p, input);
    advance(p, input, DT);
  }
  for (let i = 0; i < live.length; i++) {
    const p = live[i];
    if (p.out || p.air) continue;
    for (const q of live.slice(i + 1)) {
      if (q.out || q.air) continue;
      const d = distance(p, q);
      if (d < 0.94) {
        const n = (0.94 - d) * 0.5,
          dx = d ? (n * (q.x - p.x)) / d : n,
          dy = d ? (n * (q.y - p.y)) / d : 0;
        p.x -= dx;
        p.y -= dy;
        q.x += dx;
        q.y += dy;
      }
    }
  }
  hazards(s);
  for (const p of live) {
    if (p.out) continue;
    p.wet = p.air || onLand(s.tiles, p, s.t) ? 0 : p.wet + DT;
    if (p.wet > 0.3) splash(s, p);
  }
  const alive = live.filter((p) => p.lives > 0);
  if (alive.length <= 1 || s.t >= END) {
    s.finished = true;
    const score = (p) => p.lives * 1e6 + p.outs * 1000 + p.hits;
    alive.sort((a, b) => score(b) - score(a));
    s.winner =
      alive.length === 1 ||
      (alive.length >= 2 && score(alive[0]) > score(alive[1]))
        ? alive[0].id
        : null;
  }
}
