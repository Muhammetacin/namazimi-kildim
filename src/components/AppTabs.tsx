import type { TFunction } from 'i18next';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { Icon } from './Icon';

export function AppTabs() {
  const { t } = useTranslation();
  return appTabs(t);
}

/** Pure element builder, so the tab structure can be tested without a navigator. */
export function appTabs(t: TFunction) {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: tokens.colors.primary,
        tabBarInactiveTintColor: tokens.colors.muted,
        tabBarStyle: { backgroundColor: tokens.colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('tabs.home'),
          tabBarIcon: ({ color }) => <Icon name="clock" color={color} />,
        }}
      />
      <Tabs.Screen
        name="vakitler"
        options={{
          title: t('tabs.times'),
          tabBarIcon: ({ color }) => <Icon name="calendar" color={color} />,
        }}
      />
      <Tabs.Screen
        name="takip"
        options={{
          title: t('tabs.track'),
          tabBarIcon: ({ color }) => <Icon name="grid" color={color} />,
        }}
      />
      <Tabs.Screen
        name="onboarding"
        options={{ href: null, tabBarStyle: { display: 'none' } }}
      />
      <Tabs.Screen
        name="ayarlar"
        options={{ href: null, tabBarStyle: { display: 'none' } }}
      />
      <Tabs.Screen
        name="diagnose"
        options={{ href: null, tabBarStyle: { display: 'none' } }}
      />
    </Tabs>
  );
}
