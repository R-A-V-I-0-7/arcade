import { draw } from "../shared/arc.js";
import { crab, skins, star } from "./crabs.js";
import { sea, palm } from "./sea.js";
import { clamp, SLAP } from "./island.js";
const { cos, sin, PI, min, max, abs } = Math;
const stroke = "#053954";
function hex(c, x, y, r, color, border, width) {
  c.beginPath();
  for (let i = 0; i < 6; i++)
    c.lineTo(x + sin((PI * i) / 3) * r, y + cos((PI * i) / 3) * r);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (border) {
    c.strokeStyle = border;
    c.lineWidth = width;
    c.stroke();
  }
}
const aspect = 0.805;
function ground(c, tiles, t, clock) {
  const { oval, grad, line, poly } = draw(c);
  c.save();
  c.scale(1, aspect);
  for (const d of [1.41, 1.24, 1.15]) {
    for (const h of tiles)
      if (h.end > t)
        hex(
          c,
          h.x,
          h.y + 0.24,
          d + 0.034 * cos(clock * 3 + h.style * 23),
          d === 1.41 ? "#56efe3" : d === 1.24 ? "#ecfff5" : "#008f9b",
        );
  }
  for (const h of tiles) {
    const { x, y, style, end, layer } = h;
    if (t >= end) continue;
    const danger = end - t < 3.2;
    const grass = layer < 3 || (layer === 3 && style > 0.59);
    const sinking = danger ? max(0, 1 - (end - t) * 2.1) * 0.34 : 0;
    c.save();
    c.translate(x, y + sinking);
    hex(c, 0, 0.31, 1.015, "#b15e3f");
    hex(c, 0, 0.19, 1.013, grass ? "#b8873e" : "#e7a24e");
    hex(c, 0, 0.105, 1.009, grass ? "#51a436" : "#f6b748");
    const col = danger
      ? cos(t * 13) > 0
        ? "#ff8558"
        : "#ffb468"
      : grass
        ? ["#a6e147", "#9bdd43", "#aee850"][Math.floor(style * 3)]
        : "#ffe689";
    hex(
      c,
      0,
      0,
      1.008,
      col,
      danger ? "#b7423a" : grass ? "#83c740" : "#f6c662",
      danger ? 0.06 : 0.022,
    );
    if (danger) {
      line(
        "#a8432e",
        0.083,
        -0.46,
        -0.74,
        -0.03,
        -0.25,
        -0.22,
        0.05,
        0.22,
        0.29,
        0.11,
        0.86,
      );
      line("#a8432e", 0.064, -0.18, 0.06, 0.24, 0, 0.56, -0.36);
    } else {
      for (let j = 1; j <= 4; j++) {
        const xx = cos(style * 64 + j * 5) * 0.54,
          yy = sin(style * 25 + j * 8) * 0.53;
        if (grass && j < 3)
          poly(
            "#66b843aa",
            xx - 0.11,
            yy - 0.07,
            xx,
            yy,
            xx + 0.071,
            yy - 0.12,
            xx + 0.055,
            yy + 0.05,
            xx - 0.027,
            yy + 0.058,
          );
        else oval(xx, yy, 0.055, 0.037, grass ? "#eeffd390" : "#dc925784");
      }
      if (grass && style > 0.77) {
        for (let j = 0; j < 5; j++)
          oval(
            0.42 + 0.09 * cos(j * 1.257),
            0.19 + 0.092 * sin(j * 1.257),
            0.065,
            0.066,
            "#ffffeb",
          );
        oval(0.42, 0.19, 0.058, 0.068, "#ff9820");
      }
    }
    c.restore();
  }
  c.restore();
  for (const h of tiles)
    if (h.layer === 4 && h.end - t > 3.2 && h.style > 0.6 && h.y < 0.1) {
      palm(c, h.x, h.y * aspect, 0.76, h.x < 0 ? 1 : -1);
    }
}
function prize(c, p, t) {
  const { oval, line, poly, glow } = draw(c);
  c.save();
  c.translate(p.x, p.y * aspect);
  oval(0, 0.14, 0.4, 0.15, "#49471144");
  c.translate(0, -0.21 + 0.07 * sin(t * 4 + p.x));
  const shield = p.item === "shield",
    col = shield ? "#00bdde" : "#fe6431";
  glow(0, 0, 0.96, "#ffff7e99");
  oval(0, 0, 0.47, 0.47, col, "#fffdee", 0.063);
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
    col,
    r: event.reach || (type === "splash" ? 1.22 : 0.65),
    splash: type === "splash",
  });
}
export function paint(c, w, h, s, team, id, clock, fx, reduced) {
  const t = s.t,
    wide = h < 550 && w > h;
  const top = wide ? 47 : min(h * 0.22, 173),
    base = wide ? 12 : min(h * 0.212, 170);
  const height = h - top - base;
  const scale =
    min(w / 17.1, height / 13.55) * (1 + 0.58 * clamp((t - 42) / 96, 0, 1));
  const cx = w * 0.5,
    cy = top + height * 0.541;
  const { oval, line, poly, box, grad } = draw(c);
  sea(c, w, h, clock, wide ? h * 0.135 : top * 0.92);
  c.save();
  const risk = s.hazard;
  const shake = risk?.done && !reduced ? max(0, 0.41 + t * -1 + risk.at) : 0;
  c.translate(cx + shake * 10 * sin(t * 90), cy + shake * 9 * cos(t * 100));
  c.scale(scale, scale);
  ground(c, s.tiles, t, clock);
  if (risk) {
    const d = risk.at - t;
    if (risk.type === "eruption")
      for (const spot of risk.spots) {
        const x = spot.x,
          y = spot.y * aspect;
        oval(x, y, 1.85, 1.85 * aspect, "#ff243c65", "#ffe4ac", 0.12);
        if (d > 0) {
          oval(
            x,
            y,
            1.85 * (1 - d / 2),
            1.85 * (1 - d / 2) * aspect,
            "#ea154270",
            "#d82712",
            0.08,
          );
          line("#fff3ac", 0.12, x - 0.3, y - 0.3, x + 0.3, y + 0.3);
          line("#fff3ac", 0.12, x - 0.3, y + 0.3, x + 0.3, y - 0.3);
          const a = y - 9 * d * d;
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
      const x = risk.sign * clamp(-d * 21 - 1, -7.9, 10);
      for (let i = -5; i <= 5; i++) {
        oval(x, i, 0.93, 0.82, "#09a2e494", "#ecfffa", 0.08);
        line(
          "#ecfffa",
          0.13,
          x - 0.21 * risk.sign,
          i - 0.22,
          x + 0.19 * risk.sign,
          i,
          x - 0.21 * risk.sign,
          i + 0.22,
        );
      }
    }
  }
  for (const item of s.loot) prize(c, item, clock);
  const sorted = s.crabs.filter((p) => !p.out).sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    const person = team.find((q) => q.id === p.id);
    if (!person) continue;
    const skin = person.skin,
      me = id === p.id;
    const x = p.x,
      y = p.y * aspect,
      r = 0.83;
    const a = y - (p.air ? Math.max(0, sin((p.air * PI) / 0.49)) * 1.78 : 0);
    oval(
      x,
      y,
      0.71,
      0.28,
      "#283e404a",
      me ? "#ffffff" : "#00000020",
      me ? 0.092 : 0.03,
    );
    if (p.wet > 0) oval(x, y, 0.89, 0.3, "#88fffcad", "#ffed92", 0.1);
    if (p.safe || p.item === "shield")
      oval(
        x,
        a - 0.55,
        1.18,
        1.15,
        "#82edff4a",
        p.item ? "#09bcec" : "#fffcd5",
        0.065,
      );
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
    );
    if (p.item === "claw") star(c, x + 0.74, a - 1.05, 0.23, "#ff6c1c");
    c.restore();
  }
  const labels = [];
  for (const p of [...sorted].sort(
    (a, b) => Number(b.id === id) - Number(a.id === id),
  )) {
    const person = team.find((q) => q.id === p.id);
    if (!person) continue;
    const me = id === p.id,
      x = p.x,
      y =
        p.y * aspect -
        1.63 -
        (p.air ? Math.max(0, sin((p.air * PI) / 0.49)) * 1.78 : 0);
    c.save();
    c.translate(x, y);
    c.scale(1 / scale, 1 / scale);
    const font = clamp(scale * 0.4, 10, 14),
      str = me ? "YOU" : person.name.slice(0, 8);
    c.font = "900 " + font + "px system-ui";
    c.textAlign = "center";
    const bw = max(38, c.measureText(str).width + 13);
    const boxX = x * scale,
      boxY = y * scale;
    if (
      labels.some(
        (l) =>
          abs(l.x - boxX) < (l.w + bw) * 0.5 && abs(l.y - boxY) < font + 15,
      )
    ) {
      c.restore();
      continue;
    }
    labels.push({ x: boxX, y: boxY, w: bw });
    box(
      -bw / 2,
      -font - 11,
      bw,
      font + 13,
      7,
      me ? "#fff8df" : stroke,
      me ? stroke : skins[person.skin][0],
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
    if (me) poly("#fff9ef", -4, 1, 0, 6, 4, 1);
    c.restore();
  }
  for (const e of fx) {
    const u = (clock - e.at) / 0.48;
    if (u < 0 || u > 1) continue;
    c.globalAlpha = 1 - u;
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
