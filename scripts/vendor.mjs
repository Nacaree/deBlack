import { readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

// Browser libraries installed with npm. The page loads them from /vendor/<name>/;
// the dev server serves those paths straight from node_modules, and the build
// copies the files into dist/vendor/.
export const vendorPackages = [
  { name: 'number-flow', directory: 'dist', files: name => name.endsWith('.mjs'), license: 'LICENSE.md' }
];

const nodeModules = new URL('../node_modules/', import.meta.url);

export function packageDirectory({ name, directory }) {
  return fileURLToPath(new URL(`${name}/${directory}/`, nodeModules));
}

export function licenseFile({ name, license }) {
  return fileURLToPath(new URL(`${name}/${license}`, nodeModules));
}

// The files a package publishes to /vendor/<name>/, or an error that says to install.
export async function vendorFiles(item) {
  try {
    return (await readdir(packageDirectory(item))).filter(item.files);
  } catch {
    throw new Error(`${item.name} is not installed. Run npm install first.`);
  }
}

// Maps a request like /vendor/number-flow/lite.mjs to its file in node_modules.
export function resolveVendor(pathname) {
  const match = /^\/vendor\/([^/]+)\/([^/]+)$/.exec(pathname);
  const item = match && vendorPackages.find(({ name }) => name === match[1]);
  if (!item || !item.files(match[2])) return null;
  return packageDirectory(item) + match[2];
}
