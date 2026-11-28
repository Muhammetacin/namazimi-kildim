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
  /** Validates and stores; rejects with InvalidSettingsError. */
  save(settings: Settings): Promise<Settings>;
  update(change: (current: Settings) => Settings): Promise<Settings>;
};

export function createSettingsRepository(storage: Storage): SettingsRepository {
  async function get(): Promise<Settings> {
    let raw: unknown;
    try {
      raw = await storage.readSettings();
    } catch (error) {
      if (isStorageError(error) && error.kind === 'corrupt') {
        return DEFAULT_SETTINGS;
      }
      throw error;
    }
    if (raw === null || raw === undefined) return DEFAULT_SETTINGS;
    return decodeSettings(raw).value;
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
    save,
    async update(change) {
      return save(change(await get()));
    },
  };
}
