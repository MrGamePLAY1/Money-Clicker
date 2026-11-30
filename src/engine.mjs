import {
  UNIT,
  LIMIT,
  tiers,
  upgrades,
  perks,
  skins,
  season,
  rewards,
  sample,
  medals,
  defaults,
} from "./catalog.mjs";
import { quote, entitlement } from "./money.mjs";
export const statKeys =
  "earned manual passive offline event spent clicks bought upgrades activeMs offlineMs spawned missed collected high topMPS topMPC peakMPS peakMPC opening".split(
    " ",
  );
export const stats = () => Object.fromEntries(statKeys.map((k) => [k, 0n]));
export const keyed = (list, value) =>
  Object.fromEntries(list.map((x) => [x.id, value]));
export function fresh(now) {
  return {
    schemaVersion: 1,
    balanceVersion: 1,
    saveId: crypto.randomUUID(),
    revision: 0,
    first: now,
    stamp: now,
    absence: null,
    balance: 0n,
    remainder: 0n,
    owned: keyed(tiers, 0),
    upgrades: [],
    perks: [],
    skins: ["classic"],
    equipped: "classic",
    medals: {},
    legacyMedals: [],
    legacyClick: 0n,
    legacyPassive: 0n,
    run: stats(),
    life: stats(),
    resets: 0n,
    awarded: 0n,
    spentCP: 0n,
    cp: 0n,
    pending: null,
    buff: null,
    delay: null,
    rewards: keyed(rewards, 0n),
    settings: { ...defaults },
  };
}
export function both(s, key, amount) {
  for (const period of [s.run, s.life]) period[key] += amount;
}
export function credit(s, source, amount) {
  if (
    amount < 0n ||
    s.life.earned + amount >= LIMIT ||
    s.balance + amount >= LIMIT
  )
    throw Error("Monetary limit reached");
  s.balance += amount;
  both(s, source, amount);
  both(s, "earned", amount);
  for (const p of [s.run, s.life]) if (p.high < s.balance) p.high = s.balance;
}
export const tierRate = (s, t) =>
  t.yield *
  (upgrades.some((u) => u.tier === t.id && s.upgrades.includes(u.id))
    ? 2n
    : 1n) *
  UNIT;
export function rates(s) {
  // Rate values use a second fixed-point scale (10^-12 dollars).
  let base =
    (s.legacyPassive +
      tiers.reduce((a, t) => a + BigInt(s.owned[t.id]) * tierRate(s, t), 0n)) *
    UNIT;
  if (s.perks.includes("reliable")) base = (base * 11n) / 10n;
  if (s.upgrades.includes("compound")) base = (base * 11n) / 10n;
  let click = (UNIT + s.legacyClick) * UNIT;
  if (s.upgrades.includes("investor")) click += base / 100n;
  if (s.upgrades.includes("reinforced")) click *= 2n;
  if (s.perks.includes("hands")) click = (click * 11n) / 10n;
  const buff = rewards.find((r) => r.id === s.buff?.reward);
  return {
    base,
    click,
    live: base * (buff?.passive ?? 1n),
    tap: click * (buff?.click ?? 1n),
  };
}
const denominator = UNIT * 10000n;
function accrue(s, key, numerator) {
  const total = numerator + s.remainder;
  credit(s, key, total / denominator);
  s.remainder = total % denominator;
}
export function click(s, count = 1) {
  accrue(s, "manual", rates(s).tap * BigInt(count) * 10000n);
  both(s, "clicks", BigInt(count));
}
function spend(s, amount) {
  if (s.balance < amount) throw Error("Insufficient funds");
  if (s.life.spent + amount >= LIMIT) throw Error("Spending limit reached");
  s.balance -= amount;
  both(s, "spent", amount);
}
export const revealed = (s, t) =>
  t === tiers[0] || s.owned[t.id] > 0 || s.run.earned >= t.price * UNIT;
export function buy(s, t, q) {
  const deal = quote(s, t, q);
  if (!revealed(s, t) || !deal.ok) throw Error("Purchase unavailable");
  spend(s, deal.cost);
  s.owned[t.id] += deal.q;
  both(s, "bought", BigInt(deal.q));
}
export function upgrade(s, u) {
  if (!u.unlock(s) || s.upgrades.includes(u.id))
    throw Error("Upgrade unavailable");
  spend(s, u.price * UNIT);
  s.upgrades.push(u.id);
  both(s, "upgrades", 1n);
}
export function skin(s, k, now) {
  if (!s.skins.includes(k.id)) {
    if (k.price === null || (k.season !== null && season(now) !== k.season))
      throw Error("Skin unavailable");
    spend(s, k.price * UNIT);
    s.skins.push(k.id);
  }
  s.equipped = k.id;
}
export function perk(s, p) {
  if (s.cp < p.cp || s.perks.includes(p.id)) throw Error("Perk unavailable");
  s.cp -= p.cp;
  s.spentCP += p.cp;
  s.perks.push(p.id);
}
export const award = (s) =>
  s.run.earned >= 1000000n * UNIT ? entitlement(s.life.earned) - s.awarded : 0n;
export function prestige(s) {
  const amount = award(s);
  if (amount <= 0n) throw Error("No new credit earned");
  if (s.pending) both(s, "missed", 1n);
  s.resets++;
  s.awarded += amount;
  s.cp += amount;
  s.owned = keyed(tiers, 0);
  s.upgrades = [];
  s.pending = s.buff = s.delay = null;
  s.run = stats();
  s.legacyPassive = s.legacyClick = s.remainder = 0n;
  s.balance = s.perks.includes("head") ? 50n * UNIT : 0n;
  both(s, "opening", s.balance);
  s.run.high = s.balance;
}
export function milestones(s, now) {
  const r = rates(s);
  for (const period of [s.run, s.life]) {
    for (const [key, value] of [
      ["topMPS", r.base],
      ["topMPC", r.click],
      ["peakMPS", r.live],
      ["peakMPC", r.tap],
    ]) {
      if (period[key] < value / UNIT) period[key] = value / UNIT;
    }
  }
  for (const [id, earned] of [
    ["midas", s.rewards.midas > 0n],
    ["prestige", s.resets >= 5n],
  ]) {
    if (earned && !s.skins.includes(id)) s.skins.push(id);
  }
  for (const m of medals)
    if (!Object.hasOwn(s.medals, m.id) && m.test(s)) s.medals[m.id] = now;
}
export function expire(s, now) {
  if (s.pending && now >= s.pending.end) {
    both(s, "missed", 1n);
    s.pending = null;
  }
  if (s.buff && now >= s.buff.end) s.buff = null;
}
export function schedule(s, rng = Math.random) {
  if (
    !s.pending &&
    !s.buff &&
    s.delay === null &&
    Object.values(s.owned).some(Boolean)
  ) {
    const factor = s.perks.includes("better") ? 0.9 : 1;
    s.delay = 120000 * factor + Math.floor(rng() * (180000 * factor + 1));
  }
}
export function advance(s, ms, now, rng = Math.random, events = true) {
  if (!Number.isSafeInteger(ms) || ms < 0) throw Error("Invalid elapsed time");
  const start = now - ms,
    r = rates(s);
  const boosted = s.buff ? Math.max(0, Math.min(ms, s.buff.end - start)) : 0;
  accrue(
    s,
    "passive",
    (r.live * BigInt(boosted) + r.base * BigInt(ms - boosted)) * 10n,
  );
  both(s, "activeMs", BigInt(ms));
  const deadline = s.pending?.end ?? s.buff?.end ?? start;
  expire(s, now);
  if (!events) return;
  schedule(s, rng);
  if (s.delay === null) return;
  s.delay -= Math.min(ms, Math.max(0, now - deadline));
  if (s.delay <= 0) {
    const reward = sample(Math.floor(rng() * 10000));
    s.pending = {
      id: crypto.randomUUID(),
      reward: reward.id,
      end:
        now +
        (12000 + (s.perks.includes("extend") ? 3000 : 0)) *
          (s.settings.longWindow ? 2 : 1),
    };
    s.delay = null;
    both(s, "spawned", 1n);
  }
}
export function collect(s, id, now, rng = Math.random) {
  if (!s.pending || s.pending.id !== id || now >= s.pending.end)
    throw Error("Opportunity expired");
  const reward = rewards.find((r) => r.id === s.pending.reward);
  if (reward.seconds)
    s.buff = { reward: reward.id, end: now + reward.seconds * 1000 };
  else {
    const cash = rates(s).base * reward.cashSeconds;
    accrue(
      s,
      "event",
      (cash < reward.min * UNIT * UNIT ? reward.min * UNIT * UNIT : cash) *
        10000n,
    );
  }
  s.pending = null;
  s.rewards[reward.id]++;
  both(s, "collected", 1n);
  schedule(s, rng);
  return reward;
}
export function resume(s, now) {
  const away = Math.max(0, now - s.stamp),
    ms = Math.min(away, 86400000);
  const efficiency = s.perks.includes("overnight") ? 6n : 5n;
  const before = s.balance,
    rate = rates(s).base;
  accrue(s, "offline", rate * BigInt(ms) * efficiency);
  both(s, "offlineMs", BigInt(ms));
  expire(s, now);
  const anomaly = now < s.stamp;
  s.stamp = Math.max(s.stamp, now);
  s.absence = null;
  return {
    away,
    ms,
    rate: (rate * efficiency) / 10n,
    amount: s.balance - before,
    anomaly,
  };
}
