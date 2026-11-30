export const UNIT = 1000000n;
export const CAP = 10000;
export const LIMIT = 10n ** 10006n; // exclusive, in microdollars
export const tiers = [
  ["auto", "Auto Clicker", 15, 1],
  ["fast", "Fast Auto Clicker", 100, 3],
  ["super", "Super Auto Clicker", 250, 5],
  ["side", "Side Hustle", 1100, 12],
  ["vending", "Vending Machine", 12000, 55],
  ["business", "Small Business", 130000, 300],
  ["rental", "Rental Property", 1400000, 1600],
  ["stock", "Stock Portfolio", 20000000, 10000],
  ["firm", "Investment Firm", 330000000, 65000],
  ["bank", "Commercial Bank", 5100000000, 450000],
  ["global", "Global Corporation", 75000000000, 3200000],
  ["empire", "Financial Empire", 1000000000000, 25000000],
].map(([id, name, price, yieldRate]) => ({
  id,
  name,
  price: BigInt(price),
  yield: BigInt(yieldRate),
}));

export const upgrades = [
  [
    "reinforced",
    "Reinforced Coin",
    100,
    "Double click income",
    "100 run clicks",
    (s) => s.run.clicks >= 100n,
  ],
  [
    "shift",
    "Double Shift",
    350,
    "Double Auto Clicker output",
    "10 Auto Clickers",
    (s) => s.owned.auto >= 10,
    "auto",
  ],
  [
    "turbo",
    "Turbo Automation",
    4500,
    "Double Fast Auto Clicker output",
    "25 Fast Auto Clickers",
    (s) => s.owned.fast >= 25,
    "fast",
  ],
  [
    "industrial",
    "Industrial Automation",
    9000,
    "Double Super Auto Clicker output",
    "25 Super Auto Clickers",
    (s) => s.owned.super >= 25,
    "super",
  ],
  [
    "smart",
    "Smart Investments",
    30000000,
    "Double Rental Property output",
    "10 Rental Properties",
    (s) => s.owned.rental >= 10,
    "rental",
  ],
  [
    "compound",
    "Compounding Interest",
    200000,
    "Increase all passive income by 10%",
    "$1M earned this run",
    (s) => s.run.earned >= 1000000n * UNIT,
  ],
  [
    "investor",
    "Active Investor",
    2000000,
    "Add 1% of unboosted MPS to each base click",
    "$10M earned this run",
    (s) => s.run.earned >= 10000000n * UNIT,
  ],
].map(([id, name, price, effect, hint, unlock, tier]) => ({
  id,
  name,
  price: BigInt(price),
  effect,
  hint,
  unlock,
  tier,
}));

export const perks = [
  ["head", "Head Start", 1, "Begin future runs with $50"],
  ["hands", "Golden Hands", 1, "+10% click income"],
  ["reliable", "Reliable Income", 2, "+10% passive income"],
  ["better", "Better Opportunities", 3, "10% shorter opportunity delay"],
  ["extend", "Extended Window", 3, "3 extra seconds to collect"],
  ["overnight", "Overnight Investor", 5, "60% offline efficiency"],
].map(([id, name, cp, effect]) => ({ id, name, cp: BigInt(cp), effect }));

export const skins = [
  ["classic", "Classic", 0, "#e1ae48"],
  ["copper", "Copper", 1000, "#bc7954"],
  ["silver", "Silver", 10000, "#c1cbd9"],
  ["gold", "Gold", 250000, "#ffd34d"],
  ["platinum", "Platinum", 10000000, "#c4e6ed"],
  ["emerald", "Emerald", 100000000, "#4ed2a4"],
  ["diamond", "Diamond", 1000000000, "#82c7ff"],
  ["obsidian", "Obsidian", 100000000000, "#807b93"],
  ["cosmic", "Cosmic", 1000000000000, "#b389ea"],
  ["midas", "Midas", null, "#f3a322"],
  ["prestige", "Prestige", null, "#fca6c8"],
  ["frost", "Winter Frost", 5000, "#98e6ef"],
  ["bloom", "Spring Bloom", 5000, "#efa0bf"],
  ["sun", "Summer Sun", 5000, "#ffb164"],
  ["harvest", "Autumn Harvest", 5000, "#d58d5b"],
].map(([id, name, price, color], i) => ({
  id,
  name,
  price: price === null ? null : BigInt(price),
  color,
  season: i >= 11 ? i - 11 : null,
  entitlement: "earned",
}));
export const season = (now) =>
  Math.floor(((new Date(now).getUTCMonth() + 1) % 12) / 3);
export const rewards = [
  ["cash", "Cash Injection", 5000, 0, 1, 1, 60, 25],
  ["boom", "Market Boom", 3000, 30, 3, 1],
  ["frenzy", "Clicking Frenzy", 1500, 15, 1, 10],
  ["bull", "Bull Run", 400, 30, 5, 5],
  ["jackpot", "Golden Jackpot", 90, 0, 1, 1, 600, 250],
  ["midas", "The Midas Touch", 10, 15, 1, 200],
].map(
  ([id, name, weight, seconds, passive, click, cashSeconds = 0, min = 0]) => ({
    id,
    name,
    weight,
    seconds,
    passive: BigInt(passive),
    click: BigInt(click),
    cashSeconds: BigInt(cashSeconds),
    min: BigInt(min),
  }),
);
export function sample(draw) {
  for (const reward of rewards) {
    if (draw < reward.weight) return reward;
    draw -= reward.weight;
  }
  throw Error("Reward draw out of range");
}
export const medals = [
  ["first", "The First Dollar", "Generate $1", (s) => s.life.earned >= UNIT],
  ["start", "Getting Started", "Make 100 clicks", (s) => s.life.clicks >= 100n],
  [
    "automation",
    "Automation Begins",
    "Buy an income generator",
    (s) => s.life.bought > 0n,
  ],
  [
    "goldhands",
    "Hands of Gold",
    "Make 10,000 clicks",
    (s) => s.life.clicks >= 10000n,
  ],
  [
    "thousand",
    "First Thousand",
    "Generate $1,000",
    (s) => s.life.earned >= 1000n * UNIT,
  ],
  [
    "million",
    "Millionaire",
    "Generate $1M",
    (s) => s.life.earned >= 1000000n * UNIT,
  ],
  [
    "billion",
    "Billionaire",
    "Generate $1B",
    (s) => s.life.earned >= 1000000000n * UNIT,
  ],
  [
    "passive",
    "Passive Master",
    "Reach $1,000 unboosted MPS",
    (s) => s.life.topMPS >= 1000n * UNIT,
  ],
  [
    "opportunity",
    "Opportunist",
    "Collect 25 opportunities",
    (s) => s.life.collected >= 25n,
  ],
  [
    "midas",
    "The Midas Touch",
    "Discover the rarest opportunity",
    (s) => s.rewards.midas > 0n,
  ],
  [
    "again",
    "A New Beginning",
    "Prestige for the first time",
    (s) => s.resets >= 1n,
  ],
  [
    "serial",
    "Serial Entrepreneur",
    "Prestige 10 times",
    (s) => s.resets >= 10n,
  ],
  ["collector", "Collector", "Own 10 coin skins", (s) => s.skins.length >= 10],
  [
    "complete",
    "Completionist",
    "Earn every other standard achievement",
    (s) => medals.slice(0, 13).every((m) => Object.hasOwn(s.medals, m.id)),
  ],
  [
    "seasonal",
    "Seasonal Collector",
    "Acquire a seasonal coin",
    (s) => skins.some((k) => k.season !== null && s.skins.includes(k.id)),
  ],
].map(([id, name, hint, test]) => ({ id, name, hint, test }));
export const defaults = {
  mute: false,
  music: false,
  sfx: true,
  masterVolume: 65,
  musicVolume: 30,
  sfxVolume: 65,
  motion: false,
  particles: true,
  format: "compact",
  achievementAlerts: true,
  eventAlerts: true,
  hints: true,
  longWindow: false,
  stationary: false,
};
