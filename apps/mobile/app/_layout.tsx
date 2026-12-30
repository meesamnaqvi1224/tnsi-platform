import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClerkProvider, useAuth } from '@clerk/clerk-expo';
import { resourceCache } from '@clerk/clerk-expo/resource-cache';
import { Slot, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { StartupAnimation } from '@/components/StartupAnimation';
import { UpdatePrompt } from '@/components/UpdatePrompt';
import { useBrandFonts } from '@/hooks/useBrandFonts';
import { useRitualReminders } from '@/hooks/useRitualReminders';
import { env } from '@/lib/env';
import { tokenCache } from '@/lib/token-cache';
import { colors, createStyles, getPalette, useThemeId } from '@/theme';

// Keep the native splash up until the start-up animation has taken over (see StartupAnimation).
SplashScreen.preventAutoHideAsync().catch(() => undefined);

/**
 * Redirects between the (auth) and (tabs) route groups based on Clerk's
 * session state. Renders nothing but a loading indicator until Clerk has
 * finished initializing, so there's no flash of the wrong route group.
 */
function AuthGate() {
  const { isLoaded, isSignedIn } = useAuth();
  useRitualReminders();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (!isLoaded) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (isSignedIn && inAuthGroup) {
      router.replace('/(tabs)');
    } else if (!isSignedIn && !inAuthGroup) {
      router.replace('/(auth)/sign-in');
    }
  }, [isLoaded, isSignedIn, segments, router]);

  if (!isLoaded) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.navy} />
      </View>
    );
  }

  return <Slot />;
}

export default function RootLayout() {
  const [introDone, setIntroDone] = useState(false);
  const finishIntro = useCallback(() => setIntroDone(true), []);
  // Changing theme (Profile → Appearance) remounts the signed-in app so every screen redraws in it.
  const themeId = useThemeId();
  const fontsReady = useBrandFonts();

  // The native splash stays up for this moment, so nothing is ever drawn in the wrong typeface.
  if (!fontsReady) return null;

  return (
    <ClerkProvider
      publishableKey={env.clerkPublishableKey}
      tokenCache={tokenCache}
      // Remembers who is signed in, in secure storage, so the app opens without a connection: a
      // ritual's reminder must open its short version offline. Without it the app waits for Clerk.
      __experimental_resourceCache={resourceCache}
    >
      <SafeAreaProvider>
        {/* Light status-bar icons over the dark start-up screen, dark over the app. */}
        <StatusBar style={introDone && !getPalette().isDark ? 'dark' : 'light'} />
        <AuthGate key={themeId} />
        {introDone ? <UpdatePrompt /> : <StartupAnimation onDone={finishIntro} />}
      </SafeAreaProvider>
    </ClerkProvider>
  );
}

const styles = createStyles(() => ({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.cream,
  },
}));
