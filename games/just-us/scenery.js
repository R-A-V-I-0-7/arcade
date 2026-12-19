import { draw } from "../shared/arc.js";
import { random } from "../shared/art.js";
import { WIDTH, clamp, THREAD, hanging } from "./journey.js";
const { sin, cos, PI, abs, min, max, floor } = Math;
export const rose = "#ff9aaf",
  aqua = "#85f3e8",
  honey = "#ffe395";
const palettes = [
  [
    "#0b1235",
    "#473973",
    "#c97095",
    "#ffb497",
    "#66436e",
    "#3c325c",
    "#211f43",
    "#121431",
  ],
  [
    "#09264c",
    "#126284",
    "#4fa59f",
    "#ffd89e",
    "#316282",
    "#233c68",
    "#172449",
    "#121635",
  ],
  [
    "#261539",
    "#953c6b",
    "#f37670",
    "#ffdc8b",
    "#934875",
    "#552751",
    "#361e48",
    "#1b1634",
  ],
];
export function heart(c, x, y, z, col) {
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  c.beginPath();
  c.moveTo(0, 0.89);
  c.bezierCurveTo(-0.35, 0.5, -1, -0.014, -1, -0.45);
  c.bezierCurveTo(-1, -1.045, -0.28, -1.2, 0, -0.628);
  c.bezierCurveTo(0.28, -1.2, 1, -1.045, 1, -0.45);
  c.bezierCurveTo(1, -0.014, 0.35, 0.5, 0, 0.89);
  c.fillStyle = col;
  c.fill();
  c.restore();
}
function sparkle(c, x, y, z, col) {
  const { poly } = draw(c);
  poly(
    col,
    x,
    y - z,
    x + z * 0.17,
    y - z * 0.21,
    x + z * 0.82,
    y,
    x + z * 0.17,
    y + z * 0.21,
    x,
    y + z,
    x - z * 0.17,
    y + z * 0.21,
    x - z * 0.82,
    y,
    x - z * 0.17,
    y - z * 0.21,
  );
}
function pine(c, x, y, z, col) {
  const { poly } = draw(c);
  for (let j = 0; j < 4; j++) {
    let b = y - z * (0.46 - j * 0.17),
      r = z * (0.085 + j * 0.033);
    poly(
      col,
      x - r,
      b,
      x - r * 0.61,
      b - 0.11 * z,
      x - r * 0.75,
      b - 0.114 * z,
      x,
      y - z * (1 - j * 0.138),
      x + r * 0.95,
      b - z * 0.082,
      x + r * 0.66,
      b - 0.096 * z,
      x + r,
      b,
      x,
      b - 0.086 * z,
    );
  }
}
function hills(c, w, h, theme, title) {
  const { grad, box, line, oval, glow, poly } = draw(c),
    rng = random(7843);
  const p = palettes[theme],
    u = min(w, h * 1.38);
  box(0, 0, w, h, 0, grad(0, h * 0.735, ...p.slice(0, 4)));
  for (let j = 0; j < 220; j++) {
    const x = rng() * w,
      y = rng() * h * 0.61,
      r = rng() * 1.37;
    oval(x, y, r, r, "#fffadd90");
    if (j % 21 === 0) sparkle(c, x, y, r * 2.8 + 1.5, "#fffaffbd");
  }
  const r = u * (title ? 0.134 : 0.068),
    X = title ? w * 0.5 : w * 0.765,
    Y = h * (title ? 0.381 : 0.246);
  glow(X, Y, 2.58 * r, "#ffbd7968");
  glow(X, Y, 1.57 * r, "#ffe2a9bb");
  oval(X, Y, r, r, grad(Y - r, 2 * r, "#fffedb", "#fff0b8", "#ffb79c"));
  oval(X, Y, r * 1.08, r * 1.08, null, "#ffedc54a", 1);
  for (let j = 0; j < 16; j++) {
    const y = rng() * h * 0.36 + 0.245 * h,
      x = w * rng(),
      k = (rng() * 0.21 + 0.065) * u;
    poly(
      "#ffddca1a",
      x - k,
      y,
      x - k * 0.48,
      y - 2,
      x - k * 0.06,
      y - k * 0.06,
      x + 0.3 * k,
      y - 3,
      x + 0.96 * k,
      y - 2,
      x + 0.3 * k,
      y + 4,
    );
  }
  for (let j = 0; j < 4; j++) {
    let base = h * (0.557 + 0.084 * j),
      col = p[4 + j];
    const ridge = (x) =>
      base +
      cos((x / u) * 8 + j) * u * 0.052 +
      sin((x / u) * 19 + j * 2) * u * 0.022 -
      (x < w * 0.15 || x > w * 0.85 ? u * 0.06 : 0);
    for (let x = -25; x < w; x += 22) {
      const y = ridge(x),
        ny = ridge(x + 22);
      poly(col, x - 1, h, x - 1, y, x + 23, ny, x + 23, h);
      if (j >= 1)
        for (let i = 0; i < 3; i++) {
          const a = x + 7 * i;
          pine(
            c,
            a,
            ridge(a) + u * 0.019,
            (0.032 + rng() ** 2 * 0.122) * u * (0.57 + 0.25 * j),
            col,
          );
        }
    }
    box(
      0,
      base - u * 0.038,
      w,
      h,
      0,
      grad(base - u * 0.038, u * 0.19, "#ffafd500", "#ffacc137"),
    );
  }
  const water = h * 0.803;
  box(0, water, w, h - water, 0, grad(water, h - water, p[5], p[6], p[7]));
  for (let i = 0; i < 126; i++) {
    const x = w * rng(),
      y = water + rng() * (h - water);
    line("#ffbcb642", rng() * 1.58, x, y, x + u * rng() * 0.058, y);
  }
  for (let j = 0; j < 38; j++) {
    const a = (rng() - 0.5) * r * 2.85,
      y = water + rng() * (h - water);
    line("#ffe7c744", rng() * 2.1, X + a, y, X + a + r * rng() * 0.32, y);
  }
  box(
    0,
    h * 0.65,
    w,
    h * 0.35,
    0,
    grad(h * 0.65, h * 0.35, "#0c123000", "#080e2bcc"),
  );
}
let backdrop,
  key = "";
export function sky(c, w, h, t, theme, title = false) {
  const { glow, oval, box, line, grad } = draw(c);
  const k = [w, h, theme, title].join();
  if (k !== key) {
    const d = min(devicePixelRatio || 1, 2, 2100 / max(w, h));
    backdrop = document.createElement("canvas");
    backdrop.width = w * d;
    backdrop.height = h * d;
    const ctx = backdrop.getContext("2d");
    ctx.scale(d, d);
    hills(ctx, w, h, theme, title);
    key = k;
  }
  c.drawImage(backdrop, 0, 0, w, h);
  const u = min(w, h * 1.15);
  for (let j = 0; j < (title ? 17 : 9); j++) {
    const q = (0.23 + j * 0.2468 + t * (0.014 + (j % 3) * 0.004)) % 1;
    const x =
        w * (0.042 + 0.93 * ((j * 0.61802) % 1)) + u * 0.017 * sin(t * 0.6 + j),
      y = h * (0.87 - q);
    if (title && abs(x - w * 0.5) < u * 0.21) continue;
    const z = u * (0.005 + 0.0101 * ((j * 0.219) % 1));
    c.save();
    c.translate(x, y);
    c.rotate(sin(t + j) * 0.09);
    glow(0, 0, z * 3.6, "#ffad4c70");
    box(
      -z * 0.67,
      -z,
      z * 1.34,
      2 * z,
      z * 0.36,
      grad(-z, 2 * z, "#ff8c60", "#ffcb72", "#ffffa5"),
    );
    line("#944359", z * 0.17, -0.49 * z, z, 0.49 * z, z);
    c.restore();
  }
  for (let i = 0; i < 54; i++) {
    const x = (i * 0.613841 * w + sin(t * 0.66 + i) * u * 0.03) % w,
      y = (i * 0.368 * h - t * 0.014 * h + 10000 * h) % h;
    const r = (1 + cos(i * 13 + t * 1.91)) * 0.87 + 0.27;
    if (i % 7 === 0) {
      glow(x, y, 7 * r, "#ffc36960");
      sparkle(c, x, y, r * 2.4, "#fff7d8");
    } else oval(x, y, r, r, "#ffe79aa9");
  }
}
function scarf(c, col, d, t) {
  c.save();
  c.scale(d, 1);
  c.beginPath();
  c.moveTo(-0.18, -0.49);
  c.bezierCurveTo(-0.42, -0.5, -0.56, -0.72, -0.93, -0.54 + 0.08 * sin(t * 4));
  c.lineTo(-0.805, -0.48 + 0.08 * sin(t * 4));
  c.lineTo(-0.866, -0.401 + 0.08 * sin(t * 4));
  c.bezierCurveTo(-0.54, -0.635, -0.42, -0.29, -0.22, -0.33);
  c.fillStyle = col;
  c.fill();
  c.restore();
}
export function friend(c, x, y, r, i, t, face, run = 0, air = false) {
  const { poly, box, line, oval, grad, glow } = draw(c);
  const ink = "#231e3f",
    light = i ? "#a7edee" : "#fff4ed",
    mid = i ? "#4595bf" : "#e6a9b0",
    shadow = i ? "#263d79" : "#b46a93",
    accent = i ? "#57ffdc" : "#ff436e";
  c.save();
  c.translate(x, y);
  c.scale(r * face, r);
  c.translate(0, -0.03 * sin(t * 3 + i) - 0.075 * abs(sin(t * 13)) * run);
  c.rotate(air ? 0.1 : run * 0.078);
  for (let d of [-1, 1]) {
    const walk = d * sin(t * 17) * run * 0.13;
    oval(
      d * 0.166 + walk,
      -0.095 + (air ? d * 0.083 : walk * 0.53),
      0.118,
      0.089,
      shadow,
    );
  }
  if (i) {
    c.beginPath();
    c.moveTo(-0.23, -0.15);
    c.bezierCurveTo(-0.58, 0, -0.736, -0.46, -0.48, -0.67 + 0.122 * sin(t * 2));
    c.strokeStyle = mid;
    c.lineWidth = 0.13;
    c.stroke();
  }
  scarf(c, accent, 1, t);
  oval(0, -0.34, 0.32, 0.289, grad(-0.62, 0.61, light, mid, shadow));
  oval(0.035, -0.268, 0.176, 0.16, light);
  for (const d of [-1, 1]) {
    oval(0.296 * d, -0.3 + (air ? -0.114 : 0), 0.087, 0.114, mid);
    if (i) {
      poly(mid, d * 0.422, -0.8, d * 0.407, -1.294, d * 0.06, -1.06);
      poly("#8f9dde", d * 0.35, -0.992, d * 0.362, -1.2, d * 0.175, -1.047);
    } else {
      c.save();
      c.translate(d * 0.179, -1.03);
      c.rotate(d * (0.206 + 0.05 * cos(t * 3)) - 0.085 * run);
      oval(0, -0.165, 0.119, 0.329, grad(-0.42, 0.52, light, mid));
      oval(0, -0.177, 0.056, 0.22, "#ff94a8");
      c.restore();
    }
  }
  box(-0.325, -0.576, 0.674, 0.149, 0.078, accent);
  oval(0.24, -0.504, 0.06, 0.06, honey);
  oval(0, -0.809, 0.455, 0.353, grad(-1.15, 0.706, light, light, mid));
  oval(0.075, -0.77, 0.354, 0.252, i ? "#e0ffff" : "#fff8f2");
  const blink = sin(t * 1.7 + i) > 0.993;
  for (let d of [-1, 1]) {
    const x = 0.077 + 0.154 * d;
    oval(x, -0.781, 0.053, blink ? 0.008 : 0.078, ink);
    if (!blink) oval(x + 0.013, -0.808, 0.016, 0.023, "white");
    oval(0.071 + 0.239 * d, -0.69, 0.07, 0.032, "#ff9fb5b0");
  }
  line(ink, 0.018, 0.042, -0.688, 0.084, -0.664, 0.126, -0.691);
  if (i) sparkle(c, -0.26, -1.051, 0.082, honey);
  else heart(c, -0.27, -1.041, 0.082, "#ff416c");
  c.restore();
}
export function meadow(c, x, y, w, depth, seed, mode = "") {
  const { poly, grad, oval, line, box, glow } = draw(c);
  const rng = random(113 * seed + 7123);
  c.save();
  c.translate(x, y);
  const moving = mode === "ferry" || mode === "lift";
  if (moving) {
    glow(w / 2, 4, w * 0.97, "#94eeff70", 37);
    for (let i = 0; i < 7; i++)
      oval((w * (i + 0.5)) / 7, 8, w * 0.135, 10 + rng() * 7, "#bfb7e6");
    box(0, -4, w, 13, 7, "#fff6ec");
    for (let i = 0; i < 6; i++)
      oval(((i + 0.5) * w) / 6, 6, w * 0.078, 8, "#fff2f8");
    c.restore();
    return;
  }
  if (mode === "bridge") {
    for (let i = 0; i < w; i += 15)
      box(i, -3, 13, 15, 4, "#ffc579", "#fffbad", 1.65);
    line("#fff2ae", 2, 0, 0, w, 0);
    c.restore();
    return;
  }
  const side = grad(0, depth, "#70385f", "#392654", "#171833");
  box(0, 0, w, depth, 9, side);
  for (let i = 0; i < w - 8;) {
    const z = min(w - i, 13 + rng() * 30);
    poly(
      i % 2 ? "#19143752" : "#a177922b",
      i,
      6,
      i + z,
      8,
      i + z,
      depth * 0.44,
      i + z * 0.41,
      depth * (0.55 + rng() * 0.44),
      i,
      depth * 0.49,
    );
    i += z;
  }
  for (let i = 0; i < w - 9; i += 18) {
    const z = rng() * depth * 0.77;
    line("#365761", 2, i + 6, 4, i + 7, z);
    for (let v = 0; v < z; v += 11)
      oval(i + 6 + cos(v) * 3, v, 3.4, 5, "#427678");
  }
  box(-2, -4, w + 4, 14, 6, "#295567");
  for (let i = 2; i < w - 3; i += 7) {
    const k = rng();
    oval(i, 2, 5.6, k * 6 + 3, "#529797");
    poly("#88d1a5", i - 2, 0, i - 6, -k * 12, i, 0, i + 3, -8, i + 2, 0);
    if (k > 0.75) {
      line("#70bd9f", 1.4, i, 0, i + 1, -14 - k * 6);
      oval(i, -13 - k * 5, 3, 2.6, i % 3 ? rose : honey);
    }
  }
  box(0, -4, w, 5, 2, "#c4e699");
  if (mode === "spring") {
    for (let i = 0; i < w; i += 13) {
      oval(i + 6, -1, 9, 9, "#fe6381");
      oval(i + 6, -4, 7, 4, "#ffd1b4");
    }
    for (let i = -1; i < 2; i++)
      line(
        "#ffdeac",
        3,
        w / 2 + i * 21 - 6,
        -18,
        w / 2 + i * 21,
        -24,
        w / 2 + i * 21 + 6,
        -18,
      );
  }
  c.restore();
}
export function thread(c, a, b, t, tension) {
  const { glow } = draw(c);
  const x = (a.x + b.x) / 2,
    y = (a.y + b.y) / 2 + min(51, (1 - tension) * 67);
  c.beginPath();
  c.moveTo(a.x, a.y);
  c.quadraticCurveTo(x, y, b.x, b.y);
  c.lineWidth = 7;
  c.strokeStyle = "#ffb63e44";
  c.stroke();
  c.lineWidth = 2.7;
  c.strokeStyle = tension > 0.959 ? "#ff9076" : "#fff3a6";
  c.stroke();
  for (let j = 0; j < 5; j++) {
    const f = (j * 0.2 + t * 0.31) % 1,
      g = 1 - f;
    const X = a.x * g * g + 2 * x * f * g + b.x * f * f,
      Y = a.y * g * g + 2 * y * f * g + b.y * f * f;
    glow(X, Y, 9, "#ffb84ca1");
    sparkle(c, X, Y, 3, "#fff9c8");
  }
}
export function scene(c, w, h, t) {
  const short = h < 560 && w > h;
  const u = min(w, h * 1.08),
    x = short ? w * 0.244 : w * 0.5,
    y = h * (short ? 0.68 : 0.52);
  sky(c, w, h, t, 0, true);
  const { oval, glow } = draw(c);
  c.save();
  c.translate(x, y);
  c.scale(u / 535, u / 535);
  meadow(c, -165, 0, 330, 123, 3);
  for (let d of [-1, 1]) {
    oval(d * 68, -2, 48, 8, "#251a3b88");
    friend(c, d * 68, -3, 77, d === 1 ? 1 : 0, t, -d);
  }
  thread(c, { x: -47, y: -38 }, { x: 47, y: -38 }, t, 0.56);
  glow(0, -108, 68, "#fc798460");
  heart(c, 0, -107 + sin(t * 2) * 6, 17, "#ff617a");
  c.restore();
  if (!short) c.drawImage(shade(), 0, h * 0.544, w, h * 0.456);
}
let shadow;
function shade() {
  if (!shadow) {
    shadow = document.createElement("canvas");
    shadow.width = 1;
    shadow.height = 200;
    const c = shadow.getContext("2d"),
      { box, grad } = draw(c);
    box(
      0,
      0,
      1,
      200,
      0,
      grad(0, 200, "#10122b00", "#10122bf8", "#0f1129", "#11112a"),
    );
  }
  return shadow;
}
export function playfield(c, w, h, s, chapter, t, fx, follow) {
  const { oval, glow, line, grad, box } = draw(c);
  sky(c, w, h, t, min(2, floor(chapter / 3)), false);
  const narrow = w / h < 1.03,
    small = h <= 550;
  const high = small ? 50 : narrow ? 136 : 102,
    low = small ? 78 : narrow ? 186 : 148;
  const [a, b] = s.players;
  const farY = max(a.y, b.y),
    topY = min(70, a.y - 60, b.y - 60);
  const zone = max(400, farY + 40) - topY + 64;
  const scale = min(
    w / (narrow ? 540 : 963),
    (h - high - low) / max(420, zone),
    1.58,
  );
  const center = clamp(
    (a.x + b.x) / 2 + 58,
    min(WIDTH / 2, w / (2 * scale) - 9),
    max(WIDTH / 2, WIDTH - w / (2 * scale) + 9),
  );
  follow.x = follow.x === undefined ? center : follow.x * 0.86 + center * 0.14;
  follow.z = follow.z === undefined ? scale : follow.z * 0.83 + scale * 0.17;
  const z = follow.z;
  const mid = clamp(max(230, (farY + topY) / 2), 225, 310);
  c.save();
  c.translate(w / 2 - follow.x * z, high + (h - high - low) * 0.52 - mid * z);
  c.scale(z, z);
  for (const p of s.tiles) {
    if (p.type === "bridge" && !s.lit) {
      c.setLineDash([6, 8]);
      line("#fff2c66a", 3, p.x, p.y, p.x + p.w, p.y);
      c.setLineDash([]);
      continue;
    }
    meadow(c, p.x, p.y, p.w, 84 + (p.id % 3) * 15, p.id + chapter * 31, p.type);
  }
  const goal = s.tiles.at(-1);
  glow(849, goal.y - 56, 88, "#ffbf6577");
  c.lineWidth = 5;
  c.strokeStyle = honey;
  c.beginPath();
  c.moveTo(804, goal.y);
  c.lineTo(804, goal.y - 64);
  c.arc(849, goal.y - 64, 45, PI, 2 * PI);
  c.lineTo(894, goal.y);
  c.stroke();
  heart(c, 849, goal.y - 54 + sin(t * 3) * 5, 19, s.lit ? rose : "#715374");
  if (s.room.pads)
    s.room.pads.forEach(([x, y], i) => {
      const lit = s.lit || s.pressed[i];
      oval(x, y - 2, 29, 7, lit ? honey : "#243052", honey, 2);
      if (!lit) {
        glow(x, y - 28, 28, "#ffda8770");
        oval(x, y - 28, 10, 10, honey);
        oval(x + 5, y - 31, 8, 8, "#845c84");
      }
    });
  s.room.stars.forEach(([x, y], i) => {
    if (s.gems & (1 << i)) return;
    y += sin(t * 3 + i) * 4;
    glow(x, y, 35, "#ffe18cb0");
    sparkle(c, x, y, 15, "#ffde60");
    sparkle(c, x, y, 8, "#fffdeb");
    if (i === s.room.key) oval(x, y, 21, 21, null, honey, 1.6);
  });
  const dist = Math.hypot(a.x - b.x, a.y - b.y);
  const separate = clamp(1 - dist / 38, 0, 1) * 18;
  const pos = s.players.map((p, i) => ({
    x: p.x + (i ? separate : -separate),
    y: p.y - 17,
  }));
  thread(c, pos[0], pos[1], t, min(1, dist / THREAD));
  s.players.forEach((p, i) => {
    const x = pos[i].x,
      y = p.y;
    if (p.floor >= 0) oval(x, y - 2, 18, 4, "#2010387d");
    friend(c, x, y - 1, 36, i, t, p.face, min(abs(p.vx) / 215, 1), p.floor < 0);
    if (hanging(p, s.players[1 - i])) {
      const d = y - 81;
      line(honey, 3, x - 8, d + 6, x, d - 2, x + 8, d + 6);
    }
  });
  for (const e of fx) {
    const u = (t - e.t) / 0.66;
    c.globalAlpha = clamp(1 - u, 0, 1);
    for (let n = 0; n < 12; n++) {
      const r = 18 + u * (27 + n * 4);
      sparkle(
        c,
        e.x + sin(n * 7) * r,
        e.y + cos(n * 7) * r + u * u * 21,
        5,
        e.type === "rescue" ? aqua : honey,
      );
    }
  }
  c.restore();
}
