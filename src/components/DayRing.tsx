import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { makeStyles, useColors } from '../theme/theme';

type Props = {
  count: number;
  countText: string;
  label: string;
  accessibilityLabel: string;
  /** Diameter in points (shrinks on short windows). */
  size?: number;
};

/** Full size of the ring (v1.3). */
export const DAY_RING_SIZE = 155;

const RADIUS = 75;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ringDash(count: number): string | null {
  // With round caps a zero-length dash still draws a dot: hide it at 0/5.
  if (count <= 0) return null;
  return `${(Math.min(count, 5) / 5) * CIRCUMFERENCE} ${CIRCUMFERENCE}`;
}

/** The "n/5 Namaz kılındı" ring of the day detail (v1.3). */
export function DayRing({
  count,
  countText,
  label,
  accessibilityLabel,
  size = DAY_RING_SIZE,
}: Props) {
  const styles = useStyles();
  const colors = useColors();
  const dash = ringDash(count);
  const scale = size / DAY_RING_SIZE;
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={[styles.wrap, { width: size, height: size }]}
    >
      <Svg viewBox="0 0 180 180" width={size} height={size}>
        <Circle
          cx={90}
          cy={90}
          r={RADIUS}
          fill="none"
          stroke={colors.inactive}
          strokeWidth={5}
        />
        {dash && (
          <Circle
            testID="day-ring-progress"
            cx={90}
            cy={90}
            r={RADIUS}
            fill="none"
            stroke={colors.primary}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={dash}
            transform="rotate(-90 90 90)"
          />
        )}
      </Svg>
      {/* RN text, not SVG text: SVG text does not shape Arabic on Android. */}
      <View
        pointerEvents="none"
        style={[styles.centre, { paddingTop: 10 * scale }]}
      >
        <Text
          style={[
            styles.count,
            { fontSize: 33 * scale, lineHeight: 38 * scale },
          ]}
        >
          {countText}
        </Text>
        <Text style={[styles.label, { fontSize: Math.max(9, 11 * scale) }]}>
          {label}
        </Text>
      </View>
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  wrap: { alignSelf: 'center' },
  // Same placement as the v1.3 SVG text: count around the centre, label below.
  centre: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { color: c.text },
  label: { color: c.muted },
}));
