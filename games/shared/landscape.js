// Request fullscreen directly from the tap. Most phones require the document
// to be fullscreen before they will accept an orientation lock.
if (navigator.maxTouchPoints || matchMedia("(any-pointer: coarse)").matches)
  install();

function install() {
  const root = document.documentElement;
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
  function rotateHint() {
    if (current() && !wide.matches)
      message("Turn your phone sideways to play in landscape.");
  }
  async function rotate() {
    if (!orientation?.lock) return rotateHint();
    // Also cover a browser accepting the lock without rotating the viewport.
    checkRotation = setTimeout(rotateHint, 1300);
    const attempt = {};
    lock = attempt;
    try {
      await orientation.lock("landscape");
    } catch {
      if (lock !== attempt) return;
      clearTimeout(checkRotation);
      lock = null;
      rotateHint();
    }
  }

  button.addEventListener("click", async () => {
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
  });
  for (const event of ["fullscreenchange", "webkitfullscreenchange"])
    document.addEventListener(event, sync);
  wide.addEventListener?.("change", () => {
    if (wide.matches) message("");
    else if (!lock) rotateHint();
  });
  window.addEventListener("pagehide", release);
  window.addEventListener("pageshow", sync);
  sync();
}
