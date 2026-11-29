import { View } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import { tokens } from '../theme/tokens';

type Props = {
  count: number;
  countText: string;
  label: string;
  accessibilityLabel: string;
};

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
}: Props) {
  const dash = ringDash(count);
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={{ alignItems: 'center' }}
    >
      <Svg viewBox="0 0 180 180" width={155} height={155}>
        <Circle
          cx={90}
          cy={90}
          r={RADIUS}
          fill="none"
          stroke={tokens.colors.inactive}
          strokeWidth={5}
        />
        {dash && (
          <Circle
            testID="day-ring-progress"
            cx={90}
            cy={90}
            r={RADIUS}
            fill="none"
            stroke={tokens.colors.primary}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={dash}
            transform="rotate(-90 90 90)"
          />
        )}
        <SvgText
          x={90}
          y={90}
          textAnchor="middle"
          fontSize={38}
          fill={tokens.colors.text}
        >
          {countText}
        </SvgText>
        <SvgText
          x={90}
          y={112}
          textAnchor="middle"
          fontSize={12}
          fill={tokens.colors.muted}
        >
          {label}
        </SvgText>
      </Svg>
    </View>
  );
}
