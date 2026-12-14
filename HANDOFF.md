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
- Floating "Spin the wheel, up to 80% off" button on the homepage and menu, which slides up after the page loads (on the homepage only once "Most ordered" comes into view, since 13 Dec 2026: it used to cover the hero's menu button), then wiggles and its icon turns on a loop. The loop is a deliberate exception to the "nothing loops" motion rule (owner's call).
- Homepage's three-box facts strip replaced by one spaced line.
- Wheel closes at 6:30 PM, the café's closing time (`CLOSING_TIME` in `src/spin.js`; the ticket's "until" time follows it), set by the user on 11 Dec 2026.
- Menu (prototype, 11 Dec 2026), replacing the old "Photos" toggle trial:
  - **One entry per drink.** Drinks sold iced and hot are merged (the menu went from 40 rows to 29 entries); two price rows, Iced and Hot, also switch the cup. Iced shows first. Matcha and Passion Milk say "Iced only", Espresso "Hot only". Categories are now Iced & hot, Smoothie & Frappe, Soda. Homepage links go to `/menu/#latte`, `#americano`, `#lemon-tea`.
  - **Photos added 12 Dec 2026** from the new set in `brand/photos/` (IMG_56xx): 14 more cups cut out. Confirmed by the user: IMG_5666 (coffee floating on milk) is the Iced Latte and IMG_5667 the Iced Cappuccino (swapped 14 Dec 2026; they were the other way round), IMG_5681 (yellow fizz) is the Lemon Soda, IMG_5687 (orange) is the Red Tea Frappe. Still my guesses: IMG_5673 (swan art) = Hot Vanilla Latte, IMG_5674 (heart art) = Hot Caramel Latte, IMG_5683 (pale green) = Matcha Frappe. IMG_5664/5691 and 5683/5688 are identical copies. Hot Cappuccino, Iced Matcha and Latte Frappe were re-cut from the new copies (IMG_5672, 5680, 5685) on 13 Dec 2026, so every cup photo now comes from the IMG_56xx set. Iced Vanilla Latte and Iced Caramel Latte show the Iced Latte photo (the user's call, 13 Dec 2026). Leaning cups were straightened by measuring the cup's centre line: Fresh Milk (1.2°), Passion Milk (1.1°), Hot Latte (2.1°); every other cup leans under 1°.
  - **Menu cups re-cut from upscaled originals (14 Dec 2026):** every menu cup photo was rebuilt: original photo upscaled 2x with Upscayl (high-fidelity-4x model), cut out with macOS Vision with the edge fade narrowed to ~1px (no fuzzy glow; `EDGE` in `cut.py`, outline unchanged) and the outer ~1.5px recoloured from the cup just inside (no white backdrop line; `INSET`), straightened if it leaned, cropped and saved 720px wide (since 14 Dec 2026 evening; 360px looked jagged when zoomed on a phone), with the cut-out's stair-stepped outline lightly blurred first (`BLUR`). Sharper print and detail, cleaner edges; Iced Chocolate and Hot Americano now show the whole cup. Sources: `brand/photos/` IMG_56xx, the Iced Green Tea photo, `src/img/hero.webp` (Hot Americano) and `src/img/drinks/hot-1.webp` / `ice-1.webp` from git history (Hot Latte, Iced Chocolate). Hot cups' outlines are redrawn from curves (rim and base ellipses, straight sides; `hot-curves.py`) because the paper-on-white cut-out gave lumpy rims; the Hot Americano is the hero cup resized (hero file only read). Iced and blended cups' bodies are redrawn too (`iced-curves.py`: curved sides that keep the three bottom rings as steps, ellipse base; lid or topping left as cut out), approved by the user. Redo or add a cup with `scripts/cups/make-cup.sh` (see `scripts/cups/README.md`). An earlier outline-smoothing attempt was reverted by the user: don't redo it unasked. **Menu photo work must never touch `hero-cup.webp`** (the user's rule: it already looks right).
  - **Lemon Tea comes Green or Red** (the user, 12 Dec 2026): a Green / Red switch under its name swaps the cup (`data-kind` on the drink and its cups, `showKind` in `menu-cups.js`), beside Iced / Hot. Both teas are priced the same as before ($1.25) until the owner says otherwise. Iced Green has a photo (IMG_5675, confirmed by the user); the other three are drawings. The Iced Green Tea photo arrived 14 Dec 2026 (`brand/photos/2026-12-14 17.29.08.jpg`, milky green, dome lid) and is now `src/img/cups/ice-green-tea.webp`; Hot Green Tea is still a drawing.
  - **What's in the cup.** 8 drink forms have real photos, cut out from their backgrounds (`src/img/cups/`). Every other one gets a cut-away drawing (layers, ice, cream, bubbles, a lemon slice) from `RECIPES` in `src/menu-cups.js`. No ingredients are listed under the drinks (the user's call, 11 Dec 2026); don't add them back. Drawing colors (`--ink-*`, muted) are the only colors outside the palette, on the "photos carry the color" rule.
  - **Lineup / Grid switch** beside the menu headline, to compare two layouts of the same content. Pick one and delete the other file before launch.
  - **The owner must check every drawing** before launch, since each shows what's in the drink: they are my guesses, e.g. whether Green Tea and Red Tea have milk, what's in a smoothie, whether frappes have cream. Also guessed: `brand/photos/…510522.jpg` (whipped cream) is the Latte Frappe and `…510530.jpg` (chocolate drizzle) the Mocha Frappe.
  - Not used: `item-americano.webp` and `item-mocha.webp` (unbranded cups, different style) and the street photo `strata-1.webp`.
  - Next: a shot list so the owner can photograph the missing drinks the same way (white backdrop, same angle and distance). Each new photo replaces a drawing.
- Palette is Carbon #111111, Graphite #292929, Concrete #E5E3DE, White #FFFFFF; other shades are mixes of these. The old peach accent is gone.
- Design system: tokens at the top of `src/styles.css`, light sections use `.surface-paper`, style guide at `/styleguide/` (dev only). Website only; no Khmer yet. The guide holds the brand values, personality and voice rules; photo rules are a draft.
- Homepage and menu redesigned: homepage has one headline, hours and address in the top section, a "Most ordered" price list (Iced Latte, Iced Americano, Iced Lemon Tea) and a Visit section with an "Open in Google Maps" button (map removed). Menu has a short intro with search, a category bar pinned to the top, no thumbnails, and a one-line visit strip. Unused photos stay in `src/img/` but are out of the offline cache.
- Homepage intro line is "Real coffee, fair prices." (chosen by the user, 11 Dec 2026; it replaced "…Nothing over $2.", which was untrue because the Matcha Frappe is $2.50). AI-looking main photo removed: homepage now uses a studio photo of a hot black coffee in the BLAƆK cup (`hero.webp`, original in `brand/photos/`; before that the window-ledge photo `strata-1.webp`), the menu page the street-table espresso, and social previews a wide crop (`og-street-208.webp`).
- Homepage hero redesigned (11 Dec 2026), after a reference the user liked: the headline "Coffee on Street 208." huge and centred, the hot coffee cut out of its photo (`src/img/hero-cup.webp`, from `brand/photos/hero.jpeg`) standing under the headline (the user's call at the time; overlapping looked blurry and crowded). **Since 13 Dec 2026, on desktop, the cup is bigger (up to 26rem wide, was 17rem), still close under the headline**, now that the photo is sharp. Overlaps were tried and dropped (user's call): a shallow one cut letters in half (E read as F), a deep one hid "Street 208." ("ST…08."). Phones and tablets keep the cup under the words, cut off just under the BLAƆK print, so the phone number printed on the cup never shows, a soft Graphite light behind it, hours and street bottom-left, the line and the menu button bottom-right (since 13 Dec 2026 styled like the hours and address: a muted "Menu" label, the line in bold, a small outline button reading "Full menu" (the user's pick; "See the menu →" felt generic), so the two corners match; phones keep the solid button). Left out from the reference on purpose: floating beans, any badge or stamp (a stamp was tried and removed, the user's call), and the orange glow. On phones and tablets a lit box holds the headline, then "Real coffee, fair prices." and the button, centred, then the hot cup on a counter: the box's bottom edge cuts it (no line on that edge, the user's call). Hours and street follow below on the plain page. (An iced latte beside the hot cup was tried and removed, the user's call.) **Motion (trial, 11 Dec 2026):** on arrival the headline settles in and the cup rises from behind the counter edge; while scrolling, the cup sinks back behind it (CSS scroll-driven animation; browsers without it skip that part). Both break the style guide's "never a fly-in, never parallax" rule on purpose, the user's call; the guide records the exception. Reduced-motion phones see it still. (A version where the cup faded out mid-air looked goofy; don't go back to it.) **Steam (trial, 13 Dec 2026):** faint steam rises off the coffee, drawn live by a WebGL shader in `src/steam.js` (no library; layered noise scrolled upward and bent sideways: several wisps rising off the whole coffee surface, not one central plume, which looked like incense). It fades in after the cup lands, sinks with it on scroll, pauses off screen, and is skipped with reduced motion or without WebGL. Look is tuned by `PEAK` (thickness), `RISE` (speed), `SWIRL` (how much it curls: calm at the coffee, curling higher up, like real steam) and `COLOR` at the top of the file. It loops, a third exception to "nothing loops" (user's call). Real filmed steam would look better but there's no footage.
- Install banner and web app manifest removed. The offline menu (service worker) stays.
- Phone fixes: floating wheel button is icon-only on the menu page; the third homepage drink card spans the full row; menu filters are one sideways-scrolling row and the menu intro is shorter.
- Headline font is **Nunito Sans** Bold (`src/fonts/nunito-sans-700.woff2`, OFL), a free lookalike of Avenir Next, the font of COFFEE in the logo. Avenir Next itself needs a paid web licence. Tried before it: Oxanium ExtraBold and SemiBold (boxy, too techy).
- Header (logo and Menu/Visit links) is shared like the footer: edit `src/partials/site-header.html` once and every page changes. The current page's link is highlighted automatically.
- Social links: Telegram (`t.me/DEBLACK_callorder208`) and TikTok (`@deblackcoffee`) in the footer (`src/partials/page-end.html`) and on the prize ticket (`src/spin/index.html`). The café has no Facebook page, so there is no Facebook link.
- **"In their words" (14 Dec 2026; called "What people say" until 15 Dec 2026, renamed by the user)**: homepage section between "Most ordered" and Visit. One customer quote at a time in headline type, first name and "Google" under it, and "1 / 3" and "Next". **Card look (trial, 14 Dec 2026, the user's call):** each review on a card with its stars (Seyhak 4, the others 5), the words and the reviewer's initial; two card edges peek out below like a deck. All cards share one spot, so nothing jumps. Remove `quotes-cards` from the section to go back to the big quote alone. Stars are drawn SVG (`#star` symbol in the section), never the ★ character (it comes from each device's own fonts, so it looks different everywhere; the site fonts have no star). **Auto-play** (a new quote every 7 seconds, 14 Dec 2026) was removed on 15 Dec 2026 (the user's call): only "Next" changes the quote, so "nothing loops" has one exception fewer. Without JS all quotes are listed. Concept "One big quote" picked by the user after a Behance search (carousels and pinboard collages rejected: they break "nothing moves" and "firm lines"). Structure (14 Dec 2026, the user's call, after comparing common review sections): the rating first ("4.9 ★ 17 Google reviews · Dec 2026", plain text, with the month it was read), then the quote, credited "Name · Google review", then a "Read all 17 reviews on Google" link beside "1 / 3 Next". Review photos were tried and removed (the user's call, 14 Dec 2026). The search-engine data (JSON-LD) stays without reviews or rating, on purpose: Google treats a business's own reviews as self-serving. The Visit section's "Reviews" row was removed (the section links there now). Style guide has it under Components.
- **Reviews "Ledger" look (trial, 15 Dec 2026):** a "Cards / Ledger / Ticket" switch beside "In their words" (choice kept in `localStorage`, `deblack-quotes-view`; cards stay the default and what shows without JS). Ledger lists all three reviews as rows like the "Most ordered" price list (words left, stars right, name under), with no stepping. Proposed because the auto-playing deck broke "nothing moves" and rotating quotes tend to be skipped. **Ticket** (third button, same day): each review on a Concrete stub like the prize ticket, words in headline type, stars and name past a dashed tear line with notches (`.quotes-stub`); also static. Pick one and delete the others before launch (`.quotes-ledger` / `.quotes-stub` CSS, the `is-static` rules, the switch block in `app.js`, or the card stepping code). Other ideas discussed, not built: a short quote under the drink it praises in "Most ordered" (needs reviews that name a drink), and the rating beside "Open in Google Maps" in Visit.
- Offline cache is at `deblack-street208-v124`.
- Wheel slices lighten with the prize, from near-black (10%) to white (80%). After a spin, the other slices fade.

## Spin page

After a spin, the prize ticket comes first (the wheel shrinks below it). The ticket holds the prize, validity, a live clock (NumberFlow, installed with npm; see `scripts/vendor.mjs`), a "See the menu" button and "Follow us" chips. Before a spin the page is only the headline, wheel and button.

## Hours

Monday to Saturday 7:00 AM – 6:30 PM, Sunday 10:00 AM – 6:30 PM (confirmed by the user, 9 Dec 2026). Stated on the homepage (top, Visit section, meta descriptions and the `openingHours` data for search engines) and in the footer on every page.

## Before going live

- [ ] **Owner approves the prizes and odds** (`ODDS` in `src/spin.js`). 80% comes up 0.3% of the time. The one-spin limit is bypassable with a private window.
- [ ] **Clear the reviews with their writers.** "In their words" now holds the real rating (4.9, 17 reviews, read 14 Dec 2026 from screenshots) and three real quotes: Seyhak (4 stars, cut off at "More": check the full text), Lukasz K. (Polish, Google's translation, shortened to its first clause), Ian McChesney ("Good coffee and breakfast croissants and pain au chocolat.", the first sentence of his review; only if the café still sells them). Niddy Jennifer's ("Thank you for letting me eat without thinking about money", Khmer) was tried and removed (the user's call, 14 Dec 2026). None is cleared yet. Google's terms don't allow copying reviews from Maps, so the owner asks each reviewer first ("Can we put your review on our website?"), keeps a screenshot of the yes, and gives nothing in return. Update the rating and month every month or two. (A second copy of the rating beside "Open in Google Maps" in Visit was tried and removed, 15 Dec 2026, the user's call: it repeated the one just above.)
- [ ] **Reviews mention food** (breakfast croissants, pain au chocolat, sandwiches, "they don't serve breakfast every day"), but the site lists only drinks. Ask the owner whether food is still sold and should be on the menu.
- [ ] **Check hosting settings.** Build with `npm run build` and publish `dist/`, not the repo root. Set `SITE_URL`.

Decided: the wheel page does **not** say "Bigger discounts are rarer". Don't add it back.

## Open items

- Design problems raised, not yet fixed:
  - Drink photos don't match each other. Homepage cup (`hero-cup.webp`, cut from the 896px `hero.jpeg`) was only 494px wide; it is now a 2x AI upscale (Upscayl high-fidelity model, 988px, 13 Dec 2026). The BLAƆK print came out intact. A real high-resolution original would still be better.
  - The cup in the homepage photo prints the phone number 087 754 268; the site lists +855 14 215 757. Check which is current.
  - No shop atmosphere (rating and quotes now have a section, with sample data).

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
