import { heatScale, heatTextColor } from '../src/components/heatmap';
import { darkPalette, palette } from '../src/theme/palette';

test('preserves approved primary design tokens', () => {
  expect(palette.background).toBe('#F5EEE3');
  expect(palette.primary).toBe('#086347');
  expect(palette.text).toBe('#40362B');
});

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

test('muted text is the owner-approved darker tone', () => {
  expect(palette.muted).toBe('#786A56');
});

test.each([palette.background, '#FBF7F0', '#EEF4E8'])(
  'muted text meets WCAG AA (4.5:1) on %s',
  (surface) => {
    expect(contrast(palette.muted, surface)).toBeGreaterThanOrEqual(4.5);
  },
);

test('body text, emerald and button text meet WCAG AA on paper', () => {
  expect(contrast(palette.text, palette.background)).toBeGreaterThanOrEqual(
    4.5,
  );
  expect(contrast(palette.primary, palette.background)).toBeGreaterThanOrEqual(
    4.5,
  );
  expect(contrast(palette.white, palette.primary)).toBeGreaterThanOrEqual(4.5);
});

test('completed stepper number keeps AA contrast on its fill', () => {
  expect(contrast(palette.primary, palette.progress)).toBeGreaterThanOrEqual(
    4.5,
  );
});

test('v1.3 surfaces for the home and times screens', () => {
  expect(palette.card).toBe('#FBF7F0');
  expect(palette.activeRow).toBe('#EEF4E8');
  expect(contrast(palette.text, palette.card)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(palette.primary, palette.activeRow)).toBeGreaterThanOrEqual(
    4.5,
  );
});

test.each([palette.background, palette.card])(
  'kerahat arcs reach 3:1 against the dial surface %s (NK-078)',
  (surface) => {
    expect(contrast(palette.kerahat, surface)).toBeGreaterThanOrEqual(3);
  },
);

test('abdest water accent reaches 3:1 on paper (NK-080)', () => {
  expect(contrast(palette.water, palette.background)).toBeGreaterThanOrEqual(3);
});

test('white on the water button meets WCAG AA (NK-082)', () => {
  expect(contrast(palette.white, palette.water)).toBeGreaterThanOrEqual(4.5);
});

test.each([0, 1, 2, 3, 4, 5])(
  'heatmap digit on scale step %i meets WCAG AA (NK-098)',
  (count) => {
    expect(
      contrast(heatTextColor(count, palette), heatScale(palette)[count]),
    ).toBeGreaterThanOrEqual(4.5);
  },
);

test.each([palette.background, palette.card, palette.activeRow])(
  'empty tracking circles reach 3:1 on %s (NK-101)',
  (surface) => {
    expect(contrast(palette.emptyRing, surface)).toBeGreaterThanOrEqual(3);
  },
);

describe('dark palette (NK-091)', () => {
  const d = darkPalette;
  test('has the same colour names as the light palette', () => {
    expect(Object.keys(d).sort()).toEqual(Object.keys(palette).sort());
  });
  test.each([d.background, d.card, d.activeRow])(
    'text, muted and emerald meet WCAG AA on %s',
    (surface) => {
      expect(contrast(d.text, surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(d.muted, surface)).toBeGreaterThanOrEqual(4.5);
      expect(contrast(d.primary, surface)).toBeGreaterThanOrEqual(4.5);
    },
  );
  test.each([d.background, d.card, d.activeRow])(
    'empty tracking circles reach 3:1 on %s (NK-101)',
    (surface) => {
      expect(contrast(d.emptyRing, surface)).toBeGreaterThanOrEqual(3);
    },
  );
  test('button ink meets WCAG AA on emerald and water', () => {
    expect(contrast(d.white, d.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(d.white, d.water)).toBeGreaterThanOrEqual(4.5);
  });
  test('kerahat, water and danger reach 3:1 on the dark surfaces', () => {
    for (const surface of [d.background, d.card]) {
      expect(contrast(d.kerahat, surface)).toBeGreaterThanOrEqual(3);
      expect(contrast(d.water, surface)).toBeGreaterThanOrEqual(3);
      expect(contrast(d.danger, surface)).toBeGreaterThanOrEqual(4.5);
    }
  });
  test.each([0, 1, 2, 3, 4, 5])(
    'heatmap digit on dark step %i meets WCAG AA',
    (count) => {
      expect(
        contrast(heatTextColor(count, d), heatScale(d)[count]),
      ).toBeGreaterThanOrEqual(4.5);
    },
  );
});
