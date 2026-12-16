import Svg, { Circle, Path } from 'react-native-svg';
import { useColors } from '../theme/theme';

/** Line icons from Final Design v1.3 (24 grid, 1.5 stroke). */
const shapes = {
  pin: {
    paths: ['M20 10c0 6-8 11-8 11S4 16 4 10a8 8 0 1 1 16 0Z'],
    circles: [[12, 10, 2]],
  },
  sun: {
    paths: ['M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2'],
    circles: [[12, 12, 4]],
  },
  close: { paths: ['M6 6l12 12M18 6 6 18'], circles: [] },
  /** Abdest guide (NK-080): a water drop. */
  drop: {
    paths: ['M12 3.5c-3.6 4.3-6 7.7-6 10.7a6 6 0 0 0 12 0c0-3-2.4-6.4-6-10.7Z'],
    circles: [],
  },
  moon: { paths: ['M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z'], circles: [] },
  /** Excuse mode (NK-111): pause. */
  pause: { paths: ['M9 6v12M15 6v12'], circles: [] },
  // Prayer icons chosen by the owner on 2026-12-01.
  // Öğle: bright sun at its highest point (twelve rays).
  sunHigh: {
    paths: [
      'M12 6V2.5M15 6.8l1.25-2.16M17.2 9l2.16-1.25M18 12h3.5M17.2 15l2.16 1.25M15 17.2l1.25 2.16M12 18v3.5M9 17.2l-1.25 2.16M6.8 15l-2.16 1.25M6 12H2.5M6.8 9 4.64 7.75M9 6.8 7.75 4.64',
    ],
    circles: [[12, 12, 3.5]],
  },
  // İkindi: lower sun behind afternoon haze.
  haze: {
    paths: [
      'M12 3v2M5.6 5.6 7 7M18.4 5.6 17 7M3 11h2M19 11h2',
      'M8 14a4 4 0 0 1 8 0',
      'M4 17h16M7 20h10',
    ],
    circles: [],
  },
  // Akşam: the sun going down below the horizon.
  sunset: {
    paths: [
      'M7 16a5 5 0 0 1 10 0',
      'M3 16h18M8 20h8',
      'M12 3v6m-2.5-2.5L12 9l2.5-2.5',
      'M4.5 10.5l1.5 1M19.5 10.5l-1.5 1',
    ],
    circles: [],
  },
  bell: { paths: ['M5 17h14l-2-4V8a5 5 0 0 0-10 0v5ZM10 20h4'], circles: [] },
  search: { paths: ['m20 20-3.5-3.5'], circles: [[11, 11, 7]] },
  chevron: { paths: ['m9 5 7 7-7 7'], circles: [] },
  // Ayarlar rows (NK-094), same line style as the tab icons.
  clock: { paths: ['M12 7v5l3 2'], circles: [[12, 12, 9]] },
  locate: {
    paths: ['M12 2v3m0 14v3M2 12h3m14 0h3'],
    circles: [
      [12, 12, 7],
      [12, 12, 2],
    ],
  },
  sliders: {
    paths: ['M4 7h9.5M18.5 7H20M4 17h1.5M10.5 17H20'],
    circles: [
      [16, 7, 2],
      [8, 17, 2],
    ],
  },
  shield: {
    paths: [
      'M12 3 5 6v5c0 4.5 3 8.5 7 10 4-1.5 7-5.5 7-10V6Z',
      'm9 12 2 2 4-4',
    ],
    circles: [],
  },
} as const;

export type SvgIconName = keyof typeof shapes;

type Props = { name: SvgIconName; size?: number; color?: string };

/** Decorative: hidden from screen readers; the surrounding text carries meaning. */
export function SvgIcon({ name, size = 22, color: colorProp }: Props) {
  const colors = useColors();
  const color = colorProp ?? colors.muted;
  const shape = shapes[name];
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {shape.paths.map((d) => (
        <Path key={d} d={d} />
      ))}
      {shape.circles.map(([cx, cy, r]) => (
        <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
      ))}
    </Svg>
  );
}
