import type { PropsWithChildren } from 'react';
import { PixelRatio, StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import { brandFont, colors, typography } from '@/theme';

type Variant = keyof typeof typography;

interface ThemedTextProps extends PropsWithChildren {
  variant?: Variant;
  color?: string;
  style?: StyleProp<TextStyle>;
  /** Caps how far the phone's text-size setting enlarges this text. Only where the space cannot grow. */
  maxFontSizeMultiplier?: number;
  numberOfLines?: number;
  /** Passed straight through to the underlying `Text` - lets a screen
   * announce content changes (e.g. a breathing phase flipping from
   * "Inhale" to "Exhale") to VoiceOver/TalkBack without a bespoke
   * accessibility wrapper. */
  accessibilityLiveRegion?: 'none' | 'polite' | 'assertive';
  /** Passed straight through, e.g. "header" for a title. */
  accessibilityRole?: 'header';
}

export function ThemedText({
  children,
  variant = 'body',
  color = variant === 'display' || variant === 'heading' ? colors.navy : colors.charcoal,
  style,
  maxFontSizeMultiplier,
  numberOfLines,
  accessibilityLiveRegion,
  accessibilityRole,
}: ThemedTextProps) {
  const variantStyle = typography[variant];
  // RN auto-scales fontSize for Dynamic Type but never the numeric
  // lineHeight next to it - at large accessibility text sizes the scaled
  // glyphs no longer fit the fixed line box and get visually clipped
  // top/bottom (confirmed device-side at accessibility-extra-extra-large).
  // Scaling lineHeight by the same font-scale factor keeps the box in
  // proportion to the text at every size, with no visible change at the
  // default 100% scale (factor is 1).
  const scaledLineHeight =
    'lineHeight' in variantStyle ? variantStyle.lineHeight * PixelRatio.getFontScale() : undefined;
  return (
    <Text
      style={brandFont(
        StyleSheet.flatten([
          variantStyle,
          scaledLineHeight ? { lineHeight: scaledLineHeight } : null,
          { color },
          style,
        ]),
      )}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      numberOfLines={numberOfLines}
      accessibilityLiveRegion={accessibilityLiveRegion}
      accessibilityRole={accessibilityRole}
    >
      {children}
    </Text>
  );
}
