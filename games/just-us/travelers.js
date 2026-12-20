import { draw } from "../shared/arc.js";
import { characters } from "./players.js?v=party";
const { sin, cos, abs } = Math;
export function heart(c, x, y, z, col) {
  c.save();
  c.translate(x, y);
  c.scale(z, z);
  c.beginPath();
  c.moveTo(0, 0.91);
  c.bezierCurveTo(-0.3, 0.56, -1, -0.015, -1, -0.45);
  c.bezierCurveTo(-1, -1.05, -0.28, -1.2, 0, -0.63);
  c.bezierCurveTo(0.28, -1.2, 1, -1.05, 1, -0.45);
  c.bezierCurveTo(1, -0.015, 0.3, 0.56, 0, 0.91);
  c.fillStyle = col;
  c.fill();
  c.restore();
}
export function sparkle(c, x, y, r, col) {
  const { poly } = draw(c);
  poly(
    col,
    x,
    y - r,
    x + 0.19 * r,
    y - 0.22 * r,
    x + r * 0.84,
    y,
    x + 0.19 * r,
    y + 0.22 * r,
    x,
    y + r,
    x - 0.19 * r,
    y + 0.22 * r,
    x - r * 0.84,
    y,
    x - 0.19 * r,
    y - 0.22 * r,
  );
}
// Each sheet is a two-by-two grid. The first four picks keep their original IDs.
const sheets = ["friends.webp", "adventurers.webp"].map((file) => {
  const image = new Image();
  image.src = new URL(file, import.meta.url);
  return image;
});
function sheetFor(i) {
  return sheets[Math.floor(i / 4)];
}
export function onPortraitReady(i, paint) {
  const image = sheetFor(i);
  if (!image.complete) image.addEventListener("load", paint, { once: true });
}
const coats = [
  ["#fffdf1", "#ffdfc8", "#e38e8e", "#bc3668"],
  ["#78dcdf", "#3285a3", "#203368", "#085f65"],
  ["#ffe3a1", "#e39054", "#8c444d", "#a35415"],
  ["#e9befb", "#b574d5", "#582f81", "#63309c"],
  ["#ffe5a8", "#fa9450", "#a73929", "#ac3a22"],
  ["#dcfaff", "#429de0", "#173779", "#205f9e"],
  ["#e9ffbc", "#66ba65", "#164633", "#286729"],
  ["#fffef2", "#b59bfe", "#432376", "#533299"],
];
// Local coordinates' origin is the feet, including in the character picker.
export function friend(
  c,
  x,
  y,
  r,
  i,
  t,
  face,
  run = 0,
  air = false,
  cheer = false,
) {
  const portraits = sheetFor(i);
  if (portraits.complete && portraits.naturalWidth) {
    const box = portraits.naturalWidth / 2;
    const step = run * abs(sin(10 * t)),
      size = r * (i === 0 ? 1.58 : 1.49);
    const hop = air
      ? 0
      : step * 5 + (cheer ? abs(sin(8 * t)) * 7 : 0.85 * sin(3 * t));
    c.save();
    c.translate(x, y - hop);
    c.scale(face, 1);
    c.rotate(air ? -0.125 : run * 0.08 + 0.018 * sin(4 * t));
    c.drawImage(
      portraits,
      box * (i % 2),
      box * ((i % 4) >> 1) + 2,
      box,
      box - 4,
      -size * 0.55,
      -size,
      size,
      size,
    );
    c.restore();
    if (cheer)
      heart(c, x + face * 0.48 * r, y - size * 0.72 - hop, 7, "#ff6591");
    return;
  }
  const { oval, line, box, grad, poly } = draw(c);
  const [light, mid, dark, trim] = coats[i],
    accent = characters[i].color,
    ink = "#211530";
  const stride = sin(t * 16) * run,
    bob = 0.035 * sin(t * 3 + i) + abs(stride) * 0.072;
  c.save();
  c.translate(x, y);
  c.scale(r * face, r);
  const fur = (a, b) => grad(a, b, light, mid, dark);
  // Tails, feet and waving scarf.
  c.save();
  c.translate(-0.165, -0.3 - bob);
  c.rotate(0.18 * sin(t * 3) - 0.2 * run);
  if (i === 1 || i === 3) {
    c.beginPath();
    c.moveTo(0, 0.05);
    c.bezierCurveTo(-0.41, 0.19, -0.68, -0.13, -0.49, -0.44);
    c.lineWidth = i === 1 ? 0.154 : 0.26;
    c.strokeStyle = grad(-0.47, 0.6, "#fff9e7", mid, dark);
    c.stroke();
  } else oval(-0.18, 0.039, i ? 0.087 : 0.144, 0.117, fur(-0.07, 0.22));
  c.restore();
  for (const d of [-1, 1]) {
    const swing = d * stride * 0.16;
    c.save();
    c.translate(d * 0.15 + swing, -0.092 + (air ? d * 0.09 : swing * 0.32));
    c.rotate(air ? -0.45 * d : -swing * 1.7);
    oval(0.03, 0, 0.134, 0.099, fur(-0.08, 0.19), dark, 0.014);
    c.restore();
  }
  c.translate(0, -bob);
  c.rotate(run * 0.115 + (air ? -0.11 : 0));
  const tip = 0.08 * sin(t * 6) + run * 0.16;
  c.beginPath();
  c.moveTo(-0.17, -0.53);
  c.bezierCurveTo(-0.5, -0.48, -0.54, -0.7 - tip, -0.99, -0.47 - tip);
  c.lineTo(-0.83, -0.44 - tip);
  c.lineTo(-0.88, -0.32 - tip);
  c.bezierCurveTo(-0.59, -0.57 - tip, -0.44, -0.22, -0.17, -0.41);
  c.fillStyle = grad(-0.65, 0.37, accent, trim);
  c.fill();
  oval(0, -0.34, 0.3, 0.286, fur(-0.56, 0.54), dark, 0.02);
  oval(0.045, -0.26, 0.182, 0.146, "#ffead8");
  for (const d of [-1, 1]) {
    c.save();
    c.translate(0.276 * d, -0.39);
    c.rotate((air || cheer ? -2.28 * d : stride * 0.8) - d * 0.21);
    oval(0, 0.109, 0.087, 0.144, fur(-0.015, 0.28));
    c.restore();
  }
  box(-0.344, -0.566, 0.694, 0.151, 0.078, grad(-0.568, 0.15, accent, trim));
  heart(c, 0.164, -0.474, 0.069, "#ffeb99");
  c.translate(0.018, -0.831);
  c.rotate(0.037 * sin(t * 2 + i) - 0.06 * run);
  for (const d of [-1, 1]) {
    c.save();
    c.translate(0.245 * d, -0.21);
    c.rotate(d * 0.23 - 0.16 * run + 0.053 * cos(t * 3 + d));
    if (!i) {
      oval(0, -0.185, 0.126, 0.343, fur(-0.53, 0.69), mid, 0.017);
      oval(0.005, -0.197, 0.068, 0.232, "#ff9299");
    } else if (i === 2) {
      oval(d * 0.071, -0.075, 0.172, 0.167, light, mid, 0.036);
      oval(d * 0.071, -0.07, 0.109, 0.102, "#b7574f");
    } else {
      const h = i === 3 ? 0.414 : 0.344;
      poly(dark, d * 0.225, 0.176, d * 0.11, -h, -d * 0.26, 0.013);
      poly(mid, d * 0.208, 0.149, d * 0.098, -h + 0.017, -d * 0.21, 0.017);
      poly("#ff979e", d * 0.136, 0.021, d * 0.085, -h + 0.118, -d * 0.111, 0);
    }
    c.restore();
  }
  const g = c.createRadialGradient(0.077, -0.171, 0.04, 0, -0.062, 0.52);
  g.addColorStop(0, light);
  g.addColorStop(0.69, i === 0 ? "#fff4e6" : mid);
  g.addColorStop(1, dark);
  oval(0, 0, 0.47, 0.366, g, dark, 0.017);
  if (i === 1)
    for (let k = -1; k <= 1; k++)
      oval(0.055 + k * 0.096, -0.265, 0.027, k ? 0.051 : 0.082, "#1853748c");
  for (const d of [-1, 1]) {
    oval(
      0.056 + d * 0.17,
      0.097,
      0.215,
      0.205,
      i === 2 ? "#ffdda8" : "#fff8ea",
    );
    oval(0.056 + d * 0.275, 0.145, 0.063, 0.04, "#fd8996a8");
    const x = 0.06 + d * 0.175;
    if (cheer || cos(t * 1.95 + i) > 0.992)
      line(ink, 0.035, x - 0.055, 0.051, x, 0.015, x + 0.055, 0.051);
    else {
      oval(x, 0.025, 0.079, 0.104, "#fff");
      oval(
        x + 0.013,
        0.025,
        0.065,
        0.094,
        grad(-0.054, 0.148, ink, ink, i === 1 ? "#2382ae" : "#a24f36"),
      );
      oval(x + 0.032, -0.018, 0.025, 0.028, "white");
      oval(x - 0.012, 0.063, 0.01, 0.011, "white");
    }
  }
  oval(0.068, 0.116, 0.033, 0.022, ink);
  if (cheer) oval(0.069, 0.189, 0.055, 0.047, "#b1385c");
  else line(ink, 0.017, 0.009, 0.164, 0.063, 0.19, 0.125, 0.164);
  if (i % 2) sparkle(c, -0.269, -0.187, 0.071, "#ffe698");
  else heart(c, -0.265, -0.213, 0.066, i ? "#d05041" : "#ff5875");
  c.restore();
}
