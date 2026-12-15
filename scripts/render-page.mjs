import { readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const partialsDirectory = fileURLToPath(new URL('../src/partials', import.meta.url));
const sourceDirectory = fileURLToPath(new URL('../src', import.meta.url));
const stringsDirectory = fileURLToPath(new URL('../src/i18n', import.meta.url));

// Pages that have a Khmer version at /km/…. Links to them are rewritten on Khmer pages.
export const localizedRoutes = ['/', '/menu/', '/spin/'];

// A line holding only <!-- include:name --> is replaced by src/partials/name.html.
const includeMarker = /^[ \t]*<!-- include:([a-z-]+) -->[ \t]*$/gm;
// {{key}} is the text in the page's language; {{dual:key}} adds the English under the Khmer;
// {{km:key}} is always the Khmer (for the two-language 404 page).
const textMarker = /\{\{(?:(dual|km):)?([a-zA-Z0-9.-]+)\}\}/g;
// Shown only once the Khmer text is checked (src/i18n/km.json "reviewed").
const reviewedOnly = /^[ \t]*<!-- if-reviewed -->\n([\s\S]*?)^[ \t]*<!-- \/if-reviewed -->\n/gm;

// The words of the site, read fresh on each render so edits show up in the dev server.
// Both files must have the same keys, or the render fails: nothing ships half-translated.
export async function loadStrings() {
  const [en, km] = await Promise.all(['en', 'km'].map(async lang =>
    JSON.parse(await readFile(join(stringsDirectory, `${lang}.json`), 'utf8'))));
  const { reviewed = false, rielPerDollar, ...kmText } = km;
  const missing = [
    ...Object.keys(en).filter(key => !(key in kmText)).map(key => `km.json lacks "${key}"`),
    ...Object.keys(kmText).filter(key => !(key in en)).map(key => `en.json lacks "${key}"`)
  ];
  if (missing.length) throw new Error(`src/i18n: ${missing.join(', ')}`);
  if (!(rielPerDollar > 0)) throw new Error('src/i18n/km.json needs "rielPerDollar".');
  return { en, km: kmText, reviewed, rielPerDollar };
}

export async function renderPage(file, lang = 'en') {
  const path = file instanceof URL ? fileURLToPath(file) : file;
  const strings = await loadStrings();
  const route = routeOf(path);
  const localized = localizedRoutes.includes(route);
  if (lang === 'km' && !localized) throw new Error(`${route} has no Khmer version.`);

  let html = await readFile(path, 'utf8');
  const names = [...new Set([...html.matchAll(includeMarker)].map(match => match[1]))];
  const partials = Object.fromEntries(await Promise.all(names.map(async name =>
    [name, (await readFile(join(partialsDirectory, `${name}.html`), 'utf8')).trimEnd()])));
  html = html.replace(includeMarker, (_, name) => partials[name]);

  html = html.replace(reviewedOnly, (_, inner) => strings.reviewed ? inner : '');
  html = html.replace(textMarker, (marker, kind, key) => {
    const english = strings.en[key];
    if (english === undefined) throw new Error(`${relative(sourceDirectory, path)}: no text for ${marker}`);
    if (kind === 'km') return strings.km[key];
    if (lang === 'en') return english;
    return kind === 'dual' ? `${strings.km[key]}<span class="name-en" lang="en">${english}</span>` : strings.km[key];
  });

  if (lang === 'km') {
    html = html.replace('<html lang="en">', '<html lang="km">');
    // Internal page links go to the Khmer page; files (/img/…, /styles.css) stay where they are.
    html = html.replace(/href="\/(menu\/|spin\/)?(#[^"]*)?"/g, (_, page = '', hash = '') => `href="/km/${page}${hash}"`);
    // Riel under each dollar price.
    html = html.replace(/>\$(\d+(?:\.\d\d)?)<\/span>/g, (_, dollars) =>
      `>$${dollars}<span class="price-riel">${riel(Number(dollars), strings.rielPerDollar)}</span></span>`);
    html = html.replace('<link rel="preload" href="/fonts/nunito-sans-700.woff2"',
      '<link rel="preload" href="/fonts/kantumruy-pro.woff2" as="font" type="font/woff2" crossorigin>\n  <link rel="preload" href="/fonts/nunito-sans-700.woff2"');
    if (!strings.reviewed) html = html.replace('<meta name="theme-color"', '<meta name="robots" content="noindex">\n  <meta name="theme-color"');
  }

  // After the link rewrite, so the switch's own link keeps its language.
  const switchLink = languageSwitch(route, lang, localized);
  html = html.replace(/^([ \t]*)<!-- lang-switch -->\n/m, (_, indent) => switchLink ? `${indent}${switchLink}\n` : '');

  if (localized && strings.reviewed) {
    const alternates = [
      `<link rel="alternate" hreflang="en" href="${route}">`,
      `<link rel="alternate" hreflang="km" href="/km${route}">`,
      `<link rel="alternate" hreflang="x-default" href="${route}">`,
      `<meta property="og:locale" content="${lang === 'km' ? 'km_KH' : 'en_US'}">`
    ].join('\n  ');
    html = html.replace('<link rel="icon"', `${alternates}\n  <link rel="icon"`);
  }

  return markCurrentPage(html, lang === 'km' ? `/km${route}` : route);
}

// The page's address in English: src/menu/index.html → /menu/.
function routeOf(path) {
  const page = relative(sourceDirectory, path).split(sep).join('/');
  return '/' + page.replace(/(^|\/)index\.html$/, '$1');
}

function riel(dollars, rate) {
  return `${(Math.round(dollars * rate / 100) * 100).toLocaleString('en-US')}៛`;
}

// "EN / ខ្មែរ": the page's language as plain text, the other a link to the same page in it.
function languageSwitch(route, lang, show) {
  if (!show) return '';
  const english = lang === 'en' ? '<span lang="en">EN</span>' : `<a href="${route}" lang="en" hreflang="en">EN</a>`;
  const khmer = lang === 'km' ? '<span lang="km">ខ្មែរ</span>' : `<a href="/km${route}" lang="km" hreflang="km">ខ្មែរ</a>`;
  return `<span class="lang-switch">${english}<span aria-hidden="true">/</span>${khmer}</span>`;
}

// In the header, the nav link to the page being rendered gets aria-current="page".
// Only bare <a href="..."> tags match, so the logo and language links (which have more attributes) are never marked.
function markCurrentPage(html, route) {
  return html.replace(/<header class="site-header">[\s\S]*?<\/header>/, header =>
    header.replace(`<a href="${route}">`, `<a href="${route}" aria-current="page">`));
}
