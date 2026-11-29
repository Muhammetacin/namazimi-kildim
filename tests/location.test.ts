import { createCityIndex, type City } from '../src/application/cities';
import {
  applyDeviceLocation,
  selectCity,
  type CityCatalog,
  type LocationPort,
  type PositionResult,
} from '../src/application/location';
import { createSettingsRepository } from '../src/application/settings-repository';
import { DEFAULT_SETTINGS } from '../src/domain/settings';
import { countryName } from '../src/infrastructure/cities/city-catalog';
// eslint-disable-next-line import/no-duplicates
import { createDeviceLocation as createNativeLocation } from '../src/infrastructure/location/device-location';
// eslint-disable-next-line import/no-duplicates -- the resolver maps both paths to .web.ts
import { createDeviceLocation as createWebLocation } from '../src/infrastructure/location/device-location.web';
import { createMemoryStorage } from '../src/infrastructure/storage/memory-storage';

const city = (
  name: string,
  countryCode: string,
  latitude: number,
  longitude: number,
  timeZone: string,
): City => ({
  name,
  aliases: [],
  countryCode,
  region: '',
  latitude,
  longitude,
  timeZone,
  rank: 0,
});
const istanbul = city('Istanbul', 'TR', 41.014, 28.95, 'Europe/Istanbul');
const catalog: CityCatalog = {
  load: async () =>
    createCityIndex([
      city('Evergem', 'BE', 51.113, 3.71, 'Europe/Brussels'),
      istanbul,
    ]),
  countryName,
};

function setup(result: PositionResult) {
  const settings = createSettingsRepository(createMemoryStorage());
  const position: LocationPort = {
    requestForegroundPosition: jest.fn(async () => result),
  };
  return { settings, position };
}

describe('Konumumu kullan / Otomatik konum', () => {
  test('granted: stores the nearest city and its time zone', async () => {
    const { settings, position } = setup({
      status: 'granted',
      latitude: 41.02,
      longitude: 28.97,
    });
    const result = await applyDeviceLocation({ position, catalog, settings });
    expect(result.status).toBe('updated');
    await expect(settings.get()).resolves.toMatchObject({
      autoLocation: true,
      timeZone: 'Europe/Istanbul',
      location: {
        name: 'Istanbul, Türkiye',
        countryCode: 'TR',
        latitude: 41.014,
        longitude: 28.95,
      },
    });
  });

  test('the raw GPS coordinates are not stored', async () => {
    const { settings, position } = setup({
      status: 'granted',
      latitude: 41.0234567,
      longitude: 28.9712345,
    });
    await applyDeviceLocation({ position, catalog, settings });
    expect(JSON.stringify(await settings.get())).not.toMatch(
      /41\.0234567|28\.9712345/,
    );
  });

  test.each<PositionResult>([
    { status: 'denied', canAskAgain: false },
    { status: 'unavailable' },
    { status: 'timeout' },
  ])(
    '$status: keeps the manual location and switches auto off',
    async (outcome) => {
      const { settings, position } = setup(outcome);
      await settings.save({ ...DEFAULT_SETTINGS, autoLocation: true });
      await expect(
        applyDeviceLocation({ position, catalog, settings }),
      ).resolves.toEqual(outcome);
      await expect(settings.get()).resolves.toEqual({
        ...DEFAULT_SETTINGS,
        autoLocation: false,
      });
    },
  );

  test('manual selection switches automatic location off', async () => {
    const { settings } = setup({ status: 'unavailable' });
    await settings.save({ ...DEFAULT_SETTINGS, autoLocation: true });
    const saved = await selectCity({ catalog, settings, city: istanbul });
    expect(saved).toMatchObject({
      autoLocation: false,
      timeZone: 'Europe/Istanbul',
    });
  });
});

describe('native adapter (expo-location)', () => {
  const coords = { coords: { latitude: 51.1, longitude: 3.7 } };
  function api(overrides: Record<string, jest.Mock> = {}) {
    return {
      requestForegroundPermissionsAsync: jest.fn(async () => ({
        status: 'granted',
        canAskAgain: true,
      })),
      hasServicesEnabledAsync: jest.fn(async () => true),
      getLastKnownPositionAsync: jest.fn(async () => null),
      getCurrentPositionAsync: jest.fn(async () => coords),
      ...overrides,
    } as never;
  }

  test('asks only for foreground permission and returns the position', async () => {
    const a = api();
    await expect(
      createNativeLocation(a).requestForegroundPosition(),
    ).resolves.toEqual({
      status: 'granted',
      latitude: 51.1,
      longitude: 3.7,
    });
  });

  test('uses a recent last known position without waiting for GPS', async () => {
    const getCurrentPositionAsync = jest.fn();
    const a = api({
      getLastKnownPositionAsync: jest.fn(async () => coords),
      getCurrentPositionAsync,
    });
    await createNativeLocation(a).requestForegroundPosition();
    expect(getCurrentPositionAsync).not.toHaveBeenCalled();
  });

  test('denied, services off, timeout and errors', async () => {
    await expect(
      createNativeLocation(
        api({
          requestForegroundPermissionsAsync: jest.fn(async () => ({
            status: 'denied',
            canAskAgain: false,
          })),
        }),
      ).requestForegroundPosition(),
    ).resolves.toEqual({ status: 'denied', canAskAgain: false });
    await expect(
      createNativeLocation(
        api({ hasServicesEnabledAsync: jest.fn(async () => false) }),
      ).requestForegroundPosition(),
    ).resolves.toEqual({ status: 'unavailable' });
    await expect(
      createNativeLocation(
        api({ getCurrentPositionAsync: jest.fn(() => new Promise(() => {})) }),
        10,
      ).requestForegroundPosition(),
    ).resolves.toEqual({ status: 'timeout' });
    await expect(
      createNativeLocation(
        api({
          getCurrentPositionAsync: jest.fn(async () =>
            Promise.reject(new Error('x')),
          ),
        }),
      ).requestForegroundPosition(),
    ).resolves.toEqual({ status: 'unavailable' });
  });
});

describe('web adapter (browser Geolocation)', () => {
  const geolocation = (outcome: {
    coords?: { latitude: number; longitude: number };
    code?: number;
  }) => ({
    getCurrentPosition: jest.fn(
      (ok: PositionCallback, fail?: PositionErrorCallback | null) => {
        if (outcome.coords)
          ok({ coords: outcome.coords } as GeolocationPosition);
        else fail?.({ code: outcome.code } as GeolocationPositionError);
      },
    ),
  });

  test('granted', async () => {
    const env = {
      geolocation: geolocation({ coords: { latitude: 41, longitude: 29 } }),
      isSecureContext: true,
    };
    await expect(
      createWebLocation(env).requestForegroundPosition(),
    ).resolves.toEqual({
      status: 'granted',
      latitude: 41,
      longitude: 29,
    });
  });

  test.each([
    [1, { status: 'denied', canAskAgain: false }],
    [2, { status: 'unavailable' }],
    [3, { status: 'timeout' }],
  ])('error code %i', async (code, expected) => {
    const env = { geolocation: geolocation({ code }), isSecureContext: true };
    await expect(
      createWebLocation(env).requestForegroundPosition(),
    ).resolves.toEqual(expected);
  });

  test('requires HTTPS and a Geolocation API', async () => {
    const insecure = {
      geolocation: geolocation({ coords: { latitude: 1, longitude: 1 } }),
      isSecureContext: false,
    };
    await expect(
      createWebLocation(insecure).requestForegroundPosition(),
    ).resolves.toEqual({ status: 'unavailable' });
    expect(insecure.geolocation.getCurrentPosition).not.toHaveBeenCalled();
    await expect(
      createWebLocation({}).requestForegroundPosition(),
    ).resolves.toEqual({ status: 'unavailable' });
  });
});
