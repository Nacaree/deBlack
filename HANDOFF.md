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
- Offline cache is at `deblack-street208-v85`.
- Wheel closes at 6:30 PM, the café's closing time (`CLOSING_TIME` in `src/spin.js`; the ticket's "until" time follows it), set by the user on 11 Dec 2026.
- Menu (prototype, 11 Dec 2026), replacing the old "Photos" toggle trial:
  - **One entry per drink.** Drinks sold iced and hot are merged (the menu went from 40 rows to 29 entries); two price rows, Iced and Hot, also switch the cup. Iced shows first. Matcha and Passion Milk say "Iced only", Espresso "Hot only". Categories are now Iced & hot, Smoothie & Frappe, Soda. Homepage links go to `/menu/#latte`, `#americano`, `#lemon-tea`.
  - **What's in the cup.** 8 drink forms have real photos, cut out from their backgrounds (`src/img/cups/`). Every other one gets a cut-away drawing (layers, ice, cream, bubbles, a lemon slice) from `RECIPES` in `src/menu-cups.js`. No ingredients are listed under the drinks (the user's call, 11 Dec 2026); don't add them back. Drawing colors (`--ink-*`, muted) are the only colors outside the palette, on the "photos carry the color" rule.
  - **Lineup / Grid switch** beside the menu headline, to compare two layouts of the same content. Pick one and delete the other file before launch.
  - **The owner must check every drawing** before launch, since each shows what's in the drink: they are my guesses, e.g. whether Green Tea and Red Tea have milk, what's in a smoothie, whether frappes have cream. Also guessed: `brand/photos/…510522.jpg` (whipped cream) is the Latte Frappe and `…510530.jpg` (chocolate drizzle) the Mocha Frappe.
  - Not used: `item-americano.webp` and `item-mocha.webp` (unbranded cups, different style) and the street photo `strata-1.webp`.
  - Next: a shot list so the owner can photograph the missing drinks the same way (white backdrop, same angle and distance). Each new photo replaces a drawing.
- Palette is Carbon #111111, Graphite #292929, Concrete #E5E3DE, White #FFFFFF; other shades are mixes of these. The old peach accent is gone.
- Design system: tokens at the top of `src/styles.css`, light sections use `.surface-paper`, style guide at `/styleguide/` (dev only). Website only; no Khmer yet. The guide holds the brand values, personality and voice rules; photo rules are a draft.
- Homepage and menu redesigned: homepage has one headline, hours and address in the top section, a "Most ordered" price list (Iced Latte, Iced Americano, Iced Lemon Tea) and a Visit section with an "Open in Google Maps" button (map removed). Menu has a short intro with search, a category bar pinned to the top, no thumbnails, and a one-line visit strip. Unused photos stay in `src/img/` but are out of the offline cache.
- Homepage intro line is "Real coffee, fair prices." (chosen by the user, 11 Dec 2026; it replaced "…Nothing over $2.", which was untrue because the Matcha Frappe is $2.50). AI-looking main photo removed: homepage now uses a studio photo of a hot black coffee in the BLAƆK cup (`hero.webp`, original in `brand/photos/`; before that the window-ledge photo `strata-1.webp`), the menu page the street-table espresso, and social previews a wide crop (`og-street-208.webp`).
- Homepage hero redesigned (11 Dec 2026), after a reference the user liked: the headline "Coffee on Street 208." huge and centred, the hot coffee cut out of its photo (`src/img/hero-cup.webp`, from `brand/photos/hero.jpeg`) standing under the headline, never over it (the user's call; overlapping looked blurry and crowded), cut off just under the BLAƆK print, so the phone number printed on the cup never shows, a soft Graphite light behind it, hours and street bottom-left, the line and "See the menu" bottom-right. Left out from the reference on purpose: floating beans, any badge or stamp (a stamp was tried and removed, the user's call), and the orange glow. On phones and tablets a lit box holds the headline, then "Real coffee, fair prices." and the button, centred, then the hot cup on a counter: the box's bottom edge cuts it (no line on that edge, the user's call). Hours and street follow below on the plain page. (An iced latte beside the hot cup was tried and removed, the user's call.) **Motion (trial, 11 Dec 2026):** on arrival the headline settles in and the cup rises from behind the counter edge; while scrolling, the cup sinks back behind it (CSS scroll-driven animation; browsers without it skip that part). Both break the style guide's "never a fly-in, never parallax" rule on purpose, the user's call; the guide records the exception. Reduced-motion phones see it still. (A version where the cup faded out mid-air looked goofy; don't go back to it.)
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

- [ ] **Owner approves the prizes and odds** (`ODDS` in `src/spin.js`). 80% comes up 0.3% of the time. The one-spin limit is bypassable with a private window.
- [ ] **Check hosting settings.** Build with `npm run build` and publish `dist/`, not the repo root. Set `SITE_URL`.

Decided: the wheel page does **not** say "Bigger discounts are rarer". Don't add it back.

## Open items

- Design problems raised, not yet fixed:
  - Drink photos don't match each other. Homepage cup (`hero-cup.webp`, cut from the 896px `hero.jpeg`) is only 494px wide, so it is a little soft on sharp screens; a higher-resolution original would fix it.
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
- **Social preview** (`og-street-208.webp`): the white main logo, top right, over a soft dark fade. It was baked into the image with headless Chrome; the photo without the logo is in git history (before 11 Dec 2026).
- **Prize ticket:** no logo, by choice (tried 11 Dec 2026, looked clunky). Don't add it back.

## Not in git

`.openai/hosting.json` (hosting project settings) is ignored and exists only on the original computer. Copy it over if you deploy that way.
