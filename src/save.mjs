import {
  UNIT,
  CAP,
  LIMIT,
  tiers,
  upgrades,
  perks,
  medals,
  skins,
  rewards,
  defaults,
} from "./catalog.mjs";
import { fresh, statKeys, milestones, credit, both, rates } from "./engine.mjs";
import { D, entitlement } from "./money.mjs";
export const PRIMARY = "moneyClicker.v1",
  BACKUP = PRIMARY + ".backup",
  LEGACY = "moneyClickerSave";
export const encode = (s) =>
  JSON.stringify(s, (_, v) => (typeof v === "bigint" ? v.toString() : v));
export const MAX_BYTES = 2 * 1024 * 1024;
const legacyNames = [
  "first_click",
  "first_dollar",
  "millionaire",
  "CEO",
  "footballer_cr7",
  "taylor_swift",
  "Jensen_huang",
  "Daddy_Bezoz",
  "Musk",
];
function check(ok, label) {
  if (!ok) throw Error("Invalid save · " + label);
}
const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const keys = (obj, list) =>
  record(obj) &&
  Object.keys(obj).length === list.length &&
  list.every((k) => Object.hasOwn(obj, k));
const bounded = (v, max) => Number.isSafeInteger(v) && v >= 0 && v <= max;
const time = (v) => bounded(v, 8640000000000000);
const identifier = (v) =>
  typeof v === "string" && /^[a-zA-Z0-9-]{1,64}$/.test(v);
function unique(a, ids) {
  return (
    Array.isArray(a) &&
    a.length <= ids.length &&
    new Set(a).size === a.length &&
    a.every((k) => ids.includes(k))
  );
}
function big(v, key, max = LIMIT) {
  check(
    typeof v === "string" && v.length <= 10006 && /^(0|[1-9]\d*)$/.test(v),
    key,
  );
  const x = BigInt(v);
  check(x < max, key);
  return x;
}
function migrate(v, now, importing) {
  const counts = [
    "buyCount",
    "fastClickerCount",
    "printerCount",
    "grannyCount",
    "farmCount",
  ];
  const required = ["money", "cps", "clickPower", ...counts];
  check(
    required.every((k) => Object.hasOwn(v, k)),
    "unrecognised legacy format",
  );
  check(
    !Object.keys(v).some((k) => /prestige|shard|credit|perk/i.test(k)),
    "legacy credit requires recovery",
  );
  const decimal = (k) => {
    check(Number.isFinite(v[k]) && v[k] >= 0, k);
    return new D(String(v[k]));
  };
  const micros = (d) => BigInt(d.times("1000000").floor().toFixed(0));
  const allowed = [
    ...required,
    "cps_display",
    "dps_display",
    "totalClicks",
    "savedAt",
    "settings",
    "achievements",
    "clickerupgradeCost",
    "fastClickerUpgradeCost",
    "printerUpgradeCost",
    "grannyUpgradeCost",
    "farmUpgradeCost",
  ];
  check(
    Object.keys(v).every((k) => allowed.includes(k)),
    "unrecognised legacy fields",
  );
  const s = fresh(now);
  s.balance = micros(decimal("money"));
  both(s, "opening", s.balance);
  s.run.high = s.life.high = s.balance;
  counts.forEach((k, i) => {
    check(bounded(v[k], CAP), k);
    s.owned[tiers[i].id] = v[k];
    both(s, "bought", BigInt(v[k]));
  });
  if (Object.hasOwn(v, "totalClicks")) {
    check(bounded(v.totalClicks, Number.MAX_SAFE_INTEGER), "click count");
    both(s, "clicks", BigInt(v.totalClicks));
  }
  const power = decimal("clickPower"),
    passive = decimal("cps").times(power);
  // Legacy saves without totalClicks cannot reconstruct historical clicks.
  // Only measured counts enter the new ledger; the original is retained.
  // Preserve purchased click benefits without carrying a transient x2 event.
  s.legacyClick = BigInt(v.buyCount + 3 * v.fastClickerCount) * 10000n;
  const old = micros(passive),
    next = rates(s).base / UNIT;
  s.legacyPassive = old > next ? old - next : 0n;
  if (Object.hasOwn(v, "savedAt")) {
    check(time(v.savedAt), "legacy checkpoint");
    if (!importing) {
      const ms = Math.min(43200000, Math.max(0, now - v.savedAt));
      credit(s, "offline", micros(passive.times(ms).div(1000)));
      both(s, "offlineMs", BigInt(ms));
    }
  }
  if (v.achievements !== undefined) {
    check(record(v.achievements), "legacy achievements");
    for (const [k, val] of Object.entries(v.achievements)) {
      check(
        legacyNames.includes(k) && typeof val === "boolean",
        "legacy achievement",
      );
      if (val) s.legacyMedals.push(k);
    }
  }
  if (v.settings !== undefined) {
    check(record(v.settings), "legacy settings");
    for (const [oldKey, newKey] of [
      ["sound", "sfx"],
      ["particles", "particles"],
      ["reducedMotion", "motion"],
    ]) {
      if (Object.hasOwn(v.settings, oldKey)) {
        check(typeof v.settings[oldKey] === "boolean", oldKey);
        s.settings[newKey] = v.settings[oldKey];
      }
    }
    if (v.settings.compactNumbers === false) s.settings.format = "full";
  }
  milestones(s, now);
  return s;
}
export function decode(raw, now = Date.now(), importing = false) {
  check(
    typeof raw === "string" &&
      raw.length <= MAX_BYTES &&
      new Blob([raw]).size <= MAX_BYTES,
    "file size",
  );
  let s = JSON.parse(raw);
  check(record(s), "root");
  if (s.schemaVersion === undefined)
    s = JSON.parse(encode(migrate(s, now, importing)));
  check(s.schemaVersion === 1 && s.balanceVersion === 1, "unsupported version");
  check(keys(s, Object.keys(fresh(now))), "snapshot fields");
  check(
    identifier(s.saveId) && bounded(s.revision, Number.MAX_SAFE_INTEGER),
    "identity/revision",
  );
  check(time(s.stamp) && time(s.first) && s.first <= s.stamp, "timestamps");
  check(s.absence === null || identifier(s.absence), "absence");
  for (const k of [
    "balance",
    "remainder",
    "legacyClick",
    "legacyPassive",
    "resets",
    "awarded",
    "cp",
    "spentCP",
  ])
    s[k] = big(s[k], k);
  check(s.remainder < UNIT * 10000n, "fraction");
  for (const p of [s.run, s.life]) {
    check(keys(p, statKeys), "statistics fields");
    for (const k of statKeys) p[k] = big(p[k], k);
    check(
      p.activeMs <= BigInt(Number.MAX_SAFE_INTEGER) &&
        p.offlineMs <= BigInt(Number.MAX_SAFE_INTEGER),
      "elapsed time",
    );
    check(
      p.earned === p.manual + p.passive + p.offline + p.event,
      "source reconciliation",
    );
    check(
      p.high >= s.balance && p.peakMPS >= p.topMPS && p.peakMPC >= p.topMPC,
      "peaks",
    );
  }
  check(
    statKeys.every((k) => s.life[k] >= s.run[k]),
    "lifetime totals",
  );
  check(s.balance === s.run.opening + s.run.earned - s.run.spent, "run ledger");
  check(
    keys(
      s.owned,
      tiers.map((t) => t.id),
    ) && Object.values(s.owned).every((n) => bounded(n, CAP)),
    "ownership",
  );
  check(
    s.run.bought === BigInt(Object.values(s.owned).reduce((a, b) => a + b, 0)),
    "asset totals",
  );
  for (const [k, list] of [
    ["upgrades", upgrades],
    ["perks", perks],
    ["skins", skins],
  ])
    check(
      unique(
        s[k],
        list.map((x) => x.id),
      ),
      k,
    );
  check(
    s.run.upgrades === BigInt(s.upgrades.length) &&
      s.skins.includes("classic") &&
      s.skins.includes(s.equipped),
    "equipment/upgrades",
  );
  check(
    s.spentCP ===
      perks
        .filter((p) => s.perks.includes(p.id))
        .reduce((a, p) => a + p.cp, 0n) &&
      s.cp + s.spentCP === s.awarded &&
      s.resets <= s.awarded &&
      s.awarded <= entitlement(s.life.earned),
    "credit ledger",
  );
  check(
    unique(s.legacyMedals, legacyNames) &&
      record(s.medals) &&
      Object.keys(s.medals).every(
        (k) => medals.some((m) => m.id === k) && time(s.medals[k]),
      ),
    "achievements",
  );
  check(keys(s.settings, Object.keys(defaults)), "settings");
  for (const [k, v] of Object.entries(defaults)) {
    const x = s.settings[k];
    check(
      typeof v === "boolean"
        ? typeof x === "boolean"
        : typeof v === "number"
          ? bounded(x, 100)
          : ["compact", "full", "scientific"].includes(x),
      k,
    );
  }
  check(
    keys(
      s.rewards,
      rewards.map((r) => r.id),
    ),
    "reward counters",
  );
  for (const k in s.rewards) s.rewards[k] = big(s.rewards[k], k);
  check(
    Object.values(s.rewards).reduce((a, b) => a + b, 0n) === s.life.collected,
    "collections",
  );
  check(
    !(s.pending && s.buff) &&
      (s.delay === null || bounded(s.delay, 300000)) &&
      (!(s.pending || s.buff) || s.delay === null),
    "event schedule",
  );
  for (const [e, pending] of [
    [s.pending, true],
    [s.buff, false],
  ]) {
    if (e === null) continue;
    check(
      keys(e, pending ? ["reward", "end", "id"] : ["reward", "end"]) &&
        time(e.end) &&
        e.end <= s.stamp + 30000 &&
        rewards.some((r) => r.id === e.reward && (pending || r.seconds)) &&
        (!pending || identifier(e.id)),
      "event payload",
    );
  }
  for (const p of [s.life, s.run])
    check(
      p.spawned === p.missed + p.collected + (s.pending ? 1n : 0n),
      "event totals",
    );
  check(
    Object.values(rates(s)).every((n) => n < LIMIT * UNIT),
    "rate ceiling",
  );
  return s;
}
export function imported(raw, now) {
  const s = decode(raw, now, true);
  if (s.pending) both(s, "missed", 1n);
  s.pending = s.buff = s.delay = s.absence = null;
  s.stamp = now;
  s.first = Math.min(now, s.first);
  return s;
}
// Exclusive Web Lock serializes all reads/checkpoints. A single setItem is
// atomic; backup is always the previous validated primary, never corrupt input.
export function readStore(storage, session, now) {
  const primary = storage.getItem(PRIMARY),
    backup = storage.getItem(BACKUP);
  for (const [raw, recovered] of [
    [primary, false],
    [backup, true],
  ]) {
    if (raw === null) continue;
    try {
      return {
        state: decode(raw, now),
        expected: primary,
        valid: raw,
        recovered,
      };
    } catch {}
  }
  if (primary !== null || backup !== null)
    throw Error(
      "Both save copies require recovery. Import a save or confirm a new game.",
    );
  const legacy = storage.getItem(LEGACY) ?? session.getItem(LEGACY);
  return {
    state: legacy === null ? fresh(now) : decode(legacy, now),
    expected: null,
    valid: null,
    migrated: legacy !== null,
    original: legacy ?? undefined,
  };
}
export function checkpoint(storage, slot, s) {
  if (storage.getItem(PRIMARY) !== slot.expected)
    throw Error("Save changed in another tab. Reload to continue.");
  const revision = s.revision + 1;
  const raw = encode({ ...s, revision });
  decode(raw);
  if (slot.valid !== null) storage.setItem(BACKUP, slot.valid);
  storage.setItem(PRIMARY, raw);
  s.revision = revision;
  slot.expected = slot.valid = raw;
}
