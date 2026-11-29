import {
  DEFAULT_SETTINGS,
  decodeSettings,
  type Settings,
} from '../domain/settings';
import { isStorageError, type Storage } from './storage';

export class InvalidSettingsError extends Error {
  /** Names of the invalid fields; never their values. */
  readonly fields: readonly string[];

  constructor(fields: readonly string[]) {
    super(`Invalid settings: ${fields.join(', ')}`);
    this.name = 'InvalidSettingsError';
    this.fields = fields;
  }
}

export type SettingsRepository = {
  /**
   * Stored settings, with defaults for missing or invalid fields. If the
   * stored value is unreadable the defaults are returned and the stored value
   * is left untouched until the user saves again.
   */
  get(): Promise<Settings>;
  /** Like `get`, and tells whether settings were ever saved. */
  load(): Promise<{ settings: Settings; stored: boolean }>;
  /** Validates and stores; rejects with InvalidSettingsError. */
  save(settings: Settings): Promise<Settings>;
  update(change: (current: Settings) => Settings): Promise<Settings>;
};

export function createSettingsRepository(storage: Storage): SettingsRepository {
  async function load(): Promise<{ settings: Settings; stored: boolean }> {
    let raw: unknown;
    try {
      raw = await storage.readSettings();
    } catch (error) {
      if (isStorageError(error) && error.kind === 'corrupt') {
        return { settings: DEFAULT_SETTINGS, stored: false };
      }
      throw error;
    }
    if (raw === null || raw === undefined) {
      return { settings: DEFAULT_SETTINGS, stored: false };
    }
    return { settings: decodeSettings(raw).value, stored: true };
  }

  async function get(): Promise<Settings> {
    return (await load()).settings;
  }

  async function save(settings: Settings): Promise<Settings> {
    const decoded = decodeSettings(settings);
    if (decoded.issues.length > 0) {
      throw new InvalidSettingsError(
        decoded.issues.map((issue) => issue.field),
      );
    }
    await storage.writeSettings(decoded.value);
    return decoded.value;
  }

  return {
    get,
    load,
    save,
    async update(change) {
      return save(change(await get()));
    },
  };
}
