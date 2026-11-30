import test from "node:test";
import assert from "node:assert/strict";
import {
  UNIT,
  LIMIT,
  CAP,
  tiers,
  upgrades,
  perks,
  rewards,
  skins,
  sample,
  medals,
} from "../src/catalog.mjs";
import { prefix, quote, entitlement, exact } from "../src/money.mjs";
import {
  fresh,
  click,
  buy,
  advance,
  credit,
  resume,
  collect,
  rates,
  upgrade,
  perk,
  prestige,
  award,
  skin,
  milestones,
} from "../src/engine.mjs";
import {
  encode,
  decode,
  imported,
  readStore,
  checkpoint,
  PRIMARY,
  BACKUP,
} from "../src/save.mjs";
const now = 1700000000000;
const legacy = {
  money: 120.25,
  cps: 2,
  clickPower: 0.03,
  totalClicks: 4,
  buyCount: 2,
  fastClickerCount: 0,
  printerCount: 0,
  grannyCount: 0,
  farmCount: 0,
  savedAt: now - 86400000,
  achievements: { CEO: true },
  settings: { sound: false },
};
const seeded = (seed) => () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
test("legacy snapshot settles old 12h income, retains assets, funds, click benefits and medals", () => {
  const s = decode(JSON.stringify(legacy), now);
  assert.equal(s.balance, 120250000n + 2592n * UNIT);
  assert.equal(s.owned.auto, 2);
  assert.deepEqual(s.legacyMedals, ["CEO"]);
  assert.equal(s.settings.sfx, false);
  assert.equal(s.legacyClick, 20000n);
  assert.equal(imported(JSON.stringify(legacy), now).balance, 120250000n);
  assert.throws(() => decode(JSON.stringify({ ...legacy, shards: 1 })));
});
test("all tiers, quantities, exact rational costs, resource and ownership boundaries", () => {
  const s = fresh(now);
  credit(s, "manual", 10n ** 900n);
  for (const t of tiers)
    for (const n of [0, 38, 9900, 9999, 10000]) {
      s.owned[t.id] = n;
      for (const q of [1, 10, 100]) {
        const d = quote(s, t, q);
        if (q + n > CAP) {
          assert.equal(d.ok, false);
          continue;
        }
        let denom = 20n ** BigInt(n),
          num = t.price * 23n ** BigInt(n),
          sum = 0n;
        for (let i = 0; i < q; i++) {
          sum += (num + denom - 1n) / denom;
          num *= 23n;
          denom *= 20n;
        }
        assert.equal(d.cost, sum * UNIT);
        s.balance = d.cost - 1n;
        assert.equal(quote(s, t, q).ok, false);
        s.balance = d.cost;
        assert.equal(quote(s, t, "MAX").q, q);
        assert.equal(quote(s, t, q).ok, true);
        s.balance = 10n ** 900n;
      }
      assert.equal(quote(s, t, "MAX").q, CAP - n);
    }
  for (const q of [-1, 0, 1.2, Infinity, NaN, 10001])
    assert.throws(() => quote(s, tiers[0], q));
});
test("first purchase, upgrade and rate order, no spend on failed purchase", () => {
  const s = fresh(now);
  assert.throws(() => buy(s, tiers[0], 1));
  click(s, 15);
  buy(s, tiers[0], 1);
  assert.equal(s.balance, 0n);
  advance(s, 1000, now + 1000);
  assert.equal(s.balance, UNIT);
  credit(s, "event", 99999999n * UNIT);
  click(s, 100);
  buy(s, tiers[0], 10);
  upgrade(s, upgrades[0]);
  upgrade(s, upgrades[1]);
  assert.equal(rates(s).base, 22n * UNIT * UNIT);
  assert.equal(rates(s).tap, 2n * UNIT * UNIT);
  assert.throws(() => upgrade(s, upgrades[0]));
});
test("offline cap, repeated claim, rollback and exclusion of active buff", () => {
  for (const seconds of [0, 1, 86399, 86400, 90000, 604800]) {
    const s = fresh(now);
    click(s, 15);
    buy(s, tiers[0], 1);
    s.buff = { reward: "boom", end: now + 30000 };
    const amount = resume(s, now + seconds * 1000).amount;
    assert.equal(amount, (BigInt(Math.min(seconds, 86400)) * UNIT) / 2n);
    assert.equal(resume(s, now + seconds * 1000).amount, 0n);
    assert.equal(resume(s, now - 1).anomaly, true);
    assert.equal(s.run.activeMs, 0n);
  }
});
test("precision across native number limits, entitlement squares and ceiling", () => {
  for (const n of [2n ** 53n, 10n ** 308n, 10n ** 2400n]) {
    const s = fresh(now);
    credit(s, "event", n * UNIT + 1n);
    assert.equal(decode(encode(s)).balance, s.balance);
    assert.equal(exact(s.balance), n + ".000001");
    const target = n * n * 10n ** 12n;
    assert.equal(entitlement(target), n);
    assert.equal(entitlement(target - 1n), n - 1n);
  }
  const s = fresh(now);
  credit(s, "manual", LIMIT - 1n);
  assert.throws(() => credit(s, "manual", 1n));
  assert.equal(s.balance, LIMIT - 1n);
});
test("weighted boundaries and one million seeded draws", () => {
  let edge = 0;
  const counts = {},
    rng = seeded(71);
  for (const r of rewards) {
    assert.equal(sample(edge), r);
    edge += r.weight;
    assert.equal(sample(edge - 1), r);
    counts[r.id] = 0;
  }
  for (let i = 0; i < 1000000; i++)
    counts[sample(Math.floor(rng() * 10000)).id]++;
  for (const r of rewards) {
    const p = r.weight / 10000;
    assert.ok(
      Math.abs(counts[r.id] - 1e6 * p) < 5 * Math.sqrt(1e6 * p * (1 - p)),
    );
  }
});
test("persist reward, consume once and split live accrual across buff expiry", () => {
  for (const r of rewards) {
    const s = fresh(now);
    click(s, 15);
    buy(s, tiers[0], 1);
    s.delay = 100;
    const edge = rewards
      .slice(0, rewards.indexOf(r))
      .reduce((a, r) => a + r.weight, 0);
    advance(s, 100, now, () => edge / 10000);
    const copy = decode(encode(s));
    assert.equal(copy.pending.reward, r.id);
    collect(copy, copy.pending.id, now);
    assert.throws(() => collect(copy, "again", now));
    assert.equal(rates(copy).tap, UNIT * UNIT * r.click);
    const before = copy.balance;
    advance(copy, 60000, now + 60000);
    assert.equal(
      copy.balance - before,
      (BigInt(r.seconds) * r.passive + BigInt(60 - r.seconds)) * UNIT,
    );
    milestones(copy, now);
    if (r.id === "midas") assert.ok(copy.skins.includes("midas"));
    assert.equal(rates(copy).tap, UNIT * UNIT);
  }
});
test("prestige gate, permanent credit ledger, cosmetics, perks and idempotence", () => {
  const s = fresh(now);
  credit(s, "manual", 1000000n * UNIT - 1n);
  assert.equal(award(s), 0n);
  credit(s, "manual", 1n);
  skin(s, skins[1], now);
  prestige(s);
  perk(s, perks[0]);
  assert.throws(() => prestige(s));
  assert.equal(s.cp, 0n);
  assert.deepEqual(s.skins, ["classic", "copper"]);
  assert.throws(() => perk(s, perks[0]));
  for (let i = 0; i < 10; i++) {
    credit(s, "event", 1000000000n * UNIT);
    prestige(s);
    for (const p of perks) if (!s.perks.includes(p.id)) perk(s, p);
  }
  milestones(s, now);
  assert.ok(s.skins.includes("prestige"));
  assert.equal(s.spentCP, 15n);
  assert.equal(s.balance, 50n * UNIT);
  assert.equal(s.run.earned, 0n);
  assert.deepEqual(decode(encode(s)), s);
});
test("backup recovery, stale revision, failed commit and malformed imports", () => {
  const data = new Map(),
    storage = {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => data.set(k, v),
    };
  const slot = readStore(storage, storage, now),
    s = slot.state;
  checkpoint(storage, slot, s);
  const stale = { ...slot };
  click(s);
  checkpoint(storage, slot, s);
  assert.throws(() => checkpoint(storage, stale, s));
  const ok = storage.getItem(PRIMARY);
  assert.throws(() =>
    checkpoint(
      {
        ...storage,
        setItem() {
          throw Error("quota");
        },
      },
      slot,
      s,
    ),
  );
  assert.equal(storage.getItem(PRIMARY), ok);
  data.set(PRIMARY, "oops");
  assert.equal(readStore(storage, storage, now).recovered, true);
  data.set(BACKUP, "oops");
  assert.throws(() => readStore(storage, storage, now));
  for (const mutate of [
    (s) => s.schemaVersion++,
    (s) => (s.owned.auto = 1.5),
    (s) => (s.cp = "1"),
    (s) => (s.run.manual = "NaN"),
    (s) => s.skins.push("classic"),
    (s) => (s.settings.music = 1),
    (s) => (s.equipped = "frost"),
    (s) => (s.balance = "0".repeat(10007)),
    (s) => (s.rewards.cash = "-1"),
  ]) {
    const v = JSON.parse(ok);
    mutate(v);
    assert.throws(() => imported(JSON.stringify(v), now));
  }
});
test("all achievement thresholds, timestamps, collector and season policy", () => {
  const s = fresh(now);
  click(s);
  milestones(s, now);
  assert.deepEqual(Object.keys(s.medals), ["first"]);
  click(s, 98);
  milestones(s, now + 1);
  assert.ok(!s.medals.start);
  click(s);
  milestones(s, now + 2);
  assert.equal(s.medals.start, now + 2);
  credit(s, "event", 9999999999999n * UNIT);
  buy(s, tiers[8], 1);
  for (const k of skins.slice(1, 9)) skin(s, k, now);
  const fall = skins.at(-1),
    winter = skins.at(-4);
  assert.throws(() => skin(s, winter, now));
  skin(s, fall, now);
  milestones(s, now + 3);
  assert.ok(s.medals.seasonal && s.medals.collector);
  const old = rates(s);
  skin(s, fall, Date.UTC(2024, 0));
  assert.deepEqual(rates(s), old);
  click(s, 9900);
  for (let i = 0; i < 25; i++) {
    s.delay = 0;
    advance(s, 0, now, () => (i === 0 ? 0.9999 : 0));
    collect(s, s.pending.id, now);
    advance(s, 30000, now + 30000);
  }
  for (let i = 0; i < 10; i++) {
    credit(s, "event", 1000000000000n * UNIT);
    prestige(s);
  }
  milestones(s, now + 40000);
  assert.deepEqual(
    Object.keys(s.medals).sort(),
    medals.map((m) => m.id).sort(),
  );
  assert.equal(s.medals.first, now);
  assert.deepEqual(decode(encode(s)).medals, s.medals);
});
test("offline perk, missed deadlines, immutable spawn window and no offline schedule advance", () => {
  const s = fresh(now);
  click(s, 15);
  buy(s, tiers[0], 1);
  s.perks = ["better", "extend", "overnight"];
  s.settings.longWindow = true;
  s.delay = 1;
  advance(s, 1, now, () => 0);
  assert.equal(s.pending.end, now + 30000);
  const id = s.pending.id;
  s.settings.longWindow = false;
  resume(s, now + 29999);
  assert.equal(s.pending.id, id);
  assert.throws(() => collect(s, id, now + 30000));
  resume(s, now + 30000);
  assert.equal(s.run.missed, 1n);
  assert.equal(s.run.offline, 18000000n);
  assert.equal(s.delay, null);
  advance(s, 0, now + 30000, () => 0);
  assert.equal(s.delay, 108000);
  resume(s, now + 60000);
  assert.equal(s.delay, 108000);
});
test("subunit carry is independent of frame rate", () => {
  const a = fresh(now);
  click(a, 15);
  buy(a, tiers[0], 1);
  a.perks = ["reliable"];
  a.upgrades = ["compound"];
  const b = structuredClone(a);
  for (let i = 1; i <= 1000; i++) advance(a, 1, now + i);
  advance(b, 1000, now + 1000);
  assert.equal(a.balance, b.balance);
  assert.equal(a.remainder, b.remainder);
});
