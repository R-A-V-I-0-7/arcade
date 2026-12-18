import { draw } from "../shared/arc.js";
const { cos, sin, PI } = Math,
  tau = 2 * PI;
const ink = "#151931",
  shade = "#283455",
  light = "#ffe299",
  brass = "#c27b3b",
  sun = "#ffad31",
  ice = "#65fbff",
  pale = "#f1f9ec";
function blade(c, x, y, a, r, w, pal) {
  const { poly, line } = draw(c);
  c.save();
  c.translate(x, y);
  c.rotate(a);
  poly(pal[0], 0, -w * 0.3, r * 0.42, -w, r, 0, r * 0.4, w, 0, w * 0.34);
  poly(pal[2], 0, -w * 0.3, r * 0.42, -w, r, 0, r * 0.45, -w * 0.46);
  poly(pal[1], r * 0.45, -w * 0.46, r, 0, r * 0.4, w, 0, 0);
  poly(pal[0], r * 0.45, -w * 0.46, r, 0, r * 0.4, w * 0.3, r * 0.13, 0);
  line(pal[2], 0.55, r * 0.18, -1, r * 0.68, -1);
  c.restore();
}
function wing(c, t, bank, f) {
  const { poly, line } = draw(c);
  c.save();
  c.scale(f, 1);
  // Rotating shoulder and wrist joints project the wing membrane and fingers.
  const beat = t * 4.9 + 0.36 * f * bank;
  const pitch = 0.14 + 0.6 * sin(beat) - bank * 0.34 * f;
  function joint(base, length, back, angle) {
    return [
      base[0] + length * cos(angle),
      base[1] + back - length * sin(angle) * 0.42,
    ];
  }
  const shoulder = [6, -4],
    elbow = joint(shoulder, 26, -14, pitch),
    wrist = joint(elbow, 26, -11, pitch + 0.24 * cos(beat));
  const fingers = [
    joint(wrist, 48, -8, pitch + 0.66 * cos(beat - 0.2)),
    joint(wrist, 32, 23, pitch + 0.45 * cos(beat)),
    joint(wrist, 16, 41, pitch + 0.33 * cos(beat)),
    joint(wrist, -6, 57, pitch),
    joint(wrist, -23, 61, pitch),
    [8, 15],
  ];
  const shades = ["#038692", "#156486", "#144366", "#243453", "#142843"];
  poly("#174462", ...shoulder, ...elbow, ...wrist, ...fingers[5]);
  for (let j = 0; j < 5; j++) {
    const a = fingers[j],
      b = fingers[j + 1],
      x = (a[0] + b[0] + wrist[0] * 0.36) / 2.36,
      y = (a[1] + b[1] + wrist[1] * 0.36) / 2.36;
    const m = [x, y - 3];
    poly(shades[j], ...wrist, ...a, ...m, ...b);
    const vein = [0.26 * wrist[0] + 0.74 * a[0], 0.26 * wrist[1] + 0.74 * a[1]];
    poly(j < 2 ? "#62d9c8" : "#269aaa", ...a, ...m, ...vein);
    poly(
      "#192440",
      ...a,
      wrist[0] - 1,
      wrist[1] - 1,
      wrist[0] + 1.7,
      wrist[1] + 2.4,
    );
    line("#85f6dd", 0.53, ...a, ...m, ...b);
  }
  line(ink, 5, ...shoulder, ...elbow, ...wrist, ...fingers[0]);
  line("#4097a2", 2.9, ...shoulder, ...elbow, ...wrist, ...fingers[0]);
  line(light, 1, ...shoulder, ...elbow, ...wrist, ...fingers[0]);
  blade(c, ...wrist, -0.96, 13, 2, [brass, sun, light]);
  blade(c, ...elbow, -1.09, 8, 1.48, [brass, sun, light]);
  blade(c, ...shoulder, -0.31, 24, 4, ["#23314c", "#1f7276", ice]);
  c.restore();
}
export function dragon(c, x, y, s, t, bank = 0, pulse = false) {
  const { line, oval, poly, glow } = draw(c);
  c.save();
  c.translate(x, y);
  c.rotate(0.26 * bank);
  c.scale(s, s);
  for (let f of [-1, 1]) wing(c, t, bank, f);
  const tail = [];
  for (let i = 0; i <= 19; i++)
    tail.push([
      i * i * 0.038 * sin(t * 3 - 0.3 * i) - i * bank * 0.56,
      10 + i * 3.2,
    ]);
  for (let i = 18; i >= 0; i--) {
    const w = 1.5 + (19 - i) * 0.61;
    line(ink, w, ...tail[i], ...tail[i + 1]);
    line("#2c838a", w * 0.56, ...tail[i], ...tail[i + 1]);
  }
  blade(c, ...tail[18], 1.57 + 0.56 * cos(t * 3), 17, 4, [
    "#123247",
    "#23c4cb",
    light,
  ]);
  for (const f of [-1, 1]) {
    c.save();
    c.scale(f, 1);
    poly(ink, 4, 13, 14, 19, 12, 25, 19, 38, 7, 31, 3, 20);
    poly("#46ad9e", 6, 14, 14, 19, 10, 22);
    poly(light, 13, 31, 19, 38, 16, 31);
    poly(ink, 4, -19, 12, -9, 19, -19, 10, -4, 6, -5);
    c.restore();
  }
  for (let j = 9; j >= 0; j--) {
    const a = j * 5 - 15,
      w = 11 - (8 * Math.abs(j - 3)) / 7;
    poly(ink, -w, a, 0, a - 7, w, a, 0, a + 14);
    poly("#1c6678", 0, a - 6, w - 1, a, 0, a + 11);
    poly("#348c93", 0, a - 6, -w + 1, a, 0, a + 5);
    poly(j % 3 ? light : ice, 0, a - 4, 2.3, a, 0, a + 6, -2.3, a);
  }
  poly("#143249", 0, -36, 7, -30, 12, -17, 4, -9, -4, -9, -12, -17, -7, -30);
  for (let f of [-1, 1]) {
    c.save();
    c.scale(f, 1);
    poly(light, 3, -29, 9, -24, 18, -7, 7, -15);
    poly(brass, 5, -23, 18, -7, 7, -15);
    poly(ice, 3, -30, 10, -27, 8, -24);
    c.restore();
  }
  poly("#4ae4e3", 0, -34, 5, -22, 0, -13, -5, -22);
  glow(0, 0, pulse ? 43 : 22, "#23ffffaf");
  oval(0, 0, 9, 9, ink, light, 1.4);
  oval(0, 0, 6, 6, ice);
  oval(0, 0, 3.2, 3.2, "white");
  c.restore();
}
function wheel(c, r, n, t, col) {
  const { line, oval } = draw(c);
  c.save();
  c.rotate(t);
  oval(0, 0, r, r, null, col, 0.9);
  for (let k = 0; k < n; k++) {
    c.rotate(tau / n);
    line(col, k % 4 ? 0.65 : 1.8, 0, -r + 2, 0, -r - (k % 4 ? 2 : 6));
  }
  c.restore();
}
function eye(c, t, hurt, w = 1) {
  const { oval, poly, glow } = draw(c);
  c.save();
  c.scale(w, w);
  oval(0, 0, 19, 19, ink, brass, 3);
  wheel(c, 16, 12, t * 1.6, light);
  const u = 11 + sin(t * 5);
  oval(0, 0, u, u, hurt ? "#fffbd6" : "#fa3327");
  glow(0, 0, 26, "#ff4028c4");
  oval(0, 0, 7, 7, light);
  poly(ink, 0, -7, 3, 0, 0, 7, -3, 0);
  c.restore();
}
function manta(c, t) {
  const { poly, oval, line } = draw(c);
  wheel(c, 46, 24, t * 0.26, "#fff5bcaa");
  for (let f of [-1, 1]) {
    c.save();
    c.scale(f, 1);
    const flutter = sin(t * 2.36) * 9;
    for (let i = 7; i >= 0; i--) {
      const j = i / 7;
      blade(
        c,
        10 + i * 3,
        -12 + i * 3,
        -0.27 + j * 1.18 + sin(t * 2 - i * 0.3) * 0.085,
        124 - 8 * i,
        9 - j * 2,
        [ink, "#254462", i % 3 === 0 ? light : "#6086a2"],
      );
    }
    poly(
      ink,
      0,
      -33,
      36,
      -19,
      68,
      -29,
      159,
      -19 + flutter,
      129,
      4 + flutter,
      73,
      21,
      36,
      28,
      0,
      17,
    );
    poly(
      "#33435c",
      11,
      -27,
      69,
      -25,
      152,
      -18 + flutter,
      105,
      -11 + flutter,
      34,
      -2,
    );
    poly(
      light,
      11,
      -27,
      69,
      -27,
      154,
      -18 + flutter,
      88,
      -19 + flutter,
      15,
      -19,
    );
    poly(brass, 12, -19, 69, -27, 88, -19 + flutter, 46, -14);
    line("#f18f48", 1.8, 37, 13, 78, 8, 115, -7 + flutter);
    for (let j = 0; j < 4; j++)
      blade(c, 24 + j * 19, -8, -0.98, 44 - j * 5, 6 - j * 0.77, [
        ink,
        brass,
        light,
      ]);
    oval(56, 1, 13, 13, shade, light, 1.55);
    oval(56, 1, 7, 7, "#ff7f3c", brass, 2);
    oval(56, 1, 3, 3, light);
    blade(c, 9, 7, 0.99, 41, 8, [brass, sun, light]);
    c.restore();
  }
}
function wyrm(c, t) {
  const { oval, line, poly } = draw(c);
  for (let i = 37; i >= 1; i--) {
    const r = 19 - i * 0.38,
      k = i / 37;
    const x = 126 * sin(k * 4.94) * (0.85 + 0.15 * cos(t * 2 + k * 5)),
      y = 36 * sin(k * 9.4 + t * 1.8) - k * 26;
    blade(c, x, y, -0.9 + i * 0.11, r * 2.05, r * 0.45, [
      "#17444a",
      "#459891",
      light,
    ]);
    oval(x, y, r, r * 0.97, "#102a41", i % 3 ? "#46ab9b" : light, 1.4);
    oval(x - r * 0.18, y - r * 0.22, r * 0.63, r * 0.51, "#266468");
  }
  for (let f of [-1, 1]) {
    c.save();
    c.scale(f, 1);
    c.beginPath();
    c.moveTo(17, 15);
    c.bezierCurveTo(95, 51 + sin(t) * 22, 64, -45, 129, -41);
    c.lineWidth = 1.4;
    c.strokeStyle = light;
    c.stroke();
    for (let i = 0; i < 6; i++)
      blade(
        c,
        6,
        -15 + 0.7 * i,
        -1.16 + i * 0.342,
        63 - i * 4 + sin(t * 3 + i) * 3,
        7,
        [ink, "#45a79a", light],
      );
    poly("#14263e", 0, -32, 42, -24, 26, 16, 0, 33);
    poly(light, 23, -22, 47, -42, 34, -19, 13, 4);
    poly("#c84533", 17, -6, 33, -13, 23, -4);
    c.restore();
  }
}
function crown(c, t) {
  const { poly, oval, glow } = draw(c);
  glow(0, 0, 115, "#ff5449a0");
  oval(0, 0, 53, 53, "#281531");
  wheel(c, 57, 40, -0.37 * t, light);
  wheel(c, 66, 24, 0.22 * t, brass);
  for (let i = 0; i < 12; i++) {
    const a = t * 0.28 + (i * tau) / 12;
    blade(c, 49 * cos(a), 49 * sin(a), a, 17 + 8 * (1 + cos(t * 2 + i)), 5, [
      ink,
      "#ff5c45",
      light,
    ]);
  }
  for (let f of [-1, 1]) {
    c.save();
    c.scale(f, 1);
    for (let j = 0; j < 5; j++)
      blade(
        c,
        18,
        -10 + j * 5,
        -0.54 + j * 0.22 + sin(t * 2) * 0.12,
        124 - j * 10,
        12,
        [ink, "#83274b", j % 2 ? "#ff7c75" : light],
      );
    poly(ink, 0, 47, 28, 24, 42, -52, 18, -19, 0, -60);
    poly(light, 0, 47, 20, 16, 42, -52, 30, 19);
    poly("#a14148", 0, 37, 15, 18, 0, -48);
    c.restore();
  }
}
export function titan(c, x, y, scale, n, t, hurt = false) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  [manta, wyrm, crown][n](c, t);
  eye(c, t, hurt, n === 2 ? 1.37 : 1.05);
  c.restore();
}
