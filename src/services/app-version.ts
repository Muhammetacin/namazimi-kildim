import Constants from 'expo-constants';

/** Version of the running build (app.json `version`), not a prototype label (NK-048). */
export function appVersion(): string {
  return Constants.expoConfig?.version ?? '';
}
