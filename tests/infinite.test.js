import test from "node:test";
import assert from "node:assert/strict";
import * as ski from "../games/powder/game.js";
import {
  infiniteRace,
  distance,
  step,
  curve,
} from "../games/afterglow/physics.js";
const dt = 1 / 120;

test("Powder continues to accelerate every 12 seconds and stays skiable for an hour", () => {
  const s = ski.startInfinite(417);
  let priorSpeed = 0,
    ticks = 0;
  for (let frame = 1; frame <= 3600 * 120; frame++) {
    const dx = s.gates[0].x - s.x - 0.23 * s.v;
    const before = s.speedUp;
    const result = ski.step(
      s,
      Math.abs(dx) > 0.16 ? Math.sign(dx) : 0,
      false,
      dt,
    );
    if (result) assert.fail(result.reason);
    if (s.speedUp > before) {
      ticks++;
      assert.ok(Math.abs(s.age - 12 * ticks) < dt + 0.00001);
    }
    if (frame % (12 * 120) === 0) {
      assert.ok(s.speed > priorSpeed);
      priorSpeed = s.speed;
      assert.equal(s.gates.length, 7);
      assert.ok(s.trail.length <= 36);
    }
  }
  assert.ok(ticks >= 299);
  assert.equal(s.missed, 0);
  assert.ok(s.index > 3400);
  assert.match(ski.hud(s), /3 ♥/);
});
test("Powder ends on the third miss and reports the final distance", () => {
  const s = ski.startInfinite(33);
  for (let i = 0; i < 120 * 30 && !s.result; i++) {
    assert.ok(s.missed < 3);
    ski.step(s, 1, false, dt);
  }
  assert.equal(s.missed, 3);
  assert.equal(s.result.win, false);
  assert.ok(s.result.reason.startsWith(Math.floor(s.z) + " m"));
  const z = s.z;
  ski.step(s, -1, false, dt);
  assert.equal(s.z, z);
  assert.equal(ski.startInfinite(33).missed, 0);
});
test("Each mode generates fresh challenges from a seed", () => {
  assert.notDeepEqual(ski.startInfinite(7).gates, ski.startInfinite(42).gates);
  assert.notDeepEqual(infiniteRace(7).cars, infiniteRace(42).cars);
  assert.deepEqual(ski.startInfinite(7).gates, ski.startInfinite(7).gates);
  assert.deepEqual(infiniteRace(7).cars, infiniteRace(7).cars);
});
test("Afterglow has a clear path and bounded traffic far beyond every finish line", () => {
  const s = infiniteRace(339);
  let milestones = 0;
  for (let frame = 0; frame < 120 * 600 && !s.end; frame++) {
    // Use just the two left lanes, allowing for steering inertia and bends.
    const car = s.cars.find(
      (c) => c.x < 0 && distance(c, s.elapsed) - s.z >= -5,
    );
    const dx =
      (car?.x === -2 ? -6 : -2) -
      s.x -
      0.19 * s.v +
      curve(s.z, s.route.bend) * s.speed ** 2 * 0.018;
    step(s, { turn: Math.abs(dx) > 0.18 ? Math.sign(dx) : 0 }, dt);
    if (s.z >= (milestones + 1) * 1000) {
      milestones++;
      assert.match(s.msg, new RegExp("^" + milestones + " KM"));
    }
    assert.ok(s.cars.length > 0 && s.cars.length <= 12);
  }
  assert.equal(s.end, null);
  assert.equal(s.hits, 0);
  assert.ok(milestones > 25);
});
test("Afterglow survives a long stop and resumes with traffic ahead", () => {
  const s = infiniteRace(1);
  for (let i = 0; i < 120 * 180; i++) step(s, { turn: 0, brake: true }, dt);
  assert.equal(s.end, null);
  assert.equal(s.z, 0);
  assert.ok(s.cars.length > 0);
  for (let i = 0; i < 120 * 10; i++) step(s, { turn: 0 }, dt);
  assert.ok(s.z > 200);
  assert.ok(s.cars.some((c) => distance(c, s.elapsed) > s.z));
});
test("Afterglow counts barrier and car impacts with a grace period and freezes after three hits", () => {
  const s = infiniteRace(1);
  s.cars[0].start = 2;
  s.cars[0].x = s.x;
  step(s, { turn: 0 }, dt);
  assert.equal(s.hits, 1);
  s.x = -8;
  step(s, { turn: -1 }, dt);
  assert.equal(s.hits, 1);
  for (let i = 0; i < 120 * 15 && !s.end; i++) step(s, { turn: -1 }, dt);
  assert.equal(s.end, "wreck");
  assert.equal(s.hits, 3);
  const z = s.z;
  step(s, { turn: 1 }, dt);
  assert.equal(s.z, z);
  assert.equal(infiniteRace(1).hits, 0);
});
