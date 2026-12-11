import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { getPalette, useSnowEnabled } from '@/theme';

const FLAKE_COUNT = 26;
/** How far a flake falls: a little past the bottom of the Home photo. */
const FALL_DISTANCE = 380;

interface Flake {
  left: number; // % of the width
  size: number;
  opacity: number;
  duration: number; // ms for one fall - slow on purpose, this is a calm app
  delay: number;
  drift: number; // px of side-to-side sway
}

function makeFlakes(): Flake[] {
  return Array.from({ length: FLAKE_COUNT }, () => ({
    left: Math.random() * 100,
    size: 2.5 + Math.random() * 3.5,
    opacity: 0.55 + Math.random() * 0.4,
    duration: 9000 + Math.random() * 7000,
    delay: Math.random() * 9000,
    drift: 6 + Math.random() * 14,
  }));
}

/**
 * Gentle falling snow over the Home photo (the Christmas themes, owner-approved 11 Dec 2026).
 * Decorative only: it never takes touches, screen readers skip it, and it is not drawn at all
 * when the member turns it off (Profile → Appearance) or has Reduce Motion on.
 */
export function SnowOverlay() {
  const enabled = useSnowEnabled();
  const reduceMotion = useReducedMotion();
  // Random positions are made once, when the photo first appears.
  const [flakes] = useState(makeFlakes);

  if (!enabled || reduceMotion) return null;

  return (
    <View
      style={[StyleSheet.absoluteFill, styles.layer]}
      pointerEvents="none"
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {flakes.map((flake, index) => (
        <Snowflake key={index} flake={flake} />
      ))}
    </View>
  );
}

function Snowflake({ flake }: { flake: Flake }) {
  const fall = useSharedValue(0);
  const sway = useSharedValue(0);

  useEffect(() => {
    fall.value = withDelay(
      flake.delay,
      withRepeat(withTiming(1, { duration: flake.duration, easing: Easing.linear }), -1, false),
    );
    sway.value = withRepeat(
      withTiming(1, { duration: 2400 + flake.duration / 5, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [fall, sway, flake]);

  const animated = useAnimatedStyle(() => ({
    transform: [
      { translateY: -12 + fall.value * FALL_DISTANCE },
      { translateX: (sway.value - 0.5) * 2 * flake.drift },
    ],
  }));

  // On the pale Evergreen photo a pure-white flake disappears, so it gets a faint cool outline.
  const outline = getPalette().isDark ? null : styles.outlined;

  return (
    <Animated.View
      style={[
        styles.flake,
        outline,
        {
          left: `${flake.left}%`,
          width: flake.size,
          height: flake.size,
          borderRadius: flake.size / 2,
          opacity: flake.opacity,
        },
        animated,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  layer: { overflow: 'hidden' },
  flake: {
    position: 'absolute',
    top: 0,
    backgroundColor: '#FFFFFF',
  },
  outlined: {
    borderWidth: 0.6,
    borderColor: 'rgba(110, 128, 148, 0.45)',
  },
});
