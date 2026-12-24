import { useCallback, useEffect } from 'react';
import { BackHandler } from 'react-native';
import { Stack, useFocusEffect, useNavigation } from 'expo-router';
import { StepBackButton } from '@/components/StepBackButton';
import {
  isAtPracticesEntry,
  leavePractices,
  markPracticesAway,
  markPracticesStackAt,
  registerPracticesLeave,
} from '@/lib/practices-back';
import { colors, typography } from '@/theme';

/** The slice of the tab bar's state this layout reads: its routes and the order they were visited. */
type TabsState = {
  index: number;
  routes: { key: string; name: string; state?: { index?: number; routes: unknown[] } }[];
  history?: { type: string; key: string }[];
};

/**
 * Practices tab's own stack: library at the root, detail pushed on top. Back (the header button and
 * the phone's own back) returns the member to the section they came from; see `lib/practices-back`.
 */
export default function PracticesLayout() {
  // The tab screen this stack lives in: its state is the tab bar's, so it knows the visit history.
  const navigation = useNavigation();

  useEffect(() => {
    registerPracticesLeave(() => {
      // Step back through the tab bar's own history, so Practices drops out of it: going back again from
      // the section the member returns to then goes on to the one before, not into Practices again.
      const tabs = navigation.getState() as unknown as TabsState;
      if ((tabs.history?.length ?? 0) > 1) navigation.goBack();
      else navigation.navigate('index' as never);
    });
    const unsubscribeBlur = navigation.addListener('blur', markPracticesAway);
    // Coming back to a stack that did not change (no new screen) still starts a visit, on the screen
    // that was left open.
    const unsubscribeFocus = navigation.addListener('focus', () => {
      const tabs = navigation.getState() as unknown as TabsState;
      const here = tabs.routes.find((route) => route.name === 'practices');
      const stack = here?.state;
      if (stack) markPracticesStackAt(stack.index ?? stack.routes.length - 1);
    });
    return () => {
      registerPracticesLeave(null);
      unsubscribeBlur();
      unsubscribeFocus();
    };
  }, [navigation]);

  // The phone's back button follows the same rule as the on-screen one.
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!isAtPracticesEntry()) return false;
        leavePractices();
        return true;
      });
      return () => subscription.remove();
    }, []),
  );

  return (
    <Stack
      screenListeners={{
        state: (event) => {
          const stack = event.data.state;
          if (stack) markPracticesStackAt(stack.index ?? stack.routes.length - 1);
        },
      }}
      screenOptions={{
        headerLeft: () => <StepBackButton />,
        headerStyle: { backgroundColor: colors.cream },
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
          headerStyle: { backgroundColor: colors.cream },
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
        }}
      />
      <Stack.Screen name="powerdrops/[slug]" options={{ title: '' }} />
      <Stack.Screen
        name="somatic-cards/index"
        options={{ title: 'Somatic Tools', headerTitle: '' }}
      />
      <Stack.Screen name="section/[section]" options={{ title: '', headerTitle: '' }} />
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
