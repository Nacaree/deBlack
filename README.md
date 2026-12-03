# DE BLACK Coffee

A static site for DE BLACK Coffee in Phnom Penh, with a searchable drinks menu, directions, and offline menu access.

## Develop locally

Use Node.js 24. The project has no npm dependencies.

```sh
npm run dev
```

Open [localhost:4173](http://127.0.0.1:4173). Edit `index.html` for the homepage, `menu/index.html` for drinks and prices, and `styles.css` for both pages.

## Check and build

```sh
npm run check
npm run build
npm run dev -- dist
```

GitHub Actions checks JavaScript syntax and builds the site on pull requests and pushes to `main`.

## Deploy

Use `npm run build` as the build command and publish `dist/` at the root of the site’s domain. Set `SITE_URL` to that origin during the build so social previews use an absolute image URL. If you change the offline cache or any of its assets, update the cache version in `sw.js`.

The map uses [OpenStreetMap data](https://www.openstreetmap.org/copyright). Font licenses are in `fonts/`.
