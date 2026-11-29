# Prayer reminders (Epic 08)

Local notifications only: nothing is sent to or through a server.

## What is planned

`src/domain/notification-plan.ts` (pure, tested):

- **Start reminder** for each selected prayer, at the start or 5/15/30 minutes before (NK-054). Title "Öğle vakti girdi" or "Öğle vaktine 15 dakika kaldı".
- **End reminder** (optional), 15 minutes before the period ends (NK-055). A period ends at the next event: Sabah at sunrise, Öğle at İkindi, İkindi at Akşam, Akşam at Yatsı, Yatsı at the next Sabah (as in the active-period rule). A period shorter than 15 minutes gets none.
- **No end reminder for a recorded prayer** (NK-056): every record change re-plans, so "Kıldım" removes it and "Geri al" plans it again.
- Only future instants, only selected prayers, nothing when reminders are off. Missing times (polar day/night) are skipped.

## Window and limits (NK-053)

- 3 days ahead (3 × 5 × 2 = 30 notifications, plus last night's Yatsı end reminder); capped at 60 because iOS keeps at most 64 pending local notifications.
- The whole set is replaced (`cancelAll` + schedule) on app start and every return to the foreground, on any settings change (location, time zone, method, Asr, reminders, language), on every record change, and when the local date changes. Times come from the prayer schedule in the location's time zone, so DST and travel are handled by re-planning.
- A device that stays closed for more than 3 days gets no new reminders until the app is opened again. Background refresh (iOS background fetch / Android WorkManager) is not used in the MVP; see gaps in [verification.md](verification.md).

## Permissions (NK-052)

- Asked at the end of onboarding when the user taps "Hazırım →" with reminders on, and again when reminders are turned on in Ayarlar. Refusing is fine: the app works without reminders.
- Ayarlar and the Bildirimler screen show the state: allowed / not asked yet (tap to allow) / refused (tap to ask again) / off for good (tap to open the device settings).
- Without permission nothing stays pending.

## Android exact alarms (owner decision 2026-11-29)

- The app declares `SCHEDULE_EXACT_ALARM` (local module `modules/exact-alarm`). expo-notifications uses exact alarms when the access is granted, otherwise inexact alarms that Android may delay by a few minutes in Doze.
- Android 14+ does not grant this access by default: Ayarlar shows "Tam zamanında hatırlatma: Kapalı" with a link to the system screen "Alarms & reminders".
- Google Play: the access must be declared in the Play Console ("Exact alarm" declaration) with the reason "prayer-time reminders at the start of each prayer time". To do at store release (NK-076/Epic 10).

## Sounds (owner decision 2026-11-29)

- "Hafif ses": `assets/sounds/chime.wav`, a soft two-tone chime synthesised for this app (no third-party licence).
- "Varsayılan": the system notification sound. "Sessiz": no sound.
- Android: one channel per sound (`prayer-soft`, `prayer-default`, `prayer-silent`), because a channel's sound cannot change; the user can fine-tune them in the system settings. Channel names are translated.

## Web

No reminders on the web, see [pwa-notifications.md](pwa-notifications.md).

## Privacy

Notification texts contain only the prayer name and the minutes. Nothing about records or location is logged.
