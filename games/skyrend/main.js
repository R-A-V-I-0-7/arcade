import {
  $,
  read,
  save,
  today,
  clamp,
  controls,
  screenCanvas,
  soundscape,
  panel,
} from "../shared/arc.js";
import {
  dt,
  voyage,
  battle,
  titans,
  offers,
  ascend,
  step,
  parry,
  cooldown,
  relics,
  aligned,
  inReach,
} from "./flight.js";
import { area, paint, menu, particles } from "./paint.js";
const canvas = $("world"),
  screen = screenCanvas(canvas),
  audio = soundscape("skyrend"),
  input = controls("skyrend", pause);
const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
const randomSeed = () => 1 + Math.floor(Math.random() * 2147483646);
let run,
  s,
  fx = [],
  t = 0,
  last = 0,
  acc = 0,
  ended = 0,
  shake = 0,
  drag = null,
  hintTime = 0,
  beat = 0;
function home() {
  s = run = null;
  drag = null;
  input.clear();
  $("home").hidden = false;
  $("hud").hidden = $("pause").hidden = true;
}
function guide() {
  panel(
    "Rider’s guide",
    "How to fly",
    "<b>Drag anywhere</b> to steer, use your arrow keys or enable Tilt. Only the white stone on your dragon can be hit. Wings are safe.<p><b>Fly under the titan.</b> Your dragon breathes fire automatically. Line up with its glowing eye to deal damage.</p><p><b>Pulse</b> with Space or the button just before red fireballs reach you. Watch for the gold ring. Each pulse lasts half a second. Near misses shorten the cooldown. Leave red lanes before lightning strikes.</p>Defeat three titans to clear the trial, then keep flying for a higher score.",
    [
      ["Take flight", () => start(), "primary"],
      ["Main menu", home],
    ],
    home,
  );
}
function start(daily = false, seed = daily ? today() : randomSeed()) {
  run = voyage(seed, daily);
  begin();
}
function icon(k) {
  return '<svg viewBox="0 0 24 24"><path d="' + relics[k][2] + '"/></svg>';
}
function begin() {
  s = battle(run);
  fx = [];
  shake = ended = acc = beat = 0;
  drag = null;
  input.clear();
  $("hud").hidden = $("pause").hidden = false;
  $("home").hidden = true;
  $("title").textContent = titans[s.index].name;
  $("stage").textContent =
    (run.daily ? "Daily · " : "") +
    "Titan " +
    (run.round + 1) +
    " · " +
    titans[s.index].title;
  $("items").innerHTML = run.build.map(icon).join("");
  $("message").textContent = "";
  hintTime = 0;
  audio.chord([147, 220, 294, 440], 0.105);
  hud();
}
function pause() {
  if ($("modal").open || !s || s.result) return;
  input.clear();
  drag = null;
  panel(
    "Flight paused",
    "Above the isles",
    "Stay under the enemy eye to breathe fire. Press <b>Pulse</b> to reflect nearby red shots. Drag, tilt or use arrow keys to dodge. Your wings are safe.<p>Best score · " +
      read("skyrend.best") +
      "</p>" +
      run.build
        .map((k) => "<b>" + relics[k][0] + "</b> · " + relics[k][1])
        .join("<br>"),
    [
      ["Resume", input.clear, "primary"],
      ["Restart this flight", () => start(run.daily, run.seed)],
      ["Main menu", home],
    ],
    input.clear,
  );
}
function reward() {
  const next = offers(run);
  if (!next.length) {
    ascend(run);
    begin();
    return;
  }
  panel(
    "Titan " + (run.round + 1) + " defeated",
    "Choose a relic",
    "Recover one heart and keep a new power for the rest of this flight.",
    next.map((k) => [
      icon(k) + "<span><b>" + relics[k][0] + "</b>" + relics[k][1] + "</span>",
      () => {
        ascend(run, k);
        begin();
      },
      "relic",
    ]),
  );
}
function finish() {
  const won = s.result === "won";
  save("skyrend.best", Math.max(run.score, read("skyrend.best")));
  if (run.daily) {
    if (read("skyrend.date") !== run.seed) {
      save("skyrend.date", run.seed);
      save("skyrend.daily", 0);
    }
    save("skyrend.daily", Math.max(read("skyrend.daily"), run.score));
  }
  if (won && s.index !== 2) {
    reward();
    return;
  }
  const count = run.round + Number(won);
  const body =
    "<b>" +
    run.score +
    " points</b> · " +
    run.reflected +
    " reflected<br>" +
    count +
    (count === 1 ? " titan" : " titans") +
    " defeated · Best " +
    read(run.daily ? "skyrend.daily" : "skyrend.best") +
    (won
      ? "<p>The isles are safe. Continue into the storm with your relics and face stronger titans.</p>"
      : "<p>Fireballs come back at the titan if you pulse just before impact. Get clear of bright red lanes.</p>");
  const actions = won
    ? [["Fly into the storm", reward, "primary"]]
    : [["Retry this flight", () => start(run.daily, run.seed), "primary"]];
  actions.push(["New flight", () => start()], ["Main menu", home]);
  panel(
    run.daily ? "Daily flight" : "Skyborne trials",
    won ? "Skybreaker" : "Wings down",
    body,
    actions,
    home,
  );
}
function pulse() {
  if (s && !$("modal").open) parry(s);
}
function message(text, duration = 0.47) {
  $("message").textContent = text;
  hintTime = t + duration;
}
function events() {
  for (const e of s.events) {
    if (!reduced || !["graze", "fire", "hit"].includes(e.kind))
      particles(fx, e);
    switch (e.kind) {
      case "reflect":
        audio.note(455 + (e.n % 7) * 68, 0.28, 0.075, 1120);
        message(
          s.volleyReturns > 1 ? s.volleyReturns + " returned!" : "Reflected!",
        );
        break;
      case "cast":
        audio.note(190, 0.28, 0.052, 55);
        break;
      case "hit":
        audio.note(123, 0.13, 0.034, 55, "triangle");
        break;
      case "hurt":
        shake = 1;
        audio.note(110, 0.46, 0.15, 26, "triangle");
        message("−1 heart");
        break;
      case "graze":
        audio.note(760, 0.12, 0.027, 1200);
        break;
      case "pulse":
        shake = 0.36;
        audio.note(110, 0.42, 0.13, 770);
        break;
      case "won":
        shake = 1;
        audio.chord([330, 494, 659, 831, 988], 0.104);
        message("Titan fallen", 1.26);
        break;
      case "lost":
        audio.chord([294, 220, 147, 110], 0.15);
        message("Wings down", 1.1);
        break;
    }
  }
  s.events.length = 0;
}
function hud() {
  const life = "♥".repeat(s.life) + "♡".repeat(s.max - s.life);
  if ($("life").textContent !== life) $("life").textContent = life;
  $("bar").style.transform = "scaleX(" + s.boss.hp / s.boss.cap + ")";
  $("points").textContent = s.reflected + " returned";
  $("pulse").style.setProperty(
    "--fill",
    100 * (1 - s.charge / cooldown(s)) + "%",
  );
  $("pulse").disabled = !!(s.charge > 0 || s.result);
  $("ready").textContent = s.charge > 0 ? s.charge.toFixed(1) + "s" : "Pulse";
  $("message").hidden = t > hintTime;
  let hint =
    s.time < 2.5 && run.round === 0
      ? "Drag or tilt to steer"
      : s.time < 6 && run.round === 0
        ? "Pulse to return red shots"
        : !aligned(s)
          ? "Align with the eye"
          : "Auto fire";
  const ready = inReach(s);
  $("pulse").classList.toggle("close", ready);
  if (ready) hint = "Pulse now!";
  if (s.beams.length) hint = "Dodge the red lanes";
  if (s.result) hint = "";
  if ($("hint").textContent !== hint) $("hint").textContent = hint;
}
function frame(now) {
  const delta = Math.min(0.064, (now - (last ?? now)) / 1000);
  last = now;
  if (!$("modal").open) {
    const { c, w, h } = screen;
    t += delta;
    if (!s) {
      menu(c, w, h, reduced ? 0 : t);
    } else {
      acc += delta;
      if (s.result) {
        ended += delta;
        if (ended > 1.24) finish();
      } else {
        while (acc >= dt && !s.result) {
          const move = drag
            ? {
                x: clamp((drag.x - s.player.x) * 16, -1, 1),
                y: clamp((drag.y - s.player.y) * 16, -1, 1),
              }
            : input.get();
          step(s, move.x, move.y);
          acc -= dt;
        }
        events();
        if (!s.result && s.time >= beat * 0.34) {
          const scale = [110, 165, 220, 165, 130.81, 196, 246.94, 196];
          const pitch =
            scale[beat % 8] * (s.index === 1 ? 1.12 : s.index === 2 ? 0.9 : 1);
          audio.note(pitch, 0.45, 0.034, pitch, "triangle");
          if (beat % 2 === 0) audio.note(pitch / 2, 0.62, 0.05);
          beat++;
        }
      }
      shake = reduced ? 0 : Math.max(0, shake - delta * 3.25);
      fx = fx.filter((q) => {
        q.life -= delta;
        q.x += delta * q.vx;
        q.y += delta * q.vy;
        q.r += delta * 0.55;
        return q.life > 0;
      });
      paint(c, w, h, s, t, fx, shake, reduced);
      hud();
    }
  }
  requestAnimationFrame(frame);
}
canvas.onpointerdown = (e) => {
  if (!s || s.result || drag) return;
  drag = {
    id: e.pointerId,
    x: s.player.x,
    y: s.player.y,
    lastX: e.clientX,
    lastY: e.clientY,
  };
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (e.pointerId !== drag?.id) return;
  const { width, height } = area(screen.w, screen.h);
  drag.x = clamp(
    drag.x + ((e.clientX - drag.lastX) * 1.33) / width,
    0.052,
    0.948,
  );
  drag.y = clamp(
    drag.y + ((e.clientY - drag.lastY) * 1.33) / height,
    0.364,
    0.932,
  );
  drag.lastX = e.clientX;
  drag.lastY = e.clientY;
};
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (e.pointerId === drag?.id) drag = null;
};
$("pulse").onpointerdown = (e) => {
  e.preventDefault();
  pulse();
};
$("pulse").onclick = (e) => {
  if (e.detail === 0) pulse();
};
window.addEventListener("keydown", (e) => {
  if (!e.repeat && e.code === "Space") pulse();
});
$("launch").onclick = () => start();
$("daily").onclick = () => start(true);
$("guide").onclick = guide;
home();
requestAnimationFrame(frame);
