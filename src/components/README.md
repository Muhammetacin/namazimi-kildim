# Presentation components

Shared accessible UI components; follow Final Design v1.3.

## Shared screen parts (Epic 05)

- `ScreenHeader`: top bar of Saat, Vakitler and Takip with the v1.3 settings icon (two sliders). Props: `location` (+ `pin`) or `title`.
- `EmptyState`: title, optional body and action; `tone="alert"` for errors. Used for loading, dates without times (polar day/night) and storage errors. All texts come from i18n.
- `PrayerDial`: the 24-hour dial; geometry in `dial-geometry.ts` (pure, tested over a year of dates). Has a text equivalent via `accessibilityLabel`.
- `DailyTracker`, `TimesList`, `DateNavigator`: today's five squares, the six time rows and the ‹ date › navigation.
- No hard-coded user-facing text in `app/` and `src/components/`: a test enforces it (except the diagnose screen's test markers).

## Tracking (Epic 06)

- `SegmentedControl`: the Hafta / Ay / Yıl switch (tabs with selected state).
- `HeatGrid`: week and month heatmap, Monday first, day numbers, today outlined, future days inactive.
- `YearHeatmap`: 9 pt year grid in a horizontal scroll that opens at today's month. Cells are below the 48 pt target, so month labels (open the month view) and a text summary are the accessible route.
- `HeatLegend`, `DayRing` (0/5 hides the arc), `BackHeader` (‹ title for sub-screens).
- `heatmap.ts`: pure period, colour and year-layout helpers (tested without rendering).

## Onboarding and settings (Epic 07)

- `OnboardingSteps` (Dil · Konum · Başla), `WelcomeDial`, `LanguageList` with `LanguageFlag` (built-in SVG flags) and `languages.ts`.
- `LocationPicker` and `NotificationPreferences`: one component, two modes (`onboarding` with stepper; `settings` with back header and "Tamam").
- `OptionCard` (city and "Konumumu kullan" cards), `Select` (list dialog, same on iOS, Android and web; 45 % wide, under its label on phones narrower than 360 pt), `Toggle`, `SectionHeading`, `SettingRow`, `LinkRow`, `RadioRow`, `TextButton`.
- `direction.ts`: `useLayoutRtl()` and `chevrons()` for arrows that follow the reading direction.
