import { addExit } from "../shared/exit.js";
import { tilt } from "../shared/tilt.js";
import {
  create,
  advance,
  balls,
  clamp,
  courts,
  moveGuards,
  pose,
  possession,
  provoke,
  score,
  today,
  swipeLength,
} from "./run.js?v=hoops1";
import { aim, step, dt } from "./physics.js?v=hoops1";
import { renderer } from "./render.js?v=hoops1";
const $ = (id) => document.getElementById(id),
  canvas = $("court"),
  scene = renderer(canvas);
const dialog = document.querySelector("dialog");
const sensor = tilt("bankshot");
const touch = navigator.maxTouchPoints > 0;
const names = {
  tour: "Street tour",
  daily: "Daily run",
  free: "Shootaround",
  called: "Called shots",
};
const rand = () => Math.floor(Math.random() * 2147483646) + 1;
let run,
  s,
  b,
  control,
  phase,
  acc = 0,
  elapsed = 0,
  last,
  fx = [],
  keys = new Set(),
  result;
let audio,
  muted = false;
function tone(a, z, dur = 0.13, vol = 0.09, shape = "triangle") {
  if (muted) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
    const osc = audio.createOscillator(),
      g = audio.createGain(),
      t = audio.currentTime;
    osc.type = shape;
    osc.connect(g).connect(audio.destination);
    osc.frequency.value = a;
    osc.frequency.exponentialRampToValueAtTime(z, t + dur);
    g.gain.value = vol;
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.start(t);
    osc.stop(t + dur);
  } catch {}
}
function swish() {
  if (muted || !audio) return;
  const n = Math.round(audio.sampleRate * 0.28);
  const buffer = audio.createBuffer(1, n, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < n; i++)
    data[i] =
      (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / n) * (1 - i / n);
  const noise = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain();
  noise.buffer = buffer;
  filter.type = "bandpass";
  filter.frequency.value = 3400;
  filter.frequency.exponentialRampToValueAtTime(950, audio.currentTime + 0.26);
  gain.gain.value = 0.32;
  noise.connect(filter).connect(gain).connect(audio.destination);
  noise.start();
}
function read(k) {
  try {
    return +localStorage.getItem("street." + k) || 0;
  } catch {
    return 0;
  }
}
function write(k, v) {
  try {
    localStorage.setItem("street." + k, v);
  } catch {}
}
function panel(caption, heading, copy, items, dismiss = true) {
  reset();
  $("caption").textContent = caption;
  $("heading").textContent = heading;
  $("copy").innerHTML = copy;
  $("actions").replaceChildren();
  dialog.dataset.dismiss = String(dismiss);
  for (const [name, action] of items) {
    const btn = document.createElement("button");
    btn.textContent = name;
    btn.onclick = () => {
      dialog.close();
      action?.();
    };
    $("actions").append(btn);
  }
  addExit($("actions"));
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
dialog.oncancel = (e) => {
  if (dialog.dataset.dismiss === "false") e.preventDefault();
};
function called() {
  panel(
    "Survival / Three lives",
    "Called shots",
    "Make the trick shown before each shot. A miss or the wrong trick costs one life. Score four calls to bring in wind and eight for a double team.<p><b>Fake</b> means tap, wait for the defender to start landing, then release your shot. For a <b>swish</b>, avoid both glass and rim.</p>Best run · " +
      read("called") +
      " calls",
    [
      ["Start challenge", () => begin("called")],
      ["Back", pause],
    ],
    false,
  );
}
function pause() {
  if (dialog.open) return;
  panel(
    names[run.mode] + "  /  " + courts[run.level].name,
    "Time out",
    "Best tour <b>" +
      read("tour") +
      "</b> · Daily best <b>" +
      (read("date") === today() ? read("daily") : 0) +
      "</b>",
    [
      ["Resume"],
      ["How to play", guide],
      ["New street tour", () => begin()],
      ["Called shots · three lives", called],
      ["Daily run · same shots for everyone", () => begin("daily")],
      ["Shootaround · unlimited shots", () => begin("free")],
    ],
  );
}
function guide() {
  panel(
    "Bankshot / Street basketball",
    "How to play",
    "<p><b>Swipe up</b> anywhere and release on green for a swish or gold for a bank. Drag sideways to center the dot. Desktop players can hold and release Space, and aim with ← →.</p>" +
      "<p><b>Fake</b> with a tap or F. Bait the defender into a jump and shoot as they land. Choose <b>Rainbow</b> or R for a higher arc. Two regular baskets recharge it.</p>" +
      "<p>Beat each court’s target in six attempts. Buckets earn 2 points, or 3 from deep. Swishes, banks, rainbows, successful fakes and streaks of three or more add a point each.</p>" +
      "<p>The shot clock starts on your first move. On a phone, enable Tilt and lean left or right to aim into the wind.</p>",
    [["Resume"], ["Back to pause", pause]],
  );
}
function reset() {
  keys.clear();
  control = {
    side: 0,
    adjust: 0,
    active: false,
    power: 0,
    pointer: null,
    held: 0,
    moveX: 0,
  };
}
function updateScore() {
  const level = courts[run.level],
    free = run.mode === "free";
  $("pts").textContent = run.points;
  $("target").textContent = free ? "" : "/" + level.target;
  $("mode").textContent =
    names[run.mode] + (free ? "" : "  ·  " + (run.level + 1) + "/3");
  $("name").textContent = level.name;
  $("shots").innerHTML = free
    ? run.made + " / " + run.taken + " made"
    : Array.from(
        { length: balls },
        (_, i) => '<span class="' + (i < run.shot ? "spent" : "") + '"></span>',
      ).join("");
  $("shots").setAttribute(
    "aria-label",
    free ? "Unlimited shots" : balls - run.shot + " shots left",
  );
  if (s.call) {
    $("mode").textContent = "Called shots";
    $("name").textContent = s.call;
    $("pts").textContent = run.hits;
    $("target").textContent = "";
    $("shots").textContent = "♥ ".repeat(run.lives);
    $("shots").setAttribute("aria-label", run.lives + " lives");
  }
  $("weather").hidden = !s.wind;
  $("weather").textContent =
    "Wind " +
    (s.wind > 0 ? "→" : "←") +
    "  ·  Aim " +
    (s.wind > 0 ? "left" : "right");
  $("streak").hidden = run.chain < 2;
  $("streak").textContent = run.chain + " IN A ROW";
  $("rainbow").disabled = phase !== "ready" || run.charge < 2;
  $("rainbow").setAttribute("aria-pressed", String(run.rainbow));
  $("energy").style.setProperty("--charge", run.charge * 50 + "%");
  $("fake").disabled = phase !== "ready";
}
function nextBall() {
  phase = "ready";
  b = null;
  s = possession(run);
  fx = [];
  acc = 0;
  reset();
  $("feedback").hidden = true;
  updateScore();
}
function begin(mode = "tour", seed = mode === "daily" ? today() : rand()) {
  run = create(seed, mode);
  nextBall();
}
function endCourt() {
  if (run.mode === "called") {
    write("called", Math.max(run.hits, read("called")));
    panel(
      "Called shots / Survival",
      "Out of lives",
      "Tricks made <b>" +
        run.hits +
        "</b> · Personal best <b>" +
        read("called") +
        "</b><p>Tap to fake, release on green for a swish, or on gold to play the glass.</p>",
      [
        ["Try again", () => begin("called")],
        ["Street tour", () => begin()],
        ["Shootaround", () => begin("free")],
      ],
      false,
    );
    return;
  }
  const win = result.pass && run.level === 2;
  if (!result.pass || win) {
    if (run.mode === "daily" && read("date") !== run.seed) {
      write("date", run.seed);
      write("daily", 0);
    }
    write(run.mode, Math.max(read(run.mode), run.total));
  }
  const heading = !result.pass
    ? "Time to regroup"
    : win
      ? "Court champ"
      : "Court cleared";
  const info =
    run.points +
    " of " +
    courts[run.level].target +
    " points · " +
    run.made +
    "/" +
    run.taken +
    " made overall<br>Best streak " +
    run.peak +
    " · Total " +
    run.total +
    " points";
  if (result.pass && !win) {
    const upcoming = courts[run.level + 1];
    panel(
      courts[run.level].name,
      heading,
      info +
        "<p><b>" +
        upcoming.name +
        "</b> · " +
        upcoming.target +
        " points in six shots.</p>" +
        upcoming.info,
      [
        [
          "Next court",
          () => {
            advance(run);
            nextBall();
          },
        ],
      ],
      false,
    );
  } else {
    panel(
      names[run.mode] + " / " + courts[run.level].name,
      heading,
      info +
        "<p>" +
        (win
          ? "All three courts cleared. Try a fresh run or improve your score."
          : "Tap to fake, then let the defender land before you shoot.") +
        "</p>",
      [
        ["Run it back", () => begin(run.mode, run.seed)],
        ["New street tour", () => begin()],
        ["Daily run", () => begin("daily")],
        ["Shootaround", () => begin("free")],
      ],
      false,
    );
  }
}
function fake() {
  if (phase !== "ready" || dialog.open || s.age < (s.fakeAt ?? -3) + 1.24)
    return;
  run.started = true;
  provoke(s);
  s.fakeAt = s.age;
  reset();
  tone(225, 71, 0.17);
}
function rainbow() {
  if (phase !== "ready" || dialog.open || run.charge < 2) return;
  run.rainbow = !run.rainbow;
  updateScore();
  tone(360, run.rainbow ? 960 : 230, 0.23);
}
function charge() {
  if (dialog.open || phase !== "ready" || control.active) return;
  run.started = true;
  control.active = true;
  control.held = 0;
  provoke(s);
}
function release() {
  if (!control.active || phase !== "ready" || dialog.open) return;
  control.active = false;
  control.pointer = null;
  if (control.power < 0.24) {
    fake();
    control.power = 0;
    return;
  }
  s.launched = true;
  s.fooled =
    s.age - (s.fakeAt ?? -3) < 1.8 &&
    s.guards.some((g) => {
      const { elapsed } = pose(s, g);
      return elapsed > 0.68 && elapsed < 1.55;
    });
  b = aim(s, control.power, control.side, run.rainbow);
  if (run.rainbow) run.charge = 0;
  run.rainbow = false;
  phase = "flight";
  updateScore();
  tone(380, 70, 0.28, 0.06);
}
function feedback() {
  if (phase === "result") return;
  result = score(run, s, b);
  phase = "result";
  elapsed = 0;
  updateScore();
  const f = $("feedback");
  f.hidden = false;
  f.innerHTML =
    result.labels[0] +
    (result.pts ? " +" + result.pts : "") +
    "<span>" +
    result.labels.slice(1).join("  ·  ") +
    "</span>";
  if (b.made) swish();
  if (result.pts) {
    tone(640, 1340, 0.3);
    tone(950, 1800, 0.42, 0.035);
    for (let i = 0; i < 42; i++) {
      fx.push({
        x: 0,
        y: 0,
        life: 0.69 + Math.random() * 0.32,
        vx: Math.random() * 410 - 205,
        vy: -Math.random() * 275,
        color: ["#ffbb33", "#fff1bc", "#58ffdc", "#ff5655"][i % 4],
      });
    }
  } else tone(123, 52, 0.34);
}
function advanceStep() {
  moveGuards(s, dt);
  for (const f of fx) {
    f.life -= dt;
    f.vy += dt * 490;
    f.x += dt * f.vx;
    f.y += dt * f.vy;
  }
  if (phase === "ready") {
    if (run.started && run.mode !== "free") {
      s.clock = Math.max(0, s.clock - dt);
      if (!s.clock) {
        reset();
        s.launched = true;
        b = { timeout: true, done: true };
        feedback();
        return;
      }
    }
    control.adjust = clamp(
      control.adjust +
        dt *
          0.65 *
          (Number(key("ArrowRight", "KeyD")) -
            Number(key("ArrowLeft", "KeyA"))),
      -0.85,
      0.85,
    );
    control.side = clamp(
      control.adjust + control.moveX + (sensor.active ? sensor.x * 0.76 : 0),
      -1,
      1,
    );
    if (control.active && control.pointer === null) {
      control.held += dt;
      control.power = 1 - Math.abs(1 - (control.held % 2));
    }
  } else if (phase === "flight" || (phase === "result" && !b.done)) {
    const wasBoard = b.glass,
      wasIron = b.rim;
    step(s, b);
    if (!wasBoard && b.glass) tone(165, 51, 0.11, 0.19);
    if (!wasIron && b.rim) tone(780, 350, 0.16, 0.09, "sine");
    if (phase === "flight" && (b.made || b.blocked || b.done)) {
      if (b.blocked) s.flash = 0.55;
      feedback();
    }
  }
  if (phase === "result") {
    elapsed += dt;
    if (elapsed > (b.made ? 1.12 : 0.93)) {
      if (result.done) {
        phase = "between";
        endCourt();
      } else nextBall();
    }
  }
}
const key = (a, b) => keys.has(a) || keys.has(b);
function label(id, text) {
  if ($(id).textContent !== text) $(id).textContent = text;
}
function hud() {
  const timer = Math.max(0, Math.ceil(s.clock));
  label("clock", run.mode === "free" ? "∞" : String(timer).padStart(2, "0"));
  $("clock").classList.toggle("urgent", timer <= 3);
  const power = control.power;
  let action = touch ? "Swipe up to shoot" : "Drag up to shoot",
    hint = touch
      ? "Release on green or gold"
      : "Or hold Space · release on green or gold";
  if (run.rainbow) action = "Rainbow ready";
  if (s.far) action = "Deep three";
  if (s.wind) hint = "Center the dot on the rim";
  if (run.shot && !s.wind) hint = "Tap to fake a shot";
  if (s.age - (s.fakeAt ?? -3) < 1.42) {
    action = "Pump fake";
    hint = "Shoot as they land";
  }
  if (control.active) {
    action =
      power < 0.585
        ? "More power"
        : power <= 0.66
          ? "Swish"
          : power < 0.81
            ? "More for glass"
            : power < 0.915
              ? "Bank shot"
              : "Too strong";
    hint = "Release to shoot";
  }
  if (s.call && phase === "ready" && !control.active) {
    action = s.call;
    hint = s.call.includes("Fake")
      ? "Fake, wait, then shoot"
      : s.call.includes("Rainbow")
        ? "Arm Rainbow, then shoot"
        : s.call === "Bank"
          ? "Release on gold"
          : "Release on green";
  }
  if (phase !== "ready") {
    action = phase === "result" ? "" : b.rainbow ? "Rainbow" : "In the air";
    hint = "";
  }
  label("advice", action);
  label("hint", hint);
  $("advice").style.color =
    control.active && action === "Swish"
      ? "#74ffe4"
      : control.active && action === "Bank shot"
        ? "#ffbf46"
        : "";
}
function frame(now) {
  const delta = Math.min(0.08, (now - (last ?? now)) / 1000);
  last = now;
  if (!dialog.open) {
    acc += delta;
    while (acc >= dt && !dialog.open) {
      acc -= dt;
      advanceStep();
    }
    const fakeAge = s.age - (s.fakeAt ?? -5);
    scene.draw(
      s,
      b?.timeout ? null : b,
      run,
      fakeAge < 0.33 && !control.active && !b
        ? { ...control, power: Math.sin((fakeAge / 0.33) * Math.PI) }
        : control,
      now * 0.001,
      fx,
    );
    hud();
  }
  requestAnimationFrame(frame);
}
function drag(e) {
  if (e.pointerId !== control.pointer || phase !== "ready") return;
  const dy = control.y - e.clientY,
    dx = e.clientX - control.x;
  control.power = clamp(dy / swipeLength(innerWidth, innerHeight), 0, 1);
  control.moveX =
    (Math.sign(dx) * Math.max(0, Math.abs(dx) - 7)) /
    Math.min(240, innerWidth * 0.43);
  control.side = clamp(
    control.adjust + control.moveX + (sensor.active ? sensor.x * 0.76 : 0),
    -1,
    1,
  );
}
canvas.onpointerdown = (e) => {
  if (phase !== "ready" || control.active || e.button > 0) return;
  charge();
  control.pointer = e.pointerId;
  control.x = e.clientX;
  control.y = e.clientY;
  canvas.setPointerCapture(e.pointerId);
  drag(e);
};
canvas.onpointermove = drag;
canvas.onpointerup = (e) => {
  if (e.pointerId === control.pointer) {
    drag(e);
    release();
  }
};
canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
  if (e.pointerId === control.pointer) reset();
};
window.onkeydown = (e) => {
  if (dialog.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === "Escape") {
    e.preventDefault();
    if (!e.repeat) pause();
    return;
  }
  if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault();
  if (e.repeat) return;
  if (e.code === "Space") charge();
  if (e.code === "KeyF") fake();
  if (e.code === "KeyR") rainbow();
  keys.add(e.code);
};
window.onkeyup = (e) => {
  keys.delete(e.code);
  if (e.code === "Space" && control.pointer === null) release();
};
window.onblur = () => {
  if (run.started) pause();
  else reset();
};
document.onvisibilitychange = () => {
  if (document.hidden && run.started) pause();
};
window.onresize = scene.resize;
$("fake").onclick = fake;
$("rainbow").onclick = rainbow;
$("pause").onclick = pause;
$("sound").onclick = () => {
  muted = !muted;
  $("sound").setAttribute("aria-pressed", String(!muted));
  $("sound")
    .querySelector("path")
    .setAttribute(
      "d",
      "M3 10h4l5-5v14l-5-5H3z" +
        (muted ? "M16 9l6 6m0-6-6 6" : "M16 8q4 4 0 8m3-11q7 7 0 14"),
    );
  if (!muted) tone(570, 920);
};
begin();
requestAnimationFrame(frame);
