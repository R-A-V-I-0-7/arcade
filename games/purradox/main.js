import {
  $,
  today,
  save,
  read,
  controls,
  soundscape,
  panel,
  screenCanvas,
  clamp,
} from "../shared/arc.js?menu=1";
import {
  rooms,
  start,
  canRecord,
  current,
  gems,
  record,
  rank,
  step,
  undo,
  route,
  active,
  gates,
  exitTile,
} from "./vaults.js";
import { city, drawBoard } from "./art.js";

const el = $("world"),
  screen = screenCanvas(el),
  input = controls("purradox", pause),
  audio = soundscape("purradox");
let s = null,
  layout,
  held = 0,
  queue = [],
  moveTime = -1,
  rewound = -2,
  t = 0,
  last = 0,
  delay = 0,
  position,
  seen = 0,
  tip = "";
let backdrop,
  cacheKey = "",
  sparks = [];
const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
function burst(tile, color) {
  if (reduced) return;
  sparks.push({
    x: (tile % 9) + 0.5,
    y: Math.floor(tile / 9) + 0.5,
    color,
    start: t,
  });
}
const storeKey = (i) => "purradox.room." + i;
function stop() {
  input.clear();
  queue = [];
  held = 0;
  position = null;
}
function home() {
  s = null;
  stop();
  $("home").hidden = false;
  $("hud").hidden = $("pause").hidden = true;
  const i = rooms.findIndex((_, i) => read(storeKey(i)) === 0);
  $("start").textContent =
    i < 1 ? "Enter the museum" : "Continue · Vault " + (i + 1);
  $("start").onclick = () => play(Math.max(0, i));
}
function play(i, day = 0) {
  stop();
  sparks = [];
  s = start(i, day);
  $("home").hidden = true;
  $("hud").hidden = $("pause").hidden = false;
  $("eyebrow").textContent = day
    ? "DAILY HEIST"
    : "VAULT " + String(i + 1).padStart(2, "0") + " / 08";
  $("name").textContent = day ? "Midnight maze" : rooms[i][0];
  notice("");
  rewound = t;
  audio.chord([330, 494, 659]);
}
function instructions() {
  return s.day
    ? "Record a double at A, then B. Wait next to solid lasers until they turn dotted."
    : rooms[s.index][1];
}
function choose() {
  panel(
    "Museum map",
    "Choose a vault",
    "Recover both gems for a perfect heist.",
    rooms.map(([name], i) => {
      const n = read(storeKey(i)),
        best = read(storeKey(i) + ".beats");
      return [
        "<b>" +
          (i + 1) +
          "</b>" +
          name +
          "<span>" +
          (best ? best + " · " : "") +
          (n ? "✦".repeat(n) : "–") +
          "</span>",
        () => play(i),
        "vault",
      ];
    }),
    home,
  );
}
function guide() {
  panel(
    "Museum guide",
    "How to play",
    "<b>Reach the golden fish.</b> Tap a floor tile, swipe, tilt or use WASD or the arrow keys. Each step advances the clock one beat. Collect both gems for a perfect heist." +
      "<p><b>Rewind (R or Space)</b> on a letter. Your double follows your recorded path and stays on the switch. Time your moves so the gates are open when you cross.</p>" +
      "<p><b>Wait (E)</b> to let a laser turn dotted. Undo removes a step or, at the start, your last recording.</p>",
    [
      ["Resume", stop, "primary"],
      ["Back to pause", pause],
    ],
    pause,
  );
}
function pause() {
  if (!s || s.won || $("modal").open) return;
  stop();
  panel(
    $("eyebrow").textContent,
    "Time stopped",
    instructions(),
    [
      ["Resume", stop, "primary"],
      ["How to play", guide],
      ["Restart this vault", () => play(s.index, s.day)],
      ["Museum map", choose],
      ["Main menu", home],
    ],
    stop,
  );
}
function notice(message = "", period = 2) {
  tip = message;
  seen = t + period;
  update();
}
function update() {
  const n = s.path.length - 1,
    loot = gems(s).size;
  $("treasure").textContent = "◆ " + loot + " / 2";
  $("turn").textContent = "Beat " + n;
  $("team").textContent =
    s.tracks.length + " double" + (s.tracks.length === 1 ? "" : "s");
  $("undo").disabled = !s.tracks.length && !n;
  $("record").disabled = !canRecord(s);
  const j = s.map[current(s)].toUpperCase();
  const fallback = canRecord(s)
    ? "Rewind now. Your double will hold " + j + "."
    : s.tracks.length && n === 0
      ? "Move to play back your double. Wait to sync."
      : s.index === 0 && !s.day
        ? s.tracks.length
          ? "Take the golden fish. The blue gems are optional."
          : "Tap the green A. Then rewind to leave a double."
        : instructions();
  $("hint").textContent = tip || fallback;
  $("hint").className = canRecord(s) || tip ? "special" : "";
}
function complete() {
  stop();
  audio.chord([392, 494, 587, 784, 988]);
  const key = s.day ? "purradox.daily." + s.day : storeKey(s.index);
  save(key, Math.max(rank(s), read(key)));
  const moves = [...s.tracks, s.path].reduce((n, a) => n + a.length - 1, 0);
  const best = read(key + ".beats"),
    perfect = rank(s) === 3;
  let recordLine = "";
  if (perfect) {
    const record = best === 0 ? moves : Math.min(best, moves);
    if (record !== best) save(key + ".beats", record);
    recordLine =
      "<p>" +
      (best > moves ? "New record! " : "") +
      "Best perfect heist · " +
      record +
      " beats</p>";
  }
  const i = s.index;
  setTimeout(() => {
    if (!s?.won) return;
    panel(
      "✦ ".repeat(rank(s)),
      rank(s) === 3 ? "Perfect heist" : "Fish secured",
      moves +
        " beats · " +
        $("team").textContent +
        " · " +
        gems(s).size +
        "/2 gems" +
        recordLine +
        "<p>" +
        (s.day
          ? "Daily vault cleared. A new maze appears at midnight UTC."
          : i === 7
            ? "You slipped through the final vault. The museum is yours."
            : "Next up · " + rooms[i + 1][0]) +
        "</p>",
      [
        [
          s.day || i === 7 ? "Museum map" : "Next vault",
          s.day || i === 7 ? choose : () => play(i + 1),
          "primary",
        ],
        [
          rank(s) === 3 ? "Play again" : "Try for both gems",
          () => play(i, s.day),
        ],
        ["Main menu", home],
      ],
      home,
    );
  }, 460);
}
function act(d) {
  if (!s || s.won || $("modal").open) return;
  const mask = active(s);
  const event = step(s, d);
  if (["laser", "locked", "wall"].includes(event)) {
    queue = [];
    if (event !== "wall")
      notice(
        event === "laser"
          ? "Red beam! Wait for the dotted line."
          : "The gate needs its matching switch.",
      );
    if (event !== "wall" || d === 0) audio.note(147, 0.2, 0.06, 80);
    return;
  }
  moveTime = t;
  if (event === "gem") burst(current(s), "#99edff");
  if (event === "jump") burst(current(s), "#ecacff");
  if (mask !== active(s))
    for (let i = 0; i < 3; i++)
      if (active(s) & ~mask & (1 << i))
        burst(s.map.indexOf(gates[i]), "#84ffdb");
  if (event === "won") {
    burst(current(s), "#ffe98c");
    complete();
    update();
    return;
  }
  if (mask !== active(s)) audio.chord([415, 622]);
  else if (event === "gem") audio.chord([782, 1046]);
  else if (event === "jump") audio.note(880, 0.36, 0.07, 220);
  else if (event === "pad") audio.chord([440, 659]);
  else audio.note(d ? 245 : 360, 0.105, 0.038, d ? 127 : 320, "triangle");
  notice(
    event === "jump"
      ? "Through the looking glass"
      : mask !== active(s)
        ? "Gate unlocked"
        : "",
    1.15,
  );
}
function rewind() {
  if (!s || $("modal").open || !record(s)) return;
  stop();
  sparks = [];
  rewound = t;
  moveTime = -1;
  audio.note(957, 0.4, 0.09, 184, "triangle");
  notice("Path saved · move to replay it", 1.75);
}
function back() {
  if (!s || $("modal").open || !undo(s)) return;
  stop();
  sparks = [];
  moveTime = -1;
  audio.note(380, 0.2, 0.06, 190);
  notice("");
}
function inputStep() {
  const { x, y } = input.get(),
    dir =
      Math.max(Math.abs(x), Math.abs(y)) < 0.43
        ? 0
        : Math.abs(x) > Math.abs(y)
          ? Math.sign(x)
          : Math.sign(y) * 9;
  if (dir && (!held || dir !== held || t >= delay)) {
    queue = [];
    act(dir);
    delay = t + (dir === held ? 0.17 : 0.33);
  } else if (!dir && queue.length && t >= delay) {
    act(queue.shift());
    delay = t + 0.137;
  }
  held = dir;
}
function frame(now) {
  const delta = Math.min(0.07, (now - last) / 1000);
  last = now;
  const { c, w, h } = screen;
  if ($("modal").open) {
    requestAnimationFrame(frame);
    return;
  }
  t += delta;
  if (!s) {
    city(c, w, h, reduced ? 0 : t, true);
  } else {
    if (!s.won) inputStep();
    if (t > seen && tip) notice("");
    const wide = w > h && h <= 580,
      small = h <= 665;
    const upper = wide ? 10 : small ? 78 : w <= 600 ? 93 : 111;
    const lower = wide ? 12 : small ? 102 : 141;
    const unit = Math.min(
      (w * (wide ? 0.46 : 0.96)) / 9.9,
      (h - upper - lower) / 10.9,
      75,
    );
    const left = (wide ? w * 0.259 : w * 0.5) - unit * 4.5;
    const top = upper + (h - upper - lower - 10.1 * unit) * 0.5;
    layout = { left, top, x: unit, y: unit * 0.906 };
    if (w + ":" + h !== cacheKey) {
      backdrop = document.createElement("canvas");
      backdrop.width = w;
      backdrop.height = h;
      city(backdrop.getContext("2d"), w, h, 0, false);
      cacheKey = w + ":" + h;
    }
    c.drawImage(backdrop, 0, 0, w, h);
    c.save();
    c.translate(left, top);
    c.scale(layout.x, layout.y);
    drawBoard(c, s, t, clamp((t - moveTime) / 0.14, 0, 1));
    if (queue.length) {
      let tile = current(s);
      c.fillStyle = "#ffe89b";
      for (const d of queue) {
        tile += d;
        c.beginPath();
        c.arc((tile % 9) + 0.5, Math.floor(tile / 9) + 0.5, 0.083, 0, 7);
        c.fill();
        tile = exitTile(s.map, tile);
      }
    }
    sparks = sparks.filter((p) => t - p.start < 0.46);
    for (const p of sparks) {
      c.save();
      c.translate(p.x, p.y);
      c.fillStyle = p.color;
      const a = (t - p.start) / 0.46;
      c.globalAlpha = 1 - a;
      for (let i = 0; i < 13; i++) {
        c.rotate((2 * Math.PI) / 13);
        c.fillRect(
          -0.033,
          0.12 + Math.sin(a * 1.6) * (i % 2 ? 0.68 : 1.14),
          0.066,
          0.21,
        );
      }
      c.restore();
    }
    if (!reduced && t - rewound < 0.55) {
      const a = (t - rewound) / 0.55;
      c.globalAlpha = (1 - a) * 0.8;
      c.strokeStyle = "#97ffde";
      c.lineWidth = 0.1;
      c.beginPath();
      c.arc((s.spawn % 9) + 0.5, Math.floor(s.spawn / 9) + 0.5, a * 10, 0, 7);
      c.stroke();
    }
    c.restore();
  }
  requestAnimationFrame(frame);
}
el.onpointerdown = (e) => {
  if (!s || s.won || position) return;
  position = { x: e.clientX, y: e.clientY, id: e.pointerId };
  el.setPointerCapture(e.pointerId);
};
el.onpointercancel = el.onlostpointercapture = (e) => {
  if (e.pointerId === position?.id) position = null;
};
el.onpointerup = (e) => {
  if (e.pointerId !== position?.id || !layout) return;
  const dx = e.clientX - position.x,
    dy = e.clientY - position.y;
  position = null;
  queue = [];
  if (Math.hypot(dx, dy) > 24) {
    act(Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * 9);
    return;
  }
  const x = Math.floor((e.clientX - layout.left) / layout.x),
    y = Math.floor((e.clientY - layout.top) / layout.y);
  if (x < 0 || x > 8 || y < 0 || y > 10) return;
  const dest = y * 9 + x;
  queue = route(s, dest);
  delay = 0;
  if (!queue.length && s.map[dest] !== "#")
    notice(
      gates.includes(s.map[dest])
        ? "Use the matching switch or wait for your double."
        : "No clear route. Check the gates and lasers.",
    );
};
document.addEventListener("keydown", (e) => {
  if (
    e.repeat ||
    !s ||
    s.won ||
    $("modal").open ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey
  )
    return;
  const direction = {
    KeyA: -1,
    ArrowLeft: -1,
    KeyD: 1,
    ArrowRight: 1,
    KeyW: -9,
    ArrowUp: -9,
    KeyS: 9,
    ArrowDown: 9,
  }[e.code];
  if (direction) {
    queue = [];
    act(direction);
    held = direction;
    delay = t + 0.33;
    return;
  }
  if (e.code === "KeyR" || e.code === "Space") rewind();
  if (e.code === "KeyU" || e.code === "Backspace") {
    e.preventDefault();
    back();
  }
  if (e.code === "KeyE" || e.code === "Period") {
    queue = [];
    act(0);
  }
});
$("record").onclick = rewind;
$("undo").onclick = back;
$("wait").onclick = () => {
  queue = [];
  act(0);
};
$("select").onclick = choose;
$("daily").onclick = () => play(-1, today());
home();
requestAnimationFrame(frame);
