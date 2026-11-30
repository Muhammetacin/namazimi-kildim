/**
 * PWA services (web only, see pwa.web.ts). Native apps have no service
 * worker, update banner or install prompt.
 */
import { NO_PWA, type PwaState } from './pwa-types';

export type { InstallState, PwaState } from './pwa-types';
export { NO_PWA } from './pwa-types';

export function usePwa(): PwaState {
  return NO_PWA;
}

export function registerServiceWorker(): void {}
