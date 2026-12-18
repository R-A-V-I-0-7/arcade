import { draw, clamp } from "../shared/arc.js";
import { random } from "../shared/art.js";
import { active, at, gems, gates, pads, hot, size } from "./vaults.js";

const night = "#0f0d26",
  gold = "#fbc463",
  cream = "#fff2bd",
  colors = ["#63f6cd", "#ffad70", "#d59dff"];
const { sin, cos, PI } = Math;
function fish(c, x, y, r, t) {
  const { poly, oval, glow, grad, line } = draw(c);
  c.save();
  c.translate(x, y + sin(t * 3) * r * 0.085);
  c.scale(r, r);
  c.rotate(-0.21 + 0.06 * sin(t * 2));
  glow(0, 0, 1.7, "#ffab36ba");
  poly("#ffa51b", 0.34, 0, 1, -0.53, 0.86, 0, 1, 0.57);
  poly(cream, 0.4, 0, 1, -0.53, 0.83, 0.02);
  poly("#f39527", -0.5, -0.19, -0.08, -0.83, 0.35, -0.2);
  oval(
    -0.18,
    0,
    0.77,
    0.51,
    grad(-0.51, 1, cream, "#ffcb33", "#e67713"),
    "#ffea86",
    0.06,
  );
  oval(-0.58, -0.06, 0.095, 0.095, night);
  oval(-0.604, -0.09, 0.03, 0.03, "white");
  line("#fff3ae", 0.048, -0.28, -0.32, -0.19, -0.1, -0.23, 0.21);
  poly("#fff1a1", -0.1, 0, 0.26, -0.22, 0.17, 0.16);
  c.restore();
}
export function cat(c, x, y, r, t, ghost = false, face = 1, walk = 0) {
  const { poly, oval, box, grad, line } = draw(c);
  c.save();
  c.translate(x, y);
  c.scale(face * r, r);
  const fur = ghost ? "#316c88" : "#161229",
    light = ghost ? "#b6fff8" : "#464169",
    eye = ghost ? "#e4ffff" : "#9cffbd";
  const bounce = sin(t * 2.8) * 0.026 + walk * 0.13;
  oval(0, 0.66, 0.83, 0.15, "#07062088");
  c.translate(0, -bounce);
  // The tail and fluttering silk scarf move independently of the head.
  c.beginPath();
  c.moveTo(-0.14, 0.39);
  c.bezierCurveTo(-1.12, 0.94, -1.48, 0.04, -1.09, -0.19 + 0.16 * cos(t * 2));
  c.strokeStyle = fur;
  c.lineWidth = 0.239;
  c.stroke();
  c.beginPath();
  c.moveTo(-0.22, 0.18);
  c.bezierCurveTo(-0.68, 0.1, -1.04, -0.28, -1.69, -0.06 + sin(t * 3) * 0.15);
  c.lineTo(-1.47, 0.03);
  c.lineTo(-1.61, 0.18);
  c.bezierCurveTo(-0.88, 0.04, -0.9, 0.36, -0.16, 0.29);
  c.fillStyle = ghost ? "#76fff9" : "#f64a52";
  c.fill();
  oval(0, 0.34, 0.52, 0.42, grad(-0.1, 0.8, light, fur, fur));
  for (const q of [-1, 1]) {
    const yy = 0.56 + q * walk * 0.08;
    oval(0.298 * q, yy, 0.222, 0.155, fur);
    oval(q * 0.295, yy + 0.07, 0.149, 0.072, light);
    poly(fur, q * 0.72, -0.19, q * 0.713, -1.06, q * 0.24, -0.66);
    poly(
      ghost ? "#9afcf5" : "#df697c",
      q * 0.59,
      -0.48,
      q * 0.63,
      -0.9,
      q * 0.36,
      -0.63,
    );
  }
  oval(0, -0.27, 0.78, 0.548, grad(-0.84, 0.84, light, fur, fur));
  for (let q of [-1, 1]) {
    const blink = sin(t * 1.84) > 0.984;
    oval(0.34 * q, -0.228, 0.224, blink ? 0.025 : 0.24, eye);
    if (!blink) {
      oval(0.34 * q + 0.028, -0.222, 0.122, 0.216, night);
      oval(0.34 * q - 0.019, -0.316, 0.043, 0.051, "white");
    }
    for (let i = 0; i < 2; i++)
      line(
        ghost ? eye : "#fccea4",
        0.016,
        q * 0.58,
        -0.04 + i * 0.068,
        q * 0.95,
        -0.096 + i * 0.205,
      );
  }
  poly("#ff9391", -0.062, -0.06, 0.062, -0.06, 0, 0.005);
  line(
    "#deabc4",
    0.016,
    -0.097,
    0.046,
    -0.056,
    0.06,
    0,
    0.02,
    0.055,
    0.06,
    0.096,
    0.046,
  );
  box(-0.45, 0.151, 0.9, 0.142, 0.06, ghost ? "#93ffff" : "#f1474b");
  oval(0, 0.3, 0.118, 0.118, gold, "#9b561b", 0.025);
  line("#935226", 0.021, -0.06, 0.3, 0.05, 0.3);
  c.restore();
}
export function city(c, w, h, t, hero) {
  const { poly, oval, box, glow, grad, line } = draw(c),
    rng = random(257066);
  const scale = Math.min(w, h),
    x = w * 0.5,
    y = h * 0.46;
  box(0, 0, w, h, 0, grad(0, h, "#111230", "#3e2d68", "#c66384", "#301c49"));
  for (let i = 0; i < 150; i++) {
    const a = rng() * w,
      b = rng() * h * 0.67,
      r = rng() * 1.4 + 0.2;
    oval(a, b, r, r, "#ffedcaaa");
    if (i % 17 === 0) {
      line("#fff1d7", 0.85, a - 4, b, a + 4, b);
      line("#fff1d7", 0.85, a, b - 4, a, b + 4);
    }
  }
  if (hero) {
    const R = Math.min(w * 0.33, h * 0.255);
    glow(x, y, R * 1.55, "#ffc66bb0");
    oval(x, y, R, R, grad(y - R, R * 2, "#fff3bc", "#ffaf60"), "#ffdd9f", 2);
    oval(x, y, R * 1.068, R * 1.068, null, "#fdd99c99", 1.3);
    for (let i = 0; i < 60; i++) {
      const a = (PI * i) / 30;
      const u = i % 5 ? 0.94 : 0.88;
      line(
        "#d1874f96",
        i % 5 ? 1.1 : 2,
        x + R * sin(a) * u,
        y + R * cos(a) * u,
        x + R * sin(a) * 0.98,
        y + R * cos(a) * 0.98,
      );
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    let a = -50;
    const col = ["#684069", "#392751", "#1b1938"][layer];
    while (a < w) {
      const b = scale * (0.054 + 0.108 * rng());
      const top =
        h * (0.46 + 0.108 * layer + rng() * 0.16) +
        Math.max(0, scale * 0.36 - Math.abs(a + b / 2 - x)) * 0.57;
      box(a, top, b, h, 0, col);
      poly(
        col,
        a - 6,
        top + 3,
        a + b * (0.36 + rng() * 0.4),
        top - b * (0.25 + rng() * 0.65),
        a + b + 5,
        top + 3,
      );
      box(a + b * 0.12, top - b * 0.53, b * 0.12, b * 0.58, 0, col);
      if (rng() > 0.65) {
        line(col, 1.9, a + b * 0.6, top - b * 0.9, a + b * 0.6, top);
        oval(a + b * 0.6, top - b * 0.9, 2, 2, gold);
      }
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 3; j++)
          if (rng() > 0.45)
            box(
              a + b * (0.15 + 0.27 * j),
              top + b * (0.18 + i * 0.32),
              b * 0.093,
              b * 0.15,
              1,
              rng() < 0.5 ? "#ffc763b3" : "#f8966e77",
            );
      a += b - 1;
    }
  }
  if (!hero) {
    box(0, 0, w, h, 0, "#0d0f2aad");
    return;
  }
  const foot = h * 0.656;
  poly(
    "#1c1637",
    0,
    foot + scale * 0.085,
    w * 0.5,
    foot - scale * 0.017,
    w,
    foot + scale * 0.085,
    w,
    h,
    0,
    h,
  );
  line(
    "#a45772",
    4,
    0,
    foot + scale * 0.085,
    w * 0.5,
    foot - scale * 0.017,
    w,
    foot + scale * 0.085,
  );
  const r = Math.min(scale * 0.211, h * 0.177);
  cat(c, x - r * 0.31, foot - 0.67 * r, r, t);
  fish(c, x + r * 0.92, foot - r * 0.99, r * 0.42, t);
  box(
    0,
    foot,
    w,
    h - foot,
    0,
    grad(foot, h - foot, "#100e2800", "#100e28", "#0c0e21"),
  );
}
function gem(c, x, y, r, t) {
  const { poly, glow } = draw(c);
  c.save();
  c.translate(x, y + 0.06 * sin(t * 3 + x));
  c.scale(r, r);
  glow(0, 0, 2.6, "#61b9ffb0");
  poly("#53caff", -1, -0.18, -0.46, -0.83, 0.48, -0.83, 1, -0.18, 0, 1.04);
  poly("#eeeaff", -1, -0.18, -0.46, -0.83, 0.26, -0.83, -0.31, -0.18);
  poly("#327dfe", -0.31, -0.18, 1, -0.18, 0, 1.04);
  c.restore();
}
function vault(c, s) {
  const { box, poly, line, oval, grad } = draw(c);
  box(-0.4, -0.44, 9.8, 11.98, 0.5, "#0a091d", "#845579", 0.07);
  box(-0.24, -0.26, 9.48, 11.62, 0.36, "#2e2444", "#ffc782", 0.051);
  box(0, 0, 9, 11, 0, "#1c1931");
  for (let i = 0; i < s.map.length; i++) {
    const x = i % 9,
      y = Math.floor(i / 9);
    box(
      x + 0.025,
      y + 0.025,
      0.95,
      0.95,
      0.065,
      (x + y) % 2 ? "#464062" : "#40395b",
    );
    line(
      "#caa4c01d",
      0.019,
      x + 0.09,
      y + 0.79,
      x + 0.09,
      y + 0.09,
      x + 0.8,
      y + 0.09,
    );
    if (s.map[i] === "S") {
      oval(x + 0.5, y + 0.5, 0.34, 0.34, null, "#f8ba7999", 0.042);
      for (let j = -1; j <= 1; j++)
        oval(
          x + 0.5 + 0.16 * j,
          y + 0.39 + 0.055 * Math.abs(j),
          0.055,
          0.068,
          gold,
        );
      oval(x + 0.5, y + 0.56, 0.14, 0.1, gold);
    }
  }
  for (let i = 0; i < s.map.length; i++)
    if (s.map[i] === "#") {
      const x = i % 9,
        y = Math.floor(i / 9);
      box(x, y - 0.025, 1, 1.05, 0.05, "#161327");
      box(
        x + 0.024,
        y - 0.111,
        0.952,
        0.942,
        0.068,
        grad(y - 0.11, 0.92, "#58456d", "#2d244c"),
        "#7f6582",
        0.027,
      );
      box(
        x + 0.122,
        y - 0.021,
        0.754,
        0.744,
        0.038,
        "#302542",
        "#171632",
        0.032,
      );
      if ((x * 7 + y) % 5 === 0) {
        line(
          "#9e7384",
          0.035,
          x + 0.22,
          y + 0.36,
          x + 0.5,
          y + 0.106,
          x + 0.78,
          y + 0.36,
          x + 0.5,
          y + 0.62,
          x + 0.22,
          y + 0.36,
        );
        oval(x + 0.5, y + 0.36, 0.073, 0.073, gold);
      }
      if ((x === 0 || x === 8) && [1, 5, 9].includes(y)) {
        box(x + 0.31, y + 0.12, 0.38, 0.55, 0.08, "#e38947", gold, 0.038);
        box(x + 0.39, y + 0.18, 0.22, 0.4, 0.05, cream);
      }
    }
}
const lerp = (a, b, u) => a + (b - a) * u;
function position(path, n, u) {
  const a = at(path, Math.max(0, n - 1)),
    b = at(path, n);
  const x = (i) => (i % 9) + 0.5,
    y = (i) => Math.floor(i / 9) + 0.53;
  const blend = Math.abs(a - b) > 9 ? 1 : 1 - (1 - u) ** 3;
  return [
    lerp(x(a), x(b), blend),
    lerp(y(a), y(b), blend),
    x(b) < x(a) ? -1 : 1,
    a !== b ? sin(u * PI) : 0,
  ];
}
export function drawBoard(c, s, t, u, trail = true) {
  const { box, poly, glow, oval, line, grad } = draw(c);
  vault(c, s);
  const turn = s.path.length - 1,
    mask = active(s),
    got = gems(s);
  for (let i = 0; i < s.map.length; i++) {
    const symbol = s.map[i],
      x = (i % size) + 0.5,
      y = Math.floor(i / size) + 0.5;
    if (gates.includes(symbol) || pads.includes(symbol)) {
      const j = pads.indexOf(symbol.toLowerCase()),
        col = colors[j],
        powered = mask & (1 << j);
      if (gates.includes(symbol)) {
        box(
          x - 0.48,
          y - 0.53,
          0.96,
          1,
          0.08,
          powered ? "#13172f" : "#1c1c33",
          col,
          0.043,
        );
        for (const side of [-1, 1])
          box(x + side * 0.37 - 0.06, y - 0.55, 0.12, 1.04, 0.035, col);
        if (!powered)
          for (let j = -1; j <= 1; j++)
            box(x + j * 0.22 - 0.041, y - 0.48, 0.082, 0.88, 0.02, col + "99");
        if (powered) continue;
      } else {
        glow(x, y, 1.05, col + "69");
        oval(x, y + 0.06, 0.42, 0.38, "#181934");
        oval(x, y, 0.405, 0.357, powered ? col : "#201d38", col, 0.065);
      }
      if (!powered) oval(x, y, 0.224, 0.228, night);
      c.font = "900 .32px Arial";
      c.textAlign = "center";
      c.fillStyle = powered ? night : col;
      c.fillText(symbol.toUpperCase(), x, y + 0.115);
    }
    if (symbol === "*" && !got.has(i)) gem(c, x, y, 0.28, t);
    if (symbol === "F") {
      box(x - 0.36, y + 0.16, 0.72, 0.22, 0.08, "#926035", gold, 0.034);
      fish(c, x, y - 0.1, 0.42, t);
    }
    if (symbol === "O") {
      glow(x, y, 0.8, "#d047ffb0");
      for (let j = 0; j < 3; j++) {
        c.beginPath();
        c.arc(x, y, 0.19 + j * 0.091, t * 3 + j * 2, t * 3 + j * 2 + 4.6);
        c.strokeStyle = "#e0abff";
        c.lineWidth = 0.055;
        c.stroke();
      }
    }
    if ("!:".includes(symbol)) {
      const danger = hot(symbol, turn + 1);
      box(x - 0.49, y - 0.49, 0.98, 0.98, 0.1, danger ? "#b1224c" : "#43273d");
      for (let j = -1; j <= 1; j++) {
        if (!danger) c.setLineDash([0.078, 0.106]);
        line(
          danger ? "#ffd1d2" : "#ee6079",
          0.065,
          x - 0.42,
          y + j * 0.22,
          x + 0.42,
          y + j * 0.22,
        );
        c.setLineDash([]);
      }
      if (danger) glow(x, y, 0.8, "#ff35634a");
    }
  }
  for (const tr of s.tracks) {
    if (trail) {
      for (let j = turn + 1; j < tr.length; j++) {
        const tile = tr[j];
        oval(
          (tile % 9) + 0.5,
          Math.floor(tile / 9) + 0.5,
          0.061,
          0.061,
          "#87f6ef99",
        );
      }
    }
    const [x, y, face, walk] = position(tr, turn, u);
    c.save();
    c.globalAlpha = 0.76;
    cat(c, x, y, 0.407, t, true, face, walk);
    c.restore();
  }
  const [x, y, f, walk] = position(s.path, turn, u);
  glow(x, y, 0.93, "#ffc65863");
  oval(x, y + 0.2, 0.446, 0.23, null, gold, 0.039);
  cat(c, x, y - 0.015, 0.505, t, false, f, walk);
}
