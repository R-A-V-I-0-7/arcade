import { draw } from "../shared/arc.js";
import { crab, skins, star } from "./crabs.js?reef=1";
import { ground } from "./reef.js?reef=1";
import { sea } from "./sea.js?reef=1";
import { clamp, SLAP } from "./island.js";
const { cos, sin, PI, min, max, abs } = Math;
const stroke = "#053954";

// Keep the surviving island in view. Each submerged tile loses its camera
// influence over six seconds so the view eases in without a sudden zoom.
export function view(w, h, tiles, t) {
  const tall = h > w * 1.1,
    short = h < 550 && !tall;
  const aspect = tall ? 0.956 : 0.8;
  const top = short ? 56 : tall ? 112 : 105;
  const bottom = short
    ? 21
    : tall
      ? min(182, max(162, h * 0.23))
      : min(96, h * 0.13);
  const height = h - top - bottom;
  let rx = 4.15,
    ry = 3.25;
  for (const tile of tiles) {
    const linger = clamp(1 + (tile.end - t) / 6, 0, 1);
    rx = max(rx, (abs(tile.x) + 1.51) * linger);
    ry = max(ry, ((abs(tile.y) + 1.09) * aspect + 0.67) * linger);
  }
  const limit = min(w / (2 * rx), height / (2 * ry));
  return { cx: w / 2, cy: top + height * 0.51, scale: max(1, limit), aspect };
}

function prize(c, p, t, aspect) {
  const { oval, line, poly, glow, grad } = draw(c);
  c.save();
  c.translate(p.x, p.y * aspect);
  oval(0, 0.14, 0.4, 0.15, "#49471144");
  c.translate(0, -0.21 + 0.07 * sin(t * 4 + p.x));
  const shield = p.item === "shield",
    col = shield ? "#00bdde" : "#fe6431";
  glow(0, 0, 0.96, "#ffff7e99");
  oval(0, 0.065, 0.504, 0.514, shield ? "#074671" : "#91243a");
  oval(
    0,
    0,
    0.49,
    0.49,
    shield
      ? grad(-0.49, 0.98, "#83ffff", "#11c6ed", "#0960d7")
      : grad(-0.49, 0.98, "#ffda37", "#fe7626", "#f43139"),
    "#fffdee",
    0.063,
  );
  star(c, 0.376, -0.336, 0.088 + 0.046 * sin(t * 5), "white", 4);
  if (shield) {
    poly(
      "white",
      -0.26,
      -0.16,
      0,
      -0.29,
      0.26,
      -0.16,
      0.184,
      0.125,
      0,
      0.29,
      -0.184,
      0.125,
    );
    line(col, 0.059, 0, -0.16, 0, 0.116);
  } else {
    poly(
      "#fffbc4",
      -0.238,
      0.31,
      -0.034,
      0.031,
      -0.227,
      0.03,
      0.023,
      -0.31,
      0.28,
      -0.31,
      0.082,
      -0.07,
      0.29,
      -0.07,
    );
  }
  c.restore();
}
export function effects(event, fx, clock) {
  const { x, y, type } = event;
  if (!Number.isFinite(x + y)) return;
  const col = {
    slap: "#fff6be",
    hit: "#ff762d",
    block: "#9bfaff",
    hop: "#ffffff",
    splash: "#edffff",
    return: "#feff89",
    claw: "#ffb439",
    shield: "#7bffff",
    eruption: "#ff7e34",
    quake: "#d58b4a",
  }[type];
  if (!col) return;
  fx.push({
    x,
    y,
    at: clock,
    type,
    col,
    r: event.reach || (type === "splash" ? 1.22 : 0.65),
    splash: type === "splash",
  });
}
export function paint(c, w, h, s, team, id, clock, fx, reduced) {
  const t = s.t;
  const { cx, cy, aspect, scale } = view(w, h, s.tiles, t);
  const { oval, line, poly, box, grad, glow } = draw(c);
  if (reduced) clock = 0;
  sea(c, w, h, clock);
  c.save();
  const risk = s.hazard;
  const shake = risk?.done && !reduced ? max(0, 0.41 + risk.at - t) : 0;
  c.translate(cx + shake * 10 * sin(t * 90), cy + shake * 9 * cos(t * 100));
  c.scale(scale, scale);
  ground(c, s.tiles, t, clock, aspect, reduced);
  if (risk) {
    const d = risk.at - t;
    if (risk.type === "eruption")
      for (const spot of risk.spots) {
        const x = spot.x,
          y = spot.y * aspect;
        oval(x, y, 1.85, 1.85 * aspect, "#ff243c65", "#ffe4ac", 0.12);
        if (d > 0) {
          const radius = 1.85 * clamp(1 - d / 2, 0, 1);
          oval(x, y, radius, radius * aspect, "#ea154270", "#d82712", 0.08);
          line("#fff3ac", 0.12, x - 0.3, y - 0.3, x + 0.3, y + 0.3);
          line("#fff3ac", 0.12, x - 0.3, y + 0.3, x + 0.3, y - 0.3);
          const a = y - 9 * d * d;
          glow(x, a, 1.1, "#ff3929d1");
          poly(
            grad(a - 2, 2, "#ff652900", "#ff5533", "#ffcb2d"),
            x - 0.47,
            a,
            x - 0.24,
            a - 1.62,
            x,
            a - 0.84,
            x + 0.22,
            a - 1.9,
            x + 0.47,
            a,
          );
          oval(x, a, 0.4, 0.43, "#983431", "#ff6d26", 0.12);
          oval(x - 0.05, a - 0.16, 0.28, 0.16, "#ffb41c");
        } else {
          for (let j = 0; j < 17; j++) {
            const dx = cos(j * 7) * d * 4,
              dy = sin(j * 7) * d * 3 + d * (0.65 - d) * 2;
            oval(x + dx, y + dy, 0.22, 0.285, j % 2 ? "#ff6c2b" : "#ffe03e");
          }
        }
      }
    if (risk.type === "wave") {
      c.save();
      c.scale(risk.sign, 1);
      const waveX = clamp(-d * 22, -7.99, 11);
      const lip = waveX + 0.15 * sin(clock * 5);
      const wall = c.createLinearGradient(lip - 2.24, 0, lip + 0.36, 0);
      wall.addColorStop(0, "#0044bc00");
      wall.addColorStop(0.52, "#0b85d49a");
      wall.addColorStop(0.9, "#00e2ffd9");
      wall.addColorStop(1, "#d8ffffab");
      c.fillStyle = wall;
      c.fillRect(lip - 2.24, -7, 2.59, 14);
      for (let i = -15; i <= 15; i++) {
        const y = i * 0.433,
          x = lip + 0.158 * sin(i * 5 + clock * 6);
        oval(x, y, 0.296, 0.36, "#dffffbd4");
        oval(x - 0.22, y, 0.327, 0.303, "#66e5fece");
        oval(x + 0.35, y + 0.13, 0.064, 0.076, "white");
        if (i % 4 === 0)
          line(
            "#ffffff",
            0.113,
            x - 0.44,
            y - 0.22,
            x - 0.12,
            y,
            x - 0.44,
            y + 0.22,
          );
      }
      c.restore();
    }
    if (risk.type === "quake") {
      const radius = d > 0 ? 1 + d * 3 : 1 - d * 13;
      for (const r of [radius, radius + 0.26])
        oval(
          0,
          0,
          r,
          r * aspect,
          null,
          d > 0 ? "#d571287b" : "#ffe8adad",
          0.086,
        );
    }
  }
  for (const item of s.loot) prize(c, item, clock, aspect);
  // Draw the local player last so a crowded melee cannot hide the controls' target.
  const sorted = s.crabs
    .filter((p) => !p.out)
    .sort((a, b) => Number(a.id === id) - Number(b.id === id) || a.y - b.y);
  const contact = (p) =>
    p.y * aspect - (p.air ? max(0, sin((p.air * PI) / 0.49)) * 1.78 : 0);
  for (const p of sorted) {
    const person = team.find((q) => q.id === p.id);
    if (!person) continue;
    const skin = person.skin,
      me = id === p.id;
    const x = p.x,
      y = p.y * aspect,
      r = 0.924;
    const a = contact(p);
    oval(x + 0.09, y + 0.049, 0.896, 0.31, "#63273747");
    oval(x, y, 0.697, 0.225, "#482a3945");
    if (me) {
      oval(x, y, 1.027, 0.444, null, "#302640a1", 0.169);
      oval(x, y, 1.027, 0.444, null, "#fffafe", 0.111);
    }
    if (p.wet > 0) oval(x, y, 1, 0.41, "#88fffcad", "#ffed92", 0.1);
    if (p.safe || p.item === "shield") {
      const bubble = c.createRadialGradient(
        x,
        a - 0.65,
        0.76,
        x,
        a - 0.65,
        1.38,
      );
      bubble.addColorStop(0, "#8cffff25");
      bubble.addColorStop(0.82, "#32d9ff75");
      bubble.addColorStop(1, "#dbfffeed");
      oval(
        x,
        a - 0.65,
        1.39,
        1.31,
        bubble,
        p.item ? "#0288d5" : "#fffbd9",
        0.061,
      );
      oval(x - 0.79, a - 1.516, 0.137, 0.083, "#fff");
    }
    c.save();
    if (p.stun) {
      c.translate(x, a);
      c.rotate(p.vx * 0.022);
      c.translate(-x, -a);
    }
    crab(
      c,
      x,
      a,
      r,
      skin,
      clock + p.id,
      p.face,
      min(1, Math.hypot(p.vx, p.vy) * 0.33),
      max(0, (p.slap - SLAP + 0.26) * 3.846),
      p.stun > 0,
    );
    if (p.item === "claw") {
      for (const dir of [-1, 1]) {
        glow(x + dir, a - 0.85, 0.621, "#ffbc1cd9");
        star(c, x + dir, a - 0.85, 0.248, "#fff669", 4);
      }
    }
    if (p.stun > 0)
      for (let j = 0; j < 3; j++)
        star(
          c,
          x + cos(j * 2.1 + clock * 12) * 0.69,
          a - 1.32 + 0.17 * sin(j * 2.1 + clock * 12),
          0.187,
          "#ffeb49",
        );
    if (p.wet > 0) {
      for (let i = 0; i < 6; i++)
        oval(
          x + 0.94 * cos(i * 3.93),
          y - 0.12 + 0.076 * sin(i),
          0.225,
          0.091,
          i % 2 ? "#aafaff" : "#fff",
        );
    }
    c.restore();
  }
  // Place labels in screen pixels. Prefer the gap above a crab, then
  // try below it. A rival's name must never cover another crab's face.
  const labels = [];
  for (const p of sorted.reverse()) {
    const person = team.find((q) => q.id === p.id);
    if (!person) continue;
    const me = p.id === id;
    c.save();
    c.scale(1 / scale, 1 / scale);
    const font = clamp(scale * 0.4, 10, 14),
      str = me ? "YOU" : person.name.slice(0, 8);
    c.font = "900 " + font + "px Reef,system-ui";
    c.textAlign = "center";
    const bw = max(38, c.measureText(str).width + 13);
    const boxX = clamp(p.x * scale, -cx + bw / 2 + 4, w - cx - bw / 2 - 4);
    const above = (contact(p) - 1.91) * scale;
    const below = contact(p) * scale + 0.48 * scale + font + 14;
    const top = h < 550 && w > h ? 53 : 105;
    const free = (y) =>
      y - font - 12 + cy > top &&
      y + cy < h - 6 &&
      !labels.some(
        (l) =>
          abs(l.x - boxX) < (l.w + bw) * 0.5 + 3 && abs(l.y - y) < font + 15,
      ) &&
      !sorted.some(
        (q) =>
          q !== p &&
          abs(q.x * scale - boxX) < scale * 0.89 + bw / 2 &&
          y > (contact(q) - 1.58) * scale &&
          y - font - 12 < contact(q) * scale,
      );
    const boxY = free(above)
      ? above
      : free(below)
        ? below
        : me
          ? max(top + font + 12 - cy, above)
          : null;
    if (boxY === null) {
      c.restore();
      continue;
    }
    c.translate(boxX, boxY);
    labels.push({ x: boxX, y: boxY, w: bw });
    box(
      -bw / 2,
      -font - 11,
      bw,
      font + 13,
      7,
      me ? "#ffdf40" : "#052448f5",
      me ? "#132f55" : skins[person.skin][0],
      1.6,
    );
    c.fillStyle = me ? stroke : "white";
    c.fillText(str, 0, -6.8);
    for (let i = 0; i < p.lives; i++)
      oval(
        (i - (p.lives - 1) * 0.5) * 6,
        -2.4,
        2,
        1.9,
        me ? "#ff5533" : "#ffb830",
      );
    if (me) {
      if (boxY === below)
        poly("#ffdf40", -5, -font - 10, 0, -font - 16, 5, -font - 10);
      else poly("#ffdf40", -5, 1, 0, 6, 5, 1);
    }
    c.restore();
  }
  for (const e of fx) {
    const u = (clock - e.at) / 0.48;
    if (u < 0 || u > 1) continue;
    c.globalAlpha = 1 - u;
    if (e.type === "hit") {
      star(c, e.x, e.y * aspect - 0.51, 1.19 * (1 - u), "#f9582c", 9);
      star(c, e.x, e.y * aspect - 0.51, 0.87 * (1 - u), "#fffbcf", 9);
    }
    if (e.type === "slap") {
      c.save();
      c.translate(e.x, e.y * aspect - 0.18);
      c.scale(1, aspect);
      c.rotate(u * 2.6);
      c.strokeStyle = "#ffffda";
      c.lineWidth = 0.16 * (1 - u);
      for (let j = 0; j < 3; j++) {
        c.rotate((PI * 2) / 3);
        c.beginPath();
        c.arc(0, 0, e.r * min(1, u * 2 + 0.28), 0.1, 1.71);
        c.stroke();
      }
      c.restore();
    }
    oval(
      e.x,
      e.y * aspect - 0.18,
      e.r * Math.sqrt(u),
      e.r * Math.sqrt(u) * aspect,
      null,
      e.col,
      0.12,
    );
    for (let i = 0; i < 12; i++) {
      const x = e.x + e.r * cos(i * 1.74) * u,
        y =
          e.y * aspect -
          0.26 +
          sin(i * 1.74) * e.r * u -
          (e.splash ? 8 : 3) * u * (1 - u);
      if (e.splash) oval(x, y, 0.105, 0.18, e.col);
      else star(c, x, y, 0.146, e.col, 4);
    }
  }
  c.restore();
}
