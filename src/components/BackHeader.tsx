import { useRouter } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';
import { useHeadingFont } from '../services/fonts';
import { useLayoutRtl } from './direction';
import { SvgIcon } from './SvgIcon';

type Props = { title: string; fallback: string };

/** "‹ Title" bar for sub-screens (Gün Detayı; later Konum, Bildirimler). */
export function BackHeader({ title, fallback }: Props) {
  const styles = useStyles();
  const colors = useColors();
  const { t } = useTranslation();
  const router = useRouter();
  const rtl = useLayoutRtl();
  const heading = useHeadingFont();
  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.back')}
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace(fallback as never)
        }
        style={styles.button}
      >
        {/* A drawn chevron at a visible size (owner feedback 2026-11-30);
            it points left, or right in RTL. */}
        <View style={rtl ? undefined : styles.mirror}>
          <SvgIcon name="chevron" size={28} color={colors.text} />
        </View>
      </Pressable>
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        style={[styles.title, heading]}
      >
        {title}
      </Text>
      <View style={styles.button} />
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  button: {
    minWidth: tokens.touchTarget,
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mirror: { transform: [{ scaleX: -1 }] },
  // One style for every sub-screen: the brand heading font, centred
  // (NK-107); tab screens use the larger title on the left.
  title: {
    flex: 1,
    textAlign: 'center',
    color: c.text,
    fontSize: 19,
    lineHeight: 24,
  },
}));
