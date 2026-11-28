import * as Location from 'expo-location';
import type { LocationPort, PositionResult } from '../../application/location';
import { POSITION_TIMEOUT_MS, withTimeout } from './position-timeout';

type LocationApi = Pick<
  typeof Location,
  | 'requestForegroundPermissionsAsync'
  | 'hasServicesEnabledAsync'
  | 'getLastKnownPositionAsync'
  | 'getCurrentPositionAsync'
>;

/**
 * Native foreground location (iOS/Android) via expo-location. Background
 * location is disabled in app.json. Coarse accuracy is enough for prayer
 * times; coordinates are returned to the caller and never logged.
 */
export function createDeviceLocation(
  api: LocationApi = Location,
  timeoutMs = POSITION_TIMEOUT_MS,
): LocationPort {
  return {
    async requestForegroundPosition(): Promise<PositionResult> {
      try {
        const permission = await api.requestForegroundPermissionsAsync();
        if (permission.status !== 'granted') {
          return { status: 'denied', canAskAgain: permission.canAskAgain };
        }
        if (!(await api.hasServicesEnabledAsync()))
          return { status: 'unavailable' };
        const recent = await api.getLastKnownPositionAsync({
          maxAge: 10 * 60 * 1000,
        });
        const position =
          recent ??
          (await withTimeout(
            api.getCurrentPositionAsync({
              accuracy: Location.Accuracy.Balanced,
            }),
            timeoutMs,
          ));
        if (position === 'timeout') return { status: 'timeout' };
        return {
          status: 'granted',
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        };
      } catch {
        return { status: 'unavailable' };
      }
    },
  };
}
