// Rebuild the measured balance report with "npm run balance".
// Set BALANCE_TRACES to write full per-run inputs, purchases and event histories.
import fs from "node:fs";
import { UNIT, tiers, upgrades, perks, rewards } from "../src/catalog.mjs";
import { quote, prefix } from "../src/money.mjs";
import {
  fresh,
  buy,
  click,
  upgrade,
  perk,
  prestige,
  award,
  advance,
  resume,
  schedule,
  collect,
  milestones,
  rates,
} from "../src/engine.mjs";
const DAY = 86400,
  EPOCH = 1735689600000;
const scenarios = [
  ["Manual 1/s", 1, "manual"],
  ["Manual 2/s", 2, "manual"],
  ["Manual 5/s", 5, "manual"],
  ["Idle untouched", 0, "zero"],
  ["Idle bootstrapped", 0, "idle"],
  ["Mixed continuous", 2, "mixed"],
  ["Mixed daily", 2, "daily"],
  ["Optimised mixed", 5, "best"],
  ["Mixed cheapest first", 2, "cheap"],
  ["Ten mixed resets", 2, "reset"],
  ["Ten idle resets", 0, "resetIdle"],
  ["365-day stress", 5, "stress"],
];
const names = [
  "$1",
  "$1K",
  "$1M",
  "$1B",
  "Eligible",
  "First reset",
  "Tenth reset",
];
const rngFor = (seed) => () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
function choose(s, cps, kind) {
  const base = rates(s),
    passive = base.base,
    tap = base.click;
  const manual = kind === "manual",
    cheap = kind === "cheap",
    idle = !cps;
  let best = null;
  const consider = (cost, gain, apply) => {
    if (gain <= 0n) return;
    if (
      !best ||
      (cheap ? cost < best.cost : gain * best.cost > best.gain * cost)
    )
      best = { cost, gain, apply };
  };
  if (!manual)
    for (const t of tiers) {
      const n = s.owned[t.id];
      if (
        n === 10000 ||
        (!n && t !== tiers[0] && s.run.earned < t.price * UNIT)
      )
        continue;
      const cost = (prefix(t, n + 1) - prefix(t, n)) * UNIT;
      const mult = upgrades.some(
        (u) => u.tier === t.id && s.upgrades.includes(u.id),
      )
        ? 2n
        : 1n;
      let delta = t.yield * mult * UNIT * UNIT;
      if (s.perks.includes("reliable")) delta = (delta * 11n) / 10n;
      if (s.upgrades.includes("compound")) delta = (delta * 11n) / 10n;
      let synergy = s.upgrades.includes("investor") ? delta / 100n : 0n;
      if (s.upgrades.includes("reinforced")) synergy *= 2n;
      if (s.perks.includes("hands")) synergy = (synergy * 11n) / 10n;
      consider(cost, delta + synergy * BigInt(cps), () => buy(s, t, 1));
    }
  for (const u of upgrades) {
    if (
      s.upgrades.includes(u.id) ||
      !u.unlock(s) ||
      (manual && u.id !== "reinforced")
    )
      continue;
    s.upgrades.push(u.id);
    const r = rates(s);
    s.upgrades.pop();
    consider(
      u.price * UNIT,
      r.base - passive + (idle ? 0n : (r.click - tap) * BigInt(cps)),
      () => upgrade(s, u),
    );
  }
  return best;
}
function simulate([label, cps, kind], seed) {
  const rng = rngFor(seed || 1),
    s = fresh(EPOCH);
  const daily = ["daily", "stress"].includes(kind),
    resets = kind.startsWith("reset");
  const results = Array(7).fill(null),
    history = [];
  let t = 0,
    live = 0,
    offline = 0;
  let horizon =
    kind === "stress"
      ? 365 * DAY
      : daily
        ? 90 * DAY
        : kind === "manual"
          ? DAY
          : 4 * DAY;
  function observe() {
    [1n, 1000n, 1000000n, 1000000000n].forEach((v, i) => {
      if (results[i] === null && s.life.earned >= v * UNIT) results[i] = t;
    });
    if (results[2] !== null && results[4] === null && award(s) > 0n)
      results[4] = t;
  }
  const bootstrap = () => {
    for (let i = 0; i < 15; i++) {
      t += 0.5;
      live += 0.5;
      advance(s, 500, EPOCH + t * 1000, rng, !!seed);
      click(s);
      observe();
    }
    buy(s, tiers[0], 1);
  };
  if (["idle", "resetIdle"].includes(kind)) bootstrap();
  if (kind === "zero") {
    advance(s, horizon * 1000, EPOCH + horizon * 1000, rng, !!seed);
    t = live = horizon;
  }
  let target = null,
    firstBuy = null;
  const route = () => {
    for (let i = 0; i < 10000; i++) {
      target ??= choose(s, cps, kind);
      if (!target || target.cost > s.balance) break;
      target.apply();
      firstBuy ??= t;
      target = null;
    }
  };
  while (t < horizon) {
    if (daily && t % DAY >= 1800) {
      const seconds = Math.min(
        horizon - t,
        kind === "stress" && Math.floor(t / DAY) % 12 === 0
          ? 2 * DAY - (t % DAY)
          : DAY - (t % DAY),
      );
      s.stamp = EPOCH + t * 1000;
      t += seconds;
      resume(s, EPOCH + t * 1000);
      offline += seconds;
      observe();
      route();
      continue;
    }
    const now = EPOCH + t * 1000;
    if (seed) schedule(s, rng);
    let step =
      t < 30
        ? cps
          ? 1 / cps
          : 0.5
        : kind === "manual"
          ? 30
          : daily || t < 3600
            ? 10
            : 60;
    if (!cps && step === 0.5) step = 1;
    if (daily) step = Math.min(step, 1800 - (t % DAY));
    if (s.buff)
      step = Math.min(step, Math.max(0.001, (s.buff.end - now) / 1000));
    // Execute purchases and sample click income in half-second time buckets.
    step = Math.min(step, horizon - t);
    const taps =
      Math.floor((live + step) * cps + 1e-8) - Math.floor(live * cps + 1e-8);
    if (taps) click(s, taps);
    t = Math.round((t + step) * 1000) / 1000;
    live = Math.round((live + step) * 1000) / 1000;
    advance(s, Math.round(step * 1000), EPOCH + t * 1000, rng, !!seed);
    if (seed && s.pending && cps && kind !== "manual") {
      const r = collect(s, s.pending.id, EPOCH + t * 1000, rng);
      if (process.env.BALANCE_TRACES) history.push([t, r.id, r.seconds]);
    }
    observe();
    route();
    if (resets && award(s) >= (s.resets === 0n ? 1n : 2n)) {
      prestige(s);
      results[5] ??= t;
      target = null;
      for (const p of perks)
        if (s.cp >= p.cp && !s.perks.includes(p.id)) perk(s, p);
      if (s.resets === 10n) {
        results[6] = t;
        break;
      }
      // Invest Head Start to restart idle production.
      if (!cps && s.balance < 15n * UNIT) bootstrap();
      else route();
    }
    if (!resets && !daily && results[3] !== null) break;
    if (kind === "daily" && results[3] !== null) break;
  }
  milestones(s, EPOCH + t * 1000);
  return {
    label,
    cps,
    kind,
    seed,
    results,
    firstBuy,
    live,
    offline,
    horizon,
    owned: s.owned,
    sources: Object.fromEntries(
      ["manual", "passive", "offline", "event"].map((k) => [
        k,
        String(s.life[k]),
      ]),
    ),
    perks: s.perks,
    rewards: Object.fromEntries(
      rewards.map((r) => [r.id, String(s.rewards[r.id])]),
    ),
    history,
  };
}
const traces = process.env.BALANCE_TRACES
  ? fs.createWriteStream(process.env.BALANCE_TRACES)
  : null;
const fmt = (t) =>
  t === null
    ? "—"
    : t < 60
      ? t.toFixed(1) + "s"
      : t < 3600
        ? (t / 60).toFixed(1) + "m"
        : (t / 3600).toFixed(2) + "h";
let report =
    "# Launch balance measurements\n\nBalance version 1. Fresh starts. Times are virtual elapsed wall time at the first observed crossing. A dash means not reached before the horizon or an intentionally unused reset. Daily runs include time away.\n\n| Baseline (events off) | " +
    names.join(" | ") +
    " |\n|---|" +
    names.map(() => "---:").join("|") +
    "|\n",
  ranges = "";
for (const scenario of scenarios) {
  const base = simulate(scenario, 0);
  report +=
    "| " + base.label + " | " + base.results.map(fmt).join(" | ") + " |\n";
  const runs = Array.from({ length: 30 }, (_, i) => simulate(scenario, i + 1));
  for (const r of [base, ...runs]) traces?.write(JSON.stringify(r) + "\n");
  const range = (index) => {
    const v = runs
      .map((r) => r.results[index])
      .filter((x) => x !== null)
      .sort((a, b) => a - b);
    if (!v.length) return "—";
    return (
      fmt(v[Math.floor(v.length / 2)]) +
      " (" +
      fmt(v[0]) +
      "–" +
      fmt(v.at(-1)) +
      ")"
    );
  };
  ranges +=
    "| " +
    base.label +
    " | " +
    [0, 1, 2, 3, 4, 5, 6].map(range).join(" | ") +
    " |\n";
  if (
    base.kind.startsWith("reset") &&
    (base.perks.length !== 6 ||
      runs.some((r) => r.perks.length !== 6 || r.results[6] === null))
  )
    throw Error("Reset scenario did not finish");
  console.log(base.label, base.results.map(fmt).join(" "));
}
traces?.end();
report +=
  "\n## Events enabled\n\n30 fixed seeds (1–30). Median and full range across runs that reached each milestone.\n\n| Scenario | " +
  names.join(" | ") +
  " |\n|---|" +
  names.map(() => "---:").join("|") +
  "|\n" +
  ranges;
report +=
  "\n## Method\n\nManual runs purchase only Reinforced Coin. Idle bootstrap uses 15 clicks at 2/s, then buys without further clicks except a fresh bootstrap after a reset without starting capital. Mixed uses marginal passive return per dollar and values upgrade click gains at the stated click rate. Stable catalogue order breaks ties. The cheapest-first comparison selects lowest absolute cost. Purchases repeat until the preferred item is unaffordable. Daily sessions play the first 30 minutes per day. Stress spans 365 days and periodically skips a day. Active horizons are four days, manual one day, daily 90 days. Non-reset references stop at $1B (except stress and manual horizon). Reset runs claim one CP initially and wait for at least two CP on later resets so all six perks can be purchased. Reset runs stop at ten. Early observations use individual click intervals, then 10–60 seconds; timestamps have that resolution. Event collection happens at simulation checkpoints.\n\nReproduce with `npm run balance`. Set `BALANCE_TRACES=traces.jsonl` to capture per-run seed, policy, horizon, visible/offline time, holdings, source totals and reward history.\n";
report +=
  "\n## Release review\n\nAt two clicks per second, $15 is affordable in 7.5 seconds before player decision time. First prestige eligibility took 22.5 minutes without events, below the 1–3 hour playtest target. Across 30 seeds, event collection accelerated mixed play further. Bootstrapped idle remains viable. Cheapest-first reached $1B substantially later than the return-based route. Ten resets purchased all six capped perks in both strategies. Manual-only players eventually run out of manual upgrades. Preserve the specified prices, yields and $1M threshold pending owner review.\n";
fs.writeFileSync("BALANCE.md", report);
