/** Shared by pwa.ts (native) and pwa.web.ts. */
export type InstallState =
  /** Installed (standalone) or not a browser: nothing to offer. */
  | { kind: 'none' }
  /** The browser offers an install prompt (Chromium). */
  | { kind: 'prompt'; install: () => Promise<boolean> }
  /** iOS Safari: only "Share → Add to Home Screen" (NK-062). */
  | { kind: 'ios' };

export type PwaState = {
  /** A new version is installed and waits. */
  updateReady: boolean;
  applyUpdate: () => void;
  install: InstallState;
};

export const NO_PWA: PwaState = {
  updateReady: false,
  applyUpdate: () => undefined,
  install: { kind: 'none' },
};
