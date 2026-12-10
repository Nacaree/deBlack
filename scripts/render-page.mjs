import { readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const partialsDirectory = fileURLToPath(new URL('../src/partials', import.meta.url));
const sourceDirectory = fileURLToPath(new URL('../src', import.meta.url));

// A line holding only <!-- include:name --> is replaced by src/partials/name.html.
const includeMarker = /^[ \t]*<!-- include:([a-z-]+) -->[ \t]*$/gm;

export async function renderPage(file) {
  const path = file instanceof URL ? fileURLToPath(file) : file;
  const html = await readFile(path, 'utf8');
  const names = [...new Set([...html.matchAll(includeMarker)].map(match => match[1]))];
  if (!names.length) return html;

  const partials = Object.fromEntries(await Promise.all(names.map(async name =>
    [name, (await readFile(join(partialsDirectory, `${name}.html`), 'utf8')).trimEnd()])));
  return html.replace(includeMarker, (_, name) => name === 'site-header' ? markCurrentPage(partials[name], path) : partials[name]);
}

// In the header, the nav link to the page being rendered gets aria-current="page".
// Only bare <a href="..."> tags match, so the logo link (which has a class) is never marked.
function markCurrentPage(header, path) {
  const page = relative(sourceDirectory, path).split(sep).join('/');
  const route = '/' + page.replace(/(^|\/)index\.html$/, '$1');
  return header.replace(`<a href="${route}">`, `<a href="${route}" aria-current="page">`);
}
