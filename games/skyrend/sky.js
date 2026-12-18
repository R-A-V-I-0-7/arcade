import { draw } from "../shared/arc.js";
import { random } from "../shared/art.js";
const { sin, cos, PI } = Math;
const themes = [
  [
    "#132f64",
    "#377eae",
    "#85c5d9",
    "#ffdfad",
    "#ffe7b1",
    "#fab987",
    "#91778a",
    "#385072",
    "#153451",
  ],
  [
    "#0b2142",
    "#1a6982",
    "#5eb9b3",
    "#ffe5ad",
    "#dcfff3",
    "#acd5bd",
    "#6eaeaa",
    "#296774",
    "#103643",
  ],
  [
    "#250f3f",
    "#732460",
    "#ce4766",
    "#ff9563",
    "#ffd594",
    "#f18067",
    "#ae5064",
    "#532e56",
    "#221739",
  ],
];
export function firmament(level) {
  const bg = document.createElement("canvas");
  bg.width = 2048;
  bg.height = 1180;
  const c = bg.getContext("2d"),
    { box, oval, grad, line, poly, glow } = draw(c),
    rng = random(301 + level);
  const pal = themes[level];
  box(
    0,
    0,
    2048,
    1180,
    0,
    grad(0, 1180, ...pal.slice(0, 4), pal[5], pal[6], pal[7]),
  );
  for (let i = 0; i < 440; i++) {
    const x = rng() * 2048,
      y = rng() * 382;
    oval(x, y, rng() * 1.45 + 0.14, rng() + 0.43, "#fff9cbab");
    if (i % 24 === 0) line("#fff4d57a", 1, x - 4, y, x + 4, y);
  }
  const x = 1108,
    y = 409;
  for (let i = 0; i < 64; i++) {
    const a = rng() * PI * 2;
    poly(
      "#fff8d10b",
      x,
      y,
      x + 1600 * cos(a),
      y + 1600 * sin(a),
      x + 1600 * cos(a + 0.028),
      y + 1600 * sin(a + 0.028),
    );
  }
  glow(x, y, 442, pal[4] + "9c");
  glow(x, y, 162, "#fff1a3c9");
  oval(x, y, 87, 87, level === 2 ? "#422654" : "#fffbd6", "#fff8d2", 4);
  oval(x, y, 109, 109, null, "#fff8d36b", 1.5);
  for (let i = 0; i < 34; i++) {
    const X = rng() * 2230 - 140,
      Y = 232 + rng() * 420,
      size = 24 + rng() * 136;
    poly(
      "#ffeecd36",
      X,
      Y,
      X + size * 1.3,
      Y - size * 0.09,
      X + size * 2.5,
      Y - size * 0.13,
      X + size,
      Y + 2,
      X - 1.1 * size,
      Y + size * 0.026,
    );
  }
  // Backlit, fractured ridge faces.
  for (let j = 0; j < 3; j++) {
    const y0 = 709 + j * 86;
    for (let a = -170; a < 2300; a += 32 + rng() * 115) {
      const h =
        (90 + rng() * 274) * Math.min(1, 0.15 + Math.abs(a - 1040) / 440);
      const top = y0 - h,
        base = 90 + h * 0.34;
      poly(
        pal[j + 6],
        a - base,
        y0,
        a - 43,
        top + h * 0.28,
        a - 34,
        top + h * 0.26,
        a,
        top,
        a + 55,
        top + h * 0.33,
        a + 75,
        top + h * 0.37,
        a + base,
        y0,
      );
      poly(
        "#ffdfbd69",
        a,
        top,
        a + 55,
        top + h * 0.33,
        a + 75,
        top + h * 0.37,
        a + base,
        y0,
        a + 8,
        top + h * 0.37,
        a + 14,
        top + h * 0.32,
      );
      poly(
        "#fafbd9bd",
        a - 38,
        top + h * 0.26,
        a,
        top,
        a + 37,
        top + h * 0.23,
        a + 11,
        top + h * 0.15,
        a + 2,
        top + h * 0.2,
        a - 6,
        top + h * 0.109,
      );
    }
    box(
      0,
      y0 - 162,
      2048,
      172,
      0,
      grad(y0 - 162, 172, pal[3] + "00", pal[3] + "b6"),
    );
    box(0, y0 - 4, 2048, 120, 0, pal[3] + "88");
  }
  for (let layer = 0; layer < 5; layer++) {
    for (let x = -100; x < 2300;) {
      const a = 50 + rng() * 119,
        y = 698 + layer * 94 + rng() * 110;
      const hue = grad(
        y - a,
        2 * a,
        layer < 2 ? pal[4] : pal[6],
        pal[6],
        pal[7],
      );
      oval(x, y, a * 1.45, a * 0.88, hue);
      oval(x + a, y - a * 0.13, a * 0.8, a * 0.68, hue);
      oval(x - a, y - a * 0.23, a * 0.65, a * 0.4, hue);
      x += a * 1.82;
    }
  }
  box(0, 815, 2048, 365, 0, grad(815, 365, pal[7] + "00", pal[8]));
  return bg;
}
export function island(c, x, y, s, level = 0, variant = 0, time = 0) {
  const { line, box, poly, grad, glow, oval } = draw(c);
  const p = themes[level];
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const dark = p[8],
    mid = p[7],
    lit = p[6];
  const falls = grad(10, 245, "#c7ffffae", "#87eaff63", "#acefff00");
  for (let dx of [-55, 54]) {
    poly(falls, dx - 6, 5, dx + 4, 5, dx + 12, 239, dx - 14, 239);
    for (let i = 0; i < 8; i++) {
      const yy = (i * 31 + time * 135) % 217;
      line("#afffff65", 1, dx + 3 * sin(i), yy, dx + 5 * sin(i), yy + 8);
    }
  }
  poly(
    dark,
    -94,
    2,
    -64,
    53,
    -52,
    58,
    -23,
    123,
    -4,
    112,
    8,
    142,
    33,
    83,
    51,
    67,
    75,
    55,
    91,
    2,
  );
  poly(
    mid,
    -87,
    0,
    -56,
    52,
    -36,
    55,
    -32,
    80,
    -13,
    120,
    8,
    139,
    -10,
    46,
    11,
    9,
  );
  poly("#ffffff24", -86, 1, -47, 14, -74, 18, -51, 45, -60, 42);
  for (let j = 0; j < 9; j++) {
    const x = -73 + 18 * j;
    poly(j % 2 ? dark : mid, x, 13, x + 10, 8, x + 7, 32 + 14 * cos(j));
  }
  oval(0, 1, 93, 15, lit);
  poly("#ffce8b", -98, -1, -42, -11, 69, -9, 93, 3, 41, -3, -41, -4);
  for (let f of [-1, 1]) {
    const x = f * 55;
    box(x, -41, 4, 39, 0, dark);
    for (let i = 0; i < 4; i++)
      poly(
        dark,
        x - 8 - i * 2,
        -23 + i * 6,
        x + 2,
        -45 + i * 5,
        x + 11 + i * 2,
        -23 + i * 6,
      );
    if (variant === 2) continue;
    const a = f * 33;
    box(a, -55, 3, 53, 0, mid);
    poly(
      "#ba3545",
      a,
      -54,
      a + f * 10,
      -57,
      a + f * (12 + sin(time * 4) * 3),
      -16,
      a + f * 5,
      -23,
      a,
      -17,
    );
  }
  const steps = variant === 1 ? 3 : 2;
  for (let i = 0; i < steps; i++) {
    const top = -29 - i * 24,
      q = 26 - i * 4;
    box(-q, top, q * 2, 24, 0, mid);
    box(-q, top, q * 0.48, 23, 0, lit);
    for (let j = -1; j <= 1; j++)
      box(j * q * 0.53 - 2, top + 6, 4, 10, 1, "#ffde77");
    poly(
      dark,
      -q - 16,
      top - 6,
      -q - 8,
      top - 2,
      -5,
      top - 15,
      0,
      top - 20,
      5,
      top - 15,
      q + 15,
      top - 5,
      q - 1,
      top + 3,
      -q,
      top + 3,
    );
    line("#ffd88a", 1.4, -q - 12, top - 5, 0, top - 20, q + 13, top - 5);
  }
  const roof = -steps * 24 - 20;
  poly(dark, -4, roof, 1, roof - 37, 4, roof);
  glow(1, roof - 36, 14, "#ffb434db");
  oval(1, roof - 36, 2.5, 2.5, "#fff5ce");
  for (let j = 0; j < 4; j++) {
    const x = 103 * sin(j * 5 + 3),
      y = 87 + 42 * sin(j + 2) + 4 * cos(time * 1.5 + j);
    poly(mid, x, y, x + 11, y - 4, x + 19, y, x + 12, y + 24);
  }
  c.restore();
}
export function sky(c, bg, w, h, level, time, shift = 0) {
  const d = Math.max(w / 1770, h / 1170);
  const { line, grad, box } = draw(c);
  c.drawImage(bg, w / 2 - 1024 * d - shift * w * 0.065, 0, d * 2048, d * 1180);
  const u = Math.min(h * 0.86, w);
  for (let j = 0; j < 6; j++) {
    const a = (time * 0.049 + j * 0.3333 + (j % 2) * 0.152) % 1;
    const sc = ((0.12 + a ** 3 * 1.16) * u) / 710;
    const x =
      w / 2 +
      ((j % 2 ? 1 : -1) * (0.178 + a * a * 0.53) - shift * (0.07 + a * 0.1)) *
        w;
    const y = h * (0.435 + 0.62 * a ** 3) + sin(time * 1.2 + j) * 6;
    island(c, x, y, sc, level, j % 3, time);
  }
  box(
    0,
    h * 0.47,
    w,
    h * 0.53,
    0,
    grad(h * 0.47, h * 0.53, "#11234300", "#14244770", "#10172eaf"),
  );
  for (let j = 0; j < 40; j++) {
    const a = (time * 0.42 + 0.013 * j * j) % 1,
      z = a * a;
    const dx = (((j * 11.77) % 2) - 1) * w;
    line(
      "#fffcd044",
      0.4 + z,
      w / 2 + dx * (0.4 + z),
      h * (0.54 + z * 0.51),
      w / 2 + dx * (0.4 + z + 0.041 * a),
      h * (0.54 + z * 0.51 + 0.019 * a),
    );
  }
}
