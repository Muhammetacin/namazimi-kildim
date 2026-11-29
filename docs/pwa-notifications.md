# Notifications in the browser and the PWA (NK-057)

## Constraints

- **Scheduled notifications need web push.** A page can only show a notification while it runs. To show one at a fixed time while the page is closed, a server must send a push message (Push API + service worker). That needs a server and a push subscription per device, which conflicts with the principle "no account, no cloud storage".
- **The Notification Triggers API** (scheduled local notifications in the browser) was an experiment in Chromium and was not shipped. There is no standard way to schedule a local notification in a browser.
- **Timers in an open tab are not reliable:** browsers throttle or freeze background tabs; on phones the tab is suspended as soon as the screen locks.
- **iOS/iPadOS (Safari 16.4+):** web push works only for a PWA added to the home screen, and again only with a server.

## Decision (owner, 2026-11-29)

The web and PWA versions send **no reminders**. Ayarlar and the Bildirimler screen say so plainly: "Hatırlatmalar yalnızca iOS ve Android uygulamasında çalışır; tarayıcıda bildirim gönderilmez." The notification preferences can still be edited (they are part of the backup file) but have no effect in the browser.

## Effect on other tickets

- NK-058: web tests cover the information text and that nothing is scheduled; no browser permission prompt is shown.
- Epic 09 (PWA): no push service, no service-worker notification code; the PWA scope stays offline data and installation.

## Evidence

The web adapter (`src/infrastructure/notifications/notifications.web.ts`) reports `unsupported` and never asks the browser for a permission; `tests/reminders.test.tsx` checks the text and that nothing is scheduled. A manual check in browsers is part of the browser tests in NK-064.
