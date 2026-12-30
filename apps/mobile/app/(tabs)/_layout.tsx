import { useState } from 'react';
import { useUser } from '@clerk/clerk-expo';
import { Tabs, usePathname } from 'expo-router';
import { Image } from 'react-native';
import { BackButton } from '@/components';
import { Icon, type IconName } from '@/components/Icon';
import { ThemedText } from '@/components/ThemedText';
import { useTabBarHidden } from '@/lib/tab-bar-hidden';
import { colors, typography, createStyles } from '@/theme';

/** The one route that should feel like a dedicated full-screen experience
 * rather than a tab of the app - everywhere else (including breathing's
 * own setup and completion screens) keeps the normal tab bar. Kept as an
 * exact-path check rather than a prefix match so this stays scoped to
 * exactly the immersive session screen, not the whole breathing flow. */
const TAB_BAR_HIDDEN_ROUTES = new Set(['/practices/breathing/session']);

/** Tab icons sit a little larger than the default, because their lines are finer. */
const TAB_ICON_SIZE = 28;

/** Grey when inactive; bronze with a faint wash inside the outline when it is the current tab. */
function tabIcon(name: IconName) {
  function TabIcon({ focused }: { focused: boolean }) {
    return (
      <Icon
        name={name}
        size={TAB_ICON_SIZE}
        color={focused ? colors.bronze : colors.charcoal}
        tinted={focused}
      />
    );
  }
  return TabIcon;
}

const PersonTabIcon = tabIcon('person');

/** The words under the icon: heavier and in the heading colour for the current tab. */
function tabLabel(text: string) {
  function TabLabel({ focused }: { focused: boolean }) {
    return (
      <ThemedText
        variant="caption"
        numberOfLines={1}
        // Four labels share the width, so they grow only a little with the phone's text size.
        maxFontSizeMultiplier={1.1}
        color={focused ? colors.navy : colors.charcoal}
        style={focused ? styles.labelFocused : styles.label}
      >
        {text}
      </ThemedText>
    );
  }
  return TabLabel;
}

/**
 * The Profile tab shows the member's own photo when they have set one (Clerk's `hasImage` is false for
 * the generated default avatar), ringed in the active colour while selected; otherwise the usual icon.
 */
function ProfileTabIcon({ focused }: { focused: boolean }) {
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
          styles.profilePhotoSize,
          focused ? styles.profilePhotoActive : null,
        ]}
      />
    );
  }
  return <PersonTabIcon focused={focused} />;
}

const styles = createStyles(() => ({
  profilePhotoSize: {
    width: TAB_ICON_SIZE,
    height: TAB_ICON_SIZE,
    borderRadius: TAB_ICON_SIZE / 2,
  },
  label: { fontSize: 11 },
  labelFocused: { fontSize: 11, fontWeight: '600' },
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
        // `display: 'none'` rather than unmounting anything - the tab bar
        // is still the same persistent React Navigation component, just
        // not drawn while the session route is active, so nothing about
        // the tab state (active tab, navigation stack) is disturbed and
        // it reappears exactly as it was the moment the pathname changes
        // again (leaving the session, e.g. via End or natural completion).
        tabBarStyle: hideTabBar
          ? { display: 'none' }
          : { backgroundColor: colors.cream, borderTopColor: colors.border },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'Home', tabBarLabel: tabLabel('Home'), tabBarIcon: tabIcon('home') }}
      />
      <Tabs.Screen
        name="theory"
        options={{
          title: 'Human Expansion Theory',
          // The full name does not fit under a tab icon; the page itself carries it.
          tabBarLabel: tabLabel('Theory'),
          tabBarIcon: tabIcon('theory'),
        }}
      />
      <Tabs.Screen
        name="my-learning"
        options={{
          title: 'My Progress',
          tabBarLabel: tabLabel('My Progress'),
          tabBarIcon: tabIcon('progress'),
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
          tabBarLabel: tabLabel('Profile'),
          tabBarIcon: ProfileTabIcon,
        }}
      />
    </Tabs>
  );
}
