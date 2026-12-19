import { art, random } from "../shared/art.js";
export const label = "Alpine slalom",
  title = "POWDER",
  action = "Start run",
  success = "Run complete",
  fail = "Run over";
export const info =
  "Carve between the red flags with ← / → or the touch controls. Release early to let your skis drift. Three missed gates end your run.";
export function start(level) {
  const rnd = random(level * 971);
  const gates = Array.from({ length: 10 + level * 2 }, (_, i) => ({
    z: 34 + i * (29 - level),
    x: i === 0 ? 0 : Math.sin(i * 1.63 + level) * 3.1 + (rnd() - 0.5) * 1.7,
  }));
  return initialState(level, gates);
}
function initialState(level, gates) {
  return {
    level,
    gates,
    index: 0,
    x: 0,
    v: 0,
    z: 0,
    speed: 10 + level,
    missed: 0,
    combo: 0,
    score: 0,
    wide: 2.65 - 0.29 * level,
    flash: 0,
    trail: [],
  };
}
export const speedInterval = 12;
export const infiniteInfo = `Carve between the flags. Speed rises every ${speedInterval} seconds. Three misses end the run.`;

// A short queue keeps the next gate visible even during long descents.
function nextGate(s) {
  const last = s.gates.at(-1);
  const roll = s.random();
  // Alternate slaloms and sweeping turns. Leave time to change direction
  // at higher speeds, even when the turn reverses across the slope.
  const sign = Math.sign(last.x) || 1;
  const target =
    roll < 0.7 ? -sign * (1.8 + s.random() * 2.2) : (s.random() - 0.5) * 8;
  const dx = Math.max(-4.9, Math.min(4.9, target - last.x));
  const gap = Math.max(
    26 + 5 * s.random(),
    s.speed * (0.84 + 0.045 * Math.abs(dx)),
  );
  s.gates.push({ z: last.z + gap, x: last.x + dx });
}

export function startInfinite(
  seed = 1 + Math.floor(Math.random() * 2147483646),
) {
  const s = {
    ...initialState(1, [{ z: 34, x: 0 }]),
    infinite: true,
    age: 0,
    random: random(seed),
    speedUp: 0,
    wide: 2.05,
  };
  while (s.gates.length < 7) nextGate(s);
  return s;
}

function accelerate(s, dt) {
  const before = Math.floor(s.age / speedInterval);
  s.age += dt;
  const tier = Math.floor(s.age / speedInterval);
  s.speedUp = tier > before ? 1.6 : Math.max(0, s.speedUp - dt);
  // Ease into each new speed over two seconds. Gains taper but never stop.
  const phase = Math.min(1, (s.age % speedInterval) / 2);
  const progress = Math.max(0, tier - 1 + phase * phase * (3 - 2 * phase));
  s.speed = Math.min(16, 11 + s.age * 0.72) + 12 * Math.log1p(progress / 6);
}
const upcoming = (s) => s.gates[s.infinite ? 0 : s.index];

export function step(s, steer, burn, dt, tone = () => {}) {
  if (s.result) return s.result;
  if (s.infinite) accelerate(s, dt);
  else s.speed = Math.min(14 + s.level * 2, s.speed + dt * 0.72);
  s.v += (steer * 8 - s.v) * dt * 3.8;
  s.x = Math.max(-7, Math.min(7, s.x + s.v * dt));
  s.z += s.speed * dt;
  s.flash -= dt;
  if (!s.trail.length || s.z - s.trail.at(-1).z > 0.25)
    s.trail.push({ x: s.x, z: s.z });
  if (s.trail.length > 36) s.trail.shift();
  const gate = upcoming(s);
  if (s.z >= gate.z) {
    const delta = Math.abs(s.x - gate.x);
    if (delta <= s.wide) {
      s.combo++;
      s.score += 100 + 10 * s.combo + Math.round(50 * (1 - delta / s.wide));
      tone(530 + 30 * Math.min(s.combo, 18));
    } else {
      s.combo = 0;
      s.missed++;
      tone(138);
    }
    s.flash = s.infinite ? Math.min(0.55, 10 / s.speed) : 0.68;
    s.index++;
    if (s.infinite) {
      s.previousGate = s.gates.shift();
      nextGate(s);
      if (s.missed === 3) {
        s.result = {
          win: false,
          reason:
            Math.floor(s.z) +
            " m · " +
            (s.index - s.missed) +
            " gates cleared · " +
            s.score +
            " pts\nTop speed " +
            Math.round(s.speed * 3.6) +
            " km/h · Three misses",
        };
        return s.result;
      }
      return;
    }
    if (s.missed >= 3)
      return {
        win: false,
        reason:
          "Three missed gates. You passed " +
          (s.index - s.missed) +
          " gates. Aim for the next pair before you reach it.",
      };
    if (s.index === s.gates.length)
      return {
        win: true,
        points: s.score,
        reason:
          s.index -
          s.missed +
          " of " +
          s.index +
          " gates cleared · " +
          s.score +
          " points.",
      };
  }
}
export const hud = (s) =>
  s.infinite
    ? `∞  ${Math.floor(s.z)} M  ·  ${Math.round(s.speed * 3.6)} KM/H  ·  ${3 - s.missed} ♥`
    : "GATE " +
      (s.index + 1) +
      "/" +
      s.gates.length +
      "   ·   " +
      Math.round(s.speed * 3.6) +
      " KM/H   ·   " +
      (3 - s.missed) +
      " ♥  ·  " +
      s.score +
      " PT";
let mountain;
function peaks(w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d"),
    { poly, sky, oval, glow } = art(c),
    rnd = random(746);
  c.fillStyle = sky(h, "#1666ad", "#74c7eb", "#fbe4bf");
  c.fillRect(0, 0, w, h);
  glow(w * 0.66, h * 0.51, h * 0.47, "#fffbd5", "#ffefb478", "#ffffdd00");
  oval("#fffedf", w * 0.66, h * 0.51, h * 0.103);
  for (let i = 0; i < 60; i++)
    oval(
      "#ffffff24",
      w * rnd(),
      h * (0.29 + rnd() * 0.36),
      rnd() * w * 0.09,
      rnd() * 3,
    );
  for (let j = 0; j < 3; j++) {
    let gap = h * (0.5 + 0.12 * j);
    for (let x = -gap; x < w + gap; x += gap * 0.52) {
      let y =
          h * (0.27 + 0.19 * j + 0.29 * rnd()) +
          0.18 * h * Math.max(0, 1 - Math.abs(x - w * 0.5) / (0.2 * w)),
        base = h * 1.2,
        shade = ["#86a6cf", "#507cb0", "#375d8a"][j];
      let point = [x - gap, base],
        ridge = [];
      for (let i = -40; i <= 40; i++) {
        let f = i / 40,
          Y =
            y +
            (base - y) * Math.abs(f) +
            rnd() * h * 0.044 +
            h * 0.025 * Math.sin(f * 15);
        point.push(x + gap * f, Y);
        ridge.push([x + gap * f, Y]);
      }
      poly(shade, ...point, x + gap, base);
      for (let i = 0; i < 80; i++) {
        let [a, b] = ridge[i],
          [u, v] = ridge[i + 1],
          len = h * (0.02 + rnd() * (i < 40 ? 0.16 : 0.34));
        poly(
          i < 40 ? "#bfd9ec" : "#fff6ec",
          a,
          b,
          u,
          v,
          a + len * (rnd() - 0.8),
          b + len,
        );
      }
    }
  }
  return canvas;
}
function pine(c, x, y, h, i) {
  const { poly, oval } = art(c);
  c.save();
  c.translate(x, y);
  c.scale(h / 100, h / 100);
  poly("#487bb142", -7, 0, 6, -1, -44, 16, -60, 14);
  poly("#413c4c", -3, 0, 3, 0, 2, -42, -2, -42);
  for (let n = 0; n < 5; n++) {
    let b = -6 - n * 16,
      w = 25 - n * 3.6;
    poly(i % 2 ? "#114669" : "#145873", -w, b, 0, b - 32, w, b, 0, b + 4);
    poly(
      "#96c0d9",
      -w,
      b - 4,
      0,
      b - 33,
      w,
      b - 4,
      w * 0.4,
      b - 8,
      0,
      b - 4,
      -w * 0.55,
      b - 7,
    );
    poly(
      "#f7fdff",
      0,
      b - 33,
      w,
      b - 4,
      w * 0.55,
      b - 9,
      w * 0.24,
      b - 7,
      -3,
      b - 13,
    );
  }
  c.restore();
}
function skier(c, x, y, k, lean, t) {
  const { line, poly, oval } = art(c);
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  c.lineCap = "round";
  c.lineJoin = "round";
  oval("#3265a05c", -13, 3, 36, 7);
  for (let sign of [-1, 1]) {
    let xx = sign * 11;
    line("#17335c", 7, xx - lean * 7, 16, xx + lean * 6, -13);
    line("#ff6433", 3, xx - lean * 7, 16, xx + lean * 6, -13);
    line("#142c50", 10, xx, 0, xx + lean * 5, -15, sign * 6 + lean * 12, -28);
    line("#39587b", 4, xx + 2, -4, xx + lean * 5 + 2, -15);
  }
  c.translate(lean * 12, -26 + Math.sin(t * 10) * 1.1);
  c.rotate(lean * 0.32);
  for (let sign of [-1, 1]) {
    line("#3e5f85", 1.6, sign * 23, -8, sign * 32, 31);
    line("#ff781e", 10, sign * 9, -22, sign * 18, -14, sign * 22, -8);
    oval("#0f223d", sign * 22, -8, 5);
  }
  poly("#ff6a1b", -12, 1, -15, -24, -8, -30, 9, -30, 15, -24, 12, 1);
  poly("#ffd14e", -14, -22, -9, -30, 9, -30, 13, -22, 8, -7, -9, -8);
  line("#f7faf9", 4, -11, -7, 11, -7);
  oval("#122442", 0, -34, 11, 12);
  oval("#263e63", 0, -37, 10, 8);
  line("#76dcff", 3, -10, -36, 9, -36);
  oval("#edfaff", 4, -42, 4, 1.5);
  c.restore();
}
export function draw(c, w, h, s, t, intro) {
  const { poly, line, oval, sky } = art(c),
    compact = intro && w <= h ? Math.min(1, Math.max(0, (805 - h) / 225)) : 0,
    horizon = h * (0.34 - 0.093 * compact),
    focus = intro ? 0.55 - 0.165 * compact : 0.68;
  if (
    !mountain ||
    mountain.width !== Math.ceil(w + 120) ||
    mountain.height !== Math.ceil(horizon)
  )
    mountain = peaks(Math.ceil(w + 120), Math.ceil(horizon));
  c.drawImage(mountain, -60 - s.x * 3, 0);
  c.fillStyle = sky(h, "#d5edff", "#f5fcff", "#b1d2ef");
  c.fillRect(0, horizon, w, h);
  const f = Math.min(h * 0.42, w * 0.6),
    Y = (focus * h - horizon) * 9;
  const project = (x, z) => {
    let zc = z - s.z + 9;
    return [w / 2 + ((x - s.x) * f) / zc, horizon + Y / zc, f / zc];
  };
  for (let side of [-1, 1]) {
    let [x, y] = project(side * 8, s.z - 6);
    poly(
      "#afd1ed99",
      w / 2,
      horizon,
      x,
      y,
      side < 0 ? 0 : w,
      y,
      side < 0 ? 0 : w,
      horizon,
    );
  }
  for (let i = 0; i < 90; i++) {
    let a = (i * 0.4753 + t * 0.09) % 1;
    oval(
      "#ffffffb0",
      w * ((i * 0.183 + t * 0.018) % 1),
      a * h * 0.56,
      0.35 + (i % 4) * 0.31,
    );
  }
  for (let n = 0; n < 400; n++) {
    let z = ((n * 7.31 - (s.z % 80) + 80) % 80) - 6;
    let [x, y, k] = project(13 * Math.sin(n * 31.56), s.z + z);
    line(
      n % 2 ? "#93b8e344" : "#ffffff99",
      k * 0.03,
      x,
      y,
      x + (x - w / 2) * 0.018,
      y + (y - horizon) * 0.018,
    );
  }
  const items = [];
  for (let i = Math.max(-3, Math.floor(s.z / 3) - 3); i < s.z / 3 + 42; i++)
    for (let side of [-1, 1]) {
      let z = i * 3 + side * 0.68;
      if (z > s.z - 7)
        items.push({
          z,
          x: side * (9 + Math.abs(Math.sin(i * 3.71 + side)) * 8),
          tree: i + 6,
        });
    }
  if (s.previousGate?.z > s.z - 6) items.push(s.previousGate);
  for (let gate of s.gates)
    if (gate.z > s.z - 6 && gate.z < s.z + 125) items.push(gate);
  for (let obj of items.sort((a, b) => b.z - a.z)) {
    let [x, y, k] = project(obj.x, obj.z);
    if (obj.tree) {
      if (x > -3 * k && x < w + 3 * k)
        pine(c, x, y, k * (4 + (obj.tree % 6)), obj.tree);
      continue;
    }
    for (let side of [-1, 1]) {
      let X = x + side * s.wide * k,
        H = k * 2.65;
      line("#6489b658", k * 0.08, X, y, X - k * 1.6, y + k * 0.3);
      line("#b3203f", Math.max(1, k * 0.09), X, y, X, y - H);
      let end = X + side * k * 1.05;
      poly(
        "#f33246",
        X,
        y - H,
        end,
        y - H + 2 * Math.sin(t * 4),
        end,
        y - H * 0.64,
        X,
        y - H * 0.65,
      );
      line("#fff", k * 0.12, X, y - H * 0.82, end, y - H * 0.82);
    }
  }
  for (let side of [-1, 1]) {
    c.beginPath();
    for (const point of s.trail) {
      if (point.z < s.z - 6) continue;
      let [x, y, k] = project(point.x + side * 0.25, point.z);
      c.lineTo(x, y);
    }
    c.strokeStyle = "#719eca88";
    c.lineWidth = 3;
    c.stroke();
  }
  const scale = Math.min(w / 310, h / 490);
  if (intro)
    skier(c, w / 2, h * focus, scale, -0.36 + 0.16 * Math.sin(t * 2), t);
  else skier(c, w / 2, h * focus, scale, s.v / 8, t);
  for (let i = 0; i < 48; i++) {
    let p = (i * 0.731 + t * 2) % 1;
    oval(
      "#ffffffbb",
      w / 2 +
        scale * ((i % 2 ? 1 : -1) * (10 + p * (15 + (i % 21))) - s.v * p * 6),
      focus * h + scale * (p * p * 38 - p * (i % 24)),
      scale * (1 - p) * 2.7,
    );
  }
  if (!intro && !s.result && upcoming(s)) {
    let gate = upcoming(s),
      gap = gate.x - s.x;
    c.fillStyle = "#123255";
    c.textAlign = "center";
    c.font = "bold 16px system-ui";
    let text =
      s.flash > 0
        ? s.combo
          ? "×" + s.combo + "  CLEAN"
          : "MISSED"
        : Math.abs(gap) < s.wide
          ? "◆"
          : gap < 0
            ? "◀  LEFT"
            : "RIGHT  ▶";
    c.fillText(text, w / 2, h * 0.795);
    if (s.infinite) {
      const y = h * 0.795 + (h < 520 ? 18 : 22);
      c.font = "bold 12px system-ui";
      c.fillText(
        s.score + " PT  ·  " + (s.index - s.missed) + " GATES",
        w / 2,
        y,
      );
      if (s.speedUp > 0) {
        c.save();
        c.globalAlpha = Math.min(1, s.speedUp * 3);
        const top = h * 0.24;
        c.fillStyle = "#0c244de0";
        c.beginPath();
        c.roundRect(w / 2 - 67, top - 16, 134, 32, 16);
        c.fill();
        c.fillStyle = "#ffda63";
        c.font = "bold 15px system-ui";
        c.fillText("↑  SPEED UP", w / 2, top + 5);
        c.restore();
      }
    }
  }
}
