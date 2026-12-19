import { tilt, steering } from "../shared/tilt.js";
const name = document.body.className;
const motion = tilt(name);
const game = await import("../" + name + "/game.js?infinite=1");
const picker = game.startInfinite
  ? (await import("./endurance.js")).modePicker(name, intro)
  : null;
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  ctx = canvas.getContext("2d");
const pressed = new Map(),
  bindings = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    KeyW: "burn",
    Space: "burn",
    ArrowUp: "burn",
  };
let mode = "intro",
  level = 1,
  state,
  previous = 0,
  acc = 0,
  elapsed = 0,
  best = 0,
  sound = false,
  audio;
try {
  best = Number(localStorage[name + "Best"]) || 0;
} catch {}
let noiseGain,
  filter,
  lastPower = -1;
function engine() {
  if (!audio) return;
  if (!noiseGain) {
    let buf = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate),
      ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    let src = audio.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    filter = audio.createBiquadFilter();
    filter.type = name === "powder" ? "bandpass" : "lowpass";
    noiseGain = audio.createGain();
    noiseGain.gain.value = 0;
    src.connect(filter).connect(noiseGain).connect(audio.destination);
    src.start();
  }
  const power =
    !sound || mode !== "play"
      ? 0
      : name === "powder"
        ? 0.17 +
          Math.abs(state.v) * 0.043 +
          (state.infinite ? Math.min(0.48, (state.speed - 11) * 0.02) : 0)
        : state.flame
          ? 1
          : state.jet
            ? 0.35
            : 0;
  if (Math.abs(power - lastPower) < 0.01 && !!power === !!lastPower) return;
  lastPower = power;
  noiseGain.gain.setTargetAtTime(
    power * (name === "powder" ? 0.12 : 0.49),
    audio.currentTime,
    0.05,
  );
  filter.frequency.setTargetAtTime(
    name === "powder" ? 530 + power * 1900 : 120 + power * 215,
    audio.currentTime,
    0.07,
  );
}
function tone(freq, duration = 0.15) {
  if (!sound) return;
  let o = audio.createOscillator(),
    g = audio.createGain();
  o.connect(g).connect(audio.destination);
  o.frequency.value = freq;
  g.gain.value = 0.09;
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + duration);
  o.start();
  o.stop(audio.currentTime + duration);
}
$("#sound").onclick = () => {
  try {
    audio ??= new AudioContext();
    audio.resume();
    sound = !sound;
    $("#sound").textContent = sound ? "Sound on" : "Sound off";
    tone(640);
  } catch {
    $("#sound").hidden = true;
  }
};
function resize() {
  const ratio = Math.min(devicePixelRatio, 2, 2100 / innerWidth);
  canvas.width = innerWidth * ratio;
  canvas.height = innerHeight * ratio;
  ctx.scale(ratio, ratio);
}
function updateKeys() {
  for (let el of $("#keys").children)
    el.classList.toggle("held", [...pressed.values()].includes(el.id));
}
function saveDistance() {
  if (state?.infinite) picker.save(state.z);
}
window.addEventListener("pagehide", saveDistance);
function intro() {
  level = 1;
  state = game.start(level);
  panel(
    "intro",
    game.title,
    picker?.infinite ? game.infiniteInfo : game.info,
    picker?.infinite ? "Start infinite" : game.action,
  );
}
if (picker) $("#modes").onclick = intro;
function panel(next, title = "", info = "", action = "") {
  mode = next;
  engine();
  pressed.clear();
  updateKeys();
  const play = next === "play";
  $("#keys").hidden = $("#pause").hidden = !play;
  $("#panel").hidden = play;
  $("#rules").hidden = next !== "paused";
  $("#panel").querySelector(".exit-link").hidden = next === "intro";
  if (picker) {
    if (next === "lost" || next === "paused") saveDistance();
    $(".mode-picker").hidden = next !== "intro";
    $("#modes").hidden = !["paused", "lost", "win"].includes(next);
    $("#hud").classList.toggle("infinite", play && picker.infinite);
  }
  $("#panel").scrollTop = 0;
  $("small").textContent = picker?.infinite
    ? "Infinite  /  " + picker.best
    : game.label + "  /  " + level + " of 3" + (best ? " · Best " + best : "");
  $("h1").textContent = title;
  $("p").textContent = info;
  $("#launch").textContent = action;
  $("#hud").textContent = "";
}
function pause() {
  if (mode === "play") panel("paused", "Paused", game.hud(state), "Resume");
}
$("#pause").onclick = pause;
$("#rules").onclick = () => {
  const extra =
    name === "powder"
      ? "You can also use A/D or tilt your phone. Aim near the center of each gate for a higher score."
      : "Use W or Space for thrust. A/D or tilt also steer. Both thrust and steering use fuel.";
  const rules = picker?.infinite
    ? "Steer with the arrows, A/D, touch or tilt. " +
      game.infiniteInfo +
      " The yellow bar fills before each speed increase. Your longest distance wins."
    : game.info + " " + extra;
  panel("guide", "How to play", rules, "Resume");
};
$("#launch").onclick = () => {
  if (mode === "win") level = level === 3 ? 1 : level + 1;
  if (mode !== "paused" && mode !== "guide")
    state = picker?.infinite ? game.startInfinite() : game.start(level);
  panel("play");
  acc = 0;
  tone(480);
};
$("#burn").hidden = name === "powder";
for (const btn of $("#keys").children) {
  btn.onpointerdown = (e) => {
    btn.setPointerCapture(e.pointerId);
    pressed.set(e.pointerId, btn.id);
    updateKeys();
  };
  btn.onlostpointercapture =
    btn.onpointercancel =
    btn.onpointerup =
      (e) => {
        pressed.delete(e.pointerId);
        updateKeys();
      };
}
window.onkeydown = (e) => {
  if (e.repeat && e.code === "Escape") return;
  if (e.code === "Escape") {
    if (mode === "guide") panel("paused", "Paused", game.hud(state), "Resume");
    else if (mode === "paused") $("#launch").click();
    else pause();
    return;
  }
  if (mode === "play" && bindings[e.code]) {
    e.preventDefault();
    pressed.set(e.code, bindings[e.code]);
    updateKeys();
  }
};
window.onkeyup = (e) => {
  pressed.delete(e.code);
  updateKeys();
};
window.onblur = pause;
document.onvisibilitychange = () => {
  if (document.hidden) pause();
};
window.onresize = resize;
resize();
$("#loading")?.remove();
intro();
function frame(t) {
  let dt = Math.min(0.1, (t - previous) / 1000);
  previous = t;
  if (mode !== "paused" && mode !== "guide") elapsed += dt;
  if (mode === "play") {
    const inputs = new Set(pressed.values()),
      steer = steering(inputs.has("left"), inputs.has("right"), motion.x);
    acc += dt;
    while (acc >= 1 / 120 && mode === "play") {
      acc -= 1 / 120;
      const result = game.step(state, steer, inputs.has("burn"), 1 / 120, tone);
      if (result) {
        const { win, reason, points } = result;
        if (win) {
          best = Math.max(points, best);
          try {
            localStorage[name + "Best"] = best;
          } catch {}
        }
        tone(win ? 780 : 95, 0.65);
        panel(
          win ? "win" : "lost",
          win ? (level === 3 ? "All clear!" : game.success) : game.fail,
          reason,
          win ? (level === 3 ? "Play again" : "Next stage") : "Retry",
        );
      }
    }
    if (mode === "play") {
      const hud = $("#hud"),
        status = game.hud(state);
      if (hud.textContent !== status) hud.textContent = status;
      if (state.infinite)
        hud.style.setProperty(
          "--ramp",
          (state.age % game.speedInterval) / game.speedInterval,
        );
    }
  }
  engine();
  game.draw(ctx, innerWidth, innerHeight, state, elapsed, mode === "intro");
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
