import { draw } from "../shared/arc.js";
import { random } from "../shared/art.js";
import { star } from "./crabs.js?reef=1";
const { PI, cos, sin, min, max, floor } = Math;
const corners = Array.from({ length: 6 }, (_, i) => [
  sin((i * PI) / 3),
  cos((i * PI) / 3),
]);
function hex(c, x, y, r, round = 0.09) {
  const points = corners.map(([dx, dy]) => [x + dx * r, y + dy * r]);
  c.beginPath();
  c.moveTo(x + r * 0.433, y + r * 0.75);
  for (let i = 1; i <= 6; i++)
    c.arcTo(...points[i % 6], ...points[(i + 1) % 6], round);
  c.closePath();
}
function cap(c, y, r, col) {
  hex(c, 0, y, r);
  c.fillStyle = col;
  c.fill();
}
function foliage(c, x, y, r, style) {
  const { poly, oval } = draw(c);
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  oval(0.102, 0.056, 0.276, 0.112, "#70351631");
  for (let i = -2; i <= 2; i++) {
    c.save();
    c.rotate(0.645 * i + style * 0.35);
    const h = 0.227 + 0.086 * cos(style * 19 + i * 2);
    poly(
      "#188041",
      -0.03,
      0.04,
      -0.088,
      -h * 0.47,
      0,
      -h,
      0.077,
      -h * 0.54,
      0.05,
      0.01,
    );
    poly(
      i % 2 ? "#b7ef42" : "#75cf27",
      -0.03,
      0.04,
      -0.086,
      -h * 0.48,
      0,
      -h,
      0,
      0,
    );
    c.restore();
  }
  c.restore();
}
// Render the textured bevels, shadows, facets and vegetation once. All
// tiles share these small stamps, even after a rematch or a screen resize.
const stamps = new Map();
function terrain(kind, variant) {
  const key = kind + variant;
  if (stamps.has(key)) return stamps.get(key);
  const scale = 84,
    canvas = document.createElement("canvas");
  canvas.width = 2 * scale;
  canvas.height = 3 * scale;
  const c = canvas.getContext("2d"),
    { grad, poly, line, oval } = draw(c),
    rnd = random(23169 + variant * 1283);
  c.setTransform(scale, 0, 0, scale, scale, scale * 1.19);
  c.lineJoin = c.lineCap = "round";
  const grass = kind === "grass",
    danger = kind === "danger";
  cap(c, 0.53, 0.997, "#18496b");
  cap(c, 0.47, 1, grad(0.32, 1.1, "#62384e", "#9b4841", "#663745"));
  cap(c, 0.39, 1, grad(0.36, 1.03, "#ffc365", "#dc7738", "#99472a"));
  // Vertical seams in the cliff face.
  c.save();
  hex(c, 0, 0.39, 0.998);
  c.clip();
  for (let i = 0; i < 14; i++) {
    const x = -0.9 + i * 0.14;
    const y = 0.965 - Math.abs(x) * 0.56;
    const d = 0.22 + rnd() * 0.26;
    poly(
      i % 3 ? "#80203d48" : "#ffde8188",
      x,
      y - 0.1,
      x + 0.11,
      y - 0.16,
      x + 0.082,
      y + d - 0.1,
      x + 0.037,
      y + d,
    );
  }
  c.restore();
  cap(c, 0.191, 1, grass ? "#446823" : danger ? "#b13723" : "#dd7b2d");
  cap(c, 0.123, 1, grass ? "#69ab29" : danger ? "#ff541e" : "#ffb743");
  cap(c, 0.05, 0.996, grass ? "#acdc3b" : danger ? "#ff9f41" : "#ffda75");
  cap(c, 0, 0.995, grass ? "#e6ff78" : danger ? "#ffed83" : "#fff6ba");
  cap(
    c,
    0.036,
    0.977,
    danger
      ? grad(-1, 2, "#ffbd50", "#ff6638", "#ef3a27")
      : grass
        ? grad(
            -1,
            2,
            "#d5f859",
            ["#9eda31", "#90da34", "#aee736", "#b3e33b"][variant % 4],
            "#55af37",
          )
        : grad(-1, 2, "#fff4ac", "#ffe183", "#ffbf50"),
  );
  c.save();
  hex(c, 0, 0.02, 0.925);
  c.clip();
  for (let i = 0; i < 65; i++) {
    const x = rnd() * 1.8 - 0.9,
      y = rnd() * 2 - 1,
      r = 0.01 + rnd() * 0.023;
    oval(
      x,
      y,
      r,
      r * 0.64,
      i % 3 === 0 ? "#ffffc98f" : grass ? "#57871a39" : "#c0613238",
    );
  }
  if (grass) {
    for (let i = 0; i < 1 + (variant % 3); i++)
      foliage(
        c,
        rnd() * 1.4 - 0.7,
        rnd() * 1.5 - 0.66,
        0.61 + rnd() * 0.54,
        rnd(),
      );
    if (variant === 1 || variant === 5) {
      for (let i = 0; i < 5; i++)
        oval(
          -0.4 + sin(i * 1.257) * 0.102,
          0.29 + cos(i * 1.257) * 0.09,
          0.078,
          0.077,
          "#ffffe9",
        );
      oval(-0.4, 0.29, 0.072, 0.072, "#ff9304");
    }
  } else if (!danger) {
    for (let i = 0; i < 3; i++) {
      const x = rnd() * 1.28 - 0.64,
        y = rnd() * 1.23 - 0.61;
      oval(x + 0.015, y + 0.024, 0.084, 0.057, "#b1643560");
      oval(x, y, 0.076, 0.048, i % 2 ? "#faf2bc" : "#e49d53");
    }
    if (variant === 0) {
      c.translate(0.25, -0.16);
      c.rotate(-0.35);
      star(c, 0.036, 0.061, 0.288, "#923b124f");
      star(c, 0, 0, 0.288, "#ff623d");
      star(c, -0.015, -0.02, 0.201, "#ff9660");
      oval(0.003, -0.042, 0.029, 0.029, "#ffefb8");
    }
  }
  c.restore();
  if (danger) {
    const cracks = [
      [-0.49, -0.688, -0.061, -0.31, -0.23, 0.03, 0.246, 0.234, 0.094, 0.93],
      [-0.2, 0.065, 0.2, -0.07, 0.66, -0.495],
      [-0.18, 0.042, -0.55, 0.46, -0.817, 0.35],
    ];
    for (const points of cracks) {
      line("#ffdf65", 0.137, ...points);
      line("#8e1632", 0.073, ...points);
    }
  }
  stamps.set(key, canvas);
  return canvas;
}
function spray(c, h, t) {
  const { oval } = draw(c);
  const u = (t - h.end) / 0.73;
  if (u < 0 || u >= 1) return;
  c.save();
  c.globalAlpha = 1 - u;
  oval(h.x, h.y + 0.35, 0.7 + u, 0.59 + u, null, "#e9ffff", 0.119 * (1 - u));
  for (let i = 0; i < 15; i++) {
    const a = i * 2.4,
      arc = u * (1 - u) * (3 + sin(i * 11));
    oval(
      h.x + cos(a) * 1.13 * u,
      h.y + 0.42 + sin(a) * 1.08 * u - arc,
      0.092,
      0.155,
      i % 2 ? "#ffffff" : "#9dfffb",
    );
  }
  c.restore();
}
export function ground(c, tiles, t, clock, aspect, reduced) {
  const { oval } = draw(c);
  c.save();
  c.scale(1, aspect);
  const active = tiles.filter((h) => h.end > t);
  // Concentric silhouettes merge before the stepped terrain is drawn.
  for (const [r, y, fill] of [
    [1.38, 0.68, "#01336835"],
    [1.27, 0.61, "#0138704a"],
    [1.26, 0.43, "#68fff1"],
    [1.17, 0.44, "#f1fff5"],
    [1.064, 0.44, "#24cad1"],
  ]) {
    c.beginPath();
    for (const h of active) {
      const size = r + (r > 1.27 ? 0 : 0.04 * sin(clock * 3.8 + h.style * 27));
      const x = h.x;
      c.moveTo(x, h.y + y + size);
      for (let i = 1; i < 6; i++)
        c.lineTo(x + size * corners[i][0], h.y + y + size * corners[i][1]);
      c.closePath();
    }
    c.fillStyle = fill;
    c.fill();
  }
  for (const h of tiles) {
    const remaining = h.end - t;
    if (remaining <= 0) {
      if (!reduced) spray(c, h, t);
      continue;
    }
    const risk = remaining < 3.2;
    const grass = h.layer < 3 || (h.layer === 3 && h.style > 0.59);
    const drop = risk ? max(0, 1 - remaining * 1.9) : 0;
    const wiggle = risk && !reduced ? 0.03 * sin(22 * t + 10 * h.style) : 0;
    const y = h.y + 0.48 * drop;
    const art = terrain(
      risk ? "danger" : grass ? "grass" : "sand",
      floor(h.style * 6),
    );
    c.drawImage(art, h.x - 1 + wiggle, y - 1.19, 2, 3);
    if (risk) {
      hex(c, h.x + wiggle, y, 1);
      c.strokeStyle = reduced
        ? "#fffdac"
        : cos(clock * 8) > 0.12
          ? "#fff6ae"
          : "#ed4429";
      c.lineWidth = 0.062;
      c.stroke();
      for (let i = 0; i < 3; i++) {
        const v = (clock * 1.41 + i * 0.36) % 1;
        oval(h.x - 0.5 + i * 0.49, y - 0.36 - v * 0.63, 0.04, 0.068, "#fff7aa");
      }
    }
  }
  c.restore();
}
