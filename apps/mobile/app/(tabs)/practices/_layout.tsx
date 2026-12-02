import { Stack } from 'expo-router';
import { BackButton } from '@/components';
import { colors, typography } from '@/theme';

/** Practices tab's own stack: library at the root, detail pushed on top. */
export default function PracticesLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#FFFFFF' },
        headerTintColor: colors.navy,
        headerTitleStyle: { fontFamily: typography.heading.fontFamily },
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: 'Practices',
          // The page title is drawn in the screen itself; the title text stays for back labels.
          headerTitle: '',
          headerStyle: { backgroundColor: '#FFFFFF' },
          headerLeft: () => <BackButton />,
        }}
      />
      <Stack.Screen name="[id]" options={{ title: '' }} />
      <Stack.Screen name="history" options={{ title: 'Practice History', headerTitle: '' }} />
      <Stack.Screen name="journey" options={{ title: 'My Journey', headerTitle: '' }} />
      <Stack.Screen name="saved" options={{ title: 'Saved Practices', headerTitle: '' }} />
      <Stack.Screen
        name="powerdrops/index"
        options={{
          title: 'PowerDrops',
          headerTitle: '',
          headerLeft: () => <BackButton />,
        }}
      />
      <Stack.Screen name="powerdrops/[slug]" options={{ title: '' }} />
      <Stack.Screen
        name="somatic-cards/index"
        options={{ title: 'Somatic Cards', headerTitle: '' }}
      />
      <Stack.Screen name="somatic-cards/[seriesSlug]" options={{ title: '' }} />
      <Stack.Screen name="somatic-cards/card/[cardSlug]" options={{ title: '' }} />
      {/* The breathing flow builds its own header/close controls to match
          its immersive, non-standard chrome (see each screen) - the stack
          header stays off for all three. The session screen also disables
          the swipe-back gesture: leaving mid-session must always go
          through its own confirmation, the same reason Android's hardware
          back button is intercepted inside that screen. */}
      <Stack.Screen name="breathing/index" options={{ headerShown: false }} />
      <Stack.Screen
        name="breathing/session"
        options={{ headerShown: false, gestureEnabled: false }}
      />
      <Stack.Screen name="breathing/complete" options={{ headerShown: false }} />
      {/* The two standalone guided audio practices draw their own chrome (see
          each screen), so the stack header stays off for all six screens. */}
      <Stack.Screen name="90-second-reset/index" options={{ headerShown: false }} />
      <Stack.Screen name="90-second-reset/session" options={{ headerShown: false }} />
      <Stack.Screen name="90-second-reset/complete" options={{ headerShown: false }} />
      <Stack.Screen name="the-empty-chair/index" options={{ headerShown: false }} />
      <Stack.Screen name="the-empty-chair/session" options={{ headerShown: false }} />
      <Stack.Screen name="the-empty-chair/complete" options={{ headerShown: false }} />
      {/* A guided exercise draws its own chrome too (the reusable exercise screen). */}
      <Stack.Screen name="exercise/[slug]" options={{ headerShown: false }} />
    </Stack>
  );
}
