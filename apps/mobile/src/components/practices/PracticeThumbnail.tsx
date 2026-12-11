import { useState } from 'react';
import {
  Image,
  View,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ThemedText } from '@/components/ThemedText';
import { capitalize } from '@/lib/format';
import { LabyrinthThumb } from '@/components/return-path/LabyrinthThumb';
import { colors, radius, createStyles } from '@/theme';
import type { PracticeContentType } from '@/api/types';

interface PracticeThumbnailProps {
  thumbnailUrl: string | null;
  contentType: PracticeContentType;
  height?: number;
  /** The content-type word drawn on the image. Hide it on small thumbnails, where it cannot fit and wraps. */
  showLabel?: boolean;
  /** Only layout-affecting properties (margin, etc.) are expected here - shared across the <Image>/<View> fallback. */
  style?: StyleProp<ViewStyle>;
}

/**
 * Generic (not practice-specific) stock photo per content type, shown only
 * when a practice has no real `thumbnailUrl` of its own. Explicitly approved
 * as a stand-in for visual polish - same reasoning as Home's hero photo in
 * WelcomeHeader.tsx - swap for real photography per practice as Caroline
 * supplies it. content-video.jpg is CC BY 2.0 "Woman working on laptop while
 * sitting on couch" by nenad53 (flickr.com/photos/202780880@N02/54582935863)
 * and needs attribution wherever image credits are shown; the rest are
 * Unsplash License (no attribution required).
 */
const CONTENT_TYPE_STOCK_IMAGES: Record<
  Exclude<PracticeContentType, 'interactive'>,
  ImageSourcePropType
> = {
  meditation: require('../../../assets/images/content-meditation.jpg'),
  movement: require('../../../assets/images/content-movement.jpg'),
  journal: require('../../../assets/images/content-journal.jpg'),
  breathwork: require('../../../assets/images/content-breathwork.jpg'),
  audio: require('../../../assets/images/content-audio.jpg'),
  video: require('../../../assets/images/content-video.jpg'),
};

/** The generic stock photo for a content type, or null for a type that has none (interactive). */
export function stockImageFor(contentType: PracticeContentType): ImageSourcePropType | null {
  return contentType === 'interactive' ? null : CONTENT_TYPE_STOCK_IMAGES[contentType];
}

/**
 * Real per-practice thumbnail when one exists; otherwise (or if it fails to
 * load) a generic stock photo for the content type, labeled so it's never
 * mistaken for that specific practice's own photography.
 */
export function PracticeThumbnail({
  thumbnailUrl,
  contentType,
  height = 160,
  showLabel = true,
  style,
}: PracticeThumbnailProps) {
  const [failed, setFailed] = useState(false);
  const showImage = thumbnailUrl && !failed;

  if (showImage) {
    return (
      <Image
        source={{ uri: thumbnailUrl }}
        style={[styles.image, { height }, style] as StyleProp<ImageStyle>}
        onError={() => setFailed(true)}
        accessibilityIgnoresInvertColors
      />
    );
  }

  // An interactive practice has no recording and no stock photo: show its own
  // labyrinth (drawn from the shared geometry) rather than an unrelated image.
  if (contentType === 'interactive') {
    return (
      <View style={[styles.interactiveSurface, { height }, style]}>
        <LabyrinthThumb level={2} size={Math.round(height * 0.78)} />
        {showLabel ? (
          <ThemedText variant="label" color={colors.charcoal} style={styles.interactiveLabel}>
            {capitalize(contentType)}
          </ThemedText>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.surface, { height }, style]}>
      <Image
        source={CONTENT_TYPE_STOCK_IMAGES[contentType]}
        style={styles.stockImage as StyleProp<ImageStyle>}
        accessibilityIgnoresInvertColors
        accessible={false}
      />
      <LinearGradient colors={['transparent', 'rgba(11,21,38,0.75)']} style={styles.gradient}>
        {showLabel ? (
          <ThemedText variant="label" color="#FFFFFF" style={styles.surfaceLabel}>
            {capitalize(contentType)}
          </ThemedText>
        ) : null}
      </LinearGradient>
    </View>
  );
}

const styles = createStyles(() => ({
  image: {
    width: '100%',
    borderRadius: radius.lg,
    backgroundColor: colors.creamMuted,
  },
  surface: {
    width: '100%',
    borderRadius: radius.lg,
    backgroundColor: colors.artwork,
    overflow: 'hidden',
  },
  interactiveSurface: {
    width: '100%',
    borderRadius: radius.lg,
    backgroundColor: colors.creamMuted,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  interactiveLabel: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  stockImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  gradient: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 12,
  },
  surfaceLabel: {
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
}));
