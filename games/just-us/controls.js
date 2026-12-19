import { tilt } from "../shared/tilt.js?v=4";
import { $ } from "../shared/arc.js";
import { neutral } from "./journey.js?v=wish";
import { characters, names, reactions } from "./players.js?v=wish";

const bindings = [
  ["KeyA", "KeyD", "KeyW"],
  ["ArrowLeft", "ArrowRight", "ArrowUp"],
];
const arrows = ["m15 5-7 7 7 7", "m9 5 7 7-7 7", "M5 12l7-7 7 7M12 6v14"];
export function controls(active, pause, react) {
  const held = new Set(),
    fingers = new Map(),
    edges = new Set(),
    motion = tilt("just-us");
  let mode = "shared",
    who = 0,
    players;
  const palette = $("reactions");
  let choosing = -1;
  function dismiss() {
    choosing = -1;
    palette.hidden = true;
    for (const b of $("pad").querySelectorAll(".emote"))
      b.setAttribute("aria-expanded", "false");
  }
  for (const [n, [icon, title]] of reactions.entries()) {
    const btn = document.createElement("button");
    btn.textContent = icon;
    btn.setAttribute("aria-label", title);
    btn.title = title;
    btn.onclick = () => {
      if (active() && choosing >= 0) react(choosing, n);
      dismiss();
    };
    palette.append(btn);
  }
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("#reactions,.emote")) dismiss();
  });

  function reset() {
    dismiss();
    held.clear();
    edges.clear();
    fingers.clear();
    for (const b of $("pad").querySelectorAll(".held"))
      b.classList.remove("held");
  }
  function clear() {
    reset();
    players = undefined;
    palette.removeAttribute("aria-label");
    $("pad").replaceChildren();
  }
  function jump(i) {
    edges.add(mode === "shared" ? i : who);
  }
  function sample(i) {
    if (mode !== "shared" && i !== who) return neutral();
    const down = (j) =>
      [...fingers.values()].includes(3 * i + j) ||
      bindings.some(
        (row, k) => (mode !== "shared" || i === k) && held.has(row[j]),
      );
    const axis =
      down(0) || down(1)
        ? Number(down(1)) - Number(down(0))
        : i === who
          ? motion.x
          : 0;
    return { axis, jump: edges.delete(i) };
  }
  function pad(i) {
    const el = document.createElement("div"),
      name = names(players)[i];
    el.style.setProperty("--color", characters[players[i].pick].color);
    el.className = "controls" + (i ? " cat" : "");
    const caption = document.createElement("span");
    caption.textContent =
      name +
      (mode === "shared" ? "" : mode === "solo" ? " · Active" : " · You");
    const panel = document.createElement("div");
    panel.className = "player-name";
    const emote = document.createElement("button");
    emote.className = "emote";
    emote.title = "React as " + name;
    emote.setAttribute("aria-label", emote.title);
    emote.setAttribute("aria-controls", "reactions");
    emote.setAttribute("aria-expanded", "false");
    emote.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8.5 10v.3m7-.3v.3M8 14q4 5 8 0"/></svg>';
    emote.onclick = () => {
      const open = choosing === i;
      dismiss();
      if (open || !active()) return;
      choosing = i;
      emote.setAttribute("aria-expanded", "true");
      palette.style.setProperty("--color", characters[players[i].pick].color);
      palette.setAttribute("aria-label", "React as " + name);
      palette.dataset.side =
        mode === "shared" ? (i ? "right" : "left") : "solo";
      palette.hidden = false;
    };
    panel.append(emote, caption);
    el.append(panel);
    for (let j = 0; j < 3; j++) {
      const b = document.createElement("button");
      const key = bindings[mode === "shared" ? i : 0][j]
        .replace("Key", "")
        .replace("Arrow", "");
      b.innerHTML =
        '<svg viewBox="0 0 24 24"><path d="' +
        arrows[j] +
        '"/></svg><kbd>' +
        key +
        "</kbd>";
      b.setAttribute("aria-label", name + " " + ["left", "right", "jump"][j]);
      if (j === 2) b.className = "go";
      b.onpointerdown = (e) => {
        e.preventDefault();
        if (!active()) return;
        b.setPointerCapture(e.pointerId);
        b.classList.add("held");
        fingers.set(e.pointerId, i * 3 + j);
        if (j === 2) jump(i);
      };
      b.onpointerup =
        b.onpointercancel =
        b.onlostpointercapture =
          (e) => {
            fingers.delete(e.pointerId);
            b.classList.remove("held");
          };
      b.onclick = (e) => {
        if (j === 2 && active() && e.detail === 0) jump(i);
      };
      el.append(b);
    }
    $("pad").append(el);
  }
  function show(next, player = 0, pair = players) {
    players = pair;
    reset();
    mode = next;
    who = player;
    $("pad").replaceChildren();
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
  window.addEventListener("keydown", (e) => {
    if (!active() || e.metaKey || e.altKey || e.ctrlKey) return;
    if (e.code === "Escape" && !palette.hidden) {
      dismiss();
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
    held.add(e.code);
    if (e.code === "KeyW" || e.code === "Space") jump(0);
    if (e.code === "ArrowUp") jump(1);
    if (e.code === "KeyQ" && mode === "solo") show("solo", 1 - who);
  });
  window.addEventListener("keyup", (e) => held.delete(e.code));
  window.addEventListener("blur", reset);
  return { show, sample, reset, clear, who: () => who };
}
