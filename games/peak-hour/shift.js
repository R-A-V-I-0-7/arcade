import { schedule } from "./incidents.js";
export const duration = 150;
export const upgrades = [
  ["Add API pod", 1, 4, 4, "+30 requests/s"],
  ["Scale primary", 4, 6, 6, "+20 operations/s"],
  ["Add replica", 5, 4, 5, "+25 reads/s"],
];
export function shift(random = Math.random) {
  return {
    time: 0,
    events: schedule(random),
    stack: [1, 3, 1, 1, 1, 1],
    credit: 16,
    job: null,
    queue: 0,
    retries: 0,
    damage: 0,
    total: 0,
    failed: 0,
    slow: 0,
    points: [],
    log: [],
    fixed: [],
    lost: { API: 0, Reads: 0, Writes: 0 },
    done: false,
  };
}
export function active(s) {
  return s.events.filter(
    (e) =>
      s.time >= e.start &&
      s.time < e.start + e.duration &&
      !s.fixed.includes(e.id),
  );
}
export function order(s, index) {
  if (s.job || s.done) return false;
  const task = upgrades[index];
  if (!task || task[2] > s.credit) return false;
  s.credit -= task[2];
  s.job = { index, end: s.time + task[3] };
  return true;
}
export function cancel(s) {
  if (!s.job || s.done) return false;
  s.credit += upgrades[s.job.index][2];
  s.job = null;
  return true;
}
// One simulated second. Retries are additional traffic, capped to prevent runaway growth.
export function step(s) {
  if (s.done) return;
  s.time++;
  let installed = null;
  if (s.job && s.job.end <= s.time) {
    const [name, part] = upgrades[s.job.index];
    s.stack[part]++;
    installed = part;
    s.log.unshift([s.time, name + " online"]);
    s.job = null;
  }
  if (s.time % 30 === 0 && s.time < duration) s.credit += 5;
  if (s.response?.end === s.time) {
    const id = s.response.id;
    const ok = active(s).some((e) => e.id === id);
    if (ok) s.fixed.push(id);
    s.log.unshift([s.time, id + (ok ? " mitigated" : " action had no effect")]);
    s.response = null;
  }
  const events = active(s),
    has = (id) => events.some((e) => e.id === id);
  for (let e of events)
    if (e.start === s.time) s.log.unshift([s.time, e.id + " incident started"]);
  const [, pods, , , db, rep] = s.stack;
  const demand = Math.round(54 + s.time * 0.65 + 9 * Math.sin(s.time * 0.25));
  const incoming =
    demand + s.retries + (has("bots") ? 80 : 0) + (has("retry") ? 75 : 0);
  const cap = Math.floor(
    pods * 30 * (has("deploy") ? 0.5 : 1) * (has("leak") ? 0.55 : 1),
  );
  const handled = Math.min(cap, incoming),
    reads = Math.round(handled * (has("sale") ? 0.24 : 0.76)),
    writes = handled - reads;
  const hits = Math.round(reads * (has("cold") ? 0.05 : 0.66));
  const replica = Math.min(reads - hits, has("lag") ? 0 : rep * 25);
  const needed = reads - hits - replica;
  const primary = has("lock") ? 8 : 24 + db * 20;
  const load = needed + writes + s.queue;
  const waiting = Math.max(0, writes + s.queue - Math.max(0, primary - needed));
  s.queue = s.time === duration ? 0 : Math.min(100, waiting);
  const missed = {
    API: incoming - handled,
    Reads: Math.max(0, needed - primary),
    Writes: waiting - s.queue,
  };
  const failure = Object.values(missed).reduce((a, b) => a + b, 0);
  for (const key in missed) s.lost[key] += missed[key];
  s.total += incoming;
  s.failed += failure;
  s.retries = Math.min(30, Math.round(0.3 * (missed.API + missed.Reads)));
  // A game approximation, not a measured percentile.
  const utilization = Math.max(incoming / cap, load / primary);
  const latency = Math.round(
    42 + 130 * Math.min(3, utilization) ** 2 + 4 * s.queue,
  );
  if (latency > 400) s.slow++;
  s.damage = Math.min(
    100,
    s.damage + (failure / incoming) * 11 + (latency > 400 ? 1.1 : 0),
  );
  s.done = s.damage >= 100 || s.time >= duration;
  s.row = {
    incoming,
    cap,
    hits,
    reads,
    replica,
    load,
    primary,
    writes,
    pending: s.queue,
    missed,
    latency,
    failure,
  };
  s.points.push(s.row);
  return installed;
}
export function respond(s, id) {
  if (s.done || s.response) return false;
  s.response = { id, end: s.time + 3 };
  return true;
}
