Pod::Spec.new do |s|
  s.name           = 'PrayerWidgetBridge'
  s.version        = '0.1.0'
  # Not named PrayerWidget: that is the widget extension's module (iOS 16),
  # and the app (iOS 15.1) would import that one instead.
  s.summary        = 'Shares the next prayer with the home-screen widget (NK-093).'
  s.description    = 'Writes the widget snapshot to the App Group and reloads the WidgetKit timelines.'
  s.author         = 'Namazımı Kıldım!'
  s.homepage       = 'https://github.com/muhammetacin/namazimi-kildim'
  s.license        = { :type => 'Proprietary' }
  s.platforms      = { :ios => '15.1' }
  s.source         = { :git => '' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES'
  }

  s.source_files = '**/*.{h,m,swift}'
end
