// Coordinates, gates and pickups share one world for the entire chapter.
// Each extra challenge ends on a safe island with room for both travelers.
const challenges = {
  jet: [
    "Ember vents",
    "Wait for the flame to sink. Cross before the red warning fills.",
    [[70, 0, 354, "jet"]],
  ],
  roller: [
    "Bramble patrol",
    "Jump toward the rolling bramble as it comes to you.",
    [[76, -12, 370, "roller"]],
  ],
  pendulum: [
    "Clockwork roses",
    "Follow the swinging rose, then jump over it as it returns.",
    [[79, 0, 408, "pendulum"]],
  ],
  fade: [
    "Firefly steps",
    "Jump as the blue platforms appear. Their lights count down.",
    [
      [82, -24, 123, "phase"],
      [89, -45, 124, "phase"],
      [76, 0, 141],
    ],
  ],
  relay: [
    "Sun gate",
    "Stand on the near sun to lower the beam. Your partner must reach the far sun.",
    [[66, 0, 363, "relay"]],
  ],
  duet: [
    "Twin seals",
    "Player 1 wakes the first seal. Player 2 wakes the second to open the bridge.",
    [
      [68, -28, 122, "one"],
      [76, -62, 121, "two"],
      [13, -62, 216, "bridge"],
      [71, 0, 131],
    ],
  ],
  cascade: [
    "Flash frost",
    "Pass the vent, then cross the ice before it breaks.",
    [
      [65, -10, 328, "jet"],
      [101, -54, 101, "ice"],
      [94, 0, 146],
    ],
  ],
  eclipse: [
    "Midnight flight",
    "Catch the blue platform as it appears. Jump over the bramble beyond.",
    [
      [72, -39, 119, "phase"],
      [79, 0, 365, "roller"],
    ],
  ],
  spire: [
    "Sundial",
    "Dodge the pendulum, then ride the cloud to the high step.",
    [
      [72, 0, 375, "pendulum"],
      [78, -34, 117, "lift", 63, 1.8],
      [90, -147, 127],
      [96, 0, 138],
    ],
  ],
  echoes: [
    "Aftershocks",
    "Time each vent separately. The central ledge is safe.",
    [
      [68, 0, 336, "jet"],
      [72, -56, 111],
      [77, 0, 334, "jet"],
    ],
  ],
};
const sequences = [
  ["roller", "jet", "relay", "fade"],
  ["duet", "roller", "relay", "pendulum"],
  ["fade", "jet", "duet", "pendulum", "relay"],
  ["pendulum", "fade", "cascade", "relay", "duet"],
  ["relay", "eclipse", "pendulum", "duet", "cascade"],
  ["duet", "spire", "cascade", "eclipse", "relay", "echoes"],
  ["cascade", "relay", "eclipse", "duet", "echoes", "spire"],
  ["spire", "duet", "echoes", "relay", "cascade", "eclipse"],
  ["eclipse", "echoes", "relay", "spire", "duet", "cascade", "echoes"],
];

export function chapter(parts, index) {
  const { name, ending, line, hint } = parts[0];
  const tiles = [],
    stars = [],
    hazards = [],
    gates = [],
    stops = [],
    cues = [];
  const edge = () => tiles.at(-1)[0] + tiles.at(-1)[2];
  function gate(data) {
    const id = gates.length;
    gates.push(data);
    return id;
  }
  function extra(id) {
    const [name, hint, blocks] = challenges[id];
    const start = edge();
    cues.push({ name, hint, x: start - 148 });
    let lock;
    for (const [gap, dy, w, type, range, rate] of blocks) {
      const x = edge() + gap,
        y = 310 + dy;
      const tile = [x, y, w];
      if (type === "one") {
        lock = gate({ kind: "duet", pads: [[x + w / 2, y]] });
      } else if (type === "two") gates[lock].pads.push([x + w / 2, y]);
      else if (type === "relay") {
        lock = gate({
          kind: "relay",
          pads: [
            [x + 70, y],
            [x + 272, y],
          ],
        });
        hazards.push({ kind: "beam", x: x + 171, y, lock });
      } else if (type === "bridge") tile.push(type, 0, 0, lock);
      else if (type === "phase" || type === "ice") tile.push(type);
      else if (type === "lift") tile.push(type, range, rate);
      else if (type) hazards.push({ kind: type, x: x + w / 2, y });
      tiles.push(tile);
    }
    tiles.push([edge() + 76, 310, 190]);
  }
  for (const [n, room] of parts.entries()) {
    const shift = n ? edge() - room.tiles[0][2] : 0;
    const lock = room.pads
      ? gate({ kind: "moons", pads: room.pads.map(([x, y]) => [shift + x, y]) })
      : room.key !== undefined
        ? gate({ kind: "star", key: stars.length + room.key })
        : undefined;
    // A low star must be within the tether's reach from the actual ledge,
    // which can now be higher than the local starting tile.
    const launchY = n ? tiles.at(-1)[1] : room.tiles[0][1];
    if (room.cues) {
      for (const cue of room.cues)
        cues.push({ ...cue, x: shift + cue.x, lock });
    } else
      cues.push({
        x: 0,
        hint: room.hint
          .replace("heart arch", "lantern")
          .replace("the arch", "the lantern"),
        lock,
      });
    for (const [x, y, w, type, ...args] of room.tiles.slice(n ? 1 : 0)) {
      tiles.push(
        type === "bridge"
          ? [x + shift, y, w, type, 0, 0, lock]
          : [x + shift, y, w, type, ...args],
      );
    }
    for (const h of room.hazards || []) hazards.push({ ...h, x: h.x + shift });
    room.stars.forEach(([x, y], j) => {
      const belowLaunch = n && j === room.key && room.tiles[1][3] === "bridge";
      stars.push([shift + x, belowLaunch ? launchY + 187 : y]);
    });
    if (n) extra(sequences[index][n - 1]);
    const last = n === parts.length - 1;
    const tile = tiles.at(-1);
    // Extend the landing under the lantern. The next section shares that
    // landing, so either player can run past it or return for missed stars.
    if (!last) tile[2] += 161;
    const x = edge() - (last ? 75 : 167);
    stops.push({
      x,
      y: tile[1],
      floor: tiles.length - 1,
      line: room.line,
      locks: gates.length,
    });
  }
  return {
    name,
    ending,
    line,
    hint,
    tiles,
    stars,
    gates,
    stops,
    cues,
    hazards,
    difficulty: index,
  };
}
