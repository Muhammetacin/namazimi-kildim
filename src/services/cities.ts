import { createCityCatalog } from '../infrastructure/cities/city-catalog';
import { createDeviceLocation } from '../infrastructure/location/device-location';

/** Shared, lazily loaded city catalog and the platform location adapter. */
export const cityCatalog = createCityCatalog();
export const deviceLocation = createDeviceLocation();
