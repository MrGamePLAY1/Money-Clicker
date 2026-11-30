# Money Clicker

Earn your first dollar by clicking the coin. The first Auto Clicker costs $15 and earns $1 per second. Invest in twelve businesses, hunt Golden Opportunities, collect coins and prestige for permanent Credit Points.

## Play locally

Serve the repository root with a static server and open http://localhost:8000.

```sh
python3 -m http.server 8000
```

Production hosting requires HTTPS, JavaScript modules served as JavaScript and a browser with Web Locks. No build, account, API key or backend is required. All assets used by the game ship in the repository. Keyboard users can focus the coin or an opportunity and press Enter or Space. Settings include sound, motion, number formatting and a longer event window.

## Launch economy

- First prestige requires $1M generated in the current run and at least one newly earned CP. The preview names the reset cost. Six permanent perks each have one level.
- A visible owner tab earns live income. Time away earns 50% of unboosted passive income for up to 24 hours, or 60% with Overnight Investor. A second tab takes over when the owner leaves.
- A Golden Opportunity appears after 2–5 minutes of eligible visible play. Cash, passive and click rewards include a 1-in-1,000 Midas Touch. Achievements and coins are cosmetic.
- The collection includes 11 standard coins and four rotating seasonal coins. The collection screen lists the annual UTC calendar. Previously acquired coins remain equipable.
- Audio uses original synthesized tones and optional quiet background music. Music begins only after interaction and is off by default.

## Existing saves

The audited main revision was `ba9454f`. Its HTML referenced absent game.js and game.css files. The tracked legacy scripts wrote unversioned moneyClickerSave JSON to local/session storage. The new entry point uses src/app.mjs and game.css. Existing script.js and script.min.js remain available for the source audit.

Migration preserves the legacy snapshot, opening balance, recorded clicks, known achievements, settings and unit counts. Auto, Fast, Printer, Granny and Farm map to the first five business slots. Purchased click benefits survive the current run. If the former passive rate exceeds the new mapped yield, the difference is retained for that run. Timestamped local saves receive the identifiable legacy offline settlement (full old passive rate, 12-hour cap). Import skips historical offline settlement. Unrecorded historical earnings cannot be attributed to individual sources. The opening balance is recorded separately, and the new generated-income ledger begins at migration. Unrecognised save layouts require recovery.

Version 1 uses integer strings in microdollars, exact rational prices, sub-microdollar accrual carry, an exclusive per-origin writer lock, a revision check and atomic localStorage snapshot replacement. Primary and previous valid snapshots are validated on load. The settings page supports JSON export, confirmed replacement with a downloadable pre-import backup, and a separate confirmed reset. Clearing browser site data removes local progress. Local saves are editable. Competitive or paid entitlements would require server verification.

## Verification

```sh
npm test
npm run balance
CHROMIUM=/path/to/chromium python test/browser.py
```

Core tests and simulations use Node 22+ with no install step. The browser test requires Python Playwright and a Chromium executable. It serves the game on a temporary local port. Set SOAK_SECONDS for a timed heap/DOM sample. See BALANCE.md for measured milestones and PLAN.md for the launch specification. Submit gameplay feedback through the repository issue tracker.

## Third-party code

Decimal.js 10.6.0 is vendored under its MIT licence in vendor/decimal-LICENCE.md. Exact transaction arithmetic uses BigInt. The coin artwork is drawn with CSS and audio is generated using Web Audio.

## Release review

The candidate passed 12 Node test groups, including exact prices near the 10,000-unit cap, one million weighted reward draws and prestige/save reconciliation. Chromium passed desktop keyboard and mouse controls, a 390px touch viewport, a two-tab writer handoff, import/export, corruption and quota recovery, pending Midas collection and confirmed/cancelled prestige. A three-minute visible session sampled retained JS heap at 2.49, 2.59 and 2.68 MB after garbage collection, with 81, 86 and 86 DOM nodes. This is a short observation on Chromium. Physical-device testing, owner audio review and the prestige pacing decision remain open.
