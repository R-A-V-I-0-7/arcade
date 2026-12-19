import { $, screenCanvas, soundscape } from "../shared/arc.js?view=1";
import pack from "./pack.js?v=wish";
import { seal, unseal, openLevels } from "./vault.js";
import {
  start,
  step,
  DT,
  hanging,
  THREAD,
  neutral,
  widthOf,
} from "./journey.js?v=wish";
import { expand } from "./trail.js?v=wish";
import {
  characters,
  profile,
  names,
  reactions,
  reaction,
} from "./players.js?v=wish";
import { friend } from "./travelers.js?v=wish";
import { scene, playfield } from "./scenery.js?v=wish";
import { controls } from "./controls.js?v=wish";
import { duet, parseInvite } from "./duet.js?v=wish";

const store = "just-us.level-key.v1";
const screen = screenCanvas($("world")),
  audio = soundscape("hearts"),
  modal = $("modal");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const active = () =>
  !!game && !modal.open && !game.won && !game.reset && !waiting;
const input = controls(active, pause, react);
const defaults = () => [profile(null, 0), profile(null, 1)];
let players = defaults(),
  ready = [false, false],
  emotions = [],
  carry,
  letterUntil = 0;
const chapterStars = (i) => levels[i].length * 3;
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
  label("guide", "");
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
      levels = rooms.map(expand);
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
  title.textContent = levels[index][0].name;
  preview.append(
    title,
    levels[index].length + " crossings · " + chapterStars(index) + " stars",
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
  levels.forEach(([room], i) => {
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
      friend(canvas.getContext("2d"), 68, 112, 65, n, 0, i ? -1 : 1);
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
      [online ? "Ready" : "Let’s go", go, "primary"],
      [online ? "Leave session" : "Back", back],
    ],
    back,
  );
}
function react(i, code, fromPeer = false) {
  if (!game || game.won || !reaction(code)) return;
  if (emotions[i] && clock - emotions[i].at < 0.45) return;
  emotions[i] = { at: clock, icon: reactions[code][0] };
  audio.note(523 + code * 36, 0.11, 0.035, 830);
  if (!fromPeer) connection?.transmit({ type: "react", code, round });
}
function guide(back) {
  const guide = document.createElement("div");
  guide.innerHTML = `<p><b>Reach each lantern together.</b> Cross all the islands to relight the lighthouse. Collect stars along the way. Each lantern saves your crossing for this run.</p>
  <p><b>One screen</b> · A/D to move and W to jump on the left. Use the arrow keys on the right. Tilt steers the left player. In Play both, use Swap or Q to switch. Ice holds while your waiting traveler stands on it.</p>
  <p><b>Two screens</b> · Use either set of keys, tilt or tap. Tap the smile beside your name to react. Keys 1–8 send emojis. Hold Shift for player two on one screen.</p>
  <p><b>Rescue</b> · Keep one player on the ground. Press Jump on the dangling player to climb back up. Look for the gold ring when you need a star to open a bridge.</p>
  <p><b>Watch your step.</b> Ice cracks underfoot. Jump over thorns and wait for red sparks to rise before running underneath.</p>`;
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
function begin(next, room = levels[index][0], saved = { stars: 0, drops: 0 }) {
  mode = next;
  modal.close();
  $("home").hidden = true;
  $("hud").hidden = $("pause").hidden = false;
  $("lock").hidden = guest();
  game = start(room);
  carry = saved;
  acc = 0;
  fx = [];
  emotions = [];
  follow = {};
  banner = "";
  until = 0;
  remote = neutral();
  lastSent = 0;
  guestFrame = null;
  waiting = false;
  input.show(
    mode,
    guest() ? 1 : mode === "solo" && room.part ? input.who() : 0,
    players,
  );
  $("options").replaceChildren();
  label("chapter", "Chapter " + String(index + 1).padStart(2, "0") + " / 09");
  label("heading", room.name);
  label("distance", "Crossing " + (room.part + 1) + " / " + room.parts);
  label("guide", room.hint);
  label("msg", "");
  label("letter", room.line);
  letterUntil = room.part ? clock + 6 : 0;
  audio.chord([330, 494, 587, 784]);
  if (mode === "host")
    connection.transmit({
      type: "start",
      room,
      index,
      round: ++round,
      saved,
      players,
    });
  if (!room.part) {
    const startAdventure = () => {
      modal.close();
      freeze(false);
    };
    const body = document.createElement("div");
    const intro = document.createElement("p");
    intro.textContent = room.line;
    const hint = document.createElement("p");
    hint.className = "tip";
    hint.textContent =
      index === 0
        ? "Jump the gaps and meet at each lantern. Reach the heart arch together."
        : room.hint.replace("the arch", "the lantern");
    const team = document.createElement("strong");
    team.textContent = names(players).join("  ♥  ");
    body.append(team, intro, hint);
    if (guest()) {
      waiting = true;
      hint.append(" Waiting for the host…");
    }
    dialog(
      room.name,
      "Chapter " + (index + 1) + " · " + room.parts + " crossings",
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
    begin("guest", m.room, m.saved);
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
        ["Retry crossing", () => begin(mode, game.room, carry)],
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
    game.room.line +
      " " +
      (guest() ? "The host can resume the game." : $("guide").textContent),
    actions,
    resume,
  );
}
function finish() {
  const endRound = game,
    { room } = game;
  const n = carry.stars + count(game.gems),
    drops = carry.drops + game.drops;
  if (room.part + 1 < room.parts) {
    note("Lantern lit · Checkpoint", 1.15);
    setTimeout(() => {
      if (!guest() && game === endRound)
        begin(mode, levels[index][room.part + 1], { stars: n, drops });
    }, 970);
    return;
  }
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
        : n === room.parts * 3
          ? "All the stars!"
          : "Chapter complete",
      "✦ " +
        n +
        " / " +
        room.parts * 3 +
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
    case "shatter":
      audio.note(720, 0.28, 0.05, 220);
      break;
    case "thorn":
    case "wisp":
      note(
        e.type === "thorn"
          ? "Jump over the thorns!"
          : "Wait for the spark to rise",
        1.65,
      );
      audio.note(510, 0.55, 0.066, 127);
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
    const { room, ...s } = game;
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
function hud() {
  const [a, b] = game.players;
  const down = [a, b].findIndex((p, i) => hanging(p, game.players[1 - i]));
  const room = game.room;
  const x = Math.min(a.x, b.x);
  const cue = room.cues?.findLast((c) => x >= c.x);
  const goal = widthOf(room) - 138;
  const atEnd = room.part + 1 === room.parts;
  const target = atEnd ? "heart arch" : "lantern";
  let hint = cue?.hint || room.hint;
  if (!room.part)
    hint = hint
      .replace("heart arch", target)
      .replace("the arch", "the " + target);
  if (down >= 0) hint = names(players)[down] + " · Jump to climb back up";
  else if (Math.hypot(a.x - b.x, a.y - b.y) > THREAD - 6)
    hint = "Thread stretched! Move closer together.";
  else if (!game.lit && room.pads && game.pressed.some(Boolean))
    hint = "Hold still. Your partner needs the other moon.";
  else if (
    !game.lit &&
    room.key !== undefined &&
    x > room.stars[room.key][0] - 185
  )
    hint = "One anchors the edge. Drop to the ringed star and jump.";
  else if (game.lit && x > goal - 284)
    hint = "Meet at the " + target + " together.";
  else if (
    game.lit &&
    (room.pads || room.key !== undefined) &&
    (!cue ||
      ["Two moons", "Frozen moons", "Split signal", "The low star"].includes(
        cue.name,
      ))
  )
    hint = "Bridge lit. Cross together.";
  label("guide", hint);
  label(
    "stars",
    "✦ " + (carry.stars + count(game.gems)) + " / " + room.parts * 3,
  );
  $("progress").value = (room.part + Math.min(1, x / goal)) / room.parts;
  $("letter").hidden =
    clock > letterUntil || game.won || !!game.reset || down >= 0;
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
