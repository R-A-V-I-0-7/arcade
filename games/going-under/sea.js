import { random } from "../shared/art.js";
import { draw } from "../shared/arc.js";
import { crab, star } from "./crabs.js";
const { PI, sin, cos, min, max } = Math;
function cloud(c, x, y, r) {
  const { oval, box, grad } = draw(c);
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  const col = grad(-0.63, 0.7, "#fffdf2", "#fff9dc", "#c9f4f4");
  for (let [u, v, z] of [
    [-0.58, -0.12, 0.24],
    [-0.22, -0.26, 0.35],
    [0.12, -0.2, 0.22],
    [0.3, -0.13, 0.26],
    [0.61, -0.07, 0.14],
  ])
    oval(u, v, z, z, col);
  box(-1, -0.09, 1.94, 0.12, 0.06, col);
  c.restore();
}
export function palm(c, x, y, scale, face = 1) {
  const { oval, line, poly } = draw(c);
  c.save();
  c.translate(x, y);
  c.scale(face * scale, scale);
  line(
    "#854233",
    0.14,
    0,
    0,
    0.11,
    -0.47,
    0.08,
    -0.84,
    -0.06,
    -1.16,
    -0.26,
    -1.5,
  );
  line(
    "#ea9e4c",
    0.074,
    -0.028,
    -0.028,
    0.089,
    -0.47,
    0.049,
    -0.84,
    -0.103,
    -1.16,
    -0.285,
    -1.5,
  );
  for (let i = 0; i < 7; i++) {
    const a = i / 7;
    line(
      "#894725",
      0.028,
      0.105 * sin(a * 4) - 0.04,
      -a * 1.42,
      0.105 * sin(a * 4) + 0.063,
      -a * 1.42 - 0.046,
    );
  }
  c.translate(-0.26, -1.45);
  for (let [a, z] of [
    [-0.78, 0.79],
    [-2.49, 0.92],
    [0.46, 0.72],
    [2.36, 0.84],
    [-0.21, 1],
    [-3.12, 0.92],
  ]) {
    c.save();
    c.rotate(a);
    c.scale(z, z);
    if (a < -1 || a > 1) c.scale(1, -1);
    poly(
      "#026646",
      0,
      0,
      0.36,
      -0.19,
      0.69,
      -0.14,
      0.93,
      0.03,
      1.11,
      0.31,
      0.78,
      0.14,
      0.72,
      0.04,
      0.73,
      0.14,
      0.52,
      0.09,
      0.46,
      0.005,
      0.45,
      0.089,
      0.24,
      0.07,
    );
    poly(
      "#3cc643",
      0,
      0,
      0.19,
      -0.185,
      0.45,
      -0.247,
      0.59,
      -0.196,
      0.53,
      -0.14,
      0.66,
      -0.175,
      0.82,
      -0.098,
      1.11,
      0.31,
      0.85,
      0.05,
      0.61,
      -0.038,
      0.38,
      -0.05,
    );
    line(
      "#beef37",
      0.022,
      0.04,
      -0.02,
      0.32,
      -0.097,
      0.57,
      -0.086,
      0.88,
      0.054,
    );
    c.restore();
  }
  for (let i = 0; i < 3; i++)
    oval(
      (i - 1) * 0.128,
      0.075 + 0.06 * (i % 2),
      0.096,
      0.113,
      i === 0 ? "#a55130" : "#8a382c",
    );
  c.restore();
}
function volcano(c, x, y, z) {
  const { box, poly, line, oval, grad } = draw(c);
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  for (let i = 0; i < 8; i++)
    oval(
      0.03 + i * i * 0.006,
      -0.91 - i * 0.086,
      0.066 + i * 0.016,
      0.1 + i * 0.01,
      "#ffdfbbaf",
    );
  poly(
    "#3182a1",
    -1.34,
    0,
    -0.66,
    -0.33,
    -0.4,
    -0.65,
    -0.16,
    -0.92,
    0.16,
    -0.92,
    0.49,
    -0.51,
    0.9,
    -0.27,
    1.4,
    0,
  );
  poly(
    "#286480",
    0.02,
    -0.9,
    0.16,
    -0.92,
    0.53,
    -0.47,
    1.12,
    -0.1,
    0.68,
    -0.22,
    0.23,
    -0.52,
    0.23,
    -0.24,
  );
  poly(
    "#7bb9af",
    -0.83,
    -0.27,
    -0.17,
    -0.92,
    -0.03,
    -0.88,
    -0.37,
    -0.32,
    -0.31,
    -0.56,
  );
  poly(
    "#ff6047",
    -0.32,
    -0.73,
    -0.16,
    -0.95,
    0.16,
    -0.95,
    0.33,
    -0.71,
    0.14,
    -0.8,
    0.2,
    -0.57,
    0.06,
    -0.78,
    -0.02,
    -0.63,
    -0.14,
    -0.82,
  );
  oval(0, -0.93, 0.183, 0.032, "#ffcb45");
  for (const j of [-1, 1])
    line("#ff7b42", 0.019, 0.06 * j, -1.01, 0.16 * j, -1.14, 0.22 * j, -1.16);
  for (let i = 0; i < 24; i++)
    oval(
      i * 0.11 - 1.25,
      -0.04,
      0.185,
      0.037 + 0.13 * Math.abs(cos(i * 13)),
      i % 2 ? "#179779" : "#30b971",
    );
  box(-1.56, -0.033, 3.12, 0.06, 0.03, "#fff0ad");
  c.restore();
}
function staticSea(c, w, h, H) {
  const rng = random(49237);
  const { grad, oval, box, line, glow, poly } = draw(c);
  box(0, 0, w, h, 0, grad(0, H, "#1377cb", "#46cef5", "#93e9fb", "#fff3ba"));
  const u = min(w, h * 1.7),
    r = min(u * 0.099, H * 0.23),
    x = w * 0.72,
    y = H * 0.52;
  glow(x, y, r * 2.8, "#fff5889a");
  oval(x, y, r, r, "#fffab7");
  for (let i = 0; i < 13; i++) {
    const a = (2 * PI * i) / 13;
    line(
      "#fff1a98a",
      r * 0.045,
      x + cos(a) * r * 1.25,
      y + sin(a) * r * 1.25,
      x + cos(a) * r * 1.48,
      y + sin(a) * r * 1.48,
    );
  }
  for (let i = 0; i < 13; i++)
    cloud(
      c,
      rng() * w,
      H * (0.43 + rng() * 0.53),
      min(H * 0.55, u * (0.075 + rng() * 0.154)),
    );
  for (let i = 0; i < 7; i++)
    oval(w * (i / 6), H, u * 0.19, r * (0.24 + 0.47 * rng()), "#75c8cf");
  volcano(c, w * 0.245, H, min(H * 0.52, u * 0.199));
  for (const i of [0.8, 0.87, 0.92])
    palm(c, w * i, H, u * (i === 0.87 ? 0.076 : 0.053), i === 0.8 ? 1 : -1);
  oval(0.855 * w, H, 0.143 * w, 0.025 * u, "#ffd265");
  box(
    0,
    H,
    w,
    h - H,
    0,
    grad(H, h - H, "#169fd2", "#39e5df", "#0fc9c9", "#0492bd", "#075e9d"),
  );
  line("#e0fff8", 2, 0, H, w, H);
  for (let j = 0; j < 260; j++) {
    const a = rng() * w,
      b = H + (h - H) * rng(),
      r = (0.3 + rng()) * (b / h) * u * 0.035;
    poly(
      j % 5 ? "#cbffff38" : "#02699929",
      a - r,
      b,
      a,
      b - 2,
      a + r,
      b,
      a,
      b + 1,
    );
  }
  for (let i = 0; i < 18; i++) {
    const a = (rng() - 0.5) * u * 0.22,
      b = H + rng() * u * 0.14;
    oval(x + a, b, rng() * u * 0.058, 1.2, "#fffec999");
  }
}
let bg,
  last = "";
export function sea(c, w, h, t, horizon) {
  const key = [w, h, horizon].join("/");
  if (last !== key) {
    const d = min(2, 2000 / max(w, h));
    bg = document.createElement("canvas");
    bg.width = w * d;
    bg.height = h * d;
    const ctx = bg.getContext("2d");
    ctx.scale(d, d);
    ctx.lineCap = ctx.lineJoin = "round";
    staticSea(ctx, w, h, horizon);
    last = key;
  }
  c.drawImage(bg, 0, 0, w, h);
  const { line, oval } = draw(c),
    u = min(w, h);
  for (let i = 0; i < 35; i++) {
    const x = (w * (i * 0.41421) + 12 * sin(t + i)) % w,
      y = horizon + (h - horizon) * ((i * 0.7381) % 1);
    const a = u * 0.005 * sin(t * 2.7 + i * 73);
    if (a > 0) star(c, x, y, a * 2.4, "#f9ffffcd", 4);
  }
  for (let i = 0; i < 5; i++) {
    const x = w * ((i * 0.019 + 0.63 + t * 0.013) % 1),
      y = horizon * (0.29 + 0.12 * cos(i * 4)) + 0.012 * u * sin(t + i),
      r = 0.011 * u;
    const a = r * (0.3 + 0.49 * cos(t * 4 + i));
    line("#18618a", max(1, u * 0.003), x - r, y - a, x, y, x + r, y - a);
  }
}
export function poster(c, w, h, t, cover = false) {
  const wide = w > h * 1.24,
    short = h < 535 && wide && !cover;
  const u = min(w, h * (cover ? 1.6 : 1.13)),
    x = short ? w * 0.274 : w * 0.5,
    y = h * (cover ? 0.6 : short ? 0.685 : 0.511);
  sea(c, w, h, t, h * (cover ? 0.39 : short ? 0.49 : 0.352));
  const { oval, grad, line, poly } = draw(c);
  c.save();
  c.translate(x, y);
  c.scale(u, u);
  for (const i of [2, 1, 0]) {
    const a = sin(t * 2 + i) * 0.006;
    oval(
      0,
      0.034,
      0.454 + i * 0.031 + a,
      0.132 + i * 0.018 + a,
      ["#ffdc6c", "#f8ffdc", "#a5fffaaa"][i],
    );
  }
  oval(
    0,
    0.003,
    0.452,
    0.129,
    grad(-0.105, 0.2, "#fff3ad", "#ffde70", "#ffbc41"),
  );
  oval(-0.068, -0.016, 0.335, 0.081, "#fff5a899");
  palm(c, -0.306, -0.041, 0.185, 1);
  palm(c, 0.37, -0.037, 0.131, -1);
  for (const j of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const scale = 0.034 + i * 0.006;
      const b = j * (0.373 - i * 0.008);
      poly(
        i % 2 ? "#329f42" : "#96db31",
        b,
        -0.014,
        b + j * scale,
        -0.015 - i * 0.012,
        b + j * scale * 0.2,
        -0.031,
        b - j * 0.02,
        -0.008,
      );
    }
  }
  for (let i = 0; i < 28; i++)
    oval(
      sin(i * 24) * 0.352,
      0.051 + cos(i * 3) * 0.032,
      0.003 * (1 + (i % 2)),
      0.002,
      "#ce814c85",
    );
  for (const [a, b, r, skin, dir] of [
    [0.214, -0.017, 0.093, 1, -1],
    [-0.224, 0.008, 0.081, 2, 1],
    [0, 0.056, 0.132, 0, 1],
  ]) {
    oval(a, b, r, 0.196 * r, "#8736374d");
    crab(c, a, b + 0.006 * sin(t * 4 + skin), r, skin, t + skin, dir, 0.12);
  }
  star(c, -0.258, 0.081, 0.029, "#fe693b");
  star(c, 0.311, 0.046, 0.026, "#f88262");
  c.restore();
}
