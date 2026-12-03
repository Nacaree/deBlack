import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

const files = [
  'index.html', 'menu', 'styles.css', 'app.js', 'sw.js', 'manifest.webmanifest',
  'favicon.svg', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'img', 'fonts'
];

const siteUrl = process.env.SITE_URL ? new URL(process.env.SITE_URL) : null;
if (siteUrl && !['http:', 'https:'].includes(siteUrl.protocol)) {
  throw new Error('SITE_URL must be an HTTP or HTTPS URL.');
}

await mkdir('dist', { recursive: true });
await Promise.all(files.map(file => cp(file, `dist/${file}`, { recursive: true })));

if (siteUrl) {
  const imagePath = '/img/hero-street-208.webp';
  const imageUrl = new URL(imagePath, siteUrl.origin).href;
  for (const page of ['dist/index.html', 'dist/menu/index.html']) {
    const html = await readFile(page, 'utf8');
    await writeFile(page, html.replace(`property="og:image" content="${imagePath}"`, `property="og:image" content="${imageUrl}"`));
  }
}
