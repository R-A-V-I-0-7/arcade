import { tilt } from "../shared/tilt.js?v=4";
import { $ } from "../shared/arc.js";
import { neutral } from "./journey.js";

const bindings = [
  ["KeyA", "KeyD", "KeyW"],
  ["ArrowLeft", "ArrowRight", "ArrowUp"],
];
const arrows = ["m15 5-7 7 7 7", "m9 5 7 7-7 7", "M5 12l7-7 7 7M12 6v14"];
export function controls(active, pause) {
  const held = new Set(),
    fingers = new Map(),
    edges = new Set(),
    motion = tilt("just-us");
  let mode = "shared",
    who = 0;
  function reset() {
    held.clear();
    edges.clear();
    fingers.clear();
    for (const b of $("pad").querySelectorAll(".held"))
      b.classList.remove("held");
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
      name = i ? "Mint" : "Rose";
    el.className = "controls" + (i ? " cat" : "");
    const caption = document.createElement("span");
    caption.textContent =
      name +
      (mode === "shared" ? "" : mode === "solo" ? " · Active" : " · You");
    el.append(caption);
    for (let j = 0; j < 3; j++) {
      const b = document.createElement("button");
      const key = bindings[i][j].replace("Key", "").replace("Arrow", "");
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
  function show(next, player = 0) {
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
  return { show, sample, reset };
}
