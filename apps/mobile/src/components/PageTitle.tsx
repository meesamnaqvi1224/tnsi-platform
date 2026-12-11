import { Image, View } from 'react-native';
import { ThemedText } from './ThemedText';
import { home } from './home/homeTheme';
import { fontFamily, seasonalImages, spacing, createStyles } from '@/theme';

interface PageTitleProps {
  title: string;
  /** A small bronze label above the title (for example "Series 2"). */
  eyebrow?: string;
  /** One short supporting sentence. Smaller and lighter than the title. */
  subtitle?: string;
}

/**
 * The title block at the top of a redesigned screen: the page name large in serif navy, a short
 * bronze rule, then one quiet supporting line. The page name is always the biggest text in the header.
 */
export function PageTitle({ title, subtitle, eyebrow }: PageTitleProps) {
  return (
    <View style={styles.wrap}>
      {/* The theme's seasonal branch in the top-right corner. Decorative only. */}
      <Image
        source={seasonalImages().corner}
        style={styles.corner}
        resizeMode="contain"
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      />
      {eyebrow ? (
        <ThemedText variant="label" color={home.bronze} style={styles.eyebrow}>
          {eyebrow}
        </ThemedText>
      ) : null}
      <ThemedText
        variant="display"
        color={home.navy}
        style={styles.title}
        accessibilityRole="header"
      >
        {title}
      </ThemedText>
      <View style={styles.rule} />
      {subtitle ? (
        <ThemedText variant="body" color={home.ink} style={styles.subtitle}>
          {subtitle}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = createStyles(() => ({
  wrap: {
    marginBottom: spacing.lg,
  },
  corner: {
    position: 'absolute',
    pointerEvents: 'none',
    top: -58,
    right: -spacing.lg,
    width: 126,
    height: 84,
    opacity: 0.95,
  },
  eyebrow: {
    textTransform: 'uppercase',
    letterSpacing: 1.4,
    marginBottom: spacing.xs,
  },
  title: {
    fontFamily: fontFamily.serif,
    fontSize: 34,
    lineHeight: 40,
  },
  rule: {
    width: 36,
    height: 2,
    backgroundColor: home.bronze,
    marginTop: spacing.sm,
    marginBottom: spacing.sm + 2,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
}));
