# Money Clicker — Game Design & Development Plan

**Website:** https://moneyclicker.io/  
**Genre:** Incremental / idle clicker  
**Inspiration:** [Cookie Clicker](https://orteil.dashnet.org/cookieclicker/)  
**Document status:** Launch specification — v1.1; numerical defaults are implementation requirements until deliberately revised after playtesting.
**Last updated:** 30 November 2026

> Start with a single coin. Build an income stream, grow a financial empire, and start over stronger than ever.

## 1. The Game

Money Clicker is a browser-based incremental game in which players generate virtual money by clicking a coin, investing their earnings in upgrades, and building increasingly powerful automated income streams. The long-term objective is to accumulate wealth, build in-game credit, unlock achievements and cosmetics, and prestige to unlock permanent progression.

The game should take inspiration from the progression methodology of Cookie Clicker while establishing its own identity around money, investment, financial growth and collecting. It should not copy another game's artwork, audio, interface or exact balancing.

All money, credit, investments and rewards are fictional in-game mechanics with no real-world monetary value.

### 1.1 Design pillars

- **Simple to learn:** A new player should immediately understand that clicking the coin earns money.
- **Satisfying to play:** Every click, purchase and milestone should provide clear feedback.
- **Meaningful progression:** Players should regularly encounter a new goal, purchase or unlock.
- **Active and idle play:** Active players can earn additional rewards, but passive players can make meaningful progress too.
- **Long-term depth:** Prestige, achievements, collections and specialisation keep progression interesting after the initial upgrades.
- **Respect the player:** Returning should feel rewarding, not mandatory. Avoid punitive daily streaks, forced advertising and progress loss for taking a break.

### 1.2 Target launch scope

All items below are required for the initial full release, not optional stretch goals.

- [ ] 12 business tiers (repeatable income generators), with manual and passive upgrades and bulk buying.
- [ ] Permanent achievements and measurable milestone triggers.
- [ ] Prestige, Credit Points (CP) and capped permanent perks.
- [ ] Dedicated statistics page with run, lifetime and session values.
- [ ] Golden Opportunities and random bonuses, including the rare ×200 click power-up.
- [ ] Settings, sound controls and reduced-motion accessibility.
- [ ] Passive offline earnings for up to 24 hours per uninterrupted absence.
- [ ] Versioned autosaves, recovery, save export and import.
- [ ] Permanent, cosmetic-only coin skins and a collection screen.
- [ ] Seasonal content limited to cosmetics and achievement rewards; no temporary economy bonuses or seasonal progression resets.

Accounts, paid cosmetics, competitive leaderboards and cloud sync are outside launch scope. Do not mark the release complete until every required feature passes Section 18 and the balance gate in Section 17.

## 2. Core Gameplay Loop

1. Click the main coin to generate money.
2. Spend money on manual-click improvements or income-generating assets.
3. Generate additional money automatically through passive income.
4. Discover new upgrades, rare opportunities, achievements and coin skins.
5. Reinvest earnings and reach increasingly significant milestones.
6. Prestige when permanent benefits make a fresh run worthwhile.
7. Repeat with new strategies, faster progression and new unlocks.

There should always be at least one visible short-term objective and one longer-term aspiration. Avoid revealing the entire late game to a new player at once.

## 3. Economy and Progression Requirements

### 3.1 Economy terminology

| Metric | Purpose |
| --- | --- |
| Money | Spendable balance used for upgrades and cosmetics |
| Money per click (MPC) | Amount earned from one valid manual click |
| Money per second (MPS) | Passive income generated each second |
| Run earnings | Total money generated during the current prestige run, regardless of spending |
| Lifetime earnings | Total money generated across every run |
| Credit Points (CP) | Permanent currency earned through prestige and spent on lasting perks |
| Net worth (optional) | A later statistic representing money and assets; not used for prestige calculations |

Credit Points are an initial proposal for the requested credit-building mechanic, not a real-world credit score. An additional reputation or credit-rating system may be considered later if it adds meaningful gameplay rather than unnecessary complexity.

### 3.2 Starting rules

- Starting balance: $0.
- Starting MPC: $1.
- Starting MPS: $0.
- First purchase target: approximately 10–30 seconds of ordinary active play.
- Use fictional dollars ($) as the launch presentation currency; this is not real money.
- Keep full internal numerical precision and round only when formatting values for display.
- Support abbreviated amounts (K, M, B, T, Qa, etc.) and scientific notation for very large numbers.
- Use the large-number representation specified in Section 3.4 from the first implementation, including in saves; never use native JavaScript Number for monetary arithmetic.

### 3.3 Progression stages

| Stage | Player experience | Example unlocks |
| --- | --- | --- |
| Starting out | Active clicking and first purchases | Auto Clicker, first achievement |
| Building income | Passive income becomes meaningful | Fast Auto Clicker, manual upgrades, first random event |
| Entrepreneur | Multiple income sources and upgrade choices | Small Business, first earned skins |
| Investor | Larger income chains and synergistic upgrades | Property, Stock Portfolio, credit/prestige preview |
| Financial empire | High-value purchases and collection goals | Banks, global assets, rare skins |
| Beyond wealth | Repeated prestige and long-term optimisation | Permanent perks, advanced achievements and future systems |

Unlock thresholds should normally use cumulative run earnings or asset ownership, rather than current balance, so spending money does not hide previously unlocked content.

### 3.4 Numerical limits and progression invariants

- The first prestige unlocks at exactly $1,000,000 of generated run earnings (not balance, purchases, net worth or starting cash). See Section 7 for entitlement and later resets.
- Achievement rewards are cosmetic at launch. They contribute a ×1 multiplier and therefore do not stack with prestige or other economic bonuses. Any future economic achievement reward requires an explicit balance revision.
- Use a tested arbitrary-precision decimal implementation for currency, rates, entitlement and bulk price arithmetic. Choose a library during the existing-code audit; configure at least 50 significant digits for rate calculations. Compute whole-dollar purchase prices and ledger debits exactly using integer/rational arithmetic (for example BigInt); do not approximate a price using rounded display values.
- Use exact nonnegative fixed-point monetary ledger values (minimum unit $0.000001), with integer arithmetic for balances, counters and credit. Carry sub-unit accrual remainders between simulation checkpoints; never round each animation frame. Serialize large numbers as canonical decimal strings, not JSON numbers or native BigInt objects.
- Bound each generator to 10,000 owned units and each permanent perk to one level. MAX means the maximum affordable quantity within the ownership limit. Use an explicit supported monetary ceiling of 10^10,000 dollars (exclusive), including derived rates, counters and entitlement where applicable; reject out-of-range imports and preflight operations. If an operation would exceed the ceiling, stop the affected economic transaction without partially committing it, preserve the valid save, and show a clear limit message. Do not silently clamp or discard currency. Review this ceiling before extending the endgame.
- Use native numbers only for bounded quantities, timestamps and presentation calculations that are checked for finite safe values. Never convert large monetary values or CP to Number for comparison, pricing, square roots or persistence.
- Display abbreviations and scientific notation separately from the ledger. Test values around Number.MAX_SAFE_INTEGER, 10^308 and beyond, exact affordability at very large values, and malformed/nonfinite input.

## 4. Purchases, Assets and Upgrades

### 4.1 Repeatable income generators

These provide passive income and can be purchased multiple times. The following 12 tiers define the initial launch balancing configuration. Changes must be versioned and tested rather than made ad hoc.

| Asset | Base price | Base MPS per unit |
| --- | ---: | ---: |
| Auto Clicker | $15 | 1 |
| Fast Auto Clicker | $100 | 3 |
| Super Auto Clicker | $250 | 5 |
| Side Hustle | $1,100 | 12 |
| Vending Machine | $12,000 | 55 |
| Small Business | $130,000 | 300 |
| Rental Property | $1.4M | 1,600 |
| Stock Portfolio | $20M | 10,000 |
| Investment Firm | $330M | 65,000 |
| Commercial Bank | $5.1B | 450,000 |
| Global Corporation | $75B | 3,200,000 |
| Financial Empire | $1T | 25,000,000 |

Existing generators should be migrated rather than silently replaced. Preserve ownership and previously purchased benefits when possible.

### 4.2 Building cost and income escalation

For each tier, let `B` be its base price in Section 4.1, `Y` its base MPS, and `n` its current owned quantity. The launch escalation factor is exactly 1.15 (23/20).

- `nextCost(n) = ceil(B × (23/20)^n)`.
- `bulkCost(n, q) = sum(nextCost(n + i), i = 0 ... q - 1)`.
- `tierMPS(n) = n × Y × product(owned tier-specific upgrade multipliers)`.
- `MPSAdded(q) = tierMPS(n + q) - tierMPS(n)` before global multipliers.
- Across tiers, base costs and yields follow the explicit Section 4.1 catalogue; do not extrapolate additional tiers at launch. Within a tier, prices escalate exponentially and base income increases linearly. One-time upgrades apply additional multipliers only as specified.
- Use exact integer/rational ceilings for each unit's price (e.g. `ceilDiv(B × 23^n, 20^n)`). A geometric sum may estimate bulk affordability, but the committed charge must be the sum of individually rounded prices. Cache or increment exact price terms and bound search for MAX; do not use an unbounded loop or floating-point exponentiation for purchases.
- Support quantities 1, 10, 100 and MAX; fixed quantities are all-or-nothing. MAX purchases the greatest affordable quantity within the cap, or changes nothing if zero are affordable.
- Atomically validate unlock, quantity, ownership cap, total cost and balance before applying purchases. The preview and committed charge must use the same pricing logic.
- Reveal the first generator immediately; reveal later tiers when run earnings reach their base price. Keep revealed tiers visible for that run even after spending.
- Show price, quantity owned, MPS added and affordability. Do not deduct money or grant an asset when validation fails.
- Test early-, mid- and late-game payback periods, dominant strategies and progression walls before revising the launch configuration.

### 4.3 One-time upgrades

One-time upgrades should be separate from repeatable assets. Examples:

| Upgrade | Unlock condition | Effect |
| --- | --- | --- |
| Reinforced Coin | 100 manual clicks | Base MPC ×2 |
| Double Shift | Own 10 Auto Clickers | Auto Clicker output ×2 |
| Turbo Automation | Own 25 Fast Auto Clickers | Fast Auto Clicker output ×2 |
| Industrial Automation | Own 25 Super Auto Clickers | Super Auto Clicker output ×2 |
| Smart Investments | Own 10 Rental Properties | Rental Property output ×2 |
| Compounding Interest | Reach $1M run earnings | Global MPS ×1.10 |
| Active Investor | Reach $10M run earnings | Add 1% of unboosted MPS to base MPC |

Provide a mix of click upgrades, asset-specific upgrades, global upgrades and active/idle synergies. Avoid offering a single objectively best route throughout the entire game.

### 4.4 Calculation order

Define the calculation order centrally so the interface and economy engine agree:

- `baseMPS = sum(assetQuantity × assetBaseMPS × assetUpgradeMultipliers)`
- `unboostedMPS = baseMPS × permanentMPSMultiplier × runMPSMultiplier`
- `effectiveMPS = unboostedMPS × temporaryMPSMultiplier`
- `baseMPC = 1 + flatClickBonuses + clickSynergyFromUnboostedMPS`
- `effectiveMPC = baseMPC × clickUpgradeMultiplier × permanentClickMultiplier × temporaryClickMultiplier`

Multipliers within an explicitly multiplicative category multiply; additive percentage bonuses within a category are summed before conversion to a multiplier. A temporary passive-income buff does not indirectly multiply a click synergy based on unboosted MPS.

## 5. Random-Event System — Golden Opportunities

Random events should create exciting moments during active gameplay without making players stare at the screen continuously. The proposed system is called **Golden Opportunities**: a special coin or icon appears in a random accessible area of the game and can be collected for a temporary reward.

### 5.1 Frequency, lifecycle and visibility

- Eligibility begins once the player owns at least one income generator.
- Draw a uniform interval between 120 and 300 seconds of eligible visible play after eligibility begins or a previous opportunity is resolved. With Better Opportunities, the range is 108–270 seconds. Persist the remaining delay; never reroll it simply because a player reloads.
- Collection window: 12 real-time seconds; Extended Window adds 3 seconds. The accessibility setting doubles the resulting window to 24 or 30 seconds. Set the deadline at spawn and persist it; settings changes affect future spawns only.
- At most one pending opportunity and one active timed buff may exist concurrently. Suspend the spawn countdown while either exists; start the next interval once the current event or buff resolves. Instant cash rewards resolve immediately.
- The scheduler pauses when the tab is hidden, the game is closed or the tab is not the active save owner. A pending opportunity expires at its absolute deadline, even when hidden or closed; a timed buff also expires in real time. No spawn backlog or offline event replay.
- A pending opportunity may still be collected on return if its original deadline has not passed. A still-active buff may resume for its remaining time while visible, but never applies to offline earnings.
- Use one scheduler and a stable unique event ID. Collection must atomically consume that ID, award its persisted reward once, update statistics and checkpoint the save. Repeated clicks, key repeats, double taps and reloads must not grant a second reward.
- Sample the reward once per event from the configured pool at spawn and save it before showing the opportunity; never reroll it on reload or collection. A missed event increments missed count once, without a penalty.
- Use a focusable accessible button (mouse click, touch, Enter and Space); prevent duplicate pointer/keyboard activation for the same action. Provide a stationary alternative and avoid obstructing other controls.
- Prestige clears pending opportunities and buffs and resets the scheduler; if an unresolved opportunity is removed, record it as missed once to preserve event statistics.

### 5.2 Initial reward pool

The launch weights sum to 100%. Each event samples an independent reward; use integer weights over 10,000 outcomes (5,000 / 3,000 / 1,500 / 400 / 90 / 10). The reward is concealed until collection, so collection does not select its type.

| Reward | Probability | Effect |
| --- | ---: | --- |
| Cash Injection | 50% | Instant cash equal to 60 seconds of unboosted MPS, with a $25 minimum |
| Market Boom | 30% | ×3 MPS for 30 seconds |
| Clicking Frenzy | 15% | ×10 MPC for 15 seconds |
| Bull Run | 4% | ×5 MPS and ×5 MPC for 30 seconds |
| Golden Jackpot | 0.9% | Instant cash equal to 10 minutes of unboosted MPS, with a $250 minimum |
| The Midas Touch | 0.1% | ×200 MPC for 15 seconds |

- Make the Midas Touch visually distinctive and give it a dedicated achievement.
- At 0.1% (1 in 1,000), the expected frequency is one Midas Touch per 1,000 successful collections. The baseline mean scheduled delay alone is about 58 hours across 1,000 events; actual play time is longer when collection windows, buffs and missed opportunities are included. No pity timer or guaranteed drop at launch.
- Reward range: instant cash is 60–600 seconds of unboosted MPS with the minimums listed above; timed bonuses range from ×3 passive income to ×200 clicks for 15–30 seconds. No timed buffs stack with one another at launch. The Bull Run is a single buff affecting both metrics. Cash rewards never receive temporary multipliers. Permanent and run multipliers still apply normally.
- Use expiry timestamps, not only countdown state, to prevent reloads from extending power-ups. Timers continue in real time; temporary buffs do not apply to offline income.
- Display the active multiplier and remaining duration. Log reward type and collection count in statistics.
- Never tie random rewards to real-money purchases. If advertised odds are changed, keep the in-game explanation accurate.

## 6. Achievements

Achievements are permanent milestones that reward both ordinary progression and exceptional accomplishments. They should have a name, description, icon, unique ID, unlock condition and unlock timestamp.

| Achievement | Requirement |
| --- | --- |
| The First Dollar | Generate $1 |
| Getting Started | Make 100 manual clicks |
| Automation Begins | Purchase the first income generator |
| Hands of Gold | Make 10,000 manual clicks |
| First Thousand | Earn $1,000 across all runs |
| Millionaire | Earn $1M across all runs |
| Billionaire | Earn $1B across all runs |
| Passive Master | Reach 1,000 unboosted MPS |
| Opportunist | Collect 25 Golden Opportunities |
| The Midas Touch | Obtain the ×200 click power-up |
| A New Beginning | Prestige for the first time |
| Serial Entrepreneur | Prestige 10 times |
| Collector | Own 10 coin skins |
| Completionist | Unlock every standard achievement in the current achievement catalogue |

Additional categories: wealth, clicking, automation, investments, prestige, collection, secrets and special events.

- Show unlocked, locked and secret achievements with appropriate hints. Every trigger must be a deterministic predicate over validated game state. Evaluate lifetime milestones after both online and offline income, and evaluate purchase, event, skin and prestige milestones only after successful commits.
- Trigger a non-blocking notification and optional sound when unlocked.
- Show completion percentage and progress towards the next relevant milestones.
- Preserve achievements through prestige and game updates.
- Achievement conditions must be idempotent and only unlock once.
- Launch: cosmetic recognition only, including seasonal achievements. No achievement multiplier or collection bonus. Completionist counts standard achievements other than itself; seasonal and Founder-only achievements are excluded from the denominator.

## 7. Prestige and Permanent Progression

Prestige resets a player's current financial empire in exchange for permanent Credit Points (CP). The reset should be voluntary and clearly show what is lost, retained and gained.

### 7.1 Credit calculation

Launch requirement: first prestige available after exactly $1,000,000 of generated run earnings. Award credit using a cumulative lifetime formula:

- `totalCreditEntitlement = floor(sqrt(lifetimeEarnings / 1,000,000))`
- `creditToAward = max(0, totalCreditEntitlement - totalCreditEverAwarded)`
- Prestige is available when run earnings are at least $1M and creditToAward is greater than zero.

| Lifetime earnings | Total CP entitlement |
| ---: | ---: |
| $1M | 1 |
| $4M | 2 |
| $25M | 5 |
| $100M | 10 |
| $1B | 31 |
| $1T | 1,000 |

This cumulative approach prevents repeatedly claiming the same credit or exploiting resets. Track total awarded CP independently from unspent CP. Treat these thresholds as the launch configuration; review them using the balance gate in Section 17 before any revision. Compute entitlement with integer square root of the floored lifetime dollar amount divided by 1,000,000. CP is the sole prestige currency (also referred to as shards); do not create a second balance. Track spent CP and enforce `creditBalance + totalCreditSpent = totalCreditEverAwarded <= totalCreditEntitlement`.

### 7.2 Reset rules

| Reset | Retain |
| --- | --- |
| Current money | Lifetime earnings and statistics |
| Run earnings, run clicks and run time | Credit Points and purchased permanent perks |
| Owned income generators | Achievements and unlock timestamps |
| Run-specific upgrades and unlocks | Purchased skins and equipped skin |
| Active random events and temporary buffs | Settings, prestige count and permanent unlocks |

### 7.3 Permanent perks

| Perk | Initial CP cost | Effect |
| --- | ---: | --- |
| Head Start | 1 | Begin future runs with $50 |
| Golden Hands | 1 | Permanent +10% MPC |
| Reliable Income | 2 | Permanent +10% MPS |
| Better Opportunities | 3 | Reduce random spawn interval by 10% |
| Extended Window | 3 | Add 3 seconds to collection windows |
| Overnight Investor | 5 | Increase offline earnings efficiency from 50% to 60%; the 24-hour cap remains unchanged |

Each of the six perks has a maximum level of 1. Permanent click and passive income multipliers are each capped at ×1.10 (achievement multiplier ×1.00); event interval reduction is capped at 10%, permanent collection extension at 3 seconds, starting cash at $50 and offline efficiency at 60%. Unspent CP does not automatically increase a multiplier. Additional CP remains spendable only on future approved content; do not silently burn it. Starting money granted by Head Start does not count towards generated run or lifetime earnings. Apply newly purchased perks immediately when relevant, otherwise from the next reset. Permanent perks should be meaningful without making all subsequent runs trivial. Prestige must be an atomic, confirmed transaction: settle elapsed income, recompute eligibility and award, validate the revision, update credit and counters, reset run state, apply Head Start without counting it as earnings, then checkpoint. Cancel or failed validation changes nothing. A repeated action cannot claim credit again; retain the previous valid save if a commit fails.

## 8. Skin Policy — Coin Skins and Collectibles

Coin skins provide a visible indication of dedication and progress. They can be unlocked and purchased using in-game money or through specific achievements and prestige milestones.

| Skin | Suggested requirement or price |
| --- | --- |
| Classic Coin | Default |
| Copper Coin | $1,000 |
| Silver Coin | $10,000 |
| Gold Coin | $250,000 |
| Platinum Coin | $10M |
| Emerald Coin | $100M |
| Diamond Coin | $1B |
| Obsidian Coin | $100B |
| Cosmic Coin | $1T |
| Midas Coin | Obtain the Midas Touch achievement |
| Prestige Coin | Prestige 5 times |
| Founder Coin | Optional verified early-player reward if technically feasible |

- Provide a dedicated collection screen with previews, ownership status and unlock requirements.
- Purchased skins are permanent and can be equipped or changed at any time.
- Skins are cosmetic only: they do not alter income or hitbox size.
- Preview a skin before spending, and confirm unusually expensive purchases.
- Display rarity tiers (Common, Uncommon, Rare, Epic, Legendary, Mythic) only when meaningful to the collection.
- Keep permanent earned skins in a separate cosmetics state namespace from run progression. A skin purchase uses the same atomic ledger transaction as other purchases; ownership is a unique set of catalogue IDs. Prestige must never clear ownership or equipment. Export/import retains cosmetics with the rest of the validated save.
- Distinguish earned skins (in-game money, achievements, prestige) from any future premium cosmetics using catalogue metadata and a separate entitlement field. Premium means real-money cosmetics only; no paid cosmetics or payment flow at launch. If introduced later, real-money entitlements must be server-verified, not trusted from a local import. Earned and premium skins have identical economic effects (none).
- At least ten non-Founder, non-seasonal skins must be obtainable at launch, so the Collector achievement is achievable without limited-time or paid items.
- Seasonal policy: cosmetic-only plus permanent achievement rewards. Rotate featured seasonal skins on a published schedule; previously acquired items remain owned and equipable forever (unless the player explicitly deletes their save). Unowned seasonal skins may return in future rotations; no guaranteed exclusivity or paid scarcity. Seasonal content cannot modify income, CP, event odds, offline rewards or prestige rules. No seasonal resets or separate seasonal economy at launch.
- Later cosmetic additions could include coin trails, click effects, backgrounds and interface themes; they must preserve hitboxes and respect reduced motion.

## 9. Player Statistics

A dedicated statistics page should distinguish current-run statistics from lifetime totals wherever applicable. It should be accessible from the main interface and require no account for local play.

Track at minimum:

- Current balance, total generated money, money spent and highest balance.
- Manual clicks, money earned through clicks and money earned passively.
- Current MPC/MPS and highest sustained or unboosted values; track temporary peaks separately.
- Active play time, current-run play time, first played date and last played date.
- Generators purchased, current generators owned and one-time upgrades unlocked/purchased.
- Achievements unlocked, total available and completion percentage.
- Skins owned, skins available and currently equipped skin.
- Random events spawned, collected and missed; count of each reward type.
- Offline money earned, prestige count, CP earned, spent and available.
- Fastest eligible prestige and highest earnings in a completed run (later addition).

Define active play time as elapsed visible time in the authoritative game tab, not total time since account creation. Track session counters from each page load (reset on reload), run counters from the last prestige and lifetime counters across all runs. Offline time and passive earnings are tracked separately. Track total generated income by source (manual, live passive, offline passive, instant events); these sources sum to run and lifetime earnings. Starting cash is tracked separately and is not generated income. Track session start/end and pause while hidden; do not double count time between tabs. Manual clicks exclude automation and reward collection unless the latter independently triggers a valid coin click by design (initially it should not).

## 10. Save and Security

### 10.1 Local persistence and transaction ownership

- Autosave every 15 seconds of visible play, after important purchases, milestones, event spawns/collections, permanent perk purchases and prestige, and on visibility change/pagehide where supported.
- Use a single authoritative state and a single writable game tab. Prefer an exclusive browser lock and transactional storage (e.g. IndexedDB), with explicit ownership/revision checks. Other tabs are read-only until ownership is transferred safely. If exclusive ownership cannot be established, disable progression in secondary tabs rather than risk concurrent writes.
- Serialize state mutations through one action queue; use a monotonically increasing save revision, idempotent event/action IDs where needed and stale-revision rejection. Recalculate affordability immediately before committing. Legitimate rapid clicks remain valid; repeat purchase submissions cannot spend the same balance or grant the same one-time upgrade twice.
- Save a complete snapshot atomically, retaining a validated last-known-good backup. A failure must not overwrite both copies. Display a save error and offer export of the last valid state; do not silently wipe progress.
- Confirm destructive reset separately from ordinary prestige. Warn on import replacement, back up current progress first, and never merge currency or prestige balances from separate saves.

### 10.2 Offline economy

Launch rule: `offlineIncome = unboostedMPSAtCheckpoint × min(eligibleElapsedSeconds, 86400) × offlineEfficiency`. Efficiency is 0.50 by default or 0.60 with Overnight Investor. The maximum credited time is 24 hours per continuous absence, including hidden-tab time.

- An absence starts when the authoritative tab becomes hidden or the game closes; the most recent committed checkpoint is the fallback if a crash prevents a departure save. The game must not process live passive income while hidden. Hidden time is deliberately treated as offline time at the offline rate, not as full-rate background income. It must not also count as active play or eligible event spawn time.
- On departure, settle visible simulation exactly once, capture a UTC timestamp, the unboosted MPS basis derived from the validated asset/perk state, and an absence ID. Persist the checkpoint. Use elapsed-time calculation rather than relying on background timer ticks.
- On a visible return or reload, derive the elapsed interval using the saved timestamp and the last processed watermark. Cap the entire continuous absence at 86,400 seconds, not each reload or hidden timer tick. Hidden reloads, ownership changes and intermediate checkpoints do not create new absences or reset that cap. Only a genuine visible return ends an absence.
- Commit offline reward, credited seconds, statistics, absence status and processed watermark in one transaction before showing the reward. A repeat load must not credit the same interval again in the authoritative save. If persistence fails, do not acknowledge an offline claim as committed; recover from the last valid snapshot.
- On return show time away, credited time (including any cap), offline rate and exact earnings. Credit automatically; dismissing the summary never affects the balance. Include earnings in run/lifetime totals and the offline source counters.
- Use checkpoint unboosted MPS only; no temporary buff, manual clicks, offline random events or event spawn progress. Recalculate derived rates from validated saved inputs; never trust an imported cached MPS value.
- Use a monotonic timer for visible elapsed time within a page, and UTC epoch timestamps across sessions. Reject nonfinite, impossible or unsupported timestamps. For a backwards clock, award zero for the invalid interval, flag the anomaly and do not move the processed watermark backwards. Clamp forward clock changes to the same 24-hour cap; local-only play cannot verify wall-clock integrity.
- Import is a replacement, not a way to claim historical offline earnings: for imported saves, clear pending opportunities and temporary buffs, establish a new checkpoint at import time and grant no offline earnings for time before import. Explain this before confirmation. Normal local reloads still award eligible offline earnings.
- Migrate old saves explicitly: settle any legacy absence under its old rules where identifiable, then establish a new checkpoint; do not retroactively grant duplicate offline earnings or revoke legitimately earned progress.

### 10.3 Versioned save model

```text
SaveState
  schemaVersion, balanceVersion, saveId, revision
  lastSavedAt, lastSimulatedAt, processedThrough
  absence: { id, startedAt, creditedSeconds, status } | null
  economy: { balance, runEarnings, lifetimeEarnings, accrualRemainder }
  generators: { id: quantity }
  purchasedUpgrades: [id]
  unlockedRunContent: [id]
  prestige: { count, creditBalance, totalCreditAwarded, totalCreditSpent, permanentPerks }
  achievements: { id: unlockedAt }
  cosmetics: { ownedSkins, equippedSkin, seasonalUnlocks, premiumEntitlements }
  events: { pendingOpportunity, activeBuff, remainingSpawnDelay, rewardCounts }
  statistics: { run, lifetime }
  settings
```

Persist session-independent state only; session counters restart on page load. Store high-magnitude values as canonical decimal strings and timestamps as checked UTC epoch milliseconds. Computed MPC/MPS, affordability and multipliers are derived from authoritative saved quantities and IDs, not trusted cached values.

### 10.4 Validation, migrations and recovery

- Give each supported schema a version and implement ordered, deterministic migrations (`vN -> vN+1`) with tests and an untouched original backup. Validate the migrated result before replacing the old save. Audit the existing format before assigning its version or mapping old IDs; never assume an undocumented legacy field is zero.
- Validate all required fields, supported versions, bounded lengths and numeric ranges; reject negative or nonfinite values, invalid IDs, fractional quantities, duplicate unique IDs, out-of-range perk levels, invalid timestamps, inconsistent counters and invalid equipped skins. Reconstruct only fields that are derivable with certainty; do not silently fabricate ownership or currency.
- Validate `lifetimeEarnings >= runEarnings`, per-source earnings sums, ownership caps and the CP ledger invariant in Section 7. Verify permanent perk ownership against the catalogue and its total CP cost. Never infer spent CP from an untrusted balance alone. If a legacy migration cannot reconcile credit safely, preserve the original save and report that recovery is required.
- Save format export/import: portable JSON with schema and balance versions; accept supported older versions via migration, reject unknown future versions without overwriting local progress, and verify export/import round trips. Limit import size (initially 2 MiB) and avoid executable data or unsafe object merging. A checksum can detect accidental corruption but is not proof of authenticity.
- Recovery order: validate primary, then backup; if neither is valid, show an error and offer import or an explicitly confirmed new game. No silent reset. Protect exports and backups from automatic deletion during an ordinary prestige.
- Local-only security boundary: these checks protect honest players against corruption, duplicate actions and accidental inconsistent state. A user controlling the browser, system clock or save file can edit or roll back local progression. Do not claim tamper-proof shards, skins or offline earnings; server-authoritative ownership and transaction history are mandatory before paid entitlements or competitive features.

## 11. User Interface and Experience

### Main game layout

- **Primary gameplay:** prominent coin, current balance, MPC and MPS; satisfying but lightweight click feedback.
- **Store:** income generators, upgrades, pricing, ownership, bulk purchases and unlock previews.
- **Navigation:** Game, Achievements, Statistics, Skins, Prestige and Settings.
- **Event area:** opportunity notifications, active buffs and milestone messages without blocking regular gameplay.

On desktop, the coin and store can sit beside one another. On mobile, use a responsive single-column or tabbed layout, keeping the coin and purchase controls easy to access.

Design requirements:

- Clear readable numbers, strong contrast, keyboard navigation and meaningful screen-reader labels.
- No layout shifting when money values increase or upgrades become available.
- Distinguish locked, unaffordable, affordable and purchased states without relying on colour alone.
- Explain upgrade effects before purchase; show progress towards upcoming unlocks.
- Provide reduced-motion mode and avoid flashing effects.
- Prefer non-blocking achievement notifications and optional particle effects.
- Keep mobile interactions responsive and avoid unintentional text selection while clicking the coin.

## 12. Audio Design — Direction to Be Confirmed

Audio should reinforce progression and the satisfaction of earning money while remaining comfortable during long play sessions. It should not become irritating when the player clicks rapidly.

### 12.1 Proposed sound palette

| Game action | Suggested sound |
| --- | --- |
| Manual coin click | Short, soft metallic coin tick with subtle pitch variation |
| Generator purchase | Clean cash-register or coin-drop sound |
| Upgrade purchase | Slightly richer ascending tone |
| Achievement unlock | Brief celebratory chime |
| Golden Opportunity | Distinct, gentle attention cue |
| Rare power-up | Unique musical flourish |
| Prestige | More substantial cinematic confirmation |
| UI interaction | Optional soft tap |
| Passive income | Silent by default; no sound on every tick |

### 12.2 Potential music directions

- **Luxury finance:** smooth jazz, warm bass, subtle piano and a premium atmosphere.
- **Relaxed idle:** lo-fi instrumental, soft synths and unobtrusive ambient loops.
- **Classic arcade:** playful retro melodies and crisp electronic feedback.
- **Evolving soundtrack:** begins minimal and gradually introduces richer layers as the empire grows or a major event occurs.
- **SFX-only:** no music, allowing players to listen to their own media.

Initial recommendation: subtle luxury-finance or lo-fi ambience with satisfying coin effects. Treat this as a proposal, not a final creative decision.

### 12.3 Technical requirements

- Independent master, music and SFX volume settings, plus a master mute toggle.
- Music off by default until the audio direction is chosen; comply with browser autoplay restrictions and only start audio after an appropriate user interaction.
- Persist audio settings across reloads and prestige.
- Rate-limit and cap overlapping coin sounds during rapid clicking to avoid clipping and fatigue.
- Pause or fade background audio when the page is hidden, with no overlapping music instances on return.
- Use original or appropriately licensed assets; record asset licences and attribution where required.
- Every audio cue must also have a visual equivalent.
- Lazy-load nonessential audio; gameplay must continue if audio fails to load.

### 12.4 Audio decisions for the owner

1. Should the atmosphere feel luxurious and premium, relaxing, arcade-like, or progressively more powerful?
2. Do you prefer realistic metal coin sounds, stylised electronic sounds, or a mixture?
3. Should background music exist, and if so, should it change with progression or stay consistent?
4. Should rare events and prestige briefly alter the music, or only play a short sound effect?
5. Are there specific games, genres or sound references that capture the intended atmosphere?

## 13. Settings

- Master mute, music toggle/volume, sound effects toggle/volume.
- Reduced motion and particle effect toggle.
- Number formatting: abbreviated, full where practical, or scientific notation.
- Notification controls for achievements, random events and optional hints.
- Accessibility option for extended random-event collection windows.
- Save now, export save, import save and reset all progress (with confirmation).
- Optional theme preferences when themes are introduced.

## 14. Return-to-Game Motivation

The game should give players reasons to return through enjoyable progress and discovery, not pressure.

- Offline income provides a welcome-back reward.
- Visible progress towards the next purchase, achievement or prestige threshold.
- Rare opportunities create variety during active play.
- Permanent credit perks make repeat runs feel different and faster.
- Expensive collectible skins create long-term aspirations.
- Launch includes seasonal cosmetic collections and achievement rewards. Future optional systems: rotating challenges, distinct prestige specialisations and community events. Avoid rewards that require uninterrupted daily attendance.

### Success metrics (if optional privacy-conscious analytics are introduced)

- First purchase completion rate and time to first purchase.
- Time to first meaningful passive income and first prestige.
- Day 1, Day 7 and Day 30 return rates, defined consistently by player cohort.
- Upgrade purchase distribution and progression bottlenecks.
- Random opportunity collection rate and power-up distribution.
- Save failures, migration failures and game performance.

Use these metrics alongside playtesting and feedback. Do not optimise solely for session length. Avoid collecting unnecessary identifying information.

## 15. Technical Architecture

Retain the existing implementation wherever practical. The following are logical responsibilities, not a mandatory framework or file structure:

| Module | Responsibility |
| --- | --- |
| Economy engine | Income calculations, click processing, purchase validation, number handling |
| Content catalogue | Data-driven generator, upgrade, skin, achievement and event definitions |
| Game state | Single authoritative state and validated actions |
| Simulation | Elapsed-time passive income and visibility-aware updates |
| Event system | Opportunity scheduling, weighted rewards and temporary modifiers |
| Achievement engine | Evaluate milestone conditions and emit one-time unlock notifications |
| Prestige engine | Credit entitlement, permanent perks and atomic reset |
| Persistence | Save/load, version migrations, export/import and recovery |
| Audio manager | Playback, sound variation, rate limits and settings |
| UI layer | Render state, interactions, accessibility and responsive presentation |
| Statistics | Update run and lifetime counters through shared game actions |

Use stable content IDs and a central, versioned configuration so game balancing can change without rewriting interface logic. Keep logic separate from rendering. Calculate passive income from elapsed time rather than assuming every timer tick fires exactly on schedule. For a local-only game, acknowledge that client-side state can be edited. If public leaderboards or account-based competitive features are added, use server-authoritative validation and design anti-cheat requirements before launch.

## 16. Development Roadmap

Each phase should be independently testable. Inspect the existing code and save format before implementing changes; the current repository was not reviewed for this plan.

### Phase 0 — Audit and foundations

- [ ] Inventory existing click, generator, upgrade and save behaviour.
- [ ] Establish a central economy engine and a data-driven content catalogue.
- [ ] Version existing saves and create a migration/backup strategy.
- [ ] Add automated tests for existing behaviour before changing it.

### Phase 1 — Core economy and store

- [ ] Implement/standardise MPC, MPS, run earnings and lifetime earnings.
- [ ] Implement repeatable generators and one-time upgrades with unlock conditions.
- [ ] Add price scaling, bulk purchasing, affordability and purchase feedback.
- [ ] Improve responsive layout and large-number formatting.

### Phase 2 — Persistence and statistics

- [ ] Add reliable autosave, manual save, export/import and local backup.
- [ ] Implement offline income and tab visibility handling.
- [ ] Build run/lifetime statistics and the dedicated statistics page.
- [ ] Validate older saves and multiple-tab behaviour.

### Phase 3 — Achievements and cosmetics

- [ ] Implement achievement engine, achievement page and notifications.
- [ ] Add initial coin skin catalogue, purchase, ownership, preview and equipment.
- [ ] Add a progression indicator and next milestone hints.
- [ ] Implement seasonal cosmetic rotation and permanent seasonal achievement rewards without economic effects.

### Phase 4 — Golden Opportunities

- [ ] Implement the visibility-aware event scheduler and collection mechanism.
- [ ] Implement weighted rewards, temporary modifiers and expiry handling.
- [ ] Add the rare ×200 Midas Touch, dedicated achievement and event statistics.
- [ ] Add accessible collection controls and power-up timers.

### Phase 5 — Prestige and credit

- [ ] Implement prestige eligibility, credit entitlement and reset preview.
- [ ] Build permanent perk shop and preserve permanent progress on reset.
- [ ] Test repeat prestige, old save migrations and credit accounting.

### Phase 6 — Audio, settings and polish

- [ ] Confirm the soundtrack and sound-effect direction.
- [ ] Implement the audio manager, volume settings and sound concurrency limits.
- [ ] Complete accessibility and settings, including reduced motion.
- [ ] Polish animations, feedback and performance across devices.

### Phase 7 — Release and iteration

- [ ] Simulate economy progression at different click rates and idle patterns.
- [ ] Conduct mobile, desktop and returning-player testing.
- [ ] Verify all initial features and migration behaviour.
- [ ] Publish a changelog and collect player feedback.
- [ ] Tune pricing, rewards and progression based on observed outcomes.

### Future scope (not required for the initial full release)

- Optional accounts and cross-device cloud saves.
- Server-validated leaderboards and community milestones.
- Additional prestige specialisations and income asset synergies.
- Optional challenges and expanded seasonal cosmetics (cosmetic-only seasonal rewards are in launch scope).
- Advanced financial empire progression, provided it stays intuitive and distinct from the original clicker loop.

## 17. Balance and Testing

### 17.1 Reproducible progression simulations

Use the production economy engine in a deterministic simulation harness with a virtual clock and seedable event RNG. Record configuration version, seed, starting state, purchase policy, clicks/second, elapsed visible and offline time, generator quantities, money by source and multiplier history. Do not treat projected times as measured results.

| Scenario | Starting state / actions |
| --- | --- |
| Manual-only | Fresh save; 2 clicks/sec baseline, plus 1 and 5 clicks/sec sensitivity runs; buy only manual upgrades; no passive assets |
| Idle-only | Fresh save with no clicks must remain at $0; separately simulate automated play after a player manually earns $15 and buys the first Auto Clicker; no further clicks or event collection |
| Mixed | Fresh save; 2 clicks/sec during visible play, purchase assets and upgrades, collect events; test both continuous play and 30 minutes visible per day with capped offline earnings |
| Optimised mixed | 5 clicks/sec; prioritise best payback and click synergy; test all eligible upgrade routes and rare-event effects |
| Repeated prestige | Mixed and idle strategies across at least 10 resets; purchase all permanent perks when affordable; measure diminishing returns and detect runaway multipliers |

Use a documented deterministic purchase policy (e.g. best incremental income per dollar with stable tie-breaking); compare against alternative policies. Run each baseline without random events to isolate the economy, then with events enabled using at least 30 different fixed seeds. Run a longer stress simulation over 365 simulated days, including 24-hour and longer absences and high-quantity purchases. Measure performance and memory use separately with a real long-running browser session.

Record the first crossing of each milestone based on generated lifetime earnings (not balance); record first prestige eligibility and actual reset separately. A no-prestige reference run must also report the $1B milestone. Use `not reached within horizon` for unreachable milestones, never zero or invented times.

| Milestone | Manual-only | Idle-only after bootstrap | Mixed | Optimised mixed |
| --- | --- | --- | --- | --- |
| $1 | To measure | To measure (bootstrap) | To measure | To measure |
| $1K | To measure | To measure | To measure | To measure |
| $1M | To measure | To measure | To measure | To measure |
| $1B | To measure | To measure | To measure | To measure |
| First prestige eligible ($1M run earnings) | To measure | To measure | To measure | To measure |
| First prestige completed | To measure | To measure | To measure | To measure |

Initial playtest targets: first Auto Clicker within 10–30 seconds of casual active play including time to decide; first prestige within 1–3 hours of eligible visible mixed play without a rare reward, subject to owner approval after measurement. Idle progression should remain meaningful without requiring event collection. These are tuning targets, not verified outcomes. Record median, range and outliers across seeds and note unreachable goals or dead ends. Investigate dominant tiers, excessive waiting, event jackpots, first-prestige pacing and the long-term balance of manual versus passive income before release.

### 17.2 Purchase, arithmetic and long-run tests

- Test quantities 1, 10, 100 and MAX for every tier at zero, typical and near-cap ownership; verify exact cost against repeated single purchases.
- Test insufficient funds, exact funds, zero affordable, ownership caps, simultaneous requests and invalid quantities (negative, fractional, nonfinite or above cap).
- Test numeric precision around native safe-integer and floating-point limits, large CP entitlement boundaries, exact rounding, formatting, nonfinite import rejection and the supported monetary ceiling.
- Check income after every purchase, upgrade and prestige; ensure spending cannot make balance negative and temporary boosts do not become permanent.
- Inspect income per dollar, time to next meaningful upgrade, prestige CP sources/sinks and multiplier growth over long-running sessions. Verify all six perk caps hold after repeated resets and imports.
- Run a seeded reward sampler over at least 1,000,000 draws. Verify all weights and boundaries deterministically, and check empirical frequencies against appropriate statistical tolerances (e.g. five standard deviations of the binomial count), including the 0.1% Midas Touch chance. Test event expiry, visibility, repeated activation and scheduler restoration separately.

## 18. Acceptance Criteria

All launch requirements in Section 1.2 must pass before release. Tests must exercise real state transitions, not only UI screenshots.

- [ ] New players earn the first dollar, purchase an asset, and immediately receive the correct passive income; all 12 tiers are implemented and unlock correctly.
- [ ] Single and bulk purchases charge the same total; failed purchases, duplicate submissions and invalid quantities do not mutate balances or ownership.
- [ ] Every achievement has a measurable, deterministic trigger, unlocks once at the exact threshold and persists through prestige, reload and migration. Completionist is non-circular and excludes seasonal/Founder-only goals.
- [ ] First prestige is unavailable below $1M generated run earnings and available at $1M when newly earned CP exists. The confirmation shows exact losses and gains.
- [ ] Prestige reset reconciles money, run state, lifetime totals, earned/spent/unspent CP and permanent perk ownership. No unexpected currency creation or loss; only the declared run reset and Head Start grant are allowed. Repeated confirmation cannot award CP twice.
- [ ] Permanent upgrades cannot exceed their level caps, achievement rewards do not change income, and achievement/skin ownership survives every ordinary reset.
- [ ] Golden Opportunities are collectible on mouse, touch and keyboard; each event can be consumed only once, expires at its persisted deadline, and cannot spawn while hidden. The ×200 effect applies only to valid manual clicks and expires after 15 real-time seconds, including after reload.
- [ ] Reduced motion disables nonessential animation, particles, screen shake, animated coin trails and moving event effects. Essential information remains readable through static indicators and accessible controls.
- [ ] Statistics reconcile with actual generated income, purchases, clicks, event counts, time played and prestige history. Session counters reset on reload, run counters reset on prestige, and lifetime counters persist. Pending events account for the difference between spawned and resolved counts.
- [ ] Offline income is awarded once at the correct efficiency, including test intervals of zero, one second, 23:59:59, 24 hours, 25 hours and seven days. Hidden time is not simultaneously processed at the live rate; hidden reloads cannot restart the cap. No offline events or temporary buffs.
- [ ] Autosave, reload, browser close, visibility changes, storage failure, primary corruption, backup recovery and multi-tab ownership are tested; a valid save is never silently overwritten by an invalid one.
- [ ] Save export/import round trips preserve validated money, ownership, CP, statistics, settings and skins; old supported versions migrate and malformed or future-version saves are safely rejected. Imports do not claim historical offline earnings.
- [ ] Music, SFX and master mute are independently functional and persist; audio load failures never stop gameplay.
- [ ] Earned skins remain cosmetic-only and permanently equipable after prestige or seasonal rotation; no paid cosmetics or seasonal income bonuses at launch.
- [ ] All milestone timings and scenario results in Section 17 are recorded and reviewed; any balance changes are versioned and retested before release.

## 19. Open Design Decisions

The launch rules in this document are fixed implementation defaults unless deliberately revised and retested. Remaining decisions:

- Visual identity: luxury finance, playful arcade or a hybrid.
- Final audio direction, soundtrack evolution and licensed/original sound assets (see Section 12.4).
- Exact seasonal rotation calendar and cosmetic artwork; the seasonal scope itself is settled as cosmetic-only plus permanent achievement rewards.
- Existing save format, migration mappings and compatibility guarantees after the repository audit.
- Numerical library selection and persistence implementation after the repository audit, subject to Sections 3 and 10.
- Final balancing adjustments following measured milestone timings. The $1M prestige threshold, 12-tier catalogue, 24-hour offline cap and event defaults remain authoritative until a deliberate revision is approved.
- Whether accounts, cloud saves, paid cosmetics and competitive leaderboards are desired in a future release.

## 20. The Goal

Build a fun, iterative and satisfying incremental game that players genuinely want to return to. Money Clicker should deliver the simple accessibility and increasingly layered progression that makes Cookie Clicker compelling, while creating its own memorable identity through wealth building, permanent credit, rare financial opportunities and collectible coins.

Every new mechanic must answer at least one question: Does it make earning money more satisfying, create a meaningful decision, reward a milestone, or give the player an interesting new goal? If not, it should not be added merely to increase complexity.
