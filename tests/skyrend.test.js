import test from "node:test";
import assert from "node:assert/strict";
import {
  dt,
  voyage,
  battle,
  step,
  parry,
  ascend,
  offers,
  cooldown,
  relics,
  inReach,
} from "../games/skyrend/flight.js";

const orb = (s, dx = 0) => ({
  x: s.player.x + dx,
  y: s.player.y,
  r: 0.017,
  vx: 0,
  vy: 0,
});
function advance(s, seconds) {
  for (let i = 0; i < seconds / dt; i++) step(s, 0, 0);
}
test("damage immunity, grazing and steering limits", () => {
  const s = battle(voyage(100));
  s.bullets.push(orb(s), orb(s), orb(s));
  step(s, 0, 0);
  assert.equal(s.life, 4);
  s.charge = 1;
  s.bullets.push(orb(s, 0.065));
  step(s, 0, 0);
  assert.ok(s.charge < 0.8);
  step(s, 0, 0);
  assert.ok(s.charge > 0.7);
  for (let i = 0; i < 150; i++) step(s, 1, -1);
  assert.equal(s.player.x, 0.948);
  assert.equal(s.player.y, 0.364);
});
test("a pulse returns a whole fan, hits the moving eye and cannot be spammed", () => {
  const s = battle(voyage(51));
  s.bullets.push(orb(s), orb(s, -0.1), orb(s, 0.1));
  assert.ok(inReach(s));
  assert.ok(parry(s));
  assert.equal(inReach(s), false);
  assert.equal(parry(s), false);
  step(s, 0, 0);
  assert.equal(s.life, 5);
  assert.equal(s.reflected, 3);
  assert.equal(s.volleyReturns, 3);
  assert.equal(s.bullets.length, 0);
  advance(s, 0.47);
  assert.equal(s.boss.hp, s.boss.cap - 30);
  advance(s, 0.1);
  assert.equal(s.pulse, 0);
  assert.equal(parry(s), false);
  advance(s, cooldown(s));
  assert.equal(parry(s), true);
});
test("lanes give warning before damage and stop hurting after the strike", () => {
  const s = battle(voyage(123));
  s.patterns = ["lance"];
  advance(s, 2.3);
  assert.ok(s.beams[0].delay > 0);
  assert.equal(s.life, 5);
  advance(s, 0.3);
  assert.equal(s.life, 4);
  advance(s, 0.4);
  assert.equal(s.beams.length, 0);
});
test("relics are unique, date seeded and carry into harder cycles", () => {
  const run = voyage(20261219, true);
  assert.deepEqual(offers(run), offers(voyage(run.seed, true)));
  const first = battle(run),
    baseCooldown = cooldown(first);
  run.life = 1;
  ascend(run, "heart");
  assert.equal(run.life, 7);
  while (offers(run).length) {
    const choices = offers(run);
    assert.equal(choices.length, new Set(choices).size);
    assert.ok(choices.every((k) => !run.build.includes(k)));
    ascend(run, choices[0]);
  }
  assert.equal(run.build.length, Object.keys(relics).length);
  ascend(run);
  const end = battle(run);
  assert.equal(end.index, first.index);
  assert.ok(end.boss.hp > first.boss.hp);
  assert.ok(cooldown(end) < baseCooldown);
  parry(end);
  advance(end, 1);
  assert.ok(end.pulse > 0);
});
function fly(run, steer) {
  const s = battle(run);
  while (!s.result && s.time < 100) {
    const p = s.player,
      near = (r) => s.bullets.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < r);
    let x = 0;
    if (steer) {
      if (
        near(0.139) ||
        s.beams.some((b) => Math.abs(p.x - b.x) < b.w / 2 && b.delay < 0.08)
      )
        parry(s);
      const dodge =
        s.beams.some((b) => Math.abs(p.x - b.x) < 0.094 && b.delay < 0.38) ||
        (s.charge && near(0.107));
      x = dodge ? (p.x > 0.5 ? -1 : 1) : (s.boss.x - p.x) * 10;
    }
    step(s, x, 0);
  }
  assert.ok(s.result);
  const score = run.score;
  advance(s, 1);
  assert.equal(run.score, score);
  assert.equal(parry(s), false);
  return s.result;
}
test("a pilot can clear a reproducible three-titan flight and enter the storm", () => {
  function trial() {
    const run = voyage(7919);
    for (let i = 0; i < 3; i++) {
      assert.equal(fly(run, true), "won");
      ascend(run, offers(run)[0]);
    }
    assert.equal(battle(run).cycle, 1);
    assert.ok(run.reflected > 0);
    return run;
  }
  assert.deepEqual(trial(), trial());
  assert.equal(fly(voyage(7919), false), "lost");
});
