import { playerInput } from "./input-state.js?v=grip";
import { tilt } from "../shared/tilt.js?v=4";
import { $ } from "../shared/arc.js";
import { neutral } from "./journey.js?v=grip";
import {
  characters,
  names,
  reactions,
  moods,
  phrases,
} from "./players.js?v=party";

const bindings = [
  ["KeyA", "KeyD", "KeyW"],
  ["ArrowLeft", "ArrowRight", "ArrowUp"],
];
const commands = ["left", "right", "jump"];
const arrows = ["m15 5-7 7 7 7", "m9 5 7 7-7 7", "M5 12l7-7 7 7M12 6v14"];
export function controls(active, pause, react, say, toggleHint) {
  const states = [playerInput(), playerInput()];
  const buttons = [[], []];
  const motion = tilt("just-us");
  const actions = $("actions");
  const pointers = new Map();
  let mode = "shared",
    who = 0,
    players;
  const palette = $("reactions");
  let choosing = -1;
  function dismiss() {
    choosing = -1;
    palette.hidden = true;
    delete palette.dataset.writing;
    palette.replaceChildren();
    palette.removeAttribute("aria-label");
    for (const b of actions.querySelectorAll("[aria-expanded]"))
      b.setAttribute("aria-expanded", "false");
  }
  function action(label, click) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = label;
    b.onclick = click;
    return b;
  }
  function open(i, chat, focus = false) {
    const toggle =
      choosing === i && palette.dataset.tab === (chat ? "talk" : "react");
    dismiss();
    if (toggle || !active()) return;
    choosing = i;
    const btn = actions.querySelector(
      (chat ? ".talk" : ".emote") + '[data-slot="' + i + '"]',
    );
    btn.setAttribute("aria-expanded", "true");
    palette.style.setProperty("--color", characters[players[i].pick].color);
    palette.setAttribute("aria-label", btn.title);
    palette.dataset.side = mode === "shared" ? (i ? "right" : "left") : "solo";
    palette.dataset.tab = chat ? "talk" : "react";
    palette.hidden = false;
    const head = document.createElement("header");
    const close = action("×", dismiss);
    close.setAttribute("aria-label", "Close panel");
    const title = document.createElement("strong");
    title.textContent = btn.title;
    head.append(title, close);
    const grid = document.createElement("div");
    grid.className = "choices";
    palette.append(head);
    if (chat) {
      const form = document.createElement("form");
      const input = document.createElement("input");
      input.maxLength = 80;
      input.autocomplete = "off";
      input.setAttribute("aria-label", "Message");
      input.placeholder = "Say something…";
      input.enterKeyHint = "send";
      input.onfocus = () => {
        palette.dataset.writing = "";
        // Text input owns the keyboard. Keep independent touches live.
        for (const code of [...bindings.flat(), "Space"]) releaseKey(code);
      };
      const send = action("Send");
      send.type = "submit";
      send.onmousedown = (event) => event.preventDefault();
      function submit(value) {
        if (active() && say(i, value)) dismiss();
      }
      form.onsubmit = (e) => {
        e.preventDefault();
        submit(input.value);
      };
      form.append(input, send);
      for (const phrase of phrases)
        grid.append(action(phrase, () => submit(phrase)));
      palette.append(form, grid);
      if (focus) input.focus({ preventScroll: true });
    } else {
      const groups = document.createElement("div");
      groups.className = "moods";
      function select(group) {
        [...groups.children].forEach((b, g) =>
          b.setAttribute("aria-pressed", String(g === group)),
        );
        grid.replaceChildren();
        for (let code = group * 8; code < group * 8 + 8; code++) {
          const [icon, title] = reactions[code];
          const btn = action(icon, () => {
            if (active()) react(i, code);
            dismiss();
          });
          btn.title = title;
          btn.setAttribute("aria-label", title);
          grid.append(btn);
        }
      }
      moods.forEach((m, g) => groups.append(action(m, () => select(g))));
      palette.append(groups, grid);
      select(0);
    }
  }
  document.addEventListener("pointerdown", (e) => {
    if (choosing < 0 || e.target.closest("#reactions,.emote,.talk")) return;
    const pad = e.target.closest(".controls");
    if (!pad || Number(pad.dataset.slot) === choosing) dismiss();
  });
  function positionInput() {
    const viewport = window.visualViewport;
    if (viewport)
      palette.style.setProperty(
        "--keyboard",
        Math.max(0, innerHeight - viewport.height - viewport.offsetTop) + "px",
      );
  }
  window.visualViewport?.addEventListener("resize", positionInput);
  window.visualViewport?.addEventListener("scroll", positionInput);
  function paint(i) {
    for (const b of buttons[i]) {
      const pressed = states[i].pressed(b.dataset.action);
      if (b.classList.contains("held") === pressed) continue;
      b.classList.toggle("held", pressed);
      b.setAttribute("aria-pressed", String(pressed));
    }
  }
  function update(i, source, action) {
    states[i].update(source, action);
    paint(i);
  }
  function reset() {
    dismiss();
    pointers.clear();
    states.forEach((state, i) => {
      state.reset();
      paint(i);
    });
  }
  function clear() {
    reset();
    players = undefined;
    buttons.forEach((row) => (row.length = 0));
    actions.replaceChildren();
    $("pad").replaceChildren();
  }
  function sample(i) {
    if (mode !== "shared" && i !== who) return neutral();
    return states[i].sample(i === who ? motion.x : 0, choosing === i);
  }

  function releasePointer(e) {
    const pointer = pointers.get(e.pointerId);
    if (!pointer) return;
    pointers.delete(e.pointerId);
    update(pointer.slot, e.pointerId);
  }
  function bindPad(b, i, j) {
    const command = commands[j];
    buttons[i].push(b);
    b.dataset.action = command;
    b.setAttribute("aria-pressed", "false");
    b.oncontextmenu = (e) => e.preventDefault();
    b.onpointerdown = (e) => {
      if (e.button !== 0 || !active()) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      const zones =
        j === 2
          ? null
          : buttons[i].slice(0, 2).map((key) => key.getBoundingClientRect());
      pointers.set(e.pointerId, { slot: i, zones, action: command });
      update(i, e.pointerId, command);
    };
    b.onpointermove = (e) => {
      const pointer = pointers.get(e.pointerId);
      if (!pointer?.zones) return;
      if (!e.buttons) return releasePointer(e);
      // Track a steering thumb only within this player's two arrows.
      // A small margin bridges their gap without catching stray swipes.
      const [left, right] = pointer.zones;
      const x = e.clientX,
        y = e.clientY;
      const inside =
        x >= left.left - 12 &&
        x <= right.right + 12 &&
        y >= left.top - 16 &&
        y <= left.bottom + 16;
      const next = inside
        ? x < (left.right + right.left) / 2
          ? "left"
          : "right"
        : undefined;
      if (pointer.action !== next) {
        pointer.action = next;
        update(i, e.pointerId, next);
      }
    };
    b.onlostpointercapture = releasePointer;
    b.onclick = (e) => {
      if (active() && j === 2 && e.detail === 0) {
        update(i, "activate", "jump");
        update(i, "activate");
      }
    };
  }
  window.addEventListener("pointerup", releasePointer, true);
  window.addEventListener("pointercancel", releasePointer, true);
  screen.orientation?.addEventListener("change", reset);
  window.addEventListener("orientationchange", reset);
  function pad(i) {
    const el = document.createElement("div"),
      name = names(players)[i];
    el.style.setProperty("--color", characters[players[i].pick].color);
    el.className = "controls";
    el.dataset.slot = i;
    el.setAttribute("role", "group");
    el.setAttribute("aria-label", name + " controls");
    const caption = document.createElement("span");
    caption.textContent =
      name +
      (mode === "shared" ? "" : mode === "solo" ? " · Active" : " · You");
    const panel = document.createElement("div");
    panel.className = "player-name";
    panel.style.setProperty("--color", characters[players[i].pick].color);
    const emote = document.createElement("button");
    emote.className = "emote";
    emote.title = "React as " + name;
    emote.setAttribute("aria-label", emote.title);
    emote.setAttribute("aria-controls", "reactions");
    emote.setAttribute("aria-expanded", "false");
    emote.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 10v.3m7-.3v.3M8 14q4 5 8 0"/></svg>';
    emote.dataset.slot = i;
    emote.onclick = () => open(i, false);
    const talk = emote.cloneNode(false);
    talk.className = "talk";
    talk.title = "Message as " + name;
    talk.setAttribute("aria-label", talk.title);
    talk.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-6 4v-4a3 3 0 0 1-2-3V7a3 3 0 0 1 3-3Z"/><path d="M8 11h.2m3.8 0h.2m3.8 0h.2"/></svg>';
    talk.onclick = () => open(i, true);
    panel.append(emote, caption, talk);
    actions.append(panel);
    for (let j = 0; j < 3; j++) {
      const b = document.createElement("button");
      const key = bindings[mode === "shared" ? i : 0][j]
        .replace("Key", "")
        .replace("Arrow", "");
      b.innerHTML =
        '<span class="cap"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
        arrows[j] +
        '"/></svg><kbd>' +
        key +
        "</kbd></span>";
      b.setAttribute("aria-label", name + " " + ["left", "right", "jump"][j]);
      if (j === 2) b.className = "go";
      bindPad(b, i, j);
      el.append(b);
    }
    $("pad").append(el);
  }
  function show(next, player = 0, pair = players) {
    clear();
    players = pair;
    mode = next;
    who = player;
    $("pad").className = mode === "shared" ? "" : "single";
    if (mode === "shared") {
      pad(0);
      pad(1);
    } else pad(who);
    if (mode === "solo") {
      const swap = document.createElement("button");
      swap.id = "swap";
      swap.textContent = "Swap";
      swap.onclick = () => show("solo", 1 - who);
      $("pad").append(swap);
    }
  }
  function releaseKey(code) {
    if (code !== "Space" && !bindings.some((keys) => keys.includes(code)))
      return;
    update(0, code);
    update(1, code);
  }
  window.addEventListener("keydown", (e) => {
    if (!active() || e.metaKey || e.altKey || e.ctrlKey) return;
    if (e.code === "Escape" && !palette.hidden) {
      dismiss();
      return;
    }
    if (
      palette.contains(e.target) &&
      (e.target.tagName === "INPUT" || e.code === "Enter" || e.code === "Space")
    )
      return;
    if (e.code === "Enter" && e.target.closest?.("button")) return;
    if (e.code === "Enter") {
      e.preventDefault();
      if (!e.repeat)
        open(mode === "shared" ? Number(e.shiftKey) : who, true, true);
      return;
    }
    if (/^Digit[1-8]$/.test(e.code)) {
      if (!e.repeat)
        react(
          mode === "shared" ? Number(e.shiftKey) : who,
          Number(e.code.slice(-1)) - 1,
        );
      return;
    }
    if (e.code === "Escape") {
      e.preventDefault();
      pause();
      return;
    }
    if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
    if (e.repeat) return;
    const key = e.code === "Space" ? "KeyW" : e.code;
    for (const [i, row] of bindings.entries()) {
      const index = row.indexOf(key);
      if (index >= 0)
        update(mode === "shared" ? i : who, e.code, commands[index]);
    }
    if (e.code === "KeyH" && palette.hidden) toggleHint();
    if (e.code === "KeyQ" && mode === "solo") show("solo", 1 - who);
  });
  window.addEventListener("keyup", (e) => releaseKey(e.code));
  window.addEventListener("blur", reset);
  return { show, sample, reset, clear, who: () => who };
}
