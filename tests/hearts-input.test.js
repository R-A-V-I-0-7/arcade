import test from "node:test";
import assert from "node:assert/strict";
import { playerInput } from "../games/just-us/input-state.js";
import { start, step } from "../games/just-us/journey.js";

test("each partner can hold a direction and jump independently", () => {
  const a = playerInput(),
    b = playerInput();
  a.update(1, "left");
  a.update(2, "jump");
  b.update(3, "right");
  b.update(4, "jump");
  assert.deepEqual(a.sample(), { axis: -1, jump: true });
  assert.deepEqual(b.sample(), { axis: 1, jump: true });
  a.update(2);
  assert.equal(a.pressed("jump"), false);
  assert(b.pressed("jump"));
  assert.deepEqual(b.sample(), { axis: 1, jump: false });
  assert.deepEqual(a.sample(), { axis: -1, jump: false });
});

test("a short jump tap is consumed exactly once, even between physics steps", () => {
  const pad = playerInput();
  pad.update(7, "jump");
  pad.update(7);
  assert.equal(pad.pressed("jump"), false);
  assert(pad.sample().jump);
  assert(!pad.sample().jump);
});

test("releasing one touch on a button leaves other held sources intact", () => {
  const pad = playerInput();
  pad.update("KeyD", "right");
  pad.update(1, "right");
  pad.update(2, "right");
  pad.update(1);
  assert(pad.pressed("right"));
  pad.update("KeyD");
  assert.equal(pad.sample().axis, 1);
  pad.update(2);
  assert(!pad.pressed("right"));
});

test("a steering thumb can slide, override a held key, and release it cleanly", () => {
  const pad = playerInput();
  pad.update("KeyA", "left");
  pad.update(5, "left");
  pad.update(5, "right");
  assert.equal(pad.sample().axis, 1);
  assert(pad.pressed("right") && !pad.pressed("left"));
  pad.update(5);
  assert.equal(pad.sample().axis, -1);
  pad.update("KeyA");
  assert.equal(pad.sample().axis, 0);
});

test("manual input or opening chat takes precedence over tilt until recentered", () => {
  const pad = playerInput();
  pad.sample(0);
  assert.equal(pad.sample(0.8).axis, 0.8);
  pad.update("KeyA", "left");
  assert.equal(pad.sample(0.8).axis, -1);
  pad.update("KeyA");
  assert.equal(pad.sample(0.8).axis, 0);
  assert.equal(pad.sample(0.04).axis, 0);
  assert.equal(pad.sample(0.74).axis, 0.74);
  assert.equal(pad.sample(0.74, true).axis, 0);
  assert.equal(pad.sample(0.74).axis, 0);
  pad.sample(0);
  assert.equal(pad.sample(-0.5).axis, -0.5);
});

test("reset discards held inputs, pending jumps and stale lean", () => {
  const pad = playerInput();
  pad.update(1, "right");
  pad.update("Space", "jump");
  pad.reset();
  assert.deepEqual(pad.sample(-0.75), { axis: 0, jump: false });
  assert(!pad.pressed("jump") && !pad.pressed("right"));
});

test("the traveler starts promptly and stops within five units on solid ground", () => {
  const s = start({ tiles: [[0, 310, 920]], stars: [] });
  const p = s.players[0];
  for (let i = 0; i < 5; i++) step(s, [{ axis: 1 }]);
  assert(p.vx > 185);
  for (let i = 0; i < 25; i++) step(s, [{ axis: 1 }]);
  const x = p.x;
  for (let i = 0; i < 20; i++) step(s);
  assert(p.x - x < 5 && p.vx < 1);
});
