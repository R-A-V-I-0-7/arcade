export const campaign = [
  [
    "Launch day",
    10,
    0.7,
    "",
    "Your first users just arrived. One API server and a database are online. Try running this wave to earn credits.",
  ],
  [
    "Front page",
    38,
    0.85,
    "",
    "A popular post links to your app. Extra API servers need a load balancer before they can take traffic.",
  ],
  [
    "Going viral",
    60,
    0.95,
    "",
    "Everyone wants the same post. Cache repeated reads or add a read replica.",
  ],
  [
    "Flash sale",
    78,
    0.28,
    "",
    "Checkout traffic is mostly writes. A queue can absorb the burst if the primary catches up later.",
  ],
  [
    "Cold cache",
    96,
    0.8,
    "cold",
    "A deploy flushed Redis. Its hit rate falls to 20% for the first four seconds.",
  ],
  [
    "Friday deploy",
    112,
    0.65,
    "down",
    "A bad release takes one API server offline for this wave.",
  ],
  [
    "Bulk import",
    140,
    0.32,
    "slow",
    "An import takes 15 operations/s away from the primary. Replicas can only help with reads.",
  ],
  [
    "Midnight rush",
    185,
    0.74,
    "",
    "The final surge is here. Spend your remaining credits and keep the service alive.",
  ],
];
export function simulate(i, s, waves = campaign) {
  const [, peak, share, event] = waves[i],
    [lb, apis, cache, queue, db, rep] = s;
  let pending = 0,
    rows = [],
    totals = { API: 0, Reads: 0, Writes: 0 },
    total = 0;
  for (let k = 0; k < 10; k++) {
    let incoming = k < 4 ? peak : Math.ceil(peak * 0.32),
      cap = Math.max(0, (lb ? apis : 1) - (event === "down" ? 1 : 0)) * 30;
    let handled = Math.min(incoming, cap),
      reads = Math.round(handled * share),
      writes = handled - reads;
    let hits = cache
      ? Math.round(reads * (event === "cold" && k < 4 ? 0.2 : 0.75))
      : 0;
    let replica = Math.min(reads - hits, 25 * rep),
      readLoad = reads - hits - replica;
    let primary = 24 + 20 * db - (event === "slow" ? 15 : 0),
      load = readLoad + writes + pending;
    let readMiss = Math.max(0, readLoad - primary),
      remain = Math.max(0, primary - readLoad);
    let waiting = Math.max(0, writes + pending - remain);
    pending = queue && k < 9 ? Math.min(waiting, 100) : 0;
    let missed = {
      API: incoming - handled,
      Reads: readMiss,
      Writes: waiting - pending,
    };
    for (let key in missed) totals[key] += missed[key];
    total += incoming;
    rows.push({
      incoming,
      cap,
      hits,
      reads,
      replica,
      pending,
      load,
      primary,
      writes,
      missed,
    });
  }
  let failed = Object.values(totals).reduce((a, b) => a + b, 0);
  return {
    rows,
    total,
    failed,
    totals,
    cost: Math.ceil((150 * failed) / total),
  };
}
export function bottleneck(totals) {
  let key = Object.keys(totals).sort((a, b) => totals[b] - totals[a])[0];
  return !totals[key] ? "" : key;
}
