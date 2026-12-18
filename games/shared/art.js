export function random(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}
export function art(c) {
  function path(p) {
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
  }
  function poly(color, ...p) {
    path(p);
    c.fillStyle = color;
    c.fill();
  }
  function line(color, size, ...p) {
    path(p);
    c.lineWidth = size;
    c.strokeStyle = color;
    c.stroke();
  }
  function oval(color, x, y, w, h = w) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  function grad(g, colors) {
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
    return g;
  }
  function sky(h, ...colors) {
    return grad(c.createLinearGradient(0, 0, 0, h), colors);
  }
  function glow(x, y, r, ...colors) {
    oval(grad(c.createRadialGradient(x, y, 0, x, y, r), colors), x, y, r);
  }
  return { poly, line, oval, sky, glow, grad };
}
