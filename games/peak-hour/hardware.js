export const ink = "#172f33",
  mint = "#67e4b5",
  yellow = "#ffd365",
  red = "#ff8269",
  blue = "#83c6ff",
  purple = "#bdabfa",
  white = "#fffef8";
export const parts = [
  ["Balancer", 3, "Routes traffic to extra servers.", blue, 1],
  ["API server", 4, "Adds 30 requests/s with a balancer.", mint, 8],
  ["Redis", 5, "Serves 75% of reads after the API.", red, 1],
  ["Write queue", 3, "Buffers up to 100 pending writes.", yellow, 1],
  ["Primary DB", 5, "Adds 20 operations/s to the primary.", purple, 7],
  ["Read replica", 4, "Handles up to 25 reads/s.", blue, 5],
];
export function box(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
  c.strokeStyle = ink;
  c.lineWidth = 2;
  c.strokeRect(x, y, w, h);
}
// Project each device from local 3D coordinates. The visible faces are
// painted back to front for the bounded camera angles used on the board.
export function device(
  c,
  type,
  x,
  y,
  color,
  yaw = 0.48,
  pitch = 0.38,
  clock = 0,
) {
  c.save();
  c.translate(x, y);
  c.lineJoin = "round";
  c.lineCap = "round";
  const a = Math.cos(yaw),
    b = Math.sin(yaw),
    u = Math.sin(pitch),
    v = Math.cos(pitch);
  const point = (x, y, z) => [x * a - z * b, y * v + (x * b + z * a) * u];
  function face(vertices, paint, edge = 1.7) {
    c.beginPath();
    for (let p of vertices) c.lineTo(...point(...p));
    c.closePath();
    c.fillStyle = paint;
    c.fill();
    if (edge) {
      c.strokeStyle = ink;
      c.lineWidth = edge;
      c.stroke();
    }
  }
  function block(x, y, z, w, h, d, col) {
    let X = x + w,
      Y = y + h,
      Z = z + d;
    let side = [
      [X, y, z],
      [X, y, Z],
      [X, Y, Z],
      [X, Y, z],
    ];
    let top = [
      [x, y, z],
      [X, y, z],
      [X, y, Z],
      [x, y, Z],
    ];
    face(side, col);
    face(side, "#0824384d", 0);
    face(
      [
        [x, y, Z],
        [X, y, Z],
        [X, Y, Z],
        [x, Y, Z],
      ],
      col,
    );
    face(top, col);
    face(top, "#ffffff66", 0);
  }
  function panel(x, y, z, w, h, col) {
    face(
      [
        [x, y, z],
        [x + w, y, z],
        [x + w, y + h, z],
        [x, y + h, z],
      ],
      col,
      0,
    );
  }
  if (type === 6) {
    block(-13, 16, -6, 26, 4, 15, blue);
    block(-4, 6, -3, 8, 12, 6, white);
    block(-23, -21, -5, 46, 30, 10, white);
    panel(-20, -18, 5, 40, 24, ink);
    for (let j = 0; j < 5; j++)
      panel(-15 + 3 * Math.min(j, 4 - j), -13 + j * 3, 5, 4, 3, mint);
    panel(-3, -1, 5, 12, 3, mint);
  } else if (type === 4 || type === 5) {
    for (let j = 1; j >= -1; j--) {
      let y = j * 13;
      c.beginPath();
      c.ellipse(0, y * v + 6 * v, 22, 22 * u, 0, 0, Math.PI);
      c.lineTo(-22, (y - 6) * v);
      c.lineTo(22, (y - 6) * v);
      c.closePath();
      let grad = c.createLinearGradient(-22, 0, 22, 0);
      grad.addColorStop(0, white);
      grad.addColorStop(0.2, color);
      grad.addColorStop(0.7, color);
      grad.addColorStop(1, "#456579");
      c.fillStyle = grad;
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = ink;
      c.stroke();
      c.beginPath();
      c.ellipse(0, (y - 6) * v, 22, 22 * u, 0, 0, 7);
      c.fillStyle = j === -1 ? white : color;
      c.fill();
      c.stroke();
      let xx = Math.sin(yaw + j * 0.19) * 20;
      c.fillStyle = ink;
      c.fillRect(xx - 2, y * v + Math.sqrt(484 - xx * xx) * u - 2, 5, 4);
    }
    c.fillStyle = color;
    c.font = "900 13px Arial";
    c.textAlign = "center";
    c.fillText(type === 4 ? "P" : "R", 0, -14);
  } else if (type === 2) {
    for (let j = 1; j >= -1; j--) block(-18, j * 12 - 5, -17, 36, 8, 34, color);
    face(
      [
        [-10, -17, 0],
        [0, -17, -10],
        [10, -17, 0],
        [0, -17, 10],
      ],
      white,
      1,
    );
  } else if (type === 3) {
    block(-24, 11, -13, 48, 6, 26, color);
    for (let j = -1; j <= 1; j++) {
      let y = -12 - 3 * Math.sin(clock / 280 + j);
      block(j * 15 - 6, y, -9, 12, 23, 18, j === 0 ? white : color);
      panel(j * 15 - 4, y + 5, 9, 8, 3, ink);
    }
  } else {
    for (let j = 0; j < (type ? 3 : 1); j++) {
      let y = 9 - j * 14;
      block(-20, y, -13, 40, 12, 26, color);
      for (let k = 0; k < 5; k++) panel(-16 + k * 4, y + 3, 13, 2, 6, ink);
      panel(
        10,
        y + 4,
        13,
        6,
        4,
        Math.sin(clock / 290 + j) > 0 ? yellow : white,
      );
    }
    if (!type) {
      for (let x of [-13, 13]) {
        block(x - 2, -13, -2, 4, 22, 4, ink);
        block(x - 5, -18, -5, 10, 10, 10, blue);
      }
      block(-7, -7, 4, 14, 12, 10, white);
    }
  }
  c.restore();
}
