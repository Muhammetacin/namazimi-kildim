import { Platform, Settings } from 'react-native';

/**
 * True when the iOS smoke test launched the app with `-nkDiagnose YES`
 * (launch arguments land in NSUserDefaults). Opening the deep link on the
 * simulator shows a confirmation dialog that a script cannot accept.
 */
export function diagnoseRequested(): boolean {
  if (Platform.OS !== 'ios') return false;
  try {
    const value: unknown = Settings.get('nkDiagnose');
    return value === 'YES' || value === '1' || value === 1 || value === true;
  } catch {
    return false;
  }
}
