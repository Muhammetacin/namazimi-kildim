import {
  createCityIndex,
  type City,
  type CityIndex,
} from '../../application/cities';
import type { CityCatalog } from '../../application/location';
import type { Language } from '../../domain/settings';
import { COUNTRY_NAMES } from './country-names';

type Dataset = {
  CITY_ROWS: string;
  TIME_ZONES: readonly string[];
  ADMIN1: readonly string[];
};

/** Parses the generated tab-separated rows (see scripts/generate-cities.js). */
export function parseCities(data: Dataset): City[] {
  const lines = data.CITY_ROWS.split('\n');
  const cities: City[] = new Array(lines.length);
  for (let rank = 0; rank < lines.length; rank++) {
    const [name, aliases, countryCode, admin, lat, lon, tz] =
      lines[rank].split('\t');
    cities[rank] = {
      name,
      aliases: aliases ? aliases.split('|') : [],
      countryCode,
      region: data.ADMIN1[Number(admin)] ?? '',
      latitude: Number(lat),
      longitude: Number(lon),
      timeZone: data.TIME_ZONES[Number(tz)],
      rank,
    };
  }
  return cities;
}

export function countryName(countryCode: string, language: Language): string {
  return COUNTRY_NAMES[language]?.[countryCode] ?? countryCode;
}

/**
 * Offline catalog of ~135,000 places (GeoNames, CC BY 4.0). The 5 MB dataset
 * is imported lazily on first use, so it does not slow down app start and is
 * a separate chunk on web.
 */
export function createCityCatalog(
  loadDataset: () => Promise<Dataset> = () => import('./cities-data'),
): CityCatalog {
  let index: Promise<CityIndex> | null = null;
  return {
    load() {
      index ??= loadDataset().then((data) =>
        createCityIndex(parseCities(data)),
      );
      index.catch(() => {
        index = null;
      });
      return index;
    },
    countryName,
  };
}
