import { useEffect, useState } from 'react';
import type { InstallState, PwaState } from './pwa-types';

// './pwa' would resolve to this file on the web: share via pwa-types.
export { NO_PWA } from './pwa-types';
export type { InstallState, PwaState } from './pwa-types';

type BeforeInstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

/** Base path of the deployment, from the script URL (/namazimi-kildim/). */
function basePath(): string {
  const script = document.querySelector<HTMLScriptElement>(
    'script[src*="/_expo/"]',
  );
  const src = script?.getAttribute('src') ?? '/';
  return src.slice(0, src.indexOf('_expo/'));
}

let waiting: ServiceWorker | null = null;
let deferredPrompt: BeforeInstallPrompt | null = null;
let updating = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

/** Registers the service worker once (NK-060). Never in development. */
export function registerServiceWorker(): void {
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator))
    return;
  if (typeof __DEV__ !== 'undefined' && __DEV__) return;
  const base = basePath();
  navigator.serviceWorker
    .register(`${base}sw.js`, { scope: base })
    .then((registration) => {
      const track = (worker: ServiceWorker | null) => {
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          // "installed" with a controller = an update, not the first install.
          if (
            worker.state === 'installed' &&
            navigator.serviceWorker.controller
          ) {
            waiting = worker;
            notify();
          }
        });
      };
      if (registration.waiting && navigator.serviceWorker.controller) {
        waiting = registration.waiting;
        notify();
      }
      track(registration.installing);
      registration.addEventListener('updatefound', () =>
        track(registration.installing),
      );
      // Check for a new version when the app returns to the foreground.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void registration.update();
      });
    })
    .catch(() => undefined);
  // Reload only after "Yenile": the first install also changes the
  // controller (clients.claim) and must not interrupt the user.
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!updating) return;
    updating = false;
    window.location.reload();
  });
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPrompt;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

function standalone(): boolean {
  return (
    window.matchMedia?.('(display-mode: standalone)').matches === true ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIosSafari(): boolean {
  const ua = navigator.userAgent;
  const ios =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return ios && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
}

function installState(): InstallState {
  // An installed app does not offer to install itself again (NK-062).
  if (standalone()) return { kind: 'none' };
  if (deferredPrompt) {
    const prompt = deferredPrompt;
    return {
      kind: 'prompt',
      async install() {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        deferredPrompt = null;
        notify();
        return choice.outcome === 'accepted';
      },
    };
  }
  return isIosSafari() ? { kind: 'ios' } : { kind: 'none' };
}

export function usePwa(): PwaState {
  const [, setVersion] = useState(0);
  useEffect(() => {
    const listener = () => setVersion((n) => n + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return {
    updateReady: waiting !== null,
    applyUpdate: () => {
      if (!waiting) return;
      updating = true;
      waiting.postMessage('skip-waiting');
    },
    install: installState(),
  };
}
