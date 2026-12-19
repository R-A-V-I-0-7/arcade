import { tilt } from "../shared/tilt.js";
tilt("peak");
import {
  active,
  shift,
  step,
  order,
  cancel,
  respond,
  upgrades,
  duration,
} from "./shift.js";
import { incidents } from "./incidents.js";
import { createBoard } from "./board.js";
import { device, parts } from "./hardware.js";
const $ = (id) => document.getElementById(id),
  paint = createBoard($("map").getContext("2d")),
  dialog = document.querySelector("dialog");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let s,
  running,
  started,
  remaining,
  deadline,
  change,
  clock = 0,
  audio,
  sound = false,
  lastAlert = "";
const stamp = (t) =>
  [Math.floor(t / 60), t % 60].map((n) => String(n).padStart(2, "0")).join(":");
function tone() {
  if (!sound) return;
  const o = audio.createOscillator(),
    a = audio.createGain();
  o.connect(a).connect(audio.destination);
  o.frequency.value = 640;
  a.gain.value = 0.07;
  a.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.32);
  o.start();
  o.stop(audio.currentTime + 0.33);
}
$("audio").onclick = () => {
  try {
    audio ??= new AudioContext();
    audio.resume();
    sound = !sound;
    $("audio").textContent = sound ? "Sound on" : "Sound off";
    tone();
  } catch {
    $("audio").textContent = "No audio";
  }
};
function start() {
  s = shift();
  started = false;
  remaining = 1000;
  running = false;
  change = null;
  lastAlert = "";
  const preview = shift();
  step(preview);
  s.row = preview.row;
  render();
}
function toggle() {
  if (s.done) return report();
  started = true;
  if (running) remaining = Math.max(0, deadline - performance.now());
  else deadline = performance.now() + remaining;
  running = !running;
  render();
}
function pause() {
  if (!running || dialog.open) return;
  modal(
    "Shift paused",
    "<p>The clock, incidents and rollouts are frozen. You can also review the board before resuming.</p>",
  );
  $("rules").hidden = false;
}
$("start").onclick = () => (running ? pause() : toggle());
$("rules").onclick = () => $("help").click();
document.addEventListener("visibilitychange", () => {
  if (document.hidden && running) toggle();
});
document.onkeydown = (e) => {
  if (e.code === "Escape" && !e.repeat && !dialog.open && running) {
    e.preventDefault();
    pause();
  }
};
function modal(title, body, restart = false) {
  if (running) toggle();
  $("title").textContent = title;
  $("copy").innerHTML = body;
  $("reset").hidden = !restart;
  const canResume = started && !s.done && !restart;
  $("rules").hidden = true;
  $("review").hidden = !canResume;
  $("close").textContent = canResume ? "Resume" : "Close";
  $("close").onclick = () => {
    dialog.close();
    if (canResume) toggle();
  };
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
$("help").onclick = () =>
  modal(
    "The on-call handbook",
    "<p>Keep health above zero for 150 seconds. Read each alert and choose a runbook action. One action can run at a time. It takes 3 seconds and only fixes a matching active incident. A wrong choice costs time.</p><p>Deploy extra capacity in parallel. Each rollout costs credits and takes 4–6 seconds. Cancel before completion for a full refund. You earn $5 every 30 seconds.</p><p>High API demand causes retries. Redis and replicas offload reads. The primary drains up to 100 buffered writes when it has spare capacity. Unfinished writes expire at shift end.</p><p>Failed requests and estimated latency above 400 ms drain health. Survive for 1,000 points, plus 100 per fix, 10 per health point and 5 per credit. These are simplified game metrics. Pause to think or inspect the runbook.</p><p>" +
      Object.values(incidents)
        .map((x) => "<b>" + x[2] + "</b> — " + x[3])
        .join("<br>") +
      "</p>",
  );
$("restart").onclick = () =>
  modal(
    "Reset the shift?",
    "<p>You’ll lose this shift’s progress and get a new incident sequence.</p>",
    true,
  );
$("review").onclick = () => dialog.close();
$("reset").onclick = () => {
  dialog.close();
  start();
};
function report() {
  const score =
    (s.damage >= 100 ? 0 : 1000) +
    Math.ceil(100 - s.damage) * 10 +
    s.fixed.length * 100 +
    s.credit * 5;
  try {
    localStorage.onCallBest = Math.max(
      Number(localStorage.onCallBest) || 0,
      score,
    );
  } catch {}
  const missed = s.events.filter(
    (e) => e.start <= s.time && !s.fixed.includes(e.id),
  );
  modal(
    s.damage >= 100 ? "Service offline" : "Shift complete",
    "<p><b>" +
      score +
      " points · " +
      s.fixed.length +
      "/8 resolved</b><br>" +
      s.failed +
      " failures across " +
      s.total +
      " attempts. " +
      s.slow +
      " seconds above 400 ms.</p><p>API drops " +
      s.lost.API +
      " · Read errors " +
      s.lost.Reads +
      " · Write timeouts " +
      s.lost.Writes +
      "</p><p>" +
      (missed.length
        ? "Review these incidents<br>" +
          missed
            .map((e) => incidents[e.id][0] + " → " + incidents[e.id][2])
            .join("<br>")
        : "All incidents encountered were mitigated.") +
      "</p>",
    true,
  );
  render();
}
for (const [id, item] of Object.entries(incidents)) {
  const btn = document.createElement("button");
  btn.id = id;
  btn.textContent = item[2];
  btn.title = item[3];
  btn.onclick = () => {
    if (running && respond(s, id)) render();
  };
  $("fixes").append(btn);
}
upgrades.forEach(([name, index, cost, delay, desc], i) => {
  const b = document.createElement("button");
  b.className = "buy";
  b.id = "buy" + i;
  b.innerHTML =
    '<canvas class="icon" width="84" height="84"></canvas><span>' +
    name +
    "<em>" +
    desc +
    " · " +
    delay +
    "s</em></span><strong>$" +
    cost +
    "</strong>";
  const c = b.firstChild.getContext("2d");
  c.scale(1.32, 1.32);
  device(c, index, 32, 32, parts[index][3]);
  b.onclick = () => {
    if (!s.time || running) {
      if (order(s, i)) {
        change = null;
        render();
      }
    }
  };
  $("build").append(b);
});
$("undo").onclick = () => {
  if (cancel(s)) render();
};
function render() {
  const alerts = active(s),
    row = s.row,
    paused = !running && started;
  $("time").textContent = stamp(duration - s.time);
  $("health").textContent = Math.ceil(100 - s.damage) + "%";
  $("money").textContent = "$" + s.credit;
  $("failed").textContent = s.failed;
  $("latency").textContent = row.latency + "ms";
  $("latency").style.color = row.latency > 400 ? "#ff987c" : "white";
  $("start").textContent = s.done
    ? "Report"
    : running
      ? "Pause"
      : paused
        ? "Resume"
        : "Start shift ▶";
  $("traffic").textContent = row.incoming + "/s · Q " + s.queue;
  const key = alerts.map((e) => e.id).join();
  if (key && key !== lastAlert) tone();
  lastAlert = key;
  $("alert").classList.toggle("hot", !!alerts.length && !s.done);
  $("alert").innerHTML = s.done
    ? "Shift ended. Open your report for an incident review."
    : alerts.length
      ? alerts
          .map(
            (e) =>
              "<b>" +
              incidents[e.id][0] +
              " · " +
              (e.start + e.duration - s.time) +
              "s</b><br>" +
              incidents[e.id][1],
          )
          .join("<hr>")
      : !s.time
        ? "Survive 150 seconds. Match alerts to fixes and scale before demand peaks. Start a rollout now or save your credits."
        : "No active incidents. " +
          (row.failure
            ? "Traffic is exceeding capacity."
            : "Monitor load and plan your next rollout.");
  const latest = s.log.find(
    ([, msg]) => msg.endsWith("mitigated") || msg.endsWith("no effect"),
  );
  if (latest && s.time - latest[0] < 4 && !s.done) {
    const [id] = latest[1].split(" ");
    $("alert").innerHTML +=
      '<div class="result">' +
      incidents[id][2] +
      (latest[1].endsWith("mitigated")
        ? " ✓ Incident resolved"
        : " · No effect. Check the active alerts.") +
      "</div>";
  }
  $("busy").textContent = s.response
    ? incidents[s.response.id][2] + " · " + (s.response.end - s.time) + "s"
    : "3s per action";
  for (let b of $("fixes").children) {
    b.disabled = !running || !alerts.length || !!s.response;
    b.classList.toggle("working", s.response?.id === b.id);
  }
  upgrades.forEach((u, i) => {
    $("buy" + i).disabled = s.done || paused || !!s.job || s.credit < u[2];
  });
  $("undo").disabled = !s.job || s.done;
  $("undo").textContent = s.done
    ? "Shift finished"
    : s.job
      ? "↶ Cancel " +
        upgrades[s.job.index][0] +
        " · " +
        (s.job.end - s.time) +
        "s · Refund $" +
        upgrades[s.job.index][2]
      : "No rollout pending";
  for (let [id, key] of [
    ["requests", "incoming"],
    ["drops", "failure"],
  ]) {
    $(id).setAttribute(
      "points",
      s.points
        .slice(-30)
        .map((v, i) => [i * 20.6, 70 - Math.min(68, v[key] * 0.22)].join(","))
        .join(" "),
    );
  }
  $("log").textContent =
    s.log
      .slice(0, 2)
      .map(([t, msg]) => stamp(t) + " " + msg)
      .join(" / ") || "Monitoring API traffic, reads and buffered writes.";
  $("record").textContent = "Resolved " + s.fixed.length + "/8";
  try {
    $("record").textContent +=
      " · Best " + (Number(localStorage.onCallBest) || 0);
  } catch {}
}
function frame(t) {
  if (running) {
    clock = t;
    if (t >= deadline) {
      deadline = t + 1000;
      const i = step(s);
      if (i !== null) change = { i, start: t };
      if (s.done) {
        running = false;
        report();
      } else render();
    }
  }
  paint({
    r: s.row,
    stack: s.stack,
    change: change && clock - change.start < 2500 ? change : null,
    hover: s.job ? upgrades[s.job.index][1] : -1,
    mode: s.job ? "plan" : "run",
    time: reduced.matches ? 0 : clock,
  });
  requestAnimationFrame(frame);
}
start();
requestAnimationFrame(frame);
