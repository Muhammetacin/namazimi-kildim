# Widgets: spike (NK-092)

Question: how do we build a small home-screen widget (iOS and Android) and an iOS
Lock Screen widget with Expo, showing the next prayer, the time left and today's
n/5 (NK-093)? Researched on 2026-12-16 against Expo SDK 54, the SDK this app uses.

## Options

| Option                                                                                          | iOS                                                                                                                                        | Android                                                                                                          | Cost for this app                                                                                                                                                                                    |
| ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **A. `expo-widgets`** (Expo's own library, widgets written as React components with `@expo/ui`) | WidgetKit incl. Lock Screen families (`accessoryRectangular`, `accessoryInline`), timelines                                                | SDK 55 shipped it as an iOS-only alpha; later SDKs add opt-in Android with a subset of components                | Needs an Expo SDK upgrade from 54 to the release with Android support (several majors: React Native, Router, every `expo-*` package). Still young and changing.                                      |
| **B. Own native code next to the app** (recommended)                                            | Widget extension in Swift (SwiftUI + WidgetKit), added at prebuild by the config plugin `@bacons/apple-targets`; data through an App Group | `AppWidgetProvider` with `RemoteViews` in Kotlin, in a local Expo module like the existing `modules/exact-alarm` | No SDK upgrade. Two small native widgets (~150 lines Swift, ~200 lines Kotlin) and one JS bridge function. Native code, but each platform's standard way, and it does not depend on a young library. |
| C. `react-native-android-widget` (Android, widgets drawn from JS) + B for iOS                   | as B                                                                                                                                       | JS-rendered widget with an Expo config plugin                                                                    | Two different approaches for one small widget; one more dependency. No gain over B for one fixed layout.                                                                                             |

## Recommendation: option B

The widget shows a few values in a fixed layout. That fits plain WidgetKit and
`RemoteViews` well, and it keeps us on SDK 54. We can move to `expo-widgets` later,
when the SDK is upgraded anyway and its Android support is stable.

## Data sharing

The app is the only source of prayer times (offline, `adhan` + Diyanet tables).
The widget does not calculate times; after every relevant change the app writes
a small JSON snapshot that the widget reads:

```json
{
  "version": 1,
  "language": "tr",
  "timeFormat": "24h",
  "theme": "system",
  "days": [
    {
      "date": "2026-12-16",
      "recorded": ["fajr", "dhuhr"],
      "times": {
        "fajr": "…ISO…",
        "sunrise": "…",
        "dhuhr": "…",
        "asr": "…",
        "maghrib": "…",
        "isha": "…"
      }
    },
    { "date": "2026-12-17", "recorded": [], "times": { "…": "…" } }
  ],
  "labels": {
    "fajr": "Sabah",
    "dhuhr": "Öğle",
    "…": "…",
    "next": "Sonraki",
    "today": "Bugün"
  }
}
```

- iOS: App Group `group.com.namazimikildim.app`, `UserDefaults(suiteName:)`;
  written by a small native function, then `WidgetCenter.shared.reloadAllTimelines()`.
- Android: `SharedPreferences` of the app; the module then sends
  `AppWidgetManager.ACTION_APPWIDGET_UPDATE` to the provider.
- Written when: Kıldım or Geri al, a settings change (location, method, language,
  12/24 h, theme), app start and midnight. Two days of times, so the widget
  still knows the next Sabah after Yatsı when the app was not opened.
- No personal data leaves the phone; only today's n/5 and the times are shared
  with the widget, nothing is logged (AGENTS.md).

## Keeping the time current

- iOS: one timeline entry per prayer start of the two days (about 12 entries),
  policy `.atEnd`. The countdown uses `Text(date, style: .timer)`, which counts
  down by itself without timeline updates.
- Android: `updatePeriodMillis` is at least 30 minutes, too slow for a prayer
  change. The module sets an inexact alarm at the next prayer start that updates
  the widget; the countdown uses `Chronometer` in count-down mode (Android 7+).
  Without "exact alarms" the switch can be a few minutes late; the countdown
  itself stays right. Doze can delay it further; this is documented, not hidden.
- Lock Screen (iOS 16+): `accessoryRectangular` ("Öğle 12:41 · 1:12 left · 2/5")
  and `accessoryInline` ("Öğle 12:41").

## Work estimate (NK-093)

| Part                                                                 | Estimate   |
| -------------------------------------------------------------------- | ---------- |
| JS: build the snapshot and write it on every change (tested in Jest) | 0.5 day    |
| iOS widget extension + App Group + config plugin                     | 1–1.5 days |
| Android widget + alarm at the next prayer                            | 1–1.5 days |
| Dark mode, 8 languages, Arabic right to left, sizes                  | 0.5 day    |
| Device test on iPhone and Android (owner)                            | owner      |

## Not verified here

There is no iPhone or Android phone in the cloud session, and an EAS development
build needs the owner's account. The prototype from the ticket ("a simple widget in
an EAS development build") is therefore part of NK-093: CI builds and starts the
native apps, and the owner checks the widget on a phone.

Sources: Expo documentation of `expo-widgets` (SDK 55 to latest), the Expo blog
"Home screen widgets and Live Activities in Expo", and `@bacons/apple-targets`
(github.com/EvanBacon/expo-apple-targets).

## Decision and implementation (NK-093)

Owner decision 2026-12-16: option B, own native widgets on SDK 54.

- JS: `src/domain/widget-snapshot.ts` builds the snapshot (two days of prayer
  starts, pre-formatted in the app language and 12/24 h, day bounds and
  today's n/5); `src/services/widget.tsx` writes it whenever it changes.
- Bridge: local Expo module `modules/prayer-widget` (`update(json)`): iOS
  writes the App Group `group.<bundle id>` and reloads WidgetKit; Android
  stores it in `SharedPreferences` and redraws the widgets.
- iOS: `targets/widget` (SwiftUI, iOS 16+), linked at prebuild by
  `@bacons/apple-targets`: small home-screen widget, Lock Screen
  `accessoryRectangular` and `accessoryInline`. Store signing needs
  `ios.appleTeamId` and the App Group on the developer account (EAS creates
  both when it manages the credentials).
- Android: `PrayerWidgetProvider` with `RemoteViews` (2 × 2 cells), alarm at
  the next prayer start or midnight (exact when "Alarms & reminders" is on),
  `Chronometer` count-down, light and dark colours (`values-night`).

## Live Activity (NK-110)

- **iOS (16.2+, extension 16.1+):** the current prayer as a Live Activity on
  the Lock Screen and in the Dynamic Island: prayer name, "Vaktin bitmesine"
  and a countdown to the end of the prayer time (`Text(timerInterval:)`, so
  no updates are needed while it counts). The app starts or updates it
  (`LiveActivitySync`, `modules/prayer-widget`) while a prayer is active and
  not recorded, and ends it after Kıldım, between prayers and when it is
  turned off. Off by default; Ayarlar → Bildirimler → "Kilit ekranında vakit"
  (iPhone only). Texts come translated from the app, so language and RTL
  follow the app; the countdown has no clock format, so 12/24 h does not
  apply. No push server: a prayer that ends while the app stays closed shows
  0:00 until the app is opened again (stale date = end of the prayer).
- **Android, decision:** no ongoing notification. An always-visible
  notification needs a foreground service or a notification that the user
  must dismiss; the home-screen widget (NK-093) and the start/end reminders
  already cover the same need without that cost. Revisit if users ask for
  it.
