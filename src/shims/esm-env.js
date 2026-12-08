// Stand-in for the esm-env package, which NumberFlow imports. The real package
// picks its answers through package.json conditions that a browser can't read,
// and this site only runs in browsers, so the answers are fixed here.
// spin/index.html points the name "esm-env" at this file with an import map.
export const BROWSER = true;
export const DEV = false;
export const NODE = false;
