import { Text, View } from 'react-native';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';
import { Button } from './Button';

type Props = {
  title: string;
  body?: string;
  action?: { label: string; onPress: () => void };
  /** `alert` announces the text to screen readers (errors). */
  tone?: 'info' | 'alert';
};

/**
 * Shared empty and error state (NK-031): a title, an optional explanation
 * and an optional action. Use it wherever a screen has nothing to show
 * (loading, no times for a polar date, storage errors); texts come from i18n.
 */
export function EmptyState({ title, body, action, tone = 'info' }: Props) {
  const styles = useStyles();
  return (
    <View
      style={styles.box}
      accessibilityRole={tone === 'alert' ? 'alert' : undefined}
    >
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {body ? <Text style={styles.body}>{body}</Text> : null}
      {action ? <Button label={action.label} onPress={action.onPress} /> : null}
    </View>
  );
}

const useStyles = makeStyles((c) => ({
  box: {
    gap: tokens.spacing.sm,
    alignItems: 'center',
    paddingVertical: tokens.spacing.lg,
  },
  title: {
    color: c.primary,
    fontSize: tokens.typography.heading,
    fontWeight: '600',
    textAlign: 'center',
  },
  body: {
    color: c.muted,
    fontSize: tokens.typography.caption,
    textAlign: 'center',
  },
}));
