# Kerahat times (NK-077)

Kerahat (makruh) times are the three moments of the day in which praying is
disliked. The app calculates them in `src/domain/kerahat.ts`, pure and
independent of the UI.

## Rule

Owner decision 2026-12-01: each window lasts a **fixed 45 minutes**.

| Window              | Start           | End (exclusive)  |
| ------------------- | --------------- | ---------------- |
| Sunrise (`sunrise`) | sunrise (Güneş) | sunrise + 45 min |
| Zeval (`zeval`)     | Öğle − 45 min   | Öğle             |
| Sunset (`sunset`)   | Akşam − 45 min  | Akşam            |

The windows hang on the sunrise, Öğle and Akşam times the app already
calculates (Diyanet method by default, see [prayer-times.md](prayer-times.md)),
so they follow the selected method, location, time zone and daylight saving
time. They are real instants: on a daylight-saving day a window is still 45
real minutes.

On a day without sunrise or sunset (midnight sun or polar night, for example
Tromsø in June and December) the app shows **no** kerahat window, because the
times are defined by the sun rising, standing highest and setting.

## Sources

- Hanafi fiqh, as followed by Diyanet: three kerahat times in which no prayer
  is begun: while the sun rises until it is "a spear's length" high, while it
  stands at its zenith (istiva) until it passes the meridian, and from the
  moment it turns pale until it has set. TDV İslâm Ansiklopedisi, "Vakit",
  <https://islamansiklopedisi.org.tr/vakit>.
- Diyanet's published guidance gives roughly 40–50 minutes for the windows
  after sunrise and before sunset in Turkey; the owner fixed all three at 45
  minutes (2026-12-01) so they are easy to read on the dial. The zeval window
  is therefore wider than the strict istiva moment; that is a deliberate,
  cautious choice.

## Verification

- `tests/kerahat.test.ts`: boundaries (start inclusive, end exclusive), a
  daylight-saving day, days without sunrise or sunset, Tromsø (69.6°N) in
  June, December and April, and a window from the previous day.
- `tests/kerahat-reference.test.ts`: for every row of the official Diyanet
  reference tables (`tests/fixtures/diyanet/`, see
  [prayer-times-verification.md](prayer-times-verification.md)) the app's
  windows match the windows that follow from the official sunrise, Öğle and
  Akşam within ±2 minutes. The rows cover Ankara, Brüksel, Sint-Niklaas,
  Diemen, Eindhoven, Beek and Tôtes, in all four seasons.
- Diyanet does not publish kerahat times as such, so the comparison is made
  through the times they are derived from. Istanbul, Gent and Berlin
  (suggested in the ticket) have no stored official table; Ankara, Brüksel
  and Sint-Niklaas cover the same latitudes.
