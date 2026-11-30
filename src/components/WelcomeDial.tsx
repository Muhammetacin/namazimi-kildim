import Svg, { Circle, Line, Path } from 'react-native-svg';
import { tokens } from '../theme/tokens';

const CX = 170;
const CY = 153;
const point = (minute: number, radius: number) => {
  const angle = (minute / 1440) * 2 * Math.PI;
  return [CX + radius * Math.sin(angle), CY - radius * Math.cos(angle)];
};

/** Width / height of the welcome dial, for FitBox. */
export const WELCOME_DIAL_ASPECT = 340 / 310;

/** Welcome clock of v1.3: dial with a quarter arc and a check mark. */
export function WelcomeDial({
  label,
  width,
}: {
  label: string;
  width: number;
}) {
  const c = tokens.colors;
  return (
    <Svg
      viewBox="0 0 340 310"
      width={width}
      height={width / WELCOME_DIAL_ASPECT}
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
    >
      <Circle
        cx={CX}
        cy={CY}
        r={110}
        fill="none"
        stroke={c.dialRing}
        strokeWidth={1.3}
      />
      <Circle cx={CX} cy={CY} r={98} fill="none" stroke={c.dialInnerRing} />
      {Array.from({ length: 60 }, (_, i) => {
        const [x1, y1] = point(i * 24, 93);
        const [x2, y2] = point(i * 24, i % 5 === 0 ? 85 : 90);
        return (
          <Line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke={c.dialTick}
            strokeWidth={i % 5 === 0 ? 1.3 : 0.6}
          />
        );
      })}
      <Path
        d="M170 43 A110 110 0 0 1 280 153"
        stroke={c.primary}
        strokeWidth={5}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="m133 153 25 25 49-53"
        fill="none"
        stroke={c.primary}
        strokeWidth={7}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
