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
// Rendering and collision share a clock, including warning windows.
export function hazards(room, t) {
  const level = room.difficulty || 0;
  return (room.hazards || []).map(({ x, y, kind, lock }) => {
    const speed = 1.72 + level * 0.12;
    if (kind === "wisp")
      return { kind, x, y: y - 89 - 78 * sin(t * speed + x) };
    if (kind === "jet") {
      const period = 4.3 - 0.105 * level;
      const phase = (t + x * 0.007) % period;
      const height =
        phase < 1.15 ? min(1, phase * 6, (1.15 - phase) * 5) * 155 : 0;
      return {
        kind,
        x,
        y,
        height,
        warn: clamp(1 - (period - phase) / 0.86, 0, 1),
      };
    }
    if (kind === "pendulum") {
      const angle = sin(t * (1.92 + level * 0.116) + x) * 0.84;
      return {
        kind,
        x: x + 124 * sin(angle),
        y: y - 149 + 124 * Math.cos(angle),
        pivot: [x, y - 149],
      };
    }
    if (kind === "roller")
      return { kind, x: x + 54 * sin(t * speed + x), y: y - 17 };
    if (kind === "beam") return { kind, x, y, lock };
    return { kind, x, y: y - 11 };
  });
}
export function pulse(tile, t) {
  const phase = (t + tile.id * 0.31) % 4;
  return phase < 2.81 ? (2.81 - phase) / 2.81 : -(4 - phase) / 1.19;
}
export function unlocked(s, id) {
  return id === undefined ? s.lit : !!(s.open & (1 << id));
}
export function beamOn(s, h) {
  return !unlocked(s, h.lock) && !s.switches[h.lock]?.[0];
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
    checkpoint: 0,
    open: 0,
    switches: [],
    heldTile: -1,
    graceTile: -1,
    graceUntil: 0,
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
export const protectedStep = (s, id) =>
  s.heldTile === id || (s.graceTile === id && s.t < s.graceUntil);
export const solid = (s, t) =>
  (t.type !== "bridge" || unlocked(s, s.room.tiles[t.id][6])) &&
  (t.type !== "phase" || protectedStep(s, t.id) || pulse(t, s.t) > 0) &&
  !s.ice[t.id]?.gone;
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
      if (hazard.kind === "jet" || hazard.kind === "beam") {
        const height =
          hazard.kind === "beam"
            ? beamOn(s, hazard)
              ? 184
              : 0
            : hazard.height;
        if (
          height > 6 &&
          dx < (hazard.kind === "beam" ? 14 : 26) &&
          p.y > hazard.y - height &&
          p.y < hazard.y + 37
        )
          return hazard;
      } else if (
        hazard.kind === "thorn" ? dx < 34 && dy < 27 : dx < 25 && dy < 32
      )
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
  const response = p.floor < 0 ? 13 : dir ? 39 : 52;
  p.vx += (dir * 242 - p.vx) * (1 - Math.exp(-DT * response));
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
export function respawn(s) {
  const { drops, gems, lit, open, checkpoint } = s;
  Object.assign(s, start(s.room), { drops, gems, lit, open, checkpoint });
  if (checkpoint) {
    const stop = s.room.stops[checkpoint - 1];
    s.players.forEach((p, i) =>
      Object.assign(p, {
        x: stop.x - 34 + i * 68,
        y: stop.y,
        floor: stop.floor,
      }),
    );
  }
  emit(s, "return", s.players[0]);
}
function updateGates(s) {
  s.room.gates.forEach(({ kind, key, pads }, id) => {
    if (unlocked(s, id)) return;
    const pressed = pads?.map(([x, y], i) =>
      s.players.some(
        (p, slot) =>
          (kind !== "duet" || slot === i) &&
          p.floor >= 0 &&
          abs(p.x - x) < 31 &&
          abs(p.y - y) < 6,
      ),
    );
    s.switches[id] = pressed;
    if (kind === "star" ? s.gems & (1 << key) : pressed.every(Boolean)) {
      s.open |= 1 << id;
      emit(s, "bridge", s.players[0]);
    }
  });
}
function advance(s) {
  const stops = s.room.stops,
    next = stops[s.checkpoint];
  const need = (1 << next.locks) - 1;
  if ((s.open & need) !== need) return;
  const last = s.checkpoint === stops.length - 1;
  if (!s.players.every((p) => p.floor >= next.floor && p.x >= next.x - 60))
    return;
  if (last) {
    s.won = true;
    emit(s, "win", next);
  } else {
    s.checkpoint++;
    emit(s, "checkpoint", next);
  }
}
export function step(s, input = [], soloSlot = -1) {
  if (s.won) return;
  s.t += DT;
  if (s.reset > 0) {
    if ((s.reset -= DT) <= 0) {
      respawn(s);
    }
    return;
  }
  const prev = s.tiles,
    px = s.players.map((p) => p.x);
  s.tiles = islands(s.room, s.t);
  const waiting = soloSlot >= 0 ? s.players[1 - soloSlot].floor : -1;
  if (
    s.heldTile >= 0 &&
    waiting !== s.heldTile &&
    s.tiles[s.heldTile].type === "phase"
  ) {
    s.graceTile = s.heldTile;
    s.graceUntil = s.t + 0.65;
  }
  s.heldTile = waiting;
  for (const p of s.players) {
    if (p.floor >= 0 && !solid(s, s.tiles[p.floor])) p.floor = -1;
  }
  for (let i = 0; i < 2; i++) integrate(s, i, input[i], prev);
  constrain(s, px);
  chill(s, soloSlot);
  if (s.room.gates) updateGates(s);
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
  if (s.room.stops) {
    advance(s);
    return;
  }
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
