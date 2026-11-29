# Prayer time verification against Diyanet (NK-028)

Owner decisions: Claude fetches the reference tables from Diyanet (2026-11-28); full-year reference Brüksel, `namazvakitleri.diyanet.gov.tr/tr-TR/11915` (2026-11-29); tolerance ±2 minutes; the Diyanet method is calculated, not embedded.

## References

Stored in `tests/fixtures/diyanet/` with institution, URL, retrieval date and method. Coordinates are GeoNames, because Diyanet does not publish its own.

| Fixture                        | City                     | Rows | Period                  | Retrieval                                                              |
| ------------------------------ | ------------------------ | ---- | ----------------------- | ---------------------------------------------------------------------- |
| brussels-official-2026         | Brüksel, BE (11915)      | 20   | April – November 2026   | Official yearly table as quoted by the search index (fetch failed)     |
| brussels-mirror-2026           | Brüksel, BE              | 44   | July – December 2026    | Diyanet table republished by CNN Türk, Milliyet, namazvakitleri.com.tr |
| sint-niklaas-autumn-2026       | Sint-Niklaas, BE (11912) | 31   | 2026-09-20 – 2026-10-20 | Official monthly table, fetched twice, identical                       |
| sint-niklaas-summer-2026       | Sint-Niklaas, BE         | 7    | 2026-07-28 – 2026-08-03 | Official page as quoted by the search index                            |
| ankara-2026                    | Ankara, TR (9206)        | 17   | April – December 2026   | Official pages as quoted by the search index                           |
| diemen, eindhoven, beek, totes | NL/FR                    | 6    | Sept – Nov 2026         | Official pages as quoted by the search index                           |

The official Brüksel page returned a server error to direct fetches (2026-11-29); its rows were taken from the search engine's verbatim copy of that page. Rows that appear in both the official and the mirror sources are identical.

## Result

`tests/diyanet-reference.test.ts` checks every row within ±2 minutes, with no exceptions: **680 of 750 times (91%) exact, 742 within ±1, all within ±2.** The ±2 cases are Isha in Brussels in mid-August, where the seasonal Isha angle reaches its 16.5° cap.

## How the method was reconstructed

1. A fixed set of minute adjustments on top of exact astronomy left a seasonal error of 2–4 minutes in the afternoon (later than Diyanet in spring, earlier in autumn). Taking the declination and equation of time **once per day at 0h UT** removes it completely: sunrise, Dhuhr, Asr and Maghrib then match 99% exactly with the classic Diyanet temkin (−7, +5, +4, +7).
2. In summer Diyanet's Fajr in Belgium is up to 72 minutes later and Isha up to 57 minutes earlier than 18°/17°. The angle Diyanet uses is proportional to the sun's maximum depression of that night: about ⅔ for Fajr, capped at 18°. This also explains the sudden change around 23 August, when the proportional angle reaches 18° again. Turkish cities use 18°/17° all year.
3. Isha abroad fits best with a 16.5° cap and −3 temkin; in Turkey with 17° and no temkin.

## Remaining limits

- Reference cities: Belgium (2), Netherlands (3), France (1), Turkey (1). Places far from these, especially other latitudes in the southern hemisphere, are calculated with the same rule but not verified.
- Diyanet's city coordinates are unknown; GeoNames coordinates can shift single times by a minute.
- With `hanafi` (asr-i sani) the app is 40–50 minutes later than Diyanet calendars by design.
