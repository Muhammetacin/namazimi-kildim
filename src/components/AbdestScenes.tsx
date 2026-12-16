import { Image, View } from 'react-native';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';

/**
 * The abdest steps in the order of the owner's drawing (2026-12-02, second
 * version): eight 3 : 4 panels. The captions come from the translations,
 * so the panels themselves carry no step text.
 */
export const ABDEST_STEPS = [
  'intention',
  'hands',
  'mouth',
  'nose',
  'face',
  'arms',
  'head',
  'feet',
] as const;

export type AbdestStep = (typeof ABDEST_STEPS)[number];

const PANELS: Record<AbdestStep, number> = {
  intention: require('../../assets/abdest/step-1.png'),
  hands: require('../../assets/abdest/step-2.png'),
  mouth: require('../../assets/abdest/step-3.png'),
  nose: require('../../assets/abdest/step-4.png'),
  face: require('../../assets/abdest/step-5.png'),
  arms: require('../../assets/abdest/step-6.png'),
  head: require('../../assets/abdest/step-7.png'),
  feet: require('../../assets/abdest/step-8.png'),
};

/**
 * Width : height of the panel frame (owner question 2026-12-02): portrait
 * 3 : 4, so drawings made at 1200 × 1600 px fill it without white bars.
 */
export const ABDEST_PANEL_ASPECT = 3 / 4;

/** One panel in a 3 : 4 frame of the given width, filled edge to edge (3 : 4 drawings). */
export function AbdestScene({
  step,
  width,
}: {
  step: AbdestStep;
  width: number;
}) {
  const styles = useStyles();
  return (
    <View
      style={[styles.frame, { width, height: width / ABDEST_PANEL_ASPECT }]}
      testID={`abdest-scene-${step}`}
    >
      {/* Decorative: the caption under the panel carries the step. */}
      <Image
        accessible={false}
        aria-hidden
        source={PANELS[step]}
        resizeMode="cover"
        style={styles.image}
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  frame: {
    backgroundColor: c.white,
    borderWidth: 2,
    borderColor: c.text,
    borderRadius: tokens.radius.small,
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
}));
