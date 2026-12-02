import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing } from '@/theme';

/**
 * Back means one step back: the screen (or section) the member was on before this one, however they
 * got here - it never jumps to a fixed place. The tab bar keeps the order the member visited sections in
 * (see `backBehavior: 'history'` in the tabs layout), so this follows it. Only when there is nothing
 * to go back to (the app was opened straight onto this screen) does it land on Home.
 *
 * `inset` adds the left margin a navigation bar normally supplies itself, for a header (the tab bar's
 * own) that does not.
 */
export function BackButton({ inset = false }: { inset?: boolean }) {
  const router = useRouter();
  return (
    <Pressable
      onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
      hitSlop={12}
      style={inset ? { marginLeft: spacing.md } : undefined}
      accessibilityRole="button"
      accessibilityLabel="Back"
    >
      <Ionicons name="chevron-back" size={26} color={colors.navy} />
    </Pressable>
  );
}
