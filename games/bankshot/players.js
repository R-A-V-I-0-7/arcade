import {
  oval,
  stroke,
  rect,
  gradient,
  ink,
  cream,
  glow,
  tau,
  colors,
} from "./court.js";
import { clamp } from "./run.js?v=hoops1";
function shape(c, color, ...points) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
function limb(c, x, y, a, b, color, width) {
  stroke(c, ink, width + 3, x, y, a, b);
  stroke(c, color, width, x, y, a, b);
}
function hand(c, x, y, side, skin, jump) {
  c.save();
  c.translate(x, y);
  c.rotate(side * (0.28 - 0.23 * jump));
  for (let i = 0; i < 4; i++) {
    const u = (i - 1.5) * 3.15;
    stroke(c, ink, 4.7, u, 0, u * 1.67, -12 + Math.abs(u));
    stroke(c, skin, 3, u, 0, u * 1.67, -12 + Math.abs(u));
  }
  stroke(c, skin, 4, side * 4, 3, side * 12, -1);
  oval(c, 0, 3, 7, 8, skin);
  c.restore();
}
function shoe(c, side, x, y, accent) {
  c.save();
  c.translate(x, y);
  c.scale(side, 1);
  shape(c, ink, -9, -14, 5, -14, 12, -7, 23, -4, 25, 3, 22, 6, -10, 6);
  shape(c, cream, -7, -12, 4, -12, 10, -5, 21, -3, 23, 1, 21, 4, -8, 4);
  shape(c, accent, -5, -8, 2, -8, 10, -2, 2, 0, -6, 0);
  stroke(c, "#977285", 1, 6, -8, 2, -5, 9, -6, 5, -3);
  rect(c, ink, -8, 1, 31, 1.4);
  c.restore();
}
export function defender(c, cam, g, time) {
  const { x, y, k, depth } = cam.project(g.x, 0, g.z);
  if (depth < 1.18 || cam.smooth > 0.26 || x < -k || x > cam.w + k) return;
  c.save();
  c.globalAlpha = clamp(1 - cam.smooth * 4, 0, 1);
  const skin = g.i ? "#ec965e" : "#ae593e",
    shade = g.i ? "#a1513a" : "#733342",
    lit = g.i ? "#ffce95" : "#ed9664";
  const accent = g.i ? "#27ded3" : "#ff4930",
    bright = g.i ? "#baffdd" : "#ff8645",
    dark = g.i ? "#136672" : "#a32243";
  const jump = g.jump,
    sideStep = Math.cos(time * 7 + g.i),
    head = 3 * Math.sin(time * 4);
  oval(c, x, y + k * 0.05, k * 0.48, k * 0.095, "#080f224f");
  c.translate(x, y - g.feet * k);
  c.scale(k / 100, k / 100);
  c.lineCap = c.lineJoin = "round";
  for (let side of [-1, 1]) {
    const foot = side * (36 - jump * 17 + sideStep * 5),
      fy = -2 - Math.max(0, side * sideStep) * 7 - jump * 6;
    const knee = side * (29 - 10 * jump);
    limb(c, side * 12, -87, knee, -49, skin, 19);
    limb(c, knee, -49, foot, fy - 9, shade, 13);
    stroke(c, lit, 2, knee + 4, -49, foot + 3, fy - 12);
    stroke(c, cream, 12, foot, fy - 11, foot * 0.91, fy - 26);
    stroke(c, accent, 2, foot - 6, fy - 22, foot + 5, fy - 22);
    shoe(c, side, foot, fy, accent);
  }
  const body = -jump * 9 + Math.abs(sideStep) * 2;
  c.translate(0, body);
  for (let side of [-1, 1]) {
    const elbow = side * (46 - jump * 15),
      ey = -144 - jump * 40 + side * sideStep * 7;
    const hx = side * (54 - 28 * jump),
      hy = -170 - 68 * jump + side * sideStep * 17;
    limb(c, side * 20, -137, elbow, ey, skin, 15);
    limb(c, elbow, ey, hx, hy, skin, 12);
    stroke(c, lit, 2.4, elbow + 4, ey, hx + 4, hy);
    stroke(c, cream, 6, hx - 6, hy + 11, hx + 6, hy + 11);
    hand(c, hx, hy, side, skin, jump);
  }
  shape(c, ink, -23, -94, 23, -94, 34, -56, 7, -52, 0, -68, -7, -52, -34, -56);
  shape(
    c,
    "#21233e",
    -20,
    -93,
    20,
    -93,
    30,
    -59,
    8,
    -56,
    0,
    -73,
    -8,
    -56,
    -31,
    -59,
  );
  for (let side of [-1, 1]) {
    stroke(c, accent, 3, side * 22, -89, side * 30, -58, side * 9, -55);
    stroke(c, cream, 1.5, side * 28, -63, side * 10, -60);
  }
  rect(c, shade, -9, -164, 18, 23);
  shape(
    c,
    ink,
    -11,
    -158,
    -25,
    -151,
    -19,
    -121,
    -23,
    -91,
    22,
    -91,
    20,
    -122,
    26,
    -151,
    10,
    -158,
  );
  shape(
    c,
    gradient(c, -158, 73, bright, accent, dark),
    -11,
    -156,
    -23,
    -150,
    -17,
    -121,
    -22,
    -94,
    21,
    -94,
    17,
    -122,
    23,
    -150,
    11,
    -156,
  );
  shape(c, dark, -18, -124, -15, -111, 10, -104, -8, -104, -22, -94);
  stroke(c, cream, 2.1, -10, -155, 0, -145, 10, -155);
  stroke(c, ink, 4, -9, -157, 0, -149, 9, -157);
  for (let side of [-1, 1])
    stroke(c, cream, 2, side * 22, -147, side * 16, -124);
  c.fillStyle = cream;
  c.font = "bold 7px Arial";
  c.textAlign = "center";
  c.fillText("ROOFTOP", 0, -134);
  c.font = "1000 24px Arial";
  c.fillText(g.i ? "14" : "08", 0, -109);
  c.translate(head, -174);
  c.rotate(0.055 * g.wave);
  for (const i of [-1, 1]) oval(c, 16 * i, 1, 4, 6, skin, ink, 1.2);
  oval(c, 0, -2, 17, 20, skin, ink, 2);
  shape(c, shade, -14, 1, -8, 9, 7, 10, 15, 3, 12, 12, 5, 17, -5, 16, -12, 12);
  for (let i of [-1, 1]) {
    oval(c, 7 * i, -1, 4, 2.7, "#fff9d4");
    oval(c, 6 * i, -1, 1.9, 2.5, ink);
    stroke(c, ink, 2.7, 3 * i, -4, 12 * i, -7);
  }
  stroke(c, lit, 1.4, 1, 0, 2, 4, -1, 4);
  stroke(c, ink, 1.9, -5, 9, 2, 8, 5, 9);
  for (let i = 0; i < 11; i++) {
    const a = Math.PI * (i / 10);
    oval(
      c,
      Math.cos(a) * 14,
      -11 - Math.sin(a) * 11,
      5.4,
      5 + Math.abs(Math.sin(i * 2)) * 2,
      ink,
    );
  }
  if (g.i) oval(c, 2, -29, 11, 9, ink);
  shape(c, cream, -17, -17, 17, -19, 17, -10, -17, -11);
  rect(c, accent, -17, -15, 34, 2);
  c.restore();
}
export function ball(c, x, y, r, angle, fire = false) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  if (fire) glow(c, 0, 0, r * 2.6, "#ff8628cc");
  const g = colors(
    c.createRadialGradient(-r * 0.46, -r * 0.6, 0.02 * r, 0, 0, 1.12 * r),
    "#ffca71",
    "#ff9140",
    "#f06520",
    "#bb3716",
    "#5f1c1d",
  );
  oval(c, 0, 0, r, r, g, "#321a28", r * 0.04);
  c.clip();
  if (r > 24) {
    const d = r * 0.074;
    for (let j = -14; j < 14; j++)
      for (let i = -14; i < 14; i++) {
        const xx = (i + (j % 2) * 0.5) * d,
          yy = j * d;
        oval(c, xx, yy, r * 0.017, r * 0.017, "#46121b33");
      }
  }
  c.lineWidth = Math.max(1, r * 0.053);
  c.strokeStyle = "#3b1b22";
  for (let sign of [-1, 1]) {
    c.beginPath();
    c.moveTo(-r * 0.68, sign * r * 0.81);
    c.bezierCurveTo(
      -r * 0.43,
      sign * r * 0.29,
      r * 0.53,
      sign * r * 0.29,
      r * 0.7,
      sign * r * 0.81,
    );
    c.stroke();
  }
  c.beginPath();
  c.moveTo(-r * 1.1, r * 0.12);
  c.quadraticCurveTo(0, -r * 0.19, r * 1.1, r * 0.12);
  c.stroke();
  c.beginPath();
  c.moveTo(0.17 * r, -1.1 * r);
  c.quadraticCurveTo(-r * 0.27, 0, 0.17 * r, 1.1 * r);
  c.stroke();
  c.restore();
}
