// Preview and live play use the same fixed-step collision and damage rules.
export const dt = 1 / 120;
export const speed = [700, 940, 1190];
export const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const has = (s, p) => s.perks.includes(p);
function event(s, kind, p, data = {}) {
  s.events.push({ kind, x: p.x, y: p.y, ...data });
}
function damage(s, b, amount) {
  if (b.hp <= 0) return;
  b.hp = Math.max(0, b.hp - amount);
  s.hits++;
  s.value += 50 * s.hits;
  event(s, "hit", b, { amount, id: b.id, dead: b.hp === 0 });
  if (b.hp === 0 && has(s, "bomb")) {
    event(s, "blast", b);
    for (const o of s.bots) if (o.hp > 0 && dist(o, b) <= 115) damage(s, o, 1);
  }
}
function attack(s, b) {
  if (s.trick && !s.bounced) {
    event(s, "block", b);
    return;
  }
  const bonus =
    (s.bank ? 2 : 0) +
    (s.hot ? 3 : 0) +
    Number(s.direct > 0 && has(s, "streak"));
  s.bank = s.hot = false;
  s.direct++;
  damage(s, b, 1 + bonus);
  if (has(s, "spark")) {
    const other = s.bots
      .filter((o) => o.hp && o !== b && dist(o, b) <= 155)
      .sort((a, c) => dist(a, b) - dist(c, b))[0];
    if (other) {
      event(s, "arc", b, { tx: other.x, ty: other.y });
      damage(s, other, 1);
    }
  }
}
function reflect(s, p, x, y) {
  const d = p.vx * x + p.vy * y;
  if (d >= 0) return;
  p.vx -= 1.95 * d * x;
  p.vy -= 1.95 * d * y;
  if (!p.id) {
    s.bounced = true;
    if (has(s, "bank")) s.bank = true;
  }
  if (d < -120) event(s, "rail", p);
}
function bounds(s, p) {
  const m = 20 + p.r;
  if (p.x < m) {
    p.x = m;
    reflect(s, p, 1, 0);
  }
  if (p.y < m) {
    p.y = m;
    reflect(s, p, 0, 1);
  }
  if (p.x > 400 - m) {
    p.x = 400 - m;
    reflect(s, p, -1, 0);
  }
  if (p.y > 540 - m) {
    p.y = 540 - m;
    reflect(s, p, 0, -1);
  }
}
function collide(s, a, b) {
  const d = dist(a, b),
    overlap = a.r + b.r - d;
  if (overlap <= 0) return;
  const x = d ? (b.x - a.x) / d : 1,
    y = d ? (b.y - a.y) / d : 0;
  const v = (a.vx - b.vx) * x + (a.vy - b.vy) * y;
  if (!a.id && has(s, "ghost")) {
    if (!s.passing.has(b.id)) attack(s, b);
    s.passing.add(b.id);
    return;
  }
  a.x -= overlap * x * 0.5;
  a.y -= overlap * y * 0.5;
  b.x += overlap * x * 0.5;
  b.y += overlap * y * 0.5;
  if (v <= 0) return;
  const kick = !a.id && has(s, "heavy") ? 1.25 : 0.72;
  const recoil = a.id ? 0.83 : 1.48;
  b.vx += v * x * kick;
  b.vy += v * y * kick;
  a.vx -= v * x * recoil;
  a.vy -= v * y * recoil;
  if (!a.id) attack(s, b);
  else if (v > 65) {
    const amount = has(s, "heavy") ? 2 : 1;
    damage(s, a, amount);
    damage(s, b, amount);
  }
}
function integrate(s, p) {
  const v = Math.hypot(p.vx, p.vy);
  if (!v) return;
  p.x += dt * p.vx;
  p.y += dt * p.vy;
  const k = Math.max(0, 1 - (dt * (p.id ? 810 : 680)) / v);
  p.vx *= k;
  p.vy *= k;
  bounds(s, p);
  for (const pin of s.pins) {
    const d = dist(p, pin);
    if (d >= p.r + pin.r) continue;
    const x = d ? (p.x - pin.x) / d : 1,
      y = d ? (p.y - pin.y) / d : 0;
    p.x = pin.x + x * (p.r + pin.r);
    p.y = pin.y + y * (p.r + pin.r);
    reflect(s, p, x, y);
    if (!p.id) {
      if (has(s, "spring")) s.hot = true;
      event(s, "pin", pin);
    }
  }
}
export function cleared(s) {
  if (s.goal === "stars") return !s.stars.length;
  return !s.bots.some((b) => b.hp && (s.goal !== "crown" || b.type === "king"));
}
export function threatens(b, p) {
  if (!b.hp) return false;
  if (b.type === "mine") return dist(p, b) <= 91;
  if (b.type === "sniper") return dist(p, b.target) <= 72;
  const dx = Math.abs(p.x - b.x),
    dy = Math.abs(p.y - b.y);
  return (
    ((b.vertical || b.type === "king") && dx <= 28) ||
    ((!b.vertical || b.type === "king") && dy <= 28)
  );
}
export function launch(s, angle, power) {
  s.shots--;
  s.hits = 0;
  s.direct = 0;
  s.value = 0;
  s.events = [];
  s.bounced = s.bank = s.hot = false;
  s.passing = new Set();
  s.tick = 0;
  for (const b of s.bots) b.target = { x: s.player.x, y: s.player.y };
  s.player.vx = Math.cos(angle) * speed[power];
  s.player.vy = Math.sin(angle) * speed[power];
}
export function step(s) {
  const p = s.player;
  s.tick++;
  s.events = [];
  integrate(s, p);
  for (const b of s.bots)
    if (b.hp) {
      integrate(s, b);
      if (dist(p, b) > p.r + b.r) s.passing.delete(b.id);
      collide(s, p, b);
    }
  for (const b of s.bots)
    for (const other of s.bots) {
      if (b.hp && other.hp && b.id < other.id) collide(s, b, other);
    }
  for (const b of s.bots) if (b.hp) bounds(s, b);
  bounds(s, p);
  s.stars = s.stars.filter((star) => {
    if (dist(star, p) > (has(s, "magnet") ? 70 : 26)) return true;
    s.value += 200;
    s.shots++;
    event(s, "star", star);
    if (has(s, "magnet")) for (const b of s.bots) damage(s, b, 1);
    return false;
  });
  return (
    s.tick >= 360 ||
    ![p, ...s.bots.filter((b) => b.hp)].some((a) => a.vx || a.vy)
  );
}
export function outcome(s) {
  const won = cleared(s),
    danger = s.bots.some((b) => threatens(b, s.player));
  return { won, hurt: !won && (danger || s.shots < 0), danger };
}
export function resolve(run, s) {
  const result = outcome(s);
  if (result.hurt) run.life--;
  run.points += s.value + (result.won ? 500 + 100 * Math.max(0, s.shots) : 0);
  run.combo = Math.max(run.combo, s.hits);
  run.turns++;
  s.turn++;
  s.shots = Math.max(0, s.shots);
  s.bots = s.bots.filter((b) => b.hp);
  for (const b of s.bots) b.vertical = !b.vertical;
  return result;
}
export function preview(table, angle, power) {
  const copy = {
    ...table,
    player: { ...table.player },
    bots: table.bots.map((b) => ({ ...b })),
  };
  launch(copy, angle, power);
  const path = [{ x: copy.player.x, y: copy.player.y }];
  let done = false;
  while (!done) {
    done = step(copy);
    if (done || copy.tick % 3 === 0 || copy.events.length)
      path.push({ x: copy.player.x, y: copy.player.y });
  }
  return { ...outcome(copy), path, final: copy };
}
