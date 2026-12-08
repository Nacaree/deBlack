import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const partialsDirectory = fileURLToPath(new URL('../src/partials', import.meta.url));
const pageEndFile = join(partialsDirectory, 'page-end.html');
const pageEndMarker = /^[ \t]*<!-- include:page-end -->[ \t]*$/m;

export async function renderPage(file) {
  const html = await readFile(file, 'utf8');
  if (!pageEndMarker.test(html)) return html;

  const pageEnd = await readFile(pageEndFile, 'utf8');
  return html.replace(pageEndMarker, () => pageEnd.trimEnd());
}
