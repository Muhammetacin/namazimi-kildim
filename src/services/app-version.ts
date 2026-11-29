import * as Application from 'expo-application';
import Constants from 'expo-constants';

/**
 * Version of the running build (NK-048), not a prototype label: the native
 * app version on iOS and Android, the `app.json` version on the web.
 */
export function appVersion(): string {
  return (
    Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? ''
  );
}
