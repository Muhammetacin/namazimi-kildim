import { Stack } from 'expo-router';

/**
 * Ayarlar menu with its sub-screens: Konum, Bildirimler and Veri ve gizlilik
 * (NK-048, NK-106).
 */
export default function SettingsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
