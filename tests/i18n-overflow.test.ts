import { resources } from '../src/i18n';

/**
 * Overflow budgets (NK-049): text that sits in a fixed-width place must fit
 * in every language, so long Dutch and German words are caught before a
 * device test. Budgets are characters at the font size of that place on a
 * 320–360 pt wide phone.
 */
const BUDGETS: Record<string, number> = {
  tabs: 10, // tab bar label
  'onboarding.steps': 10, // stepper label under a 32 pt circle
  'tracking.periods': 9, // segmented control
  'tracking.weekdaysShort': 4, // 7 grid columns
  'tracking.monthsShort': 4, // year heatmap label above 4–5 columns
  prayers: 15, // five tracking columns and time rows
  'settings.methods': 22, // select box
  'settings.asr': 22,
  'settings.formats': 22,
  'notifications.sounds': 22,
  'settings.method': 20, // label next to a select box
  'settings.asrLabel': 20,
  'settings.language': 20,
  'settings.timeFormat': 20,
  'notifications.sound': 20,
  'settings.autoLocation': 28, // label next to a toggle
  'settings.reminders': 28,
  'notifications.enabled': 28,
  'home.markPrayed': 30, // primary button
  'home.marked': 30,
  'home.notYet': 32,
  'onboarding.continue': 24,
  'onboarding.ready': 24,
  'tracking.prayedUnit': 10,
  'tracking.completeUnit': 10,
  'detail.ringLabel': 16, // inside the 155 pt ring
};

function texts(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (Array.isArray(node)) return node.flatMap(texts);
  if (node && typeof node === 'object')
    return Object.values(node).flatMap(texts);
  return [];
}

function at(tree: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (node, key) => (node as Record<string, unknown>)?.[key],
      tree,
    );
}

const cases = Object.keys(resources).flatMap((language) =>
  Object.entries(BUDGETS).map(
    ([path, budget]) => [language, path, budget] as const,
  ),
);

test.each(cases)('%s %s fits in %i characters', (language, path, budget) => {
  const values = texts(
    at(resources[language as keyof typeof resources].translation, path),
  );
  expect(values.length).toBeGreaterThan(0);
  const tooLong = values.filter((value) => [...value].length > budget);
  expect(tooLong).toEqual([]);
});
