#!/usr/bin/env node
/**
 * Post-processes the web export (NK-059–NK-063):
 * - web app manifest with the base path of the deployment,
 * - <head> tags for the manifest, theme colour and iOS home-screen icon,
 * - a service worker whose precache list and cache name come from this
 *   build (content hash), so every deployment is a new, complete version,
 * - 404.html = index.html, so deep links and reloads work on GitHub Pages.
 * Usage: node scripts/build-pwa.js [dist]
 */
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const dist = path.resolve(process.argv[2] ?? 'dist');
const app = require('../app.json').expo;
const base = `${(app.experiments?.baseUrl ?? '').replace(/\/$/, '')}/`;
// EXPO_PUBLIC_APP_VARIANT=preview: the test build of an epic branch,
// served under <base>preview/ next to the released app (2026-12-01).
const preview = process.env.EXPO_PUBLIC_APP_VARIANT === 'preview';
const THEME = '#086347';
const BACKGROUND = '#F5EEE3';

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const manifest = {
  name: app.name,
  short_name: app.name,
  description: 'Vaktini bil, ibadetini takip et.',
  lang: 'tr',
  dir: 'auto',
  start_url: base,
  scope: base,
  display: 'standalone',
  orientation: 'portrait',
  background_color: BACKGROUND,
  theme_color: THEME,
  icons: [
    {
      src: `${base}icons/icon-192.png`,
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: `${base}icons/icon-512.png`,
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: `${base}icons/maskable-512.png`,
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
};
fs.writeFileSync(
  path.join(dist, 'manifest.webmanifest'),
  `${JSON.stringify(manifest, null, 2)}\n`,
);

const head = [
  `<link rel="manifest" href="${base}manifest.webmanifest" />`,
  `<meta name="theme-color" content="${THEME}" />`,
  `<meta name="description" content="${manifest.description}" />`,
  `<link rel="apple-touch-icon" href="${base}icons/apple-touch-icon.png" />`,
  '<meta name="apple-mobile-web-app-capable" content="yes" />',
  '<meta name="mobile-web-app-capable" content="yes" />',
  `<meta name="apple-mobile-web-app-title" content="${app.name}" />`,
  '<meta name="apple-mobile-web-app-status-bar-style" content="default" />',
].join('\n    ');
const indexPath = path.join(dist, 'index.html');
let index = fs.readFileSync(indexPath, 'utf8');
index = index
  .replace('<html lang="en">', '<html lang="tr">')
  // viewport-fit=cover lets the safe-area insets work in the installed PWA.
  .replace('shrink-to-fit=no', 'shrink-to-fit=no, viewport-fit=cover')
  .replace('</head>', `    ${head}\n  </head>`);
if (!index.includes('rel="manifest"'))
  throw new Error('index.html: no </head>');
fs.writeFileSync(indexPath, index);
// GitHub Pages only uses the top-level 404.html: an unknown address under
// the preview goes to the preview instead of opening the released app.
const toPreview = preview
  ? ''
  : `<script>if (location.pathname.indexOf(${JSON.stringify(
      `${base}preview/`,
    )}) === 0) location.replace(${JSON.stringify(`${base}preview/`)});</script>\n    `;
fs.writeFileSync(
  path.join(dist, '404.html'),
  index.replace('<head>', `<head>\n    ${toPreview}`),
);

// Precache everything except the source maps, metadata and the SW itself.
const files = walk(dist)
  .map((file) => path.relative(dist, file).split(path.sep).join('/'))
  .filter(
    (file) => !/(^|\/)(sw\.js|metadata\.json|404\.html)$|\.map$/.test(file),
  )
  .sort();
const hash = crypto.createHash('sha256');
for (const file of files)
  hash.update(file).update(fs.readFileSync(path.join(dist, file)));
const version = hash.digest('hex').slice(0, 12);
const template = fs.readFileSync(require.resolve('./sw-template.js'), 'utf8');
const list = JSON.stringify(
  files.map((file) => (file === 'index.html' ? '' : file)),
);
const sw = template
  .replace("'__VERSION__'", JSON.stringify(version))
  .replace("'__BASE__'", JSON.stringify(base))
  .replace("'__SKIP__'", JSON.stringify(preview ? '' : `${base}preview/`))
  .replace("'__PREFIX__'", JSON.stringify(preview ? 'nkp-' : 'nk-'))
  .replace('= __FILES__.map', `= ${list}.map`);
for (const placeholder of [
  "'__VERSION__'",
  "'__BASE__'",
  "'__SKIP__'",
  "'__PREFIX__'",
  '= __FILES__.map',
])
  if (sw.includes(placeholder)) throw new Error(`sw.js: ${placeholder} left`);
fs.writeFileSync(path.join(dist, 'sw.js'), sw);
fs.writeFileSync(
  path.join(dist, 'version.json'),
  `${JSON.stringify({ version })}\n`,
);
console.log(
  `PWA: ${files.length} files precached, version ${version}, base ${base}`,
);
