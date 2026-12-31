import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/ThemedText';
import { TAB_BAR_SPACE } from '@/lib/tab-bar-layout';
import { colors, radius, spacing, createStyles } from '@/theme';

interface UndoBarProps {
  message: string;
  pending: boolean;
  onUndo: () => void;
}

/** A brief notice after a removal, with Undo. Sits just above the floating tab bar. */
export function UndoBar({ message, pending, onUndo }: UndoBarProps) {
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      style={[styles.wrap, { bottom: bottom + TAB_BAR_SPACE + spacing.sm }]}
      pointerEvents="box-none"
    >
      <View style={styles.bar} accessibilityLiveRegion="polite">
        <ThemedText variant="body" color={colors.onFill} style={styles.message}>
          {message}
        </ThemedText>
        <Pressable
          onPress={onUndo}
          disabled={pending}
          accessibilityRole="button"
          accessibilityLabel="Undo remove from saved"
          style={({ pressed }) => [styles.undo, pressed && styles.pressed, pending && styles.dim]}
        >
          <ThemedText variant="label" color={colors.bronzeMuted}>
            UNDO
          </ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

const styles = createStyles(() => ({
  wrap: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    borderRadius: radius.md,
    backgroundColor: colors.navy,
  },
  message: {
    flex: 1,
    minWidth: 0,
    paddingVertical: spacing.md,
  },
  undo: {
    minHeight: 48,
    minWidth: 64,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  pressed: {
    opacity: 0.7,
  },
  dim: {
    opacity: 0.5,
  },
}));
