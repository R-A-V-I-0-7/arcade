import { draw, clamp } from "../shared/arc.js";
import { firmament, sky } from "./sky.js";
import { dragon, titan } from "./creatures.js";
import { aligned, inReach } from "./flight.js";

const { cos, sin, min, max, PI } = Math;
const coral = "#ff4e36",
  aqua = "#68fff3",
  amber = "#ffe298";
const skies = [];
export function vista(c, w, h, index, t, lean = 0) {
  skies[index] ??= firmament(index);
  sky(c, skies[index], w, h, index, t, lean);
}
export function menu(c, w, h, t, cover = false) {
  const { box, grad, glow } = draw(c),
    u = min(w, h * 1.28);
  vista(c, w, h, 0, t);
  if (cover) {
    titan(c, w * 0.58, h * 0.303, u * 0.00235, 0, t);
    dragon(c, w * 0.38, h * 0.697, u * 0.00285, t, -0.31);
  } else {
    const wing = min(w * 0.00415, h * 0.0043);
    titan(c, w * 0.56, h * 0.426, wing * 0.49, 0, t);
    dragon(
      c,
      w * 0.48 + sin(t * 0.7) * u * 0.034,
      h * 0.59 + sin(t * 2.35) * 6,
      wing,
      t,
      0.13 * cos(t * 0.7),
    );
    box(
      0,
      0,
      w,
      h * 0.49,
      0,
      grad(0, h * 0.49, "#061634c9", "#071c3833", "#091e3900"),
    );
    box(
      0,
      h * 0.63,
      w,
      h * 0.37,
      0,
      grad(h * 0.63, h * 0.37, "#0c244400", "#0a1b36cf", "#081327"),
    );
  }
}
export function area(w, h) {
  const top = h <= 540 ? 56 : h < 690 ? 101 : 117;
  const height = h - top - (h <= 540 ? 56 : h < 690 ? 101 : 124);
  const width = min(w, height * 1.79);
  return {
    left: (w - width) / 2,
    top,
    width,
    height,
    unit: min(height, width / 0.85),
  };
}
export function paint(c, w, h, s, t, fx, shake, reduced) {
  const { line, box, oval, glow, grad, poly } = draw(c);
  const { left, top, width: W, height: H, unit: U } = area(w, h);
  const x = (v) => left + W * v,
    y = (v) => top + H * v;
  const p = s.player,
    b = s.boss,
    X = x(p.x),
    Y = y(p.y),
    BX = x(b.x),
    BY = y(b.y);
  vista(c, w, h, s.index, t, p.x - 0.5);
  box(
    0,
    0,
    w,
    h,
    0,
    grad(0, h, "#06102b7a", "#0c183440", "#07142845", "#14233466", "#050b21c9"),
  );
  c.save();
  if (!reduced) c.translate(shake * 4 * sin(t * 139), shake * 6 * cos(t * 131));
  if (left > 5) {
    for (const k of [0, 1]) line("#b6ffff33", 1, x(k), y(0.36), x(k), y(0.965));
  }
  if (s.result !== "won") {
    titan(c, BX, BY, min(W * 0.00258, H * 0.00278), s.index, t, s.flash > 0.01);
    if (s.flash > 0) glow(BX, BY, U * 0.109, "#fffddac0");
    const lock = aligned(s);
    if (lock) {
      c.setLineDash([4, 12]);
      line("#abfff96a", 1.2, X, Y, X, BY);
      c.setLineDash([]);
      if (s.focus >= 1 && s.run.build.includes("focus")) {
        line("#36e3ff80", U * 0.028, X, Y, BX, BY);
        line("#dafff6", U * 0.007, X, Y, BX, BY);
      }
    }
    for (let f of [-1, 1]) {
      const k = x(b.x + f * 0.133);
      line(
        lock ? aqua : "#fff6d794",
        1.8,
        k + f * 4,
        BY + U * 0.067,
        k,
        BY + U * 0.079,
        k - f * 6,
        BY + U * 0.079,
      );
    }
  }
  for (const beam of s.beams) {
    const a = x(beam.x - beam.w / 2),
      bw = W * beam.w;
    if (beam.delay > 0) {
      box(a, top, bw, H, 2, "#fd202934", "#ffb492", 1);
      const length = H * (1 - clamp(beam.delay / 1.34, 0, 1));
      box(a, top, bw, length, 0, "#ff163b44");
      for (let i = 0; i < 6; i++) {
        const v = top + (((i + t * 3) % 6) * H) / 6;
        line("#ffe7bcaa", 2, a + 4, v, a + bw / 2, v + 8, a + bw - 4, v);
      }
    } else {
      box(a, top, bw, H, 3, "#ff323dcf", "#fff3c3", 3);
      box(a + bw * 0.31, top, bw * 0.38, H, 2, "#fff9d0");
    }
  }
  for (const o of s.flames) {
    const a = x(o.x),
      d = y(o.y);
    if (o.reflected) {
      glow(a, d, 25, "#fff483");
      oval(a, d, U * 0.017, U * 0.019, "#ffffbc", aqua, 2);
    } else {
      line("#32f4ffaa", 5, a, d, a - o.vx * 7, d + 14);
      line("#f5ffff", 1.6, a, d, a - o.vx * 7, d + 13);
    }
  }
  if (s.result !== "lost") {
    if (inReach(s)) {
      oval(X, Y, (W * 0.16) / 0.85, H * 0.16, "#ffe78810", "#ffe895cb", 2.1);
    }
    if (s.pulse > 0) {
      oval(X, Y, (W * 0.16) / 0.85, H * 0.16, "#42e9fa24", "#7afff1", 2);
      const u = 1 - s.pulse / 0.52;
      oval(X, Y, (W * 0.16 * u) / 0.85, H * 0.16 * u, null, "#ddffff", 2);
    }
    if (s.inv > 0) c.globalAlpha = 0.48 + 0.31 * (1 + sin(t * 27));
    dragon(c, X, Y, min(W * 0.00222, H * 0.00191), t, p.vx * 0.87, s.pulse > 0);
    c.globalAlpha = 1;
    // Only the bright stone between the wings takes damage.
    oval(X, Y, max(5, U * 0.014), max(5, U * 0.014), "#fbffff", "#05233c", 1.8);
    oval(X, Y, max(7, U * 0.018), max(7, U * 0.018), null, aqua, 1.2);
  }
  // Let shots fade out at the end of the field, above the controls.
  for (const o of s.bullets) {
    if (o.y > 1.01) continue;
    c.globalAlpha = clamp((1.01 - o.y) / 0.056, 0, 1);
    const a = x(o.x),
      d = y(o.y),
      r = max(6, o.r * U);
    line("#ff371992", r * 1.42, a, d, a - o.vx * r * 6, d - o.vy * r * 6);
    oval(a, d, r, r, "#ff382e", "#551025", 2.3);
    oval(a, d, r * 0.64, r * 0.64, "#ff912b", "#ffc77b", 1);
    oval(a - r * 0.12, d - r * 0.16, r * 0.37, r * 0.37, "#fffbcd");
  }
  for (const q of fx) {
    c.globalAlpha = clamp(q.life * 3, 0, 1);
    if (q.ring) oval(x(q.x), y(q.y), q.r * U, q.r * U, null, q.col, 2);
    else
      line(
        q.col,
        max(1, q.life * 5),
        x(q.x),
        y(q.y),
        x(q.x + q.vx * 0.045),
        y(q.y + q.vy * 0.045),
      );
  }
  c.restore();
}
export function particles(fx, e) {
  const col = {
    reflect: amber,
    cast: "#fb7052",
    graze: aqua,
    hit: "#ffe99a",
    won: amber,
    hurt: coral,
    lost: aqua,
    pulse: aqua,
  }[e.kind];
  if (!col) return;
  const n =
    { won: 130, lost: 65, reflect: 14, pulse: 18, hurt: 28, cast: 8 }[e.kind] ||
    5;
  if (n > 8 || e.kind === "cast")
    fx.push({
      x: e.x,
      y: e.y,
      col,
      ring: true,
      life: 0.45,
      r: 0.012,
      vx: 0,
      vy: 0,
    });
  for (let i = 0; i < n; i++) {
    const a = 2 * PI * Math.random(),
      v = (0.04 + Math.random() * 0.42) * (n > 30 ? 1.5 : 1);
    fx.push({
      x: e.x,
      y: e.y,
      col,
      vx: v * cos(a),
      vy: v * sin(a),
      life: (0.25 + Math.random() * 0.32) * (n > 30 ? 2 : 1),
    });
  }
}
