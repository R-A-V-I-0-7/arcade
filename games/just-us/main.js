import { prepare } from "./theatre.js?v=party";
import { $, screenCanvas, soundscape } from "../shared/arc.js?view=1";
import pack from "./pack.js?v=lanterns";
import { seal, unseal, openLevels } from "./vault.js";
import {
  start,
  step,
  respawn,
  islands,
  unlocked,
  DT,
  hanging,
  THREAD,
  neutral,
  widthOf,
} from "./journey.js?v=grip";
import { chapter } from "./chapter.js?v=lanterns";
import { expand } from "./trail.js?v=lanterns";
import {
  characters,
  profile,
  names,
  reactions,
  reaction,
  message,
} from "./players.js?v=party";
import { friend, onPortraitReady } from "./travelers.js?v=party";
import { scene, playfield } from "./scenery.js?v=party";
import { controls } from "./controls.js?v=party";
import { duet, parseInvite } from "./duet.js?v=wide";

const store = "just-us.level-key.v1";
const screen = screenCanvas($("world")),
  audio = soundscape("hearts"),
  modal = $("modal");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const active = () =>
  !!game && !modal.open && !game.won && !game.reset && !waiting;
const input = controls(active, pause, react, say, toggleHint);
const defaults = () => [profile(null, 0), profile(null, 1)];
let players = defaults(),
  ready = [false, false],
  emotions = [],
  chat = [],
  letterUntil = 0;
const chapterStars = (i) => levels[i].stars.length;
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
  sentAxis = 0,
  waiting = false,
  guestFrame = null,
  hintUntil = 0;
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

function count(mask) {
  let total = 0;
  for (; mask; mask &= mask - 1) total++;
  return total;
}
const guest = () => mode === "guest";
const hintDuration = 5.5;
function hideHint() {
  if (hintUntil) {
    const elapsed = clock - (hintUntil - hintDuration);
    // Keep a message readable for six visible seconds without changing its send time.
    for (const item of chat) if (item) item.expires += elapsed;
  }
  hintUntil = 0;
  $("chat").hidden = false;
  $("guide").hidden = true;
  $("hint").setAttribute("aria-pressed", "false");
  label("guide", "");
}
function toggleHint() {
  if (!active() || !$("reactions").hidden) return;
  if (hintUntil) return hideHint();
  // Take a snapshot so the advice stays still while the player reads.
  letterUntil = 0;
  hintUntil = clock + hintDuration;
  $("letter").hidden = true;
  $("chat").hidden = true;
  $("guide").hidden = false;
  label("guide", currentHint());
  $("hint").setAttribute("aria-pressed", "true");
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
  input.clear();
  game = null;
  emotions = [];
  clearChat();
  hideHint();
  guestFrame = null;
  waiting = false;
  $("home").hidden = false;
  $("hint").hidden = $("pause").hidden = $("hud").hidden = true;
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
  if (connection && mode === "host") players[1] = profile(null, 1);
  const room = connection;
  connection = null;
  room?.close();
  confirmed = false;
}
function lock() {
  endLink();
  levels = null;
  players = defaults();
  scores = [];
  index = 0;
  round = 0;
  remote = neutral();
  for (const id of [
    "chapter",
    "heading",
    "distance",
    "letter",
    "stars",
    "guide",
    "msg",
  ])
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
      levels = rooms.map((room, i) => chapter(expand(room, i), i));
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
  const preview = document.createElement("div");
  preview.className = "preview";
  const title = document.createElement("strong");
  title.textContent = levels[index].name;
  preview.append(
    title,
    levels[index].stops.length -
      1 +
      " checkpoints · " +
      chapterStars(index) +
      " stars",
  );
  $("options").append(
    preview,
    button("Play on one screen", () => choose("shared"), "primary"),
    button("Invite my partner", () => pair(null), "secondary"),
    button("Play both", () => choose("solo")),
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
    s.textContent = "✦ " + (scores[i] || 0) + " / " + chapterStars(i);
    const name = document.createElement("b");
    name.textContent = room.name;
    b.append(name);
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
function choose(next) {
  const panel = document.createElement("div");
  panel.className = "cast";
  const drafts = players.map((p) => ({ ...p }));
  const online = !!connection;
  const slot = Number(guest());
  for (const i of online ? [slot] : [0, 1]) {
    const card = document.createElement("section");
    const title = document.createElement("strong");
    const row = document.createElement("div");
    const field = document.createElement("input");
    field.placeholder = "Nickname (optional)";
    field.value = drafts[i].name;
    field.maxLength = 14;
    field.autocomplete = "off";
    field.setAttribute("aria-label", "Player " + (i + 1) + " nickname");
    field.oninput = () => (drafts[i].name = field.value);
    function pick(n) {
      drafts[i].pick = n;
      const role = online
        ? "You"
        : next === "solo"
          ? "Traveler " + (i + 1)
          : i
            ? "P2 · Arrows"
            : "P1 · A D W";
      title.textContent = role + "   /   " + characters[n].name;
      card.style.setProperty("--color", characters[n].color);
      [...row.children].forEach((b, j) =>
        b.setAttribute("aria-pressed", String(n === j)),
      );
    }
    characters.forEach((hero, n) => {
      const b = button(hero.name, () => pick(n));
      b.setAttribute(
        "aria-label",
        "Player " + (i + 1) + " · " + hero.name + " the " + hero.animal,
      );
      const canvas = document.createElement("canvas");
      canvas.width = 136;
      canvas.height = 120;
      const paint = () => {
        const c = canvas.getContext("2d");
        c.clearRect(0, 0, 136, 120);
        friend(c, 68, 112, 65, n, 0, i ? -1 : 1);
      };
      paint();
      onPortraitReady(n, paint);
      b.prepend(canvas);
      row.append(b);
    });
    pick(drafts[i].pick);
    card.append(title, row, field);
    panel.append(card);
  }
  const back = guest() ? lock : menu;
  const go = () => {
    for (const i of online ? [slot] : [0, 1])
      players[i] = profile(drafts[i], i);
    if (!online) return begin(next);
    ready[slot] = true;
    if (guest()) connection.transmit({ type: "ready", player: players[slot] });
    if (!guest() && ready[1]) return begin("host");
    dialog(
      "All set",
      "Two screens",
      "Waiting for your partner to choose their traveler…",
      [[guest() ? "Leave session" : "End session", back]],
      back,
    );
  };
  dialog(
    online ? "Choose your traveler" : "Pick your pair",
    online ? "Two screens" : "One screen",
    panel,
    [
      [online ? "Ready" : "Let’s go", go, "primary start-game"],
      [online ? "Leave session" : "Back", back],
    ],
    back,
  );
}
function clearChat() {
  chat = [];
  $("chat").replaceChildren();
}
function say(i, value, fromPeer = false) {
  const body = message(value);
  if (!game || game.won || !body || (chat[i] && clock - chat[i].at < 0.4))
    return false;
  hideHint();
  letterUntil = 0;
  const entry = document.createElement("div"),
    name = document.createElement("strong");
  entry.style.setProperty("--color", characters[players[i].pick].color);
  name.textContent = names(players)[i];
  entry.append(name, document.createTextNode(body));
  chat[i]?.entry.remove();
  chat[i] = { at: clock, expires: clock + 6, entry };
  $("chat").append(entry);
  if (!fromPeer) connection?.transmit({ type: "say", body, round });
  audio.note(645, 0.12, 0.04, 930);
  return true;
}
function react(i, code, fromPeer = false) {
  if (!game || game.won || !reaction(code)) return;
  if (emotions[i] && clock - emotions[i].at < 0.45) return;
  emotions[i] = { at: clock, icon: reactions[code][0] };
  audio.note(523 + (code % 8) * 36, 0.11, 0.035, 830);
  if (!fromPeer) connection?.transmit({ type: "react", code, round });
}
function guide(back) {
  const guide = document.createElement("div");
  guide.innerHTML = `<p><b>Reach each lantern together.</b> Lanterns save your place as both travelers pass. A fall brings you both back with your stars. Meet at the heart arch to finish. Tap the bulb or press H for a hint.</p>
  <p><b>One screen</b> · A/D to move and W to jump on the left. Use the arrow keys on the right. Tilt steers the left player. In Play both, use Swap or Q to switch. Ice and blue steps hold for the waiting traveler.</p>
  <p><b>Two screens</b> · Use either set of keys, tilt or tap. Use the smile for reactions and the speech bubble for short messages.</p>
  <p><b>Talk while playing</b> · Send a quick phrase or type up to 80 characters. Press Enter for chat, 1–8 for favorites. Hold Shift for player two on one keyboard. Messages fade away.</p>
  <p><b>Rescue</b> · Keep one player on the ground. Press Jump on the dangling player to climb back up. Look for the gold ring when you need a star to open a bridge.</p>
  <p><b>Watch your step.</b> Ice cracks underfoot. Jump over thorns, wait for fire to die down and watch the countdown on blue platforms. Hold the near sun until your partner reaches the far one. Numbered seals need the matching traveler.</p>`;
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
        "Host · Two screens",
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
        "Guest · Two screens",
        "Waiting for your partner to let you in.",
        [["Cancel", stop]],
        stop,
      ),
    joined: () => {
      clearTimeout(inviteTimer);
      confirmed = true;
      ready = [false, false];
      choose(mode);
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
  prepare(index);
  modal.close();
  $("home").hidden = true;
  $("hint").hidden = $("hud").hidden = $("pause").hidden = false;
  $("lock").hidden = guest();
  game = start(room);

  acc = 0;
  fx = [];
  emotions = [];
  clearChat();
  follow = {};
  hideHint();
  remote = neutral();
  lastSent = 0;
  sentAxis = 0;
  guestFrame = null;
  waiting = false;
  input.show(mode, guest() ? 1 : 0, players);
  $("options").replaceChildren();
  label("chapter", "Chapter " + String(index + 1).padStart(2, "0") + " / 09");
  label("heading", room.name);
  label("distance", "");
  label("msg", "");
  label("letter", room.line);
  letterUntil = 0;
  audio.chord([330, 494, 587, 784]);
  if (mode === "host")
    connection.transmit({
      type: "start",
      room,
      index,
      round: ++round,

      players,
    });
  {
    const startAdventure = () => {
      modal.close();
      freeze(false);
    };
    const body = document.createElement("div");
    const intro = document.createElement("p");
    intro.textContent = room.line;
    const team = document.createElement("strong");
    team.textContent = names(players).join("  ♥  ");
    body.append(team, intro);
    if (guest() || index === 0) {
      const tip = document.createElement("p");
      tip.className = "tip";
      tip.textContent = guest()
        ? "Waiting for the host…"
        : "Tap the bulb or press H for a hint.";
      body.append(tip);
    }
    if (guest()) waiting = true;
    dialog(
      room.name,
      "Chapter " +
        (index + 1) +
        " · " +
        (room.stops.length - 1) +
        " checkpoints",
      body,
      guest()
        ? [["Leave session", lock]]
        : [
            ["Begin chapter", startAdventure, "primary"],
            [connection ? "End session" : "Main menu", menu],
          ],
      guest() ? undefined : startAdventure,
    );
  }
}
function receive(m) {
  if (m.type === "say") {
    if (m.round === round) say(guest() ? 0 : 1, m.body, true);
    return;
  }
  if (m.type === "react") {
    if (m.round === round) react(guest() ? 0 : 1, m.code, true);
    return;
  }
  if (!guest()) {
    if (m.type === "ready" && mode === "host" && !game && !ready[1]) {
      players[1] = profile(m.player, 1);
      ready[1] = true;
      if (ready[0]) begin("host");
      return;
    }
    if (m.type === "pause") return pause();
    if (m.type === "control" && m.round === round && active()) {
      if (Math.sign(m.axis) !== Math.sign(remote.axis)) lastSent = 0;
      remote.axis = m.axis;
      remote.jump ||= m.jump;
      received = performance.now();
    }
    return;
  }
  if (m.type === "start") {
    index = m.index;
    round = m.round;
    players = defaults().map((p, i) => profile(m.players?.[i], i));
    begin("guest", m.room);
    return;
  }
  if (!game || m.round !== round) return;
  if (m.type === "frame") {
    const s = m.s;
    guestFrame = s;
    const before = game.players;
    Object.assign(game, s);
    game.tiles = islands(game.room, game.t);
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
    game.drops = m.drops;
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
        [
          "Return to checkpoint",
          () => {
            respawn(game);
            resume();
          },
        ],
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
    game.room.stops[game.checkpoint].line +
      (guest() ? " The host can resume the game." : ""),
    actions,
    resume,
  );
}
function finish() {
  const endRound = game,
    { room } = game;
  const n = count(game.gems),
    drops = game.drops;
  clearChat();
  input.reset();
  scores[index] = Math.max(n, scores[index] || 0);
  const lastChapter = index === 8;
  const text = room.ending;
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
      lastChapter
        ? "Together at dawn"
        : n === room.stars.length
          ? "All the stars!"
          : "Chapter complete",
      "✦ " +
        n +
        " / " +
        room.stars.length +
        "   ·   " +
        drops +
        (drops === 1 ? " retry" : " retries"),
      text + (guest() ? " Waiting for your partner." : ""),
      actions,
    );
  }, 790);
}
function effect(e) {
  if (
    !reduced &&
    [
      "star",
      "rescue",
      "win",
      "bridge",
      "spring",
      "checkpoint",
      "shatter",
    ].includes(e.type)
  )
    fx.push({ ...e, t: clock });
  switch (e.type) {
    case "checkpoint":
      audio.chord([392, 494, 659, 988]);
      hideHint();
      break;
    case "return":
      follow = {};
      input.reset();
      remote = neutral();
      hideHint();
      break;
    case "jet":
    case "beam":
    case "roller":
    case "pendulum":
    case "thorn":
    case "wisp":
    case "fall":
      audio.note(510, 0.55, 0.066, 127);
      break;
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
      break;
    case "win":
      audio.chord([392, 494, 587, 784, 988], 0.101);
      break;
    case "rescue":
      audio.note(280, 0.49, 0.064, 996);
      break;
    case "shatter":
      audio.note(720, 0.28, 0.05, 220);
      break;
  }
}
function simulate(dt, now) {
  if (guest()) {
    const pad = input.sample(1);
    if (
      now - lastSent >= 32 ||
      pad.jump ||
      Math.sign(pad.axis) !== Math.sign(sentAxis)
    ) {
      sentAxis = pad.axis;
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
  if (now - received > 230) remote = neutral();
  while (acc >= DT && !game.won) {
    step(
      game,
      [input.sample(0), mode === "host" ? remote : input.sample(1)],
      mode === "solo" ? input.who() : -1,
    );
    remote.jump = false;
    acc -= DT;
  }
  const events = game.events.splice(0);
  events.forEach(effect);
  if (mode === "host" && (now - lastSent >= 40 || events.length || game.won)) {
    lastSent = now;
    const { room, tiles, ...s } = game;
    connection.sendFrame({ type: "frame", s, events, round });
  }
  if (game.won) {
    connection?.transmit({
      type: "finished",
      round,
      gems: game.gems,
      drops: game.drops,
    });
    finish();
  }
}
function currentHint() {
  const [a, b] = game.players;
  const down = [a, b].findIndex((p, i) => hanging(p, game.players[1 - i]));
  const room = game.room;
  const x = Math.min(a.x, b.x);
  const cue = room.cues.findLast((c) => x >= c.x) || room.cues[0];
  const stop = room.stops[game.checkpoint];
  const atEnd = game.checkpoint === room.stops.length - 1;
  let hint = cue.hint;
  const gateId = room.gates.findIndex(
    (g, id) => id < stop.locks && !unlocked(game, id),
  );
  const gate = room.gates[gateId];
  if (down >= 0) hint = names(players)[down] + " · Jump to climb back up";
  else if (gate?.kind === "star" && x > room.stars[gate.key][0] - 185)
    hint = "One anchors the edge. Drop to the ringed star and jump.";
  else if (gate?.pads && Math.max(a.x, b.x) > gate.pads[0][0] - 108) {
    const pads = game.switches[gateId] || [];
    if (gate.kind === "duet")
      hint = names(players)[0] + " on 1 · " + names(players)[1] + " on 2";
    else if (gate.kind === "relay")
      hint = pads[0]
        ? "Hold the sun. Your partner can cross the beam now."
        : "Hold the first sun while your partner crosses.";
    else if (pads.some(Boolean))
      hint = "Hold still. Your partner needs the other moon.";
    else hint = "Stand on both moons together.";
  } else if (Math.hypot(a.x - b.x, a.y - b.y) > THREAD - 6)
    hint = "Thread stretched! Move closer together.";
  else if (x > stop.x - 194)
    hint = atEnd
      ? "Meet at the heart arch together."
      : "Pass the lantern together to save.";
  else if (
    cue.lock !== undefined &&
    unlocked(game, cue.lock) &&
    [
      "Two moons",
      "Frozen moons",
      "Split signal",
      "The low star",
      undefined,
    ].includes(cue.name)
  )
    hint = "Bridge lit. Cross together.";
  return hint;
}
function hud() {
  const room = game.room,
    stop = room.stops[game.checkpoint];
  const x = Math.min(game.players[0].x, game.players[1].x);
  if ($("letter").textContent !== stop.line) {
    label("letter", stop.line);
    letterUntil = clock + 5.5;
  }
  label(
    "distance",
    "Lanterns " + game.checkpoint + " / " + (room.stops.length - 1),
  );
  label("stars", "✦ " + count(game.gems) + " / " + room.stars.length);
  $("progress").value = Math.min(1, x / (widthOf(room) - 135));
  for (const [i, item] of chat.entries())
    if (item && !hintUntil && clock > item.expires) {
      item.entry.remove();
      chat[i] = null;
    }
  const interrupted = !active() || !$("reactions").hidden;
  if (hintUntil && (clock >= hintUntil || interrupted)) hideHint();
  $("letter").hidden =
    interrupted ||
    clock >= letterUntil ||
    !!hintUntil ||
    !!$("chat").childElementCount;
  label("msg", waiting && !modal.open ? "Host paused" : "");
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
    playfield(
      c,
      w,
      h,
      game,
      index,
      clock,
      fx,
      follow,
      players,
      emotions,
      reduced,
    );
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
$("hint").onclick = toggleHint;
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
