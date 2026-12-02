import { Image, StyleSheet, View } from 'react-native';
import { tokens } from '../theme/tokens';

/**
 * The abdest steps in the order of the owner's comic page (2026-12-02):
 * eight panels cut from that one drawing. The captions come from the
 * translations, so the panels themselves carry no step text.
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

/** One panel, scaled to fill the space it gets without cropping. */
export function AbdestScene({ step }: { step: AbdestStep }) {
  return (
    <View style={styles.frame} testID={`abdest-scene-${step}`}>
      <Image
        source={PANELS[step]}
        resizeMode="contain"
        style={styles.image}
        accessibilityIgnoresInvertColors
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // A white comic page filling all the room; the panel sits in its middle,
  // so on a tall phone the window still reads as one full-screen scene.
  frame: {
    flex: 1,
    minHeight: 120,
    backgroundColor: tokens.colors.white,
    borderWidth: 2,
    borderColor: tokens.colors.text,
    borderRadius: tokens.radius.small,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  image: { width: '100%', height: '100%' },
});
