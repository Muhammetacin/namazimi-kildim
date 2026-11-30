import { render, screen } from '@testing-library/react-native';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { appTabs } from '../src/components/AppTabs';
import { testI18n } from './support/i18n';
import { Screen } from '../src/components/Screen';
import { tokens } from '../src/theme/tokens';

const RootLayout = () => appTabs(testI18n.t);

test('exposes the three approved primary tab destinations', () => {
  const layout = RootLayout();
  const tabs = layout.props.children;
  const names = tabs.slice(0, 3).map((tab: { props: { name: string } }) => {
    return tab.props.name;
  });
  expect(names).toEqual(['index', 'vakitler', 'takip']);
  expect(
    tabs
      .slice(0, 3)
      .map(
        (tab: { props: { options: { title: string } } }) =>
          tab.props.options.title,
      ),
  ).toEqual(['Saat', 'Vakitler', 'Takip']);
  expect(tabs[3].props.options.href).toBeNull();
  expect(tabs[4].props.options.href).toBeNull();
  expect(tabs[5].props).toMatchObject({
    name: 'diagnose',
    options: { href: null },
  });
});

test('uses a scrolling screen with a bounded flexible content width', () => {
  render(
    <Screen>
      <Text>x</Text>
    </Screen>,
  );
  const scroll = screen.UNSAFE_getByType(ScrollView);
  expect(StyleSheet.flatten(scroll.props.contentContainerStyle).flexGrow).toBe(
    1,
  );
  expect(
    StyleSheet.flatten(screen.getByText('x').parent!.parent!.props.style),
  ).toMatchObject({
    width: '100%',
    maxWidth: tokens.contentWidth,
  });
});

test('tabs use the approved clock, calendar and grid icons in the tab color', () => {
  const layout = RootLayout();
  const tabs = layout.props.children;
  const icons = tabs
    .slice(0, 3)
    .map(
      (tab: {
        props: { options: { tabBarIcon: (p: { color: string }) => unknown } };
      }) => tab.props.options.tabBarIcon({ color: '#123456' }),
    );
  expect(
    icons.map((icon: { props: { name: string } }) => icon.props.name),
  ).toEqual(['clock', 'calendar', 'grid']);
  for (const icon of icons) {
    expect((icon as { props: { color: string } }).props.color).toBe('#123456');
  }
});

test('inactive tabs use the muted color and active tabs emerald', () => {
  const options = RootLayout().props.screenOptions;
  expect(options.tabBarActiveTintColor).toBe(tokens.colors.primary);
  expect(options.tabBarInactiveTintColor).toBe(tokens.colors.muted);
});
