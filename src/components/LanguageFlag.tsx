import { View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from 'react-native-svg';

/** Built-in flags, identical on every platform (owner decision NK-045). */
export const FLAG_CODES = [
  'TR',
  'GB',
  'BE',
  'FR',
  'DE',
  'SA',
  'IT',
  'ES',
] as const;
export type FlagCode = (typeof FLAG_CODES)[number];

type Props = { countryCode: string; label: string; size?: number };

export function isFlagCode(value: string): value is FlagCode {
  return (FLAG_CODES as readonly string[]).includes(value);
}

export function LanguageFlag({ countryCode, label, size = 22 }: Props) {
  const code = countryCode.toUpperCase();
  return (
    <View
      // Without a label the flag is decoration (the card names the language).
      accessible={Boolean(label)}
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label || undefined}
      aria-hidden={!label}
      importantForAccessibility={label ? 'auto' : 'no-hide-descendants'}
      style={{
        width: size,
        height: (size * 2) / 3,
        borderRadius: 3,
        overflow: 'hidden',
      }}
    >
      <Svg
        testID={`flag-${isFlagCode(code) ? code : 'none'}`}
        viewBox="0 0 30 20"
        width={size}
        height={(size * 2) / 3}
      >
        {isFlagCode(code) ? (
          FLAGS[code]
        ) : (
          <Rect width={30} height={20} fill="#D6C9B6" />
        )}
      </Svg>
    </View>
  );
}

const vertical = (a: string, b: string, c: string) => (
  <>
    <Rect width={10} height={20} fill={a} />
    <Rect x={10} width={10} height={20} fill={b} />
    <Rect x={20} width={10} height={20} fill={c} />
  </>
);

const FLAGS: Record<FlagCode, React.ReactElement> = {
  TR: (
    <>
      <Rect width={30} height={20} fill="#E30A17" />
      <Circle cx={11} cy={10} r={5} fill="#FFFFFF" />
      <Circle cx={12.25} cy={10} r={4} fill="#E30A17" />
      <Path
        d="M14.00 10.00 L15.75 9.38 L15.80 7.53 L16.92 9.00 L18.70 8.47 L17.65 10.00 L18.70 11.53 L16.92 11.00 L15.80 12.47 L15.75 10.62Z"
        fill="#FFFFFF"
      />
    </>
  ),
  GB: (
    <>
      <Defs>
        <ClipPath id="gb">
          <Rect width={30} height={20} />
        </ClipPath>
      </Defs>
      <G clipPath="url(#gb)">
        <Rect width={30} height={20} fill="#012169" />
        <Path d="M0 0l30 20M30 0L0 20" stroke="#FFFFFF" strokeWidth={4} />
        <Path d="M0 0l30 20M30 0L0 20" stroke="#C8102E" strokeWidth={1.4} />
        <Path d="M15 0v20M0 10h30" stroke="#FFFFFF" strokeWidth={6} />
        <Path d="M15 0v20M0 10h30" stroke="#C8102E" strokeWidth={3.4} />
      </G>
    </>
  ),
  BE: vertical('#000000', '#FDDA24', '#EF3340'),
  FR: vertical('#0055A4', '#FFFFFF', '#EF4135'),
  IT: vertical('#009246', '#FFFFFF', '#CE2B37'),
  // Simplified at icon size: the coat of arms is left out.
  ES: (
    <>
      <Rect width={30} height={20} fill="#AA151B" />
      <Rect y={5} width={30} height={10} fill="#F1BF00" />
    </>
  ),
  DE: (
    <>
      <Rect width={30} height={7} fill="#000000" />
      <Rect y={6.67} width={30} height={6.67} fill="#DD0000" />
      <Rect y={13.33} width={30} height={6.67} fill="#FFCE00" />
    </>
  ),
  // Simplified at icon size: green field, inscription line and sword.
  SA: (
    <>
      <Rect width={30} height={20} fill="#006C35" />
      <Path
        d="M7 8.5c1-1.2 2 .8 3 0s1.6-1.6 2.6-.4 1.8.6 2.6-.2 1.8-.9 2.8.1 1.6.4 2.6-.3 1.8.1 2.4.8"
        stroke="#FFFFFF"
        strokeWidth={1.1}
        fill="none"
        strokeLinecap="round"
      />
      <Path
        d="M8 13.4h13.5M21.5 13.4l1.5-.9"
        stroke="#FFFFFF"
        strokeWidth={0.9}
        strokeLinecap="round"
      />
    </>
  ),
};
