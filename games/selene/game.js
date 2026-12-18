import { art, random } from "../shared/art.js";
export const label = "Lunar approach",
  title = "SELENE",
  action = "Begin descent",
  success = "Touchdown",
  fail = "Hard landing";
export const info =
  "Land on the green beacon. Hold ↑ or Thrust to brake. Use ← / → to steer. Dots predict drift without thrust. Touch down below 3 m/s vertically and 2 m/s sideways.";
export function start(level) {
  return {
    level,
    x: [0, 22, 76, 14][level],
    pad: [0, 55, 32, 76][level],
    vx: level === 2 ? -3 : 3,
    down: 1,
    y: 48,
    fuel: 10 - level * 0.6,
    flame: false,
    jet: 0,
    width: 13 - level * 2,
    age: 0,
  };
}
export function step(s, steer, burn, dt) {
  s.age += dt;
  let power = (burn ? 1 : 0) + Math.abs(steer) * 0.21;
  let fraction = power ? Math.min(1, s.fuel / (power * dt)) : 0;
  s.flame = burn && fraction > 0;
  s.jet = steer * fraction;
  s.fuel = Math.max(0, s.fuel - power * fraction * dt);
  s.vx += s.jet * 2.8 * dt;
  s.down += (1.62 - (burn ? 4.6 * fraction : 0)) * dt;
  s.y -= s.down * dt;
  s.x += s.vx * dt;
  if (s.x < 2 || s.x > 98 || s.y > 65)
    return {
      win: false,
      reason:
        "You left the landing zone. Use short pulses to keep the module in view.",
    };
  if (s.y <= 0) {
    s.y = 0;
    s.flame = false;
    s.jet = 0;
    const dx = Math.abs(s.x - s.pad);
    if (dx > s.width)
      return {
        win: false,
        reason:
          "Off target by " +
          (dx - s.width).toFixed(1) +
          " m. Line up with the illuminated pad before braking.",
      };
    if (s.down >= 3 || Math.abs(s.vx) >= 2)
      return {
        win: false,
        reason:
          "Impact at " +
          s.down.toFixed(1) +
          " m/s down and " +
          Math.abs(s.vx).toFixed(1) +
          " m/s sideways. " +
          (s.down >= 3
            ? "Fire the main engine earlier."
            : "Counter your drift before landing."),
      };
    const points = Math.round(
      (s.width - dx) * 40 + s.fuel * 100 + 100 * (3 - s.down),
    );
    return {
      win: true,
      points,
      reason:
        points +
        " points · " +
        s.fuel.toFixed(1) +
        " s of fuel left. Touchdown at " +
        s.down.toFixed(1) +
        " m/s.",
    };
  }
}
export const hud = (s) =>
  "ALT " +
  s.y.toFixed(1) +
  " m   ·   FUEL " +
  s.fuel.toFixed(1) +
  " s\n" +
  (s.vx >= 0 ? "→" : "←") +
  " " +
  Math.abs(s.vx).toFixed(1) +
  " m/s     " +
  (s.down >= 0 ? "↓" : "↑") +
  " " +
  Math.abs(s.down).toFixed(1) +
  " m/s";
let background;
function surface(w, h) {
  let canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d"),
    { poly, sky, glow, oval, line, grad } = art(c),
    rnd = random(713);
  c.fillStyle = sky(h, "#020618", "#101637", "#514266", "#ac7480");
  c.fillRect(0, 0, w, h);
  glow(w * 0.8, h * 0.56, w * 0.7, "#ed766237", "#912aac11", "#00000000");
  for (let i = 0; i < w * 1.4; i++) {
    let x = rnd() * w,
      y = rnd() * h * 0.74;
    oval(i % 3 ? "#eeffffad" : "#8ebaffad", x, y, 0.2 + rnd() * 0.95);
    if (i % 42 === 0) glow(x, y, 6, "#daedffbb", "#80cdff00");
  }
  let X = w * 0.72,
    Y = h * 0.31,
    R = Math.min(w * 0.193, h * 0.205);
  glow(X, Y, R * 1.37, "#8cefff", "#2197ffbb", "#058aff00");
  c.save();
  c.translate(X, Y);
  c.rotate(-0.32);
  oval("#86e8ff", 0, 0, R);
  c.clip();
  let sea = grad(c.createLinearGradient(-R, 0, R, 0), [
    "#66e0fd",
    "#246fb4",
    "#15416f",
    "#070d26",
  ]);
  c.fillStyle = sea;
  c.fillRect(-R, -R, 2 * R, 2 * R);
  for (let i = 0; i < 18000; i++) {
    let x = rnd() * 2 - 1,
      y = rnd() * 2 - 1,
      z = Math.sqrt(1 - x * x - y * y);
    if (!z) continue;
    let n =
      Math.sin(x * 12 + 4 * Math.sin(y * 6)) +
      Math.cos(14 * y + z * 6) +
      0.7 * Math.sin(y * 29 - x * 18) +
      0.45 * rnd();
    if (n > 0.78) oval("#58a99e90", x * R, y * R, R * 0.023 * z, R * 0.013);
    if (
      Math.sin(
        y * 27 + Math.sin(x * 7) * 1.6 + Math.cos(z * 15) + rnd() * 1.1,
      ) +
        0.55 * Math.sin(x * 13 - y * 8) >
      0.85
    )
      oval("#e6ffffbb", x * R, y * R, R * 0.044 * z, R * 0.009);
  }
  glow(R * 0.56, R * 0.16, R * 1.55, "#070b21", "#070b21fb", "#07193c00");
  c.strokeStyle = "#90e5ff99";
  c.lineWidth = R * 0.036;
  c.stroke();
  c.restore();
  for (let j = 0; j < 4; j++) {
    let ridge = [];
    for (let i = -1; i <= 100; i++) {
      let x = (i * w) / 99,
        y =
          h *
          (0.56 +
            j * 0.061 +
            0.05 * Math.sin(i * 0.11 + j * 5) +
            0.016 * Math.sin(i * 0.45 + j) +
            0.021 * rnd());
      ridge.push(x, y);
    }
    poly(["#736689", "#504d74", "#313453", "#1c2641"][j], 0, h, ...ridge, w, h);
    for (let i = 0; i < ridge.length - 2; i += 2)
      poly(
        "#ffdae22e",
        ridge[i],
        ridge[i + 1],
        ridge[i + 2],
        ridge[i + 3],
        ridge[i] - rnd() * 45,
        ridge[i + 1] + rnd() * 42,
      );
  }
  const ground = h * 0.78;
  c.fillStyle = grad(c.createLinearGradient(0, ground, 0, h), [
    "#9995ac",
    "#4c506b",
    "#141d33",
  ]);
  c.fillRect(0, ground, w, h - ground);
  for (let i = 0; i < 950; i++) {
    let x = rnd() * w,
      k = rnd(),
      y = ground + h * k * 0.22,
      r = (0.1 + k) * rnd() * 8;
    oval("#10193380", x, y, r * 2, r * 0.35);
    oval("#f6e5d86b", x + r, y - r * 0.31, r * 0.8, r * 0.23);
  }
  return canvas;
}
function lander(c, x, y, scale, t, s) {
  const { line, poly, oval, glow } = art(c);
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.rotate(0.09 * s.jet);
  if (s.flame) {
    glow(0, 7, 40, "#fceea0", "#fc6a2577", "#fc6a2500");
    poly("#ff9535", -6, -8, 0, 27 + 6 * Math.sin(t * 49), 6, -8);
    poly("#fffcc6", -4, -8, 0, 12 + 3 * Math.sin(t * 58), 4, -8);
  }
  if (s.jet)
    poly("#8dfff8", -s.jet * 16, -24, -s.jet * 38, -21, -s.jet * 16, -19);
  for (let k of [-1, 1]) {
    line("#bdcfe1", 2, k * 7, -21, k * 22, 0, k * 8, -12);
    line("#ffbd61", 3, k * 16, 0, k * 28, 0);
    poly("#d08836", k * 9, -32, k * 18, -26, k * 18, -16, k * 8, -12);
    line("#fdf2b9", 1, k * 14, -28, k * 14, -16);
  }
  poly("#5e6984", -8, -8, -4, -18, 4, -18, 8, -8);
  poly("#eff6f5", -12, -15, -12, -32, -6, -41, 7, -41, 12, -32, 12, -15);
  poly("#8398b3", 5, -41, 12, -32, 12, -15, 4, -15);
  poly("#102136", -10, -30, -5, -37, 6, -37, 9, -30);
  line("#51edff", 2, -7, -32, 4, -32);
  line("#ec8e36", 5, -12, -20, 12, -20);
  line("#cddcef", 1, 0, -41, 0, -50);
  oval("#ff674e", 0, -50, 2);
  c.restore();
}
export function draw(c, w, h, s, t, intro) {
  if (!background || background.width !== w || background.height !== h)
    background = surface(w, h);
  c.drawImage(background, 0, 0);
  let ground = h * 0.78,
    scale = Math.min(1.55, w / 490, h / 560),
    x = (w * s.x) / 100,
    y = ground - (h * 0.53 * s.y) / 65,
    pad = (s.pad * w) / 100,
    half = (s.width * w) / 100;
  if (intro) {
    x = w * 0.34;
    y = h * 0.43 + Math.sin(t) * 4;
    scale *= 1.6;
    pad = w * 0.8;
    half = w * 0.08;
  }
  const { line, poly, oval, glow } = art(c);
  if (!intro) {
    let future = 0;
    while (future < 3 && s.y - s.down * future - 0.81 * future * future > 0) {
      const X = ((s.x + s.vx * future) * w) / 100,
        Y =
          ground -
          (h * 0.53 * (s.y - s.down * future - 0.81 * future * future)) / 65;
      if (future > 0.4) oval("#d3f9ff90", X, Y, 1.7);
      future += 0.18;
    }
  }
  for (let k of [-1, 1]) {
    let edge = pad + k * half;
    line("#bcd6d9", 2, edge, ground, edge, ground - 19);
    glow(edge, ground - 20, 17, "#84ffe1", "#17ffc900");
    oval("#b4ffdf", edge, ground - 20, 3);
  }
  line("#0c1b2e", 10, pad - half, ground + 4, pad + half, ground + 4);
  line("#6fffd0", 3, pad - half, ground, pad + half, ground);
  oval("#07112c99", x, ground + 6, scale * (24 + s.y * 0.23), 4);
  if (!intro) {
    c.textAlign = "center";
    c.font = "bold 12px monospace";
    c.fillStyle = "#baffdf";
    c.fillText("PAD 0" + s.level, pad, ground - 12);
    let distance = s.x - s.pad;
    let brake = s.down > 0 ? (s.down * s.down) / 5.96 : 0;
    const alert = s.y < brake + 6 && s.down >= 3;
    c.fillStyle = alert ? "#ffcc66" : "#ffffff";
    c.fillText(
      alert
        ? "BRAKE"
        : Math.abs(distance) < s.width
          ? "ON TARGET"
          : (distance < 0 ? "→ " : "← ") + Math.abs(distance).toFixed(0) + " m",
      Math.min(w - 43, Math.max(43, x)),
      y - 55 * scale - 10,
    );
  }
  if (s.flame && s.y < 14)
    for (let i = 0; i < 50; i++) {
      let f = (i * 0.37 + t * 1.8) % 1;
      oval(
        "#f0e4ff55",
        x + (i % 2 ? 1 : -1) * f * 78,
        ground - Math.sin(f * 3) * i * 0.36,
        1 + f * 2,
      );
    }
  lander(c, x, y, scale, t, intro ? { ...s, flame: true } : s);
}
