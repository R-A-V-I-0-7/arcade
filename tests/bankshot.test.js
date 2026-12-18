import test from "node:test";
import assert from "node:assert/strict";
import {
  advance,
  balls,
  create,
  moveGuards,
  pose,
  possession,
  provoke,
  score,
  today,
} from "../games/bankshot/run.js";
import { aim, dt, step } from "../games/bankshot/physics.js";

function shoot(
  s,
  power = 0.625,
  rainbow = false,
  side = -s.wind * (rainbow ? 1.32 : 1),
) {
  const b = aim(s, power, side, rainbow);
  s.launched = true;
  for (let i = 0; i < 330 && !b.done; i++) {
    moveGuards(s, dt);
    step(s, b);
    assert(Number.isFinite(b.x + b.y + b.z));
  }
  assert(b.done);
  return b;
}
test("the daily sequence is seeded in UTC, with two deep shots per court", () => {
  const seed = today(new Date("2026-12-18T00:15:00+05:30"));
  assert.equal(seed, 20261217);
  const run = create(seed, "daily");
  for (let level = 0; level < 3; level++) {
    let deep = 0;
    for (let i = 0; i < balls; i++) {
      run.shot = i;
      const s = possession(run);
      assert.deepEqual(s, possession({ ...run }));
      assert.equal(s.guards.length, level === 2 ? 2 : 1);
      assert.equal(!s.wind, level === 0);
      if (s.far) deep++;
    }
    assert.equal(deep, 2);
    advance(run);
  }
});
test("centered green and gold shots score without defenders, including angled threes and crosswind", () => {
  for (let i = 1; i <= 72; i++) {
    const run = create(i * 80797);
    run.level = Math.floor(i / 6) % 3;
    run.shot = i % 6;
    for (let rainbow of [false, true])
      for (let power of [0.625, 0.86]) {
        const s = possession(run);
        s.guards = [];
        const b = shoot(s, power, rainbow);
        assert(b.made);
        assert.equal(b.glass, power === 0.86);
        assert(!b.rim);
      }
  }
});
test("short and off-target shots miss, and misses finish even if the board is missed", () => {
  const s = possession(create(2));
  s.guards = [];
  for (const [power, x] of [
    [0.27, 0],
    [0.4, 0],
    [0.63, 0.9],
    [0.98, -0.72],
  ]) {
    assert.equal(shoot(s, power, false, x).made, false);
  }
});
test("a defender contests the release, and a rainbow clears a jumping hand", () => {
  let blocked = 0,
    over = 0;
  for (let i = 0; i < 100; i++) {
    const run = create(191730 * i);
    run.level = 1;
    run.shot = i % 6;
    for (let rainbow of [false, true]) {
      const s = possession(run);
      provoke(s);
      moveGuards(s, 0.44);
      const b = shoot(s, 0.625, rainbow);
      if (b.blocked) assert(!b.made);
      if (rainbow) over += b.made;
      else blocked += b.blocked;
    }
  }
  assert(blocked > 20);
  assert(over > 90);
});
test("a pump fake draws a jump and defenders need time to recover", () => {
  const s = possession(create(42)),
    g = s.guards[0];
  provoke(s);
  const launch = g.leap;
  moveGuards(s, launch + 0.44);
  assert(pose(s, g).jump > 0.98);
  provoke(s);
  assert.equal(g.leap, launch);
  moveGuards(s, 0.52);
  assert.equal(pose(s, g).jump, 0);
});
test("street tour bonuses stack and court progress preserves the score", () => {
  const run = create(53),
    s = possession(run);
  s.far = true;
  s.fooled = true;
  run.chain = 2;
  run.charge = 0;
  const result = score(run, s, { made: true, glass: true });
  assert.equal(result.pts, 6);
  assert.equal(run.charge, 1);
  score(run, s, { made: true, rainbow: true });
  assert.equal(run.charge, 1);
  assert.equal(score(run, s, { timeout: true }).pts, 0);
  assert.equal(run.chain, 0);
  for (let i = 0; i < 2; i++) assert(!score(run, s, { blocked: true }).done);
  const final = score(run, s, { made: false });
  assert(final.done && final.pass);
  const total = run.total;
  advance(run);
  assert.equal(run.total, total);
  assert.equal(run.points, 0);
  assert.equal(run.shot, 0);
});
test("called shots reject the wrong basket and never demand an unavailable rainbow", () => {
  const run = create(248, "called");
  run.charge = 0;
  for (let i = 0; i < 40; i++) {
    run.shot = i;
    const s = possession(run);
    assert(!s.call.includes("Rainbow"));
  }
  run.shot = 0;
  const s = possession(run);
  s.call = "Fake + Bank";
  assert.equal(score(run, s, { made: true, glass: true }).pts, 0);
  s.fooled = true;
  assert(score(run, s, { made: true, glass: true }).pts > 0);
  assert.equal(run.hits, 1);
  assert.equal(run.lives, 2);
  score(run, s, { blocked: true });
  assert(score(run, s, { timeout: true }).done);
});
test("called shots ramp up to two opponents and shootaround stays open", () => {
  const run = create(913, "called");
  for (let i = 0; i < 10; i++) {
    const s = possession(run);
    assert.notEqual(s.call, run.lastCall);
    s.fooled = true;
    const r = score(run, s, {
      made: true,
      rainbow: s.call.includes("Rainbow"),
      glass: s.call.includes("Bank"),
    });
    assert(r.pts > 0);
    assert.equal(run.hits, i + 1);
  }
  assert.equal(possession(run).guards.length, 2);
  const free = create(12, "free");
  for (let i = 0; i < 32; i++)
    assert(!score(free, possession(free), { made: false }).done);
});
