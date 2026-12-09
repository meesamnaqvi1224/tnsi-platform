import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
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
      <Ionicons name="chevron-back" size={26} color={colors.navy} />
    </Pressable>
  );
}
