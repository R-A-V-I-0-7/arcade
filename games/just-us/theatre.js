import { draw } from "../shared/arc.js";
import {
  clamp,
  beamOn,
  unlocked,
  pulse,
  solid,
  protectedStep,
} from "./journey.js?v=lanterns";
import { heart, sparkle } from "./travelers.js?v=lanterns";
const { sin, cos, PI, min, max } = Math;
const atlas = new Image();
atlas.src = new URL("garden.webp", import.meta.url);
const relics = new Image();
relics.src = new URL("relics.webp", import.meta.url);
// Source rectangles stay in the artist's 1774px atlas coordinate system.
const frames = {
  roller: [14, 36, 419, 378],
  pendulum: [456, 10, 417, 420],
  wisp: [940, 8, 352, 421],
  thorn: [1330, 114, 444, 266],
  spring: [6, 530, 433, 241],
  cloud: [447, 543, 440, 218],
  ice: [892, 554, 435, 226],
  star: [1372, 489, 352, 321],
};
export function relic(c, id, x, y, w, h) {
  if (!ready(relics)) return false;
  const r = relics.naturalWidth / 1774;
  const [left, top, width, height] = frames[id];
  c.drawImage(relics, left * r, top * r, width * r, height * r, x, y, w, h);
  return true;
}
const sheets = [
  "valley",
  "valley",
  "night",
  "night",
  "snow",
  "snow",
  "night",
  "snow",
  "dawn",
];
const skies = new Map();
export function prepare(index) {
  const id = sheets[index];
  if (!skies.has(id)) {
    const image = new Image();
    image.src = new URL(id + ".webp", import.meta.url);
    skies.set(id, image);
  }
  return skies.get(id);
}
const ready = (i) => i.complete && i.naturalWidth > 0;
function sprite(c, a, b, w, h, x, y, width, height) {
  if (!ready(atlas)) return;
  const r = atlas.naturalWidth / 1536;
  c.drawImage(atlas, a * r, b * r, w * r, h * r, x, y, width, height);
}
function prop(c, n, x, y, size) {
  const [left, top, width, height] = [
    [5, 524, 456, 435],
    [463, 534, 248, 416],
    [717, 518, 428, 430],
    [1159, 596, 374, 355],
  ][n];
  const w = (size * width) / height;
  sprite(c, left, top, width, height, x - w / 2, y - size, w, size);
}
export function horizon(c, w, h, t, index, progress, scroll) {
  const theme = sheets[index],
    sheet = prepare(index);
  c.fillStyle = "#1d1c47";
  c.fillRect(0, 0, w, h);
  if (ready(sheet)) {
    const ratio = sheet.naturalWidth / sheet.naturalHeight;
    const width = max(w * 1.22, h * ratio * 0.92);
    const y = (h - width / ratio) * 0.48;
    const pos =
      index === 0
        ? 0.12 + progress * 0.76
        : index === 8
          ? 0.18 + 0.82 * progress
          : index % 2
            ? 0.9 - 0.8 * progress
            : 0.08 + progress * 0.82;
    c.drawImage(sheet, (w - width) * pos, y, width, width / ratio);
  }
  // Distant floating gardens move more slowly than the playable ledges.
  c.save();
  const span = max(380, w * 0.55);
  for (let j = 0; j < 3; j++) {
    const x =
      ((j * span + scroll * -0.19 + 300000 * span) % (3 * span)) - span * 0.45;
    const y = h * (0.67 + 0.104 * sin(j * 17)) + sin(t * 0.6 + j) * 5;
    const size = span * (0.21 + 0.073 * cos(j * 9));
    c.globalAlpha = 0.21;
    prop(c, theme === "snow" ? 3 : 0, x, y, size * 0.88);
    sprite(
      c,
      25,
      70,
      1485,
      395,
      x - size * 0.63,
      y - size * 0.06,
      size * 1.26,
      size * 0.39,
    );
  }
  c.restore();
  const g = c.createLinearGradient(0, 0, 0, h);
  for (const [p, color] of [
    [0, "#090b26d9"],
    [0.13, "#0c0b2e63"],
    [0.31, "#190d2821"],
    [0.61, "#0e11352e"],
    [0.82, "#100d3278"],
    [1, "#09081ff7"],
  ])
    g.addColorStop(p, color);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  if (theme === "snow") {
    const { oval } = draw(c);
    for (let i = 0; i < 65; i++)
      oval(
        (i * 131.25 + sin(t + i) * 13 + w) % w,
        (53 * i + t * (12 + (i % 5) * 8)) % h,
        1 + (i % 4) * 0.4,
        1 + (i % 4) * 0.4,
        "#f1fcff9e",
      );
  }
}
export function garden(c, p, t) {
  const { x, y, w, id } = p;
  if (!ready(atlas)) return false;
  if (id === 0 || (!p.type && w >= 320 && id % 3 === 0)) {
    prop(c, 0, x + (id ? 21 : -17), y + 3, id ? 136 : 192);
  } else if (!p.type && id % 3 === 1) {
    prop(c, 3, x + w - 10, y + 4, 36 + 10 * sin(id));
  }
  const h = min(162, max(w * 0.43, 57));
  sprite(c, 20, 66, 1497, 395, x - 6, y - 0.138 * h, w + 12, h);
  return true;
}
export function marker(c, p, t, saved, last) {
  const { glow, line, oval } = draw(c);
  const { x, y } = p;
  if (!ready(atlas)) return false;
  glow(x, y - 71, 112, saved ? "#ffcf77db" : "#f993555e");
  if (last) {
    prop(c, 2, x, y + 4, 158);
    heart(c, x, y - 65 + 4 * sin(t * 3), 19, "#ff7183");
  } else {
    prop(c, 1, x - 21, y + 2, 130);
    const py = y - 82;
    glow(x, py, 44 + 7 * sin(2 * t), saved ? "#fff49fdf" : "#ffd4577a");
    if (saved) {
      oval(x, py, 12, 12, "#17584f", "#f8ffc2", 2);
      line("#a4ffe2", 3, x - 6, py, x - 1, py + 5, x + 6, py - 5);
    } else {
      const h = y - 126 + sin(t * 3) * 4;
      line("#451239", 7, x - 8, h, x, h + 8, x + 8, h);
      line("#fff79d", 3, x - 8, h, x, h + 8, x + 8, h);
    }
  }
  return true;
}
export function phaseStep(c, s, p, t) {
  const { x, y, w } = p;
  const f = pulse(p, s.t),
    on = solid(s, p);
  const { line, oval, glow, box, grad } = draw(c);
  if (on) {
    glow(x + w / 2, y, w * 0.65, "#7bedffad");
    box(
      x,
      y,
      w,
      24,
      12,
      grad(y, 24, "#e0ffff", "#3473f8", "#312471"),
      "#d7f7ff",
      1.6,
    );
    line(
      f > 0.23 || protectedStep(s, p.id) ? "#9dffea" : "#ff7c67",
      5,
      x,
      y,
      x + w * (protectedStep(s, p.id) ? 1 : f),
      y,
    );
  } else {
    c.setLineDash([5, 6]);
    line("#80dcfa", 2, x, y, x + w, y);
    c.setLineDash([]);
  }
  for (let i = 0; i < 5; i++) {
    const lit = on ? protectedStep(s, p.id) || i / 5 < f : i / 5 < 1 + f;
    const mx = x + ((i + 0.5) * w) / 5;
    oval(mx, y + 13, 4, 4, lit ? "#e7fffe" : "#19396c");
    if (lit) sparkle(c, mx, y - 8 + sin(t * 4 + i) * 2, 3, "#f5fff4");
  }
}
export function switches(c, s) {
  const { oval, glow, line } = draw(c);
  s.room.gates.forEach(({ pads, kind }, id) =>
    pads?.forEach(([x, y], i) => {
      const lit = unlocked(s, id) || s.switches[id]?.[i];
      const color = lit ? "#9fffe1" : "#ffda7b";
      glow(x, y - 10, 46, lit ? "#48ffccaf" : "#ffcb516e");
      oval(x, y - 2, 30, 7, "#211039", color, 2);
      oval(x, y - 3, 24, 4, lit ? color : "#c27549");
      if (lit) return;
      if (kind === "relay") {
        for (let j = 0; j < 8; j++) {
          const a = (j * PI) / 4;
          line(
            color,
            3,
            x + cos(a) * 13,
            y - 32 + sin(a) * 13,
            x + cos(a) * 17,
            y - 32 + sin(a) * 17,
          );
        }
      }
      oval(
        x,
        y - 32,
        kind === "duet" ? 15 : 11,
        kind === "duet" ? 15 : 11,
        color,
        "#482343",
        1.5,
      );
      if (kind === "moons") oval(x + 5, y - 37, 9, 9, "#2a1f51");
      if (kind === "duet") {
        c.fillStyle = "#27153b";
        c.textAlign = "center";
        c.font = "bold 19px Outfit, system-ui";
        c.fillText(String(i + 1), x, y - 25);
      }
    }),
  );
}
export function obstacle(c, h, t, s) {
  const { x, y, kind } = h;
  const { glow, line, oval, box, poly, grad } = draw(c);
  if (kind === "beam" || kind === "jet") {
    const beam = kind === "beam";
    const active = beam ? beamOn(s, h) : h.height > 0;
    box(x - 29, y - 6, 58, 14, 7, "#461f39", "#ffb65f", 2);
    oval(x, y - 4, 22, 5, active ? "#fff394" : "#802648");
    if (beam) {
      const col = active ? "#ff4365" : "#84ffde";
      for (const sy of [y - 188, y - 7]) {
        glow(x, sy, 33, col + "87");
        sparkle(c, x, sy, 15, col);
        sparkle(c, x, sy, 8, "#fffbc5");
      }
      if (active) {
        line("#ff2f555a", 24, x, y - 182, x, y - 4);
        line(col, 10, x, y - 182, x, y - 4);
        line("#fff6b8", 3, x, y - 182, x, y - 4);
      }
    } else if (active) {
      const dy = h.height;
      glow(x, y - dy * 0.55, 94, "#ff5944bc");
      for (let n = 0; n < 7; n++) {
        const ax = x + (n - 3) * 7;
        const height = dy * (1 - Math.abs(n - 3) * 0.18);
        const end = ax + sin(n + t * 19) * 8;
        poly(
          grad(y - height, height, "#ff184b", "#ff8922", "#ffef6e"),
          ax - 8,
          y,
          ax - 10,
          y - height * 0.48,
          end,
          y - height,
          ax + 10,
          y - height * 0.4,
          ax + 8,
          y,
        );
        oval(ax, y - (((t * 115 + 17 * n) % 147) * dy) / 155, 2, 4, "#fff8b5");
      }
      poly("#fff07a", x - 14, y, x + 6 * sin(t * 12), y - dy * 0.77, x + 14, y);
    } else {
      line("#ff4d4e", 6, x - 25, y - 4, x - 25 + h.warn * 50, y - 4);
      if (h.warn) {
        glow(x, y - 10, 40, "#ff7e3496");
        c.fillStyle = "#fff4ae";
        c.textAlign = "center";
        c.font = "bold 24px Outfit, system-ui";
        c.fillText("!", x, y - 15);
      }
    }
    return true;
  }
  if (kind !== "pendulum" && kind !== "roller") return false;
  if (h.pivot) {
    const [cx, cy] = h.pivot;
    line("#421942", 6, cx, cy, x, y);
    line("#ffa069", 2, cx, cy, x, y);
    oval(cx, cy, 9, 9, "#652042", "#ffb589", 3);
  }
  c.save();
  c.translate(x, y);
  c.rotate(t * (h.pivot ? 2 : 4));
  glow(0, 0, 45, "#fa1c51bf");
  if (relic(c, kind, -26, -26, 52, 52)) {
    c.restore();
    return true;
  }
  for (let i = 0; i < 10; i++) {
    c.rotate(PI / 5);
    poly("#4a1237", -8, -12, 0, -27, 8, -12);
    poly("#ff645e", -4, -14, 0, -24, 4, -14);
  }
  oval(
    0,
    0,
    17,
    17,
    grad(-16, 33, "#ff8e60", "#da1049", "#50123e"),
    "#ffbd83",
    2,
  );
  sparkle(c, 0, 0, 13, "#fff0ae");
  c.restore();
  return true;
}
