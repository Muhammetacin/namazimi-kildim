import {
  addAbdest,
  decodeAbdestCounts,
  MAX_ABDEST_PER_DAY,
  mergeAbdest,
  sumAbdest,
} from '../src/domain/abdest';
import { localDate } from '../src/domain/local-date';

const d = localDate;

describe('abdest counts (NK-082)', () => {
  test('one number per day; never below zero; zero removes the day', () => {
    let counts = addAbdest({}, d('2026-12-01'), 1);
    counts = addAbdest(counts, d('2026-12-01'), 1);
    expect(counts).toEqual({ '2026-12-01': 2 });
    counts = addAbdest(counts, d('2026-12-01'), -5);
    expect(counts).toEqual({});
    expect(addAbdest({}, d('2026-12-01'), 500)['2026-12-01']).toBe(
      MAX_ABDEST_PER_DAY,
    );
  });

  test('period totals include both ends', () => {
    const counts = {
      '2026-11-30': 2,
      '2026-12-01': 3,
      '2026-12-31': 1,
      '2027-01-01': 4,
    } as const;
    expect(sumAbdest(counts, d('2026-12-01'), d('2026-12-31'))).toBe(4);
    expect(sumAbdest(counts, d('2026-11-01'), d('2027-12-31'))).toBe(10);
  });

  test('broken data is dropped entry by entry', () => {
    expect(
      decodeAbdestCounts({
        '2026-12-01': 2,
        '2026-02-30': 1,
        nope: 3,
        '2026-12-02': -1,
        '2026-12-03': 1.5,
        '2026-12-04': '2',
      }),
    ).toEqual({ '2026-12-01': 2 });
    expect(decodeAbdestCounts(null)).toEqual({});
    expect(decodeAbdestCounts([1, 2])).toEqual({});
  });

  test('an import never lowers a stored day', () => {
    expect(
      mergeAbdest(
        { '2026-12-01': 3, '2026-11-30': 1 },
        { '2026-12-01': 1, '2026-11-29': 2 },
      ),
    ).toEqual({ '2026-12-01': 3, '2026-11-30': 1, '2026-11-29': 2 });
  });
});
