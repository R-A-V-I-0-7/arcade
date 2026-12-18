// Stage pairs are shuffled separately so later incidents can overlap.
export const incidents = {
  bots: [
    "Bot swarm",
    "Repeated client IDs are flooding the login API.",
    "Rate limit",
    "Filter automated requests at the edge.",
    0,
  ],
  deploy: [
    "Bad rollout",
    "Half the API fleet is failing readiness checks.",
    "Roll back",
    "Restore the previous API release.",
    1,
  ],
  cold: [
    "Cache stampede",
    "Popular keys expired together. Cache hits collapsed.",
    "Warm keys",
    "Preload the hot set in Redis.",
    2,
  ],
  sale: [
    "Flash checkout",
    "Orders now dominate traffic. The write buffer is filling.",
    "Defer jobs",
    "Pause nonessential writes until after the sale.",
    3,
  ],
  lock: [
    "Long transaction",
    "A migration is blocking the primary database.",
    "Cancel migration",
    "Release the database lock.",
    4,
  ],
  lag: [
    "Replica lag",
    "Replica reads are stale. All reads now hit the primary.",
    "Resync",
    "Catch up the replica and restore read routing.",
    5,
  ],
  leak: [
    "Memory leak",
    "Garbage collection is consuming API capacity.",
    "Recycle pods",
    "Restart workers in batches.",
    1,
  ],
  retry: [
    "Retry storm",
    "A partner is replaying timed-out calls.",
    "Open circuit",
    "Stop retries to the failing dependency.",
    0,
  ],
};
export function schedule(random = Math.random) {
  const list = [];
  for (const pair of [
    ["bots", "deploy"],
    ["cold", "sale"],
    ["lock", "lag"],
    ["leak", "retry"],
  ]) {
    if (random() < 0.5) pair.reverse();
    list.push(...pair);
  }
  return list.map((id, i) => ({
    id,
    start: [8, 26, 44, 62, 79, 90, 108, 117][i] + Math.floor(random() * 4),
    duration: 21,
  }));
}
