import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const root = resolve(process.argv[2] || '.');
const port = Number(process.env.PORT || 4173);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
};

createServer(async (request, response) => {
  try {
    const { pathname, search } = new URL(request.url, 'http://localhost');
    const file = resolve(root, `.${decodeURIComponent(pathname)}`);
    if (file !== root && !file.startsWith(root + sep)) throw new Error('Unknown path');

    const isDirectory = (await stat(file)).isDirectory();
    if (isDirectory && !pathname.endsWith('/')) {
      response.writeHead(308, { Location: `${pathname}/${search}` }).end();
      return;
    }

    const target = isDirectory ? resolve(file, 'index.html') : file;
    if (!(await stat(target)).isFile() || !types[extname(target)]) throw new Error('Unknown file');
    response.writeHead(200, { 'Content-Type': types[extname(target)] });
    if (request.method === 'HEAD') response.end();
    else createReadStream(target).pipe(response);
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Page not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Local  http://127.0.0.1:${port}`));
