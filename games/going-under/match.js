import { create, step, DT, advance, actions, move, MAX } from "./island.js";
import { send } from "../shared/rooms.js";
export const clean = (name) =>
  String(name || "")
    .replace(/[^\p{L}\p{M}\p{N} _-]/gu, "")
    .trim()
    .slice(0, 12) || "Crab";
export function member(team, name, skin, bot = false) {
  const pool = Array.from({ length: MAX }, (_, i) => i);
  const id = pool.find((i) => !team.some((p) => p.id === i));
  if (id === undefined) return null;
  const free = pool.filter((i) => !team.some((p) => p.skin === i));
  let nickname = clean(name);
  const used = (n) =>
    team.some((p) => p.name.toLowerCase() === n.toLowerCase());
  for (let n = 2; used(nickname); n++)
    nickname = clean(name).slice(0, 10) + " " + n;
  return {
    id,
    name: nickname,
    skin: free.includes(skin) ? skin : free[0],
    bot,
    wins: 0,
  };
}
// Only accept directions and two action buttons from guests. Stale input
// is neutralized so a backgrounded phone can't keep walking into the sea.
export function command(packet, prior, now) {
  const v = move(packet.x, packet.y);
  return {
    ...v,
    slap: packet.slap === true || !!prior?.slap,
    hop: packet.hop === true || !!prior?.hop,
    now,
  };
}
export class Match {
  constructor(owner, update, fx) {
    this.team = [owner];
    this.links = new Map();
    this.pending = new Set();
    this.inputs = {};
    this.update = update;
    this.fx = fx;
    this.serial = 0;
    this.mode = "lobby";
    this.paused = false;
    this.nextFrame = 0;
  }
  broadcast(msg) {
    for (const link of this.links.values()) {
      if (msg.type === "frame" && link.dataChannel?.bufferedAmount > 32000)
        continue;
      send(link, msg);
    }
  }
  sync() {
    this.broadcast({
      type: "team",
      team: this.team,
      mode: this.mode,
      paused: this.paused,
    });
    this.update();
  }
  accept(link) {
    const reject = (reason) => {
      send(link, { type: "refused", reason });
      setTimeout(() => link.close(), 300);
    };
    if (this.pending.size >= MAX)
      return reject("Room busy. Try again in a moment.");
    this.pending.add(link);
    let player;
    const timeout = setTimeout(() => {
      if (!player) link.close();
    }, 6000);
    link.on("close", () => {
      this.pending.delete(link);
      clearTimeout(timeout);
      if (!player || this.links.get(player.id) !== link) return;
      this.links.delete(player.id);
      this.remove(player.id);
    });
    link.on("data", (m) => {
      if (!m || typeof m !== "object") return;
      if (!player) {
        if (m.type !== "hello" || !this.pending.delete(link)) return;
        if (this.mode === "play")
          return reject("Round in progress. Join once it ends.");
        player = member(this.team, m.name, m.skin);
        if (!player) return reject("This island is full. Eight crabs maximum.");
        clearTimeout(timeout);
        this.team.push(player);
        this.links.set(player.id, link);
        send(link, { type: "welcome", id: player.id });
        if (this.mode === "results") {
          this.mode = "lobby";
          this.result = null;
        }
        this.sync();
        return;
      }
      if (m.type === "leave") return link.close();
      if (
        m.type === "input" &&
        this.mode === "play" &&
        !this.paused &&
        m.round === this.serial
      ) {
        this.inputs[player.id] = command(
          m,
          this.inputs[player.id],
          performance.now(),
        );
      }
    });
  }
  remove(id) {
    if (this.mode === "results") {
      this.mode = "lobby";
      this.result = null;
    }
    this.team = this.team.filter((p) => p.id !== id);
    delete this.inputs[id];
    if (this.mode === "play") {
      const p = this.game.crabs.find((p) => p.id === id);
      if (p) {
        p.lives = 0;
        p.out = 999;
      }
    }
    this.sync();
  }
  addBot() {
    if (this.mode === "results") {
      this.mode = "lobby";
      this.result = null;
    }
    const p = member(this.team, "", undefined, true);
    if (!p || this.mode === "play") return;
    p.name = [
      "Pepper",
      "Coral",
      "Reef",
      "Kelp",
      "Sandy",
      "Pebble",
      "Bubbles",
      "Mango",
    ][p.skin];
    if (this.team.some((q) => q.name === p.name)) p.name += " Bot";
    this.team.push(p);
    this.sync();
  }
  start() {
    if (this.team.length < 2 || this.mode === "play") return;
    this.serial++;
    this.inputs = {};
    this.paused = false;
    const seed = 1 + Math.floor(Math.random() * 2147483646);
    this.game = create(seed, this.team);
    this.mode = "play";
    this.nextFrame = -4;
    this.acc = 0;
    this.broadcast({
      type: "start",
      team: this.team,
      seed,
      round: this.serial,
    });
    this.sync();
  }
  tick(dt, input, now) {
    if (this.mode !== "play" || this.paused) return;
    this.inputs[0] = command(input, this.inputs[0], now);
    const s = this.game;
    this.acc += Math.min(0.1, dt);
    while (this.acc >= DT && !s.finished) {
      for (const [k, v] of Object.entries(this.inputs))
        if (now - v.now > 450) delete this.inputs[k];
      step(s, this.inputs);
      this.acc -= DT;
      for (const v of Object.values(this.inputs)) {
        v.slap = false;
        v.hop = false;
      }
    }
    if (s.finished || s.t >= this.nextFrame || s.events.length) {
      const crabs = s.crabs.map(
        ({ intent, brain, lastHit, credit, ...p }) => p,
      );
      this.broadcast({
        type: "frame",
        round: this.serial,
        t: s.t,
        crabs,
        loot: s.loot,
        hazard: s.hazard,
        events: s.events,
      });
      this.nextFrame = s.t + 0.05;
      s.events.forEach(this.fx);
      s.events.length = 0;
    }
    if (!s.finished) return;
    const winner = this.team.find((p) => p.id === s.winner);
    if (winner) winner.wins++;
    this.mode = "results";
    this.result = {
      type: "end",
      winner: s.winner,
      time: s.t,
      stats: s.crabs.map(({ id, outs, hits }) => ({ id, outs, hits })),
    };
    this.broadcast(this.result);
    this.sync();
  }
  destroy() {
    for (const link of [...this.links.values(), ...this.pending]) link.close();
    this.links.clear();
    this.pending.clear();
  }
}

// Interpolate remote positions and apply a short local prediction while
// waiting for state. The host alone decides collisions, lives and prizes.
export class Replica {
  constructor(msg) {
    this.game = create(msg.seed, msg.team);
    this.round = msg.round;
    this.elapsed = 0;
    this.targets = [];
  }
  receive(m) {
    if (
      m.round !== this.round ||
      m.t < this.game.t ||
      !Array.isArray(m.crabs) ||
      m.crabs.length !== this.game.crabs.length
    )
      return false;
    const s = this.game;
    this.elapsed = 0;
    s.t = m.t;
    s.loot = m.loot;
    s.hazard = m.hazard;
    this.targets = m.crabs;
    for (let i = 0; i < m.crabs.length; i++) {
      const p = s.crabs[i],
        next = m.crabs[i];
      const { x, y } = p,
        reset =
          !!p.out !== !!next.out || Math.hypot(x - next.x, y - next.y) > 2;
      Object.assign(p, next);
      if (!reset) Object.assign(p, { x, y });
    }
    return true;
  }
  tick(dt, id, input) {
    this.elapsed += dt;
    if (this.game.t < 0 || this.elapsed > 0.15) return;
    const blend = 1 - Math.exp(-dt * 18);
    this.targets.forEach((q, i) => {
      const p = this.game.crabs[i];
      if (p.out) return;
      if (p.id === id) advance(p, input, dt);
      const look = p.id === id ? this.elapsed + 0.024 : this.elapsed;
      p.x += (q.x + q.vx * look - p.x) * blend;
      p.y += (q.y + q.vy * look - p.y) * blend;
    });
  }
}
