import { View } from 'react-native';
import { tokens } from '../theme/tokens';
import { useLayoutRtl } from './direction';
import { SvgIcon } from './SvgIcon';

/**
 * "›" of link rows and cards as a drawing, not text: text would become part
 * of the visible label (axe label-content-name-mismatch). Mirrored in RTL.
 */
export function Chevron() {
  const rtl = useLayoutRtl();
  return (
    <View style={rtl ? { transform: [{ scaleX: -1 }] } : undefined}>
      <SvgIcon name="chevron" size={18} color={tokens.colors.muted} />
    </View>
  );
}
