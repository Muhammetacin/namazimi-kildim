import type { Settings } from '../domain/settings';
import { locationFromCity, type City, type CityIndex } from './cities';
import type { SettingsRepository } from './settings-repository';

/**
 * Foreground position only; no background tracking. Coordinates are used
 * once to pick the nearest city and are never logged or stored as history.
 */
export type PositionResult =
  | { status: 'granted'; latitude: number; longitude: number }
  /** The user refused the permission (now or permanently). */
  | { status: 'denied'; canAskAgain: boolean }
  /** Location services are off, unsupported, or the page is not HTTPS. */
  | { status: 'unavailable' }
  | { status: 'timeout' };

export type LocationPort = {
  requestForegroundPosition(): Promise<PositionResult>;
};

export type CityCatalog = {
  load(): Promise<CityIndex>;
  countryName(countryCode: string, language: Settings['language']): string;
};

export type AutoLocationResult =
  | { status: 'updated'; settings: Settings; city: City }
  | Exclude<PositionResult, { status: 'granted' }>;

/**
 * "Konumumu kullan" / "Otomatik konum": asks for the foreground position and
 * stores the nearest city with its time zone. On denial or failure the
 * current (manual) location stays unchanged and `autoLocation` is switched
 * off, so the user falls back to manual selection.
 */
export async function applyDeviceLocation(deps: {
  position: LocationPort;
  catalog: CityCatalog;
  settings: SettingsRepository;
}): Promise<AutoLocationResult> {
  const result = await deps.position.requestForegroundPosition();
  if (result.status !== 'granted') {
    const current = await deps.settings.get();
    if (current.autoLocation) {
      await deps.settings.save({ ...current, autoLocation: false });
    }
    return result;
  }
  const index = await deps.catalog.load();
  const city = index.nearest(result.latitude, result.longitude);
  if (!city) return { status: 'unavailable' };
  const settings = await deps.settings.update((current) => ({
    ...current,
    ...locationFromCity(
      city,
      deps.catalog.countryName(city.countryCode, current.language),
    ),
    autoLocation: true,
  }));
  return { status: 'updated', settings, city };
}

/** Manual city selection switches automatic location off. */
export function selectCity(deps: {
  catalog: CityCatalog;
  settings: SettingsRepository;
  city: City;
}): Promise<Settings> {
  return deps.settings.update((current) => ({
    ...current,
    ...locationFromCity(
      deps.city,
      deps.catalog.countryName(deps.city.countryCode, current.language),
    ),
    autoLocation: false,
  }));
}
