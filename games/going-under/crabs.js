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
  const { box, poly, oval, line, grad } = draw(c);
  c.save();
  c.translate(0, -1.11);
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
      c.fillStyle = grad(-0.68, 0.72, "#544567", "#2a2444", "#151329");
      c.fill();
      c.strokeStyle = "#ffcc53";
      c.lineWidth = 0.062;
      c.stroke();
      box(
        -0.5,
        -0.073,
        1,
        0.13,
        0.04,
        grad(-0.073, 0.13, "#ff8160", "#c71e2f"),
      );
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
// Shell lighting stays above the moving joints. The brightest reflection
// travels slightly as the claw swings upwards.
function enamel(c, x, y, r, [hi, mid, lo]) {
  const g = c.createRadialGradient(x, y, 0.01, x, y, r);
  for (const [stop, color] of [
    [0, "#fff9cf"],
    [0.18, hi],
    [0.53, mid],
    [0.89, lo],
    [1, mid],
  ])
    g.addColorStop(stop, color);
  return g;
}

function pincer(c, skin, raise, strike) {
  const { oval, line } = draw(c),
    [hi, mid, lo] = skin;
  const x = 1 + strike * 0.49,
    y = -0.86 + raise - strike * 0.16;
  line(lo, 0.192, 0.4, -0.36, 0.864, -0.42, x, y);
  line(mid, 0.126, 0.4, -0.4, 0.846, -0.465, x, y);
  oval(
    0.836,
    -0.47,
    0.134,
    0.145,
    enamel(c, 0.79, -0.57, 0.24, skin),
    lo,
    0.021,
  );
  c.save();
  c.translate(x, y);
  c.rotate(0.22 + raise + 0.81 * strike);
  c.scale(1 + strike * 0.36, 1 + strike * 0.36);
  c.beginPath();
  c.moveTo(-0.14, 0.235);
  c.bezierCurveTo(0.452, 0.49, 0.59, -0.393, 0.033, -0.58);
  c.quadraticCurveTo(-0.04, -0.6, 0.002, -0.483);
  c.quadraticCurveTo(0.084, -0.29, 0.004, -0.115);
  c.lineTo(-0.075, -0.18);
  c.quadraticCurveTo(-0.196, -0.29, -0.197, -0.441);
  c.bezierCurveTo(-0.447, -0.312, -0.469, 0.09, -0.14, 0.235);
  c.closePath();
  c.fillStyle = enamel(c, 0.178, -0.332, 0.66, skin);
  c.fill();
  c.lineWidth = 0.038;
  c.strokeStyle = lo;
  c.stroke();
  line("#fff2ab91", 0.034, 0.07, -0.535, 0.19, -0.466, 0.27, -0.366);
  oval(0.2, -0.325, 0.042, 0.072, "#fffcebcd");
  oval(-0.252, -0.18, 0.051, 0.089, hi);
  oval(0.015, 0.108, 0.023, 0.02, "#ffeaab99");
  c.restore();
}
// Coordinates are relative to the contact point between the crab and sand.
export function crab(
  c,
  x,
  y,
  r,
  skin,
  t,
  face = 1,
  walk = 0,
  punch = 0,
  stunned = false,
) {
  const { oval, box, line, grad } = draw(c),
    shell = skins[skin] || skins[0],
    [hi, mid, lo] = shell;
  c.save();
  c.translate(x, y);
  c.scale(face * r, r);
  c.lineCap = c.lineJoin = "round";
  const bob = sin(t * 3.4) * 0.026 + Math.abs(sin(t * 14)) * 0.08 * walk;
  // Alternating bent knees and tapered feet keep the feet on the tile.
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    for (let i = 0; i < 3; i++) {
      const phase = t * 17 + d * 2 + i * 2,
        kneex = 0.992 - i * 0.166 + cos(phase) * 0.08 * walk,
        kneeY = -0.39 + i * 0.111 - Math.max(0, sin(phase)) * 0.13 * walk;
      line(lo, 0.165, 0.36, -0.41, kneex, kneeY);
      line(mid, 0.098, 0.36, -0.444, kneex, kneeY - 0.018);
      c.beginPath();
      c.moveTo(kneex - 0.09, kneeY);
      c.quadraticCurveTo(
        kneex - 0.04,
        kneeY + 0.25,
        kneex + 0.107,
        kneeY + 0.305,
      );
      c.quadraticCurveTo(kneex + 0.168, kneeY - 0.1, kneex, kneeY - 0.095);
      c.closePath();
      c.fillStyle = grad(kneeY - 0.1, 0.39, hi, mid, lo);
      c.fill();
      c.strokeStyle = lo;
      c.lineWidth = 0.027;
      c.stroke();
    }
    c.restore();
  }
  c.translate(0, -bob - 0.045 * punch);
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    pincer(c, shell, 0.074 * sin(3 * t + d * 2), punch);
    c.restore();
  }
  oval(
    0,
    -0.527,
    0.74,
    0.514,
    enamel(c, -0.29, -0.875, 0.97, shell),
    lo,
    0.039,
  );
  oval(
    0.014,
    -0.274,
    0.469,
    0.234,
    grad(-0.5, 0.46, "#fff4c9", "#ffdc99", "#e18b62"),
  );
  oval(-0.56, -0.565, 0.09, 0.048, "#fff9de91");
  for (const d of [-1, 1]) {
    const u = 0.289 * d;
    oval(
      u,
      -0.861,
      0.284,
      0.306,
      enamel(c, u - 0.11, -1.082, 0.48, shell),
      lo,
      0.026,
    );
    oval(
      u,
      -0.845,
      0.235,
      0.263,
      grad(-1.12, 0.56, "#decadf", "#fffef4", "#fff6dd"),
    );
    const blink = sin(t * 1.94 + skin) > 0.994;
    if (stunned) {
      line(ink, 0.045, u - 0.07, -0.933, u + 0.081, -0.773);
      line(ink, 0.045, u - 0.07, -0.773, u + 0.081, -0.933);
    } else if (blink) line(ink, 0.057, u - 0.12, -0.83, u + 0.12, -0.83);
    else {
      const a = u - d * 0.041 + 0.04;
      oval(
        a,
        -0.825,
        0.141,
        0.187,
        grad(-1, 0.36, "#06081e", "#492338", "#c57328"),
        "#2b1631",
        0.014,
      );
      oval(a, -0.857, 0.106, 0.133, "#150f23");
      oval(a - 0.033, -0.936, 0.048, 0.054, "white");
      oval(a + 0.046, -0.764, 0.022, 0.023, "#fff1ad");
    }
    if (!stunned) {
      const arch = -1.003 + 0.073 * punch;
      line(lo, 0.105, d * 0.075, arch, d * 0.44, -1.115);
      line(mid, 0.083, d * 0.075, arch - 0.019, d * 0.44, -1.14);
      line(hi, 0.021, d * 0.085, arch - 0.065, d * 0.42, -1.177);
    }
    oval(0.5 * d, -0.508, 0.128, 0.046, "#ff9b87b0");
  }
  if (stunned) oval(0.012, -0.418, 0.102, 0.108, "#581e27");
  else {
    c.save();
    c.translate(0.018, -0.505);
    c.rotate(-0.056);
    c.scale(1, 1 + punch * 0.24);
    c.beginPath();
    c.moveTo(-0.265, 0);
    c.quadraticCurveTo(0.03, 0.045, 0.263, 0);
    c.bezierCurveTo(0.205, 0.33, -0.114, 0.428, -0.265, 0);
    c.closePath();
    c.fillStyle = "#511826";
    c.fill();
    c.clip();
    oval(0.039, 0.234, 0.166, 0.105, "#ff666a");
    box(-0.19, -0.065, 0.371, 0.145, 0.035, "#ffffeb");
    c.restore();
  }
  hat(c, skin, t);
  c.restore();
}
