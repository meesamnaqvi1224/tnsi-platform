import { Image, ImageBackground, StyleSheet, View } from 'react-native';
import { ThemedText } from '@/components/ThemedText';
import { spacing } from '@/theme';
import { home } from './homeTheme';

const heroImage = require('../../../assets/images/home-hero-reference.jpg');
const logoMark = require('../../../assets/images/logo-mark.png');

interface WelcomeHeaderProps {
  firstName?: string | null;
}

/**
 * Home's masthead: the TNSI name centred above a short bronze rule, (the profile lives in the Profile tab, not here),
 * then a welcome line and the Institute's own statement beside a photograph. The photograph is an
 * existing approved asset (it is swapped for real brand photography later); the greeting still uses
 * the member's first name.
 */
export function WelcomeHeader({ firstName }: WelcomeHeaderProps) {
  const name = firstName?.trim();

  return (
    <ImageBackground
      source={heroImage}
      resizeMode="cover"
      style={styles.masthead}
      accessibilityIgnoresInvertColors
    >
      <View style={styles.brandRow}>
        <View style={styles.side} />
        <View
          style={styles.brand}
          accessibilityRole="header"
          accessibilityLabel="The Nervous System Institute"
        >
          <Image source={logoMark} style={styles.logo} resizeMode="contain" />
          <ThemedText variant="caption" color={home.navy} style={styles.tagline}>
            THE NERVOUS SYSTEM INSTITUTE
          </ThemedText>
          <View style={styles.rule} />
        </View>
        <View style={styles.side} />
      </View>

      <View style={styles.hero}>
        <View style={styles.heroText}>
          <ThemedText variant="heading" color={home.bronze} style={styles.welcome}>
            {name ? `Welcome back, ${name}` : 'Welcome back'}
          </ThemedText>
          <ThemedText variant="display" color={home.navy} style={styles.statement}>
            A space to regulate, restore and reconnect.
          </ThemedText>
          <View style={styles.statementRule} />
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  // One composition: the logo, the welcome text and the photograph share a single image whose left, top
  // and bottom edges fade into the white page, so there is no visible frame.
  masthead: {
    marginHorizontal: -spacing.lg,
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
    minHeight: 330,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  side: {
    width: 48,
    alignItems: 'flex-end',
  },
  brand: {
    flex: 1,
    alignItems: 'center',
  },
  logo: {
    width: 64,
    height: 64,
  },
  tagline: {
    letterSpacing: 2.2,
    fontSize: 9,
    marginTop: 4,
  },
  rule: {
    width: 36,
    height: 2,
    backgroundColor: home.bronze,
    marginTop: spacing.sm,
  },
  // The photograph fills the whole hero band edge to edge; its left side is a pale wall, so the
  // navy text sits directly on it.
  hero: {
    paddingTop: spacing.sm,
  },
  heroText: {
    width: '47%',
  },
  welcome: {
    fontStyle: 'italic',
    fontSize: 15,
    marginBottom: spacing.sm,
  },
  statement: {
    fontSize: 25,
    lineHeight: 30,
  },
  statementRule: {
    width: 40,
    height: 2,
    backgroundColor: home.bronze,
    marginTop: spacing.md,
  },
});
