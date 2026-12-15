import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { loadStrings, localizedRoutes, partialsDirectory, renderPage } from './render-page.mjs';
import { licenseFile, packageDirectory, vendorFiles, vendorPackages } from './vendor.mjs';

const source = new URL('../src/', import.meta.url);
const output = new URL('../dist/', import.meta.url);

const siteUrl = process.env.SITE_URL ? new URL(process.env.SITE_URL) : null;
if (siteUrl && !['http:', 'https:'].includes(siteUrl.protocol)) {
  throw new Error('SITE_URL must be an HTTP or HTTPS URL.');
}

const imagePath = '/img/og-street-208.webp';
const imageUrl = siteUrl ? new URL(imagePath, siteUrl.origin).href : imagePath;
const pageFiles = ['index.html', 'menu/index.html', 'spin/index.html', '404.html'];
// Each page in English, and the localized ones again in Khmer under /km/.
const renders = [
  ...pageFiles.map(page => ({ page, lang: 'en', out: page })),
  ...pageFiles.filter(page => localizedRoutes.includes('/' + page.replace(/index\.html$/, '')))
    .map(page => ({ page, lang: 'km', out: `km/${page}` }))
];
const pages = await Promise.all(renders.map(async ({ page, lang, out }) => {
  let html = await renderPage(new URL(page, source), lang);
  html = html.replace(`property="og:image" content="${imagePath}"`, `property="og:image" content="${imageUrl}"`);
  // hreflang links must be absolute to count; they are root-relative without SITE_URL.
  if (siteUrl) html = html.replace(/(<link rel="alternate" hreflang="[^"]+" href=")\//g, `$1${siteUrl.origin}/`);
  return { file: new URL(out, output), html };
}));
if (!(await loadStrings()).reviewed) {
  console.warn('Khmer pages are built under /km/ but kept out of search engines (noindex, no hreflang) until src/i18n/km.json says "reviewed": true.');
}

await rm(output, { recursive: true, force: true });
// The style guide is for whoever edits the site, so it is not published.
const styleguideDirectory = fileURLToPath(new URL('styleguide', source));
const stringsDirectory = fileURLToPath(new URL('i18n', source));
await cp(source, output, { recursive: true, filter: path => ![partialsDirectory, styleguideDirectory, stringsDirectory].includes(path) });
await Promise.all(pages.map(async ({ file, html }) => {
  await mkdir(new URL('.', file), { recursive: true });
  await writeFile(file, html);
}));

// Browser libraries from node_modules, with their licenses.
for (const item of vendorPackages) {
  const folder = new URL(`vendor/${item.name}/`, output);
  await mkdir(folder, { recursive: true });
  for (const name of await vendorFiles(item)) await copyFile(packageDirectory(item) + name, new URL(name, folder));
  await copyFile(licenseFile(item), new URL('LICENSE.md', folder));
}

// Every file the service worker saves for offline use must exist, or it fails to install.
// This catches a library update that renamed one of its files.
const worker = await readFile(new URL('sw.js', output), 'utf8');
const offlineFiles = [...worker.match(/OFFLINE_FILES = \[([\s\S]*?)\]/)[1].matchAll(/'([^']+)'/g)].map(match => match[1]);
const missing = [];
for (const path of offlineFiles) {
  const file = new URL(`.${path}${path.endsWith('/') ? 'index.html' : ''}`, output);
  await readFile(file).catch(() => missing.push(path));
}
if (missing.length) throw new Error(`OFFLINE_FILES in src/sw.js lists files the build doesn't have: ${missing.join(', ')}`);
