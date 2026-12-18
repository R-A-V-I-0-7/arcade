import { random } from "../shared/art.js";
import { clamp } from "./run.js?v=hoops1";
export const tau = Math.PI * 2;
export const ink = "#131731",
  cream = "#fff5d7",
  gold = "#ffc052",
  mint = "#64ffee";
export function path(c, pts) {
  c.beginPath();
  for (const p of pts) c.lineTo(p.x, p.y);
}
export function poly(c, color, ...pts) {
  path(c, pts);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
export function line(c, color, width, ...pts) {
  path(c, pts);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
export function stroke(c, color, width, ...xy) {
  c.beginPath();
  for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
export function oval(c, x, y, rx, ry, color, outline, size = 1) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, tau);
  if (color) {
    c.fillStyle = color;
    c.fill();
  }
  if (outline) {
    c.strokeStyle = outline;
    c.lineWidth = size;
    c.stroke();
  }
}
export function rect(c, col, x, y, w, h) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
export function colors(g, ...palette) {
  palette.forEach((color, i) =>
    g.addColorStop(i / (palette.length - 1), color),
  );
  return g;
}
export function gradient(c, y, h, ...palette) {
  return colors(c.createLinearGradient(0, y, 0, y + h), ...palette);
}
export function glow(c, x, y, r, col) {
  oval(
    c,
    x,
    y,
    r,
    r,
    colors(
      c.createRadialGradient(x, y, 0, x, y, r),
      col,
      col.slice(0, 7) + "00",
    ),
  );
}
const schemes = [
  [
    "#222761",
    "#7d548d",
    "#ee7979",
    "#ffb16d",
    "#ffe297",
    "#d67579",
    "#834f76",
    "#443359",
    "#28254c",
  ],
  [
    "#090d38",
    "#282368",
    "#663e99",
    "#f05caa",
    "#ffa69a",
    "#7f5492",
    "#574586",
    "#342c67",
    "#171d47",
  ],
  [
    "#060e25",
    "#103464",
    "#1e567e",
    "#4389a2",
    "#98e1de",
    "#375b86",
    "#254564",
    "#202854",
    "#101531",
  ],
];
export function skyline(level) {
  const canvas = document.createElement("canvas");
  canvas.width = 2600;
  canvas.height = 820;
  const c = canvas.getContext("2d"),
    r = random(8321 + level * 136);
  const pal = schemes[level];
  rect(c, gradient(c, 0, 695, ...pal.slice(0, 5)), 0, 0, 2600, 820);
  for (let i = 0; i < 390; i++)
    oval(c, r() * 2600, r() * 410, r() * 1.5 + 0.25, r() + 0.6, "#fffcde77");
  const x = level === 1 ? 1640 : 1010,
    y = level === 0 ? 507 : 327;
  glow(c, x, y, 330, level === 0 ? "#ffac54be" : "#f4dcf650");
  glow(c, x, y, 148, level === 0 ? "#ffe490" : "#fff8e83d");
  oval(
    c,
    x,
    y,
    level ? 52 : 84,
    level ? 52 : 84,
    level ? "#fff3dc" : "#fff59d",
  );
  if (level === 1) oval(c, x + 17, y - 12, 43, 43, "#663c91");
  for (let i = 0; i < 92; i++) {
    const xx = r() * 2600,
      yy = 120 + r() * 504,
      w = 28 + r() * 300;
    const color = level ? "#b7b7ff17" : "#ffbf8f48";
    c.beginPath();
    c.moveTo(xx, yy);
    c.lineTo(xx + w, yy - 6);
    c.lineTo(xx + w * 0.34, yy + 4);
    c.lineTo(xx - w * 0.27, yy + 3);
    c.fillStyle = color;
    c.fill();
  }
  // Three layers of facades, fire escapes, antennae and rooftop tanks.
  for (let layer = 0; layer < 3; layer++) {
    for (let i = -10; i < 2600;) {
      const w = 22 + r() * (50 + 24 * layer);
      const h =
        40 + r() * 170 + (Math.abs(1300 - i) > 400 && r() < 0.2 ? 135 : 0);
      const top = 705 + layer * 30 - h;
      const tone = pal[5 + layer];
      rect(c, tone, i, top, w, h + 118);
      rect(c, "#14143829", i + w * 0.68, top, w * 0.32, h + 118);
      rect(c, "#ffddb35c", i + (i < 1300 ? w - 3 : 0), top, 3, h + 44);
      rect(c, tone, i + w * 0.16, top - r() * 26, w * 0.36, 29);
      if (r() < 0.44) {
        rect(c, tone, i + w * 0.3, top - 54, 2, 55);
        rect(c, "#ff8c74", i + w * 0.3 - 1, top - 56, 4, 4);
      }
      if (layer === 2 && r() < 0.25) {
        const tx = i + w * 0.5;
        for (let f of [-1, 1])
          stroke(c, tone, 4, tx + f * 12, top, tx + f * 8, top - 30);
        rect(c, tone, tx - 16, top - 54, 32, 32);
        stroke(c, tone, 5, tx - 19, top - 54, tx, top - 64, tx + 19, top - 54);
        oval(c, tx, top - 55, 15, 5, tone);
      }
      for (let j = top + 9; j < 775; j += 13)
        for (let k = i + 6; k < i + w - 5; k += 10) {
          const col = r();
          if (col < 0.54) continue;
          rect(
            c,
            col < 0.7 ? "#ffddb740" : col < 0.9 ? "#ffc275ba" : "#99f3ff96",
            k,
            j,
            4 + r() * 3,
            5,
          );
        }
      i += w + 2 + r() * 9;
    }
  }
  rect(c, pal[8], 0, 753, 2600, 67);
  return canvas;
}
export function camera(s, w, h, flight) {
  const time = flight?.time || 0;
  const follow =
    flight && !flight.blocked ? clamp((time - 0.18) / 1.02, 0, 1) : 0;
  const smooth = follow * follow * (3 - 2 * follow);
  const arc = flight ? Math.sin(Math.PI * clamp(time / flight.t, 0, 1)) : 0;
  const tilt =
    flight && !flight.blocked ? arc * (flight.rainbow ? 0.266 : 0.155) : 0;
  const d = s.distance + 3.65 - smooth * (s.distance - 1.5);
  const f = Math.min(h * 1.01, w * 1.58) * (1 + 0.23 * smooth);
  const sin = s.x / s.distance,
    cos = s.z / s.distance;
  const eye = 2.03 + smooth * 1.12;
  const horizon = h * (0.337 + tilt + 0.095 * smooth) + (f * (3.05 - eye)) / d;
  function project(x, y, z) {
    const depth = d - z * cos - x * sin;
    const k = f / Math.max(0.2, depth);
    return {
      x: w * 0.5 + (x * cos - z * sin) * k,
      y: horizon + (eye - y) * k,
      k,
      depth,
    };
  }
  return { d, f, eye, horizon, w, h, project, sin, cos, smooth };
}
function lamps(c, x, y, scale) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  rect(c, "#171831", -4, 0, 8, 560);
  rect(c, "#6c5483", -4, 0, 2, 560);
  stroke(c, "#1c1b38", 3, -37, 0, 0, 45, 37, 0);
  rect(c, "#1e1e38", -52, -20, 104, 41);
  for (let i = -2; i <= 2; i++)
    for (let j of [-1, 1]) {
      oval(c, i * 20, j * 10, 7.5, 7.5, "#fff8ce");
      glow(c, i * 20, j * 10, 22, "#ffcf8099");
    }
  glow(c, 0, 0, 106, "#ffe2b346");
  c.restore();
}
function billboard(c, p, x, z, w, label, col) {
  const a = p(x, 0.77, z),
    b = p(x + w, 0.77, z),
    d = p(x, 0, z);
  if (a.depth <= 0 || b.depth <= 0) return;
  c.save();
  c.transform(
    (b.x - a.x) / 320,
    (b.y - a.y) / 320,
    0,
    (d.y - a.y) / 60,
    a.x,
    a.y,
  );
  rect(c, "#151b34", 0, 0, 320, 60);
  rect(c, col, 0, 0, 320, 3);
  rect(c, "#1c2645", 0, 44, 320, 16);
  c.transform(1, 0, -0.19, 1, 0, 0);
  c.fillStyle = col;
  c.font = "1000 34px Arial";
  c.textAlign = "center";
  c.fillText(label, 164, 43);
  c.restore();
}
function arc(c, p, x, z, r, start, end, col, width) {
  const pts = [];
  for (let i = 0; i <= 54; i++) {
    const a = start + ((end - start) * i) / 54;
    pts.push(p(x + Math.cos(a) * r, 0.012, z + Math.sin(a) * r));
  }
  line(c, col, width, ...pts);
}
export function drawCourt(c, cam, sky, level, time) {
  const { project: p, w, h, horizon, sin, smooth } = cam;
  const k = Math.max(w / 2040, h * 0.00089);
  const y = horizon - 689 * k;
  rect(c, schemes[level][0], 0, 0, w, h);
  c.drawImage(sky, w * 0.5 - (1300 + sin * 195) * k, y, 2600 * k, 820 * k);
  const glowColor = [gold, "#fd75ce", "#85ffff"][level];
  const y0 = p(0, 0, -4.6).y;
  rect(
    c,
    gradient(c, y0, h - y0, "#626484", "#333e60", "#181e38"),
    0,
    y0 - 56,
    h * 10 + w,
    h + 56,
  );
  // Roof lights and chain-link fence.
  for (const side of [-1, 1]) {
    const x = w / 2 + side * Math.min(w * 0.408, h * 0.765) - sin * 0.058 * w;
    lamps(c, x, horizon - h * 0.194, Math.min(w / 715, h / 920));
  }
  const base = horizon + h * 0.116;
  rect(c, "#181d38", 0, base, w, h);
  const top = base - h * 0.195;
  c.save();
  c.beginPath();
  c.rect(0, top, w, base - top + 42);
  c.clip();
  const wire = Math.max(9, h * 0.014);
  c.beginPath();
  for (let x = -h * 0.45; x < w + h * 0.5; x += wire) {
    c.moveTo(x, top);
    c.lineTo(x + h * 0.32, top + h * 0.32);
    c.moveTo(x, top);
    c.lineTo(x - h * 0.32, top + h * 0.32);
  }
  c.lineWidth = 0.65;
  c.strokeStyle = "#14122980";
  c.stroke();
  for (let x = -150 - sin * 72; x < w + 100; x += h * 0.17)
    rect(c, "#151a36", x, top, 4, h * 0.35);
  rect(c, "#171b32", 0, top, w, 4);
  rect(c, glowColor + "66", 0, top, w, 1);
  c.restore();
  const floorY = Math.min(base, y0);
  rect(
    c,
    gradient(c, floorY, h - floorY, "#4e4b76", "#41496d", "#293959", "#1d2845"),
    0,
    floorY,
    w,
    h,
  );
  const court = [p(-8, 0, -2.4), p(8, 0, -2.4), p(8, 0, 9), p(-8, 0, 9)];
  poly(
    c,
    gradient(
      c,
      floorY,
      h - floorY,
      level === 2 ? "#21676c" : "#3c7084",
      "#2d516c",
      "#1a3451",
    ),
    ...court,
  );
  const stripe = "#f8eadecc";
  const lane = [
    p(-2.43, 0, -1.55),
    p(2.43, 0, -1.55),
    p(2.43, 0, 4.15),
    p(-2.43, 0, 4.15),
  ];
  poly(
    c,
    gradient(
      c,
      floorY,
      h * 0.4,
      level === 1 ? "#bc407d" : "#b64d5b",
      "#77375f",
      "#362850",
    ),
    ...lane,
  );
  c.save();
  c.beginPath();
  c.rect(0, floorY, w, h);
  c.clip();
  for (let j = -2; j < 8; j += 0.42) {
    const a = p(-8, 0.001, j),
      b = p(8, 0.001, j);
    if (b.depth > 0 && a.depth > 0) line(c, "#141c352d", 1, a, b);
  }
  const thin = clamp(w * 0.003, 1.8, 3.4);
  line(c, stripe, thin, ...lane, lane[0]);
  line(c, stripe, thin, p(-9, 0, -1.55), p(9, 0, -1.55));
  arc(c, p, 0, 4.15, 1.8, 0, tau, stripe, thin);
  arc(c, p, 0, 0, 1.3, 0, Math.PI, stripe, thin);
  arc(c, p, 0, 0, 6.75, 0, Math.PI, stripe, thin + 1);
  for (let j = 0; j < 4; j++)
    for (let i of [-1, 1])
      line(c, stripe, thin, p(i * 2.43, 0, j), p(i * 2.68, 0, j));
  c.restore();
  for (let j = -4; j <= 4; j++)
    billboard(
      c,
      p,
      j * 3.65 - 1.8,
      -2.85,
      3.6,
      j % 2 ? "BANKSHOT" : "★   ★   ★",
      j % 2 ? glowColor : "#ece8ff",
    );
  if (level === 2) {
    for (let j = 0; j < 125; j++) {
      const x = (j * 61.11 + time * 107) % w,
        y = (j * 187.13 + time * 660) % h;
      stroke(c, "#b9efff45", 1, x, y, x + 2, y + 11);
    }
  }
}
