import { Image, ImageBackground, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ThemedText } from '@/components/ThemedText';
import { seasonalImages, spacing, createStyles } from '@/theme';
import { home } from './homeTheme';
import { SnowOverlay } from './SnowOverlay';

const logoMark = require('../../../assets/images/logo-mark.png');

/** How far Home's check-in card rises over the photo. */
export const HOME_CARD_OVERLAP = 36;

interface WelcomeHeaderProps {
  firstName?: string | null;
}

/**
 * Home's masthead: the TNSI name centred at the top, (the profile lives in the Profile tab, not here),
 * then a welcome line and the Institute's own statement beside a photograph. The photograph follows
 * the member's theme (theme/seasonal); its left side is calm so the text reads on it. The greeting
 * still uses the member's first name.
 */
export function WelcomeHeader({ firstName }: WelcomeHeaderProps) {
  const name = firstName?.trim();
  const { top } = useSafeAreaInsets();

  return (
    <ImageBackground
      source={seasonalImages().hero}
      resizeMode="cover"
      style={[styles.masthead, { paddingTop: top + spacing.md }]}
      accessibilityIgnoresInvertColors
    >
      {/* Drawn first so it falls behind the logo and the welcome text. */}
      <SnowOverlay />
      {/* The photo dissolves into the page, so the check-in card can rest on its lower edge. */}
      <LinearGradient
        colors={[`${home.ground}00`, home.ground]}
        locations={[0.74, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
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
        </View>
        <View style={styles.side} />
      </View>

      <View style={styles.hero}>
        <View style={styles.heroText}>
          <ThemedText variant="heading" color={home.bronzeText} style={styles.welcome}>
            {name ? `Welcome back, ${name}` : 'Welcome back'}
          </ThemedText>
          <ThemedText
            variant="display"
            color={home.navy}
            style={styles.statement}
            maxFontSizeMultiplier={1.1}
          >
            A space to regulate, restore and reconnect.
          </ThemedText>
        </View>
      </View>
    </ImageBackground>
  );
}

const styles = createStyles(() => ({
  // One composition: the logo, the welcome text and the photograph share a single image whose left, top
  // and bottom edges fade into the white page, so there is no visible frame.
  masthead: {
    overflow: 'hidden',
    marginHorizontal: -spacing.lg,
    paddingHorizontal: spacing.lg,
    minHeight: 330,
    // Room under the words for the overlapping check-in card (HOME_CARD_OVERLAP).
    paddingBottom: spacing.xxl + HOME_CARD_OVERLAP,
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
    textAlign: 'center',
    letterSpacing: 2.2,
    fontSize: 9,
    marginTop: 4,
  },
  // The photograph fills the whole hero band edge to edge; its left side is a pale wall, so the
  // navy text sits directly on it.
  hero: {
    paddingTop: spacing.sm,
  },
  heroText: {
    width: '46%',
  },
  welcome: {
    fontStyle: 'italic',
    fontSize: 16,
    marginBottom: spacing.sm,
  },
  statement: {
    fontSize: 26,
    lineHeight: 32,
  },
}));
