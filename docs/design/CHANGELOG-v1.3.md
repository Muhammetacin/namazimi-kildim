# Final Design v1.3

Interactive reference: [namazimi-kildim-v1.3.html](namazimi-kildim-v1.3.html).
It supersedes Final Design v1.1 and the unreleased v1.2 prototype. Approved by
the owner on 2026-11-28. The test-time slider and the "Prototip kontrolleri"
panel exist only in the prototype and are not part of the app.

## Visible design changes

| Change                                                                      | Tickets                |
| --------------------------------------------------------------------------- | ---------------------- |
| Settings icon is a two-slider icon instead of a sun-like gear               | NK-011, NK-012         |
| Week and month heatmaps start on Monday and show weekday labels (Pzt..Paz)  | NK-038, NK-039         |
| Today is outlined in every heatmap                                          | NK-038, NK-039, NK-040 |
| The 12/24-hour setting applies to the clock, daily times and the day detail | NK-029, NK-034, NK-048 |

## Corrections

| Correction                                                                                         | Tickets                |
| -------------------------------------------------------------------------------------------------- | ---------------------- |
| Language, location and city cards use the same width as the search field and primary button        | NK-045, NK-046         |
| Stepper connectors are vertically centered on the numbered circles                                 | NK-013, NK-044         |
| Location and notification screens opened from Settings show a back header and "Tamam", no stepper  | NK-046, NK-047, NK-048 |
| Daily times: prayer name aligned with its time; "Şu anki vakit" appears only on the active row     | NK-034                 |
| Month heatmap starts in the correct weekday column                                                 | NK-039                 |
| Year heatmap opens at the current month and month labels sit above the matching week columns       | NK-040                 |
| Day detail: empty ring shows no dot at 0/5, history cannot go before the first record, large arrows | NK-041                 |
| Settings: even section spacing, equal-width selects, no wrapped labels                             | NK-048                 |
| Français uses the French flag                                                                      | NK-045                 |
| Muted text is #786A56 instead of #82735E: 4.56:1 on paper, so it meets WCAG AA (4.5:1)             | NK-008, NK-014         |
| Text inputs use at least 16 px on touch devices so iOS does not zoom                               | NK-014, NK-046         |
| Inactive tabs use the muted color #82735E; active tab uses emerald #086347                         | NK-012                 |
| Navigation icons are clock (Saat), calendar (Vakitler), grid (Takip)                               | NK-011, NK-012         |
| Stepper: active = emerald fill with white number, done = light green, pending = bordered circle    | NK-013                 |
| Third onboarding step is labeled "Başla" (not "Bildirim")                                          | NK-013, NK-044         |

## Owner decisions after approval

| Decision                                                                                          | Date       | Tickets        |
| ------------------------------------------------------------------------------------------------- | ---------- | -------------- |
| Default "İkindi hesaplaması" is asr-i evvel (as published by Diyanet) instead of "Hanefi"           | 2026-11-28 | NK-019, NK-025 |
| The asr-i evvel option is labelled "Maliki/Şafii/Hanbeli" instead of "Standart"                     | 2026-11-29 | NK-025, NK-048 |
| Yatsı stays active until the next Sabah (as in the prototype)                                      | 2026-11-28 | NK-026         |
| The hidden test screen is called "diagnose" (`namazimikildim://diagnose`)                           | 2026-11-29 | NK-023         |
| Language flags are small built-in SVG flags on every platform (Windows browsers draw flag emoji as letters) | 2026-11-29 | NK-045         |
| Arabic (RTL): calendar grids are mirrored (Monday on the right); digits stay Latin (0–9)            | 2026-11-29 | NK-049         |
| Import of the export JSON is part of the MVP (records merged without duplicates)                    | 2026-11-29 | NK-051         |
| Claude translates EN/NL/FR/DE/AR; native-speaker review is an open item before release              | 2026-11-29 | NK-049         |
| Location screen: only search and "Konumumu kullan", no preset cities; onboarding continues after a choice | 2026-11-29 | NK-046 |
| Italian and Spanish added as app languages                                                          | 2026-11-29 | NK-045, NK-049 |
| Android: exact prayer reminders with the "Alarms & reminders" access (`SCHEDULE_EXACT_ALARM`), asked from Ayarlar | 2026-11-29 | NK-053 |
| Web/PWA: no reminders (would need a push server); the app explains this                                   | 2026-11-29 | NK-057 |
| "Hafif ses" is a soft chime made for the app; "Varsayılan" is the system sound                              | 2026-11-29 | NK-047, NK-054 |
| Web hosting: GitHub Pages; Android test builds published as the pre-release "android-test"          | 2026-11-30 | NK-063 |
| App icon: the welcome dial with a check mark on the paper colour (approved by the owner)             | 2026-11-30 | NK-075 |
| Maestro mobile flows run in CI (Android emulator, iOS simulator)                                     | 2026-11-30 | NK-066 |
| Performance budget: web start JS ≤ 450 KB gzip, city data ≤ 2.5 MB gzip (lazy), Android cold start ≤ 2.5 s on the CI emulator | 2026-11-30 | NK-067 |
| Privacy policy with placeholders for publisher and contact until the owner fills them in            | 2026-11-30 | NK-068 |
| Privacy policy publisher and contact: Muhammet Cin, muhammetacin@gmail.com                         | 2026-11-30 | NK-068 |
| Every screen fits the window without scrolling: phones in portrait from 320 × 568, tablets, laptops (narrow column; dials and rings scale with the height). Scrolling remains only as a fallback for very large system text | 2026-11-30 | NK-067 |
| Ayarlar is a short menu (Konum, Otomatik konum, Namaz vakitleri, Bildirimler, Genel, Veri ve gizlilik); each group is its own screen | 2026-11-30 | NK-048 |
| Bildirim zamanı is a select instead of four radio rows; the language cards are two columns | 2026-11-30 | NK-045, NK-047 |
| City search shows as many results as fit, with "refine your search" when more exist | 2026-11-30 | NK-046 |
| Year heatmap shows the whole year in the width (cells sized to the window) instead of a horizontal scroll | 2026-11-30 | NK-040 |
| Short windows (< 800 pt high): tighter spacing, lower time rows, smaller titles; icons above headings and the welcome dial may disappear | 2026-11-30 | NK-067 |
| Portrait only: native apps and the installed PWA are locked; a phone browser held sideways shows "Telefonunu dik tut" | 2026-11-30 | NK-067 |
| Saat: the active prayer ("Yatsı Namazı" and its line) stands above the dial | 2026-11-30 | NK-033 |
| Prayer check boxes are round (Saat, Vakitler, Gün Detayı, Bildirimler) | 2026-11-30 | NK-034 |
| Back button of sub-screens: a 28 pt drawn chevron instead of the small "‹" | 2026-11-30 | NK-048 |
| Saat: content moved up; Kıldım sits in the middle of its own space, with room above the tab bar | 2026-11-30 | NK-033 |
| Ayarlar → Genel: red "Tüm verileri sil"; a confirmation whose "Sil" works only after a 5-second countdown; deletes records and settings and restarts onboarding | 2026-11-30 | NK-048, NK-051 |
| Takip: ‹ period › to browse earlier weeks, months and years (the future stays closed) | 2026-12-01 | NK-038, NK-039, NK-040 |
| Tab bar: taller (64 pt, 62 on short windows) so labels are never cut; a line between the tabs | 2026-12-01 | NK-032 |
| QA: arrows of date and period navigation are drawn chevrons; setting labels and select values may take two lines; city results measure each card; option labels follow the list direction | 2026-12-01 | NK-067 |
| Vakitler icons (owner choice): Öğle a bright sun at its highest point, İkindi a sun behind haze, Akşam the sun going down; Sabah and Güneş keep the sun, Yatsı the moon | 2026-12-01 | NK-036 |
| Onboarding step 3: "Şimdilik atla" above the green "Hazırım", stacked on every screen; on narrow phones Bildirim zamanı and Bildirim sesi side by side | 2026-12-01 | NK-047 |
| "Tüm verileri sil" is a red outline button | 2026-12-01 | NK-048 |
| Version 1.0.0 | 2026-12-01 | NK-073 |
| Kerahat times: three fixed 45-minute windows (after sunrise, before Öğle, before Akşam), always shown as red arcs just outside the dial ring | 2026-12-01 | NK-077, NK-078 |
| Kerahat warning: a red "!" in a circle to the right of the prayer title on Saat, only during a kerahat time; one tap opens a tooltip with the minutes left and the end time; no extra band or label | 2026-12-01 | NK-079 |
| Abdest guide: a small water-drop icon button next to the settings icon on Saat opens the full-screen "Abdest alıyorum" window; no tab, no extra big button (Kıldım stays the only primary button) | 2026-12-16 | NK-080 |
| Version 2.0.0: EPIC 11 (kerahat times and abdest guide) | 2026-12-16 | NK-077 – NK-084 |
