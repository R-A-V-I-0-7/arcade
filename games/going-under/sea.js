import { draw } from "../shared/arc.js";
import { star } from "./crabs.js?reef=1";
const { sin, cos, min } = Math;

// Small highlights are drawn separately so the background never has to be
// copied or resampled on the animation loop.
export function glints(c, w, h, t, menu = false) {
  const unit = min(w, h);
  const { oval } = draw(c);
  for (let i = 0; i < (menu ? 30 : 76); i++) {
    const light = sin(t * (1.5 + (i % 4) * 0.37) + i * 49.5);
    if (light < 0.43) continue;
    const x = w * ((i * 0.61803) % 1) + sin(t + i) * 5;
    const y =
      h * (menu ? 0.6 + 0.4 * ((i * 0.437) % 1) : (i * 0.3837) % 1) +
      4 * cos(t + i * 4);
    const r = (light - 0.43) * unit * (i % 7 ? 0.006 : 0.015);
    if (i % 4 === 0) star(c, x, y, r, "#ffffffcc", 4);
    else oval(x, y, r * 1.65, r * 0.56, "#ecffffa6");
  }
}

function ray(c, x, y, r, t, angle) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.rotate(angle + 0.12 * cos(t * 0.58));
  const wing = 0.72 + 0.19 * sin(t * 2.3);
  c.beginPath();
  c.moveTo(0.46, -0.1);
  c.bezierCurveTo(0.68, -0.04, 0.68, 0.04, 0.46, 0.1);
  c.bezierCurveTo(0.26, 0.19, 0.18, 0.39, -0.08, wing);
  c.bezierCurveTo(-0.11, wing - 0.35, -0.38, 0.19, -0.54, 0.04);
  c.lineTo(-0.54, -0.04);
  c.bezierCurveTo(-0.38, -0.19, -0.11, 0.35 - wing, -0.08, -wing);
  c.bezierCurveTo(0.18, -0.39, 0.26, -0.19, 0.46, -0.1);
  c.closePath();
  c.fillStyle = "#064486";
  c.fill();
  c.beginPath();
  c.moveTo(-0.46, 0);
  c.bezierCurveTo(-1.05, 0, -1.18, 0.15 * sin(t * 2), -1.8, 0.14 * cos(t * 2));
  c.lineWidth = 0.026;
  c.strokeStyle = "#064486";
  c.stroke();
  c.restore();
}
export function sea(c, w, h, t) {
  const { oval, poly } = draw(c);
  const u = min(w, h);
  c.clearRect(0, 0, w, h);
  c.save();
  c.globalAlpha = 0.29;
  const phase = t * 0.082;
  ray(
    c,
    w * (0.5 + 0.406 * cos(phase)),
    h * (0.5 + 0.308 * sin(phase)),
    u * 0.095,
    t,
    Math.atan2(0.308 * h * cos(phase), -0.406 * w * sin(phase)),
  );
  for (let i = 0; i < 16; i++) {
    const d = i < 8 ? 1 : -1;
    const x = ((t * 0.036 + 0.35 + (i % 8) * 0.011) % 1) * 1.4 - 0.2;
    const y =
      (i < 8 ? 0.768 : 0.205) +
      0.041 * sin(3 * i) +
      0.034 * cos(t * 0.94 + i * 0.25);
    c.save();
    c.translate(w * (d === 1 ? x : 1 - x), y * h);
    const size = u * (0.005 + 0.004 * (i % 3));
    c.scale(d * size, size);
    c.rotate(0.25 * cos(i + t * 4));
    oval(0, 0, 1.13, 0.42, "#004c87");
    poly("#004c87", -0.78, 0, -1.56, -0.42, -1.45, 0.38);
    c.restore();
  }
  c.restore();
  glints(c, w, h, t);
}
