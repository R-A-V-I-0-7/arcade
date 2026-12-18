import { maze } from "./maze.js";
// Lowercase buttons open matching uppercase gates. A pair of O portals is bidirectional.
export const rooms = [
  [
    "The fish job",
    "Stand on A, rewind, then follow your double through the gate.",
    [
      "#########",
      "#...F...#",
      "#..###.*#",
      "#.......#",
      "####A####",
      "#.......#",
      "#.##.##.#",
      "#a...*..#",
      "#..#.#..#",
      "#...S...#",
      "#########",
    ],
  ],
  [
    "Double booking",
    "Record one cat on A. Use that recording to leave another on B.",
    [
      "#########",
      "#..*F...#",
      "#.#...#.#",
      "####B####",
      "#b.....*#",
      "##..#.#.#",
      "#.......#",
      "#####A###",
      "#a......#",
      "#...S...#",
      "#########",
    ],
  ],
  [
    "Red handed",
    "A bright laser burns. A dotted beam is safe. Wait a beat to change the timing.",
    [
      "#########",
      "#*..#..F#",
      "#.#.:.#.#",
      "#.!...#.#",
      "####A####",
      "#.......#",
      "#.!###:.#",
      "#..#*...#",
      "#a.#..#.#",
      "#..S....#",
      "#########",
    ],
  ],
  [
    "Side entrance",
    "Step on a violet swirl to appear at its partner.",
    [
      "#########",
      "#F..#..b#",
      "###B#.:.#",
      "#...#..*#",
      "###A#.###",
      "#...#O..#",
      "#.!######",
      "#..*#..a#",
      "#.#.#.!##",
      "#O..S...#",
      "#########",
    ],
  ],
  [
    "Third time lucky",
    "Three gates, three recordings. Undo can take back your last recording.",
    [
      "#########",
      "#..F....#",
      "###C#####",
      "#...#..c#",
      "#.#.!.*.#",
      "#####B###",
      "#b.....*#",
      "#.:...#.#",
      "###A#####",
      "#a..S...#",
      "#########",
    ],
  ],
  [
    "Gemini",
    "You can approach the two lower switches in either order. Watch the beams.",
    [
      "#########",
      "#.*F....#",
      "#.#######",
      "#.#c....#",
      "#C#.:##B#",
      "#.#.!#..#",
      "#A####!.#",
      "#..a.#..#",
      "#.:#.##.#",
      "#*..S..b#",
      "#########",
    ],
  ],
  [
    "Mirror market",
    "Send a double into the side gallery. The swirls work both ways.",
    [
      "#########",
      "#..F#b.O#",
      "#.#.#.#.#",
      "###C#.!*#",
      "###.#####",
      "#.#...Bc#",
      "#.#.###.#",
      "#.:.#O#.#",
      "###A#.###",
      "#a..S..*#",
      "#########",
    ],
  ],
  [
    "The crown jewel",
    "Crack all three locks. Both gems count if your doubles collect them.",
    [
      "#########",
      "#*..F#c.#",
      "#.!###.:#",
      "#..C.#..#",
      "####.#B##",
      "#b.#....#",
      "#.##.#.*#",
      "#O##....#",
      "####A##:#",
      "#a.:S##O#",
      "#########",
    ],
  ],
];
export const size = 9;
export const dirs = [-size, 1, size, -1];
export const pads = "abc",
  gates = "ABC";
export function start(index, day = 0) {
  const map = day ? maze(day) : rooms[index][2].join("");
  const spawn = map.indexOf("S");
  return { index, day, map, spawn, tracks: [], path: [spawn], won: false };
}
export function hot(tile, t) {
  return tile === "!" ? t % 4 < 2 : tile === ":" ? t % 4 >= 2 : false;
}
export function at(track, t) {
  return track[Math.min(t, track.length - 1)];
}
export function active(s, t = s.path.length - 1) {
  return s.tracks.reduce((mask, tr) => mask | bit(s.map[at(tr, t)]), 0);
}
const bit = (tile) => (pads.includes(tile) ? 1 << pads.indexOf(tile) : 0);
export const current = (s) => s.path.at(-1);
export function gems(s) {
  const got = new Set();
  for (const tr of [s.path, ...s.tracks])
    for (let j = 0; j < Math.min(tr.length, s.path.length); j++)
      if (s.map[tr[j]] === "*") got.add(tr[j]);
  return got;
}
export function canRecord(s) {
  return (
    !!bit(s.map[current(s)]) &&
    !s.tracks.some((tr) => tr.at(-1) === current(s)) &&
    !s.won
  );
}
export function record(s) {
  if (!canRecord(s)) return false;
  s.tracks.push(s.path);
  s.path = [s.spawn];
  return true;
}
export function undo(s) {
  if (s.won) return false;
  if (s.path.length > 1) s.path.pop();
  else if (s.tracks.length) s.path = s.tracks.pop();
  else return false;
  return true;
}
export function exitTile(map, i) {
  return map[i] !== "O"
    ? i
    : map.indexOf("O") === i
      ? map.lastIndexOf("O")
      : map.indexOf("O");
}
export function step(s, direction) {
  if (s.won || (!dirs.includes(direction) && direction !== 0)) return "wall";
  const prev = current(s),
    next = prev + direction,
    t = s.path.length,
    tile = s.map[next];
  if (!tile || tile === "#") return "wall";
  const gate = gates.indexOf(tile);
  if (gate >= 0 && !(active(s, t) & (1 << gate))) return "locked";
  // Refuse unsafe moves without advancing any recordings.
  if (hot(tile, t)) return "laser";
  const end = direction ? exitTile(s.map, next) : next;
  s.path.push(end);
  if (tile === "F") {
    s.won = true;
    return "won";
  }
  if (tile === "*" && !s.path.slice(0, -1).includes(next)) return "gem";
  if (pads.includes(tile)) return "pad";
  return end !== next ? "jump" : direction ? "walk" : "wait";
}
export function rank(s) {
  return s.won ? 1 + gems(s).size : 0;
}
// A tap may walk through open corridors. It never waits, records or rewinds for you.
export function route(s, dest) {
  if (current(s) === dest) return [0];
  const queue = [{ i: current(s), moves: [] }],
    visited = new Set([current(s)]);
  for (let head = 0; head < queue.length; head++) {
    const { i, moves } = queue[head];
    for (const d of dirs) {
      const j = i + d,
        tile = s.map[j],
        turn = s.path.length + moves.length;
      if (tile === "#" || hot(tile, turn) || (tile === "F" && dest !== j))
        continue;
      if (
        gates.includes(tile) &&
        !(active(s, turn) & (1 << gates.indexOf(tile)))
      )
        continue;
      const end = exitTile(s.map, j);
      if (j === dest) return [...moves, d];
      if (visited.has(end)) continue;
      visited.add(end);
      queue.push({ i: end, moves: [...moves, d] });
    }
  }
  return [];
}
