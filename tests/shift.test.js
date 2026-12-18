import test from "node:test";
import assert from "node:assert/strict";
import {
  active,
  cancel,
  order,
  respond,
  shift,
  step,
} from "../games/peak-hour/shift.js";
import { simulate } from "../games/peak-hour/classic-engine.js";
test("rollouts refund once and commit after their lead time", () => {
  const s = shift();
  assert.ok(order(s, 0));
  assert.ok(!order(s, 1));
  assert.ok(cancel(s));
  assert.ok(!cancel(s));
  assert.equal(s.credit, 16);
  order(s, 1);
  for (let i = 0; i < 5; i++) step(s);
  assert.equal(s.stack[4], 1);
  step(s);
  assert.equal(s.stack[4], 2);
  assert.ok(!cancel(s));
  s.credit = 3;
  assert.ok(!order(s, 0));
});
test("an incorrect action consumes time without resolving the alert", () => {
  const s = shift(() => 0);
  while (!active(s).length) step(s);
  const e = active(s)[0];
  respond(s, "lag");
  assert.ok(!respond(s, e.id));
  for (let i = 0; i < 3; i++) step(s);
  assert.equal(s.fixed.length, 0);
  respond(s, e.id);
  for (let i = 0; i < 3; i++) step(s);
  assert.deepEqual(s.fixed, [e.id]);
});
test("delayed intervention can win and hands-off loses", () => {
  for (const strategy of [true, false]) {
    const s = shift(() => 0.7);
    while (!s.done) {
      if (strategy) {
        if ([0, 20, 55, 80, 110].includes(s.time)) order(s, 0);
        if ([32, 65, 90].includes(s.time)) order(s, 1);
        const e = active(s).find((e) => s.time - e.start >= 3);
        if (e) respond(s, e.id);
      }
      const pending = s.queue;
      step(s);
      const r = s.row;
      assert.equal(
        r.incoming + pending - r.failure - s.queue,
        r.hits + r.replica + Math.min(r.load, r.primary),
      );
      assert.ok(s.queue <= 100 && s.queue >= 0);
    }
    assert.equal(s.damage < 100, strategy);
    if (strategy) {
      assert.equal(s.time, 150);
      assert.equal(s.queue, 0);
      assert.equal(s.fixed.length, 8);
    }
    const time = s.time;
    step(s);
    assert.equal(s.time, time);
    assert.ok(!order(s, 0));
  }
});
test("all 24,576 classic configurations conserve requests", () => {
  for (let i = 0; i < 8; i++)
    for (let lb = 0; lb < 2; lb++)
      for (let a = 1; a <= 8; a++)
        for (let r = 0; r < 2; r++)
          for (let q = 0; q < 2; q++)
            for (let d = 0; d <= 7; d++)
              for (let rr = 0; rr <= 5; rr++) {
                const z = simulate(i, [lb, a, r, q, d, rr]);
                assert.equal(z.rows.at(-1).pending, 0);
                assert.equal(
                  z.total - z.failed,
                  z.rows.reduce(
                    (sum, r) =>
                      sum + r.hits + r.replica + Math.min(r.load, r.primary),
                    0,
                  ),
                );
              }
});
