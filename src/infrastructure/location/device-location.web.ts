import type { LocationPort, PositionResult } from '../../application/location';
import { POSITION_TIMEOUT_MS } from './position-timeout';

type GeolocationEnv = {
  geolocation?: Pick<Geolocation, 'getCurrentPosition'>;
  isSecureContext?: boolean;
};

function defaultEnv(): GeolocationEnv {
  return {
    geolocation: globalThis.navigator?.geolocation,
    isSecureContext: (globalThis as { isSecureContext?: boolean })
      .isSecureContext,
  };
}

/**
 * Browser Geolocation fallback for the PWA. Requires HTTPS (secure context);
 * otherwise the user selects a city manually.
 */
export function createDeviceLocation(
  env: GeolocationEnv = defaultEnv(),
  timeoutMs = POSITION_TIMEOUT_MS,
): LocationPort {
  return {
    requestForegroundPosition() {
      return new Promise<PositionResult>((resolve) => {
        if (!env.geolocation || env.isSecureContext === false) {
          resolve({ status: 'unavailable' });
          return;
        }
        try {
          env.geolocation.getCurrentPosition(
            (position) =>
              resolve({
                status: 'granted',
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
              }),
            (error) => {
              if (error.code === 1)
                resolve({ status: 'denied', canAskAgain: false });
              else if (error.code === 3) resolve({ status: 'timeout' });
              else resolve({ status: 'unavailable' });
            },
            {
              enableHighAccuracy: false,
              maximumAge: 10 * 60 * 1000,
              timeout: timeoutMs,
            },
          );
        } catch {
          resolve({ status: 'unavailable' });
        }
      });
    },
  };
}
