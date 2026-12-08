# Handoff (8 Dec 2026)

Work in progress on branch `spin-wheel`, not merged into `main`. Read `CLAUDE.md` for commands and architecture.

## Start on a new computer

```sh
git clone https://github.com/Nacaree/deBlack.git
cd deBlack
git switch spin-wheel
npm run dev          # Node 24, no dependencies; http://127.0.0.1:4173
```

## Goal

Help DE BLACK Coffee **find new customers** and **build a following that isn't Facebook or Instagram**.

Suggested direction (discussed, not built): Google Maps listing first, then a Telegram channel, Khmer language, and a way to count visits and taps. We don't yet know whether the café has a Telegram channel or who would post to it. Google bans rewards for reviews, so never tie a discount to reviewing.

## Done in this branch

- Site moved from the repo root into `src/`, with build tools in `scripts/` and output in `dist/`.
- Daily discount wheel at `/spin/`. Weighted odds (about 17% average), one spin per phone per day, one drink, same day.
- Floating "Spin the wheel, up to 80% off" button on the homepage and menu, with a spinning icon and a wiggle.
- Homepage's three-box facts strip replaced by one spaced line.
- Offline cache is at `deblack-street208-v8`.

## Before going live

- [ ] **Restore closing time.** The wheel is open until 10 PM for testing, but the café closes at 6:30 PM. Change `CLOSING_TIME` and the "10:00 PM" text in `src/spin.js`, the terms in `src/spin/index.html`, and `CLAUDE.md`.
- [ ] **Owner approves the prizes and odds** (`ODDS` in `src/spin.js`). 80% comes up 0.3% of the time. The one-spin limit is bypassable with a private window.
- [ ] **Check hosting settings.** Build with `npm run build` and publish `dist/`, not the repo root. Set `SITE_URL`.

Decided: the wheel page does **not** say "Bigger discounts are rarer". Don't add it back.

## Open items

- On phones the floating button covers part of a menu row. Offered: icon-only button on the menu page.
- The install banner moving the button upward is untested.
- Design problems raised, not yet fixed:
  - Main photo looks AI-generated; drink photos don't match each other. Needs real photos of the shop and drinks.
  - Repeated label-and-big-headline formula and generic slogans.
  - No shop atmosphere, rating or customer quotes.
  - Only some menu drinks have thumbnails.
  - Site wordmark doesn't match the lettering on the cups.
  - Map is hard to read.
  - On phones: third drink card sits alone; menu filters take much of the first screen.
  - Wheel slices are dull and look alike.

## Not in git

`.openai/hosting.json` (hosting project settings) is ignored and exists only on the original computer. Copy it over if you deploy that way.
