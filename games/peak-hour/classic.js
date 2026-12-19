import { tilt } from "../shared/tilt.js";
tilt("peak");
import {
  ink,
  mint,
  yellow,
  red,
  blue,
  purple,
  white,
  parts,
  box,
  device,
} from "./hardware.js";
import { campaign, simulate, bottleneck } from "./classic-engine.js";
import { createBoard, locations } from "./board.js";
const $ = (id) => document.getElementById(id),
  ctx = document.querySelector("canvas").getContext("2d"),
  dialog = document.querySelector("dialog");
let remix = false,
  waves;
let n,
  money,
  health,
  stack,
  historyStack,
  mode,
  tick,
  next,
  served,
  damage,
  best = 0,
  hint,
  sim,
  losses;

function init() {
  waves = campaign.map((wave, i) => {
    let [title, peak, share, event, desc] = wave;
    if (!remix || i === 0) return wave;
    peak = Math.round(peak * (0.95 + Math.random() * 0.23));
    share =
      Math.round(
        100 *
          Math.max(0.15, Math.min(0.98, share + (Math.random() - 0.5) * 0.28)),
      ) / 100;
    return [title, peak, share, event, desc];
  });
  if (remix) {
    let types = ["down", "cold", "slow"].sort(() => Math.random() - 0.5);
    for (let i = 4; i < 7; i++) {
      let source = campaign.find((w) => w[3] === types[i - 4]);
      waves[i] = [source[0], waves[i][1], waves[i][2], source[3], source[4]];
    }
  }
  best = 0;
  try {
    const value = Number(localStorage[remix ? "peakRemix" : "peakBest"]);
    best = Number.isSafeInteger(value) && value >= 0 ? value : 0;
  } catch {}
  $("challenge").textContent = remix ? "Classic" : "Remix";
  guardUntil = 0;
  change = null;
  hover = -1;
  n = 0;
  money = 7;
  health = 100;
  stack = [0, 1, 0, 0, 0, 0];
  historyStack = [];
  mode = "plan";
  tick = served = damage = 0;
  losses = {};
  hint = "Plan upgrades between waves. Unspent credits carry over.";
  render();
}
// Each tick represents one second. Unfinished writes time out at wave end.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let change = null,
  hover = -1,
  now = 0;
function mark(i, refund) {
  change = { i, refund, start: performance.now() };
  const amount = parts[i][1],
    counts = [
      stack[0] ? "Balanced" : "Direct",
      stack[1] + (stack[1] === 1 ? " server" : " servers"),
      stack[2] ? "Online" : "Offline",
      stack[3] ? "100 slots" : "Offline",
      24 + 20 * stack[4] + " ops/s",
      25 * stack[5] + " reads/s",
    ];
  hint =
    (refund ? "Refunded $" + amount : "Spent $" + amount) +
    " · " +
    parts[i][0] +
    " → " +
    locations[i] +
    " · " +
    counts[i];

  render();
}
parts.forEach(([name, price, desc, color], i) => {
  let b = document.createElement("button");
  b.className = "buy";
  b.id = "b" + i;
  b.innerHTML =
    '<canvas class="icon" width="84" height="84"></canvas><span>' +
    name +
    "<em>" +
    desc +
    "</em></span><strong>$" +
    price +
    "</strong>";
  $("note").before(b);
  let c = b.firstChild.getContext("2d");
  c.scale(1.32, 1.32);
  device(c, i, 32, 32, color);
  b.onpointerenter = (e) => {
    if (e.pointerType === "mouse" && !b.disabled) hover = i;
  };
  b.onpointerleave = b.onblur = () => (hover = -1);
  b.onfocus = () => (hover = i);
  b.onclick = () => {
    if (mode !== "plan" || money < price || stack[i] >= parts[i][4]) return;
    money -= price;
    stack[i]++;
    historyStack.push(i);
    hover = -1;
    mark(i, false);
  };
});
function render() {
  sim = simulate(n, stack, waves);
  let [name, peak, share, event, desc] = waves[n],
    run = mode === "run",
    plan = mode === "plan",
    row = sim.rows[tick],
    problem = bottleneck(sim.totals);
  $("wave").textContent = n + 1 + "/8";
  $("credit").textContent = "$" + money;
  $("hp").textContent = health + "%";
  $("hp").style.color = health < 35 ? "#ba331e" : "";
  $("phase").textContent = run
    ? "Live · " + (tick + 1) + "s"
    : plan
      ? "Forecast"
      : "Report";
  $("traffic").textContent =
    (run ? row.incoming : peak) +
    " req/s  ·  " +
    Math.round(share * 100) +
    "% reads";
  $("headline").textContent = plan
    ? name
    : run
      ? name + " in progress"
      : health === 0
        ? "Service offline"
        : sim.failed
          ? "Traffic lost"
          : "All requests served";
  $("brief").textContent = plan
    ? desc
    : run
      ? "API drops " +
        row.missed.API +
        "  ·  Failed reads " +
        row.missed.Reads +
        "  ·  Lost writes " +
        row.missed.Writes
      : sim.total -
        sim.failed +
        " of " +
        sim.total +
        " requests served. " +
        (problem
          ? {
              API: "API capacity ran out. Add balanced servers.",
              Reads: "Reads overloaded storage. Try Redis or replicas.",
              Writes:
                "Writes timed out. Increase primary capacity or buffer bursts.",
            }[problem]
          : "No timeouts this wave.") +
        (health && n < 7 ? " Earned $7." : "");
  $("forecast").textContent = plan
    ? problem
      ? "Risk · " + problem + " −" + sim.cost + " HP"
      : "✓ Full coverage"
    : run
      ? "Queued · " + row.pending
      : "−" + damage + " HP";
  $("forecast").style.color = problem ? "#b73320" : "#067053";
  $("go").textContent = plan
    ? "Run wave  →"
    : run
      ? "Pause"
      : mode === "end"
        ? "Results"
        : "Next wave →";
  $("undo").disabled = !plan || !historyStack.length;
  document.querySelector("progress").value = plan ? 0 : tick + 1;
  $("count").title = "Upgrades bought this wave";
  const last = historyStack.at(-1);
  $("undo").textContent = !plan
    ? "Upgrades locked"
    : last === undefined
      ? "↶ Nothing to undo"
      : "↶ Undo " + parts[last][0] + " · Refund $" + parts[last][1];
  $("count").textContent = plan
    ? historyStack.length + " pending"
    : "Committed";
  $("note").classList.toggle("refund", !!change?.refund);
  $("note").textContent = plan
    ? hint
    : mode === "end"
      ? "Shift complete. View results to play again."
      : "Purchases are committed when the wave starts.";
  if (plan && stack[1] > 1 && !stack[0])
    $("brief").textContent =
      "Extra API servers are idle until you add a balancer.";

  $("best").textContent = (remix ? "Remix" : "Best") + " · " + best + " pts";
  parts.forEach(([, price, , , limit], i) => {
    let b = $("b" + i);
    b.disabled = !plan || stack[i] >= limit || price > money;
    b.classList.toggle("selected", change?.i === i);
    b.classList.toggle("refund", change?.i === i && change.refund);
    b.lastChild.textContent = stack[i] >= limit ? "Max" : "$" + price;
    b.setAttribute(
      "aria-label",
      parts[i][0] +
        ", " +
        stack[i] +
        " installed, " +
        (stack[i] >= limit ? "maximum reached" : "cost $" + price) +
        ". " +
        parts[i][2],
    );
  });
}
$("undo").onclick = () => {
  if (mode !== "plan" || !historyStack.length) return;
  let i = historyStack.pop();
  stack[i]--;
  money += parts[i][1];
  mark(i, true);
};
let timeLeft = 520;
function modal(title, html, again = false) {
  if (mode === "run" && !dialog.open)
    timeLeft = Math.max(0, next - performance.now());
  $("again").textContent = "Play again";
  $("again").onclick = () => {
    dialog.close();
    init();
  };
  $("title").textContent = title;
  $("copy").innerHTML = html;
  $("again").hidden = !again;
  $("rules").hidden = true;
  $("close").textContent = mode === "run" && !again ? "Resume" : "Close";
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function pause() {
  if (mode !== "run" || dialog.open) return;
  modal(
    "Wave paused",
    "<p>Traffic and health are frozen. Your upgrades stay committed.</p>",
  );
  $("rules").hidden = false;
}
$("rules").onclick = () => $("help").click();
document.addEventListener("keydown", (e) => {
  if (e.code === "Escape" && !dialog.open && !e.repeat) {
    e.preventDefault();
    pause();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
$("help").onclick = () =>
  modal(
    "Your first shift",
    "<p>Survive eight waves with health above zero. Each wave has four seconds at peak traffic and six quieter seconds. The map previews the peak. The risk estimate covers the full wave.</p><p>Requests pass through the API. Redis serves hot reads, replicas take more reads, then the primary handles remaining reads before writes. A queue saves excess writes until there’s spare capacity. Pending writes expire after 10 seconds.</p><p>Lose 1.5 health per percent of requests lost, rounded up. Earn $7 between waves. Score one point per served request, five per remaining health point and ten per unused credit.</p><p>Tap upgrades to buy. Undo works until you run the wave. Help pauses live traffic.</p>",
  );
$("close").onclick = () => dialog.close();
$("challenge").onclick = () => {
  let name = remix ? "Classic" : "Remix";
  modal(
    "Play " + name + "?",
    "<p>" +
      (remix
        ? "Replay the original eight waves."
        : "Traffic, read ratios and incident order change each run. Your Remix best is tracked separately.") +
      " Starting a new shift resets your current stack.</p>",
    true,
  );
  $("again").textContent = "Start " + name;
  $("again").onclick = () => {
    remix = !remix;
    dialog.close();
    init();
  };
};
$("reset").onclick = () =>
  modal(
    "Restart your shift?",
    "<p>This clears the current stack and resets health. Your best score stays saved.</p>",
    true,
  );
function summary() {
  let score = served + health * 5 + money * 10;
  best = Math.max(best, score);
  try {
    localStorage[remix ? "peakRemix" : "peakBest"] = best;
  } catch {}
  $("best").textContent = (remix ? "Remix" : "Best") + " · " + best + " pts";
  modal(
    health ? "Shift complete!" : "Service offline",
    "<p><b>" +
      score +
      " points</b> · " +
      served +
      " requests served<br>" +
      health +
      "% health · $" +
      money +
      " unspent</p><p>Lost requests across your shift<br>API overload " +
      losses.API +
      " · Reads " +
      losses.Reads +
      " · Writes " +
      losses.Writes +
      "</p><p>" +
      (bottleneck(losses)
        ? "Biggest bottleneck: " +
          bottleneck(losses) +
          ". " +
          {
            API: "Balance more servers before the surge.",
            Reads: "Plan for a cold cache with read replicas.",
            Writes:
              "Use a queue for bursts and increase sustained write capacity.",
          }[bottleneck(losses)]
        : "Perfect uptime. Can you do it with fewer credits?") +
      "</p>",
    true,
  );
}
let guardUntil = 0;
$("go").onclick = (eventClick) => {
  if (mode === "end") return summary();
  if (mode === "run") return pause();
  if (
    mode === "plan" &&
    performance.now() < guardUntil &&
    eventClick?.isTrusted
  )
    return;
  change = null;
  hover = -1;
  if (mode === "report") {
    guardUntil = performance.now() + 350;
    n++;
    historyStack = [];
    mode = "plan";
    hint = "New budget available. Check the forecast before you commit.";
  } else if (mode === "plan") {
    mode = "run";
    historyStack = [];
    next = performance.now() + 520;
  }
  tick = 0;
  render();
};
function advance() {
  if (mode !== "run") return;
  if (++tick === 10) {
    tick = 9;
    damage = Math.min(health, sim.cost);
    health -= damage;
    served += sim.total - sim.failed;
    for (let key in sim.totals)
      losses[key] = (losses[key] || 0) + sim.totals[key];
    mode = !health || n === 7 ? "end" : "report";
    if (mode === "report") money += 7;
  }
  render();
  if (mode === "end") summary();
}
const paint = createBoard(ctx);
function draw(t) {
  if (!dialog.open) now = reduced.matches ? 0 : t;
  if (mode === "run" && !dialog.open && !document.hidden && t >= next) {
    advance();
    next = t + 520;
  }
  paint({ r: sim.rows[tick], stack, change, hover, mode, time: now });
  requestAnimationFrame(draw);
}
dialog.addEventListener("close", () => {
  if (mode === "run") next = performance.now() + timeLeft;
});
init();
requestAnimationFrame(draw);
