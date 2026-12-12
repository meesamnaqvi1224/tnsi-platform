import { Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Card } from '@/components/Card';
import { ThemedText } from '@/components/ThemedText';
import { SomaticImageBlock } from './SomaticImageBlock';
import { spacing, createStyles } from '@/theme';
import type { SomaticCardSummary } from '@/api/types';
import { home, homeCardStyle } from '@/components/home/homeTheme';

interface SomaticCardListItemProps {
  card: SomaticCardSummary;
}

/**
 * One Card entry inside a Series detail's card list - number, title,
 * artwork thumbnail, and "Members" when the server says this member cannot
 * open it (still tappable: the Card screen explains). No completion/progress
 * indicator and no "next card" framing: every Card is an equal entry point, the
 * Core Series is editorially ordered but progression is never mandatory
 * (per this milestone's explicit instruction).
 */
export function SomaticCardListItem({ card }: SomaticCardListItemProps) {
  const router = useRouter();
  const title = card.title.trim();
  const locked = card.locked === true;

  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: '/practices/somatic-cards/card/[cardSlug]',
          params: { cardSlug: card.slug },
        })
      }
      accessibilityRole="button"
      accessibilityLabel={`Card ${card.cardNumber}, ${title}${locked ? ', members only' : ''}`}
      style={({ pressed }) => pressed && styles.pressed}
    >
      <Card style={{ ...styles.card, ...homeCardStyle }}>
        <SomaticImageBlock
          image={card.cardArtwork}
          fallbackLabel={title}
          aspectRatio={9 / 16}
          style={styles.artwork}
        />
        <ThemedText variant="label" color={home.bronze} style={styles.eyebrow}>
          {locked ? `CARD ${card.cardNumber} · MEMBERS` : `CARD ${card.cardNumber}`}
        </ThemedText>
        <ThemedText variant="heading" color={home.navy} style={styles.title}>
          {title}
        </ThemedText>
      </Card>
    </Pressable>
  );
}

const styles = createStyles(() => ({
  pressed: {
    opacity: 0.85,
  },
  card: {
    marginBottom: spacing.lg,
  },
  artwork: {
    marginBottom: spacing.md,
  },
  eyebrow: {
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  title: {
    marginBottom: 0,
  },
}));
