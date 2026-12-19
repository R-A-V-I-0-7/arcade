import { addExit } from "../shared/exit.js";
import { $, screenCanvas, soundscape } from "../shared/arc.js?menu=1";
import pack from "./pack.js";
import { seal, unseal, openLevels } from "./vault.js";
import { start, step, DT, hanging, THREAD, neutral } from "./journey.js";
import { scene, playfield } from "./scenery.js";
import { controls } from "./controls.js";
import { duet, parseInvite } from "./duet.js";

const store = "just-us.level-key.v1";
const screen = screenCanvas($("world")),
  audio = soundscape("hearts"),
  modal = $("modal");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const active = () =>
  !!game && !modal.open && !game.won && !game.reset && !waiting;
const input = controls(active, pause);
let levels = null,
  game = null,
  index = 0,
  mode = "",
  scores = [],
  fx = [],
  follow = {},
  clock = 0,
  last = 0,
  acc = 0;
let connection = null,
  remote = neutral(),
  round = 0,
  received = 0,
  lastSent = 0,
  waiting = false,
  guestFrame = null,
  banner = "",
  until = 0;
let idle = performance.now(),
  serial = 0,
  confirmed = false;
const label = (id, value) => {
  if ($(id).textContent !== value) $(id).textContent = value;
};
const stored = () => {
  try {
    return localStorage.getItem(store);
  } catch {
    return null;
  }
};
const marks = (n) => "✦".repeat(n) + "✧".repeat(3 - n);
const count = (mask) => [1, 2, 4].filter((v) => mask & v).length;
const guest = () => mode === "guest";
function note(message, duration = 1.1) {
  banner = message;
  until = clock + duration;
}
function button(title, fn, style = "") {
  const b = document.createElement("button");
  b.textContent = title;
  b.type = "button";
  b.className = style;
  b.onclick = fn;
  return b;
}
function dialog(title, sub, body, items, cancel) {
  input.reset();
  remote = neutral();
  modal.close();
  modal.replaceChildren();
  const small = document.createElement("small");
  small.textContent = sub;
  const h = document.createElement("h2");
  h.id = "modalTitle";
  h.textContent = title;
  modal.append(small, h);
  if (typeof body === "string") {
    const p = document.createElement("p");
    p.textContent = body;
    modal.append(p);
  } else if (body) modal.append(body);
  items.forEach((item) => modal.append(button(...item)));
  addExit(modal);
  modal.oncancel = (e) => {
    e.preventDefault();
    cancel?.();
  };
  modal.showModal();
  modal.scrollTop = 0;
}
function homeView(unlocked) {
  serial++;
  modal.close();
  modal.replaceChildren();
  modal.oncancel = null;
  input.reset();
  game = null;
  guestFrame = null;
  waiting = false;
  $("home").hidden = false;
  $("pause").hidden = $("hud").hidden = true;
  $("lock").hidden = !unlocked;
  $("name").className = unlocked ? "game" : "";
  $("name").innerHTML = unlocked
    ? "Two Hearts,<br><i>One Controller</i>"
    : "Just <i>Us</i>";
  label(
    "kicker",
    unlocked
      ? "✦ Just Us · Chapter " + (index + 1) + " ✦"
      : "✦   A private arcade   ✦",
  );
  $("options").replaceChildren();
}
function endLink() {
  clearTimeout(inviteTimer);
  const room = connection;
  connection = null;
  room?.close();
  confirmed = false;
}
function lock() {
  endLink();
  levels = null;
  scores = [];
  index = 0;
  round = 0;
  remote = neutral();
  $("pad").replaceChildren();
  for (const id of ["chapter", "heading", "stars", "guide", "msg"])
    label(id, "");
  mode = "";
  fx = [];
  homeView(false);
  const exists = !!stored();
  $("options").innerHTML = exists
    ? `<form><input aria-label="Password" type="password" id="pass" placeholder="Your password" required maxlength="160" autocomplete="current-password"><button class="primary">Unlock Just Us</button><div id="error" role="alert"></div></form>
 <p class="helper">Joining your partner? Open their game invite.</p>`
    : `<p>This door is for two.</p><p class="helper">Open your private setup pass to set a password on this browser, or follow your partner’s game invite.</p>`;
  if (exists) bindPassword();
  else
    $("options").append(
      button("Back to arcade", () => (location.href = "../../"), "secondary"),
    );
}
function bindPassword(pass) {
  const form = $("options").querySelector("form"),
    token = serial;
  form.onsubmit = async (e) => {
    e.preventDefault();
    const password = $("pass").value;
    if (pass && password.length < 12)
      return label("error", "Use at least 12 characters.");
    if (pass && password !== $("again").value)
      return label("error", "The passwords don’t match.");
    const b = form.querySelector("button"),
      old = b.textContent;
    b.disabled = true;
    b.textContent = "Opening…";
    label("error", "");
    try {
      const raw = pass || (await unseal(password, stored()));
      const rooms = await openLevels(raw, pack);
      if (pass) {
        const data = await seal(password, raw);
        if (serial !== token) return;
        try {
          localStorage.setItem(store, data);
        } catch {
          return label("error", "Enable browser storage to finish setup.");
        }
      }
      if (serial !== token) return;
      levels = rooms;
      pass = null;
      idle = performance.now();
      audio.chord([392, 494, 587, 784]);
      menu();
    } catch {
      if (serial === token)
        label(
          "error",
          pass
            ? "This setup pass is invalid."
            : "Couldn’t unlock. Check your password or reopen the setup pass.",
        );
    } finally {
      b.disabled = false;
      b.textContent = old;
      form.reset();
    }
  };
}
function setup(pass) {
  idle = performance.now();
  homeView(false);
  $("options").innerHTML = `<p>Choose a password only you know.</p><form>
 <input aria-label="New password" id="pass" autocomplete="new-password" type="password" placeholder="At least 12 characters" maxlength="160" required>
 <input aria-label="Repeat password" id="again" autocomplete="new-password" type="password" placeholder="Repeat password" maxlength="160" required>
 <button class="primary">${stored() ? "Replace this browser’s lock" : "Set password & play"}</button><div id="error" role="alert"></div>
 </form><p class="helper">This password works on this browser. Keep your pass for a new device or a reset.</p>`;
  bindPassword(pass);
}
function menu() {
  endLink();
  if (!levels) return lock();
  mode = "";
  homeView(true);
  $("options").append(
    button("Play on one screen", () => begin("shared"), "primary"),
    button("Invite my partner", () => pair(null), "secondary"),
    button("Play both", () => begin("solo")),
    button("Chapters", chapters),
    button("How to play", () => guide(() => modal.close())),
  );
}
function chapters() {
  const grid = document.createElement("div");
  grid.className = "grid";
  levels.forEach((room, i) => {
    const b = button(String(i + 1), () => {
      index = i;
      modal.close();
      menu();
    });
    b.title = room.name;
    b.setAttribute("aria-label", room.name);
    const s = document.createElement("span");
    s.textContent = marks(scores[i] || 0);
    b.append(s);
    grid.append(b);
  });
  dialog(
    "Choose a chapter",
    "Start here · " + (index + 1),
    grid,
    [["Back", () => modal.close()]],
    () => modal.close(),
  );
}
function guide(back) {
  const guide = document.createElement("div");
  guide.innerHTML = `<p>Guide Rose and Mint to the glowing arch. Collect three stars together for a perfect chapter.</p>
 <p><b>One screen</b> · Use A, D and W for Rose. Use the arrow keys for Mint. Both players have touch buttons. Tilt moves Rose.</p>
 <p><b>Two screens</b> · Each player can tilt, tap or use either set of keys. In Play both, use Swap or Q to change characters.</p>
 <p>If the thread goes tight, wait for each other. When one hangs below a ledge, keep the other on solid ground and press Jump on the dangling player to climb.</p>`;
  dialog(
    "The golden thread",
    "How to play",
    guide,
    [["Got it", back, "primary"]],
    back,
  );
}
let inviteTimer;
function pair(invite) {
  endLink();
  mode = invite ? "guest" : "host";
  const back = invite ? lock : menu;
  function stop() {
    clearTimeout(inviteTimer);
    back();
  }
  function failed(message) {
    stop();
    dialog(
      "Connection closed",
      "Two screens",
      message,
      [["OK", () => modal.close(), "primary"]],
      () => modal.close(),
    );
  }
  dialog(
    "Finding each other",
    "Two screens",
    "Connecting to the room service…",
    [["Cancel", stop]],
    stop,
  );
  connection = duet(invite, {
    ready: (url) => {
      const desc = document.createElement("p");
      desc.textContent =
        "Send this game invite to your partner. Keep this tab open and approve them when they arrive.";
      async function copy() {
        try {
          await navigator.clipboard.writeText(url);
          desc.textContent = "Link copied. Waiting for your partner…";
        } catch {
          if (!desc.querySelector("input")) {
            const field = document.createElement("input");
            field.value = url;
            field.readOnly = true;
            desc.append(field);
          }
          desc.querySelector("input").select();
        }
      }
      async function share() {
        if (!navigator.share) return copy();
        try {
          await navigator.share({
            title: "Two Hearts, One Controller",
            text: "Come explore with me ♥",
            url,
          });
        } catch (e) {
          if (e.name !== "AbortError") copy();
        }
      }
      dialog(
        "An invitation for two",
        "Rose · Host",
        desc,
        [
          ["Share invite", share, "primary"],
          ["Copy link", copy, "secondary"],
          ["Cancel", stop],
        ],
        stop,
      );
    },
    knock: (admit) =>
      dialog(
        "Your partner is here",
        "One guest",
        "Only accept if your partner just opened the invitation.",
        [
          ["Let them in", admit, "primary"],
          ["Close room", stop],
        ],
        stop,
      ),
    waiting: () =>
      dialog(
        "Almost there",
        "Mint · Guest",
        "Waiting for your partner to let you in.",
        [["Cancel", stop]],
        stop,
      ),
    joined: () => {
      clearTimeout(inviteTimer);
      confirmed = true;
      if (!invite) begin("host");
    },
    fail: failed,
    receive,
  });
  inviteTimer = setTimeout(
    () => {
      if (!confirmed && connection)
        failed("Invitation expired. Send a fresh invite.");
    },
    10 * 60 * 1000,
  );
}
function begin(next, room = levels[index]) {
  mode = next;
  modal.close();
  $("home").hidden = true;
  $("hud").hidden = $("pause").hidden = false;
  $("lock").hidden = guest();
  game = start(room);
  acc = 0;
  fx = [];
  follow = {};
  banner = "";
  until = 0;
  remote = neutral();
  lastSent = 0;
  guestFrame = null;
  waiting = false;
  input.show(mode, guest() ? 1 : 0);
  $("options").replaceChildren();
  label("chapter", "Chapter " + String(index + 1).padStart(2, "0") + " / 09");
  label("heading", room.name);
  label("stars", marks(0));
  label("guide", room.hint);
  label("msg", "");
  audio.chord([330, 494, 659]);
  if (mode === "host")
    connection.transmit({ type: "start", room, index, round: ++round });
}
function receive(m) {
  if (!guest()) {
    if (m.type === "pause") return pause();
    if (m.round === round && active()) {
      remote.axis = m.axis;
      remote.jump ||= m.jump;
      received = performance.now();
    }
    return;
  }
  if (m.type === "start") {
    index = m.index;
    round = m.round;
    begin("guest", m.room);
    return;
  }
  if (!game || m.round !== round) return;
  if (m.type === "frame") {
    const s = m.s;
    guestFrame = s;
    const before = game.players;
    Object.assign(game, s);
    if (!s.reset && !s.won)
      game.players = s.players.map((p, i) => {
        const old = before[i];
        return Math.hypot(old.x - p.x, old.y - p.y) < 55
          ? { ...p, x: old.x, y: old.y }
          : p;
      });
    for (const event of m.events) effect(event);
  }
  if (m.type === "finished") {
    game.won = true;
    game.gems = m.gems;
    finish();
  }
  if (m.type === "hold") {
    waiting = m.on;
    input.reset();
    if (!waiting) modal.close();
  }
}
function freeze(on) {
  input.reset();
  remote = neutral();
  connection?.transmit({ type: "hold", round, on });
}
function pause() {
  if (!game || game.won || modal.open) return;
  if (guest()) connection.transmit({ type: "pause" });
  else freeze(true);
  const resume = () => {
    modal.close();
    if (!guest()) freeze(false);
  };
  const back = () => {
    modal.close();
    pause();
  };
  const actions = guest()
    ? [["Close menu", resume, "primary"]]
    : [
        ["Resume", resume, "primary"],
        ["Restart chapter", () => begin(mode)],
      ];
  actions.push(
    ["How to play", () => guide(back)],
    [
      guest() ? "Leave session" : connection ? "End session" : "Main menu",
      guest() ? lock : menu,
    ],
  );
  dialog(
    "A little pause",
    game.room.name,
    guest() ? "The host can resume the game." : game.room.hint,
    actions,
    resume,
  );
}
function finish() {
  const n = count(game.gems);
  scores[index] = Math.max(n, scores[index] || 0);
  const lastChapter = index === 8;
  const total = scores.reduce((a, b) => a + b, 0);
  const text = lastChapter
    ? total + " of 27 stars together."
    : n + " of 3 stars · " + game.drops + " falls";
  const endRound = game;
  setTimeout(() => {
    if (game !== endRound) return;
    const actions = guest()
      ? [["Leave session", lock]]
      : [
          [
            lastChapter ? "Play from the start" : "Next chapter",
            () => {
              index = lastChapter ? 0 : index + 1;
              begin(mode);
            },
            "primary",
          ],
          ["Try again", () => begin(mode)],
          [connection ? "End session" : "Main menu", menu],
        ];
    dialog(
      lastChapter ? "Together at dawn" : n === 3 ? "Three stars!" : "Together!",
      marks(n),
      text + (guest() ? " Waiting for your partner." : ""),
      actions,
    );
  }, 790);
}
function effect(e) {
  if (
    !reduced &&
    ["star", "rescue", "win", "bridge", "spring"].includes(e.type)
  )
    fx.push({ ...e, t: clock });
  switch (e.type) {
    case "star":
      audio.chord([659, 988, 1318], 0.064);
      break;
    case "spring":
      audio.note(190, 0.36, 0.06, 990);
      break;
    case "jump":
      audio.note(320, 0.18, 0.042, 640);
      break;
    case "land":
      audio.note(170, 0.114, 0.033, 80);
      break;
    case "bridge":
      audio.chord([440, 554, 659, 880]);
      note("Bridge lit!");
      break;
    case "win":
      audio.chord([392, 494, 587, 784, 988], 0.101);
      note("Together!");
      break;
    case "rescue":
      audio.note(280, 0.49, 0.064, 996);
      note("Back together");
      break;
    case "fall":
      audio.note(510, 0.55, 0.067, 127);
      note("Try again", 0.82);
      break;
  }
}
function simulate(dt, now) {
  if (guest()) {
    const pad = input.sample(1);
    if (now - lastSent >= 36 || pad.jump) {
      lastSent = now;
      connection.transmit({ type: "control", round, ...pad });
    }
    if (guestFrame)
      game.players.forEach((p, i) => {
        const target = guestFrame.players[i],
          a = 1 - Math.exp(-dt * 26);
        p.x += (target.x - p.x) * a;
        p.y += (target.y - p.y) * a;
      });
    return;
  }
  acc += dt;
  if (now - received > 440) remote = neutral();
  while (acc >= DT && !game.won) {
    step(game, [input.sample(0), mode === "host" ? remote : input.sample(1)]);
    remote.jump = false;
    acc -= DT;
  }
  const events = game.events.splice(0);
  events.forEach(effect);
  if (mode === "host" && (now - lastSent >= 40 || events.length || game.won)) {
    lastSent = now;
    const { room, ...s } = game;
    connection.sendFrame({ type: "frame", s, events, round });
  }
  if (game.won) {
    connection?.transmit({ type: "finished", round, gems: game.gems });
    finish();
  }
}
function hud() {
  const [a, b] = game.players;
  const down = [a, b].findIndex((p, i) => hanging(p, game.players[1 - i]));
  let hint = game.room.hint;
  if (down >= 0) hint = (down ? "Mint" : "Rose") + " · Jump to climb back up";
  else if (Math.hypot(a.x - b.x, a.y - b.y) > THREAD - 6)
    hint = "Thread stretched! Move closer together.";
  else if (game.lit && (game.room.pads || game.room.key !== undefined))
    hint = "Bridge lit. Meet at the heart arch.";
  label("guide", hint);
  label("stars", marks(count(game.gems)));
  label("msg", waiting ? "Host paused" : clock < until ? banner : "");
}
function frame(now) {
  const dt = Math.min(0.062, (now - last) / 1000);
  last = now;
  const { w, h, c } = screen;
  if (!modal.open && !waiting) clock += dt;
  if (!game) scene(c, w, h, reduced ? 0 : clock);
  else {
    if (!modal.open && !waiting && !game.won) simulate(dt, now);
    fx = fx.filter((e) => clock - e.t < 0.66);
    playfield(c, w, h, game, index, clock, fx, follow);
    hud();
  }
  requestAnimationFrame(frame);
}
function boot() {
  const args = new URLSearchParams(location.hash.slice(1));
  const pass = args.get("setup"),
    invite = parseInvite(args.get("play") || "");
  if (location.hash) history.replaceState(null, "", location.pathname);
  lock();
  if (pass && /^[A-Za-z0-9_-]{43}$/.test(pass)) setup(pass);
  else if (invite) pair(invite);
}
$("pause").onclick = pause;
$("lock").onclick = lock;
for (const e of ["keydown", "pointerdown", "pointermove"])
  window.addEventListener(e, () => (idle = performance.now()));
function idleLock() {
  if ((levels || connection || $("again")) && performance.now() - idle > 900000)
    lock();
}
setInterval(idleLock, 15000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    input.reset();
    if (game && !guest()) pause();
  } else idleLock();
});
window.addEventListener("pagehide", lock);
window.addEventListener("hashchange", () => {
  if (location.hash) boot();
});
boot();
requestAnimationFrame(frame);
