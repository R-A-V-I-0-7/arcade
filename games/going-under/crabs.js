import { draw } from "../shared/arc.js";
const { cos, sin, PI } = Math;
export const skins = [
  ["#ff9162", "#ff493c", "#a71c34", "Captain"],
  ["#7be9ff", "#209bf5", "#2252a1", "Diver"],
  ["#ffdd63", "#ff9c19", "#c5481d", "Sunny"],
  ["#f0b6ff", "#b467fe", "#733aa9", "Royal"],
  ["#ffd2df", "#ff79ab", "#bc2867", "Petal"],
  ["#afffcf", "#21ce93", "#137482", "Sprout"],
  ["#eeefff", "#aaafd6", "#616692", "Sailor"],
  ["#b1ed58", "#8bc72b", "#4e7c32", "Lime"],
];
const ink = "#143647",
  cream = "#fff2bf";
export function star(c, x, y, r, col, n = 5) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (PI * i) / n,
      R = r * (i % 2 ? 0.49 : 1);
    c.lineTo(x + R * sin(a), y - R * cos(a));
  }
  c.closePath();
  c.fillStyle = col;
  c.fill();
}
function hat(c, skin, t) {
  const { box, poly, oval, line } = draw(c);
  c.save();
  c.translate(0, -0.99);
  c.rotate(-0.1 + 0.04 * sin(t * 3));
  switch (skin) {
    case 0:
      c.beginPath();
      c.moveTo(-0.5, 0.03);
      c.lineTo(-0.69, -0.26);
      c.bezierCurveTo(-0.25, -0.13, -0.45, -0.69, 0, -0.67);
      c.bezierCurveTo(0.45, -0.69, 0.25, -0.13, 0.69, -0.26);
      c.lineTo(0.5, 0.03);
      c.closePath();
      c.fillStyle = ink;
      c.fill();
      c.strokeStyle = "#ffc45a";
      c.lineWidth = 0.045;
      c.stroke();
      box(-0.5, -0.073, 1, 0.13, 0.04, "#e83e44");
      line(cream, 0.04, -0.14, -0.19, 0.14, -0.31);
      line(cream, 0.04, 0.14, -0.19, -0.14, -0.31);
      oval(0, -0.39, 0.13, 0.106, cream);
      box(-0.063, -0.39, 0.126, 0.14, 0.02, cream);
      for (const d of [-1, 1]) oval(0.053 * d, -0.38, 0.027, 0.035, ink);
      break;
    case 1:
      line(ink, 0.155, 0.59, 0.49, 0.73, 0.25, 0.73, -0.36, 0.83, -0.55);
      line("#ffb72c", 0.087, 0.59, 0.49, 0.73, 0.25, 0.73, -0.36, 0.83, -0.55);
      box(-0.53, -0.2, 1.06, 0.33, 0.155, "#34b7ca", ink, 0.054);
      for (const d of [-1, 1]) {
        oval(d * 0.245, -0.04, 0.194, 0.135, "#123d66");
        line(
          "#b8ffff",
          0.055,
          d * 0.245 - 0.058,
          0.01,
          d * 0.245 + 0.048,
          -0.09,
        );
      }
      break;
    case 2:
      oval(0, -0.05, 0.42, 0.32, "#eab04d", ink, 0.034);
      box(-0.44, -0.17, 0.88, 0.15, 0.06, "#cf3b47");
      oval(0, 0, 0.86, 0.1, "#ffdc73", ink, 0.04);
      break;
    case 3:
      poly(
        "#ffdf60",
        -0.38,
        0.02,
        -0.55,
        -0.45,
        -0.2,
        -0.28,
        0,
        -0.65,
        0.2,
        -0.28,
        0.55,
        -0.45,
        0.38,
        0.02,
      );
      box(-0.433, -0.11, 0.866, 0.15, 0.044, "#ffad28");
      oval(0, -0.22, 0.082, 0.08, "#ef4a69");
      break;
    case 4:
      c.translate(0.37, -0.05);
      for (let j = 0; j < 5; j++) {
        c.rotate(PI * 0.4);
        oval(0.175, 0, 0.17, 0.119, "#fff4ed");
      }
      oval(0, 0, 0.126, 0.126, "#ffae00");
      break;
    case 5:
      for (let d of [-1, 1]) {
        c.rotate(d * 0.9);
        oval(0, -0.22, 0.13, 0.32, "#64c23c", ink, 0.03);
        c.rotate(-d * 0.9);
      }
      break;
    case 6:
      poly("white", -0.42, 0, -0.64, -0.39, 0.64, -0.39, 0.42, 0);
      box(-0.45, -0.16, 0.9, 0.18, 0.045, "#154a9f");
      star(c, 0, -0.21, 0.147, "#ffc455");
      break;
    case 7:
      box(-0.53, -0.135, 1.06, 0.159, 0.06, "#f3482d");
      poly(
        "#ff7d32",
        0.43,
        -0.05,
        0.61,
        -0.35,
        0.86,
        -0.37,
        0.53,
        0,
        0.86,
        0.1,
        0.71,
        0.18,
      );
  }
  c.restore();
}
// Coordinates are relative to the contact point between the crab and sand.
export function crab(c, x, y, r, skin, t, face = 1, walk = 0, punch = 0) {
  const { oval, poly, line, grad } = draw(c),
    [hi, mid, lo] = skins[skin] || skins[0];
  c.save();
  c.translate(x, y);
  c.scale(face * r, r);
  c.lineCap = c.lineJoin = "round";
  const bob = sin(t * 3.4) * 0.04 + Math.abs(sin(t * 14)) * 0.06 * walk;
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const k = sin(t * 18 + d * 2 + i * 2) * 0.073 * walk;
      const u = d * (0.97 - i * 0.168);
      line(
        lo,
        0.126,
        d * 0.34,
        -0.32,
        u,
        -0.39 + i * 0.101,
        u + d * 0.06,
        -0.22 + i * 0.115 + k,
      );
      line(
        mid,
        0.062,
        d * 0.34,
        -0.354,
        u,
        -0.41 + i * 0.101,
        u + d * 0.06,
        -0.23 + i * 0.115 + k,
      );
    }
  }
  c.translate(0, -bob);
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    const a = sin(t * 3 + d * 1.6) * 0.105;
    line(lo, 0.17, 0.4, -0.36, 0.87, -0.45, 1.05 + punch * 0.4, -0.77 + a);
    line(mid, 0.097, 0.4, -0.39, 0.86, -0.49, 1.05 + punch * 0.4, -0.8 + a);
    c.translate(1.01 + punch * 0.4, -0.79 + a - punch * 0.15);
    c.rotate(-0.27 + a + punch * 0.7);
    c.scale(1 + punch * 0.27, 1 + punch * 0.27);
    c.beginPath();
    c.moveTo(0.055, -0.06);
    c.lineTo(-0.13, -0.426);
    c.bezierCurveTo(-0.61, -0.12, -0.23, 0.46, 0.141, 0.23);
    c.bezierCurveTo(0.41, 0.103, 0.36, -0.275, 0.19, -0.39);
    c.closePath();
    c.fillStyle = grad(-0.42, 0.8, hi, mid, mid, lo);
    c.fill();
    c.strokeStyle = lo;
    c.lineWidth = 0.033;
    c.stroke();
    oval(-0.156, -0.144, 0.058, 0.096, "#fff4ceab");
    c.restore();
  }
  const body = grad(-0.95, 0.91, hi, mid, mid, lo);
  oval(0, -0.469, 0.747, 0.47, body, lo, 0.041);
  oval(0, -0.25, 0.45, 0.184, "#ffefd287");
  for (const d of [-1, 1]) {
    oval(d * 0.302, -0.8, 0.253, 0.285, mid, lo, 0.04);
    oval(d * 0.302, -0.792, 0.22, 0.249, "#fffcec");
    const blink = sin(t * 1.94 + skin) > 0.993;
    oval(d * 0.302 + 0.033, -0.77, 0.127, blink ? 0.014 : 0.172, "#123246");
    if (!blink) oval(d * 0.302 + 0.069, -0.842, 0.047, 0.055, "#fff");
    oval(d * 0.474, -0.465, 0.11, 0.045, "#ffbad284");
  }
  c.beginPath();
  c.moveTo(-0.176, -0.47);
  c.quadraticCurveTo(0.028, -0.405, 0.199, -0.475);
  c.bezierCurveTo(0.15, -0.215, -0.12, -0.25, -0.176, -0.47);
  c.fillStyle = "#491f35";
  c.fill();
  oval(0.019, -0.339, 0.082, 0.042, "#ff7166");
  hat(c, skin, t);
  c.restore();
}
