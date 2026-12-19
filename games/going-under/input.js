import { $ } from "../shared/arc.js";
import { tilt } from "../shared/tilt.js?v=4";
import { actions, move } from "./island.js";

export function controller(active, menu) {
  const motion = tilt("going-under"),
    keys = new Set(),
    stick = $("stick"),
    nub = stick.firstElementChild;
  let tap = actions(),
    drag;
  function release() {
    drag = null;
    stick.style.left =
      stick.style.top =
      stick.style.bottom =
      nub.style.transform =
        "";
  }
  function clear() {
    keys.clear();
    tap = actions();
    release();
  }
  function sample() {
    const down = (a, b) => Number(keys.has(a) || keys.has(b));
    const x = down("KeyD", "ArrowRight") - down("KeyA", "ArrowLeft");
    const y = down("KeyS", "ArrowDown") - down("KeyW", "ArrowUp");
    const v = drag || (x || y ? { x, y } : motion);
    const data = { ...tap, ...move(v.x, v.y) };
    tap = actions();
    return data;
  }
  window.addEventListener("keydown", (e) => {
    if (!active() || e.metaKey || e.altKey || e.ctrlKey) return;
    if (e.code === "Escape") {
      e.preventDefault();
      menu();
      return;
    }
    if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === "Space") tap.slap = true;
    if (e.code.startsWith("Shift") || e.code === "KeyJ") tap.hop = true;
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", clear);
  for (const k of ["slap", "hop"]) {
    $(k).onpointerdown = (e) => {
      e.preventDefault();
      if (active()) tap[k] = true;
    };
    $(k).onclick = (e) => {
      if (active() && e.detail === 0) tap[k] = true;
    };
  }
  const world = $("world");
  world.onpointerdown = (e) => {
    if (!active() || drag) return;
    const r = stick.offsetWidth / 2;
    drag = {
      id: e.pointerId,
      ox: e.clientX,
      oy: e.clientY,
      x: 0,
      y: 0,
      r: r * 0.71,
    };
    stick.style.left = e.clientX - r + "px";
    stick.style.top = e.clientY - r + "px";
    stick.style.bottom = "auto";
    world.setPointerCapture(e.pointerId);
  };
  world.onpointermove = (e) => {
    if (e.pointerId !== drag?.id) return;
    Object.assign(
      drag,
      move((e.clientX - drag.ox) / drag.r, (e.clientY - drag.oy) / drag.r),
    );
    nub.style.transform =
      "translate(" + drag.x * drag.r + "px," + drag.y * drag.r + "px)";
  };
  world.onlostpointercapture = world.onpointercancel = (e) => {
    if (e.pointerId === drag?.id) release();
  };
  return { clear, sample };
}
