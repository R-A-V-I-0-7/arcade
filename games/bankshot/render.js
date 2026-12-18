import {
  camera,
  drawCourt,
  skyline,
  gradient,
  glow,
  line,
  oval,
  rect,
  poly,
  stroke,
  cream,
  ink,
  gold,
  mint,
  tau,
} from "./court.js";
import { defender, ball } from "./players.js";
import { pose, clamp, swipeLength } from "./run.js?v=hoops1";
import { glass, hoop, rim, radius } from "./physics.js?v=hoops1";
function glassBoard(c, p) {
  const board = (x, y, w, h, z = glass) => [
    p(x, y, z),
    p(x + w, y, z),
    p(x + w, y + h, z),
    p(x, y + h, z),
    p(x, y, z),
  ];
  const unit = p(0, hoop, 0).k;
  const frame = board(-0.915, 2.9, 1.83, 1.23);
  for (let side of [-1, 1]) {
    line(
      c,
      ink,
      unit * 0.08,
      p(0, 0.1, -2),
      p(0, 3.47, -2),
      p(side * 0.65, 3.75, glass),
    );
    line(
      c,
      "#525477",
      unit * 0.033,
      p(0.03, 0.1, -2),
      p(0.03, 3.47, -2),
      p(side * 0.65, 3.75, glass),
    );
  }
  poly(c, "#151731", ...board(-0.19, 0, 0.38, 1.88, -1.98));
  poly(c, "#30385b", ...board(-0.14, 0, 0.29, 1.84, -1.97));
  poly(c, "#334561af", ...frame);
  poly(
    c,
    "#faf7ff25",
    p(-0.91, 3.89, glass),
    p(-0.67, 4.1, glass),
    p(-0.18, 4.1, glass),
    p(-0.91, 3.42, glass),
  );
  line(c, "#15182e", unit * 0.097, ...frame);
  line(c, cream, unit * 0.041, ...frame);
  line(c, cream, unit * 0.039, ...board(-0.295, 3.07, 0.59, 0.45));
  for (const side of [-1, 1])
    for (const y of [3, 4.03]) {
      const b = p(side * 0.82, y, glass);
      oval(c, b.x, b.y, unit * 0.018, unit * 0.018, "#cacccc");
    }
  line(c, "#dd4825", unit * 0.046, p(0, hoop, glass), p(0, hoop, -rim));
}
function basket(c, p, b, time) {
  const swish = b?.made ? clamp((b.time - b.scoredAt) / 0.65, 0, 1) : 0;
  const drag = Math.sin(swish * Math.PI) * 0.145;
  const net = (a, u) => {
    const r = rim - 0.11 * u + 0.042 * drag;
    return p(
      Math.cos(a) * r + drag * Math.sin(time * 16) * u,
      hoop - (0.4 + drag) * u,
      Math.sin(a) * r + 0.055 * u,
    );
  };
  const k = p(0, hoop, 0).k;
  for (let i = 0; i < 12; i++)
    for (const d of [-1, 1]) {
      const pts = [];
      for (let j = 0; j <= 4; j++)
        pts.push(net((tau * (i + (d * j) / 2)) / 12, j / 4));
      line(c, "#f3f8ffdb", Math.max(0.88, k * 0.011), ...pts);
    }
  for (let j of [1, 4]) {
    const pts = [];
    for (let i = 0; i <= 16; i++) pts.push(net((tau * i) / 16, j / 4));
    line(c, "#f6faffbb", k * 0.012, ...pts);
  }
  function ring(start, end) {
    const pts = [];
    for (let i = 0; i <= 22; i++)
      pts.push(net(start + ((end - start) * i) / 22, 0));
    line(c, "#721e25", k * 0.055, ...pts);
    line(c, "#ff5426", k * 0.036, ...pts);
  }
  ring(Math.PI, tau);
  return () => ring(0, Math.PI);
}
function powerBar(c, w, h, power) {
  const height = swipeLength(w, h),
    bottom = h * 0.79,
    x = w * 0.5 + Math.min(w * 0.38, h * 0.36),
    width = 14;
  c.save();
  c.translate(x, bottom);
  c.beginPath();
  c.roundRect(-11, -height - 5, 22, height + 10, 10);
  c.fillStyle = "#10172de0";
  c.fill();
  c.strokeStyle = "#faf2de77";
  c.lineWidth = 1.2;
  c.stroke();
  const y = -power * height;
  rect(c, "#cdbefa88", -width / 2, y, width, -y);
  for (let [target, col, name] of [
    [0.625, mint, "SWISH"],
    [0.86, gold, "BANK"],
  ]) {
    const pos = -height * target;
    rect(c, col, -width / 2, pos - 0.038 * height, width, 0.076 * height);
    c.textAlign = "right";
    c.font = "900 12px Arial";
    c.lineWidth = 4;
    c.strokeStyle = ink;
    c.strokeText(name, -18, pos + 4);
    c.fillStyle = col;
    c.fillText(name, -18, pos + 4);
  }
  rect(c, cream, -16, y - 2, 32, 4);
  c.restore();
}
export function renderer(canvas) {
  const c = canvas.getContext("2d", { alpha: false });
  let w, h, d, sky, level, cached, cache, cacheKey;
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    d = Math.min(2, devicePixelRatio);
    canvas.width = Math.round(w * d);
    canvas.height = Math.round(h * d);
    c.setTransform(d, 0, 0, d, 0, 0);
    cacheKey = "";
  }
  function draw(s, b, run, aiming, time, fx = []) {
    if (level !== s.level) {
      level = s.level;
      sky = skyline(level);
      cacheKey = "";
    }
    const cam = camera(s, w, h, b);
    const { project: p } = cam;
    c.lineCap = "round";
    c.lineJoin = "round";
    const key = s.x + ":" + s.z;
    if (!b && level !== 2) {
      if (cacheKey !== key) {
        cached ??= document.createElement("canvas");
        cached.width = canvas.width;
        cached.height = canvas.height;
        cache = cached.getContext("2d");
        cache.scale(d, d);
        cache.lineJoin = cache.lineCap = "round";
        drawCourt(cache, cam, sky, level, time);
        glassBoard(cache, p);
        cacheKey = key;
      }
      c.drawImage(cached, 0, 0, w, h);
    } else {
      drawCourt(c, cam, sky, level, time);
      glassBoard(c, p);
    }
    const front = basket(c, p, b, time);
    const target = p(0, hoop, 0);
    if (!b || b.z > 0.05) front();
    for (const guard of [...s.guards].reverse())
      defender(c, cam, pose(s, guard), s.age);
    const homeY = h * 0.79 + Math.sin(time * 3) * 3 - aiming.power * h * 0.058;
    const homeR = Math.min(h * 0.085, w * 0.144);
    if (b) {
      for (const [i, v] of b.trail.entries()) {
        const point = p(v.x, v.y, v.z);
        if (point.depth < 0.8) continue;
        const r = (point.k * radius * (i + 1)) / 25;
        oval(
          c,
          point.x,
          point.y,
          r,
          r,
          b.rainbow ? "#66ecff55" : run.chain >= 2 ? "#ffb33477" : "#fff6b82b",
        );
      }
      const pt = p(b.x, b.y, b.z);
      const blend = clamp(b.time / 0.15, 0, 1);
      const x = w / 2 + (pt.x - w / 2) * blend,
        y = homeY + (pt.y - homeY) * blend;
      const sh = p(b.x, 0.02, b.z);
      if (sh.depth > 1)
        oval(c, sh.x, sh.y, sh.k * 0.15, sh.k * 0.038, "#111d3966");
      if (pt.depth > 0.55)
        ball(
          c,
          x,
          y,
          homeR * (1 - blend) + pt.k * radius * blend,
          -0.4 + b.spin,
          run.chain >= 2 || b.rainbow,
        );
      if (b.z <= 0.05) front();
    } else {
      const aim = p(aiming.side + s.wind * (run.rainbow ? 1.32 : 1), hoop, 0);
      const ok = Math.abs(aim.x - target.x) < target.k * 0.09;
      const col = ok ? mint : "#ff8469";
      if (aiming.active || s.wind || aiming.side) {
        const r = Math.max(12, target.k * 0.105);
        oval(c, target.x, target.y, r, r, "#13273a48", "#fffae8dd", 1.4);
        oval(c, aim.x, aim.y, 5, 5, col, ink, 1.7);
      }
      if (run.rainbow) {
        glow(c, w * 0.5, homeY, homeR * 1.82, "#77ffffaa");
        oval(c, w * 0.5, homeY, homeR + 6, homeR + 6, null, mint, 2);
      }
      if (aiming.active || !run.taken) {
        c.save();
        c.globalAlpha = aiming.active ? 1 : 0.79;
        powerBar(c, w, h, aiming.active ? aiming.power : 0);
        c.restore();
      }
      ball(
        c,
        w * 0.5,
        homeY,
        homeR,
        -0.32 + Math.sin(time * 1.65) * 0.05,
        run.chain >= 2,
      );
    }
    for (const f of fx) {
      c.save();
      c.translate(target.x + f.x, target.y + f.y);
      c.rotate(f.life * 6);
      c.globalAlpha = clamp(f.life * 3, 0, 1);
      rect(c, f.color, -2, -5, 4, 10);
      c.restore();
    }
    if (s.flash)
      rect(
        c,
        "#ff6235" +
          Math.floor(99 * s.flash)
            .toString(16)
            .padStart(2, "0"),
        0,
        0,
        w,
        h,
      );
    rect(
      c,
      gradient(c, 0, h * 0.25, "#090d29bd", "#0e133500"),
      0,
      0,
      w,
      h * 0.25,
    );
    rect(
      c,
      gradient(c, h * 0.82, h * 0.18, "#10132700", "#080e29bb"),
      0,
      h * 0.82,
      w,
      h * 0.18,
    );
  }
  resize();
  return { draw, resize };
}
export function drawHoop(c, p) {
  glassBoard(c, p);
  basket(c, p, null, 0)();
}
