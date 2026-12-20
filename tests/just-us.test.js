import { chapter as join } from "../games/just-us/chapter.js";
import { crossing, expand } from "../games/just-us/trail.js";
import {
  names,
  profile,
  reaction,
  message,
  reactions,
  moods,
} from "../games/just-us/players.js";
import test from "node:test";
import assert from "node:assert/strict";
import {
  start,
  step,
  THREAD,
  hanging,
  respawn,
  unlocked,
  beamOn,
  pulse,
  widthOf,
  hazards,
  solid,
} from "../games/just-us/journey.js";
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

test("Both partners can choose any of the eight travelers and keep their selection online", () => {
  const roster = [
    "Rose",
    "Mint",
    "Honey",
    "Plum",
    "Sol",
    "Skye",
    "Fern",
    "Luna",
  ];
  for (const [pick, name] of roster.entries()) {
    const pair = [0, 1].map((slot) => profile({ pick }, slot));
    const received = JSON.parse(JSON.stringify(pair)).map(profile);
    assert.deepEqual(names(received), [name + " 1", name + " 2"]);
  }
  for (const pick of [-1, roster.length, 1.5])
    assert.equal(profile({ pick }, 1).pick, 1);
});

test("Both players can pick the same character without confusing their controls", () => {
  const pair = [profile({ pick: 3 }, 0), profile({ pick: 3 }, 1)];
  assert.deepEqual(names(pair), ["Plum 1", "Plum 2"]);
  pair[1] = profile({ pick: 3, name: "  <Rio>    Blue   " }, 1);
  assert.deepEqual(names(pair), ["Plum", "Rio Blue"]);
  assert.deepEqual(profile({ pick: "3", name: {} }, 1), { pick: 1, name: "" });
  assert.equal(
    profile({ pick: 2, name: "123456789012345" }, 0).name,
    "12345678901234",
  );
  for (const code of [0, 1, 2, 3, 4, 5, 6, 7]) assert(reaction(code));
  for (const code of [56, -1, 0.5, "5", null]) assert(!reaction(code));
});

test("Crossings carry their own story and require both travelers at the far end", () => {
  const chapter = expand(
    {
      ...fixture().room,
      name: "A walk",
      ending: "Home",
      route: [
        ["steps", "thorns", "Halfway there."],
        ["crossingIce", "tower", "Last stop."],
      ],
    },
    7,
  );
  assert.deepEqual(
    chapter.map((r) => r.part),
    [0, 1, 2],
  );
  assert(chapter.every((r) => r.parts === 3 && r.name === "A walk"));
  assert.equal(chapter[1].line, "Halfway there.");
  assert.equal(chapter[2].stars.length, 3);
  const s = start(chapter[1]);
  const goal = widthOf(s.room) - 138;
  assert(goal > 920);
  const last = s.tiles.at(-1);
  for (const [i, p] of s.players.entries())
    Object.assign(p, { x: goal + 20 - i * 60, y: last.y, floor: last.id });
  step(s);
  assert(!s.won);
  s.players[1].x = goal + 55;
  step(s);
  assert(s.won);
});

test("A thorn collision resets the crossing together and keeps the stars", () => {
  const s = start(crossing(["thorns", "steps"], 0));
  s.gems = 1;
  const hazard = s.room.hazards[0];
  for (const [i, p] of s.players.entries())
    Object.assign(p, { floor: 1, x: hazard.x - 95 * i, y: hazard.y });
  step(s);
  assert(s.events.some((e) => e.type === "thorn"));
  assert(s.reset > 0);
  run(s, 110);
  assert.equal(s.drops, 1);
  assert.equal(s.gems, 1);
  assert(s.players.every((p) => p.floor === 0));
});

test("Moving sparks have a clear window to run underneath and a dangerous low point", () => {
  const room = crossing(["wisps", "steps"], 5);
  const { x, y } = room.hazards[0];
  const rate = 1.72 + room.difficulty * 0.12;
  for (const [angle, contact] of [
    [Math.PI / 2, false],
    [(3 * Math.PI) / 2, true],
  ]) {
    const s = start(room);
    s.t = (((angle - x) % (Math.PI * 2)) + Math.PI * 2) / rate;
    assert.equal(hazards(room, s.t)[0].x, x);
    for (const [i, p] of s.players.entries())
      Object.assign(p, { floor: 1, x: x - 90 * i, y });
    step(s);
    assert.equal(s.reset > 0, contact);
  }
});

test("Ice breaks and re-forms, but waiting on it in Play both suspends the timer", () => {
  for (const solo of [true, false]) {
    const s = start(crossing(["ice", "steps"], 8));
    Object.assign(s.players[0], { floor: 1, x: 320, y: 268 });
    s.players[1].x = 150;
    if (solo) {
      for (let i = 0; i < 230; i++) step(s, [], 1);
      assert(solid(s, s.tiles[1]));
    }
    for (let i = 0; i < 110; i++) step(s, [], solo ? 0 : -1);
    assert(!solid(s, s.tiles[1]));
    assert(s.events.some((e) => e.type === "shatter"));
    run(s, 310);
    assert(solid(s, s.tiles[1]));
    assert.equal(s.drops, 0);
  }
});

const route = (n = 0) =>
  join(
    expand(
      {
        name: "Stars",
        tiles: [[0, 310, 360]],
        stars: [],
        hint: "Walk",
        line: "Hello",
        route: [
          ["steps", "thorns", "Look up."],
          ["ice", "steps", "Look down."],
          ["crossing", "steps", "Hold on."],
          ["steps", "cliffs", "Home."],
        ],
      },
      n,
    ),
    n,
  );
const stand = (s, i, id, x) =>
  Object.assign(s.players[i], { x, floor: id, y: s.tiles[id].y, vx: 0, vy: 0 });
test("The pair can keep moving across a lantern and falls return them to that lantern", () => {
  const s = start(route()),
    { players, room } = s,
    stop = room.stops[0];
  const commands = [{ axis: 1 }, { axis: 1 }];
  while (players[1].x < stop.x - 48) step(s, commands);
  assert.equal(s.checkpoint, 0);
  run(s, 35, commands);
  assert.equal(s.checkpoint, 1);
  assert.equal(s.players, players);
  assert(players.every((p) => p.vx > 190));
  assert(!s.won);
  assert.equal(s.events.filter((e) => e.type === "checkpoint").length, 1);
  s.gems = (1 << 17) | 3;
  for (const p of players) Object.assign(p, { x: 570, y: 609, floor: -1 });
  run(s, 114);
  assert.equal(s.checkpoint, 1);
  assert.equal(s.gems, (1 << 17) | 3);
  assert.equal(s.drops, 1);
  assert(
    s.players.every(
      (p) => p.floor === stop.floor && Math.abs(p.x - stop.x) < 50,
    ),
  );
  assert.equal(s.events.filter((e) => e.type === "return").length, 1);
});
test("Only the last arch ends a chapter and checkpoints cannot bypass earlier gates", () => {
  const s = start(route());
  for (const [i, stop] of s.room.stops.entries()) {
    for (const slot of [0, 1]) stand(s, slot, stop.floor, stop.x + slot * 12);
    if (stop.locks && !s.open) {
      step(s);
      assert.equal(s.checkpoint, i);
    }
    s.open = (1 << stop.locks) - 1;
    step(s);
    assert.equal(s.won, i === s.room.stops.length - 1);
  }
  assert.equal(s.events.filter((e) => e.type === "win").length, 1);
});
test("Numbered seals require the right partners and unlock only their own bridge", () => {
  const s = start(route(1)),
    gates = s.room.gates;
  const id = gates.findIndex((g) => g.kind === "duet");
  const pads = gates[id].pads;
  function place(reverse) {
    pads.forEach(([x], j) =>
      stand(
        s,
        reverse ? 1 - j : j,
        s.tiles.findIndex((t) => t.x <= x && x < t.x + t.w),
        x,
      ),
    );
    step(s);
  }
  place(true);
  assert(!unlocked(s, id));
  place(false);
  assert(unlocked(s, id));
  respawn(s);
  for (const t of s.tiles.filter((t) => t.type === "bridge"))
    assert.equal(solid(s, t), s.room.tiles[t.id][6] === id);
});
test("The sun gate only stays open permanently once the second player crosses", () => {
  const s = start(route());
  const h = s.room.hazards.find((h) => h.kind === "beam"),
    g = s.room.gates[h.lock];
  const id = s.tiles.findIndex((t) => t.x < h.x && t.x + t.w > h.x);
  assert(beamOn(s, h));
  stand(s, 0, id, g.pads[0][0]);
  stand(s, 1, id, h.x);
  step(s);
  assert(!beamOn(s, h) && !s.drops && !unlocked(s, h.lock));
  stand(s, 1, id, g.pads[1][0]);
  step(s);
  assert(unlocked(s, h.lock));
  respawn(s);
  assert(!beamOn(s, h));
  const unsafe = start(s.room);
  for (const i of [0, 1]) stand(unsafe, i, id, h.x);
  step(unsafe);
  assert.equal(unsafe.drops, 1);
});
test("The fire warns before erupting and hurts both travelers when active", () => {
  const s = start(route());
  const h = s.room.hazards.find((h) => h.kind === "jet");
  const id = s.tiles.findIndex((t) => t.x < h.x && t.x + t.w > h.x);
  s.t = 4.3 - ((h.x * 0.007) % 4.3) - 0.28;
  for (const i of [0, 1]) stand(s, i, id, h.x);
  step(s);
  assert(hazards(s.room, s.t).find((v) => v.kind === "jet").warn > 0);
  assert.equal(s.drops, 0);
  run(s, 50);
  assert.equal(s.drops, 1);
});
test("Fading steps hold under an inactive solo traveler and leave time to swap back", () => {
  const s = start(route());
  const tile = s.tiles.find((t) => t.type === "phase");
  while (pulse(tile, s.t) > -0.5) s.t += 0.1;
  assert(!solid(s, tile));
  for (const i of [0, 1]) stand(s, i, tile.id, tile.x + 40);
  step(s, [], 1);
  assert(solid(s, tile));
  stand(
    s,
    1,
    tile.id - 1,
    s.tiles[tile.id - 1].x + s.tiles[tile.id - 1].w - 10,
  );
  step(s, [], 0);
  assert(solid(s, tile));
});
test("A drop after a high checkpoint stays within the thread's reach", () => {
  const room = join(
    expand(
      {
        name: "High",
        line: "Star",
        hint: "Walk",
        tiles: [[0, 210, 156]],
        stars: [],
        route: [["rescue", "steps", "Down"]],
      },
      6,
    ),
    6,
  );
  const [x, y] = room.stars[room.gates[0].key];
  const [left, top, w] = room.tiles[0];
  assert(Math.hypot(x - (left + w), y + 22 - top) < THREAD);
});
test("Reactions include every mood and chat is bounded Unicode text", () => {
  assert.equal(reactions.length, 56);
  assert.equal(moods.length * 8, reactions.length);
  assert(reactions.every((r, i) => reaction(i)));
  assert.equal(new Set(reactions.map((r) => r[0])).size, reactions.length);
  assert(!reaction(reactions.length));
  assert.equal(message({}), "");
  assert.equal(message("  Jump\n now\u202e !  "), "Jump now !");
  assert.equal(message("🌸".repeat(85)), "🌸".repeat(80));
  assert.equal(message("😵‍💫"), "😵‍💫");
});
