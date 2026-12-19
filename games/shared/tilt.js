// Project gravity into screen coordinates before measuring lean. Using a
// vector keeps steering continuous across beta/gamma angle wraparound.
const rad = Math.PI / 180;
export function orientation(beta, gamma, rotation = 0) {
  if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return null;
  const b = beta * rad,
    g = gamma * rad;
  return project(
    Math.sin(g) * Math.cos(b),
    Math.sin(b),
    Math.cos(g) * Math.cos(b),
    rotation,
  );
}
export function project(x, y, z, rotation) {
  const a = rotation * rad,
    c = Math.cos(a),
    s = Math.sin(a);
  const right = x * c + y * s,
    down = y * c - x * s;
  return {
    roll: Math.atan2(right, Math.hypot(down, z)) / rad,
    pitch: Math.atan2(down, z) / rad,
  };
}
export function axis(value, center) {
  const degrees = ((value - center + 540) % 360) - 180;
  const amount = Math.min(1, Math.max(0, (Math.abs(degrees) - 3) / 16));
  return amount ? Math.sign(degrees) * amount : 0;
}
export function steering(negative, positive, lean) {
  return negative || positive ? Number(positive) - Number(negative) : lean;
}

export function tilt(game) {
  const state = { x: 0, y: 0, active: false };
  if (!navigator.maxTouchPoints && !matchMedia("(any-pointer:coarse)").matches)
    return state;
  const strategy = game === "peak",
    echo = game === "echo";
  const target = document.querySelector(
    strategy ? "header" : echo ? "nav" : "#sound",
  );
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = new URL("./tilt.css", import.meta.url);
  document.head.append(link);
  const button = document.createElement("button");
  button.type = "button";
  button.id = "tilt";
  button.setAttribute("aria-label", "Tilt controls");
  if (strategy) target.querySelector(".brand").after(button);
  else if (echo) target.prepend(button);
  else target.before(button);
  const panel = document.createElement("div");
  panel.id = "tilt-panel";
  panel.hidden = true;
  panel.innerHTML =
    '<div role="status"></div><div hidden><button type="button">Recenter</button><button type="button">Turn off</button></div>';
  document.body.append(panel);
  const [recenter, disable] = panel.querySelectorAll("button");
  let center = null,
    enabled = false,
    automatic = false,
    prior = 0,
    frame,
    angle,
    fromMotion = false,
    wait,
    hide,
    expiration,
    calibration,
    readyAt,
    attempt = 0,
    latest;
  const screenAngle = () =>
    screen.orientation?.angle ?? window.orientation ?? 0;
  function message(text, options = false, duration = 3000) {
    clearTimeout(hide);
    panel.firstChild.textContent = text;
    panel.lastChild.hidden = !options;
    panel.hidden = false;
    hide = setTimeout(() => (panel.hidden = true), duration);
  }
  function status() {
    button.textContent = state.active
      ? "Tilt ✓"
      : enabled
        ? "Hold still"
        : "Tilt";
    button.setAttribute("aria-pressed", String(state.active));
  }
  function reset() {
    center = null;
    latest = null;
    state.x = state.y = 0;
    state.active = false;
    angle = screenAngle();
    readyAt = performance.now() + 320;
    clearTimeout(expiration);
    cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(wait);
    clearTimeout(calibration);
    if (enabled && !document.hidden)
      calibration = setTimeout(() => {
        if (latest && !center) read(latest);
      }, 350);
    if (enabled && !document.hidden)
      wait = setTimeout(
        () =>
          stop(
            "No sensor readings. Check motion access in your browser. Touch still works.",
          ),
        4000,
      );
    status();
  }
  function calibrate() {
    if (!enabled) return;
    reset();
    if (!document.hidden)
      message("Hold your phone still in your playing position.");
  }
  function stop(reason) {
    automatic = false;
    attempt++;
    enabled = false;
    fromMotion = false;
    reset();
    window.removeEventListener("deviceorientation", receive);
    window.removeEventListener("devicemotion", motion);
    try {
      localStorage.removeItem("arcade.tilt");
    } catch {}
    message(reason);
  }
  function read(sample) {
    if (!enabled || !sample || document.hidden) return;
    if (angle !== screenAngle()) calibrate();
    latest = sample;
    const now = performance.now();
    if (!center) {
      if (now < readyAt) return;
      clearTimeout(wait);
      center = sample;
      state.active = true;
      status();
      try {
        localStorage.setItem("arcade.tilt", "1");
      } catch {}
      if (automatic) {
        panel.hidden = true;
        automatic = false;
      } else
        message(
          strategy
            ? "Lean left or right, then return to center for the next choice. Tap Apply to confirm."
            : echo
              ? "Tilt in any direction to move. Tap ◎ to ping."
              : game === "going-under"
                ? "Lean to scuttle. Tap Slap and Jump to fight."
                : game === "purradox"
                  ? "Lean to step. Return to neutral to stop."
                  : game === "skyrend"
                    ? "Lean in any direction to fly. Tap Pulse to reflect shots."
                    : "Tilt left or right to steer. Tap Tilt ✓ to recenter.",
        );
    }
    if (!frame) {
      prior = now;
      frame = requestAnimationFrame(smooth);
    }
    clearTimeout(expiration);
    expiration = setTimeout(() => {
      cancelAnimationFrame(frame);
      frame = 0;
      state.x = state.y = 0;
    }, 1800);
  }
  // Smooth per animation frame, including when orientation events are sparse.
  function smooth(now) {
    const alpha = 1 - Math.exp(-Math.max(0, now - prior) / 50);
    prior = now;
    const x = axis(latest.roll, center.roll),
      y = axis(latest.pitch, center.pitch);
    state.x += (x - state.x) * alpha;
    state.y += (y - state.y) * alpha;
    if (Math.abs(state.x - x) < 0.01) state.x = x;
    if (Math.abs(state.y - y) < 0.01) state.y = y;
    frame = state.x === x && state.y === y ? 0 : requestAnimationFrame(smooth);
  }
  function receive(e) {
    if (!fromMotion) read(orientation(e.beta, e.gamma, screenAngle()));
  }
  function motion(e) {
    // Prefer orientation. Use the accelerometer only if no valid angles arrive.
    if (!fromMotion && (latest || performance.now() < readyAt + 480)) return;
    const a = e.accelerationIncludingGravity;
    if (
      !a ||
      ![a.x, a.y, a.z].every(Number.isFinite) ||
      Math.hypot(a.x, a.y, a.z) < 3
    )
      return;
    fromMotion = true;
    read(project(-a.x, a.y, a.z, screenAngle()));
  }
  async function enable() {
    const ticket = ++attempt;
    try {
      if (!window.isSecureContext)
        return stop(
          "Tilt needs a secure connection. Open the HTTPS arcade link.",
        );
      const api = window.DeviceOrientationEvent || window.DeviceMotionEvent;
      if (!api) return stop("Motion sensors unavailable. Use touch controls.");
      if (typeof api.requestPermission === "function") {
        const answer = await api.requestPermission();
        if (ticket !== attempt) return;
        if (answer !== "granted")
          return stop(
            "Motion access denied. Allow it in browser settings or use touch.",
          );
      }
      enabled = true;
      calibrate();
      window.addEventListener("deviceorientation", receive);
      window.addEventListener("devicemotion", motion);
    } catch {
      stop("Motion access unavailable. Use touch controls.");
    }
  }
  button.onclick = () => {
    if (!enabled) enable();
    else if (!panel.hidden && !panel.lastChild.hidden) panel.hidden = true;
    else
      message(
        "Hold your phone at the angle you want to use as neutral.",
        true,
        6000,
      );
  };
  recenter.onclick = calibrate;
  disable.onclick = () => stop("Tilt off. Touch controls are active.");
  screen.orientation?.addEventListener?.("change", calibrate);
  window.addEventListener("orientationchange", calibrate);
  document.addEventListener("visibilitychange", calibrate);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) calibrate();
  });
  status();
  if (strategy) navigate(state);
  try {
    if (
      localStorage.getItem("arcade.tilt") === "1" &&
      !window.DeviceOrientationEvent?.requestPermission &&
      !window.DeviceMotionEvent?.requestPermission
    ) {
      automatic = true;
      enable();
    }
  } catch {}
  return state;
}

// Peak Hour is a strategy game. Motion changes selection only. An explicit
// tap on the action bar is required before any purchase or incident response.
function navigate(state) {
  const confirm = document.createElement("button");
  confirm.type = "button";
  confirm.id = "tilt-confirm";
  confirm.hidden = true;
  document.body.append(confirm);
  let selected = null,
    direction = 0;
  function clear() {
    selected?.classList.remove("tilt-choice");
    selected = null;
    confirm.hidden = true;
    document.body.classList.remove("tilt-picking");
  }
  confirm.onclick = () => {
    if (
      selected &&
      !selected.disabled &&
      state.active &&
      !document.querySelector("dialog[open]")
    ) {
      const target = selected;
      clear();
      target.click();
    }
  };
  setInterval(() => {
    if (
      !state.active ||
      document.hidden ||
      document.querySelector("dialog[open]")
    ) {
      clear();
      direction = 0;
      return;
    }
    if (selected?.disabled) clear();
    if (Math.abs(state.x) < 0.24) {
      direction = 0;
      return;
    }
    if (Math.abs(state.x) < 0.5) return;
    const sign = Math.sign(state.x);
    if (direction === sign) return;
    direction = sign;
    const choices = [...document.querySelectorAll("#fixes button,.buy")].filter(
      (b) => !b.disabled,
    );
    if (!choices.length) {
      clear();
      return;
    }
    let index = selected ? choices.indexOf(selected) : sign > 0 ? -1 : 0;
    clear();
    selected = choices[(index + sign + choices.length) % choices.length];
    selected.classList.add("tilt-choice");
    const label =
      selected.querySelector("span")?.firstChild?.textContent ??
      selected.textContent;
    const price = selected.querySelector("strong")?.textContent;
    confirm.textContent = "Apply · " + label + (price ? " · " + price : "");
    confirm.hidden = false;
    document.body.classList.add("tilt-picking");
  }, 80);
}
