import { StyleSheet } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { spacing } from '@/theme';
import { lockedMatchLine } from '@/lib/locked-match';
import type { TodayResponse } from '@/api/types';
import { home } from './homeTheme';

/**
 * One quiet line under a free member's real (free) suggestion. Plain text on purpose: no button, no
 * countdown, nothing that pushes. The server decides when there is one (see `lockedMatchLine`).
 */
export function LockedMatchLine({
  data,
}: {
  data: Pick<TodayResponse, 'checkIn' | 'lockedMatch'>;
}) {
  const line = lockedMatchLine(data);
  if (!line) return null;
  return (
    <ThemedText variant="caption" color={home.ink} style={styles.line}>
      {line}
    </ThemedText>
  );
}

const styles = StyleSheet.create({
  line: { marginTop: spacing.md, marginBottom: spacing.sm },
});
