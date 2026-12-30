import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Icon, type IconName } from '@/components/Icon';
import { ThemedText } from '@/components/ThemedText';
import { home } from '@/components/home/homeTheme';
import { radius, spacing, createStyles } from '@/theme';

/**
 * The five capacity-oriented options a check-in can report, in low-to-high
 * order. `value` is the same 1-5 scale `packages/core/src/practices/
 * recommendation.ts`'s `categoryForCapacityScore` already normalizes into a
 * capacity state - this list exists so the member never sees that number or
 * a clinical label, only these plain-language options. `icon` is a purely
 * decorative weather metaphor (matching the app's own mountain/sky
 * photography elsewhere) - never shown as a score, never implying a
 * diagnosis, just a gentle visual echo of the same plain-language label.
 */
export const CAPACITY_OPTIONS = [
  { label: 'A lot is going on', value: 1, icon: 'rain' },
  { label: 'I’m feeling unsettled', value: 2, icon: 'cloud' },
  { label: 'I’m okay', value: 3, icon: 'cloudSun' },
  { label: 'I’m feeling good', value: 4, icon: 'sun' },
  { label: 'I’m feeling really well', value: 5, icon: 'sunBright' },
] as const satisfies readonly {
  label: string;
  value: number;
  icon: IconName;
}[];

/** The option's label for a given 1-5 score, or null if the score is out of range. */
export function capacityOptionLabel(value: number): string | null {
  return CAPACITY_OPTIONS.find((option) => option.value === value)?.label ?? null;
}

interface CapacityOptionListProps {
  value: number | null;
  onChange: (value: number) => void;
  disabled?: boolean;
}

/**
 * A single-select list of five plain-language options - not a 1-5 scale, no
 * numbers shown, no second question. Reuses the existing check-in
 * infrastructure unchanged: the chosen option's `value` is submitted as
 * both `moodScore` and `capacityScore` (that pair is what the API already
 * requires), and only `capacityScore` is what the recommendation engine
 * actually reads.
 */
export function CapacityOptionList({ value, onChange, disabled = false }: CapacityOptionListProps) {
  return (
    <View accessibilityRole="radiogroup">
      {CAPACITY_OPTIONS.map((option, index) => (
        <CapacityOption
          key={option.value}
          option={option}
          first={index === 0}
          selected={value === option.value}
          disabled={disabled}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}

interface CapacityOptionProps {
  option: (typeof CAPACITY_OPTIONS)[number];
  /** The top row has no line above it. */
  first: boolean;
  selected: boolean;
  disabled: boolean;
  onPress: () => void;
}

/** One option row, its own component so the selection spring only ever animates the row that actually changed. */
function CapacityOption({ option, first, selected, disabled, onPress }: CapacityOptionProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  // `scale` is a Reanimated SharedValue - assigning `.value` is its
  // documented imperative API (mirrors expo-video's `player.currentTime`
  // in VideoPlayer.tsx), not a plain render-derived object mutation, so
  // the immutability rule doesn't apply here.
  /* eslint-disable react-hooks/immutability */
  function handlePressIn() {
    if (disabled) return;
    scale.value = withSpring(0.98, { damping: 18, stiffness: 260 });
  }

  function handlePressOut() {
    scale.value = withSpring(1, { damping: 18, stiffness: 260 });
  }
  /* eslint-enable react-hooks/immutability */

  return (
    <Animated.View style={animatedStyle}>
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        disabled={disabled}
        accessibilityRole="radio"
        accessibilityState={{ selected, disabled }}
        accessibilityLabel={option.label}
        style={({ pressed }) => [
          styles.option,
          !first && styles.optionRuled,
          selected && styles.optionSelected,
          pressed && !disabled && styles.optionPressed,
          disabled && styles.optionDisabled,
        ]}
      >
        <Icon name={option.icon} size={24} color={home.bronze} />
        <ThemedText
          variant="body"
          color={home.navy}
          style={selected ? styles.labelSelected : undefined}
        >
          {option.label}
        </ThemedText>
        {selected ? (
          <Icon name="checkCircle" size={20} color={home.bronze} style={styles.checkmark} />
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = createStyles(() => ({
  // Rows split by a fine line. The side padding reaches past the text, so the selected wash has room.
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm + 4,
    marginHorizontal: -(spacing.sm + 4),
    minHeight: 56,
    borderRadius: radius.lg,
  },
  optionRuled: {
    borderTopWidth: 1,
    borderTopColor: home.border,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  optionSelected: {
    backgroundColor: home.bronzeTint,
    borderTopColor: 'transparent',
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  optionPressed: {
    opacity: 0.85,
  },
  optionDisabled: {
    opacity: 0.6,
  },
  labelSelected: {
    fontWeight: '600',
  },
  checkmark: {
    marginLeft: 'auto',
  },
}));
