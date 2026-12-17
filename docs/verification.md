# Foundation verification

- CI: frozen pnpm install, lint, formatting, typecheck, Jest, web export and native JS export.
- Android: build release APK, install on emulator, launch and verify application title.
- iOS: build unsigned release for simulator, install, launch and verify process remains running.
- The initial CI run with the committed lockfile passed lint, typecheck, Jest and web export. Final CI and simulator results must be confirmed on the final PR head before merge.
- GitHub Free private repository: main is not protected. Owner explicitly waived server-enforced protection on 2026-11-27; manual verification of all final CI jobs and review remains mandatory.

## Epic 02 coverage and gaps

- Covered by CI on the PR head: lint, formatting, type check, Jest (tokens, WCAG contrast, component accessibility props, icon geometry, stepper states, tab configuration), web export, native JS bundles and Android/iOS startup smoke.
- Not covered by any job: visual comparison with Final Design v1.3 at 390 px on a real screen, VoiceOver/TalkBack traversal, web refresh and deep links, flag emoji rendering on Windows browsers and RTL layout. The screens are still placeholders; these checks are tracked in NK-036, NK-049, NK-064 and NK-067, or done on a device by the owner.

## Epic 03 coverage and gaps

What runs where:

| Check                                                                                                             | Where                                    |
| ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| One storage contract suite against the in-memory, SQLite and IndexedDB adapters, incl. reopen                     | Jest (CI quality job)                    |
| Identical results of the three adapters for one scripted scenario                                                 | Jest                                     |
| Migrations: empty → latest, re-run, intermediate upgrade, failing migration rollback, newer and malformed version | Jest, SQLite and IndexedDB               |
| Failures: full disk/quota, unreadable file, malformed rows and settings, unavailable storage, private browsing    | Jest, by error injection                 |
| Repositories, Kıldım/Geri al use cases, future-date rejection, DST and time-zone local dates                      | Jest                                     |
| Layer boundaries and `no-console`                                                                                 | ESLint, verified by a Jest test          |
| Real `expo-sqlite` opens and migrates the database on launch (schema version and tables checked)                  | Android emulator and iOS simulator smoke |
| Storage error screen absent after launch                                                                          | Android smoke (UI dump)                  |

Engines used in Jest: SQLite through sql.js (real SQLite, not the expo-sqlite native binding) and IndexedDB through fake-indexeddb (spec implementation, not a browser).

Not covered by any job:

- IndexedDB in real browsers: Safari ITP eviction, private browsing, real quota limits and `navigator.storage.persist()` prompts. Tracked in NK-064 (browser tests). Safari may delete storage of a site that is not installed after 7 days without use; an installed PWA is not affected. The adapter requests persistent storage and reports `best-effort` otherwise; offering an export in that case is NK-051.
- Data surviving an app update and a real restart on a phone, and Hermes `Intl` time-zone support on a device: owner device test NK-076.
- Real quota or disk-full conditions on a device; only simulated.
- The storage error screen on iOS (the iOS smoke checks the database file, not the screen).

## Epic 04 coverage and gaps

| Check                                                                                                          | Where                                                                                                       |
| -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Adhan wrapper: UTC and local times for a known place/date; sunrise separate; device time zone has no influence | Jest                                                                                                        |
| Every method and Asr school changes the result; Diyanet Turkey/abroad adjustments                              | Jest                                                                                                        |
| Active period at every boundary, sunrise–Dhuhr gap, Isha until next Fajr, countdown                            | Jest                                                                                                        |
| DST days in Belgium (2026-03-29, 2026-10-25), Turkey without DST, travel to another zone                       | Jest, fixed clocks only                                                                                     |
| High latitudes: Tromsø twilight, midnight sun, polar night; Belgium in June                                    | Jest                                                                                                        |
| Diyanet references within ±2 min, full year (Brüksel, Sint-Niklaas, Ankara, NL/FR)                             | Jest (`tests/fixtures/diyanet/`)                                                                            |
| City search: Turkish İ/ı, accents, exonyms, empty/short/unknown, nearest city, valid zones                     | Jest, full embedded dataset                                                                                 |
| GPS: granted/denied/off/timeout, fallback to manual, no raw coordinates stored, web HTTPS                      | Jest with fake platform APIs                                                                                |
| Hermes: `Intl` time zones and DST, `normalize`, Adhan results and the lazily loaded city dataset               | Android and iOS smoke (`/diagnose`: deep link on Android, launch argument `-nkDiagnose YES` and OCR on iOS) |
| App title shown and storage error absent on iOS                                                                | iOS smoke (OCR)                                                                                             |

Not covered by any job:

- Real GPS permission dialogs and positions on a device, and browser Geolocation prompts: owner device test NK-076 and browser tests NK-064.
- Diyanet times for places far from the reference cities (see [prayer-times-verification.md](prayer-times-verification.md)).
- City search speed on a slow phone and the web chunk download over a slow network: NK-067.
- UI for location, search and times: Epics 05 and 07.

## Epic 05 coverage and gaps

| Check                                                                                                                   | Where                                                 |
| ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Saat and Vakitler screens end to end: active prayer, countdown, Kıldım once, boxes, sync between screens                | Jest integration (fixed clock, memory storage)        |
| Midnight (Yatsı recorded on its own evening), DST night, after sunrise, unrecorded ≠ missed                             | Jest integration                                      |
| Times screen: six equal rows, Güneş without box, active line, 12/24 h, method line, day navigation, future days blocked | Jest integration                                      |
| Dial geometry; labels never overlap and stay inside the dial for every day of 2026 (Evergem, Istanbul, Oslo)            | Jest                                                  |
| Real clock: minute boundary and return to the foreground                                                                | Jest with fake timers                                 |
| i18n: fallback, missing keys, language change, RTL flag, no hard-coded UI text                                          | Jest                                                  |
| Saat screen renders on device (counter and indicator text), Vakitler screen on Android                                  | Android smoke (UI dump), iOS smoke (OCR)              |
| Screenshots of the Saat (Android, iOS) and Vakitler (Android) screens                                                   | CI artifacts `android-screenshots`, `ios-screenshots` |

Not covered by any job:

- Visual comparison with Final Design v1.3 and screen reader behaviour on a device: owner device test NK-076.
- The dial on a 320 px wide screen on a real device (the SVG scales to the width; label bounds are tested in dial units).
- Onboarding is not reachable from the UI until NK-050 decides when it is shown (Epic 07).

## Epic 06 coverage and gaps

| Check                                                                                                                  | Where                                                   |
| ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Statistics: empty, full and partial periods; only 5/5 days complete; future days excluded; 365/366 days; no "missed"   | Jest (`tests/statistics.test.ts`)                       |
| Week: Monday–Sunday alignment, labels within and across months; colour scale 0–5, white number on dark cells           | Jest (`tests/heatmap.test.ts`)                          |
| Month: first day in its weekday column for all seven weekdays, 28/29/30/31-day months, leap February                   | Jest                                                    |
| Year: 365/366 cells, month labels above the column of the 1st, opens scrolled to today's month                         | Jest                                                    |
| Takip screen end to end: colours, today outlined, future days inactive, totals, day tap → detail, year summary, labels | Jest integration (fixed clock, memory storage)          |
| Day detail: 0/5 without arc, 5/5 full ring, times without Güneş, ‹ › bounds (first record / opened day, today)         | Jest integration                                        |
| History editing: edit → reopen → same result; future and malformed dates rejected; heatmap and totals update at once   | Jest integration                                        |
| Earliest record date in every storage adapter (memory, SQLite, IndexedDB), malformed rows skipped                      | Jest storage contract                                   |
| Takip screen and a day detail open on device via deep link (nested route under the tab)                                | Android smoke (UI dump, screenshots printed in the log) |

Not covered by any job:

- Takip screens on iOS: the iOS smoke opens only the launch screen and the diagnose screen (no deep link without a system dialog). Owner device test NK-076.
- Horizontal scroll position of the year heatmap on a real device and tapping 9 pt cells; screen reader reading of the year summary and month labels: NK-076.
- Performance of the year query with many years of records on a slow phone: NK-067.

## Epic 07 coverage and gaps

| Check                                                                                                                            | Where                                                                    |
| -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Fresh install opens onboarding; finishing or skipping completes it; it is not shown again; Ayarlar changes do not restart it     | Jest integration; Android smoke (taps through onboarding, then restarts) |
| Welcome: stepper 1/3, texts, six language cards, language applied at once and saved                                              | Jest integration; Android smoke                                          |
| Location: both modes, search (short, no results, select), GPS granted / denied / permanently denied, real subtitles, 16 px input | Jest integration with fake GPS and city list                             |
| Notification preferences: both modes, every option saved, skip turns reminders off                                               | Jest integration                                                         |
| Ayarlar: sections, autosave (method, Asr, language, 12/24 h), links and back, labels on one line, real version from `app.json`   | Jest integration; Android smoke reads the version on device              |
| Quick successive setting changes are not lost (changes are queued)                                                               | Jest integration                                                         |
| Six complete translations: same keys, arrays and placeholders, no empty strings, overflow budgets                                | Jest (`tests/i18n.test.ts`, `tests/i18n-overflow.test.ts`)               |
| Arabic RTL screenshot (Saat and Takip after the restart)                                                                         | Android smoke                                                            |
| Export schema, empty export, round trip, import merge without duplicates, wrong file, cancel                                     | Jest                                                                     |
| Screenshots of onboarding, Saat, Vakitler, filled day detail, Takip week/month/year, Ayarlar, Arabic                             | Android smoke (printed in the job log); iOS: welcome and diagnose        |

Not covered by any job:

- iOS: the onboarding flow, Ayarlar and RTL are not tapped through (the iOS smoke reads the welcome screen and the diagnose screen by OCR). Owner device test NK-076.
- The system share sheet, the document picker and a real backup file on a device and in browsers: NK-076 and NK-064.
- Layout direction of the year heatmap scroll position in Arabic on a device.
- Native-speaker review of EN, NL, FR, DE and AR (open item, see [i18n.md](i18n.md)).
- Asking for the notification permission and scheduling: Epic 08 (NK-052).

## Follow-up after Epic 07 (owner feedback 2026-11-29)

| Check                                                                                                            | Where                                          |
| ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| Location: no preset cities, "Devam et" disabled until a city is searched and chosen or GPS succeeded             | Jest integration; Android smoke types "Gent"   |
| Month view: cells capped in height, so the totals ("Bu ay kılınan", "beş vakit tamamlanan") stay on short phones | Android smoke checks both totals in month view |
| Italian and Spanish: complete translations, overflow budgets, flags, country names                               | Jest (`i18n`, `i18n-overflow`, `cities`)       |

Not covered: native-speaker review of Italian and Spanish (open item, as for the other languages).

## Epic 08 coverage and gaps

| Check                                                                                                                         | Where                                              |
| ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Plan: every lead time (0/5/15/30), only selected prayers, past instants left out, window of 3 days, never more than 60 (< 64) | Jest (`tests/notification-plan.test.ts`)           |
| End reminders: Sabah ends at sunrise, Yatsı at the next Sabah, short periods, last night's Yatsı, recorded prayers            | Jest                                               |
| DST day in Brussels, another time zone (Istanbul), polar day                                                                  | Jest                                               |
| Sync: off / no permission clears everything; web touches nothing; sound passed on                                             | Jest                                               |
| App: plans on start (not before onboarding), Kıldım removes the end reminder, undo plans it again, language and settings      | Jest integration with a fake notification platform |
| Permission flow: asked at "Hazırım", from Ayarlar; refused / blocked / web texts; Android exact-alarm row                     | Jest integration; Android smoke taps "Allow"       |
| Reminders reach Android's AlarmManager; exact-alarm access off → on read by the native module                                 | Android smoke (`dumpsys alarm`, `appops`)          |

Not covered by any job:

- A reminder actually firing at the prayer time with sound and vibration, on Android and iOS (the smoke cannot wait hours): owner device test NK-076.
- iOS permission dialog and the 64-notification limit on a device: NK-076.
- Reminders after more than 3 days without opening the app (no background refresh in the MVP).
- Reboot: expo-notifications re-registers pending alarms on boot (`RECEIVE_BOOT_COMPLETED`); not tested in CI.
- Play Console "Exact alarm" declaration: at store release.

## Epic 09 coverage and gaps

| Check                                                                                          | Where                                                        |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| First visit → onboarding → clock; SVG flags (not emoji)                                        | Playwright: Chromium, Firefox, WebKit (`e2e/web.spec.ts`)    |
| Direct URLs, reload and deep links under the base path, as on GitHub Pages (404.html fallback) | Playwright, three browsers                                   |
| Heatmap day tap → day detail; a record survives a reload (IndexedDB)                           | Playwright, three browsers                                   |
| Manifest fields, icon sizes, apple-touch-icon reachable                                        | Playwright, three browsers                                   |
| Offline start after one visit, on a deep link, with the data and the offline city search       | Playwright: Chromium, WebKit (Playwright Firefox runs no SW) |
| Update flow: new version found, "Yenile", new version active, old cache deleted                | Playwright: Chromium                                         |
| Web shows no reminder setup but the explanation                                                | Playwright, Jest                                             |
| Update banner and install row (prompt, iOS steps, installed: nothing)                          | Jest                                                         |

Not covered by any job:

- Real Safari on iOS/macOS, installing to the home screen and Safari's 7-day storage deletion: owner device test NK-076 (WebKit in Playwright is Safari's engine, not Safari).
- Chrome's install prompt (`beforeinstallprompt` does not fire in automation) and the installed PWA window.
- Windows browsers (flags are SVG now, so the emoji problem no longer applies).
- The first GitHub Pages deployment needs the one-time Pages setting (see [deploy.md](deploy.md)).

## Epic 10 coverage and gaps

| Check                                                                                                                         | Where                                             |
| ----------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| E2E with a fixed clock: onboarding, Kıldım, times, tracking, day detail edit, totals, 12-hour clock, no future records        | Playwright, three browsers (`e2e/flows.spec.ts`)  |
| axe: no serious or critical WCAG 2.1 A/AA findings on welcome, Saat, Vakitler, Takip, Gün Detayı, Ayarlar, Konum, Bildirimler | Playwright, Chromium                              |
| Hidden screens are inert on the web (no keyboard focus behind the visible screen)                                             | axe (aria-hidden-focus)                           |
| Contrast of text colours (muted 4.56:1 on paper)                                                                              | Jest (`tests/palette.test.ts`)                    |
| Performance budget: start JS ≤ 450 KB gzip, city data ≤ 2.5 MB gzip                                                           | CI `quality` (`pnpm check:budget`)                |
| Android cold start ≤ 2.5 s (median of 3, `am start -W` TotalTime: until the first frame)                                      | Android smoke                                     |
| Maestro: onboarding, record yesterday, kept after restart, year total — Android and iOS                                       | CI (`maestro/*.yaml`, screenshots in the job log) |
| Privacy policy page in eight languages, online and offline, not replaced by the app                                           | Playwright                                        |
| iOS permission texts in eight languages                                                                                       | `locales/ios`, prebuild                           |

Not covered by any job:

- VoiceOver/TalkBack, visual comparison with v1.3, 200 % text: owner device test, [device-acceptance.md](device-acceptance.md).
- TestFlight, Play beta and store submission: need the owner's accounts ([release.md](release.md)).
- The Maestro year total does not see yesterday's record on 1 January (yesterday belongs to the previous year).

## Fit without scrolling (owner decision 2026-11-30)

| Check                                                                                                                                                                                                                                                                                                          | Where                                       |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| No visible scroll container can scroll, on every screen and state (onboarding with search results, Saat, Vakitler, Takip week/month/year, Gün Detayı, Ayarlar and its five sub-screens, the language dialog) at 320×568, 360×560, 375×667, 390×844, 430×932, 768×1024, 1024×768, 1280×720, 1366×768, 1920×1080 | Playwright, Chromium (`e2e/fit.spec.ts`)    |
| The same in German (longest texts) and Arabic (RTL) at 320×568, 360×560 and 1280×720                                                                                                                                                                                                                           | Playwright, Chromium                        |
| A phone held sideways shows "Telefonunu dik tut"; a laptop window does not                                                                                                                                                                                                                                     | Playwright (touch emulation), Jest          |
| Onboarding buttons visible without scrolling on the iOS simulator and Android emulator                                                                                                                                                                                                                         | Maestro (`assertVisible` instead of scroll) |

Not covered by any job:

- Very large system text (e.g. 200 %): scrolling is the accepted fallback; checked on a device (NK-076).
- Rare states with an extra message (GPS denied, import confirmation) on the smallest windows.
- Windows smaller than 320 × 560 pt (e.g. a phone browser with both toolbars on an iPhone SE): checked on a device.

## Delete all data (2026-11-30)

| Check                                                                                                                                    | Where                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| `clearAll` deletes records, settings and onboarding in one step; storage stays usable and empty after reopening                          | Jest storage contract: memory, SQLite (sql.js), IndexedDB (fake-indexeddb) |
| "Sil" is disabled during the 5-second countdown; cancel keeps everything; after the countdown everything is deleted and onboarding opens | Jest (fake timers)                                                         |
| No reminder stays scheduled after deleting                                                                                               | Jest (fake notifications)                                                  |

Not covered by any job: deleting on a real device (expo-sqlite) and in Safari: owner device test NK-076.

## EPIC 11: kerahat times and abdest guide (2.0.0)

| Check                                                                                                                       | Where                                                          |
| --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Kerahat windows: boundaries, DST day, Tromsø June/December/April; every Diyanet reference row within ±2 min, four seasons   | Jest (`tests/kerahat*.test.ts`)                                |
| Three red arcs always on the dial, clockwise also in Arabic; listed in the dial's accessible text; 3 : 1 against paper      | Jest, Playwright screenshots (`e2e/fit.spec.ts`)               |
| "!" only inside a window; tooltip with minutes left and end time; announced once                                            | Jest, Playwright (`e2e/flows.spec.ts`, all three engines)      |
| Abdest window: drop icon, Rabbi yessir marked as Arabic, eight panels with ‹ ›, "Abdestimi aldım" closes and stores nothing | Jest, Playwright, Maestro (`maestro/abdest.yaml`, Android/iOS) |
| Saat with the open kerahat tooltip and the abdest window fit without scrolling at every size, in German and Arabic          | Playwright, Chromium (`e2e/fit.spec.ts`)                       |
| No serious or critical axe findings in the abdest window and with the kerahat tooltip open                                  | Playwright + axe (`e2e/flows.spec.ts`)                         |

Not covered by any job:

- VoiceOver/TalkBack reading the Arabic prayer with an Arabic voice and the one-time kerahat announcement: owner device test.
- Translations of the new texts are Claude's; native-speaker review stays an open item (as for 1.0).

## EPIC 12: UX/UI market standard (3.0.0)

| Ticket | Check                                                                                                                                                                                                                                | Where                                                                                                                          |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| NK-086 | Haptic tap only when marking (not when undoing); circle fills with tick in ≤ 400 ms; "reduce motion" shows the state at once                                                                                                         | Jest (`tests/kildim-feedback.test.tsx`, `tests/design-components.test.tsx`)                                                    |
| NK-094 | Ayarlar menu in three groups with icons fits without scrolling, mirrored in Arabic                                                                                                                                                   | Playwright `e2e/fit.spec.ts` (Chromium, 10 sizes, de/ar)                                                                       |
| NK-095 | Namaz vakitleri, Genel, Bildirimler and Veri save at once without "Tamam"; "Tüm verileri sil" at the bottom of Veri with its 5-second confirmation; onboarding unchanged                                                             | Jest (`tests/settings-screens.test.tsx`, `tests/reminders.test.tsx`)                                                           |
| NK-096 | Ayarlar → Bildirimler shows the plain screen title; bell and heading only in onboarding; web notice kept                                                                                                                             | Jest, Playwright screenshots                                                                                                   |
| NK-098 | Heatmap legend: six 20 pt squares with the digits 0–5 inside, AA contrast on every step (`heat4` one step darker than v1.3), one screen-reader description                                                                           | Jest (`tests/heat-legend.test.tsx`, `tests/palette.test.ts`)                                                                   |
| NK-099 | Headings in El Messiri (Latin languages) and Amiri (Arabic, loaded only in Arabic), body in the system font; system font until loaded; every screen still fits; start JS within budget (fonts are separate assets)                   | Jest (`tests/fonts.test.ts`), Playwright `e2e/fit.spec.ts`, `pnpm check:budget`                                                |
| NK-087 | Saat: Kıldım fixed above the tab bar, dial takes the room above; active arc 8 pt emerald (6.3 : 1 on paper), larger "now" marker; kerahat arcs moved out to ring + 9 so both read; fits from 320 × 568 in German and Arabic          | Jest, Playwright `e2e/fit.spec.ts` (screenshots 375 × 667 and 390 × 844)                                                       |
| NK-088 | "Sonraki: İkindi 14:29" in 12/24 h; Güneş skipped; after Yatsı tomorrow's Sabah; no times: hidden                                                                                                                                    | Jest (`tests/home-text.test.ts`, `tests/home-screen.test.tsx`)                                                                 |
| NK-089 | Empty circles as open rings with "+" (4.5 : 1); one-time tip under the circles, closed by tapping it or a circle and remembered; checkbox role with prayer and date                                                                  | Jest (`tests/home-screen.test.tsx`, `tests/repositories.test.ts`)                                                              |
| NK-093 | Widget snapshot: two days of prayer starts (no Güneş), local day bounds across DST, today's n/5 only (no record times); written by the app                                                                                           | Jest (`tests/widget-snapshot.test.ts`, `tests/widget-sync.test.tsx`); native code compiled by the Android and iOS smoke builds |
| NK-097 | Takip: current streak (unfinished today keeps it; past periods show the longest streak), share per prayer, comparison with the previous week/month/year; no "missed" figure; fits from 320 × 568 (bars and rule hidden below 600 pt) | Jest (`tests/statistics.test.ts`, `tests/tracking-screens.test.tsx`), Playwright `e2e/fit.spec.ts`                             |

| NK-091 | Dark mode: Ayarlar → Genel → Görünüm (Sistem / Açık / Koyu, default Sistem); dark palette meets AA for text, muted, emerald, button ink and heatmap digits; every screen switches at once and fits; status bar, root view, browser theme colour and splash follow | Jest (`tests/theme.test.tsx`, `tests/palette.test.ts`), Playwright `e2e/fit.spec.ts` (dark 320 × 568 and 390 × 844) |
| NK-101 | Empty tracking circles get a 1.5 pt ring at 3 : 1 on paper, cards and the active row, in light and dark; same component on Saat, Vakitler, Gün Detayı and Bildirimler | Jest (`tests/palette.test.ts`) |
| NK-102 | Saat: the remaining time stands out (20 pt emerald) inside its sentence; under an hour only minutes ("8 dk"), whole hours without "0 dk", under a minute "1 dk'dan az", in all 8 languages; the screen reader reads the whole sentence | Jest (`tests/home-text.test.ts`), Playwright `e2e/fit.spec.ts` |
| NK-103 | After Kıldım the button shows the done state as a success: light green with an emerald border and emerald text (AA, light and dark), not the grey disabled look; NK-086 animation and haptics unchanged | Jest (`tests/home-screen.test.tsx`, `tests/home-text.test.ts`) |
| NK-105 | Gün Detayı: the extra row of circles is gone; marking only in the list with times; ring and day navigation kept; fits without scrolling | Jest (`tests/tracking-screens.test.tsx`), Playwright `e2e/fit.spec.ts` and `e2e/flows.spec.ts` |
| NK-108 | No text below 12 px: times list, notification and tracker labels, heatmap weekdays and month names (every other month on narrow windows), settings headings, dial labels (drawn at least 12 px, with more room between them; small dial shows the date without the weekday); every screen still fits | Jest (`tests/min-font-size.test.ts`, `tests/home-text.test.ts`), Playwright `e2e/fit.spec.ts` |
| NK-109 | Vakitler: Güneş is a thin (40 pt), quiet row without card, in muted text; disabled buttons ("Devam et" before a city, "Henüz namaz vakti değil") are an outline without fill, clearly different from the cards and from the active button | Jest (`tests/home-screen.test.tsx`, `tests/design-components.test.tsx`), Playwright screenshots |
| NK-107 | One title style per kind: tab screens (Vakitler, Takip) the large El Messiri/Amiri title on the left, smaller on short windows; every sub-screen (Ayarlar, Gün Detayı, settings) the same centred heading-font bar title; Saat keeps its centred prayer title; the abdest drop is emerald like the other bar icons | Jest, Playwright `e2e/fit.spec.ts` screenshots |
| NK-104 | Takip: tracking starts the day onboarding is finished (or the oldest record, e.g. after an import); earlier days are neutral on the week/month/year heatmaps and left out of Kılınan, 5/5 days, streak and shares; the previous-period comparison moves next to Kılınan as "%13 ▲" and is hidden when nothing was tracked then | Jest (`tests/tracking-screens.test.tsx`, `tests/repositories.test.ts`, `tests/settings-screens.test.tsx`), Playwright `e2e/fit.spec.ts` |
| NK-106 | Ayarlar: method, Asr, language, 12/24 h and appearance are chosen on the menu itself (small label over each select, two and three side by side); the Namaz vakitleri and Genel sub-screens are gone; Konum saves a city at once without "Tamam" (onboarding unchanged); installing the web app moved to Veri; fits without scrolling from 320 × 568 (group headings hidden on short windows) | Jest (`tests/settings-screens.test.tsx`, `tests/reminders.test.tsx`), Playwright `e2e/fit.spec.ts` and `e2e/flows.spec.ts`, Maestro `record.yaml` |
| NK-111 | Excuse mode from a pause icon on Takip: on until turned off or for 3/5/7/10 days; excused days neither break nor extend the streak, are left out of Kılınan, 5/5 days and shares, show as dashed outlines on the heatmaps with a legend entry, and get no reminders; turning it off ends the excuse before today, so today is a normal day again at once: no dashed outline, counted, reminders back (3.11.3; 3.11.2 fixed that it could not be turned off), also after a restart and on again the same day; no reason asked or stored; part of the settings, so in export/import; 8 languages | Jest (`tests/excuse.test.ts`, `tests/excuse-stop.test.ts`, `tests/excuse-entry.test.tsx`, `tests/excuse-entry-restart.test.tsx`, `tests/notification-plan.test.ts`, `tests/tracking-screens.test.tsx`), Playwright `e2e/fit.spec.ts` and `e2e/excuse.spec.ts`, Maestro `excuse.yaml` |
| NK-110 | Live Activity data: shown only while a prayer is open and not recorded, with title, line and end of the prayer time; ended after Kıldım, between prayers and when off; off by default, toggle in Bildirimler on iPhone; Android decision (no ongoing notification) in `docs/widgets.md` | Jest (`tests/widget-sync.test.tsx`); native code compiled by the iOS smoke build |
Not covered by any job:

- NK-086: the feel of the haptic tap (`expo-haptics` success notification) on a real iPhone and Android phone, and `navigator.vibrate` in Android Chrome. iOS Safari and desktop browsers have no vibration API; the web app then gives only the animation. Owner device test.
- NK-099: heading fonts with very large system text sizes (Dynamic Type / font scale) on a phone. Owner device test.
- NK-091: dark mode following the phone's setting while the app is open, the dark splash screen and status bar on an iPhone and an Android phone. Owner device test.
- NK-111: excuse mode pausing real reminders on an iPhone and an Android phone and bringing them back when it ends (by itself after the chosen days, or turned off). Owner device test.
- NK-110: the Live Activity on an iPhone with Dynamic Island and on one without (Lock Screen): start while a prayer is open, countdown, end after Kıldım, turned off in Bildirimler, Arabic. Owner device test.
- NK-093: the widgets themselves (adding them, the countdown, the switch at a prayer start and at midnight, after Kıldım, dark mode, Arabic) on an iPhone (home screen and Lock Screen) and an Android phone. Owner device test; the cloud session has no phone.
