import test from "node:test";
import assert from "node:assert/strict";
import {
  race,
  step,
  curve,
  distance,
  routes,
} from "../games/afterglow/physics.js";
const dt = 1 / 120;
for (let level = 0; level < 3; level++) {
  test(
    routes[level].name + " can be won with traffic and a moving opponent",
    () => {
      const s = race(level);
      let target = -2;
      for (let i = 0; i < 10000 && !s.end; i++) {
        if (i % 12 === 0) {
          let danger = s.cars.filter((c) => {
            const gap = distance(c, s.elapsed) - s.z;
            return (
              gap >= -5 &&
              gap < Math.max(9, (s.speed - c.speed) * 1.15) &&
              s.speed > c.speed
            );
          });
          const score = (x) =>
            Math.abs(x - s.x) +
            Math.abs(x) * 0.13 +
            danger.filter((c) => Math.abs(x - c.x) < 2.4).length * 100 +
            (target === x ? -1 : 0);
          target = [-6, -2, 2, 6].sort((a, b) => score(a) - score(b))[0];
        }
        let turn =
          target -
          s.x -
          0.19 * s.v +
          curve(s.z, s.route.bend) * s.speed * s.speed * 0.018;
        step(
          s,
          {
            turn: Math.abs(turn) > 0.18 ? Math.sign(turn) : 0,
            boost: s.speed >= 30,
          },
          dt,
        );
      }
      console.log(level, s.end, s.elapsed, s.hits, s.near);
      assert.equal(s.end, "finish");
      assert.ok(distance(s.cars[0], s.elapsed) < s.route.length);
    },
  );
}
test("charges nitro only while sliding or passing close, no free boost at rest", () => {
  let s = race(0);
  s.boost = 0;
  step(s, { turn: 1, brake: true }, dt);
  assert.equal(s.boost, 0);
  s.speed = 31;
  step(s, { turn: 1, brake: true }, dt);
  assert.ok(s.sliding && s.boost > 0);
  step(s, { turn: 0, boost: true }, dt);
  assert.equal(s.boost, 0);
  s.cars = [{ start: s.z - 4.2, x: s.x + 2.8, speed: 0 }];
  step(s, { turn: 0 }, dt);
  step(s, { turn: 0 }, dt);
  assert.equal(s.near, 1);
  assert.equal(s.boost, 18);
});
test("contact slows the car and cannot cause repeated damage on one impact", () => {
  let s = race(0);
  s.speed = 40;
  s.cars = [{ start: 2, x: s.x, speed: 15 }];
  for (let i = 0; i < 12; i++) step(s, { turn: 0 }, dt);
  assert.equal(s.hits, 1);
  assert.ok(s.speed < 23);
});
test("unattended braking times out and results freeze", () => {
  let s = race(0);
  for (let i = 0; i < 6000; i++) step(s, { turn: 0, brake: true }, dt);
  assert.equal(s.end, "timeout");
  assert.equal(s.z, 0);
});
test("a car coming back through the field still makes contact", () => {
  const s = race(0);
  s.cars = [{ start: -7, speed: 40, x: -2, passed: true }];
  for (let i = 0; i < 15; i++) step(s, { turn: 0 }, dt);
  assert.equal(s.hits, 1);
});
