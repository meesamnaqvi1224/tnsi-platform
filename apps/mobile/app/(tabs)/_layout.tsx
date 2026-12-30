import { useState } from 'react';
import { useUser } from '@clerk/clerk-expo';
import { Ionicons } from '@expo/vector-icons';
import { Tabs, usePathname } from 'expo-router';
import { Image } from 'react-native';
import type { ColorValue } from 'react-native';
import { BackButton } from '@/components';
import { useTabBarHidden } from '@/lib/tab-bar-hidden';
import { colors, typography, createStyles } from '@/theme';

/** The one route that should feel like a dedicated full-screen experience
 * rather than a tab of the app - everywhere else (including breathing's
 * own setup and completion screens) keeps the normal tab bar. Kept as an
 * exact-path check rather than a prefix match so this stays scoped to
 * exactly the immersive session screen, not the whole breathing flow. */
const TAB_BAR_HIDDEN_ROUTES = new Set(['/practices/breathing/session']);

/** Outline when inactive, filled when active - standard, restrained icon
 * treatment rather than a bespoke set (no brand icon set exists yet). */
function tabIcon(outline: keyof typeof Ionicons.glyphMap, filled: keyof typeof Ionicons.glyphMap) {
  function TabIcon({
    color,
    size,
    focused,
  }: {
    color: ColorValue;
    size: number;
    focused: boolean;
  }) {
    return <Ionicons name={focused ? filled : outline} size={size} color={color as string} />;
  }
  return TabIcon;
}

/**
 * The Profile tab shows the member's own photo when they have set one (Clerk's `hasImage` is false for
 * the generated default avatar), ringed in the active colour while selected; otherwise the usual icon.
 */
function ProfileTabIcon({
  color,
  size,
  focused,
}: {
  color: ColorValue;
  size: number;
  focused: boolean;
}) {
  const { user } = useUser();
  const [failed, setFailed] = useState(false);
  if (user?.hasImage && user.imageUrl && !failed) {
    return (
      <Image
        source={{ uri: user.imageUrl }}
        onError={() => setFailed(true)}
        accessible={false}
        style={[
          styles.profilePhoto,
          { width: size + 2, height: size + 2, borderRadius: (size + 2) / 2 },
          focused ? styles.profilePhotoActive : null,
        ]}
      />
    );
  }
  return (
    <Ionicons
      name={focused ? 'person-circle' : 'person-circle-outline'}
      size={size}
      color={color as string}
    />
  );
}

const styles = createStyles(() => ({
  profilePhoto: { borderWidth: 1.5, borderColor: 'transparent' },
  profilePhotoActive: { borderColor: colors.bronze },
}));

export default function TabsLayout() {
  const pathname = usePathname();
  const hiddenByScreen = useTabBarHidden();
  const hideTabBar = TAB_BAR_HIDDEN_ROUTES.has(pathname) || hiddenByScreen;

  return (
    <Tabs
      // Back follows the order the member visited sections in, instead of jumping to the first tab.
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.bronze,
        tabBarInactiveTintColor: colors.charcoal,
        // `display: 'none'` rather than unmounting anything - the tab bar
        // is still the same persistent React Navigation component, just
        // not drawn while the session route is active, so nothing about
        // the tab state (active tab, navigation stack) is disturbed and
        // it reappears exactly as it was the moment the pathname changes
        // again (leaving the session, e.g. via End or natural completion).
        tabBarStyle: hideTabBar
          ? { display: 'none' }
          : { backgroundColor: colors.cream, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: typography.caption.fontFamily, fontSize: 11 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarIcon: tabIcon('home-outline', 'home') }}
      />
      <Tabs.Screen
        name="theory"
        options={{
          title: 'Human Expansion Theory',
          // The full name does not fit under a tab icon; the page itself carries it.
          tabBarLabel: 'Theory',
          tabBarIcon: tabIcon('compass-outline', 'compass'),
        }}
      />
      <Tabs.Screen
        name="my-learning"
        options={{
          title: 'My Progress',
          tabBarIcon: tabIcon('stats-chart-outline', 'stats-chart'),
          // The only tab with no nested Stack of its own (a single flat screen), so it opts back in to a
          // header to carry the same Home button the other tab roots have.
          headerShown: true,
          // The page title is drawn in the screen itself, so the bar carries only the Home button.
          headerTitle: '',
          headerStyle: { backgroundColor: colors.cream },
          headerTintColor: colors.navy,
          headerTitleStyle: { fontFamily: typography.heading.fontFamily },
          headerShadowVisible: false,
          headerLeft: () => <BackButton inset />,
        }}
      />
      {/* Practices are reached through Home's recommendation and the Human Expansion Theory pages, not
          from the tab bar. The routes stay (practice detail, history, PowerDrops, ...), just not as a tab. */}
      <Tabs.Screen name="practices" options={{ href: null }} />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ProfileTabIcon,
        }}
      />
    </Tabs>
  );
}
