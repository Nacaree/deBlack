import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { partialsDirectory, renderPage } from './render-page.mjs';
import { resolveVendor } from './vendor.mjs';

const sourceRoot = fileURLToPath(new URL('../src', import.meta.url));
const root = resolve(process.argv[2] || sourceRoot);
const stringsDirectory = resolve(sourceRoot, 'i18n');
const port = Number(process.env.PORT || 4173);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2'
};

async function handle(request, response) {
  try {
    const { pathname, search } = new URL(request.url, 'http://localhost');
    // When serving src/, /km/… is the Khmer render of the same page (the build writes it to dist/km/).
    const khmer = root === sourceRoot && /^\/km(\/|$)/.test(pathname);
    const sourcePath = khmer ? pathname.slice(3) || '/' : pathname;
    // /vendor/ files come from node_modules when serving src/ (the build copies them into dist/).
    const vendorFile = root === sourceRoot && !khmer ? resolveVendor(decodeURIComponent(pathname)) : null;
    const file = vendorFile ?? resolve(root, `.${decodeURIComponent(sourcePath)}`);
    if (!vendorFile && file !== root && !file.startsWith(root + sep)) throw new Error('Unknown path');
    for (const hidden of [partialsDirectory, stringsDirectory]) {
      if (file === hidden || file.startsWith(hidden + sep)) throw new Error('Unknown path');
    }

    const isDirectory = (await stat(file)).isDirectory();
    if (isDirectory && !pathname.endsWith('/')) {
      response.writeHead(308, { Location: `${pathname}/${search}`, 'Content-Length': 0 }).end();
      return;
    }

    const target = isDirectory ? resolve(file, 'index.html') : file;
    const extension = extname(target);
    const contentType = types[extension];
    const details = await stat(target);
    if (!details.isFile() || !contentType || (khmer && extension !== '.html')) throw new Error('Unknown file');

    // Every response states its length. Some tunnels (Tunnelmole) answer
    // 502 Bad Gateway when a response is sent in chunks instead.
    if (request.method !== 'HEAD' && root === sourceRoot && extension === '.html') {
      const html = await renderPage(target, khmer ? 'km' : 'en');
      response.writeHead(200, { 'Content-Type': contentType, 'Content-Length': Buffer.byteLength(html) }).end(html);
      return;
    }

    response.writeHead(200, { 'Content-Type': contentType, 'Content-Length': details.size });
    if (request.method === 'HEAD') response.end();
    else createReadStream(target).pipe(response);
  } catch {
    // A missing page gets the site's 404 page, as most hosts serve /404.html; anything else, plain text.
    const wantsPage = (request.headers.accept || '').includes('text/html');
    const page = wantsPage && await (root === sourceRoot ? renderPage(resolve(root, '404.html')) : readFile(resolve(root, '404.html'), 'utf8')).catch(() => null);
    const [text, type] = page ? [page, types['.html']] : ['Page not found', 'text/plain; charset=utf-8'];
    response.writeHead(404, { 'Content-Type': type, 'Content-Length': Buffer.byteLength(text) }).end(request.method === 'HEAD' ? undefined : text);
  }
}

// Answer on both loopback addresses: tools like tunnels connect to "localhost",
// which can resolve to ::1. Neither address is reachable from other machines.
createServer(handle).listen(port, '127.0.0.1', () => console.log(`Local  http://127.0.0.1:${port}`));
createServer(handle).listen(port, '::1').on('error', () => {
  // No IPv6 on this machine; 127.0.0.1 alone is enough.
});
