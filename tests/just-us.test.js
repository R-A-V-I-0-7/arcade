import test from "node:test";
import assert from "node:assert/strict";
import { start, step, THREAD, hanging } from "../games/just-us/journey.js";
import { parseInvite } from "../games/just-us/duet.js";
import { token } from "../games/shared/rooms.js";
import { seal, unseal, openLevels } from "../games/just-us/vault.js";

// Public fixtures are independent of the private chapter pack.
const fixture = (extra = {}) =>
  start({
    tiles: [
      [0, 200, 180],
      [750, 200, 170],
    ],
    stars: [],
    ...extra,
  });
const run = (s, n, commands = []) => {
  for (let i = 0; i < n; i++) step(s, commands);
};

test("Just Us keeps a planted partner still and lets the other climb back", () => {
  const s = fixture(),
    [rose, mint] = s.players;
  run(s, 175, [{}, { axis: 1 }]);
  assert.equal(rose.x, 53);
  assert(hanging(mint, rose));
  assert(Math.hypot(mint.x - rose.x, mint.y - rose.y) <= THREAD + 0.02);
  step(s, [{}, { jump: true }]);
  assert(s.events.some((e) => e.type === "rescue"));
  run(s, 70);
  assert.equal(mint.floor, rose.floor);
  assert.equal(s.drops, 0);
});

test("Tether limits outward movement and never drags the waiting player on flat ground", () => {
  const s = fixture({ tiles: [[0, 215, 920]] });
  run(s, 450, [{}, { axis: 3 }]);
  const [a, b] = s.players;
  assert.equal(a.x, 53);
  assert(Math.abs(b.x - a.x - THREAD) < 0.01);
});

test("Two occupied switches latch the bridge. Both players have to reach the arch", () => {
  const s = fixture({
    pads: [
      [53, 200],
      [160, 200],
    ],
    tiles: [
      [0, 200, 180],
      [230, 200, 450, "bridge"],
      [740, 200, 180],
    ],
  });
  const [a, b] = s.players;
  step(s);
  assert.deepEqual(s.pressed, [true, false]);
  assert(!s.lit);
  b.x = 160;
  step(s);
  assert(s.lit);
  a.x = 720;
  a.floor = 2;
  b.x = 802;
  b.floor = 2;
  step(s);
  assert(!s.won);
  a.x = 801;
  a.floor = 2;
  step(s);
  assert(s.won);
  step(s);
  assert.equal(s.events.filter((e) => e.type === "win").length, 1);
});

test("Falling together restores both players and keeps the team's stars and unlocked bridge", () => {
  const s = fixture({ stars: [[53, 178]], key: 0 });
  assert.equal(s.lit, false);
  step(s);
  assert(s.lit);
  assert.equal(s.gems, 1);
  for (const p of s.players) Object.assign(p, { floor: -1, y: 590, x: 400 });
  step(s);
  assert(s.reset > 0);
  run(s, 120);
  assert(s.players.every((p) => p.floor === 0));
  assert.equal(s.drops, 1);
  assert.equal(s.gems, 1);
  assert(s.lit);
});

test("Riders inherit ferry motion. A spring launches a landing player", () => {
  const s = fixture({
    tiles: [
      [0, 200, 170, "ferry", 60, 1],
      [200, 240, 100, "spring"],
    ],
  });
  run(s, 60);
  const [a, b] = s.players;
  assert(Math.abs(a.x - s.tiles[0].x - 53) < 0.01);
  Object.assign(b, { floor: -1, x: 250, y: 239, vy: 230 });
  step(s);
  assert(b.vy < -600);
  assert(s.events.some((e) => e.type === "spring"));
});
test("Game invites require both the correct room and ticket formats", () => {
  const room = token(12),
    ticket = token(26);
  assert.deepEqual(parseInvite(room + "." + ticket), { room, ticket });
  for (const value of [
    room,
    ticket,
    room + "." + ticket + ".more",
    "a".repeat(12) + "." + ticket,
    room + "." + ticket.slice(1),
    "",
  ])
    assert.equal(parseInvite(value), null);
});

test("Password wrapping uses new randomness each time. A wrong password and damaged data fail closed", async () => {
  const raw = crypto.getRandomValues(new Uint8Array(32));
  const pass = Buffer.from(raw).toString("base64url");
  const secret = token(24);
  const one = await seal(secret, pass),
    two = await seal(secret, pass);
  assert(!one.includes(secret));
  assert(!one.includes(pass));
  assert.notEqual(JSON.parse(one).salt, JSON.parse(two).salt);
  assert.notEqual(JSON.parse(one).iv, JSON.parse(two).iv);
  const opened = await unseal(secret, one);
  assert.deepEqual(Buffer.from(opened, "base64"), Buffer.from(raw));
  await assert.rejects(unseal(secret + "!", one));
  const tampered = JSON.parse(one);
  const body = Buffer.from(tampered.body, "base64");
  body[0] ^= 1;
  await assert.rejects(
    unseal(
      secret,
      JSON.stringify({ ...tampered, body: body.toString("base64") }),
    ),
  );
  const key = await crypto.subtle.importKey("raw", raw, "AES-GCM", false, [
    "encrypt",
  ]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const rooms = [fixture().room];
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(JSON.stringify(rooms)),
  );
  const pack = {
    iv: Buffer.from(iv).toString("base64"),
    body: Buffer.from(encrypted).toString("base64"),
  };
  assert.deepEqual(await openLevels(opened, pack), rooms);
  await assert.rejects(
    openLevels(
      Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString(
        "base64",
      ),
      pack,
    ),
  );
});
