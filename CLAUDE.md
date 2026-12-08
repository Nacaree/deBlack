# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

Static, framework-free website for DE BLACK Coffee (Street 208, Phnom Penh): a homepage, a searchable/filterable drinks menu, and offline menu access via a service worker (installable PWA). Requires Node.js 24; there are no npm dependencies.

## Commands

```sh
npm run dev            # serve src/ at http://127.0.0.1:4173 (PORT env overrides)
npm run check          # syntax-check JS (node --check); there is no test suite or linter
npm run build          # regenerate dist/ from src/
npm run dev -- dist    # preview the built output
SITE_URL=https://example.com npm run build   # absolute og:image URL for social previews
```

## Architecture

- `src/` is the site source; `dist/` is generated (wiped and recreated on every build — never edit it).
- **Partials:** pages include the shared footer + install banner via a line containing only `<!-- include:page-end -->`, which `scripts/render-page.mjs` replaces with `src/partials/page-end.html`. Both the dev server (when serving `src/`) and the build use this renderer; `src/partials/` is never served or copied to `dist/`. Only the pages listed in `scripts/build.mjs` (`index.html`, `menu/index.html`, `spin/index.html`) are rendered — add new pages there too.
- **Build** (`scripts/build.mjs`) copies `src/` to `dist/`, writes the rendered pages, and rewrites `og:image` to an absolute URL when `SITE_URL` is set (it matches the literal `property="og:image" content="/img/hero-street-208.webp"`).
- **`src/app.js`** is shared by both pages: menu filtering/search (driven by `.menu-section`/`.menu-drink` markup, `data-category` links tied to URL hash, `.menu-search`, `#menu-empty`, `#menu-status`, `data-reset-menu`) and the PWA install prompt (`.install-prompt`, `data-install`, `data-dismiss`) plus service worker registration. Menu content and prices live as HTML in `src/menu/index.html`.
- **`src/sw.js`** precaches an explicit `OFFLINE_FILES` list under a versioned `CACHE` name. When adding/renaming/changing any cached asset, update that list and bump the cache version (e.g. `deblack-street208-v1` → `v2`); old `deblack-*` caches are deleted on activate.
- **`/spin/`** is a once-a-day discount wheel (`src/spin.js`): slice order and weighted `ODDS` are constants at the top, the date and 10:00 PM cutoff use Phnom Penh time, and the one-spin limit is only `localStorage` (bypassable; there is no server). Terms are also written in `src/spin/index.html`.
- `src/styles.css` styles all pages. Fonts are self-hosted in `src/fonts/` (OFL licenses alongside); map uses OpenStreetMap data.

## Deploy

Build command `npm run build`, publish `dist/` at the domain root, with `SITE_URL` set to that origin.
