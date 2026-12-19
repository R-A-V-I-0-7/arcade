import { guideMarkup } from "../shared/guides.js?infinite=1";
import { modePicker } from "../shared/endurance.js";
import { tilt, steering } from "../shared/tilt.js";
const motion = tilt("afterglow");
import {
  race,
  infiniteRace,
  routes,
  step,
  distance,
} from "./physics.js?infinite=1";
import { world } from "./world.js?infinite=1";
const $ = (s) => document.querySelector(s),
  dialog = $("dialog");
const paints = {
  Glacier: "#d9eeff",
  Aqua: "#05d9db",
  Violet: "#9141ff",
  Cherry: "#ff164c",
  Solar: "#ff8205",
};
let prefs = {
  color: paints.Aqua,
  wing: true,
  stripes: false,
  route: 0,
  bests: [],
};
try {
  const saved = JSON.parse(localStorage.afterglow);
  if (saved && routes[saved.route] && Array.isArray(saved.bests)) prefs = saved;
} catch {}
const picker = modePicker("afterglow", () => view("garage"));
const newRace = () => (picker.infinite ? infiniteRace() : race(prefs.route));
const raceInfo = $("#garage p").textContent;
let s = newRace(),
  mode = "garage",
  last = 0,
  t = 0,
  acc = 0,
  draw,
  audio,
  enabled = false,
  osc,
  gain;
$("#loading").remove();
$("#garage").hidden = false;
try {
  draw = world($("canvas"));
} catch (error) {
  $("#garage").innerHTML =
    "<h2>WebGL 2 required</h2><p>Open the arcade in a browser with hardware acceleration enabled.</p>";
  throw error;
}
function save() {
  try {
    localStorage.afterglow = JSON.stringify(prefs);
  } catch {}
}
function garage() {
  $("#route").hidden = picker.infinite;
  $("#start").textContent = picker.infinite ? "Start infinite" : "Race now →";
  $("#garage p").textContent = picker.infinite
    ? "Dodge traffic for as long as you can. Three hits end your drive."
    : raceInfo;
  if (picker.infinite) {
    $("#record").textContent = "No clock · 3 lives · " + picker.best;
  } else {
    $("#route b").textContent =
      prefs.route +
      1 +
      " / " +
      s.route.name +
      " · " +
      s.route.length / 1000 +
      " km";
    $("#record").textContent =
      s.route.time +
      "s limit  ·  " +
      (prefs.bests[prefs.route]
        ? "Best " + prefs.bests[prefs.route] + "s"
        : "No time yet");
  }
  $("#wing").textContent = "Wing " + (prefs.wing ? "on" : "off");
  $("#stripe").textContent = "Stripes " + (prefs.stripes ? "on" : "off");
  for (const b of $("#colors").children)
    b.setAttribute("aria-pressed", b.dataset.hex === prefs.color);
  save();
}
for (const [name, hex] of Object.entries(paints)) {
  let button = document.createElement("button");
  button.setAttribute("aria-label", name);
  button.style.background = hex;
  button.dataset.hex = hex;
  button.onclick = () => {
    prefs.color = hex;
    garage();
  };
  $("#colors").append(button);
}
for (let [id, dir] of [
  ["prev", -1],
  ["next", 1],
])
  $("#" + id).onclick = () => {
    prefs.route = (prefs.route + dir + routes.length) % routes.length;
    s = newRace();
    garage();
  };
$("#wing").onclick = () => {
  prefs.wing = !prefs.wing;
  garage();
};
$("#stripe").onclick = () => {
  prefs.stripes = !prefs.stripes;
  garage();
};
$("#sound").onclick = () => {
  try {
    if (!audio) {
      audio = new AudioContext();
      osc = audio.createOscillator();
      osc.type = "sawtooth";
      const filter = audio.createBiquadFilter();
      filter.frequency.value = 280;
      gain = audio.createGain();
      gain.gain.value = 0;
      osc.connect(filter).connect(gain).connect(audio.destination);
      osc.start();
    }
    audio.resume();
    enabled = !enabled;
    $("#sound").textContent = enabled ? "Sound on" : "Sound off";
  } catch {
    $("#sound").hidden = true;
  }
};
const keys = new Map(),
  bindings = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    Space: "brake",
    ArrowDown: "brake",
    KeyS: "brake",
    ShiftLeft: "boost",
    ShiftRight: "boost",
    ArrowUp: "boost",
    KeyW: "boost",
  };
function input() {
  const held = new Set(keys.values());
  for (let b of document.querySelectorAll("section button"))
    b.classList.toggle("down", held.has(b.id));
  return {
    turn: steering(held.has("left"), held.has("right"), motion.x),
    brake: held.has("brake"),
    boost: held.has("boost"),
  };
}
function view(next) {
  mode = next;
  keys.clear();
  input();
  acc = 0;
  const menu = mode === "garage";
  document.body.classList.toggle("play", !menu);
  $("#garage").hidden = !menu;
  $("#hud").hidden = $("#tracker").hidden = $("#pause").hidden = menu;
  if (menu) {
    s = newRace();
    garage();
  }
  if (mode === "race") document.activeElement.blur();
}
function modal(title, text, button, action) {
  $("h2").textContent = title;
  $("dialog .message").textContent = text;
  $("#resume").textContent = button;
  $("#resume").onclick = () => {
    dialog.close();
    action();
  };
  $("#back").hidden = mode === "garage";
  $("#rules").hidden = mode !== "pause";
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
window.addEventListener("pagehide", () => picker.save(s.z));
function begin() {
  $("progress").setAttribute(
    "aria-label",
    picker.infinite ? "Progress to next kilometre" : "Course progress",
  );
  s = newRace();
  view("race");
}
function pause() {
  if (mode !== "race") return;
  picker.save(s.z);
  view("pause");
  modal(
    "Paused",
    picker.infinite
      ? Math.floor(s.z) +
          " m · " +
          picker.best +
          " · " +
          s.hits +
          " of 3 hits. Watch for heavier traffic ahead."
      : "Auto throttle is on. Hold Drift while turning to slide, or by itself to brake. Use nitro on straights.",
    "Resume",
    () => view("race"),
  );
}
dialog.oncancel = (e) => {
  e.preventDefault();
  if (mode === "pause" || mode === "garage") $("#resume").click();
  else $("#back").click();
};
$("#pause").onclick = pause;
window.onblur = pause;
document.onvisibilitychange = () => {
  if (document.hidden) pause();
};
$("#back").onclick = () => {
  dialog.close();
  view("garage");
};
$("#start").onclick = begin;
function guide() {
  const paused = mode === "pause";
  modal("How to play", "", paused ? "Resume" : "Got it", () => {
    if (paused) view("race");
  });
  $("dialog .message").innerHTML = guideMarkup("afterglow");
  $("#rules").hidden = true;
}
$("#help").onclick = $("#rules").onclick = guide;
window.onkeydown = (e) => {
  if (e.code === "Escape" && mode === "race") {
    e.preventDefault();
    pause();
    return;
  }
  if (mode === "race" && bindings[e.code]) {
    e.preventDefault();
    keys.set(e.code, bindings[e.code]);
  }
};
window.onkeyup = (e) => keys.delete(e.code);
for (const b of document.querySelectorAll("section button")) {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys.set(e.pointerId, b.id);
  };
  b.onlostpointercapture =
    b.onpointerup =
    b.onpointercancel =
      (e) => keys.delete(e.pointerId);
}
function finish() {
  view("end");
  if (s.route.infinite) {
    picker.save(s.z);
    modal(
      "Run over",
      Math.floor(s.z) +
        " m · " +
        picker.best +
        " · " +
        s.near +
        " close passes. Three hits ended your drive.",
      "Retry",
      begin,
    );
    return;
  }
  const completed = s.end === "finish",
    first = completed && distance(s.cars[0], s.elapsed) < s.route.length;
  const time = s.elapsed.toFixed(2);
  if (
    completed &&
    (!prefs.bests[prefs.route] || s.elapsed < Number(prefs.bests[prefs.route]))
  ) {
    prefs.bests[prefs.route] = time;
    save();
  }
  modal(
    !completed ? "Time up" : first ? "First place" : "Second place",
    time +
      "s · " +
      s.hits +
      " hits · " +
      s.near +
      " close passes · " +
      s.drift.toFixed(1) +
      "s drifting. " +
      (!completed
        ? "Try braking before the bends."
        : first
          ? "You beat the gold car."
          : "You made the deadline. Try boosting out of corners to beat the gold car."),
    first ? "Next course" : "Retry",
    () => {
      if (first) {
        prefs.route = (prefs.route + 1) % routes.length;
        save();
      }
      begin();
    },
  );
}
function frame(ms) {
  const dt = Math.min(0.15, (ms - last) / 1000);
  last = ms;
  if (mode === "race" || mode === "garage") t += dt;
  if (mode === "race") {
    const control = input();
    acc += dt;
    while (acc >= 1 / 120 && !s.end) {
      step(s, control, 1 / 120);
      acc -= 1 / 120;
    }
    $("#speed").innerHTML = Math.round(s.speed * 3.6) + " <small>KM/H</small>";
    if (s.route.infinite) {
      const district = routes[Math.floor(s.z / 1000) % routes.length];
      $("#time").textContent =
        s.z < 10000 ? Math.floor(s.z) + " m" : (s.z / 1000).toFixed(2) + " km";
      $("#track").textContent =
        "∞ " + district.name.toUpperCase() + " · " + (3 - s.hits) + " ♥";
      $("progress").value = (s.z % 1000) / 1000;
    } else {
      $("#time").textContent =
        Math.max(0, s.route.time - s.elapsed).toFixed(1) + "s";
      $("#track").textContent =
        (distance(s.cars[0], s.elapsed) > s.z ? "2ND" : "1ST") +
        " · " +
        Math.max(0, Math.ceil(s.route.length - s.z)) +
        " m";
      $("progress").value = s.z / s.route.length;
    }
    $("#meter").style.width = s.boost + "%";
    $("#msg").textContent =
      s.notice > 0
        ? s.msg
        : s.sliding
          ? "DRIFT +"
          : s.using
            ? "NITRO"
            : s.elapsed < 2
              ? "GO!"
              : "";
    if (s.end) finish();
  }
  if (audio) {
    osc.frequency.setTargetAtTime(
      34 + s.speed * 1.54 + (s.using ? 19 : 0),
      audio.currentTime,
      0.07,
    );
    gain.gain.setTargetAtTime(
      enabled && mode === "race" ? 0.055 : 0,
      audio.currentTime,
      0.04,
    );
  }
  draw(s, prefs, mode === "garage", t);
  requestAnimationFrame(frame);
}
garage();
requestAnimationFrame(frame);
