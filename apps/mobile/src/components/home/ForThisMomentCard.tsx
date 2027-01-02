import { Image, Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Icon } from '@/components/Icon';
import { ThemedText } from '@/components/ThemedText';
import { stockImageFor } from '@/components/practices/PracticeThumbnail';
import { formatDuration } from '@/lib/format';
import { categoryLabel } from '@/lib/practice-library';
import { fontFamily, spacing, createStyles, radius } from '@/theme';
import { home, homeCardStyle } from './homeTheme';
import type { Practice } from '@/api/types';

const CARD_IMAGE_HEIGHT = 150;

const momentImage = require('../../../assets/images/practice-moment.jpg');

interface ForThisMomentCardProps {
  practice: Practice | null;
  /** Whether today's check-in has already been recorded - lets the empty
   * state below tell the two honest reasons apart (no check-in yet, vs.
   * checked in but nothing tagged for that category yet) instead of one
   * generic message for both. */
  hasCheckedInToday: boolean;
}

/**
 * Home's presentation of `todayPractice` from GET /api/v1/today - a deterministic content-routing pick
 * from the member's latest capacity check-in (see apps/web/src/lib/practices.ts's
 * getRecommendedPractice), not a display-order pick. This component has no recommendation logic: it
 * renders what the backend decided, or an empty state when that is `null`. The card is one
 * horizontal piece: the practice's own thumbnail (or an existing approved image) on the left, its
 * category, title, description and length on the right. The whole card opens
 * the practice; a practice the member's plan does not include is marked "Members" and the practice
 * screen explains it, exactly as before.
 */
export function ForThisMomentCard({ practice, hasCheckedInToday }: ForThisMomentCardProps) {
  const router = useRouter();

  const header = (
    <View style={styles.headerRow}>
      <ThemedText variant="display" color={home.navy} style={styles.sectionTitle}>
        Your practice for today
      </ThemedText>
    </View>
  );

  if (!practice) {
    return (
      <View style={styles.section}>
        {header}
        <View style={styles.card}>
          <View style={styles.imageWrap}>
            <Image source={momentImage} style={styles.image} accessibilityIgnoresInvertColors />
          </View>
          <View style={styles.body}>
            <ThemedText variant="heading" color={home.navy} style={styles.title}>
              {hasCheckedInToday ? 'Nothing matched today' : 'Check in first'}
            </ThemedText>
            <ThemedText variant="caption" color={home.ink} style={styles.description}>
              {hasCheckedInToday
                ? 'No practice is available today.'
                : "Complete today's check-in to see a practice for this moment."}
            </ThemedText>
          </View>
        </View>
      </View>
    );
  }

  const open = () => router.push({ pathname: '/practices/[id]', params: { id: practice.id } });
  const category = practice.category?.trim() ? categoryLabel(practice.category) : null;
  const locked = practice.locked === true;
  const duration = practice.durationSeconds ? formatDuration(practice.durationSeconds) : null;
  const eyebrow = [category, locked ? 'Members' : null].filter(Boolean).join(' · ');

  return (
    <View style={styles.section}>
      {header}
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${practice.title.trim()}${duration ? `, ${duration}` : ''}${locked ? ', members only' : ''}. Recommended for you. Opens the practice.`}
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      >
        <View style={styles.imageWrap}>
          <Image
            source={
              practice.thumbnailUrl
                ? { uri: practice.thumbnailUrl }
                : (stockImageFor(practice.contentType) ?? momentImage)
            }
            style={styles.image}
            resizeMode="cover"
            accessibilityIgnoresInvertColors
          />
        </View>
        <View style={styles.body}>
          <ThemedText variant="label" color={home.bronzeText} style={styles.eyebrow}>
            Recommended for you{eyebrow ? ` · ${eyebrow}` : ''}
          </ThemedText>
          <ThemedText variant="heading" color={home.navy} style={styles.title} numberOfLines={2}>
            {practice.title.trim()}
          </ThemedText>
          {practice.description ? (
            <ThemedText
              variant="caption"
              color={home.ink}
              style={styles.description}
              numberOfLines={2}
            >
              {practice.description}
            </ThemedText>
          ) : null}
          {duration ? (
            <View style={styles.duration}>
              <Icon name="clock" size={13} color={home.ink} />
              <ThemedText variant="caption" color={home.ink}>
                {duration}
              </ThemedText>
            </View>
          ) : null}
        </View>
      </Pressable>
    </View>
  );
}

const styles = createStyles(() => ({
  section: {
    marginBottom: spacing.xl,
  },
  // A plain block, not a row: as a row child the title was sized to its own measured width, and on
  // Android that width could come out a hair short so "today" wrapped onto a clipped second line.
  headerRow: {
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontFamily: fontFamily.serif,
  },
  card: {
    flexDirection: 'row',
    ...homeCardStyle,
    backgroundColor: home.page,
  },
  pressed: {
    opacity: 0.9,
  },
  // The words decide the card's height and the photo only fills it. It must stay absolutely
  // positioned: as a normal child with a height of 100% it stretched the card far past the screen on
  // Android and pushed the words out of sight. The wrap carries the card's left corners, because
  // clipping the card would cut off its shadow.
  image: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  imageWrap: {
    width: 128,
    minHeight: CARD_IMAGE_HEIGHT,
    overflow: 'hidden',
    borderTopLeftRadius: radius.xl,
    borderBottomLeftRadius: radius.xl,
  },
  body: {
    flex: 1,
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  eyebrow: {
    fontSize: 12,
    marginBottom: 4,
  },
  title: {
    fontSize: 19,
    lineHeight: 24,
    marginBottom: 4,
  },
  description: {
    marginBottom: spacing.sm,
  },
  duration: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
}));
