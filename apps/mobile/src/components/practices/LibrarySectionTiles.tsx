import { Pressable, View, useWindowDimensions } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LIBRARY_SECTIONS, LIBRARY_SECTION_TITLES, type LibrarySection } from '@tnsi/core';
import { ThemedText } from '@/components/ThemedText';
import { home, homeCardStyle } from '@/components/home/homeTheme';
import { spacing, createStyles } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const ICONS: Record<LibrarySection, IconName> = {
  powerdrops: 'flash-outline',
  'somatic-tools': 'body-outline',
  'reflection-tools': 'create-outline',
  'self-talk-scripts': 'chatbubble-ellipses-outline',
  'guided-meditations': 'headset-outline',
  'rituals-practices': 'leaf-outline',
};

/** Where each title opens: the two collections have their own screens, the rest share one. */
export function librarySectionHref(section: LibrarySection): Href {
  if (section === 'powerdrops') return '/practices/powerdrops';
  if (section === 'somatic-tools') return '/practices/somatic-cards';
  return { pathname: '/practices/section/[section]', params: { section } };
}

/**
 * Caroline's six titles, in her order, as the way into the Practices page: two to a row (one to a
 * row when the member's text size is large). Static: nothing is fetched here, each tile only opens
 * its title.
 */
export function LibrarySectionTiles() {
  const { fontScale } = useWindowDimensions();
  const stacked = fontScale >= 1.3;
  const router = useRouter();

  return (
    <View style={styles.grid}>
      {LIBRARY_SECTIONS.map((section) => {
        const title = LIBRARY_SECTION_TITLES[section];
        return (
          <Pressable
            key={section}
            onPress={() => router.push(librarySectionHref(section))}
            accessibilityRole="button"
            accessibilityLabel={`Open ${title}`}
            style={({ pressed }) => [
              styles.tile,
              stacked ? styles.tileFull : styles.tileHalf,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.icon} accessibilityElementsHidden importantForAccessibility="no">
              <Ionicons name={ICONS[section]} size={18} color={home.bronze} />
            </View>
            <ThemedText variant="heading" color={home.navy} style={styles.title}>
              {title}
            </ThemedText>
            <View style={styles.chevron} accessibilityElementsHidden importantForAccessibility="no">
              <Ionicons name="chevron-forward" size={14} color={home.bronze} />
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = createStyles(() => ({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
    marginBottom: spacing.xl,
  },
  tile: {
    ...homeCardStyle,
    backgroundColor: home.page,
    minHeight: 96,
    padding: spacing.md,
    justifyContent: 'space-between',
  },
  tileHalf: { width: '48%' },
  tileFull: { width: '100%' },
  pressed: { opacity: 0.9 },
  icon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: home.bronzeTint,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  title: { fontSize: 16, lineHeight: 21, paddingRight: 28 },
  chevron: {
    position: 'absolute',
    right: spacing.sm + 2,
    bottom: spacing.sm + 2,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: home.bronzeTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
