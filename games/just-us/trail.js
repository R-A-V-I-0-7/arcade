// The chapter pack supplies an opening island and a sequence of crossings.
// Each motif starts and finishes at the same height, so chapter authors can
// combine them without making the next jump depend on the previous pattern.
const motifs = {
  steps: [
    "Step up",
    "Jump from the edges. Land before you jump again.",
    [
      [74, -55, 137],
      [80, 0, 126],
    ],
  ],
  cliffs: [
    "Needle peaks",
    "Take a run-up. Both feet need solid ground to jump.",
    [
      [101, -68, 94],
      [94, -101, 103],
      [112, 0, 142],
    ],
  ],
  thorns: [
    "Briar patch",
    "Jump over the red thorns. They catch both of you.",
    [
      [62, 0, 259, "thorn"],
      [79, 0, 131],
    ],
  ],
  bells: [
    "Two moons",
    "Stand on a moon each to light the bridge.",
    [
      [71, -26, 214, "pads"],
      [14, -26, 217, "bridge"],
      [54, 0, 120],
    ],
  ],
  petals: [
    "Cloud poppies",
    "Bounce on the flower. Steer toward the high ledge.",
    [
      [75, 19, 98, "spring"],
      [112, -131, 140],
      [96, 0, 137],
    ],
  ],
  ice: [
    "Glass path",
    "Jump off the ice before it shatters. It grows back.",
    [
      [86, -42, 110, "ice"],
      [86, -29, 112, "ice"],
      [84, 0, 142],
    ],
  ],
  wisps: [
    "Wild sparks",
    "Wait for the red spark to rise. Run underneath.",
    [
      [66, -18, 258, "wisp"],
      [99, 0, 153],
    ],
  ],
  ferry: [
    "Drifting clouds",
    "Board the cloud on the left. Jump as it glides right.",
    [
      [137, -35, 135, "ferry", 68, 1.45],
      [146, 0, 139],
    ],
  ],
  thicket: [
    "Tangled roots",
    "Clear both thorn beds. Rest between them.",
    [
      [72, 0, 232, "thorn"],
      [66, -46, 230, "thorn"],
      [85, 0, 137],
    ],
  ],
  lift: [
    "Moon elevator",
    "Ride up together and jump near the top.",
    [
      [83, -37, 119, "lift", 68, 1.63],
      [89, -155, 124],
      [92, 0, 142],
    ],
  ],
  crossing: [
    "Split signal",
    "Land on both moons together to build a path.",
    [
      [65, -22, 118, "moon"],
      [61, -56, 118, "moon"],
      [12, -56, 207, "bridge"],
      [62, 0, 128],
    ],
  ],
  rescue: [
    "The low star",
    "One waits at the edge. Drop to the ringed star, then jump to climb.",
    [
      [24, 0, 212, "bridge"],
      [77, -52, 104],
      [96, 0, 145],
    ],
  ],
  frost: [
    "Thin ice",
    "Let the first traveler land safely before following.",
    [
      [109, -50, 91, "ice"],
      [95, 1, 92, "ice"],
      [97, -49, 95, "ice"],
      [109, 0, 132],
    ],
  ],
  tide: [
    "Storm tide",
    "Slip under the spark, then catch the drifting cloud.",
    [
      [62, 0, 254, "wisp"],
      [147, -22, 114, "ferry", 65, 1.84],
      [136, 0, 140],
    ],
  ],
  bloom: [
    "Petal rush",
    "Bounce to the ice. Jump again before it breaks.",
    [
      [91, 14, 88, "spring"],
      [103, -134, 111, "ice"],
      [114, -96, 105],
      [93, 0, 145],
    ],
  ],
  tower: [
    "High wire",
    "Jump from the rising cloud to the high ice.",
    [
      [101, -27, 104, "lift", 85, 1.88],
      [94, -168, 107, "ice"],
      [88, -89, 93],
      [91, 0, 134],
    ],
  ],
  crossingIce: [
    "Frozen moons",
    "Light both moons, then leap off the fragile ice.",
    [
      [82, -55, 98, "moon"],
      [81, -16, 104, "moon"],
      [18, -16, 197, "bridge"],
      [91, -51, 97, "ice"],
      [99, 0, 129],
    ],
  ],
};
export function crossing(pattern, difficulty) {
  const tiles = [[0, 310, 196]],
    stars = [],
    hazards = [];
  const cues = [],
    pads = [];
  let edge = 196,
    key;
  for (const id of pattern) {
    const [name, hint, blocks] = motifs[id];
    cues.push({ x: edge - 196, name, hint });
    if (id === "rescue") {
      key = stars.length;
      stars.push([edge + 85, 497]);
    }
    let found = false;
    for (const [gap, dy, w, kind, range, rate] of blocks) {
      const x = edge + gap,
        y = 310 + dy;
      if (kind === "thorn" || kind === "wisp")
        hazards.push({ kind, x: x + w / 2, y });
      if (kind === "pads") pads.push([x + 42, y], [x + w - 42, y]);
      if (kind === "moon") pads.push([x + w / 2, y]);
      if (
        !found &&
        id !== "rescue" &&
        !["lift", "ferry", "bridge", "spring"].includes(kind)
      ) {
        stars.push([
          x + (kind === "wisp" ? 46 : w / 2),
          y - (kind === "thorn" ? 116 : kind === "wisp" ? 58 : 76),
        ]);
        found = true;
      }
      const tile = [x, y, w];
      if (["ice", "bridge", "ferry", "lift", "spring"].includes(kind))
        tile.push(kind);
      if (range) tile.push(range, rate);
      tiles.push(tile);
      edge = x + w;
    }
  }
  tiles.at(-1)[2] += 96;
  const last = tiles.at(-1);
  stars.push([last[0] + 23, last[1] - 103]);
  return {
    tiles,
    stars,
    hazards,
    cues,
    difficulty,
    hint: cues[0].hint,
    ...(pads.length ? { pads } : {}),
    ...(key !== undefined ? { key } : {}),
  };
}
export function expand(chapter, index) {
  const { route = [], ...first } = chapter;
  const parts = [
    first,
    ...route.map(([a, b, line]) => ({ ...crossing([a, b], index), line })),
  ];
  return parts.map((room, i) => ({
    ...room,
    name: first.name,
    ending: first.ending,
    part: i,
    parts: parts.length,
  }));
}
