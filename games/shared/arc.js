import { addExit } from "./exit.js";
import { tilt } from "./tilt.js?v=4";
export const $ = (id) => document.getElementById(id),
  clamp = (n, min, max) => Math.max(min, Math.min(n, max));
export const today = () =>
  Number(new Date().toISOString().slice(0, 10).replaceAll("-", ""));
export function read(key) {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}
export function save(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {}
}
export function screenCanvas(el) {
  const c = el.getContext("2d"),
    screen = { c };
  function resize() {
    const d = Math.min(
      2,
      devicePixelRatio,
      Math.sqrt(3200000 / (el.clientWidth * el.clientHeight)),
    );
    screen.w = el.clientWidth;
    screen.h = el.clientHeight;
    el.width = Math.round(screen.w * d);
    el.height = Math.round(screen.h * d);
    c.setTransform(d, 0, 0, d, 0, 0);
    c.lineJoin = "round";
    c.lineCap = "round";
  }
  resize();
  window.addEventListener("resize", resize);
  return screen;
}
export function soundscape(key) {
  let ac,
    muted = read(key + ".silent") === 1;
  const button = $("sound");
  function paint() {
    button.setAttribute("aria-pressed", String(!muted));
    button.innerHTML =
      '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z' +
      (muted ? "M16 10l5 5m0-5-5 5" : "M16 8q4 4 0 8m3-11q7 7 0 14") +
      '"/></svg>';
  }
  function unlock() {
    if (muted) return;
    try {
      ac ??= new AudioContext();
      if (ac.state === "suspended") ac.resume();
    } catch {}
  }
  function note(
    hz,
    length = 0.2,
    volume = 0.05,
    end = hz,
    wave = "sine",
    delay = 0,
  ) {
    if (!ac || muted || document.hidden) return;
    const t = ac.currentTime + delay,
      osc = ac.createOscillator(),
      g = ac.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(volume, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(t);
    osc.stop(t + length + 0.01);
  }
  button.onclick = () => {
    muted = !muted;
    save(key + ".silent", Number(muted));
    paint();
    unlock();
    note(535, 0.19, 0.08, 810);
  };
  window.addEventListener("pointerdown", unlock, { capture: true });
  window.addEventListener("keydown", unlock);
  paint();
  return {
    note,
    chord: (notes, step = 0.086) =>
      notes.forEach((n, i) => note(n, 0.39, 0.064, n, "triangle", i * step)),
  };
}
export function controls(game, pause) {
  const motion = tilt(game);
  const keys = new Set();
  const clear = () => keys.clear();
  window.addEventListener("keydown", (e) => {
    if ($("modal").open || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.code.startsWith("Arrow") || e.code === "Space") e.preventDefault();
    if (e.code === "Escape" && !e.repeat) {
      e.preventDefault();
      pause();
      return;
    }
    keys.add(e.code);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  function background() {
    clear();
    pause();
  }
  window.addEventListener("blur", background);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) background();
  });
  $("pause").onclick = pause;
  function axis(a, b) {
    return +(keys.has(a) || keys.has(b));
  }
  return {
    motion,
    clear,
    get() {
      const x = axis("KeyD", "ArrowRight") - axis("KeyA", "ArrowLeft"),
        y = axis("KeyS", "ArrowDown") - axis("KeyW", "ArrowUp");
      return x || y ? { x, y } : motion;
    },
  };
}
export function panel(eyebrow, title, body, actions, cancel) {
  const el = $("modal");
  el.replaceChildren();
  const header = document.createElement("div");
  header.innerHTML =
    "<small>" +
    eyebrow +
    '</small><h2 id="modal-title">' +
    title +
    "</h2><div class='description'>" +
    body +
    "</div>";
  el.append(header);
  el.setAttribute("aria-labelledby", "modal-title");
  for (const [label, action, style] of actions) {
    const btn = document.createElement("button");
    btn.innerHTML = label;
    btn.className = style || "";
    btn.onclick = () => {
      el.close();
      action();
    };
    el.append(btn);
  }
  addExit(el);
  el.oncancel = (e) => {
    e.preventDefault();
    if (cancel) {
      el.close();
      cancel();
    }
  };
  el.showModal();
  el.scrollTop = 0;
}
export function draw(c) {
  const fill = (col) => {
    if (col) {
      c.fillStyle = col;
      c.fill();
    }
  };
  const stroke = (line, width) => {
    if (line) {
      c.strokeStyle = line;
      c.lineWidth = width;
      c.stroke();
    }
  };
  function oval(x, y, r, h, color, edge, w = 1) {
    c.beginPath();
    c.ellipse(x, y, r, h, 0, 0, 7);
    fill(color);
    stroke(edge, w);
  }
  function box(x, y, w, h, r, color, edge, width = 1) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    fill(color);
    stroke(edge, width);
  }
  function path(points) {
    c.beginPath();
    for (let i = 0; i < points.length; i += 2)
      c.lineTo(points[i], points[i + 1]);
  }
  function poly(color, ...points) {
    path(points);
    c.closePath();
    fill(color);
  }
  function line(color, width, ...points) {
    path(points);
    stroke(color, width);
  }
  function shades(g, colors) {
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
    return g;
  }
  function grad(y, h, ...colors) {
    return shades(c.createLinearGradient(0, y, 0, y + h), colors);
  }
  function glow(x, y, r, color, h = r) {
    oval(
      x,
      y,
      r,
      h,
      shades(c.createRadialGradient(x, y, 0, x, y, r), [
        color,
        color.slice(0, 7) + "00",
      ]),
    );
  }
  return { box, oval, poly, line, grad, glow };
}
