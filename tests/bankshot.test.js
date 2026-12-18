import { test } from "node:test";
import assert from "node:assert/strict";
import {
  start,
  table,
  offers,
  choose,
  today,
  total,
  maxLife,
} from "../games/bankshot/run.js";
import {
  dist,
  threatens,
  launch,
  step,
  resolve,
  preview,
  outcome,
  cleared,
} from "../games/bankshot/physics.js";

test("daily maps are reproducible, with exactly one star hunt and a boss", () => {
  assert.equal(today(new Date("2026-12-17T21:00:00-05:00")), 20261218);
  const builds = new Set();
  for (let n = 1; n <= 250; n++) {
    const run = start(n * 833039, true);
    let hunts = 0;
    for (let level = 1; level <= total; level++) {
      run.level = level;
      const s = table(run);
      assert.deepEqual(s, table({ ...run }));
      assert.equal(s.goal === "crown", level === 5);
      if (s.goal === "stars") {
        hunts++;
        assert.equal(s.stars.length, 3);
      }
      if (level === 1) builds.add(JSON.stringify(s.pins));
      const all = [...s.bots, ...s.stars, ...s.pins, s.player];
      for (const a of all) {
        assert(
          a.x - a.r >= 20 &&
            a.x + a.r <= 380 &&
            a.y - a.r >= 20 &&
            a.y + a.r <= 520,
        );
        for (const b of all)
          if (a !== b) assert(dist(a, b) > a.r + b.r, "objects overlap");
      }
    }
    assert.equal(hunts, 1);
  }
  assert(builds.size >= 3);
});
test("three distinct compatible upgrades are always offered, including on replay", () => {
  for (let i = 1; i < 150; i++) {
    const run = start(2643 * i);
    for (let level = 1; level < 5; level++) {
      const choice = offers(run);
      assert.equal(new Set(choice).size, 3);
      assert.deepEqual(choice, offers(run));
      assert(!choice.includes("repair"));
      assert(choice.every((k) => !run.perks.includes(k)));
      choose(run, choice[i % 3]);
      assert(!(run.perks.includes("ghost") && run.perks.includes("heavy")));
    }
  }
  const run = start(1);
  run.life = 2;
  choose(run, "repair");
  assert.equal(run.life, maxLife);
});
test("forecasts never mutate play and match live shots through all five tables", () => {
  for (let i = 1; i <= 160; i++) {
    const run = start(i * 5811, false, i % 2 === 0);
    run.level = 1 + (i % 5);
    run.perks =
      i % 3 === 0
        ? ["ghost", "spark", "streak", "bank"]
        : ["heavy", "magnet", "bomb", "spring"];
    const s = table(run),
      snapshot = structuredClone(s);
    const a = (-Math.PI * i) / 42,
      p = i % 3;
    const forecast = preview(s, a, p);
    assert.deepEqual(s, snapshot);
    launch(s, a, p);
    while (!step(s)) assert(s.tick < 360);
    assert.deepEqual(forecast.final, s);
    assert.deepEqual(outcome(s), {
      won: forecast.won,
      hurt: forecast.hurt,
      danger: forecast.danger,
    });
    assert(Number.isFinite(s.player.x) && Number.isFinite(s.player.y));
  }
});
function practice() {
  const s = table(start(231));
  s.bots = [
    {
      ...s.bots[0],
      x: 200,
      y: 215,
      hp: 1,
      max: 1,
      type: "laser",
      vertical: false,
    },
  ];
  s.pins = [];
  s.stars = [];
  return s;
}
test("trick shots need a bounce before direct damage", () => {
  const s = practice();
  assert(preview(s, -Math.PI / 2, 0).won);
  s.trick = true;
  assert(!preview(s, -Math.PI / 2, 0).won);
  assert(preview(s, Math.PI / 2, 2).won);
});
test("a ghost ball can chain a zap and explosions through a cluster", () => {
  const s = practice();
  const b = s.bots[0];
  s.bots.push({ ...b, x: 280, id: 2 }, { ...b, x: 353, id: 3 });
  assert(!preview(s, -Math.PI / 2, 0).won);
  s.perks = ["ghost", "spark", "bomb"];
  const r = preview(s, -Math.PI / 2, 0);
  assert(r.won);
  assert.equal(r.final.hits, 3);
});
test("a missed shot in overtime costs at most one heart, and stars cancel that cost", () => {
  const run = start(9),
    s = practice();
  s.shots = 0;
  s.bots[0].vertical = true;
  launch(s, 0, 0);
  while (!step(s)) {}
  s.bots[0].x = s.player.x;
  assert(outcome(s).danger);
  resolve(run, s);
  assert.equal(run.life, maxLife - 1);
  assert.equal(s.shots, 0);
  const next = practice();
  next.shots = 0;
  next.stars = [{ x: 290, y: 455, r: 11 }];
  const f = preview(next, 0, 0);
  assert.equal(f.final.shots, 0);
  assert.equal(f.hurt, false);
  assert.equal(f.final.stars.length, 0);
});
test("snipers target the start, mines are local and the king covers both axes", () => {
  const s = practice(),
    b = s.bots[0],
    p = { x: 200, y: 330 };
  b.type = "mine";
  assert.equal(threatens(b, p), false);
  b.type = "sniper";
  b.target = { ...p };
  assert(threatens(b, p));
  b.type = "king";
  assert(threatens(b, p));
  assert(threatens(b, { x: 305, y: b.y }));
  s.goal = "crown";
  s.bots.push({ ...b, id: 2, type: "mine" });
  b.hp = 0;
  assert(cleared(s));
  s.goal = "stars";
  s.stars = [{ x: 50, y: 85 }];
  assert(!cleared(s));
});
