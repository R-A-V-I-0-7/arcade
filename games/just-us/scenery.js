import {
  relic,
  horizon,
  garden,
  marker,
  phaseStep,
  switches,
  obstacle,
} from "./theatre.js?v=grip";
import { draw } from "../shared/arc.js";
import {
  clamp,
  THREAD,
  hanging,
  widthOf,
  hazards,
  solid,
} from "./journey.js?v=grip";
import { characters, names } from "./players.js?v=lanterns";
import { friend, sparkle, heart } from "./travelers.js?v=lanterns";
const { sin, cos, PI, abs, min, max } = Math;
const honey = "#ffe395";
const load = (file) => {
  const img = new Image();
  img.src = new URL(file, import.meta.url);
  return img;
};
const cover = load("make-a-wish.webp"),
  island = load("island.webp");
const ready = (image) => image.complete && image.naturalWidth > 0;
function mist(c, w, h, t, theme) {
  const { oval, glow } = draw(c);
  for (let i = 0; i < 62; i++) {
    const x = w * ((i * 0.617 + 1 + 0.025 * sin(i + t * 0.28)) % 1);
    const y = h * ((i * 0.357 + 1 + 0.041 * cos(i + t * 0.32)) % 1);
    const r = ((1.24 + cos(i + t * 1.6)) * min(w, h)) / 650;
    if (i % 6 === 1) {
      c.save();
      c.translate(x, y);
      c.rotate(i + t * 0.6);
      oval(0, 0, 2.3 * r, r, theme === 1 ? "#75eab491" : "#ffafccb0");
      c.restore();
    } else {
      if (i % 4 === 0) glow(x, y, r * 6, "#ffb64b80");
      oval(x, y, r, r, "#fff0aca8");
    }
  }
}
export function scene(c, w, h, t) {
  c.fillStyle = "#121433";
  c.fillRect(0, 0, w, h);
  const wide = w > h * 1.14;
  if (ready(cover)) {
    const size = wide
      ? max(w * 0.8, h * 1.5)
      : max(w * 1.03, min(w * 1.91, h * 1.05));
    const x = wide ? w * 0.663 : w * 0.5,
      y = wide ? h * 0.5 : h * 0.401;
    c.drawImage(cover, x - size * 0.5, y - size / 3, size, (size * 2) / 3);
    const shade = wide
      ? c.createLinearGradient(0, 0, w, 0)
      : c.createLinearGradient(0, 0, 0, h);
    const colors = wide
      ? [
          [0, "#100d2dfc"],
          [0.265, "#130e32ef"],
          [0.51, "#17103644"],
          [0.8, "#160d2000"],
        ]
      : [
          [0, "#121433"],
          [0.19, "#121433e8"],
          [0.328, "#12143305"],
          [0.456, "#12143300"],
          [0.608, "#121433d1"],
          [0.68, "#121433"],
          [1, "#0c0c24"],
        ];
    for (const [offset, color] of colors) shade.addColorStop(offset, color);
    c.fillStyle = shade;
    c.fillRect(0, 0, w, h);
  }
  mist(c, w, h, t, 0);
}
function crystal(c, p, t, state) {
  const { box, line, poly, grad } = draw(c);
  const { x, y, w } = p;
  if (!relic(c, "ice", x - 2, y - 12, w + 4, w * 0.48)) {
    box(x, y - 3, w, 28, 5, grad(y, 32, "#ddffff", "#4dd1fd", "#435aef"));
    for (let n = 0; n < 6; n++) {
      const left = x + (n * w) / 6;
      poly(
        n % 2 ? "#67b6ef" : "#8ee1f3",
        left,
        y + 23,
        left + w / 12,
        y + 31 + 11 * cos(n),
        left + w / 6,
        y + 23,
      );
    }
    line("#fff", 3, x + 3, y - 2, x + w - 3, y - 2);
  }
  if (!state) return;
  for (let i = 0; i < 4; i++) {
    const left = x + w * (0.15 + 0.22 * i);
    line(
      "#31255d",
      2,
      left,
      y,
      left + 6,
      y + 9,
      left - 4,
      y + 15,
      left + 6,
      y + 26,
    );
  }
  const remain = clamp((state.at - t) / 1.1, 0, 1);
  box(x, y - 6, w * remain, 5, 2, remain < 0.3 ? "#ff656e" : "#ffd85e");
}
function terrain(c, p, s, t) {
  const { oval, box, line, glow, grad } = draw(c);
  const { type, x, y, w } = p;
  if (type === "phase") return phaseStep(c, s, p, t);
  if (!solid(s, p)) {
    c.setLineDash([6, 7]);
    line(type === "ice" ? "#a2fbff96" : "#ffda7892", 3, x, y, x + w, y);
    c.setLineDash([]);
    if (type === "bridge") {
      glow(x + w / 2, y, 36, "#803a82ec");
      box(x + w / 2 - 10, y - 5, 20, 16, 4, "#ffedb4");
      box(x + w / 2 - 6, y - 15, 12, 16, 5, null, honey, 3);
      oval(x + w / 2, y + 2, 2, 3, "#543241");
    }
    return;
  }
  if (type === "ice") return crystal(c, p, s.t, s.ice[p.id]);
  if (type === "bridge") {
    line("#713835", 9, x, y + 5, x + w, y + 5);
    const n = Math.ceil(w / 19),
      size = w / n;
    for (let j = 0; j < n; j++) {
      box(
        x + j * size,
        y - 2,
        size - 2,
        16,
        4,
        grad(y, 16, "#fffab9", "#ffba52", "#893775"),
      );
      if (j % 2 === 0)
        sparkle(c, x + j * size, y - 9, 3.5 + sin(t * 4 + j) * 2, honey);
    }
    return;
  }
  if (type === "lift" || type === "ferry") {
    const vertical = type === "lift";
    const [left, top, , , range] = s.room.tiles[p.id];
    c.setLineDash([5, 7]);
    line(
      "#edfbffc9",
      2,
      left + w / 2 - (vertical ? 0 : range),
      top - (vertical ? range : 0),
      left + w / 2 + (vertical ? 0 : range),
      top + (vertical ? range : 0),
    );
    c.setLineDash([]);
    glow(x + w / 2, y, w * 0.8, "#4ae7feba", 50);
    if (!relic(c, "cloud", x - 3, y - 12, w + 6, w * 0.48)) {
      for (let i = 0; i < 7; i++)
        oval(
          x + (w * (i + 0.5)) / 7,
          y + 10,
          w * 0.135,
          13 + sin(i * 2) * 7,
          grad(y - 6, 37, "#fdffff", "#9fdbfc", "#6979cc"),
        );
      box(x, y - 4, w, 13, 6, grad(y - 3, 14, "#fff", "#a4f7fa"));
    }
    for (const d of [-1, 1]) {
      c.save();
      c.translate(x + w / 2, y + 10);
      c.rotate(vertical ? PI / 2 : 0);
      line("#1a688f", 2.5, d * 7, -4, d * 12, 0, d * 7, 4);
      c.restore();
    }
    return;
  }
  const height = min(w * 0.75, 170);
  if (!garden(c, p, t)) {
    if (ready(island))
      c.drawImage(island, x - 2, y - height * 0.229, w + 4, height);
    else box(x, y, w, 65, 11, grad(y, 65, "#84b960", "#392358", "#201637"));
  }
  if (type === "spring") {
    if (!relic(c, "spring", x - 6, y - 16, w + 12, w * 0.56))
      for (let i = 0; i < 6; i++) {
        const mid = x + ((i + 0.5) * w) / 6;
        oval(
          mid,
          y - 2,
          w / 9,
          12,
          grad(y - 15, 25, "#ffa6bd", "#ff3870", "#a31d71"),
          "#ffb2bb",
          1,
        );
        oval(mid - 2, y - 9, 5, 3, "#fff1c3");
      }
    for (let i = -1; i <= 1; i++) {
      const ax = x + w / 2 + i * 20,
        ay = y - 24 + 2 * sin(t * 6);
      line("#43133c", 6, ax - 6, ay, ax, ay - 7, ax + 6, ay);
      line("#fff9ce", 3, ax - 6, ay, ax, ay - 7, ax + 6, ay);
    }
  }
}
function danger(c, h, t) {
  const { oval, poly, line, glow, grad } = draw(c);
  const { x, y } = h;
  glow(x, y, 55, "#ff2746b0");
  if (h.kind === "thorn" && relic(c, "thorn", x - 40, y - 29, 80, 44)) return;
  if (h.kind === "wisp" && relic(c, "wisp", x - 22, y - 33, 44, 54)) return;
  if (h.kind === "thorn") {
    for (const d of [-1, 0, 1]) {
      const a = x + d * 19,
        b = y - 23 + abs(d) * 8;
      poly("#5a1534", a - 14, y + 11, a, b - 5, a + 14, y + 11);
      poly(
        grad(b, 32, "#ffe0d4", "#ff394b", "#bf125d"),
        a - 11,
        y + 10,
        a,
        b,
        a + 11,
        y + 10,
      );
      line("#fff1b7", 1.6, a - 4, b + 12, a, b, a + 4, b + 12);
    }
  } else {
    for (let i = 0; i < 9; i++) {
      const a = (i * 2 * PI) / 9 + t;
      line("#ff9470", 3, x, y, x + cos(a) * 22, y + sin(a) * 22);
    }
    oval(
      x,
      y,
      17,
      17,
      grad(y - 17, 33, "#ff7958", "#f31b4a", "#650d54"),
      "#ffdbc3",
      1.6,
    );
    line("#55113c", 4, x - 9, y - 4, x, y, x + 9, y - 4);
    for (const d of [-1, 1]) oval(x + d * 6, y + 1, 2, 3, "#fffecb");
  }
}
function beacon(c, x, y, t, lit, last) {
  const { line, oval, box, glow, grad } = draw(c);
  const color = lit ? honey : "#8884af";
  glow(x, y - 53, 102, lit ? "#ffbf65ae" : "#461a64a7");
  if (last) {
    for (const width of [11, 5]) {
      c.lineWidth = width;
      c.strokeStyle = width === 11 ? "#78434f" : color;
      c.beginPath();
      c.moveTo(x - 45, y);
      c.lineTo(x - 45, y - 63);
      c.arc(x, y - 63, 45, PI, 2 * PI);
      c.lineTo(x + 45, y);
      c.stroke();
    }
    for (let i = -4; i <= 4; i++) {
      const a = (PI * i) / 9;
      oval(
        x + sin(a) * 48,
        y - 63 - 48 * cos(a),
        5,
        5,
        i % 2 ? "#f07692" : "#ffcc85",
      );
    }
    heart(c, x, y - 51 + 4 * sin(t * 3), 23, lit ? "#ff6385" : color);
  } else {
    line("#46253c", 9, x, y, x, y - 48);
    line(color, 3, x, y - 12, x, y - 46);
    box(x - 20, y - 80, 40, 48, 9, "#452342", color, 3);
    box(
      x - 14,
      y - 74,
      28,
      36,
      5,
      lit ? grad(y - 76, 40, "#ef614d", "#ffb350", "#ffe484") : "#423c73",
    );
    oval(x, y - 87, 6, 6, null, color, 3);
    heart(c, x, y - 55, 10, lit ? "#fffde5" : "#aca4de");
    if (lit) {
      const ay = y - 104 + 4 * sin(t * 3);
      line("#472440", 7, x - 8, ay, x, ay + 8, x + 8, ay);
      line(honey, 3, x - 8, ay, x, ay + 8, x + 8, ay);
    }
  }
}
export function thread(c, a, b, t, tension) {
  const { glow } = draw(c);
  const x = (a.x + b.x) / 2,
    y = (a.y + b.y) / 2 + min(51, (1 - tension) * 67);
  c.beginPath();
  c.moveTo(a.x, a.y);
  c.quadraticCurveTo(x, y, b.x, b.y);
  c.lineWidth = 7;
  c.strokeStyle = "#ffb63e44";
  c.stroke();
  c.lineWidth = 2.7;
  c.strokeStyle = tension > 0.959 ? "#ff9076" : "#fff3a6";
  c.stroke();
  for (let j = 0; j < 5; j++) {
    const f = (j * 0.2 + t * 0.31) % 1,
      g = 1 - f;
    const X = a.x * g * g + 2 * x * f * g + b.x * f * f,
      Y = a.y * g * g + 2 * y * f * g + b.y * f * f;
    glow(X, Y, 9, "#ffb84ca1");
    sparkle(c, X, Y, 3, "#fff9c8");
  }
}

function labels(c, s, players, positions, emotes, clock, x0, y0, z, w, h, low) {
  const { box, poly } = draw(c);
  const titles = names(players);
  const shown = [];
  for (let i = 0; i < 2; i++) {
    const p = positions[i],
      emotion = emotes[i],
      age = emotion ? clock - emotion.at : 10;
    const show = age < 2.2;
    const col = characters[players[i].pick].color;
    c.font = "700 " + clamp(11 * z + 2, 11, 15) + "px Outfit,system-ui";
    c.textAlign = "center";
    const bw = min(111, c.measureText(titles[i]).width + 17);
    const x = clamp(p.x * z + x0, bw / 2 + 4, w - bw / 2 - 4);
    let y = clamp(
      (p.y - (players[i].pick === 0 ? 76 : 72)) * z + y0,
      29,
      h - low,
    );
    if (
      shown[0] &&
      abs(x - shown[0].x) < (bw + shown[0].bw) * 0.5 + 2 &&
      abs(y - shown[0].y) < (show ? 60 : 25)
    )
      y = shown[0].y - (show ? 61 : 26);
    shown.push({ x, y, bw });
    c.save();
    c.translate(x, max(29, y));
    box(-bw / 2, -19, bw, 20, 10, "#100d2ccf", col, 1.2);
    poly(col, -4, 1, 0, 5, 4, 1);
    c.fillStyle = "white";
    c.fillText(titles[i], 0, -5, bw - 8);
    if (show) {
      c.globalAlpha = clamp((2.2 - age) * 4, 0, 1);
      // Keep bubbles beside the top controls on short screens.
      const cramped = h <= 550 && y < 160 && x < w * 0.28;
      const dx = cramped ? max(0, min(176, w * 0.29) + i * 48 - x) : 0;
      c.translate(dx, max(h <= 550 ? 76 - y : 74 - y, -45 - 3 * sin(age * 6)));
      const size = 1 + 0.14 * Math.exp(-age * 4) * sin(age * 19);
      c.scale(size, size);
      box(-22, -21, 44, 42, 17, "#fff4e9", col, 2);
      c.font =
        '28px "Apple Color Emoji","Noto Color Emoji","Segoe UI Emoji",sans-serif';
      c.fillText(emotion.icon, 0, 10);
    }
    c.restore();
  }
}
export function playfield(
  c,
  w,
  h,
  s,
  chapter,
  clock,
  fx,
  follow,
  players,
  emotes,
  reduced,
) {
  const { oval, line, glow } = draw(c);
  const t = reduced ? 0 : clock,
    [a, b] = s.players;
  const narrow = w / h < 1.03,
    small = h <= 550;
  // A high collectible on the next jump needs clearance under the HUD.
  // Ease into the extra headroom using the same camera as the travelers.
  let high = small ? 67 : narrow ? 158 : 115;
  if (small) {
    const mid = (a.x + b.x) / 2;
    for (const [x, y] of s.room.stars) {
      if (x < mid - 60 || x > mid + 410) continue;
      const rise = min(a.y, b.y) - y;
      high = max(high, 67 + clamp((rise - 150) * 0.54, 0, 24));
    }
  }
  const low = small
    ? Math.min(112, h * 0.29)
    : narrow
      ? clamp(h * 0.29, 220, 244)
      : 184;
  const near = min(a.y, b.y),
    far = max(a.y, b.y);
  const span = max(140, h - high - low);
  const scale = min(
    w / (narrow ? 438 : 790),
    span / max(237, far - near + 158),
    1.52,
  );
  const width = widthOf(s.room);
  const half = min(width / 2, w / (2 * scale) - 17);
  const center = clamp(
    (a.x + b.x) / 2 + (narrow ? 46 : 114),
    half - 23,
    width - half,
  );
  const targetY = clamp((near + far) / 2 - 56, 126, 340);
  const snap = follow.w !== w || follow.h !== h;
  follow.w = w;
  follow.h = h;
  const ease = (old, current, weight) =>
    snap ? current : old + (current - old) * weight;
  follow.top = ease(follow.top, high + span * 0.52, 0.14);
  follow.x = ease(follow.x, center, 0.155);
  follow.y = ease(follow.y, targetY, 0.105);
  follow.z = ease(follow.z, scale, 0.19);
  const z = follow.z,
    x0 = w / 2 - follow.x * z,
    y0 = follow.top - follow.y * z;
  horizon(c, w, h, t, chapter, clamp(follow.x / width, 0, 1));
  c.save();
  c.globalAlpha = 0.45;
  mist(c, w, h, t, chapter);
  c.restore();
  c.save();
  c.translate(x0, y0);
  c.scale(z, z);
  for (const p of s.tiles) {
    if ((p.x + p.w) * z + x0 < -12 || p.x * z + x0 > w + 12) continue;
    terrain(c, p, s, t);
  }
  s.room.stops.forEach((stop, i) => {
    if (stop.x * z + x0 < -170 || stop.x * z + x0 > w + 170) return;
    const last = i === s.room.stops.length - 1;
    if (!marker(c, stop, t, i < s.checkpoint, last))
      beacon(c, stop.x, stop.y, t, true, last);
  });
  switches(c, s);
  s.room.stars.forEach(([x, y], i) => {
    if (s.gems & (1 << i) || x * z + x0 < -48 || x * z + x0 > w + 48) return;
    y += sin(t * 3 + i) * 4;
    glow(x, y, 38, "#ffb954e6");
    if (relic(c, "star", x - 17, y - 17, 34, 32)) {
      sparkle(c, x + 10, y - 9, 3 + sin(t * 4 + i) * 3, "#fffde1");
    } else {
      sparkle(c, x, y, 18, "#af541e");
      sparkle(c, x, y, 16, "#ffdf62");
      sparkle(c, x, y, 9, "#fffcee");
    }
    if (s.room.gates.some((g) => g.key === i))
      oval(x, y, 24, 24, null, honey, 2.3);
  });
  for (const v of hazards(s.room, s.t)) {
    if (v.x * z + x0 < -155 || v.x * z + x0 > w + 155) continue;
    if (!obstacle(c, v, t, s)) danger(c, v, t);
  }
  const dist = Math.hypot(a.x - b.x, a.y - b.y);
  const apart = clamp(1 - dist / 54, 0, 1) * 23;
  const pos = s.players.map((p, i) => ({
    x: p.x + (i ? apart : -apart),
    y: p.y - 21,
  }));
  thread(c, pos[0], pos[1], t, min(1, dist / THREAD));
  s.players.forEach((p, i) => {
    const { x } = pos[i],
      y = p.y;
    if (p.floor >= 0) oval(x, y - 2, 21, 5, "#1c0b2a8e");
    if (!reduced && Math.abs(p.vx) > 105) {
      for (let j = 0; j < 5; j++) {
        const age = (t * 2.35 + j * 0.2) % 1;
        const tail = x - p.face * (12 + age * 41);
        const top =
          p.floor >= 0 ? y - 4 - sin(age * PI) * (4 + 2 * j) : y - 19 + age * 9;
        sparkle(
          c,
          tail,
          top,
          3.5 * (1 - age),
          j % 2 ? honey : characters[players[i].pick].color,
        );
      }
    }
    glow(x, y - 28, 45, characters[players[i].pick].color + "52");
    friend(
      c,
      x,
      y - 1,
      41,
      players[i].pick,
      t + i,
      p.face,
      min(abs(p.vx) / 210, 1),
      p.floor < 0,
      s.won || clock - emotes[i]?.at < 1.2,
    );
    if (hanging(p, s.players[1 - i]))
      line(honey, 4, x - 9, y + 23, x, y + 13, x + 9, y + 23);
  });
  for (const e of fx) {
    const u = (clock - e.t) / 0.66;
    c.globalAlpha = clamp(1 - u, 0, 1);
    for (let i = 0; i < 13; i++) {
      const r = 16 + u * (33 + i * 5);
      sparkle(
        c,
        e.x + cos(i * 7) * r,
        e.y + sin(i * 7) * r + u * u * 38,
        5 * (1 - u),
        i % 2 ? honey : "#fff",
      );
    }
  }
  c.restore();
  if (s.reset > 0) {
    c.fillStyle = "rgba(19,10,45," + 0.65 * sin((PI * s.reset) / 0.84) + ")";
    c.fillRect(0, 0, w, h);
  }
  labels(c, s, players, pos, emotes, clock, x0, y0, z, w, h, low);
}
