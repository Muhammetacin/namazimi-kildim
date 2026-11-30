#!/usr/bin/env node
/**
 * Performance budget of the web export (NK-067, owner decision 2026-11-30):
 * start JavaScript ≤ 450 KB gzip; the lazily loaded city data ≤ 2.5 MB gzip.
 * Usage: node scripts/check-budget.js [dist]
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const dist = path.resolve(process.argv[2] ?? 'dist');
const dir = path.join(dist, '_expo/static/js/web');
const KB = 1024;
const BUDGET = { start: 450 * KB, cities: 2.5 * KB * KB };

let start = 0;
let cities = 0;
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) {
  const size = zlib.gzipSync(fs.readFileSync(path.join(dir, file)), {
    level: 9,
  }).length;
  if (file.startsWith('cities-data-')) cities += size;
  else start += size;
}
const kb = (n) => `${(n / KB).toFixed(0)} KB`;
console.log(
  `Start JS ${kb(start)} gzip (budget ${kb(BUDGET.start)}); city data ${kb(cities)} gzip (budget ${kb(BUDGET.cities)})`,
);
const over = [];
if (start > BUDGET.start) over.push('start JS');
if (cities === 0)
  over.push('city data chunk missing: it must stay lazily loaded');
if (cities > BUDGET.cities) over.push('city data');
if (over.length) {
  console.error(`Over budget: ${over.join(', ')}`);
  process.exit(1);
}
