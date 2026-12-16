import { useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Platform,
  Text,
  TextInput,
  View,
  type TextStyle,
} from 'react-native';
import { useTranslation } from 'react-i18next';
import {
  cityLabel,
  locationFromCity,
  MIN_QUERY_LENGTH,
  type City,
  type CityIndex,
} from '../application/cities';
import {
  applyDeviceLocation,
  type CityCatalog,
  type LocationPort,
} from '../application/location';
import type { AppState } from '../services/app-context';
import { tokens } from '../theme/tokens';
import { makeStyles, useColors } from '../theme/theme';
import { BackHeader } from './BackHeader';
import { Button } from './Button';
import { FitList, useFit } from './fit';
import { OnboardingSteps } from './OnboardingSteps';
import { OptionCard } from './OptionCard';
import { SvgIcon } from './SvgIcon';
import { useHeadingFont } from '../services/fonts';

type Ready = Extract<AppState, { status: 'ready' }>;

type Props = {
  app: Ready;
  /** Onboarding step 2/3 or opened from Ayarlar (back header, "Tamam"). */
  mode: 'onboarding' | 'settings';
  catalog: CityCatalog;
  position: LocationPort;
  /** Onboarding: next step. Ayarlar has no button (NK-106). */
  onDone?: () => void;
};

type GpsState =
  | 'idle'
  | 'locating'
  | 'denied'
  | 'deniedPermanent'
  | 'unavailable'
  | 'timeout'
  | 'failed';

const RESULT_LIMIT = 20;

/**
 * Konum seçimi (NK-046): only "Konumumu kullan" and the search; no preset
 * cities (owner decision 2026-11-29). In onboarding nothing is selected
 * until the user picks a city or uses GPS; from Ayarlar the current
 * location is shown as the selected card.
 */
export function LocationPicker({
  app,
  mode,
  catalog,
  position,
  onDone,
}: Props) {
  const styles = useStyles();
  const colors = useColors();
  const heading = useHeadingFont();
  const { t } = useTranslation();
  const { compact } = useFit();
  const { settings } = app;
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState<CityIndex | null>(null);
  const [gps, setGps] = useState<GpsState>('idle');
  const [saveFailed, setSaveFailed] = useState(false);
  const [focused, setFocused] = useState(false);
  const [chosen, setChosen] = useState(mode === 'settings');

  useEffect(() => {
    let active = true;
    catalog.load().then(
      (loaded) => active && setIndex(loaded),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [catalog]);

  const trimmed = query.trim();
  const results = useMemo(
    () =>
      index && trimmed.length >= MIN_QUERY_LENGTH
        ? index.search(trimmed, RESULT_LIMIT)
        : [],
    [index, trimmed],
  );

  const currentDetail = settings.autoLocation
    ? t('location.deviceLocation')
    : t('location.currentLocation');

  async function useDevice() {
    setGps('locating');
    setSaveFailed(false);
    try {
      const result = await applyDeviceLocation({
        position,
        catalog,
        settings: app.services.settings,
      });
      await app.reloadSettings();
      if (result.status === 'updated') {
        setGps('idle');
        setChosen(true);
      } else if (result.status === 'denied')
        setGps(result.canAskAgain ? 'denied' : 'deniedPermanent');
      else setGps(result.status);
    } catch {
      setGps('failed');
    }
  }

  async function choose(city: City) {
    setSaveFailed(false);
    try {
      await app.updateSettings((current) => ({
        ...current,
        ...locationFromCity(
          city,
          catalog.countryName(city.countryCode, current.language),
        ),
        autoLocation: false,
      }));
      setQuery('');
      setChosen(true);
    } catch {
      setSaveFailed(true);
    }
  }

  // Search state text: loading, too short or no results (NK-046).
  const hint =
    trimmed.length === 0
      ? null
      : !index
        ? t('location.loadingCities')
        : trimmed.length < MIN_QUERY_LENGTH
          ? t('location.tooShort')
          : results.length === 0
            ? t('location.noResults', { query: trimmed })
            : null;

  const message = saveFailed
    ? t('location.failed')
    : gps === 'idle' || gps === 'locating'
      ? null
      : t(`location.${gps}`);

  return (
    <>
      {mode === 'settings' ? (
        <BackHeader title={t('location.title')} fallback="/ayarlar" />
      ) : (
        <OnboardingSteps current={1} />
      )}
      {/* While searching, the results need the room (no scrolling). */}
      {!compact && trimmed.length === 0 && (
        <View style={styles.icon}>
          <SvgIcon name="pin" size={64} color={colors.primary} />
        </View>
      )}
      <View style={styles.centre}>
        <Text accessibilityRole="header" style={[styles.heading, heading]}>
          {t('location.heading')}
        </Text>
        <Text style={styles.muted}>{t('location.subtitle')}</Text>
      </View>
      <View style={[styles.search, focused && styles.searchFocused]}>
        <SvgIcon name="search" size={18} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t('location.search')}
          placeholderTextColor={colors.muted}
          accessibilityLabel={t('location.search')}
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.input}
        />
      </View>
      {trimmed.length === 0 && (
        <OptionCard
          testID="use-device-location"
          title={t('location.useDevice')}
          detail={
            gps === 'locating'
              ? t('location.locating')
              : t('location.useDeviceDetail')
          }
          icon={<SvgIcon name="pin" size={20} color={colors.primary} />}
          disabled={gps === 'locating'}
          onPress={useDevice}
        />
      )}
      {message && (
        <Text accessibilityRole="alert" style={styles.alert}>
          {message}
        </Text>
      )}
      {gps === 'deniedPermanent' && (
        <Text
          accessibilityRole="link"
          onPress={() => void Linking.openSettings()}
          style={styles.link}
        >
          {t('location.openDeviceSettings')}
        </Text>
      )}
      <View style={styles.cards}>
        {hint !== null && <Text style={styles.muted}>{hint}</Text>}
        {trimmed.length === 0 && chosen && (
          <OptionCard
            testID="current-location"
            title={settings.location.name}
            detail={currentDetail}
            icon={<SvgIcon name="pin" size={18} />}
            selected
            onPress={() => undefined}
          />
        )}
        <FitList
          items={results}
          renderItem={(city) => {
            const country = catalog.countryName(
              city.countryCode,
              settings.language,
            );
            return (
              <OptionCard
                title={cityLabel(city, country)}
                detail={city.region || country}
                icon={<SvgIcon name="pin" size={18} />}
                selected={
                  settings.location.latitude === city.latitude &&
                  settings.location.longitude === city.longitude
                }
                onPress={() => void choose(city)}
              />
            );
          }}
          more={<Text style={styles.muted}>{t('location.moreResults')}</Text>}
        />
      </View>
      {/* Ayarlar saves a city at once and returns with the back arrow, like
          every other setting (NK-106); onboarding continues once a
          location was chosen here. */}
      {mode === 'onboarding' && (
        <Button
          label={t('onboarding.continue')}
          disabled={!chosen}
          onPress={() => onDone?.()}
        />
      )}
      <Text style={[styles.muted, styles.centreText]}>
        {t('location.privacy')}
      </Text>
    </>
  );
}

const useStyles = makeStyles((c) => ({
  icon: { alignItems: 'center', marginTop: tokens.spacing.sm },
  centre: { alignItems: 'center', gap: 6 },
  heading: {
    color: c.text,
    fontSize: 25,
    lineHeight: 31,
    fontWeight: '600',
    textAlign: 'center',
  },
  muted: { color: c.muted, fontSize: 14, textAlign: 'center' },
  centreText: { textAlign: 'center' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: c.inputBorder,
    borderRadius: 10,
    paddingHorizontal: 13,
  },
  // The whole field shows focus (emerald border) instead of the browser ring.
  searchFocused: {
    borderColor: c.primary,
    borderWidth: 2,
    paddingHorizontal: 12,
  },
  // ≥16 px so iOS Safari does not zoom (NK-014, NK-046).
  input: {
    flex: 1,
    minHeight: tokens.touchTarget,
    fontSize: 16,
    color: c.text,
    // Web only: CSS `outline-style: none` (not in the native style types).
    ...(Platform.OS === 'web'
      ? ({ outlineStyle: 'none' } as unknown as TextStyle)
      : null),
  },
  // Takes the height left over; results never scroll (FitList).
  cards: { flexGrow: 1, flexShrink: 1, flexBasis: 0, gap: 8 },
  alert: { color: c.text, fontSize: 14 },
  link: { color: c.primary, fontSize: 14, fontWeight: '600' },
}));
