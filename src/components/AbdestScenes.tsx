import type { ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { tokens } from '../theme/tokens';

/**
 * The steps of abdest as comic panels (NK-083), in the order Diyanet gives:
 * niyet, hands, mouth, nose, face, arms, head, ears, neck, feet. Line art in
 * the style of the prayer icons; water in turquoise. Figures stay simple
 * and faceless.
 */
export const ABDEST_STEPS = [
  'intention',
  'hands',
  'mouth',
  'nose',
  'face',
  'arms',
  'head',
  'ears',
  'neck',
  'feet',
] as const;
export type AbdestStep = (typeof ABDEST_STEPS)[number];

const INK = tokens.colors.text;
const WATER = tokens.colors.water;
const line = {
  stroke: INK,
  strokeWidth: 3,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  fill: 'none',
};
const water = { ...line, stroke: WATER, strokeWidth: 3.5 };

/** A water drop centred at (x, y). */
function Drop({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <Path
      d="M0 -7C3.5 -2.5 5 1 0 5C-5 1 -3.5 -2.5 0 -7Z"
      transform={`translate(${x} ${y}) scale(${size})`}
      fill={WATER}
    />
  );
}

/** A simple open hand (mitten with thumb), fingers up before rotation. */
function Hand({
  x,
  y,
  rotate = 0,
  flip = false,
}: {
  x: number;
  y: number;
  rotate?: number;
  flip?: boolean;
}) {
  return (
    <G
      transform={`translate(${x} ${y}) rotate(${rotate}) scale(${flip ? -1 : 1} 1)`}
    >
      <Path
        d="M-9 18V-6a9 9 0 0 1 18 0v24a6 6 0 0 1-6 6H-3a6 6 0 0 1-6-6Z"
        {...line}
        fill={tokens.colors.background}
      />
      <Path d="M-9 6-15 -2" {...line} />
      <Path d="M-3 -12v8M3 -12v8" {...line} strokeWidth={2} />
    </G>
  );
}

/** A tap with a stream of water. */
function Tap({ x, y }: { x: number; y: number }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path d="M-30 0h34a8 8 0 0 1 8 8v8" {...line} />
      <Rect x={-36} y={-6} width={10} height={12} rx={3} {...line} />
      <Path d="M12 22v26M7 26v18M17 26v18" {...water} />
    </G>
  );
}

/** Head seen from the front (faceless), with neck and shoulders. */
function Bust({ x, y }: { x: number; y: number }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Circle cx={0} cy={0} r={30} {...line} />
      <Path d="M-10 30v10M10 30v10" {...line} />
      <Path d="M-55 75c5-25 25-35 55-35s50 10 55 35" {...line} />
    </G>
  );
}

/** Head in profile facing right, with a small nose. */
function Profile({ x, y }: { x: number; y: number }) {
  return (
    <G transform={`translate(${x} ${y})`}>
      <Path
        d="M26 -14A30 30 0 1 0 14 26v14M26 -14c2 6 6 10 10 14l-8 4c0 8-2 14-6 18"
        {...line}
      />
    </G>
  );
}

/** "3×": how many times a step is done. */
function Times({ x, y }: { x: number; y: number }) {
  return (
    <SvgText
      x={x}
      y={y}
      fill={tokens.colors.primary}
      fontSize={18}
      fontWeight="700"
      textAnchor="middle"
    >
      3×
    </SvgText>
  );
}

/** Curved arrow showing a movement. */
function Arrow({ d }: { d: string }) {
  return (
    <>
      <Path d={d} {...line} stroke={tokens.colors.primary} strokeWidth={2.5} />
    </>
  );
}

const SCENES: Record<AbdestStep, () => ReactNode> = {
  intention: () => (
    <>
      <Bust x={100} y={78} />
      <Hand x={74} y={150} rotate={-12} />
      <Hand x={126} y={150} rotate={12} flip />
      <Path d="M138 34c6-6 14-6 20 0M146 22c6-4 12-4 16 0" {...water} />
    </>
  ),
  hands: () => (
    <>
      <Tap x={92} y={40} />
      <Hand x={88} y={128} rotate={-30} />
      <Hand x={120} y={128} rotate={30} flip />
      <Drop x={104} y={170} />
      <Drop x={86} y={180} size={0.8} />
      <Drop x={122} y={182} size={0.8} />
      <Times x={170} y={60} />
    </>
  ),
  mouth: () => (
    <>
      <Profile x={84} y={80} />
      <Hand x={126} y={104} rotate={-75} />
      <Path d="M114 92c4 3 8 3 12 0" {...water} />
      <Drop x={118} y={128} size={0.8} />
      <Times x={170} y={40} />
    </>
  ),
  nose: () => (
    <>
      <Profile x={84} y={80} />
      <Hand x={136} y={100} rotate={-80} />
      <Path d="M126 84l-6-6" {...water} />
      <Drop x={150} y={80} size={0.8} />
      <Times x={170} y={40} />
    </>
  ),
  face: () => (
    <>
      <Bust x={100} y={82} />
      <Hand x={86} y={92} rotate={-15} />
      <Hand x={114} y={92} rotate={15} flip />
      <Path d="M70 64c4-6 8-6 12 0M118 64c4-6 8-6 12 0" {...water} />
      <Drop x={80} y={138} />
      <Drop x={100} y={146} size={0.8} />
      <Drop x={120} y={138} />
      <Times x={170} y={40} />
    </>
  ),
  arms: () => (
    <>
      <Path d="M28 120h104a14 14 0 0 1 0 28H28" {...line} />
      <Path d="M132 120l20-30M146 148l26-24" {...line} />
      <Circle cx={138} cy={134} r={4} fill={tokens.colors.primary} />
      <Hand x={60} y={88} rotate={150} />
      <Path d="M64 104v12M80 104c10 6 30 10 52 14" {...water} />
      <Drop x={100} y={160} />
      <Drop x={130} y={162} size={0.8} />
      <Times x={170} y={40} />
    </>
  ),
  head: () => (
    <>
      <Bust x={100} y={96} />
      <Hand x={100} y={56} rotate={-90} />
      <Arrow d="M70 40c20-16 40-16 60 0m-8-8 8 8-10 4" />
    </>
  ),
  ears: () => (
    <>
      <Bust x={100} y={86} />
      <Hand x={60} y={90} rotate={-20} />
      <Hand x={140} y={90} rotate={20} flip />
      <Path d="M70 82h-6M130 82h6" {...water} />
    </>
  ),
  neck: () => (
    <>
      <Circle cx={100} cy={70} r={30} {...line} />
      <Path
        d="M86 98v16M114 98v16M45 160c5-25 25-35 55-35s50 10 55 35"
        {...line}
      />
      <Hand x={74} y={112} rotate={-100} />
      <Hand x={126} y={112} rotate={100} flip />
      <Arrow d="M84 136c10 6 22 6 32 0" />
    </>
  ),
  feet: () => (
    <>
      <Path
        d="M56 70v62c0 12 8 20 22 22l70 6a14 14 0 0 0 2-28l-50-10c-8-2-12-8-12-16V70"
        {...line}
      />
      <Path d="M150 136v8M142 134v8M134 132v8" {...line} strokeWidth={2} />
      <Circle cx={60} cy={150} r={4} fill={tokens.colors.primary} />
      <Hand x={118} y={110} rotate={70} flip />
      <Tap x={118} y={36} />
      <Drop x={150} y={176} />
      <Drop x={96} y={176} size={0.8} />
      <Times x={170} y={40} />
    </>
  ),
};

/** One step as a comic panel (square, `size` points wide). */
export function AbdestScene({
  step,
  size,
}: {
  step: AbdestStep;
  size: number;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 200 200" aria-hidden>
      <Rect
        x={4}
        y={4}
        width={192}
        height={192}
        rx={14}
        fill={tokens.colors.card}
        stroke={INK}
        strokeWidth={3}
      />
      {SCENES[step]()}
    </Svg>
  );
}
