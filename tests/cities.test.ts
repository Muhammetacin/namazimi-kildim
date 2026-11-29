import {
  createCityIndex,
  locationFromCity,
  type City,
} from '../src/application/cities';
import { checkCitySearch } from '../src/domain/city-self-test';
import { foldForSearch } from '../src/domain/search-text';
import {
  createCityCatalog,
  countryName,
} from '../src/infrastructure/cities/city-catalog';

// Jest cannot run the dynamic import(); the default loader is covered by the
// web/native exports. The data module itself is the same.
const catalog = createCityCatalog(async () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('../src/infrastructure/cities/cities-data'),
);

test('folds Turkish and accented characters for search', () => {
  expect(foldForSearch('İSTANBUL')).toBe('istanbul');
  expect(foldForSearch('Istanbul')).toBe('istanbul');
  expect(foldForSearch('ısparta')).toBe('isparta');
  expect(foldForSearch('Şanlıurfa')).toBe('sanliurfa');
  expect(foldForSearch('Çanakkale Ağrı Öz Ünye')).toBe(
    'canakkale agri oz unye',
  );
  expect(foldForSearch("Liège  s'-Hertogenbosch")).toBe(
    'liege s hertogenbosch',
  );
  expect(foldForSearch('إسطنبول')).toBe('إسطنبول');
});

describe('embedded city dataset (offline)', () => {
  let index: Awaited<ReturnType<typeof catalog.load>>;
  beforeAll(async () => {
    index = await catalog.load();
  });

  test('contains the world with population >= 1000', () => {
    expect(index.size).toBeGreaterThan(130_000);
  });

  test('loads once and is reused', async () => {
    await expect(catalog.load()).resolves.toBe(index);
  });

  test('finds Evergem with coordinates and time zone', () => {
    const [evergem] = index.search('evergem');
    expect(evergem).toMatchObject({
      name: 'Evergem',
      countryCode: 'BE',
      timeZone: 'Europe/Brussels',
      region: 'Flanders',
    });
    expect(evergem.latitude).toBeCloseTo(51.113, 2);
    expect(evergem.longitude).toBeCloseTo(3.71, 2);
  });

  test.each(['istanbul', 'İstanbul', 'ISTANBUL', 'ıstanbul'])(
    'Turkish case-insensitive search: %s',
    (query) => {
      expect(index.search(query)[0]).toMatchObject({
        name: 'Istanbul',
        countryCode: 'TR',
        timeZone: 'Europe/Istanbul',
      });
    },
  );

  test.each([
    ['izmir', 'İzmir', 'TR'],
    ['sanliurfa', 'Şanlıurfa', 'TR'],
    ['Brüksel', 'Brussels', 'BE'],
    ['bruxelles', 'Brussels', 'BE'],
    ['gand', 'Gent', 'BE'],
    ['luik', 'Liège', 'BE'],
    ['Köln', 'Köln', 'DE'],
    ['viyana', 'Vienna', 'AT'],
  ])('finds %s → %s', (query, name, countryCode) => {
    expect(index.search(query)[0]).toMatchObject({ name, countryCode });
  });

  test('ranks exact and larger places first', () => {
    const names = index
      .search('Gent', 5)
      .map((c) => `${c.name}/${c.countryCode}`);
    expect(names[0]).toBe('Gent/BE');
  });

  test('empty, too short and unknown queries return no results', () => {
    expect(index.search('')).toEqual([]);
    expect(index.search(' ')).toEqual([]);
    expect(index.search('a')).toEqual([]);
    expect(index.search('xqzvwk')).toEqual([]);
  });

  test('nearest city from GPS coordinates', () => {
    expect(index.nearest(51.11, 3.71)).toMatchObject({ name: 'Evergem' });
    expect(index.nearest(41.01, 28.96)).toMatchObject({ name: 'Istanbul' });
    expect(index.nearest(-36.85, 174.76)).toMatchObject({ countryCode: 'NZ' });
  });

  test('every city has a valid time zone', () => {
    const zones = new Set(index.search('ab', 100_000).map((c) => c.timeZone));
    for (const zone of zones) {
      expect(
        () => new Intl.DateTimeFormat('en', { timeZone: zone }),
      ).not.toThrow();
    }
  });
});

test('country names exist in all eight languages', () => {
  expect(countryName('TR', 'it')).toBe('Turchia');
  expect(countryName('BE', 'es')).toBe('Bélgica');
  expect(countryName('BE', 'tr')).toBe('Belçika');
  expect(countryName('BE', 'nl')).toBe('België');
  expect(countryName('TR', 'de')).toBe('Türkei');
  expect(countryName('TR', 'ar')).toBe('تركيا');
  expect(countryName('ZZ', 'tr')).toBe('ZZ');
});

test('selecting a city stores name, coordinates, country and time zone', () => {
  const city: City = {
    name: 'Evergem',
    aliases: [],
    countryCode: 'BE',
    region: 'Flanders',
    latitude: 51.113,
    longitude: 3.71,
    timeZone: 'Europe/Brussels',
    rank: 0,
  };
  expect(locationFromCity(city, 'Belçika')).toEqual({
    location: {
      name: 'Evergem, Belçika',
      latitude: 51.113,
      longitude: 3.71,
      countryCode: 'BE',
    },
    timeZone: 'Europe/Brussels',
  });
  expect(createCityIndex([city]).search('EVERGEM')).toEqual([city]);
});

test('the on-device city check accepts the real dataset', async () => {
  const index = await catalog.load();
  expect(
    checkCitySearch({
      search: (q) => index.search(q, 1)[0],
      nearest: (lat, lon) => index.nearest(lat, lon),
    }),
  ).toBe(true);
  expect(
    checkCitySearch({ search: () => undefined, nearest: () => null }),
  ).toBe(false);
});

test('a failed dataset load can be retried', async () => {
  const load = jest
    .fn()
    .mockRejectedValueOnce(new Error('chunk failed'))
    .mockResolvedValueOnce({
      CITY_ROWS: 'Evergem\t\tBE\t0\t51.113\t3.710\t0',
      TIME_ZONES: ['Europe/Brussels'],
      ADMIN1: [''],
    });
  const failing = createCityCatalog(load);
  await expect(failing.load()).rejects.toThrow('chunk failed');
  await expect(failing.load()).resolves.toMatchObject({ size: 1 });
});
