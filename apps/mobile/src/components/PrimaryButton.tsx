import { ActivityIndicator, Pressable, type ViewStyle } from 'react-native';
import { colors, radius, spacing, typography, createStyles } from '@/theme';
import { ThemedText } from './ThemedText';

interface PrimaryButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  style?: ViewStyle;
}

export function PrimaryButton({
  label,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
  style,
}: PrimaryButtonProps) {
  const isSecondary = variant === 'secondary';
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        isSecondary ? styles.secondary : styles.primary,
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isSecondary ? colors.navy : colors.onFill} />
      ) : (
        <ThemedText
          variant="label"
          color={isSecondary ? colors.navy : colors.onFill}
          style={styles.label}
        >
          {label}
        </ThemedText>
      )}
    </Pressable>
  );
}

const styles = createStyles(() => ({
  base: {
    minHeight: 54,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  primary: {
    backgroundColor: colors.navy,
  },
  secondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.navy,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    textAlign: 'center',
    fontSize: typography.body.fontSize,
    lineHeight: typography.body.lineHeight,
  },
}));
