#!/usr/bin/env node
/**
 * Serves a web export like GitHub Pages does (NK-063, NK-064): under the
 * base path from app.json, unknown paths get 404.html with status 404.
 * Usage: node scripts/serve-pages.js [dist] [port]
 */
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const dist = path.resolve(process.argv[2] ?? 'dist');
const port = Number(process.argv[3] ?? 8765);
const base = `${(require('../app.json').expo.experiments?.baseUrl ?? '').replace(/\/$/, '')}/`;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.wav': 'audio/wav',
};

http
  .createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    let file = null;
    if (url.pathname.startsWith(base)) {
      const rel =
        decodeURIComponent(url.pathname.slice(base.length)) || 'index.html';
      const full = path.join(dist, rel);
      if (
        full.startsWith(dist) &&
        fs.existsSync(full) &&
        fs.statSync(full).isFile()
      )
        file = full;
      else if (fs.existsSync(path.join(full, 'index.html')))
        file = path.join(full, 'index.html');
    }
    const status = file ? 200 : 404;
    file ??= path.join(dist, '404.html');
    res.writeHead(status, {
      'Content-Type': TYPES[path.extname(file)] ?? 'application/octet-stream',
      // Like GitHub Pages: short caching; the service worker does the rest.
      'Cache-Control': 'max-age=0, must-revalidate',
    });
    fs.createReadStream(file).pipe(res);
  })
  .listen(port, () =>
    console.log(`Serving ${dist} at http://localhost:${port}${base}`),
  );
