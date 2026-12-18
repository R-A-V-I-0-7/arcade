import test from "node:test";
import assert from "node:assert/strict";
import { orientation, axis, steering, project } from "../games/shared/tilt.js";
test("portrait steering is proportional, has a dead zone and saturates", () => {
  assert.equal(axis(3, 0), 0);
  assert.equal(axis(11, 0), 0.5);
  assert.equal(axis(1, 12), -0.5);
  assert.equal(axis(24, 0), 1);
  assert.equal(axis(-35, 0), -1);
  assert.equal(axis(-179, 179), 0);
  assert.equal(orientation(null, 25), null);
  assert.equal(orientation(32, Infinity), null);
});
test("lean right and tilt down relative to screen in all four orientations", () => {
  for (const [angle, beta, gamma] of [
    [0, 0, 21],
    [90, 21, 0],
    [180, 0, -21],
    [270, -21, 0],
    [-90, -21, 0],
  ]) {
    const v = orientation(beta, gamma, angle);
    assert.equal(axis(v.roll, 0), 1);
    assert.equal(axis(v.pitch, 0), 0);
    const down = orientation(gamma, -beta, angle);
    assert.equal(axis(down.pitch, 0), 1);
    assert.equal(axis(down.roll, 0), 0);
  }
});
test("inclined neutral position and gravity fallback agree", () => {
  const a = orientation(35, 0, 0),
    b = orientation(35, 24, 0);
  assert.ok(axis(b.roll, a.roll) > 0.95);
  const g = project(0, 5.627, 8.036, 0);
  assert.equal(axis(g.pitch, a.pitch), 0);
});
test("touch or keys override sensor input even when both are held", () => {
  assert.equal(steering(false, false, 0.75), 0.75);
  assert.equal(steering(true, false, 0.75), -1);
  assert.equal(steering(false, true, -0.8), 1);
  assert.equal(steering(true, true, 0.9), 0);
});
