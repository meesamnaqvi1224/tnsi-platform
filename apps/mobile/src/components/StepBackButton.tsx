import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon } from '@/components/Icon';
import { stepBack } from '@/lib/practices-back';
import { colors } from '@/theme';

/** The standard back button for screens inside Practices: one step back to where the member came from. */
export function StepBackButton() {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => stepBack(router)}
      hitSlop={12}
      accessibilityRole="button"
      accessibilityLabel="Back"
    >
      <Icon name="chevronLeft" size={26} color={colors.navy} />
    </Pressable>
  );
}
