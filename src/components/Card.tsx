import type { ReactNode } from 'react';
import { View } from 'react-native';
import { tokens } from '../theme/tokens';
import { makeStyles } from '../theme/theme';

export function Card({ children }: { children: ReactNode }) {
  const styles = useStyles();
  return <View style={styles.card}>{children}</View>;
}

const useStyles = makeStyles((c) => ({
  card: {
    borderWidth: 1,
    borderColor: c.border,
    borderRadius: tokens.radius.card,
    padding: tokens.spacing.md,
    gap: tokens.spacing.sm,
  },
}));
