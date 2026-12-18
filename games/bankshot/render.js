import { random } from "../shared/art.js";

const TAU = 2 * Math.PI;
function disk(c, x, y, r, fill, stroke, width = 1) {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
function box(c, x, y, w, h, r, fill, stroke, width = 1) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
function paint(g, ...tones) {
  tones.forEach((v, i) => g.addColorStop(i / (tones.length - 1), v));
  return g;
}
function metal(c, y, r, ...tones) {
  return paint(c.createLinearGradient(0, y - r, 0, y + r), ...tones);
}
function poly(c, fill, ...points) {
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
function shadow(c, x, y, r) {
  disk(
    c,
    x + 1,
    y + 4,
    r + 7,
    paint(
      c.createRadialGradient(x, y + 4, r * 0.4, x + 1, y + 4, r + 7),
      "#020c17b0",
      "#01122580",
      "#02142700",
    ),
  );
}
const ivory = "#fff5cf",
  yellow = "#ffcf4a",
  ink = "#10232c";
function steel(c, r) {
  return metal(c, 0, r, "#f9ffff", "#788e8f", "#e5ebdd", "#728c93", "#314956");
}
export function felt(level) {
  const bg = document.createElement("canvas");
  bg.width = 1000;
  bg.height = 1350;
  const c = bg.getContext("2d");
  c.scale(2.5, 2.5);
  const [a, b] = [
    ["#117675", "#013739"],
    ["#276388", "#122747"],
    ["#63518d", "#2a1d44"],
    ["#32835b", "#073a39"],
    ["#98465a", "#421936"],
  ][level - 1];
  box(c, 0, 0, 400, 540, 31, "#06171d");
  box(
    c,
    1,
    1,
    398,
    535,
    30,
    metal(c, 220, 330, "#ff9662", "#d44722", "#912e21", "#f5632f"),
    "#faab63",
    1,
  );
  box(c, 5, 5, 390, 527, 27, null, "#601b19", 1.5);
  box(c, 8, 8, 384, 521, 23, "#162632", "#e78938", 2);
  box(c, 12, 12, 376, 515, 20, steel(c, 120), "#09141b", 2);
  box(c, 17, 17, 366, 506, 13, "#071a23");
  const light = paint(c.createRadialGradient(180, 268, 0, 200, 255, 308), a, b);
  box(c, 20, 20, 360, 500, 9, light, "#e9ffff7d");
  const rng = random(1337);
  for (let i = 0; i < 26000; i++) {
    c.fillStyle = i % 2 ? "#ffffff0a" : "#00101b15";
    c.fillRect(
      21 + rng() * 357,
      21 + rng() * 497,
      0.5 + rng(),
      0.45 + rng() * 0.5,
    );
  }
  c.save();
  c.globalAlpha = 0.16;
  box(c, 36, 36, 328, 468, 18, null, ivory, 1);
  c.fillStyle = ivory;
  c.fillRect(36, 269, 328, 1);
  for (const r of [84, 76]) disk(c, 200, 270, r, null, ivory, 1);
  for (const y of [36, 504]) {
    c.beginPath();
    c.arc(200, y, 67, y === 36 ? 0 : Math.PI, y === 36 ? Math.PI : TAU);
    c.lineWidth = 1;
    c.strokeStyle = ivory;
    c.stroke();
  }
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 6; j++) {
      const x = 80 + 80 * i,
        y = 70 + 80 * j;
      c.fillRect(x - 2, y, 5, 0.8);
      c.fillRect(x, y - 2, 0.8, 5);
    }
  c.translate(200, 270);
  c.rotate(-0.23);
  poly(c, ivory, 11, -53, -34, 6, -3, 6, -17, 52, 35, -7, 5, -7);
  for (let i = 0; i < 3; i++)
    for (let f of [-1, 1]) c.fillRect(48 * f - 9, -7 + i * 7, 18, 3);
  c.restore();
  for (const side of [0, 1, 2, 3]) {
    const length = side % 2 ? 540 : 400;
    c.save();
    c.translate([0, 400, 400, 0][side], [0, 0, 540, 540][side]);
    c.rotate((side * Math.PI) / 2);
    for (let i = 0; i < 7; i++) {
      const x = length / 2 + ((i - 3) * (length - 80)) / 8;
      poly(c, "#f3f1c7", x - 2.5, 14, x, 11.75, x + 2.5, 14, x, 16.25);
    }
    for (let i = 0; i < 6; i++) {
      const x = length / 2 + (i - 3) * 8;
      poly(c, ivory, x, 2, x + 4, 2, x + 1, 7, x - 3, 7);
    }
    c.restore();
  }
  for (const x of [18, 382])
    for (const y of [18, 522]) {
      disk(c, x, y, 13, "#41231e", "#ff9659");
      disk(
        c,
        x,
        y,
        10,
        metal(c, y, 10, "#fff4b5", "#cc782c", "#fdb740"),
        "#391b1e",
        1,
      );
      disk(c, x, y, 4, "#683324", "#ffcf85", 1);
      c.fillStyle = "#2a2224";
      c.fillRect(x - 3, y - 0.6, 6, 1.2);
    }
  return bg;
}
export function pin(c, p) {
  c.save();
  c.translate(p.x, p.y);
  shadow(c, 0, 0, 22);
  disk(c, 0, 2, 21, "#101c24", "#172736", 1);
  disk(c, 0, 0, 20, steel(c, 20));
  disk(c, 0, 0, 17, "#6f431d", "#41352a", 1.5);
  disk(c, 0, -1, 15, metal(c, 0, 16, "#ffffb1", "#ffc342", "#ff791d"));
  disk(c, 0, -1, 12, null, "#9f5427", 1);
  for (let i = 0; i < 3; i++) {
    poly(c, "#7e391f", -5, -3, 0, -10, 5, -3, 0, -5);
    c.rotate(TAU / 3);
  }
  c.restore();
}
export function orb(c, p, turn = 0) {
  const { x, y, r } = p;
  shadow(c, x, y, r);
  disk(
    c,
    x,
    y,
    r,
    paint(
      c.createRadialGradient(x - 5, y - 7, 2, x, y, r + 1),
      "#ffffff",
      "#fffbde",
      "#e8daac",
      "#789697",
    ),
    "#18323b",
  );
  c.save();
  c.translate(x, y);
  c.rotate(turn);
  disk(c, 0, 0, 7.5, "#162c38");
  poly(c, yellow, 2, -6, -4, 1, -1, 1, -2, 6, 4, -1, 1, -1);
  c.restore();
  disk(c, x - r * 0.35, y - r * 0.55, 2, "#ffffffdf");
}
const colors = {
  laser: ["#ffab79", "#ff563d", "#a3242b"],
  sniper: ["#9cdeff", "#378fee", "#183982"],
  mine: ["#ffbbff", "#c865ef", "#762f89"],
  king: ["#fff09b", "#ffad23", "#a54127"],
};
export function bot(c, p, time, flash = false) {
  const { x, y, type, r, hp } = p;
  const [light, mid, dark] = colors[type];
  shadow(c, x, y, r + 2);
  c.save();
  c.translate(x, y);
  c.scale(r / 20, r / 20);
  if (type === "mine") {
    c.save();
    c.rotate(time * 0.44);
    for (let i = 0; i < 10; i++) {
      poly(c, "#e596fe", -5, -15, 0, -24, 5, -15);
      c.rotate(TAU / 10);
    }
    c.restore();
  }
  disk(c, 0, 2, 20, "#0e1924", "#081824", 1.6);
  disk(c, 0, 0, 20, metal(c, 0, 20, light, mid, dark), "#182432", 1.3);
  disk(c, 0, -1, 17, null, "#fff9c888", 0.85);
  for (let i of [-1, 1]) {
    box(c, 17 * i - 3, -5, 6, 10, 2, dark, ink);
    box(c, 17 * i - 2, -4, 4, 4, 1.5, light);
  }
  box(c, -15, -9, 30, 18, 8, "#181c2a", dark, 1.3);
  box(c, -12, -7, 24, 6, 3, "#ffffff15");
  const blink = Math.sin(time * 2.2 + p.id * 4) > 0.995;
  if (type === "sniper") {
    disk(c, 0, 0, 6, mid);
    disk(c, 0, 0, 3.5, "#c9ffff");
    disk(c, 1, -1, 2, "white");
  } else
    for (const side of [-1, 1]) {
      c.save();
      c.translate(6 * side, 0);
      c.rotate(-side * 0.32);
      box(c, -3, blink ? 0 : -3, 6, blink ? 1 : 7, 2, light);
      if (!blink) box(c, -1.65, -2, 3.3, 5, 1, ivory);
      c.restore();
    }
  if (type === "king") {
    poly(
      c,
      "#a54f15",
      -15,
      -24,
      -6,
      -19,
      0,
      -29,
      6,
      -19,
      15,
      -24,
      12,
      -11,
      -12,
      -11,
    );
    poly(
      c,
      yellow,
      -14,
      -26,
      -6,
      -21,
      0,
      -30,
      6,
      -21,
      14,
      -26,
      11,
      -14,
      -11,
      -14,
    );
    disk(c, 0, -19, 2.5, "#e73c27");
  }
  if (flash) disk(c, 0, 0, 20, "#fff8dbbc");
  c.restore();
  const size = type === "king" ? 4 : 6;
  const width = p.max * size;
  box(c, x - width / 2 - 2, y + r + 4, width + 4, 6, 3, "#09141dde");
  for (let i = 0; i < hp; i++)
    box(c, x - width / 2 + i * size, y + r + 5.5, size - 1, 3, 1, ivory);
}
export function star(c, p, t) {
  c.save();
  c.translate(p.x, p.y);
  c.rotate(Math.sin(t * 2) * 0.16);
  c.shadowColor = "#ffb921";
  c.shadowBlur = 17;
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i * TAU) / 10 - Math.PI / 2,
      r = (i % 2 ? 7 : 14) + Math.sin(t * 4) * 0.75;
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath();
  c.fillStyle = yellow;
  c.fill();
  c.lineWidth = 1.8;
  c.strokeStyle = "#fff4a3";
  c.stroke();
  c.restore();
}
function warning(c, p, loud) {
  const color = loud ? "#ff9474" : "#ff7865b0";
  const fill = loud ? "#ff564aaa" : "#ff625027";
  if (p.type === "mine" || p.type === "sniper") {
    const { x, y } = p.type === "mine" ? p : p.target;
    disk(c, x, y, p.type === "mine" ? 91 : 72, fill, color, loud ? 4 : 1);
    if (p.type === "sniper") {
      disk(c, x, y, 19, null, color, 1);
      c.fillStyle = color;
      c.fillRect(x - 0.6, y - 25, 1.2, 50);
      c.fillRect(x - 25, y - 0.6, 50, 1.2);
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(x, y);
      c.strokeStyle = color;
      c.stroke();
    }
  } else {
    if (p.vertical || p.type === "king")
      box(c, p.x - 28, 18, 56, 505, 0, fill, color);
    if (!p.vertical || p.type === "king")
      box(c, 18, p.y - 28, 365, 56, 0, fill, color);
  }
}
function trace(c, p, t) {
  const color = p.hurt ? "#ff8c7a" : p.won ? "#ffe069" : "#adfff2";
  c.beginPath();
  for (const { x, y } of p.path) c.lineTo(x, y);
  c.lineCap = "round";
  c.strokeStyle = "#092d3999";
  c.lineWidth = 3;
  c.stroke();
  c.strokeStyle = color;
  c.lineWidth = 2.4;
  c.setLineDash([2, 9]);
  c.lineDashOffset = -t * 18;
  c.stroke();
  c.setLineDash([]);
  const { x, y } = p.final.player;
  disk(c, x, y, 14, color + "4a", color, 1.75);
  disk(c, x, y, 3, color);
}
export function render(c, bg, s, forecast, mode, fx, t, spin, trail) {
  const scale = c.canvas.width / 400;
  c.setTransform(scale, 0, 0, scale, 0, 0);
  c.clearRect(0, 0, 400, 540);
  c.drawImage(bg, 0, 0, 400, 540);
  c.save();
  c.beginPath();
  c.roundRect(20, 20, 360, 500, 10);
  c.clip();
  const aftermath = mode === "fire";
  if (mode === "aim" || aftermath) {
    if (!aftermath) c.setLineDash([4, 5]);
    for (const b of (forecast?.final ?? s).bots)
      if (b.hp) warning(c, b, aftermath);
    c.setLineDash([]);
  }
  if (forecast) trace(c, forecast, t);
  for (const p of s.pins) pin(c, p);
  for (const p of s.stars) star(c, p, t);
  for (const p of s.bots)
    if (p.hp) {
      bot(
        c,
        p,
        t,
        fx.some((f) => f.id === p.id && f.life > 0.8),
      );
      const future = forecast?.final.bots.find((b) => b.id === p.id);
      if (future && future.hp < p.hp)
        disk(c, p.x, p.y, p.r + 4, null, future.hp ? yellow : "#fffad5", 1.7);
    }
  trail.forEach((p, i) => disk(c, p.x, p.y, 1 + i * 0.75, "#fff2b333"));
  orb(c, s.player, spin);
  for (const f of fx) {
    c.save();
    c.globalAlpha = Math.min(1, f.life * 2);
    if (f.kind === "arc") {
      c.beginPath();
      c.moveTo(f.x, f.y);
      for (let i = 1; i <= 8; i++)
        c.lineTo(
          f.x + ((f.tx - f.x) * i) / 8,
          f.y + ((f.ty - f.y) * i) / 8 + (i % 2 ? 8 : -4),
        );
      c.lineWidth = 4;
      c.strokeStyle = "#abffff";
      c.stroke();
    } else if (f.kind === "blast")
      disk(c, f.x, f.y, 115 * (1 - f.life), "#f9915133", "#ffcc6e", 3);
    else if (f.kind === "text") {
      c.fillStyle = ivory;
      c.font = "900 16px Arial";
      c.textAlign = "center";
      c.strokeStyle = "#162630";
      c.lineWidth = 4;
      c.strokeText(f.text, f.x, f.y - 32 * (1 - f.life));
      c.fillText(f.text, f.x, f.y - 32 * (1 - f.life));
    } else disk(c, f.x, f.y, f.life * f.r, f.color);
    c.restore();
  }
  c.restore();
}
