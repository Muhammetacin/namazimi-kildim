# Store privacy forms (NK-071, NK-072)

Basis: the app has no account, no server, no analytics, no ads, no third-party SDKs that collect data. Everything stays on the device (see the privacy policy).

## Apple: App Privacy ("nutrition label")

- **Data collection: "No, we do not collect data from this app."** Apple's definition of "collect" is transmitting data off the device; the app never does.
- Tracking: no.
- Usage descriptions in the app: location "when in use" only (eight languages, `locales/ios`). No background location. Notifications: system permission dialog.
- Export compliance: `ITSAppUsesNonExemptEncryption = false` (no own encryption).

## Google Play: Data safety

- Does the app collect or share user data? **No.**
- Location: read on the device to pick the nearest city, never transmitted → not "collected" in Play's definition (processing only on the device).
- Is data encrypted in transit? Not applicable (nothing is transmitted).
- Can users request deletion? Data is only on the device; uninstalling deletes it.
- Permissions declared: `ACCESS_COARSE_LOCATION`/`ACCESS_FINE_LOCATION` (foreground), `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM` (declaration: prayer-time reminders at the exact start of each prayer time), `RECEIVE_BOOT_COMPLETED` (restore reminders after a restart), `VIBRATE`.

## Web

Hosted on GitHub Pages: GitHub may log IP addresses as the hosting provider (stated in the privacy policy).
