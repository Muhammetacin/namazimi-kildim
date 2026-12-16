import type { TFunction } from 'i18next';
import { Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { palette, type Palette } from '../theme/palette';
import { useColors } from '../theme/theme';
import { useLayoutRtl } from './direction';
import { useFit } from './fit';
import { Icon } from './Icon';

export function AppTabs() {
  const { t } = useTranslation();
  const rtl = useLayoutRtl();
  const { bottom } = useSafeAreaInsets();
  const { compact } = useFit();
  const colors = useColors();
  return appTabs(t, {
    rtl,
    colors,
    bottomInset: bottom,
    height: compact ? TAB_BAR_HEIGHT_COMPACT : TAB_BAR_HEIGHT,
  });
}

/** Tab bar height above the home indicator: icon, label and room around. */
export const TAB_BAR_HEIGHT = 64;
const TAB_BAR_HEIGHT_COMPACT = 62;

/** Pure element builder, so the tab structure can be tested without a navigator. */
export function appTabs(
  t: TFunction,
  {
    rtl = false,
    bottomInset = 0,
    height = TAB_BAR_HEIGHT,
    colors = palette,
  }: {
    rtl?: boolean;
    bottomInset?: number;
    height?: number;
    colors?: Palette;
  } = {},
) {
  // A line between neighbouring tabs shows where each one can be tapped
  // (owner feedback 2026-12-01). The first tab has none; in Arabic the
  // tabs run right to left.
  const separator = {
    [rtl ? 'borderRightWidth' : 'borderLeftWidth']: 1,
    [rtl ? 'borderRightColor' : 'borderLeftColor']: colors.rowBorder,
  };
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.background,
          // Room for the label's descenders ("p" in Takip was cut off on
          // iPhone, owner feedback 2026-12-01).
          height: height + bottomInset,
          paddingTop: 4,
          paddingBottom: bottomInset + 4,
        },
        tabBarLabelStyle: { fontSize: 12, lineHeight: 16 },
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
          tabBarItemStyle: separator,
          title: t('tabs.times'),
          tabBarIcon: ({ color }) => <Icon name="calendar" color={color} />,
        }}
      />
      <Tabs.Screen
        name="takip"
        options={{
          tabBarItemStyle: separator,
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
