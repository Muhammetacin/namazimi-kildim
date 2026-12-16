import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { Screen } from '../src/components/Screen';
import { checkCitySearch } from '../src/domain/city-self-test';
import { runSelfTest } from '../src/domain/self-test';
import { cityCatalog } from '../src/services/cities';
import { tokens } from '../src/theme/tokens';
import { makeStyles } from '../src/theme/theme';

/**
 * Hidden "diagnose" screen (deep link namazimikildim://diagnose), not reachable
 * from the UI. The native smoke tests open it to verify Intl time zones,
 * Adhan and the lazily loaded city dataset on Hermes. No personal data.
 */
export default function Diagnose() {
  const styles = useStyles();
  const result = runSelfTest();
  const [cities, setCities] = useState<'loading' | 'ok' | 'failed'>('loading');

  useEffect(() => {
    cityCatalog
      .load()
      .then((index) =>
        setCities(
          checkCitySearch({
            search: (query) => index.search(query, 1)[0],
            nearest: (lat, lon) => index.nearest(lat, lon),
          })
            ? 'ok'
            : 'failed',
        ),
      )
      .catch(() => setCities('failed'));
  }, []);

  return (
    <Screen>
      <Text accessibilityRole="header" style={styles.text}>
        {result.ok
          ? 'DIAGNOSE: TAMAM'
          : `DIAGNOSE: HATA ${result.failed.join(' ')}`}
      </Text>
      <Text style={styles.text}>
        {cities === 'loading'
          ? 'ŞEHİR: …'
          : cities === 'ok'
            ? 'ŞEHİR: TAMAM'
            : 'ŞEHİR: HATA'}
      </Text>
    </Screen>
  );
}

const useStyles = makeStyles((c) => ({
  text: { color: c.text, fontSize: tokens.typography.heading },
}));
