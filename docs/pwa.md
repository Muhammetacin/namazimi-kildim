# Web app and PWA (Epic 09)

Published at **https://muhammetacin.github.io/namazimi-kildim/** from `main` (see [deploy.md](deploy.md)).

## Build

`pnpm build:web` = `expo export --platform web` + `scripts/build-pwa.js`, which adds:

- `manifest.webmanifest` (NK-059): name, `standalone`, portrait, theme #086347, background #F5EEE3, `start_url`/`scope` = base path, icons 192, 512 and 512 maskable.
- `<head>` tags: manifest, theme colour, `apple-touch-icon` (180), iOS web-app tags, `viewport-fit=cover`.
- `sw.js` (NK-060) from `scripts/sw-template.js`: the cache name is a hash of all exported files, the precache list is every file of this build (also the lazily loaded city data, so city search works offline).
- `404.html` = `index.html`: GitHub Pages serves it for any unknown path, so direct URLs, reloads and deep links (`/takip/2026-11-28`) open the app (NK-064).

The base path comes from `app.json` → `experiments.baseUrl` (`/namazimi-kildim`).

## Service worker (NK-060, NK-061)

- First visit: installs every file of the version and takes control without reloading the page.
- Every page is answered with the cached app shell, other files from the cache: the app starts offline, also on a deep link.
- A new deployment is checked when the app returns to the foreground. The new version installs in the background and waits; the app shows "Uygulamanın yeni sürümü hazır. — Yenile". "Yenile" activates it, the page reloads once and old caches are deleted.
- Development (`expo start`) registers no service worker.

## Data in the browser (NK-061, NK-017)

- Records and settings are in IndexedDB; the app asks for persistent storage (`navigator.storage.persist()`).
- Safari deletes the data of a website that was not opened for 7 days (ITP), unless the site is installed on the home screen. The app cannot prevent this; Ayarlar → "Verileri dışa aktar" makes a backup file, "Verileri içe aktar" restores it. This is a documented limitation, checked on a device in NK-076; it cannot be reproduced in automation (it needs seven days without a visit).

## Installation (NK-062)

- Chromium browsers (Android Chrome, desktop Chrome/Edge): Ayarlar shows "Uygulamayı yükle" when the browser offers it.
- iOS Safari: Ayarlar explains "Paylaş → Ana Ekrana Ekle" (iOS has no install prompt).
- An installed app (standalone) shows neither.

## No reminders on the web

See [pwa-notifications.md](pwa-notifications.md).

## Icons (NK-075)

Source: `scripts/generate-icons.py` (the welcome dial with a check mark). Rendered PNGs: `assets/images` (iOS 1024, Android adaptive foreground/monochrome, splash, favicon) and `public/icons` (192, 512, maskable 512, apple-touch-icon 180).
