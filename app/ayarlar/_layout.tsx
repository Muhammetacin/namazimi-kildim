import { Stack } from 'expo-router';

/**
 * Ayarlar menu with its sub-screens: Konum, Namaz vakitleri, Bildirimler,
 * Genel and Veri ve gizlilik (NK-048).
 */
export default function SettingsLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
