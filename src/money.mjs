import Decimal from "../vendor/decimal.mjs";
import { CAP, UNIT } from "./catalog.mjs";
export const D = Decimal.clone({ precision: 80, rounding: Decimal.ROUND_DOWN });
export function exact(v) {
  const cents = (v % UNIT).toString().padStart(6, "0").replace(/0+$/, "");
  return (v / UNIT).toString() + (cents ? "." + cents : "");
}
export function format(value, mode = "compact") {
  const dollars = new D(value.toString()).div("1000000");
  if (
    mode === "scientific" ||
    dollars.e >= 36 ||
    (mode === "full" && dollars.e >= 60)
  )
    return dollars.toExponential(2);
  if (mode === "compact" && dollars.e >= 3) {
    const group = Math.floor(dollars.e / 3);
    return (
      dollars
        .div(new D(10).pow(group * 3))
        .toDecimalPlaces(2)
        .toString() +
      ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc"][group]
    );
  }
  const [whole, frac] = dollars
    .toFixed(
      dollars.e < 0 && value !== 0n
        ? Math.min(6, dollars.dp())
        : Math.min(2, dollars.dp()),
    )
    .split(".");
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (frac ? "." + frac : "");
}
// Bound each rational term between two fixed-point integers. Use an exact
// rational ceiling if the bounds ever straddle a dollar boundary.
const scale = 10n ** 660n;
const caches = new Map();
export function prefix(tier, n) {
  if (!Number.isInteger(n) || n < 0 || n > CAP)
    throw Error("Invalid ownership");
  if (!caches.has(tier.id))
    caches.set(tier.id, {
      lo: tier.price * scale,
      hi: tier.price * scale,
      sums: [0n],
    });
  const c = caches.get(tier.id);
  while (c.sums.length <= n) {
    const i = c.sums.length - 1;
    let cost = (c.lo + scale - 1n) / scale;
    if (cost !== (c.hi + scale - 1n) / scale) {
      const den = 20n ** BigInt(i);
      cost = (tier.price * 23n ** BigInt(i) + den - 1n) / den;
    }
    c.sums.push(c.sums[i] + cost);
    c.lo = (c.lo * 23n) / 20n;
    c.hi = (c.hi * 23n + 19n) / 20n;
  }
  return c.sums[n];
}
export function quote(s, t, q) {
  const n = s.owned[t.id],
    room = CAP - n;
  const cost = (count) => (prefix(t, n + count) - prefix(t, n)) * UNIT;
  if (q === "MAX") {
    let low = 0,
      high = 1;
    while (high < room && cost(high) <= s.balance) {
      low = high;
      high *= 2;
    }
    high = Math.min(high, room);
    while (low < high) {
      const mid = Math.ceil((low + high) / 2);
      if (cost(mid) <= s.balance) low = mid;
      else high = mid - 1;
    }
    q = low;
  } else if (![1, 10, 100].includes(q)) throw Error("Invalid quantity");
  if (q > room || !q) return { q: 0, cost: 0n, ok: false };
  const price = cost(q);
  return { q, cost: price, ok: s.balance >= price };
}
export function entitlement(earned) {
  const n = earned / (1000000n * UNIT);
  if (n < 2n) return n;
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
  for (;;) {
    const next = (x + n / x) / 2n;
    if (next >= x) return x;
    x = next;
  }
}
