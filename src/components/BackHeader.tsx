import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { useLayoutRtl } from './direction';
import { Icon } from './Icon';

type Props = { title: string; fallback: string };

/** "‹ Title" bar for sub-screens (Gün Detayı; later Konum, Bildirimler). */
export function BackHeader({ title, fallback }: Props) {
  const { t } = useTranslation();
  const router = useRouter();
  const rtl = useLayoutRtl();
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
        <Icon name={rtl ? 'next' : 'back'} color={tokens.colors.text} />
      </Pressable>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      <View style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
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
  title: { color: tokens.colors.text, fontSize: 14, fontWeight: '700' },
});
