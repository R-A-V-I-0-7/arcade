// All positions use the center of the feet. Both local and hosted games
// run the same fixed-step simulation, independent of the canvas size.
export const DT = 1 / 120,
  WIDTH = 920,
  THREAD = 246;
const { min, max, abs, hypot, sin } = Math;
export const clamp = (v, a, b) => min(b, max(a, v));
export const neutral = () => ({ axis: 0, jump: false });
export const widthOf = (room) => {
  const [x, , w] = room.tiles.at(-1);
  return x + w;
};
export function hazards(room, t) {
  return (room.hazards || []).map(({ x, y, kind }) => ({
    x,
    kind,
    y:
      kind === "wisp"
        ? y - 89 - 78 * Math.sin(t * (1.72 + room.difficulty * 0.12) + x)
        : y - 11,
  }));
}
export function islands(room, t) {
  return room.tiles.map(([x, y, w, type, range = 0, rate = 1], id) => {
    const dx = range * sin(t * rate);
    return {
      id,
      x: x + (type === "ferry" ? dx : 0),
      y: y + (type === "lift" ? dx : 0),
      w,
      type,
    };
  });
}
export function start(room) {
  const tiles = islands(room, 0);
  return {
    room,
    t: 0,
    tiles,
    ice: {},
    lit: !room.pads && room.key === undefined,
    pressed: [],
    gems: 0,
    drops: 0,
    reset: 0,
    events: [],
    won: false,
    players: [0, 1].map((i) => ({
      x: 53 + i * 64,
      y: tiles[0].y,
      vx: 0,
      vy: 0,
      face: 1,
      floor: 0,
      coyote: 0.1,
      buffer: 0,
      climb: 0,
      boost: 0,
    })),
  };
}
const supports = (p, t) => p.x >= t.x - 6 && p.x <= t.x + t.w + 6;
export const solid = (s, t) =>
  (t.type !== "bridge" || s.lit) && !s.ice[t.id]?.gone;
function chill(s, soloSlot) {
  for (const tile of s.tiles) {
    if (tile.type !== "ice") continue;
    const state = s.ice[tile.id];
    // Swapping control in Play both should never strand the waiting traveler.
    if (
      soloSlot >= 0 &&
      state &&
      !state.gone &&
      s.players[1 - soloSlot]?.floor === tile.id
    ) {
      state.at += DT;
      continue;
    }
    if (!state) {
      if (s.players.some((p) => p.floor === tile.id))
        s.ice[tile.id] = { at: s.t + 1.5 - 0.082 * (s.room.difficulty || 0) };
    } else if (s.t >= state.at) {
      if (state.gone) delete s.ice[tile.id];
      else {
        s.ice[tile.id] = { gone: true, at: s.t + 2.45 };
        for (const p of s.players) if (p.floor === tile.id) p.floor = -1;
        emit(s, "shatter", { x: tile.x + tile.w * 0.5, y: tile.y });
      }
    }
  }
}
function hit(s) {
  for (const hazard of hazards(s.room, s.t)) {
    for (const p of s.players) {
      if (p.climb) continue;
      const dx = abs(p.x - hazard.x),
        dy = abs(p.y - 20 - hazard.y);
      if (hazard.kind === "thorn" ? dx < 34 && dy < 27 : dx < 22 && dy < 31)
        return hazard;
    }
  }
}

function emit(s, type, p) {
  s.events.push({ type, x: p.x, y: p.y });
}
export function hanging(p, other) {
  return p.floor < 0 && !p.climb && other.floor >= 0 && p.y > other.y + 80;
}
function integrate(s, i, input, prev) {
  const p = s.players[i],
    q = s.players[1 - i];
  const dir = Number.isFinite(input?.axis) ? clamp(input.axis, -1, 1) : 0;
  if (input?.jump) p.buffer = 0.16;
  if (p.climb) {
    if (q.floor < 0) {
      p.climb = 0;
      return;
    }
    p.climb = max(0, p.climb - DT * 1.9);
    const u = 1 - p.climb;
    p.x = p.ox * (1 - u) + q.x * u;
    p.y = p.oy * (1 - u) + q.y * u - sin(u * Math.PI) * 53;
    if (!p.climb) {
      p.floor = q.floor;
      p.coyote = 0.105;
      p.vy = 0;
      p.vx = 0;
    }
    return;
  }
  if (p.floor >= 0) {
    const h = s.tiles[p.floor];
    p.x += h.x - prev[p.floor].x;
    p.y = h.y;
    p.coyote = 0.105;
  }
  if (p.buffer > 0) {
    if (p.coyote > 0) {
      p.vy = -580;
      p.floor = -1;
      p.buffer = p.coyote = 0;
      emit(s, "jump", p);
    } else if (hanging(p, q)) {
      p.climb = 1;
      p.ox = p.x;
      p.oy = p.y;
      p.buffer = p.vx = p.vy = 0;
      emit(s, "rescue", p);
      return;
    }
  }
  p.buffer = max(0, p.buffer - DT);
  p.coyote = max(0, p.coyote - DT);
  if (abs(dir) > 0.12) p.face = Math.sign(dir);
  p.vx += (dir * 242 - p.vx) * (1 - Math.exp(-DT * (p.floor >= 0 ? 26 : 13)));
  p.x = clamp(p.x + DT * p.vx, 15, widthOf(s.room) - 15);
  if (p.floor >= 0 && !supports(p, s.tiles[p.floor])) p.floor = -1;
  if (p.floor >= 0) return;
  const y = p.y;
  p.vy = min(850, p.vy + 1410 * DT);
  p.y += p.vy * DT;
  p.boost = max(0, p.boost - DT);
  for (const h of s.tiles) {
    if (
      !solid(s, h) ||
      !supports(p, h) ||
      y > prev[h.id].y + 0.1 ||
      p.y < h.y ||
      p.vy < 0
    )
      continue;
    p.y = h.y;
    if (h.type === "spring" && !p.boost) {
      p.vy = -793;
      p.boost = 0.26;
      p.coyote = 0;
      emit(s, "spring", p);
    } else {
      if (p.vy > 130) emit(s, "land", p);
      p.vy = 0;
      p.floor = h.id;
      p.coyote = 0.105;
    }
    break;
  }
}
// A planted player anchors the other. A taut thread cancels outward
// velocity but leaves tangential motion intact, allowing a pendulum swing.
function constrain(s, previous) {
  const [a, b] = s.players;
  if (a.climb || b.climb) return;
  const d = hypot(b.x - a.x, b.y - a.y);
  if (d <= THREAD) return;
  const nx = (b.x - a.x) / d,
    ny = (b.y - a.y) / d;
  let share = 0.5;
  if (a.floor >= 0 && b.floor < 0) share = 0;
  if (b.floor >= 0 && a.floor < 0) share = 1;
  if (a.floor >= 0 && b.floor >= 0) {
    const left = max(0, (previous[0] - a.x) * nx),
      right = max(0, (b.x - previous[1]) * nx);
    if (left + right > 0) share = left / (left + right);
  }
  const away = max(0, (b.vx - a.vx) * nx + (b.vy - a.vy) * ny);
  for (const [p, f] of [
    [a, share],
    [b, share - 1],
  ]) {
    p.x = clamp(p.x + f * nx * (d - THREAD), 15, widthOf(s.room) - 15);
    p.vx += f * nx * away;
    if (p.floor < 0) {
      p.y += f * ny * (d - THREAD);
      p.vy += f * ny * away;
    } else if (!supports(p, s.tiles[p.floor])) p.floor = -1;
  }
}
export function step(s, input = [], soloSlot = -1) {
  if (s.won) return;
  s.t += DT;
  if (s.reset > 0) {
    if ((s.reset -= DT) <= 0) {
      const { drops, gems, lit } = s;
      Object.assign(s, start(s.room), { drops, gems, lit });
    }
    return;
  }
  const prev = s.tiles,
    px = s.players.map((p) => p.x);
  s.tiles = islands(s.room, s.t);
  for (let i = 0; i < 2; i++) integrate(s, i, input[i], prev);
  constrain(s, px);
  chill(s, soloSlot);
  const contact = hit(s);
  if (contact) {
    s.drops++;
    s.reset = 0.78;
    emit(s, contact.kind, contact);
    return;
  }
  if (
    s.players.every((p) => p.floor < 0) &&
    s.players.some((p) => p.y > 578 && !p.climb)
  ) {
    s.drops++;
    s.reset = 0.83;
    emit(s, "fall", s.players[0]);
    return;
  }
  if (s.room.pads && !s.lit) {
    s.pressed = s.room.pads.map(([x, y]) =>
      s.players.some(
        (p) => p.floor >= 0 && abs(p.x - x) < 29 && abs(p.y - y) < 6,
      ),
    );
    if (s.pressed.every(Boolean)) {
      s.lit = true;
      emit(s, "bridge", s.players[0]);
    }
  }
  s.room.stars.forEach(([x, y], i) => {
    if (
      !(s.gems & (1 << i)) &&
      s.players.some((p) => hypot(p.x - x, p.y - 22 - y) < 30)
    ) {
      s.gems |= 1 << i;
      emit(s, "star", { x, y });
    }
  });
  if (!s.lit && s.room.key !== undefined && s.gems & (1 << s.room.key)) {
    s.lit = true;
    emit(s, "bridge", s.players[0]);
  }
  if (
    s.lit &&
    s.players.every(
      (p) => p.floor === s.tiles.length - 1 && p.x >= widthOf(s.room) - 138,
    )
  ) {
    s.won = true;
    emit(s, "win", s.players[0]);
  }
}
