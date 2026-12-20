// Request fullscreen directly from the tap. Most phones require the document
// to be fullscreen before they will accept an orientation lock.
if (navigator.maxTouchPoints || matchMedia("(any-pointer: coarse)").matches)
  install();

function install() {
  const root = document.documentElement;
  const startSelector = root.dataset.landscapeStart;
  const current = () =>
    document.fullscreenElement || document.webkitFullscreenElement;
  const orientation = screen.orientation;
  const request = root.requestFullscreen || root.webkitRequestFullscreen;
  const exit = document.exitFullscreen || document.webkitExitFullscreen;
  const close = document.querySelector(".arcade-close");
  const tools = document.createElement("div");
  tools.className = "screen-tools";
  const button = document.createElement("button");
  button.id = "landscape";
  button.type = "button";
  button.innerHTML = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <g class="expand">
        <rect x="2" y="8" width="20" height="13" rx="3"/>
        <path d="M18.5 13v3M5 5a9 9 0 0 1 12-1l1 1m0-4v4h-4"/>
      </g>
      <path class="shrink" d="M3 9h6V3m6 0v6h6M3 15h6v6m6 0v-6h6"/>
    </svg><span></span>`;
  // Echo has a separate desktop-only fullscreen shortcut.
  document.getElementById("full")?.remove();
  close.before(tools);
  tools.append(close, button);

  // The rotation control occupies the same spot as the original landscape
  // button. Keep the fullscreen exit beside it when native rotation works.
  const turn = document.createElement("button");
  turn.id = "rotate-view";
  turn.type = "button";
  turn.hidden = true;
  turn.innerHTML = `
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="8" width="20" height="13" rx="3"/>
      <path d="M18.5 13v3M5 5a9 9 0 0 1 12-1l1 1m0-4v4h-4"/>
    </svg>`;
  if (startSelector) button.before(turn);

  const notice = document.createElement("div");
  notice.id = "landscape-notice";
  notice.setAttribute("role", "status");
  document.body.append(notice);
  let active = false,
    timer,
    checkRotation,
    busy = false,
    lock = null;
  function message(text) {
    clearTimeout(timer);
    notice.textContent = text;
    if (text) timer = setTimeout(() => message(""), 4300);
  }
  function sync() {
    const wasActive = active;
    active = !!current();
    button.setAttribute("aria-pressed", String(active));
    button.title = active ? "Exit fullscreen" : "Landscape fullscreen";
    button.setAttribute("aria-label", button.title);
    button.lastElementChild.textContent = active
      ? "Exit fullscreen"
      : "Landscape";
    if (!active) release();
    else if (!wasActive) rotate();
  }
  function release() {
    clearTimeout(checkRotation);
    turn.hidden = true;
    if (lock) {
      lock = null;
      try {
        orientation.unlock();
      } catch {
        // Some browsers already release the lock when fullscreen ends.
      }
    }
    message("");
  }
  const wide = matchMedia("(orientation: landscape)");
  function rotateHint(direction = "landscape") {
    if (!current() || wide.matches === (direction === "landscape")) return;
    message(
      direction === "landscape"
        ? "Turn your phone sideways to play in landscape."
        : "Turn your phone upright to play in portrait.",
    );
  }
  async function rotate(direction = "landscape") {
    if (!orientation?.lock) return rotateHint(direction);
    clearTimeout(checkRotation);
    message("");
    // Also cover a browser accepting the lock without rotating the viewport.
    checkRotation = setTimeout(() => rotateHint(direction), 1300);
    const attempt = { direction };
    lock = attempt;
    try {
      await orientation.lock(direction);
      if (lock !== attempt || !current() || !startSelector) return;
      const next = direction === "landscape" ? "portrait" : "landscape";
      turn.dataset.next = next;
      turn.title = "Switch to " + next;
      turn.setAttribute("aria-label", turn.title);
      turn.hidden = false;
    } catch {
      if (lock !== attempt) return;
      release();
      rotateHint(direction);
    }
  }
  turn.addEventListener("click", () => {
    if (current() && !turn.hidden) rotate(turn.dataset.next);
  });

  // Consume the default only on a game start. Capture handles a picker that
  // removes its own buttons, including Ready on a guest's device.
  function start(event) {
    if (!event.target.closest?.(startSelector)) return;
    document.removeEventListener("click", start, true);
    if (!current()) toggleFullscreen();
  }
  if (startSelector) document.addEventListener("click", start, true);
  button.addEventListener("click", () => {
    document.removeEventListener("click", start, true);
    toggleFullscreen();
  });

  async function toggleFullscreen() {
    if (busy) return;
    if (!request || !exit) {
      message(
        wide.matches
          ? "Fullscreen is unavailable in this browser."
          : "Turn your phone sideways. Fullscreen is unavailable in this browser.",
      );
      return;
    }
    const leaving = !!current();
    message("");
    busy = true;
    try {
      if (leaving) await exit.call(document);
      else await request.call(root, { navigationUI: "hide" });
      sync();
    } catch {
      message(
        leaving
          ? "Use your browser controls to exit fullscreen."
          : "Fullscreen blocked. Open the game in your browser and try again.",
      );
    } finally {
      busy = false;
    }
  }
  for (const event of ["fullscreenchange", "webkitfullscreenchange"])
    document.addEventListener(event, sync);
  wide.addEventListener?.("change", () => {
    if (lock) {
      if (wide.matches === (lock.direction === "landscape")) message("");
    } else if (wide.matches) message("");
    else rotateHint();
  });
  window.addEventListener("pagehide", release);
  window.addEventListener("pageshow", sync);
  sync();
}
