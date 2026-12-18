import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  record,
  current,
  step,
  rooms,
  canRecord,
  dirs,
  gems,
  active,
  route,
  undo,
  rank,
} from "../games/purradox/vaults.js";

// Search each timeline using legal game actions only. Once playback ends,
// the position, laser phase and collected gems fully determine future moves.
function perfectHeist(s) {
  const queue = [s],
    visited = new Set(),
    recordings = new Map();
  const last = Math.max(0, ...s.tracks.map((t) => t.length - 1));
  for (let i = 0; i < queue.length; i++) {
    const state = queue[i],
      time = state.path.length - 1;
    const hash = [
      current(state),
      Math.min(time, last),
      time % 4,
      ...gems(state),
    ].join("-");
    if (visited.has(hash)) continue;
    visited.add(hash);
    for (const dir of [...dirs, 0]) {
      const next = { ...state, path: [...state.path] };
      const result = step(next, dir);
      if (rank(next) === 3) return next;
      if (["won", "wall", "laser", "locked"].includes(result)) continue;
      if (canRecord(next)) {
        const id = [current(next), ...gems(next)].join("-");
        if (!recordings.has(id)) recordings.set(id, next);
      }
      queue.push(next);
    }
  }
  for (const candidate of recordings.values()) {
    const sub = { ...candidate, tracks: [...candidate.tracks] };
    record(sub);
    const solution = perfectHeist(sub);
    if (solution) return solution;
  }
}
test("both gems can be stolen in all eight vaults and each lock matters", () => {
  assert.equal(rooms.length, 8);
  for (let i = 0; i < rooms.length; i++) {
    const s = start(i);
    const solution = perfectHeist(s);
    assert.ok(solution, rooms[i][0]);
    assert.equal(
      solution.tracks.length,
      s.map.match(/[ABC]/g).length,
      rooms[i][0],
    );
  }
});
test("a full year of daily mazes has distinct solvable layouts", () => {
  const seen = new Set();
  for (let offset = 0; offset < 365; offset++) {
    const date = new Date(Date.UTC(2026, 11, 19 + offset));
    const seed = Number(date.toISOString().slice(0, 10).replaceAll("-", ""));
    const s = start(-1, seed);
    assert.equal(s.map, start(-1, seed).map);
    assert.equal(s.map.length, 99);
    assert.ok(perfectHeist(s), String(seed));
    seen.add(s.map);
  }
  assert.equal(seen.size, 365);
});
test("the first vault teaches a tap, rewind, wait, undo and replay", () => {
  const s = start(0),
    fish = s.map.indexOf("F");
  assert.deepEqual(route(s, fish), []);
  assert.equal(record(s), false);
  assert.equal(undo(s), false);
  const pad = s.map.indexOf("a");
  for (const d of route(s, pad)) step(s, d);
  assert.equal(current(s), pad);
  const n = s.path.length - 1;
  assert.equal(record(s), true);
  assert.equal(active(s, n - 1), 0);
  assert.equal(active(s, n), 1);
  assert.equal(active(s, n + 12), 1);
  step(s, 0);
  assert.equal(undo(s), true);
  assert.equal(undo(s), true);
  assert.equal(current(s), pad);
  assert.equal(s.tracks.length, 0);
  record(s);
  for (const d of route(s, fish)) step(s, d);
  assert.ok(s.won);
  assert.equal(undo(s), false);
  assert.equal(record(s), false);
});
test("blocked steps never advance time and a portal works in both directions", () => {
  const s = start(0);
  assert.equal(step(s, 9), "wall");
  for (let i = 0; i < 4; i++) step(s, -9);
  assert.equal(step(s, -9), "locked");
  assert.equal(s.path.length, 5);
  const t = start(3);
  for (const d of [-1, -1]) step(t, d);
  assert.equal(step(t, -1), "jump");
  assert.equal(current(t), t.map.indexOf("O"));
  step(t, 0);
  step(t, 1);
  assert.equal(step(t, -1), "jump");
  assert.equal(current(t), t.map.lastIndexOf("O"));
  const r = start(2);
  r.path = [r.map.indexOf("!") - 1];
  assert.equal(step(r, 1), "laser");
  assert.equal(r.path.length, 1);
  assert.equal(step(r, 0), "wait");
  assert.equal(step(r, 1), "walk");
});
