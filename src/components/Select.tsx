import { useState, type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';
import { NARROW_WIDTH } from './SettingsParts';
import { useFit } from './fit';
import { useLayoutRtl } from './direction';

export type SelectOption<T extends string> = {
  value: T;
  label: string;
  icon?: ReactNode;
};

type Props<T extends string> = {
  /** Row label; also the dialog title and the accessible name. */
  label: string;
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  /** Take the whole width of its column (settings grid, NK-106). */
  fill?: boolean;
};

/**
 * Settings select of v1.3 (fixed width, no wrapping). Opens a list dialog,
 * so it behaves the same on iOS, Android and the web.
 */
export function Select<T extends string>({
  label,
  value,
  options,
  onChange,
  fill = false,
}: Props<T>) {
  const styles = useStyles();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  // On narrow phones the row stacks and the select takes the full width.
  const narrow = useWindowDimensions().width < NARROW_WIDTH;
  const { compact } = useFit();
  // An option in another script (العربية in a Turkish list) follows the
  // list's direction, not its own (QA 2026-12-01).
  const align = useLayoutRtl() ? 'right' : 'left';
  const current = options.find((o) => o.value === value) ?? options[0];
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current.label}`}
        accessibilityHint={t('settings.selectHint')}
        onPress={() => setOpen(true)}
        style={[styles.box, (narrow || fill) && styles.fill]}
      >
        {current.icon}
        {/* Two lines, so long values ("Maliki/Şafii/Hanbeli") stay readable. */}
        <Text numberOfLines={2} style={styles.value}>
          {current.label}
        </Text>
        <Text
          style={styles.caret}
          importantForAccessibility="no"
          accessibilityElementsHidden
          aria-hidden
        >
          ▾
        </Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          // Short windows: less margin, so the whole list fits unscrolled.
          style={[styles.backdrop, compact && styles.compactBackdrop]}
          onPress={() => setOpen(false)}
          accessibilityLabel={t('common.close')}
        >
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text accessibilityRole="header" style={styles.title}>
              {label}
            </Text>
            <ScrollView>
              {options.map((option) => {
                const selected = option.value === value;
                return (
                  <Pressable
                    key={option.value}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: selected }}
                    aria-checked={selected}
                    accessibilityLabel={option.label}
                    onPress={() => {
                      setOpen(false);
                      if (!selected) onChange(option.value);
                    }}
                    style={styles.option}
                  >
                    {option.icon}
                    <Text style={[styles.optionLabel, { textAlign: align }]}>
                      {option.label}
                    </Text>
                    <Text
                      style={styles.radio}
                      importantForAccessibility="no"
                      accessibilityElementsHidden
                      aria-hidden
                    >
                      {selected ? '●' : '○'}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const useStyles = makeStyles((c) => ({
  box: {
    // Equal width for every select (v1.3); proportional so the label next to
    // it keeps room on 320 pt phones.
    width: '45%',
    maxWidth: 190,
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: c.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 10,
  },
  fill: { width: '100%', maxWidth: '100%' },
  value: { flex: 1, color: c.text, fontSize: 12 },
  caret: { color: c.muted, fontSize: 12 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(64,54,43,0.35)',
    justifyContent: 'center',
    padding: tokens.spacing.lg,
  },
  compactBackdrop: { padding: tokens.spacing.sm },
  sheet: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 420,
    maxHeight: '100%',
    backgroundColor: c.background,
    borderRadius: tokens.radius.card,
    padding: tokens.spacing.md,
    gap: tokens.spacing.sm,
  },
  title: { color: c.text, fontSize: 17, fontWeight: '700' },
  option: {
    minHeight: tokens.touchTarget,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: c.rowBorder,
  },
  optionLabel: {
    flex: 1,
    color: c.text,
    fontSize: tokens.typography.body,
  },
  radio: { color: c.primary, fontSize: 16 },
}));
