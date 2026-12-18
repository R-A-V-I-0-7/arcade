import {
  ink,
  mint,
  yellow,
  red,
  blue,
  purple,
  white,
  parts,
  box,
  device,
} from "./hardware.js";
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export const locations = [
  "routing",
  "API pool",
  "read path",
  "write path",
  "primary storage",
  "read pool",
];
export function createBoard(c) {
  let now = 0,
    change,
    hover,
    mode;
  function wire(points, active, time, bad = false) {
    c.beginPath();
    for (let [x, y] of points) c.lineTo(x, y);
    c.strokeStyle = active ? ink : "#99b6ad";
    c.setLineDash(active ? [] : [6, 6]);
    c.lineWidth = active ? 5 : 2;
    c.stroke();
    c.setLineDash([]);
    if (!active) return;
    let lengths = points
        .slice(1)
        .map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1])),
      len = lengths.reduce((a, b) => a + b);
    for (let a = (time * 0.14) % 48; a < len; a += 48) {
      let k = 0,
        p = a;
      while (p > lengths[k] && k < lengths.length - 1) p -= lengths[k++];
      let [x, y] = points[k],
        f = p / lengths[k];
      let px = x + (points[k + 1][0] - x) * f,
        py = y + (points[k + 1][1] - y) * f;
      c.save();
      c.translate(px, py);
      c.rotate(Math.PI / 4);
      box(c, -5, -5, 10, 10, bad ? red : yellow);
      c.restore();
    }
  }
  function node(i, x, y, title, detail, active = true, bad = false) {
    const selected = change?.i === i,
      preview = hover === i && mode === "plan",
      accent = selected
        ? change.refund
          ? "#ba480d"
          : "#007457"
        : preview
          ? "#2455ab"
          : ink;
    const age = selected ? Math.max(0, now - change.start) : 2000;
    const wave = reduced.matches ? 0 : Math.sin(now / 780 + i);
    const lift = reduced.matches ? 0 : Math.max(0, 1 - age / 850);
    const bounce = lift * Math.sin(lift * Math.PI);
    c.save();
    c.translate(x, y);
    c.textAlign = "center";
    function plate(dx, dy, paint, line, width) {
      c.beginPath();
      c.roundRect(dx - 58, dy - 55, 116, 110, 14);
      c.fillStyle = paint;
      c.fill();
      c.strokeStyle = line;
      c.lineWidth = width;
      c.stroke();
    }
    if (!active && !selected && !preview) c.globalAlpha = 0.65;
    plate(0, 6, active ? "#8aacaa" : "#bcd2ce", accent, 2);
    c.translate(0, -bounce * 5);
    plate(
      0,
      0,
      selected
        ? change.refund
          ? "#ffebd0"
          : "#bdffe1"
        : preview
          ? "#d8ebff"
          : bad
            ? "#ffdccf"
            : white,
      accent,
      selected || preview ? 4 : 2,
    );
    c.fillStyle = "#102c3525";
    c.beginPath();
    c.ellipse(0, 6, 25 - 6 * bounce, 5, 0, 0, 7);
    c.fill();
    c.save();
    c.translate(0, -21 - (active ? wave * 1.7 : 0) - 7 * bounce);
    c.scale(0.96 + 0.13 * bounce, 0.96 + 0.13 * bounce);
    device(
      c,
      i,
      0,
      0,
      i === 6 ? blue : parts[i][3],
      0.48 + wave * 0.1 + bounce * 0.45,
      0.36 + wave * 0.035 + bounce * 0.15,
      active ? now : 0,
    );
    c.restore();
    c.fillStyle = ink;
    c.font = "bold 18px Arial";
    c.fillText(title, 0, 28);
    c.font = "bold 16px monospace";
    c.fillStyle = bad ? "#a52b13" : ink;
    c.fillText(detail, 0, 47);
    if (selected || preview) {
      c.fillStyle = accent;
      c.beginPath();
      c.arc(43, -39, 14, 0, 7);
      c.fill();
      c.fillStyle = white;
      c.font = "bold 20px Arial";
      c.fillText(selected ? (change.refund ? "↶" : "✓") : "+", 43, -32);
    }
    c.restore();
  }
  return function draw(frame) {
    ({ change, hover, mode } = frame);
    let { r, stack, time } = frame;
    now = time;
    c.setTransform(2, 0, 0, 2, 0, 0);
    c.clearRect(0, 0, 720, 400);
    let [lb, apis, cache, q, db, rep] = stack,
      tm = now * (mode === "run" ? 1.7 : 0.52);
    let hot = r.load > r.primary,
      over = r.incoming > r.cap;
    wire(
      [
        [76, 200],
        [344, 200],
      ],
      true,
      tm,
      over,
    );
    wire(
      [
        [344, 200],
        [423, 200],
        [423, 69],
        [508, 69],
      ],
      !!cache,
      tm,
    );
    wire(
      [
        [344, 200],
        [423, 200],
        [423, 331],
        [508, 331],
      ],
      !!q,
      tm,
    );
    wire(
      [
        [508, 331],
        [644, 331],
        [644, 200],
      ],
      !!q,
      tm,
      !!r.missed.Writes,
    );
    wire(
      [
        [344, 200],
        [644, 200],
      ],
      true,
      tm,
      hot && !q,
    );
    wire(
      [
        [344, 200],
        [423, 200],
        [423, 134],
        [644, 134],
        [644, 69],
      ],
      !!rep,
      tm,
    );
    node(6, 74, 200, "Clients", r.incoming + " req/s");
    node(
      0,
      209,
      200,
      lb ? "Balancer" : "Direct",
      lb ? "Online" : apis > 1 ? "1 active" : "1 route",
    );
    node(1, 344, 200, "API ×" + apis, r.cap + " req/s", true, over);
    node(2, 508, 69, "Redis", cache ? r.hits + " hits/s" : "Offline", !!cache);
    node(
      5,
      644,
      69,
      "Replica ×" + rep,
      rep ? r.replica + " reads/s" : "Offline",
      !!rep,
    );
    node(4, 644, 200, "Primary", r.load + "/" + r.primary + " ops", true, hot);
    node(
      3,
      508,
      331,
      "Queue",
      q ? r.pending + "/100" : "Offline",
      !!q,
      !!r.missed.Writes,
    );
    c.textAlign = "left";
    c.fillStyle = ink;
    c.font = "bold 17px monospace";
    c.fillStyle = change?.refund ? "#a33a07" : ink;
    c.font = "bold 21px Arial";
    c.fillText(
      change
        ? (change.refund ? "↶ Removed " : "✓ Added ") + parts[change.i][0]
        : "Request flow",
      17,
      39,
    );
    c.fillStyle = "#395b56";
    c.font = "bold 17px monospace";
    c.fillText(
      change
        ? locations[change.i].toUpperCase() +
            "  ·  " +
            (change.refund ? "+" : "−") +
            "$" +
            parts[change.i][1]
        : "API → reads + writes",
      17,
      66,
    );
    c.fillStyle = ink;
    c.font = "bold 16px monospace";
    [
      ["API", r.incoming, r.cap],
      ["DB", r.load, r.primary],
    ].forEach(([label, v, cap], i) => {
      let y = 311 + i * 37;
      c.fillText(label, 18, y + 12);
      box(c, 61, y, 186, 14, white);
      c.fillStyle = v > cap ? red : mint;
      c.fillRect(62, y + 1, 184 * Math.min(1, v / Math.max(1, cap)), 12);
      c.fillStyle = ink;
      c.fillText(v + " / " + cap, 260, y + 12);
    });
  };
}
