import { random } from "../shared/art.js";

// Carve a tree between the odd-numbered rows and columns. Each corridor
// joins two rooms. Closing one on the route to the fish splits the maze.
export function maze(seed) {
  const rng = random(1 + (seed % 2147483646));
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const map = Array(99).fill("#");
  const spawn = pick([82, 88]),
    fish = 90 + 8 - spawn;
  const parent = new Map(),
    frontier = [],
    cells = [],
    corridors = [];
  function carve(cell, prev) {
    cells.push(cell);
    map[cell] = ".";
    parent.set(cell, prev);
    if (prev) {
      const hall = (cell + prev) / 2;
      corridors.push(hall);
      map[hall] = ".";
    }
    for (const d of [-9, 9, -1, 1]) {
      const child = cell + 2 * d;
      if (
        child > 9 &&
        child < 90 &&
        Math.abs((cell % 9) - (child % 9)) <= 2 &&
        !parent.has(child)
      )
        frontier.push([child, cell]);
    }
  }
  carve(spawn);
  while (frontier.length) {
    const [child, from] = frontier.splice(
      Math.floor(rng() * frontier.length),
      1,
    )[0];
    if (!parent.has(child)) carve(child, from);
  }
  const path = [];
  for (let i = fish; i; i = parent.get(i)) path.unshift(i);
  map[spawn] = "S";
  map[fish] = "F";
  const first = Math.floor(path.length * 0.36),
    second = Math.floor(path.length * 0.7);
  map[(path[first - 1] + path[first]) / 2] = "A";
  map[(path[second - 1] + path[second]) / 2] = "B";
  // Prefer side branches for switches and treasure. Every switch is
  // reachable before its gate, even when both gates start closed.
  function branch(cell) {
    while (!path.includes(cell)) cell = parent.get(cell);
    return path.indexOf(cell);
  }
  function place(mark, min, max) {
    const options = cells.filter(
      (n) =>
        map[n] === "." &&
        branch(n) >= min &&
        branch(n) < max &&
        branch(n) < path.length - 1,
    );
    const offPath = options.filter((n) => !path.includes(n));
    const deadEnds = offPath.filter(
      (n) => !cells.some((i) => parent.get(i) === n),
    );
    map[pick(deadEnds.length ? deadEnds : offPath.length ? offPath : options)] =
      mark;
  }
  place("a", 0, first);
  place("b", first, second);
  place("*", second, path.length);
  place("*", 0, second);
  // Lasers only occupy corridors. Either neighboring room is safe to wait in.
  for (const tile of ["!", ":", "!"]) {
    map[pick(corridors.filter((n) => map[n] === "."))] = tile;
  }
  return map.join("");
}
