# Handoff (8 Dec 2026)

Merged into `main`. Work from `main`. Read `CLAUDE.md` for commands and architecture.

## Start on a new computer

```sh
git clone https://github.com/Nacaree/deBlack.git
cd deBlack
# already on main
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
- Offline cache is at `deblack-street208-v19`.
- Palette is Carbon #111111, Graphite #292929, Concrete #E5E3DE, White #FFFFFF; other shades are mixes of these. The old peach accent is gone.
- Design system: tokens at the top of `src/styles.css`, light sections use `.surface-paper`, style guide at `/styleguide/` (dev only). Website only; no Khmer yet. The guide holds the brand values, personality and voice rules; photo rules are a draft.
- Homepage and menu redesigned: homepage has one headline, hours and address in the top section, a "Most ordered" price list (Iced Latte, Iced Americano, Iced Lemon Tea) and a Visit section with an "Open in Google Maps" button (map removed). Menu has a short intro with search, a category bar pinned to the top, no thumbnails, and a one-line visit strip. Unused photos stay in `src/img/` but are out of the offline cache.
- Homepage intro rewritten ("40 coffees, teas, smoothies, frappes and sodas. Nothing over $2."). AI-looking main photo removed: homepage uses the real window-ledge photo, the menu page the street-table espresso, and social previews a wide crop (`og-street-208.webp`).
- Install banner and web app manifest removed. The offline menu (service worker) stays.
- Phone fixes: floating wheel button is icon-only on the menu page; the third homepage drink card spans the full row; menu filters are one sideways-scrolling row and the menu intro is shorter.
- Wheel slices lighten with the prize, from near-black (10%) to white (80%). After a spin, the other slices fade.

## Before going live

- [ ] **Restore closing time.** The wheel is open until 10 PM for testing, but the café closes at 6:30 PM. Change `CLOSING_TIME` and the "10:00 PM" text in `src/spin.js`, the terms in `src/spin/index.html`, and `CLAUDE.md`.
- [ ] **Owner approves the prizes and odds** (`ODDS` in `src/spin.js`). 80% comes up 0.3% of the time. The one-spin limit is bypassable with a private window.
- [ ] **Check hosting settings.** Build with `npm run build` and publish `dist/`, not the repo root. Set `SITE_URL`.

Decided: the wheel page does **not** say "Bigger discounts are rarer". Don't add it back.

## Open items

- Design problems raised, not yet fixed:
  - Drink photos don't match each other. Homepage photo (`strata-1.webp`, 825px wide) is soft on large screens; a higher-resolution original would fix it.
  - No shop atmosphere, rating or customer quotes.
  - Site wordmark doesn't match the lettering on the cups.

## Not in git

`.openai/hosting.json` (hosting project settings) is ignored and exists only on the original computer. Copy it over if you deploy that way.
