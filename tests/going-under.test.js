import test from "node:test";
import assert from "node:assert/strict";
import { view } from "../games/going-under/arena.js";
import {
  island,
  onLand,
  create,
  step,
  distance,
  DT,
  SLAP,
  END,
} from "../games/going-under/island.js";
import {
  clean,
  member,
  Match,
  Replica,
  command,
} from "../games/going-under/match.js";
import { token, validCode } from "../games/shared/rooms.js";
function team(n = 2, bot = false) {
  const players = [];
  for (let i = 0; i < n; i++) players.push(member(players, "Crab" + i, i, bot));
  return players;
}
function start() {
  const s = create(8741, team());
  s.t = 0;
  Object.assign(s.crabs[0], { x: 0, y: 0 });
  Object.assign(s.crabs[1], { x: 1, y: 0 });
  return s;
}
test("the camera keeps the remaining island in frame and zooms in as it sinks", () => {
  for (const [w, h] of [
    [320, 568],
    [412, 915],
    [850, 390],
    [1360, 820],
  ]) {
    for (const seed of [1, 8741, 32195]) {
      const tiles = island(seed);
      const initial = view(w, h, tiles, 0).scale;
      let previous = initial;
      for (let t = 0; t < END; t++) {
        const { cx, cy, scale, aspect } = view(w, h, tiles, t);
        assert.ok(scale >= previous);
        for (const tile of tiles) {
          if (tile.end <= t) continue;
          assert.ok((Math.abs(tile.x) + 1) * scale < Math.min(cx, w - cx));
          assert.ok(
            (Math.abs(tile.y) + 1) * scale * aspect < Math.min(cy, h - cy),
          );
        }
        previous = scale;
      }
      assert.ok(previous > initial);
    }
  }
});
test("every island spawns 2-8 crabs safely and retains a path inland", () => {
  const seen = new Set();
  for (let seed = 1; seed <= 64; seed++) {
    const s = create(seed * 10113, team(2 + (seed % 7)));
    assert.deepEqual(s.tiles, island(s.seed));
    seen.add(JSON.stringify(s.tiles.map((h) => h.end)));
    for (const p of s.crabs) {
      assert.ok(onLand(s.tiles, p, 0));
      for (const q of s.crabs) if (p !== q) assert.ok(distance(p, q) > 1);
    }
    for (const tile of s.tiles) {
      if (tile.layer === 0) assert.equal(tile.end, END);
      else
        assert.ok(
          s.tiles.some(
            (h) =>
              h.layer < tile.layer &&
              distance(tile, h) < 1.8 &&
              h.end >= tile.end,
          ),
        );
    }
  }
  assert.equal(seen.size, 64);
});
test("slaps have cooldown, shield absorbs a hit and jump dodges a wave", () => {
  const s = start(),
    [a, b] = s.crabs;
  b.item = "shield";
  step(s, { 0: { slap: true, x: 0, y: 0 } });
  assert.equal(a.hits, 0);
  assert.equal(b.item, "");
  assert.equal(a.slap, SLAP);
  step(s, { 0: { slap: true, x: 0, y: 0 } });
  assert.equal(s.events.filter((e) => e.type === "slap").length, 1);
  s.hazard = { type: "wave", at: s.t, sign: 1, spots: [{ x: 0, y: 0 }] };
  b.safe = 0;
  step(s, { 1: { hop: true, x: 0, y: 0 } });
  assert.ok(a.vx > 0);
  assert.equal(b.stun, 0);
  assert.ok(b.air > 0);
});
test("a shove off the edge gives credit once, then respawns on dry land", () => {
  const s = start(),
    [a, b] = s.crabs;
  a.x = 4.5;
  b.x = 5.15;
  step(s, { 0: { slap: true, x: 0, y: 0 } });
  for (let i = 0; i < 170; i++) step(s);
  assert.equal(a.hits, 1);
  assert.equal(a.outs, 1);
  assert.equal(b.lives, 2);
  assert.equal(b.out, 0);
  assert.ok(onLand(s.tiles, b, s.t));
});
test("a crab can save itself from a fall and a simultaneous final splash ties", () => {
  const s = start(),
    [a, b] = s.crabs;
  a.x = 8;
  step(s);
  assert.ok(a.wet);
  for (let i = 0; i < 46; i++) step(s, { 0: { hop: i === 0, x: -1, y: 0 } });
  assert.equal(a.lives, 3);
  assert.ok(onLand(s.tiles, a, s.t));
  for (const p of [a, b]) {
    p.x = 20;
    p.lives = 1;
    p.wet = 0.299;
  }
  step(s);
  assert.ok(s.finished);
  assert.equal(s.winner, null);
  const t = s.t;
  step(s);
  assert.equal(t, s.t);
});
test("every bot count reaches a reproducible finish by the time cap", () => {
  for (const n of [2, 4, 8]) {
    const run = () => {
      const s = create(71811, team(n, true));
      for (let i = 0; !s.finished && i < 184 / DT; i++) step(s);
      assert.ok(s.finished);
      assert.ok(s.t <= END + DT);
      return [s.winner, s.t, s.crabs.map((p) => p.lives)];
    };
    assert.deepEqual(run(), run());
  }
});
test("room codes, names and controller packets obey the room limits", () => {
  assert.ok(validCode(token()));
  assert.ok(!validCode("X"));
  assert.ok(!validCode("AAAA_1"));
  assert.equal(clean("<b>Sam</b>"), "bSamb");
  assert.ok(!member(team(8), "no", 7));
  const input = command(
    { x: Infinity, y: -55, slap: "true", hop: true, lives: 55 },
    null,
    5,
  );
  assert.deepEqual(input, { x: 0, y: 0, slap: false, hop: true, now: 5 });
  const second = command({ x: 23, y: 52 }, input, 6);
  assert.ok(Math.hypot(second.x, second.y) <= 1.000001);
  assert.ok(second.hop);
});
class Link {
  constructor() {
    this.open = true;
    this.packets = [];
    this.listeners = {};
  }
  on(k, handler) {
    this.listeners[k] = handler;
  }
  send(m) {
    this.packets.push(structuredClone(m));
  }
  close() {
    if (this.open) {
      this.open = false;
      this.listeners.close?.();
    }
  }
  data(m) {
    this.listeners.data(m);
  }
}
test("eight seats, admission control, synchronized victory, pause and rematch", () => {
  const m = new Match(
    team()[0],
    () => {},
    () => {},
  );
  const connect = () => {
    const link = new Link();
    m.accept(link);
    link.data({ type: "hello", name: "friend", skin: 0 });
    return link;
  };
  const guest = connect();
  for (let i = 0; i < 6; i++) m.addBot();
  const extra = connect();
  assert.equal(extra.packets[0].type, "refused");
  assert.equal(new Set(m.team.map((p) => p.skin)).size, 8);
  m.start();
  const replica = new Replica(guest.packets.find((e) => e.type === "start"));
  assert.deepEqual(replica.game.tiles, m.game.tiles);
  const late = connect();
  assert.equal(late.packets[0].type, "refused");
  m.paused = true;
  m.tick(0.1, {}, 1);
  assert.equal(m.game.t, -3);
  m.paused = false;
  m.game.t = 1;
  guest.data({ type: "input", round: 1, x: 1, y: 0, hop: true });
  m.tick(0.05, {}, performance.now());
  const state = guest.packets.find((e) => e.type === "frame");
  assert.ok(replica.receive(state));
  assert.ok(replica.game.crabs[1].air > 0);
  assert.ok(!replica.receive({ ...state, round: 0 }));
  for (const crab of m.game.crabs.slice(1)) {
    crab.lives = 0;
    crab.out = 999;
  }
  m.tick(0.05, {}, 25);
  assert.equal(m.team[0].wins, 1);
  assert.equal(m.mode, "results");
  assert.equal(guest.packets.find((m) => m.type === "end").winner, 0);
  m.start();
  assert.equal(m.serial, 2);
  guest.data({ type: "input", round: 1, x: -1, y: 0 });
  assert.equal(m.inputs[1], undefined);
  guest.close();
  assert.equal(m.team.length, 7);
  assert.equal(m.game.crabs[1].lives, 0);
});
