import Svg, { Circle, Path } from 'react-native-svg';
import { tokens } from '../theme/tokens';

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
  moon: { paths: ['M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z'], circles: [] },
  bell: { paths: ['M5 17h14l-2-4V8a5 5 0 0 0-10 0v5ZM10 20h4'], circles: [] },
  search: { paths: ['m20 20-3.5-3.5'], circles: [[11, 11, 7]] },
  chevron: { paths: ['m9 5 7 7-7 7'], circles: [] },
} as const;

export type SvgIconName = keyof typeof shapes;

type Props = { name: SvgIconName; size?: number; color?: string };

/** Decorative: hidden from screen readers; the surrounding text carries meaning. */
export function SvgIcon({
  name,
  size = 22,
  color = tokens.colors.muted,
}: Props) {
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
