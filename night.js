import { poster } from "./games/going-under/sea.js";
import { city } from "./games/purradox/art.js";
import { menu } from "./games/skyrend/paint.js";

// Reuse the live scenes, drawing only the visible covers at a lower frame rate.
const covers = new Map(),
  visible = new Set();
const still = matchMedia("(prefers-reduced-motion: reduce)");
let frame = 0,
  last = -100;
function draw(time) {
  frame = 0;
  if (time - last >= 50 || still.matches) {
    for (const canvas of visible) covers.get(canvas)(time / 1000);
    last = time;
  }
  if (visible.size && !still.matches) frame = requestAnimationFrame(draw);
}
function refresh() {
  if (!frame) frame = requestAnimationFrame(draw);
}
const observer = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (e.isIntersecting) visible.add(e.target);
    else visible.delete(e.target);
  }
  refresh();
});
for (const [id, paint] of [
  ["under", poster],
  ["purradox", city],
  ["skyrend", menu],
]) {
  for (const el of document.querySelectorAll(
    `#${id} canvas, canvas[data-poster="${id}"]`,
  )) {
    const c = el.getContext("2d");
    c.lineJoin = c.lineCap = "round";
    if (id === "purradox") {
      c.translate(400, 240);
      c.scale(1.68, 1.68);
      c.translate(-400, -232);
    }
    covers.set(el, (t) => paint(c, 800, 480, t, true));
    observer.observe(el);
  }
}
still.addEventListener("change", refresh);
