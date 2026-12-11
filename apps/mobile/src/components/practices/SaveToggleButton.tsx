import { useState } from 'react';
import { ActivityIndicator, Pressable, type ViewStyle } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { useApiClient } from '@/hooks/useApiClient';
import { colors, radius, spacing, createStyles } from '@/theme';
import type { SavePracticeResult } from '@/api/types';

interface SaveToggleButtonProps {
  practiceId: string;
  initialSaved: boolean;
  /** Told the new state when it flips (and again if the request fails and it flips back), so a list can remember it. */
  onSavedChange?: (saved: boolean) => void;
  style?: ViewStyle;
}

/**
 * A personal bookmark toggle - "Save" / "Saved", never an icon-only
 * control (mirrors the web SaveToggleButton's own reasoning). Deliberately
 * optimistic (flips immediately, reverts on failure) unlike
 * usePracticeDetail's submitCompletion/submitReflection elsewhere in this
 * app - saving is trivially reversible with no data-loss consequence, so
 * instant feedback is worth the small risk of a rare revert.
 */
export function SaveToggleButton({
  practiceId,
  initialSaved,
  onSavedChange,
  style,
}: SaveToggleButtonProps) {
  const api = useApiClient();
  const [saved, setSaved] = useState(initialSaved);
  const [pending, setPending] = useState(false);

  async function toggle() {
    if (pending) return;
    const next = !saved;
    setSaved(next);
    onSavedChange?.(next);
    setPending(true);

    try {
      if (next) {
        await api.post<SavePracticeResult>(`/api/v1/practices/${practiceId}/save`);
      } else {
        await api.delete<SavePracticeResult>(`/api/v1/practices/${practiceId}/save`);
      }
    } catch {
      setSaved(!next);
      onSavedChange?.(!next);
    } finally {
      setPending(false);
    }
  }

  return (
    <Pressable
      onPress={() => void toggle()}
      disabled={pending}
      accessibilityRole="button"
      accessibilityLabel={saved ? 'Remove practice from saved' : 'Save practice'}
      accessibilityState={{ disabled: pending, selected: saved }}
      // The pill is 32 dp tall; this grows its touch area to 48 dp (the Android minimum) without changing how it looks.
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      style={({ pressed }) => [
        styles.base,
        saved ? styles.saved : styles.notSaved,
        pressed && !pending && styles.pressed,
        pending && styles.disabled,
        style,
      ]}
    >
      {pending ? (
        <ActivityIndicator size="small" color={saved ? colors.onFill : colors.navy} />
      ) : (
        <ThemedText variant="label" color={saved ? colors.onFill : colors.navy}>
          {saved ? 'Saved' : 'Save'}
        </ThemedText>
      )}
    </Pressable>
  );
}

const styles = createStyles(() => ({
  base: {
    minHeight: 32,
    minWidth: 64,
    paddingHorizontal: spacing.md,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  notSaved: {
    backgroundColor: colors.white,
    borderColor: colors.navy,
  },
  saved: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.7,
  },
}));
