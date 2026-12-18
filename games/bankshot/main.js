import { tilt } from "../shared/tilt.js";
import {
  goals,
  perks,
  start,
  table,
  choose,
  offers,
  today,
  total,
  maxLife,
} from "./run.js";
import { launch, preview, step, resolve, dt, cleared } from "./physics.js";
import { felt, render } from "./render.js";

const $ = (id) => document.getElementById(id);
const canvas = document.querySelector("canvas"),
  c = canvas.getContext("2d");
const dialog = document.querySelector("dialog"),
  sensor = tilt("bankshot");
const touch = navigator.maxTouchPoints > 0;
let run,
  s,
  bg,
  aim,
  power,
  forecast,
  mode,
  phaseTime,
  acc,
  last,
  spin = 0,
  fx = [],
  trail = [];
let key = new Set(),
  pointer = null,
  muted = false,
  audio;
function tone(f, end, vol = 0.045, duration = 0.12) {
  if (muted) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") audio.resume();
    const osc = audio.createOscillator(),
      gain = audio.createGain(),
      t = audio.currentTime;
    osc.connect(gain).connect(audio.destination);
    osc.type = "triangle";
    osc.frequency.value = f;
    osc.frequency.exponentialRampToValueAtTime(end, t + duration);
    gain.gain.value = vol;
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.start();
    osc.stop(t + duration);
  } catch {}
}
function icon(id) {
  return '<svg viewBox="0 0 24 24"><path d="' + perks[id][2] + '"/></svg>';
}
function perk(id) {
  const [name, description] = perks[id];
  return (
    icon(id) + "<span>" + name + "<small>" + description + "</small></span>"
  );
}
function read(k) {
  try {
    return Number(localStorage.getItem("bankshot." + k)) || 0;
  } catch {
    return 0;
  }
}
function write(k, v) {
  try {
    localStorage.setItem("bankshot." + k, v);
  } catch {}
}
function status() {
  $("level").textContent =
    (run.daily ? "Daily " : run.trick ? "Trick " : "Table ") +
    run.level +
    " / " +
    total;
  $("life").textContent = "♥".repeat(run.life) + "♡".repeat(maxLife - run.life);
  $("life").setAttribute("aria-label", run.life + " hearts");
  $("score").textContent = String(run.points).padStart(5, "0") + " pts";
  $("progress").innerHTML = Array.from(
    { length: total },
    (_, i) =>
      '<span class="' +
      (i + 1 < run.level ? "done" : i + 1 === run.level ? "now" : "") +
      '"></span>',
  ).join("");
  $("shots").classList.toggle("warn", s.shots <= 0);
  $("shots").textContent =
    s.shots < 1 ? "Overtime" : s.shots + (s.shots === 1 ? " shot" : " shots");
  $("goal").textContent = goals[s.goal];
  $("build").replaceChildren();
  for (const id of run.perks) {
    const btn = document.createElement("button");
    btn.innerHTML = icon(id);
    btn.title = perks[id][0];
    btn.setAttribute("aria-label", btn.title);
    btn.onclick = menu;
    $("build").append(btn);
  }
}
function label(text, tone = "") {
  $("forecast").textContent = text;
  $("forecast").dataset.tone = tone;
}
function predict() {
  if (mode !== "aim") return;
  forecast = preview(s, aim, power);
  const { hits, stars, shots } = forecast.final;
  const details = [
    hits ? hits + (hits === 1 ? " hit" : " hits") : "",
    stars.length < s.stars.length
      ? "★ +" + (s.stars.length - stars.length)
      : "",
  ].filter(Boolean);
  details.push(
    forecast.won
      ? "Table clear"
      : forecast.hurt
        ? shots < 0
          ? "Overtime −1 ♥"
          : "Danger −1 ♥"
        : "Safe landing",
  );
  label(
    details.join("  ·  "),
    forecast.won ? "win" : forecast.hurt ? "bad" : "",
  );
}
function setPower(p) {
  if (mode !== "aim") return;
  power = p;
  for (const b of $("power").children)
    b.setAttribute("aria-pressed", String(+b.dataset.p === p));
  predict();
}
function ready() {
  mode = "aim";
  acc = 0;
  fx = [];
  trail = [];
  pointer = null;
  $("shoot").disabled = false;
  for (const b of $("power").children) b.disabled = false;
  status();
  setPower(power);
  $("hint").textContent = run.trick
    ? "Bounce off a rail or bumper before a direct hit."
    : s.shots <= 0
      ? "Clear now or collect a star to avoid overtime."
      : run.turns === 0
        ? touch
          ? "Drag to aim. Tap Shoot. Stars add a shot."
          : "Drag to aim. Space to shoot. Stars add a shot."
        : s.goal === "stars"
          ? "Stars give +1 shot. You can ignore the bots."
          : s.goal === "crown"
            ? "Take out the crowned bot. Ignore its guards."
            : "Avoid the red zones. Stars add a shot.";
}
function next() {
  s = table(run);
  bg = felt(run.level);
  power = 1;
  const target = s.goal === "stars" ? s.stars[0] : s.bots[0];
  aim =
    run.level === 1 && !run.trick
      ? Math.atan2(target.y - s.player.y, target.x - s.player.x)
      : -Math.PI / 2 + 0.22;
  ready();
}
function begin(
  daily = false,
  seed = daily ? today() : 1 + Math.floor(Math.random() * 2147483646),
  trick = false,
) {
  run = start(seed, daily, trick);
  next();
}
function shoot() {
  if (dialog.open || mode !== "aim") return;
  tone(520, 85, 0.1, 0.22);
  mode = "roll";
  forecast = null;
  acc = 0;
  pointer = null;
  $("shoot").disabled = true;
  for (const b of $("power").children) b.disabled = true;
  launch(s, aim, power);
  label("Rolling…");
}
function panel(eyebrow, title, text, items, canClose = true) {
  key.clear();
  pointer = null;
  dialog.dataset.dismiss = String(canClose);
  $("eyebrow").textContent = eyebrow;
  $("title").textContent = title;
  $("detail").innerHTML = text;
  $("actions").replaceChildren();
  for (const [html, action, style] of items) {
    const btn = document.createElement("button");
    btn.innerHTML = html;
    btn.className = style || "";
    btn.onclick = () => {
      dialog.close();
      action();
    };
    $("actions").append(btn);
  }
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
dialog.oncancel = (e) => {
  if (dialog.dataset.dismiss === "false") e.preventDefault();
};
function challenges() {
  return read("unlocked")
    ? [
        [
          "Trick shots <small>Bank first to deal direct damage. Best score " +
            read("trick") +
            "</small>",
          () => begin(false, undefined, true),
        ],
      ]
    : [];
}
function menu() {
  if (dialog.open) return;
  const build = run.perks
    .map((id) => '<div class="perk">' + perk(id) + "</div>")
    .join("");
  const dailyBest = read("date") === today() ? read("daily") : 0;
  panel(
    "Table " + run.level + " / " + total,
    "Run menu",
    "Best score <b>" +
      read("best") +
      "</b> · Daily best <b>" +
      dailyBest +
      "</b>" +
      build,
    [
      ["Resume", () => {}, "go"],
      ["How to play", help],
      ...challenges(),
      [
        "Daily table <small>Restart on today’s shared layout</small>",
        () => begin(true),
      ],
      ["New run <small>Start over with fresh tables</small>", () => begin()],
    ],
  );
}
function help() {
  panel(
    "Bankshot / Field guide",
    "How to play",
    "<p><b>Aim from the white ball.</b> Tap or drag anywhere on the table, or use ← →. Pick Soft, Mid or Max with 1–3. Press Shoot or Space. On a phone, Tilt rotates your aim.</p>" +
      "<p><b>Look for a safe landing.</b> The dots show your path. Red zones show where surviving bots fire after the shot. Passing through is safe. Landing there costs one heart.</p>" +
      "<p><b>Smash bots together.</b> Each hit removes a pip. Lasers switch axes, purple mines blast a circle and blue snipers target your starting spot. Chain hits to score more.</p>" +
      "<p><b>Gold stars give an extra shot.</b> In overtime each shot costs a heart unless you clear the table or regain a shot. Clear five tables to win.</p>",
    [["Got it", () => {}, "go"]],
  );
}
function end(won) {
  const recordKey = run.trick ? "trick" : "best";
  const record = read(recordKey);
  const unlocked = won && !read("unlocked");
  if (won) write("unlocked", 1);
  write(recordKey, Math.max(run.points, record));
  if (run.daily) {
    const prior = read("date") === run.seed ? read("daily") : 0;
    write("daily", Math.max(prior, run.points));
    write("date", run.seed);
  }
  panel(
    (run.daily ? "Daily / " : "") + "Table " + run.level + " of 5",
    won ? "King defeated" : "Out of hearts",
    "<b>" +
      run.points +
      " points</b>" +
      (run.points > record ? " · New best!" : "") +
      "<br>" +
      run.turns +
      " shots · Best combo ×" +
      run.combo +
      "<p>" +
      (unlocked
        ? "Trick shots unlocked! Bounce off a rail or bumper before your ball can hurt a bot."
        : won
          ? "Try a new set of powers or chase a better score on the same layout."
          : "Line up a bank shot. Look for a safe landing before you fire.") +
      "</p>",
    [
      ["New run", () => begin(), "go"],
      ...challenges(),
      ["Retry these tables", () => begin(run.daily, run.seed, run.trick)],
      ["Daily table", () => begin(true)],
    ],
    false,
  );
}
function finishShot() {
  const { won, hurt } = resolve(run, s);
  status();
  if (hurt) tone(160, 36, 0.16, 0.4);
  if (!run.life) {
    mode = "over";
    end(false);
    return;
  }
  if (!won) {
    ready();
    return;
  }
  mode = "over";
  tone(620, 1450, 0.09, 0.5);
  if (run.level === total) {
    end(true);
    return;
  }
  const upcoming = table({ ...run, level: run.level + 1 });
  panel(
    "Table " + run.level + " clear · " + run.points + " pts",
    "Pick an upgrade",
    "Next up · <b>" + goals[upcoming.goal] + "</b>",
    offers(run).map((id) => [
      perk(id),
      () => {
        choose(run, id);
        tone(480, 800);
        next();
      },
      "perk",
    ]),
    false,
  );
}
function effects(e) {
  const { kind, x, y } = e;
  if (kind === "arc" || kind === "blast") {
    fx.push({ ...e, life: 1 });
    return;
  }
  if (kind === "rail" || kind === "pin") tone(kind === "pin" ? 680 : 320, 128);
  else {
    const star = kind === "star";
    tone(star ? 1030 : 260 + 65 * s.hits, star ? 1460 : 72, 0.12, 0.22);
    const text =
      kind === "block"
        ? "Bank first"
        : star
          ? "★ +1"
          : e.amount > 1
            ? "−" + e.amount
            : s.hits > 1
              ? "×" + s.hits
              : "−1";
    fx.push({ kind: "text", life: 1, text, x, y, id: e.id });
    label(
      s.hits + (s.hits === 1 ? " hit" : " hits") + "  ·  +" + s.value + " pts",
      "win",
    );
  }
  for (let i = 0; i < (kind === "rail" ? 5 : 15); i++) {
    const a = Math.random() * Math.PI * 2,
      v = 30 + Math.random() * 160;
    fx.push({
      x,
      y,
      life: 1,
      r: Math.random() * 3 + 1,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      color: i % 2 ? "#ffce52" : "#fff2ce",
    });
  }
}
function advance() {
  const before = s.hits;
  const done = step(s);
  if (s.tick % 2 === 0) {
    trail.push({ x: s.player.x, y: s.player.y });
    if (trail.length > 13) trail.shift();
  }
  spin += s.player.vx * dt * 0.05;
  for (const e of s.events) effects(e);
  if (done) {
    trail = [];
    mode = cleared(s) ? "clear" : "fire";
    phaseTime = 0.48;
    label(
      mode === "clear" ? "Table clear!" : "Bots firing…",
      mode === "clear" ? "win" : "bad",
    );
  } else if (before !== s.hits) acc = 0;
}
function rotate(elapsed) {
  if (pointer !== null) return;
  const axis =
    Number(key.has("ArrowRight") || key.has("KeyD")) -
    Number(key.has("ArrowLeft") || key.has("KeyA"));
  const turn = axis || sensor.x;
  if (turn) {
    aim += elapsed * turn * (key.has("ShiftLeft") ? 0.38 : 2.1);
    predict();
  }
}
function frame(now) {
  const elapsed = Math.min(0.055, (now - (last ?? now)) * 0.001);
  last = now;
  if (!dialog.open) {
    if (mode === "aim") rotate(elapsed);
    else if (mode === "roll") {
      acc += elapsed;
      while (acc >= dt && mode === "roll") {
        acc -= dt;
        advance();
      }
    } else if (mode !== "over") {
      phaseTime -= elapsed;
      if (phaseTime <= 0) finishShot();
    }
    fx = fx.filter((f) => {
      f.life -= elapsed * (f.kind === "text" ? 1.6 : 2.8);
      if (f.vx !== undefined) {
        f.x += f.vx * elapsed;
        f.y += f.vy * elapsed;
      }
      return f.life > 0;
    });
    render(c, bg, s, forecast, mode, fx, now / 1000, spin, trail);
  }
  requestAnimationFrame(frame);
}
function steer(e) {
  if (pointer !== e.pointerId || mode !== "aim") return;
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) * 400) / rect.width - s.player.x;
  const y = ((e.clientY - rect.top) * 540) / rect.height - s.player.y;
  if (Math.hypot(x, y) > 6) {
    aim = Math.atan2(y, x);
    predict();
  }
}
canvas.onpointerdown = (e) => {
  if (mode !== "aim" || pointer !== null) return;
  pointer = e.pointerId;
  canvas.setPointerCapture(pointer);
  steer(e);
};
canvas.onpointermove = steer;
canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
  if (pointer === e.pointerId) pointer = null;
};
window.onkeydown = (e) => {
  if (dialog.open || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === "Escape" && !e.repeat) {
    e.preventDefault();
    menu();
    return;
  }
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) shoot();
  }
  if (e.code === "ArrowRight" || e.code === "ArrowLeft") e.preventDefault();
  if (["Digit1", "Digit2", "Digit3"].includes(e.code))
    setPower(Number(e.code.at(-1)) - 1);
  key.add(e.code);
};
window.onkeyup = (e) => key.delete(e.code);
window.onblur = () => {
  key.clear();
  pointer = null;
};
document.onvisibilitychange = () => {
  if (document.hidden && !dialog.open && mode !== "aim") menu();
};
$("menu").onclick = menu;
$("help").onclick = help;
$("shoot").onclick = shoot;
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
  if (!muted) tone(600, 800);
};
for (const b of $("power").children) b.onclick = () => setPower(+b.dataset.p);
begin();
requestAnimationFrame(frame);
