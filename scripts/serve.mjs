import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { partialsDirectory, renderPage } from './render-page.mjs';
import { resolveVendor } from './vendor.mjs';

const sourceRoot = fileURLToPath(new URL('../src', import.meta.url));
const root = resolve(process.argv[2] || sourceRoot);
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
    // /vendor/ files come from node_modules when serving src/ (the build copies them into dist/).
    const vendorFile = root === sourceRoot ? resolveVendor(decodeURIComponent(pathname)) : null;
    const file = vendorFile ?? resolve(root, `.${decodeURIComponent(pathname)}`);
    if (!vendorFile && file !== root && !file.startsWith(root + sep)) throw new Error('Unknown path');
    if (file === partialsDirectory || file.startsWith(partialsDirectory + sep)) throw new Error('Unknown path');

    const isDirectory = (await stat(file)).isDirectory();
    if (isDirectory && !pathname.endsWith('/')) {
      response.writeHead(308, { Location: `${pathname}/${search}`, 'Content-Length': 0 }).end();
      return;
    }

    const target = isDirectory ? resolve(file, 'index.html') : file;
    const extension = extname(target);
    const contentType = types[extension];
    const details = await stat(target);
    if (!details.isFile() || !contentType) throw new Error('Unknown file');

    // Every response states its length. Some tunnels (Tunnelmole) answer
    // 502 Bad Gateway when a response is sent in chunks instead.
    if (request.method !== 'HEAD' && root === sourceRoot && extension === '.html') {
      const html = await renderPage(target);
      response.writeHead(200, { 'Content-Type': contentType, 'Content-Length': Buffer.byteLength(html) }).end(html);
      return;
    }

    response.writeHead(200, { 'Content-Type': contentType, 'Content-Length': details.size });
    if (request.method === 'HEAD') response.end();
    else createReadStream(target).pipe(response);
  } catch {
    const text = 'Page not found';
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8', 'Content-Length': Buffer.byteLength(text) }).end(text);
  }
}

// Answer on both loopback addresses: tools like tunnels connect to "localhost",
// which can resolve to ::1. Neither address is reachable from other machines.
createServer(handle).listen(port, '127.0.0.1', () => console.log(`Local  http://127.0.0.1:${port}`));
createServer(handle).listen(port, '::1').on('error', () => {
  // No IPv6 on this machine; 127.0.0.1 alone is enough.
});
