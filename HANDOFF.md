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
- Floating "Spin the wheel, up to 80% off" button on the homepage and menu, which slides up after the page loads, then wiggles and its icon turns on a loop. The loop is a deliberate exception to the "nothing loops" motion rule (owner's call).
- Homepage's three-box facts strip replaced by one spaced line.
- Offline cache is at `deblack-street208-v64`.
- Menu photo view (trial): a "Photos" button on the menu shows each category's photos under its heading, fading between them (`src/menu-photos.js`, `src/menu-photos.css`, photos in `src/img/drinks/` from `brand/photos/`). Text-only stays the default. Soda has no photo yet.
- Palette is Carbon #111111, Graphite #292929, Concrete #E5E3DE, White #FFFFFF; other shades are mixes of these. The old peach accent is gone.
- Design system: tokens at the top of `src/styles.css`, light sections use `.surface-paper`, style guide at `/styleguide/` (dev only). Website only; no Khmer yet. The guide holds the brand values, personality and voice rules; photo rules are a draft.
- Homepage and menu redesigned: homepage has one headline, hours and address in the top section, a "Most ordered" price list (Iced Latte, Iced Americano, Iced Lemon Tea) and a Visit section with an "Open in Google Maps" button (map removed). Menu has a short intro with search, a category bar pinned to the top, no thumbnails, and a one-line visit strip. Unused photos stay in `src/img/` but are out of the offline cache.
- Homepage intro rewritten ("40 coffees, teas, smoothies, frappes and sodas. Nothing over $2."). AI-looking main photo removed: homepage now uses a studio photo of a hot black coffee in the BLAƆK cup (`hero.webp`, original in `brand/photos/`; before that the window-ledge photo `strata-1.webp`), the menu page the street-table espresso, and social previews a wide crop (`og-street-208.webp`).
- Install banner and web app manifest removed. The offline menu (service worker) stays.
- Phone fixes: floating wheel button is icon-only on the menu page; the third homepage drink card spans the full row; menu filters are one sideways-scrolling row and the menu intro is shorter.
- Headline font is **Nunito Sans** Bold (`src/fonts/nunito-sans-700.woff2`, OFL), a free lookalike of Avenir Next, the font of COFFEE in the logo. Avenir Next itself needs a paid web licence. Tried before it: Oxanium ExtraBold and SemiBold (boxy, too techy).
- Header (logo and Menu/Visit links) is shared like the footer: edit `src/partials/site-header.html` once and every page changes. The current page's link is highlighted automatically.
- Social links: Telegram (`t.me/DEBLACK_callorder208`) and TikTok (`@deblackcoffee`) in the footer (`src/partials/page-end.html`) and on the prize ticket (`src/spin/index.html`). The café has no Facebook page, so there is no Facebook link.
- Wheel slices lighten with the prize, from near-black (10%) to white (80%). After a spin, the other slices fade.

## Spin page

After a spin, the prize ticket comes first (the wheel shrinks below it). The ticket holds the prize, validity, a live clock (NumberFlow, installed with npm; see `scripts/vendor.mjs`), a "See the menu" button and "Follow us" chips. Before a spin the page is only the headline, wheel and button.

## Hours

Monday to Saturday 7:00 AM – 6:30 PM, Sunday 10:00 AM – 6:30 PM (confirmed by the user, 9 Dec 2026). Stated on the homepage (top, Visit section, meta descriptions and the `openingHours` data for search engines) and in the footer on every page.

## Before going live

- [ ] **Closing time.** The wheel closes at 8:00 PM (`CLOSING_TIME` in `src/spin.js`; the ticket's "until" time follows it), set by the user on 10 Dec 2026. The café closes at 6:30 PM, so a ticket won after 6:30 can't be used that day. Confirm 8 PM is intended before launch.
- [ ] **Owner approves the prizes and odds** (`ODDS` in `src/spin.js`). 80% comes up 0.3% of the time. The one-spin limit is bypassable with a private window.
- [ ] **Check hosting settings.** Build with `npm run build` and publish `dist/`, not the repo root. Set `SITE_URL`.

Decided: the wheel page does **not** say "Bigger discounts are rarer". Don't add it back.

## Open items

- Design problems raised, not yet fixed:
  - Drink photos don't match each other. Homepage photo (`hero.webp`) is only 896px wide, so it is soft on large screens; a higher-resolution original would fix it.
  - The homepage photo is light, so below 900px wide the hero stacks (text above, photo below) instead of putting text over the photo.
  - The cup in the homepage photo prints the phone number 087 754 268; the site lists +855 14 215 757. Check which is current.
  - No shop atmosphere, rating or customer quotes.

## Logo

The site uses the real logo files (vector outlines from Affinity), not a font.

- **Sources:** `brand/logo/` (outside `src/`, so they don't ship). Kept as delivered.
- **On the site:** `src/img/logo/`, cleaned copies: strokes removed, the B's lower hole cut out instead of painted, files reduced to bare paths.
  - `de-black-coffee.svg`: navbar on every page, the main logo ("DE BLAƆK" over "COFFEE", grey Ɔ), from `DE BlACK MAIN LOGO WHITE .svg`.
  - `black-white.svg`: footer, "BLAƆK" all white.
  - `favicon.svg` and `icon-192.png`: the Ɔ alone, grey (`#a7a9ac`) on Carbon.
- **Size:** set by height with `--logo-height` in `src/styles.css`.
- **COFFEE:** outlined in a free font (no Avenir Next) in all full-logo sources. It was redrawn in `DE BlACK MAIN LOGO WHITE .svg` and copied into the other four.
- **Not done yet:** the logo isn't on the social preview image (`og-street-208.webp`) or the spin ticket. Black versions for light sections aren't made, because no light section shows the logo yet.

## Not in git

`.openai/hosting.json` (hosting project settings) is ignored and exists only on the original computer. Copy it over if you deploy that way.
