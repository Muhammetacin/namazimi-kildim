import { View } from 'react-native';
import { useColors } from '../theme/theme';
import { useLayoutRtl } from './direction';
import { SvgIcon } from './SvgIcon';

/**
 * "›" of link rows and cards as a drawing, not text: text would become part
 * of the visible label (axe label-content-name-mismatch). Mirrored in RTL.
 */
export function Chevron() {
  const colors = useColors();
  const rtl = useLayoutRtl();
  return (
    <View style={rtl ? { transform: [{ scaleX: -1 }] } : undefined}>
      <SvgIcon name="chevron" size={18} color={colors.muted} />
    </View>
  );
}
