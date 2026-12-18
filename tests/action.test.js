import test from "node:test";
import assert from "node:assert/strict";
import * as ski from "../games/powder/game.js";
import * as moon from "../games/selene/game.js";
const dt = 1 / 120;
for (let level = 1; level <= 3; level++) {
  test("Carve through course " + level, () => {
    const s = ski.start(level);
    let result;
    for (let k = 0; k < 120 * 55 && !result; k++) {
      const offset = s.gates[s.index].x - s.x - 0.23 * s.v;
      result = ski.step(
        s,
        Math.abs(offset) > 0.16 ? Math.sign(offset) : 0,
        false,
        dt,
      );
    }
    assert.ok(result.win);
    assert.equal(s.missed, 0);
  });
  test("Reach pad " + level + " under lunar gravity", () => {
    const s = moon.start(level);
    let result;
    for (let k = 0; k < 120 * 30 && !result; k++) {
      const d = s.pad - s.x;
      const desired = Math.sign(d) * Math.min(9, Math.sqrt(3.7 * Math.abs(d)));
      const steer =
        Math.abs(s.vx - desired) > 0.15 ? Math.sign(desired - s.vx) : 0;
      result = moon.step(
        s,
        steer,
        s.down > Math.min(8, Math.sqrt(4 * s.y + 2)),
        dt,
      );
    }
    assert.ok(result.win, result.reason);
    assert.ok(s.fuel > 0);
  });
}
test("idle skier loses after three misses", () => {
  const s = ski.start(1);
  let r;
  for (let i = 0; i < 120 * 50 && !r; i++) r = ski.step(s, 0, false, dt);
  assert.equal(r.win, false);
  assert.equal(s.missed, 3);
});
test("empty tank, missed pad, hard impact and out-of-bounds", () => {
  const s = moon.start(1);
  s.fuel = 0;
  moon.step(s, -1, true, dt);
  assert.equal(s.vx, 3);
  assert.ok(s.down > 1);
  for (const [x, down, vx] of [
    [23, 1, 0],
    [55, 4, 0],
    [55, 1, 3],
    [101, 1, 0],
  ]) {
    const craft = { ...s, x, y: 0.0001, down, vx };
    assert.equal(moon.step(craft, 0, false, dt).win, false);
  }
});
