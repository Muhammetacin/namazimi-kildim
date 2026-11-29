import { foldForSearch } from '../domain/search-text';
import type { LocationSetting } from '../domain/settings';

export type City = {
  readonly name: string;
  readonly aliases: readonly string[];
  readonly countryCode: string;
  /** First-level region, e.g. "Flanders"; may be empty. */
  readonly region: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly timeZone: string;
  /** 0 = most populous; used for ranking. */
  readonly rank: number;
};

export type CityIndex = {
  readonly size: number;
  search(query: string, limit?: number): City[];
  nearest(latitude: number, longitude: number): City | null;
};

type Entry = { city: City; keys: string[] };

/** Minimum folded query length; shorter queries return no results. */
export const MIN_QUERY_LENGTH = 2;

export function createCityIndex(cities: readonly City[]): CityIndex {
  const entries: Entry[] = cities.map((city) => ({
    city,
    keys: [city.name, ...city.aliases].map(foldForSearch),
  }));

  function score(entry: Entry, query: string): number {
    let best = 0;
    for (const key of entry.keys) {
      if (key === query) return 3;
      if (key.startsWith(query)) best = Math.max(best, 2);
      else if (key.includes(` ${query}`)) best = Math.max(best, 1);
    }
    return best;
  }

  return {
    size: entries.length,
    search(query, limit = 20) {
      const folded = foldForSearch(query);
      if (folded.length < MIN_QUERY_LENGTH) return [];
      const hits: { entry: Entry; score: number }[] = [];
      for (const entry of entries) {
        const s = score(entry, folded);
        if (s > 0) hits.push({ entry, score: s });
      }
      return hits
        .sort(
          (a, b) => b.score - a.score || a.entry.city.rank - b.entry.city.rank,
        )
        .slice(0, limit)
        .map((hit) => hit.entry.city);
    },
    nearest(latitude, longitude) {
      let best: City | null = null;
      let bestDistance = Infinity;
      const cosLat = Math.cos((latitude * Math.PI) / 180);
      for (const { city } of entries) {
        const dLat = city.latitude - latitude;
        let dLon = Math.abs(city.longitude - longitude);
        if (dLon > 180) dLon = 360 - dLon;
        const distance = dLat * dLat + (dLon * cosLat) ** 2;
        if (distance < bestDistance) {
          bestDistance = distance;
          best = city;
        }
      }
      return best;
    },
  };
}

/** Display name stored in the settings, e.g. "Evergem, Belçika". */
export function cityLabel(city: City, countryName: string): string {
  return `${city.name}, ${countryName}`;
}

export function locationFromCity(
  city: City,
  countryName: string,
): { location: LocationSetting; timeZone: string } {
  return {
    location: {
      name: cityLabel(city, countryName),
      latitude: city.latitude,
      longitude: city.longitude,
      countryCode: city.countryCode,
    },
    timeZone: city.timeZone,
  };
}
