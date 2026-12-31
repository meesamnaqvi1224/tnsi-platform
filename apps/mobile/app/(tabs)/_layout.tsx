import { useState } from 'react';
import { useUser } from '@clerk/clerk-expo';
import { Tabs, usePathname } from 'expo-router';
import { Image, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton } from '@/components';
import { Icon, type IconName } from '@/components/Icon';
import { ThemedText } from '@/components/ThemedText';
import { useTabBarHidden } from '@/lib/tab-bar-hidden';
import { TAB_BAR_GAP, TAB_BAR_HEIGHT, tabBarSideMargin } from '@/lib/tab-bar-layout';
import { home, homeCardStyle } from '@/components/home/homeTheme';
import { colors, getPalette, typography, createStyles } from '@/theme';

/** The one route that should feel like a dedicated full-screen experience
 * rather than a tab of the app - everywhere else (including breathing's
 * own setup and completion screens) keeps the normal tab bar. Kept as an
 * exact-path check rather than a prefix match so this stays scoped to
 * exactly the immersive session screen, not the whole breathing flow. */
const TAB_BAR_HIDDEN_ROUTES = new Set(['/practices/breathing/session']);

/** Tab icons sit a little larger than the default, because their lines are finer. */
const TAB_ICON_SIZE = 28;

/** Between the bar's edge and the highlight behind the current tab. */
const BAR_PADDING = 4;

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
function TabLabel({ text, focused }: { text: string; focused: boolean }) {
  const { width } = useWindowDimensions();
  return (
    <ThemedText
      variant="caption"
      numberOfLines={1}
      // Four labels share the width, so they grow only a little with the phone's text size, and not
      // at all on a narrow phone, where "My Progress" already fills its tab.
      maxFontSizeMultiplier={width < 380 ? 1 : 1.1}
      color={focused ? colors.navy : colors.charcoal}
      style={focused ? styles.labelFocused : styles.label}
    >
      {text}
    </ThemedText>
  );
}

/** The library calls this as a plain function, so the label itself is a component of its own. */
function tabLabel(text: string) {
  return function renderTabLabel({ focused }: { focused: boolean }) {
    return <TabLabel text={text} focused={focused} />;
  };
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
  // As wide as the tab, into the item's own padding, so "My Progress" fits a small phone with large text.
  label: {
    fontSize: 11,
    lineHeight: 15,
    alignSelf: 'stretch',
    marginHorizontal: -4,
    textAlign: 'center',
  },
  labelFocused: {
    fontSize: 11,
    lineHeight: 15,
    alignSelf: 'stretch',
    marginHorizontal: -4,
    textAlign: 'center',
    fontWeight: '600',
  },
  profilePhoto: { borderWidth: 1.5, borderColor: 'transparent' },
  profilePhotoActive: { borderColor: colors.bronze },
  /** A solid capsule over the page: solid so it reads on any photo, and because blur would need a new app build. */
  bar: {
    position: 'absolute',
    height: TAB_BAR_HEIGHT,
    // Each side by name, to replace the library's own; it puts the phone's bottom inset inside the bar,
    // and here that goes under the bar instead.
    paddingTop: BAR_PADDING,
    paddingBottom: BAR_PADDING,
    paddingHorizontal: BAR_PADDING,
    borderRadius: TAB_BAR_HEIGHT / 2,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderTopWidth: 1,
    borderColor: home.border,
    boxShadow: homeCardStyle.boxShadow,
    elevation: 0,
  },
  // `overflow` is what rounds the highlight: the library paints it on a square inside the item.
  item: { borderRadius: TAB_BAR_HEIGHT / 2 - BAR_PADDING, overflow: 'hidden' },
}));

export default function TabsLayout() {
  const pathname = usePathname();
  const hiddenByScreen = useTabBarHidden();
  const { bottom } = useSafeAreaInsets();
  const { width } = useWindowDimensions();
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
          : [
              styles.bar,
              { bottom: bottom + TAB_BAR_GAP, marginHorizontal: tabBarSideMargin(width) },
            ],
        tabBarItemStyle: styles.item,
        // The dark theme's bronze tint is too close to the bar to be seen, so it uses the page colour.
        tabBarActiveBackgroundColor: getPalette().isDark ? colors.cream : home.bronzeTint,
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
