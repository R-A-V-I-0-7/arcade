import { random } from "../shared/art.js";

export const total = 5,
  maxLife = 3;
export const perks = {
  bank: [
    "Bank job",
    "Deal +2 damage on the first hit after a rail bounce.",
    "M3 19 12 5l9 14m-6-1 6 1 1-6M3 2h18",
  ],
  spark: [
    "Chain lightning",
    "Each direct hit zaps the nearest other bot within a short radius.",
    "M13 2 3 14h8l-1 8 11-13h-9Z",
  ],
  bomb: [
    "Fireworks",
    "Destroyed bots explode and hit others nearby.",
    "M12 1v5M1 12h5m6 6v5m6-11h5M4 4l4 4m8 8 4 4M4 20l4-4m8-8 4-4",
  ],
  heavy: [
    "Heavyweight",
    "Knock bots farther. Bot collisions deal double damage.",
    "M4 20h16l-3-12H7ZM9 5a3 3 0 1 0 6 0 3 3 0 1 0-6 0",
  ],
  ghost: [
    "Ghost ball",
    "Shoot straight through bots. No knockback on direct hits.",
    "M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3ZM9 10v2m6-2v2",
  ],
  spring: [
    "Hot springs",
    "Hit a yellow bumper to charge +3 damage on your next hit.",
    "M2 6h20L5 10l14 4-17 4h20",
  ],
  time: [
    "Extra shot",
    "Start each remaining table with one more shot.",
    "M5 3h14M5 21h14M7 3q0 7 5 9-5 2-5 9m10-18q0 7-5 9 5 2 5 9",
  ],
  repair: [
    "Pit stop",
    "Recover two hearts immediately, up to three.",
    "M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z",
  ],
  streak: [
    "Double down",
    "Each direct hit after the first deals +1 damage.",
    "M3 5l7 7-7 7m10-14 7 7-7 7",
  ],
  magnet: [
    "Star power",
    "Collect stars from farther away. Each one damages every bot.",
    "M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z",
  ],
};
export const goals = {
  clear: "Knock out every bot",
  stars: "Collect all three stars",
  crown: "Knock out the king",
};
export function today(date = new Date()) {
  return Number(date.toISOString().slice(0, 10).replaceAll("-", ""));
}
export function start(seed, daily = false, trick = false) {
  return {
    seed,
    daily,
    trick,
    level: 1,
    life: maxLife,
    points: 0,
    perks: [],
    turns: 0,
    combo: 0,
  };
}
// Discard early correlated draws so consecutive dates produce different openers.
function deckRandom(key) {
  const rng = random((key % 2147483646) + 1);
  for (let i = 0; i < 4; i++) rng();
  return rng;
}
export function offers(run) {
  const rng = deckRandom(run.seed + run.level * 17939);
  const deck = Object.keys(perks).filter(
    (k) =>
      !run.perks.includes(k) &&
      !(k === "ghost" && run.perks.includes("heavy")) &&
      !(k === "heavy" && run.perks.includes("ghost")) &&
      !(k === "repair" && run.life === maxLife),
  );
  return Array.from(
    { length: 3 },
    () => deck.splice(Math.floor(rng() * deck.length), 1)[0],
  );
}
export function choose(run, perk) {
  if (perk === "repair") run.life = Math.min(maxLife, run.life + 2);
  else run.perks.push(perk);
  run.level++;
}
// Coordinates stay in table units, independent of the canvas pixel ratio.
export function table(run) {
  const n = run.level;
  const rng = deckRandom(run.seed + n * 982451);
  const starsAt = 2 + Math.floor(deckRandom(run.seed)() * 3);
  const goal = n === total ? "crown" : n === starsAt ? "stars" : "clear";
  const player = { x: 200, y: 455, r: 14, vx: 0, vy: 0, id: 0 };
  const s = {
    player,
    goal,
    trick: run.trick,
    perks: run.perks,
    bots: [],
    pins: [],
    stars: [],
    hits: 0,
    shots:
      (goal === "crown" ? 4 : goal === "stars" ? 1 : n < 3 ? 2 : 3) +
      Number(run.perks.includes("time")) +
      Number(run.trick),
    turn: 0,
  };
  const layouts = [
    [
      [110, 278],
      [290, 278],
    ],
    [
      [200, 191],
      [115, 333],
      [285, 333],
    ],
    [
      [88, 185],
      [312, 185],
      [200, 305],
    ],
    [
      [120, 145],
      [280, 360],
    ],
    [
      [200, 275],
      [75, 355],
      [325, 150],
    ],
    [
      [103, 318],
      [292, 185],
    ],
  ];
  const pins =
    layouts[
      n === 1 ? Math.floor(rng() * 3) : Math.floor(rng() * layouts.length)
    ];
  const flip = rng() < 0.5;
  for (const [x, y] of pins) s.pins.push({ x: flip ? 400 - x : x, y, r: 20 });
  function spot(r) {
    const occupied = [player, ...s.pins, ...s.bots, ...s.stars];
    // A grid fallback avoids unbounded retries if random picks cluster.
    let best,
      space = -Infinity;
    for (let i = 0; i < 160; i++) {
      const x = i < 40 ? 55 + rng() * 290 : 54 + (i % 10) * 32;
      const y = i < 40 ? 58 + rng() * 316 : 58 + Math.floor((i - 40) / 10) * 29;
      const gap = Math.min(
        ...occupied.map((p) => Math.hypot(p.x - x, p.y - y) - r - p.r),
      );
      if (gap > space) {
        best = { x, y };
        space = gap;
      }
      if (gap > 35) break;
    }
    return best;
  }
  function bot(type, hp, pos) {
    const r = type === "king" ? 29 : 20;
    s.bots.push({
      ...(pos ?? spot(r)),
      type,
      hp,
      max: hp,
      r,
      id: s.bots.length + 1,
      vx: 0,
      vy: 0,
      vertical: rng() < 0.5,
    });
  }
  if (n === 1) {
    bot("laser", 1, { x: 200 + (rng() - 0.5) * 110, y: 94 });
    bot(rng() < 0.6 ? "mine" : "sniper", 1);
  } else {
    if (goal === "crown") bot("king", 12);
    const count = goal === "crown" ? 3 : goal === "stars" ? 3 : n + 1;
    for (let i = 0; i < count; i++) {
      const type = ["laser", "mine", "sniper"][(i + Math.floor(rng() * 3)) % 3];
      bot(type, n >= 4 && i % 2 === 0 ? 3 : i === 0 || n >= 3 ? 2 : 1);
    }
  }
  if (n === 1) s.stars.push({ ...spot(11), r: 11 });
  else
    for (let i = 0; i < (goal === "stars" ? 3 : 1); i++)
      s.stars.push({ ...spot(11), r: 11 });
  return s;
}
