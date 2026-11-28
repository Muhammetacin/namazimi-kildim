# Prayer time verification against Diyanet (NK-028)

Owner decisions (2026-11-28): Claude fetches the reference tables from Diyanet; tolerance ±2 minutes; the Diyanet method is calculated (not embedded tables); summer is handled separately.

## References

Stored in `tests/fixtures/diyanet/` with institution, URL, retrieval date and retrieval method. Coordinates are GeoNames, because Diyanet does not publish its own.

| Fixture                        | City                     | Rows | Period                  | Retrieval                                                   |
| ------------------------------ | ------------------------ | ---- | ----------------------- | ----------------------------------------------------------- |
| sint-niklaas-autumn-2026       | Sint-Niklaas, BE (11912) | 31   | 2026-09-20 – 2026-10-20 | Official monthly table, fetched twice, identical            |
| ankara-2026                    | Ankara, TR (9206)        | 17   | April – December 2026   | Official pages as quoted by the search index (fetch failed) |
| diemen, eindhoven, beek, totes | NL/FR, independent check | 6    | Sept – Nov 2026         | Official pages as quoted by the search index                |
| sint-niklaas-summer-2026       | Sint-Niklaas, BE         | 7    | 2026-07-28 – 2026-08-03 | Official page as quoted by the search index; unverified     |

Gent itself was not reachable on the official site; Sint-Niklaas (20 km from Evergem, same province) is used instead. A Gent table from a Diyanet mirror (15–21 Nov 2026) also matched within ±1 min but is not stored because it is not the official source.

## Result

`tests/diyanet-reference.test.ts` checks every verified row within ±2 minutes. 235 of 324 verified times (73%) are exact; all are within ±2; ±2 occurs only in Ankara (Maghrib, Isha).

| City         | Fajr | Sunrise | Dhuhr | Asr   | Maghrib | Isha  |
| ------------ | ---- | ------- | ----- | ----- | ------- | ----- |
| Sint-Niklaas | 0…+1 | 0…+1    | −1…0  | 0     | −1…0    | −1…0  |
| Ankara       | 0    | 0…+1    | 0…+1  | −1…+1 | −1…+2   | −1…+2 |
| NL/FR checks | 0…+1 | 0…+1    | 0     | 0     | −1…0    | 0     |

(calculated minus Diyanet, minutes)

## Why not exact

- Diyanet's own city coordinates, rounding and astronomy are not published; residual ±1–2 minutes remain with any single rule.
- A single Isha adjustment does not fit both Turkey and abroad (−5 vs +1 minutes), nor does any single Isha angle between 15.5° and 17.5°. The calibration therefore uses separate Turkey/abroad values, validated on four additional cities abroad.
- **Summer at Belgian latitude (open):** in late July Diyanet's Fajr is 50–72 minutes later and Isha 40–57 minutes earlier than 18°/17°. The implied angle rises daily (about 13.0° → 14.1° in one week), so Diyanet uses an unpublished seasonal rule; middle-of-night, seventh-of-night and twilight-angle rules do not match. Sunrise, Dhuhr, Asr and Maghrib still match. A `test.failing` documents the gap; it starts failing once the rule is reproduced. Needed: Diyanet tables for May–August for a Belgian city.
- The Diyanet "İkindi" is asr-i evvel; with `hanafi` the app is 40–50 minutes later by design.
