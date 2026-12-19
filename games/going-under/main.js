import { $, read, save, soundscape, screenCanvas } from "../shared/arc.js";
import { connect, token, send, validCode } from "../shared/rooms.js";
import { member, clean, Match, Replica } from "./match.js";
import { SLAP, HOP, END, actions } from "./island.js";
import { crab, skins } from "./crabs.js";
import { paint, effects } from "./arena.js";
import { poster } from "./sea.js";
import { controller } from "./input.js";

const stage = screenCanvas($("world")),
  modal = $("modal"),
  audio = soundscape("under");
const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
const input = controller(() => playing() && !modal.open, menu);
let host = null,
  guest = null,
  net = null,
  link = null,
  online = false,
  code = "",
  myId = 0,
  team = [],
  mode = "home",
  paused = false,
  result = null;
let skin = Math.abs(Math.trunc(read("under.skin"))) % 8,
  name = "",
  clock = 0,
  last = 0,
  fx = [],
  banner = "",
  until = 0,
  round = 0,
  packet = actions(),
  sent = 0,
  attempt = 0,
  timeout;
try {
  name = localStorage.getItem("under.name") || "";
} catch {}
function playing() {
  return mode === "play" && !paused;
}
const text = (id, str) => {
  if ($(id).textContent !== str) $(id).textContent = str;
};
function sound() {
  audio.note(420, 0.13, 0.055, 715, "triangle");
}
function pop(label, ms = 2000) {
  const box = $("notice");
  if (modal.open) modal.append(box);
  else document.body.append(box);
  box.textContent = label;
  box.hidden = !label;
  clearTimeout(timeout);
  timeout = setTimeout(() => (box.hidden = true), ms);
}
function close() {
  modal.close();
  document.body.append($("notice"));
  $("notice").hidden = true;
}
function panel(title, body, options = [], cancel, eyebrow = "Going Under") {
  close();
  input.clear();
  modal.innerHTML = '<small id="tag"></small><h2 id="heading"></h2>' + body;
  text("tag", eyebrow);
  text("heading", title);
  for (const [label, action, cls] of options) {
    const b = document.createElement("button");
    b.textContent = label;
    b.className = cls || "";
    b.onclick = action;
    modal.append(b);
  }
  modal.oncancel = (e) => {
    e.preventDefault();
    cancel?.();
  };
  modal.showModal();
  modal.scrollTop = 0;
}
function home() {
  attempt++;
  mode = "home";
  close();
  input.clear();
  if (link?.open) send(link, { type: "leave" });
  const old = host;
  host = guest = null;
  old?.destroy();
  net?.();
  net = link = null;
  paused = online = false;
  code = "";
  team = [];
  myId = 0;
  result = null;
  fx = [];
  $("home").hidden = false;
  $("hud").hidden = $("menu").hidden = $("notice").hidden = true;
  if (location.hash)
    history.replaceState(null, "", location.pathname + location.search);
}
function failed(message) {
  home();
  panel(
    "Room closed",
    '<p id="reason"></p>',
    [
      ["Try joining", () => setup("join"), "primary"],
      ["Main menu", home],
    ],
    home,
  );
  text("reason", message);
}
function rules(back) {
  panel(
    "Stay on the island",
    `<div class="instructions">
 <p><b>Move</b> with a drag, tilt, WASD or arrows. Solid ground is safe. Cracked tiles sink in three seconds.</p>
 <p><b>Slap</b> (Space) knocks nearby rivals away in every direction. <b>Jump</b> (Shift) dodges slaps, quakes and waves. Aim for shore if you go over the edge!</p>
 <p>A <b>blue shield</b> blocks one hit. An <b>orange bolt</b> powers up your next slap. Avoid the volcano’s red circles.</p>
 <p>Three lives each. Last crab wins. At three minutes, lives, knockouts and hits break ties, in that order.</p></div>`,
    [["Got it", back, "primary"]],
    back,
    "Field guide",
  );
}
function preview(canvas, skin, large = false) {
  const c = canvas.getContext("2d");
  c.clearRect(0, 0, canvas.width, canvas.height);
  crab(
    c,
    canvas.width / 2,
    canvas.height * 0.93,
    canvas.width * (large ? 0.248 : 0.348),
    skin,
    0.25,
  );
}
function setup(kind, prefill = "") {
  sound();
  const join = kind === "join",
    practice = kind === "practice";
  let choice = skin;
  panel(
    join ? "Join room" : practice ? "Practice" : "Create room",
    `
 <div class="pick"><button id="prev" aria-label="Previous crab">‹</button><div>
 <canvas id="avatar" width="432" height="216"></canvas><small id="skin"></small></div>
 <button id="next" aria-label="Next crab">›</button></div>
 <label for="name">Nickname</label><input id="name" autocomplete="off" placeholder="Your nickname" maxlength="12">
 ${join ? '<label for="code">Room code</label><input id="code" maxlength="6" autocomplete="off" placeholder="ABC123">' : ""}
 <p>${practice ? "Warm up against three bots." : join ? "Join a friend’s browser-hosted match." : "Share your room link with friends and keep this tab open while playing."}</p>`,
    [
      [
        join ? "Join game" : practice ? "Start practice" : "Open room",
        submit,
        "primary",
      ],
      ["Back", home],
    ],
    home,
    "Choose your crab",
  );
  $("name").value = name;
  if (join) $("code").value = prefill;
  function choose(n) {
    choice = (choice + n + 8) % 8;
    preview($("avatar"), choice, true);
    text("skin", skins[choice][3]);
    $("name").placeholder = skins[choice][3];
  }
  choose(0);
  $("next").onclick = () => choose(1);
  $("prev").onclick = () => choose(-1);
  for (const el of modal.querySelectorAll("input"))
    el.onkeydown = (e) => {
      if (e.key === "Enter") submit();
    };
  function submit() {
    const room = join ? $("code").value.trim().toUpperCase() : token();
    if (join && !validCode(room))
      return pop("Enter the six characters from your invite.");
    skin = choice;
    name = clean($("name").value.trim() || skins[choice][3]);
    try {
      localStorage.setItem("under.name", name);
    } catch {}
    save("under.skin", choice);
    sound();
    openRoom(kind, room);
  }
}
function openRoom(kind, room) {
  const ticket = ++attempt;
  code = room;
  online = kind !== "practice";
  mode = "connecting";
  if (kind !== "join") {
    host = new Match(member([], name, skin), hostUpdate, effect);
    if (!online) {
      host.addBot();
      host.addBot();
      host.addBot();
      host.start();
      return;
    }
  }
  panel(
    "Connecting…",
    "<p>Finding your island. This can take a few seconds.</p>",
    [["Cancel", home]],
    home,
  );
  net = connect({
    game: "goingunder",
    code,
    host: !!host,
    ready: hostUpdate,
    notice: pop,
    accept: (channel) => {
      if (ticket !== attempt) return channel.close();
      if (host) {
        host.accept(channel);
        return;
      }
      link = channel;
      const timer = setTimeout(() => {
        if (ticket === attempt && mode === "connecting")
          failed("The host did not respond.");
      }, 8500);
      link.on("data", (m) => {
        if (ticket === attempt) receive(m);
      });
      link.on("close", () => {
        clearTimeout(timer);
        if (ticket === attempt)
          failed("The host disconnected. Ask them for a new room code.");
      });
      send(link, { type: "hello", name, skin });
    },
    lost: (message) => {
      if (ticket === attempt) failed(message);
    },
  });
}
function hostUpdate() {
  if (!host) return;
  team = host.team;
  result = host.result;
  refresh(host.mode, host.paused);
}
function receive(m) {
  if (!m || typeof m !== "object") return;
  if (m.type === "refused") return failed(String(m.reason).slice(0, 128));
  if (m.type === "welcome") myId = m.id;
  if (m.type === "team") {
    team = m.team;
    refresh(m.mode, m.paused);
  }
  if (m.type === "start") {
    guest = new Replica(m);
    team = m.team;
    round = m.round;
    result = null;
    packet = actions();
    refresh("play", false);
  }
  if (m.type === "frame" && guest?.receive(m)) m.events.forEach(effect);
  if (m.type === "end") result = m;
}
function refresh(next, frozen) {
  const start = next === "play" && mode !== "play";
  mode = next;
  paused = frozen;
  $("home").hidden = true;
  $("hud").hidden = $("menu").hidden = mode !== "play";
  if (start) {
    close();
    fx = [];
    input.clear();
    banner = "";
    until = 0;
    audio.chord([330, 415, 494], 0.135);
  }
  if (mode === "lobby" || mode === "results") lobby();
}
function invite() {
  const u = new URL(location.href);
  u.hash = code;
  return u.href;
}
async function copy() {
  try {
    await navigator.clipboard.writeText(invite());
    pop("Invite link copied");
  } catch {
    const box = document.createElement("input");
    box.readOnly = true;
    box.value = invite();
    modal.prepend(box);
    box.select();
  }
}
async function share() {
  try {
    if (navigator.share)
      await navigator.share({
        title: "Going Under",
        text: "Join my island! Room " + code,
        url: invite(),
      });
    else await copy();
  } catch (e) {
    if (e.name !== "AbortError") copy();
  }
}
function lobby() {
  const end = mode === "results",
    w = end ? team.find((p) => p.id === result?.winner) : null;
  const title = end
    ? w
      ? w.id === myId
        ? "You won!"
        : w.name + " wins!"
      : "It’s a tie!"
    : "Your island";
  const actions = [];
  if (host) {
    if (!online || team.length >= 2)
      actions.push([
        end ? "Rematch" : "Start round",
        () => host.start(),
        "primary",
      ]);
    if (online && team.length < 8)
      actions.push(["+ Add bot", () => host.addBot(), "soft"]);
    if (online && team.some((p) => p.bot))
      actions.push([
        "Remove bot",
        () => host.remove(team.findLast((p) => p.bot).id),
      ]);
  }
  actions.push([online ? "Leave room" : "Main menu", home]);
  panel(
    title,
    `
 ${end ? '<p id="summary"></p>' : ""}
 ${online ? '<small>Room code</small><div class="invite" id="room"></div><div class="row"><button class="soft" id="copy">Copy link</button><button class="soft" id="share">Share invite</button></div>' : ""}
 <div class="people"></div>
 ${!host ? "<p>Waiting for the host to start…</p>" : team.length < 2 ? "<p>Invite someone or add a bot to start.</p>" : ""}`,
    actions,
    null,
    end ? "Round over" : team.length + " / 8 players",
  );
  if (end) {
    const stat = result?.stats.find((p) => p.id === myId);
    text(
      "summary",
      stat
        ? Math.ceil(result.time) +
            "s · " +
            stat.outs +
            " KOs · " +
            stat.hits +
            " hits"
        : "New round coming up",
    );
    audio.chord(w?.id === myId ? [392, 494, 587, 784] : [330, 294, 262]);
  }
  if (online) {
    text("room", code);
    $("copy").onclick = copy;
    $("share").onclick = share;
  }
  for (const p of team) {
    const el = document.createElement("div");
    el.className = "person" + (p.id === myId ? " me" : "");
    el.innerHTML =
      '<canvas width="100" height="100"></canvas><div><b></b><em></em></div>';
    preview(el.firstChild, p.skin);
    el.querySelector("b").textContent = p.name;
    el.querySelector("em").textContent =
      (p.id === myId ? "You" : p.bot ? "Bot" : p.id === 0 ? "Host" : "Guest") +
      " · " +
      p.wins +
      (p.wins === 1 ? " win" : " wins");
    modal.querySelector(".people").append(el);
  }
}
function freeze(value) {
  if (host && host.mode === "play") {
    host.paused = value;
    host.inputs = {};
    host.sync();
  }
}
function menu() {
  if (mode !== "play" || modal.open) return;
  freeze(true);
  const resume = () => {
    close();
    freeze(false);
  };
  panel(
    host ? "Paused" : "Match menu",
    host
      ? "<p>The island is paused for everyone.</p>"
      : "<p>The round keeps going while you are here.</p>",
    [
      ["Resume", resume, "primary"],
      [
        "How to play",
        () =>
          rules(() => {
            close();
            menu();
          }),
      ],
      [host && online ? "End room for everyone" : "Leave game", home],
    ],
    resume,
  );
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    input.clear();
    if (host && playing()) menu();
  }
});
window.addEventListener("pagehide", home);
window.addEventListener("hashchange", () => {
  const invite = location.hash.slice(1).toUpperCase();
  if (mode === "home" && validCode(invite)) setup("join", invite);
});
$("create").onclick = () => setup("create");
$("join").onclick = () => setup("join");
$("practice").onclick = () => setup("practice");
$("rules").onclick = () => rules(close);
$("menu").onclick = menu;
function effect(e) {
  if (!reduced) effects(e, fx, clock);
  if (e.id === myId) {
    const title = {
      block: "Blocked!",
      shield: "Shield up!",
      claw: "Mega slap!",
      splash: e.lives ? "Splash!" : "You’re out!",
    }[e.type];
    if (title) {
      banner = title;
      until = clock + 1;
    }
  }
  const notes = {
    slap: [280, 0.14, 0.068, 71, "triangle"],
    hit: [120, 0.2, 0.074, 41, "triangle"],
    hop: [240, 0.17, 0.04, 510],
    splash: [700, 0.36, 0.06, 87],
    shield: [620, 0.36, 0.082, 890],
    claw: [330, 0.29, 0.075, 855],
    warning: [383, 0.32, 0.06, 242],
    quake: [62, 0.6, 0.085, 36, "triangle"],
    eruption: [108, 0.49, 0.088, 41, "triangle"],
  };
  if (notes[e.type]) audio.note(...notes[e.type]);
}
function hud(s) {
  const p = s.crabs.find((p) => p.id === myId);
  if (!p) return;
  const left = s.crabs.filter((q) => q.lives).length,
    time = Math.max(0, Math.ceil(END - Math.max(0, s.t)));
  text(
    "clock",
    Math.floor(time / 60) + ":" + String(time % 60).padStart(2, "0"),
  );
  text("left", left + " left");
  text(
    "lives",
    p.lives ? "♥".repeat(p.lives) + "♡".repeat(3 - p.lives) : "Out",
  );
  text(
    "power",
    !p.lives
      ? "Watching"
      : p.item === "shield"
        ? "Shield"
        : p.item === "claw"
          ? "Mega slap"
          : "",
  );
  const danger = s.hazard && !s.hazard.done ? s.hazard : null;
  const warning = danger
    ? {
        wave: "Wave " + (danger.sign > 0 ? "→" : "←") + " · Jump!",
        quake: "Quake · Jump!",
        eruption: "Lava · Leave the circles!",
      }[danger.type] +
      " " +
      (danger.at - s.t).toFixed(1) +
      "s"
    : "";
  text(
    "warn",
    warning ||
      (!p.lives
        ? "Spectating"
        : p.wet && !p.out
          ? "Jump back!"
          : s.t > 0 && s.t < 4
            ? "Knock rivals into the sea!"
            : ""),
  );
  text(
    "call",
    paused
      ? "Host paused"
      : s.t < 0
        ? String(Math.ceil(-s.t))
        : s.t < 0.65
          ? "GO!"
          : clock < until
            ? banner
            : p.out && p.lives
              ? "Coming back…"
              : "",
  );
  for (const [k, total] of [
    ["slap", SLAP],
    ["hop", HOP],
  ]) {
    const button = $(k);
    button.style.setProperty("--pct", 100 * (1 - p[k] / total) + "%");
    button.querySelector("span").textContent =
      p[k] > 0 ? p[k].toFixed(1) : k === "slap" ? "Slap" : "Jump";
    button.disabled = !p.lives;
  }
}
function frame(now) {
  const delta = Math.min(0.08, (now - last) / 1000);
  last = now;
  const { w, h, c } = stage;
  if (!paused) clock += delta;
  if (mode === "play") {
    if (playing()) {
      const data = modal.open ? actions() : input.sample();
      if (host) host.tick(delta, data, now);
      else if (guest) {
        packet = {
          ...data,
          hop: packet.hop || data.hop,
          slap: packet.slap || data.slap,
        };
        if (now - sent >= 42 || packet.slap || packet.hop) {
          send(link, { type: "input", round, ...packet });
          sent = now;
          packet = actions();
        }
        guest.tick(delta, myId, data);
      }
    }
    const s = (host || guest)?.game;
    if (s) {
      fx = fx.filter((p) => clock - p.at < 0.48);
      paint(c, w, h, s, team, myId, clock, fx, reduced);
      hud(s);
    }
  } else poster(c, w, h, reduced ? 0 : clock);
  requestAnimationFrame(frame);
}
const invited = location.hash.slice(1).toUpperCase();
if (validCode(invited)) setup("join", invited);
requestAnimationFrame(frame);
