# DE BLACK Coffee

A static site for DE BLACK Coffee in Phnom Penh, with a searchable drinks menu, directions, and offline menu access.

## Develop locally

Use Node.js 24. The project has no npm dependencies.

```sh
npm run dev
```

Open [localhost:4173](http://127.0.0.1:4173).

## Project structure

- `src/` holds the website. Edit `src/index.html` for the homepage, `src/menu/index.html` for drinks and prices, and `src/styles.css` for both pages.
- `src/spin/index.html` and `src/spin.js` are the daily discount wheel at `/spin/`. Prizes and odds are at the top of `src/spin.js`.
- `src/partials/page-end.html` holds the shared footer.
- `src/styleguide/index.html` is the design system: colors, type, spacing and components, at [localhost:4173/styleguide/](http://127.0.0.1:4173/styleguide/). It is not published.
- `scripts/` holds the build and local preview tools.
- `dist/` is the generated output. Each build recreates it from `src/`.

## Check and build

```sh
npm run check
npm run build
npm run dev -- dist
```

## Deploy

Use `npm run build` as the build command and publish `dist/` at the root of the site’s domain. Set `SITE_URL` to that origin during the build so social previews use an absolute image URL. If you change the offline cache or any of its assets, update the cache version in `src/sw.js`.

The map uses [OpenStreetMap data](https://www.openstreetmap.org/copyright). Font licenses are in `src/fonts/`.
