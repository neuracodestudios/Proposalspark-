import { EMPTY_SETTINGS, type UserSettings } from "../types/models";

const KEY = "proposalspark.settings.v1";

export interface SettingsRepository {
  get(): Promise<UserSettings>;
  save(settings: UserSettings): Promise<void>;
}

class LocalStorageSettingsRepository implements SettingsRepository {
  async get(): Promise<UserSettings> {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? { ...EMPTY_SETTINGS, ...JSON.parse(raw) } : { ...EMPTY_SETTINGS };
    } catch {
      return { ...EMPTY_SETTINGS };
    }
  }

  async save(settings: UserSettings): Promise<void> {
    localStorage.setItem(KEY, JSON.stringify(settings));
  }
}

export const settingsRepository: SettingsRepository = new LocalStorageSettingsRepository();
