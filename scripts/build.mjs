import { cp, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { partialsDirectory, renderPage } from './render-page.mjs';

const source = new URL('../src/', import.meta.url);
const output = new URL('../dist/', import.meta.url);

const siteUrl = process.env.SITE_URL ? new URL(process.env.SITE_URL) : null;
if (siteUrl && !['http:', 'https:'].includes(siteUrl.protocol)) {
  throw new Error('SITE_URL must be an HTTP or HTTPS URL.');
}

const imagePath = '/img/og-street-208.webp';
const imageUrl = siteUrl ? new URL(imagePath, siteUrl.origin).href : imagePath;
const pages = await Promise.all(['index.html', 'menu/index.html', 'spin/index.html'].map(async page => {
  const html = await renderPage(new URL(page, source));
  return {
    file: new URL(page, output),
    html: html.replace(`property="og:image" content="${imagePath}"`, `property="og:image" content="${imageUrl}"`)
  };
}));

await rm(output, { recursive: true, force: true });
// The style guide is for whoever edits the site, so it is not published.
const styleguideDirectory = fileURLToPath(new URL('styleguide', source));
await cp(source, output, { recursive: true, filter: path => path !== partialsDirectory && path !== styleguideDirectory });
await Promise.all(pages.map(({ file, html }) => writeFile(file, html)));
