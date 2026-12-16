#!/usr/bin/env node
/**
 * Turns this checkout into the preview build of an epic branch (CI only,
 * never committed): the web app under <base>/preview/, and an Android app
 * with its own id and name, so it installs next to the released app.
 * Run with EXPO_PUBLIC_APP_VARIANT=preview for the build itself (separate
 * IndexedDB database and service-worker caches).
 * Usage (from the repository root): node scripts/preview-variant.js
 */
const fs = require('node:fs');
const path = require('node:path');

const file = path.resolve('app.json');
const config = JSON.parse(fs.readFileSync(file, 'utf8'));
const app = config.expo;
app.name = `${app.name} (test)`;
app.scheme = `${app.scheme}-preview`;
app.android.package = `${app.android.package}.preview`;
app.ios.bundleIdentifier = `${app.ios.bundleIdentifier}.preview`;
// The widget reads its data from the App Group of the app's own id (NK-093).
app.ios.entitlements['com.apple.security.application-groups'] = [
  `group.${app.ios.bundleIdentifier}`,
];
app.experiments.baseUrl = `${app.experiments.baseUrl.replace(/\/$/, '')}/preview`;
fs.writeFileSync(file, `${JSON.stringify(config, null, 2)}\n`);
console.log(
  `Preview: ${app.name}, ${app.android.package}, ${app.experiments.baseUrl}`,
);
