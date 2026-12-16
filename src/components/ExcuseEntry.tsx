import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { activeExcuse, endExcuse, startExcuse } from '../domain/excuse';
import { useApp } from '../services/app-context';
import { formatLongDate } from '../i18n/format';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';
import { Button } from './Button';
import { Select } from './Select';
import { SettingRow } from './SettingsParts';
import { SvgIcon } from './SvgIcon';
import { Toggle } from './Toggle';
import type { LocalDate } from '../domain/local-date';

/** Lengths offered when turning the mode on; null: until turned off. */
const LENGTHS = ['open', '3', '5', '7', '10'] as const;
type Length = (typeof LENGTHS)[number];

/**
 * Excuse mode (NK-111) behind a small pause icon on Takip: days that do not
 * count, keep the streak and pause reminders. The reason is never asked.
 */
export function ExcuseEntry({ today }: { today: LocalDate }) {
  const styles = useStyles();
  const colors = useColors();
  const { t } = useTranslation();
  const app = useApp();
  const [open, setOpen] = useState(false);
  const [length, setLength] = useState<Length>('open');
  if (app.status !== 'ready') return null;
  const periods = app.settings.excuse;
  const active = activeExcuse(periods, today);
  const save = (excuse: typeof periods) =>
    app
      .updateSettings((current) => ({ ...current, excuse }))
      .catch(() => undefined);
  const days = (value: Length) => (value === 'open' ? null : Number(value));
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(
          active ? 'tracking.excuse.openActive' : 'tracking.excuse.open',
        )}
        onPress={() => setOpen(true)}
        style={[styles.button, active && styles.buttonActive]}
        hitSlop={4}
        testID="excuse-open"
      >
        <SvgIcon name="pause" size={22} color={colors.primary} />
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        {/* The backdrop is a sibling of the sheet, not its parent: on iOS a
            pressable parent hides the switch inside from VoiceOver. */}
        <View style={styles.backdrop}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
            accessibilityLabel={t('tracking.excuse.close')}
          />
          <View style={styles.sheet}>
            <Text accessibilityRole="header" style={styles.title}>
              {t('tracking.excuse.title')}
            </Text>
            <Text style={styles.body}>{t('tracking.excuse.body')}</Text>
            <SettingRow
              label={t('tracking.excuse.toggle')}
              detail={
                active?.to
                  ? t('tracking.excuse.endsOn', {
                      date: formatLongDate(t, active.to),
                    })
                  : undefined
              }
            >
              <Toggle
                label={t('tracking.excuse.toggle')}
                value={active !== null}
                testID="excuse-toggle"
                onChange={(on) =>
                  void save(
                    on
                      ? startExcuse(periods, today, days(length))
                      : endExcuse(periods, today),
                  )
                }
              />
            </SettingRow>
            {active === null && (
              <SettingRow label={t('tracking.excuse.until')} select>
                <Select
                  label={t('tracking.excuse.until')}
                  value={length}
                  options={LENGTHS.map((value) => ({
                    value,
                    label:
                      value === 'open'
                        ? t('tracking.excuse.untilOff')
                        : t('tracking.excuse.days', { count: Number(value) }),
                  }))}
                  onChange={setLength}
                />
              </SettingRow>
            )}
            <View style={styles.actions}>
              <Button
                label={t('tracking.excuse.close')}
                onPress={() => setOpen(false)}
                testID="excuse-close"
              />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const useStyles = makeStyles((c) => ({
  button: {
    minWidth: tokens.touchTarget,
    minHeight: tokens.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: tokens.touchTarget / 2,
  },
  // Shown as on while the mode lasts.
  buttonActive: { backgroundColor: c.selected },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(64,54,43,0.35)',
    justifyContent: 'center',
    padding: tokens.spacing.md,
  },
  sheet: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 420,
    backgroundColor: c.background,
    borderRadius: tokens.radius.card,
    padding: tokens.spacing.md,
    gap: tokens.spacing.sm,
  },
  title: { color: c.text, fontSize: 17, fontWeight: '700' },
  body: { color: c.muted, fontSize: 14, lineHeight: 20 },
  actions: { marginTop: tokens.spacing.sm },
}));
