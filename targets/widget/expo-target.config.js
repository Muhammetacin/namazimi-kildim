/**
 * iOS widget extension (NK-093): next prayer, countdown and today's n/5 on
 * the home screen and the Lock Screen, and the Live Activity of the current
 * prayer (NK-110). Data comes from the app through the
 * App Group of the app's bundle id (see modules/prayer-widget).
 * @type {import('@bacons/apple-targets/app.plugin').ConfigFunction}
 */
module.exports = (config) => ({
  type: 'widget',
  name: 'PrayerWidget',
  displayName: 'Namazımı Kıldım!',
  bundleIdentifier: '.widget',
  // 16.1: Live Activities (NK-110).
  deploymentTarget: '16.1',
  frameworks: ['SwiftUI', 'WidgetKit', 'ActivityKit'],
  colors: {
    $accent: { light: '#086347', dark: '#4CC28F' },
    $widgetBackground: { light: '#F5EEE3', dark: '#111A16' },
    brand: { light: '#086347', dark: '#4CC28F' },
    ink: { light: '#40362B', dark: '#ECE4D6' },
    muted: { light: '#786A56', dark: '#A99D8A' },
  },
  entitlements: {
    'com.apple.security.application-groups': [
      `group.${config.ios.bundleIdentifier}`,
    ],
  },
});
