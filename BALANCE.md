# Launch balance measurements

Balance version 1. Fresh starts. Times are virtual elapsed wall time at the first observed crossing. A dash means not reached before the horizon or an intentionally unused reset. Daily runs include time away.

| Baseline (events off) | $1 | $1K | $1M | $1B | Eligible | First reset | Tenth reset |
|---|---:|---:|---:|---:|---:|---:|---:|
| Manual 1/s | 1.0s | 9.5m | — | — | — | — | — |
| Manual 2/s | 0.5s | 5.0m | — | — | — | — | — |
| Manual 5/s | 0.2s | 2.0m | — | — | — | — | — |
| Idle untouched | — | — | — | — | — | — | — |
| Idle bootstrapped | 0.5s | 2.3m | 23.3m | 3.62h | 23.3m | — | — |
| Mixed continuous | 0.5s | 1.7m | 22.5m | 3.53h | 22.5m | — | — |
| Mixed daily | 0.5s | 1.7m | 22.5m | 48.00h | 22.5m | — | — |
| Optimised mixed | 0.2s | 1.2m | 21.7m | 3.38h | 21.7m | — | — |
| Mixed cheapest first | 0.5s | 1.7m | 27.2m | 10.38h | 27.2m | — | — |
| Ten mixed resets | 0.5s | 1.7m | 22.5m | — | 22.5m | 22.5m | 11.45h |
| Ten idle resets | 0.5s | 2.3m | 23.3m | — | 23.3m | 23.3m | 11.64h |
| 365-day stress | 0.2s | 1.2m | 21.7m | 72.00h | 21.7m | — | — |

## Events enabled

30 fixed seeds (1–30). Median and full range across runs that reached each milestone.

| Scenario | $1 | $1K | $1M | $1B | Eligible | First reset | Tenth reset |
|---|---:|---:|---:|---:|---:|---:|---:|
| Manual 1/s | 1.0s (1.0s–1.0s) | 9.5m (9.5m–9.5m) | — | — | — | — | — |
| Manual 2/s | 0.5s (0.5s–0.5s) | 5.0m (5.0m–5.0m) | — | — | — | — | — |
| Manual 5/s | 0.2s (0.2s–0.2s) | 2.0m (2.0m–2.0m) | — | — | — | — | — |
| Idle untouched | — | — | — | — | — | — | — |
| Idle bootstrapped | 0.5s (0.5s–0.5s) | 2.3m (2.3m–2.3m) | 23.3m (23.3m–23.3m) | 3.62h (3.62h–3.62h) | 23.3m (23.3m–23.3m) | — | — |
| Mixed continuous | 0.5s (0.5s–0.5s) | 1.7m (1.7m–1.7m) | 18.8m (17.0m–20.6m) | 2.90h (2.64h–2.98h) | 18.8m (17.0m–20.6m) | — | — |
| Mixed daily | 0.5s (0.5s–0.5s) | 1.7m (1.7m–1.7m) | 18.8m (17.0m–20.6m) | 48.00h (48.00h–48.00h) | 18.8m (17.0m–20.6m) | — | — |
| Optimised mixed | 0.2s (0.2s–0.2s) | 1.2m (1.2m–1.2m) | 18.0m (16.2m–19.5m) | 2.78h (2.56h–2.86h) | 18.0m (16.2m–19.5m) | — | — |
| Mixed cheapest first | 0.5s (0.5s–0.5s) | 1.7m (1.7m–1.7m) | 22.5m (20.6m–25.2m) | 8.50h (8.13h–8.70h) | 22.5m (20.6m–25.2m) | — | — |
| Ten mixed resets | 0.5s (0.5s–0.5s) | 1.7m (1.7m–1.7m) | 18.8m (17.0m–20.6m) | — | 18.8m (17.0m–20.6m) | 18.8m (17.0m–20.6m) | 9.43h (9.18h–9.64h) |
| Ten idle resets | 0.5s (0.5s–0.5s) | 2.3m (2.3m–2.3m) | 23.3m (23.3m–23.3m) | — | 23.3m (23.3m–23.3m) | 23.3m (23.3m–23.3m) | 11.64h (11.64h–11.64h) |
| 365-day stress | 0.2s (0.2s–0.2s) | 1.2m (1.2m–1.2m) | 18.0m (16.2m–19.5m) | 72.00h (72.00h–72.00h) | 18.0m (16.2m–19.5m) | — | — |

## Method

Manual runs purchase only Reinforced Coin. Idle bootstrap uses 15 clicks at 2/s, then buys without further clicks except a fresh bootstrap after a reset without starting capital. Mixed uses marginal passive return per dollar and values upgrade click gains at the stated click rate. Stable catalogue order breaks ties. The cheapest-first comparison selects lowest absolute cost. Purchases repeat until the preferred item is unaffordable. Daily sessions play the first 30 minutes per day. Stress spans 365 days and periodically skips a day. Active horizons are four days, manual one day, daily 90 days. Non-reset references stop at $1B (except stress and manual horizon). Reset runs claim one CP initially and wait for at least two CP on later resets so all six perks can be purchased. Reset runs stop at ten. Early observations use individual click intervals, then 10–60 seconds; timestamps have that resolution. Event collection happens at simulation checkpoints.

Reproduce with `npm run balance`. Set `BALANCE_TRACES=traces.jsonl` to capture per-run seed, policy, horizon, visible/offline time, holdings, source totals and reward history.

## Release review

At two clicks per second, $15 is affordable in 7.5 seconds before player decision time. First prestige eligibility took 22.5 minutes without events, below the 1–3 hour playtest target. Across 30 seeds, event collection accelerated mixed play further. Bootstrapped idle remains viable. Cheapest-first reached $1B substantially later than the return-based route. Ten resets purchased all six capped perks in both strategies. Manual-only players eventually run out of manual upgrades. Preserve the specified prices, yields and $1M threshold pending owner review.
