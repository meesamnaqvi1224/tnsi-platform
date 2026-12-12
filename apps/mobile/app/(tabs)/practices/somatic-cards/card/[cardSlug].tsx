import type { PropsWithChildren } from 'react';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ScreenContainer, ErrorNotice, PrimaryButton, ThemedText } from '@/components';
import { useApiClient } from '@/hooks/useApiClient';
import { SomaticImageBlock } from '@/components/somatic-cards/SomaticImageBlock';
import { SomaticCardsSkeleton } from '@/components/somatic-cards/SomaticCardsSkeleton';
import { PracticeStepsList } from '@/components/somatic-cards/PracticeStepsList';
import { WhatToNoticeList } from '@/components/somatic-cards/WhatToNoticeList';
import { SupportingImagesGallery } from '@/components/somatic-cards/SupportingImagesGallery';
import { DemonstrationSequenceGallery } from '@/components/somatic-cards/DemonstrationSequenceGallery';
import { useSomaticCardDetail } from '@/hooks/useSomaticCardDetail';
import { MembershipLockedNotice } from '@/components/membership/MembershipLockedNotice';
import { spacing, createStyles } from '@/theme';
import type { SomaticCardDetail } from '@/api/types';
import { home } from '@/components/home/homeTheme';

function Section({ heading, children }: PropsWithChildren<{ heading: string }>) {
  return (
    <View style={styles.section}>
      <ThemedText variant="label" color={home.bronze} style={styles.sectionHeading}>
        {heading.toUpperCase()}
      </ThemedText>
      {children}
    </View>
  );
}

/**
 * The native Somatic Card reading experience. Field order follows the
 * milestone's required editorial hierarchy exactly: Series context, Card
 * number, Card title, Invitation, Purpose, Description, Orientation,
 * Practice (steps + demonstration sequence), What to Notice, Supporting
 * Images, Gentle Note, Anchor. Every section renders only when its
 * content exists - nothing fabricated, nothing shown as an empty shell.
 * Wording is rendered exactly as the API returns it.
 *
 * The finished 9:16 artwork is prominent near the top, but it is never
 * the sole representation of the Card - every structured field below it
 * is real, independently readable native text.
 */
export default function SomaticCardDetailScreen() {
  const params = useLocalSearchParams<{ cardSlug: string }>();
  const cardSlug = Array.isArray(params.cardSlug) ? params.cardSlug[0] : params.cardSlug;
  // The route is reused when the member moves from one card to another. Keying by the card starts
  // each card fresh, so nothing from the previous one (a failed save, its done count) carries over.
  return <CardScreen key={cardSlug ?? ''} cardSlug={cardSlug} />;
}

function CardScreen({ cardSlug }: { cardSlug: string | undefined }) {
  const { state, reload } = useSomaticCardDetail(cardSlug ?? '');
  const router = useRouter();
  const api = useApiClient();
  // How many times the member has marked this card done; null until known.
  const [doneCount, setDoneCount] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    if (!cardSlug) return;
    let cancelled = false;
    api
      .get<{ completionCount: number }>(`/api/v1/somatic-cards/${cardSlug}/complete`)
      .then((result) => {
        if (!cancelled) setDoneCount(result.completionCount);
      })
      .catch(() => {
        // Best-effort: without it the button simply reads "I've done this".
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch once per card: `api`'s identity can change every render (see useApiClient.ts).
  }, [cardSlug]);

  const markDone = useCallback(async () => {
    if (!cardSlug || saving) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      const result = await api.post<{ completionCount: number }>(
        `/api/v1/somatic-cards/${cardSlug}/complete`,
      );
      setDoneCount(result.completionCount);
    } catch {
      setSaveFailed(true);
    } finally {
      setSaving(false);
    }
  }, [api, cardSlug, saving]);

  if (state.status === 'loading') {
    return (
      <ScreenContainer scroll underHeader inTabs background={home.page}>
        <SomaticCardsSkeleton />
      </ScreenContainer>
    );
  }

  if (state.status === 'not-found') {
    return (
      <ScreenContainer underHeader inTabs background={home.page}>
        <ThemedText variant="heading">This card isn&apos;t available.</ThemedText>
        <ThemedText variant="body" color={home.ink} style={styles.notFoundBody}>
          It may have been removed or is no longer published.
        </ThemedText>
      </ScreenContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <ScreenContainer underHeader inTabs background={home.page}>
        <ErrorNotice message={state.message} onRetry={reload} />
      </ScreenContainer>
    );
  }

  const { card } = state;
  const title = card.title.trim();
  // Decided by the server, which has also withheld the practice itself for a locked Card.
  const locked = card.locked === true;

  return (
    <ScreenContainer scroll underHeader inTabs background={home.page}>
      <Pressable
        onPress={() =>
          router.push({
            pathname: '/practices/somatic-cards/[seriesSlug]',
            params: { seriesSlug: card.series.slug },
          })
        }
        accessibilityRole="link"
        accessibilityLabel={`Back to ${card.series.title}`}
        style={styles.seriesLink}
      >
        <ThemedText variant="label" color={home.bronze}>
          ← {card.series.title}
        </ThemedText>
      </Pressable>

      <ThemedText variant="label" color={home.bronze} style={styles.cardNumber}>
        {locked ? `CARD ${card.cardNumber} · MEMBERS` : `CARD ${card.cardNumber}`}
      </ThemedText>
      <ThemedText variant="display" style={styles.title}>
        {title}
      </ThemedText>

      {card.cardArtwork ? (
        <SomaticImageBlock
          image={card.cardArtwork}
          fallbackLabel={title}
          aspectRatio={9 / 16}
          style={styles.artwork}
        />
      ) : null}

      {card.heroImage ? (
        <SomaticImageBlock
          image={card.heroImage}
          fallbackLabel={title}
          aspectRatio={16 / 9}
          style={styles.heroImage}
        />
      ) : null}

      {card.invitation ? (
        <Section heading="Invitation">
          <ThemedText variant="body">{card.invitation}</ThemedText>
        </Section>
      ) : null}

      {card.purpose ? (
        <Section heading="Purpose">
          <ThemedText variant="body">{card.purpose}</ThemedText>
        </Section>
      ) : null}

      {locked ? (
        <MembershipLockedNotice message="This card is part of the full Regulation Suite™ library, available with a membership." />
      ) : null}

      {card.description ? (
        <Section heading="Description">
          <ThemedText variant="body" color={home.ink}>
            {card.description}
          </ThemedText>
        </Section>
      ) : null}

      {card.orientation ? (
        <Section heading="Orientation">
          <ThemedText variant="caption" color={home.ink}>
            {card.orientation}
          </ThemedText>
        </Section>
      ) : null}

      {hasPracticeContent(card) ? (
        <Section heading="Practice">
          <PracticeStepsList steps={card.practiceSteps} />
          <DemonstrationSequenceGallery frames={card.demonstrationSequence} cardTitle={title} />
        </Section>
      ) : null}

      {card.whatToNotice.length > 0 ? (
        <Section heading="What to Notice">
          <WhatToNoticeList items={card.whatToNotice} />
        </Section>
      ) : null}

      {card.supportingImages.length > 0 ? (
        <Section heading="Supporting Images">
          <SupportingImagesGallery images={card.supportingImages} cardTitle={title} />
        </Section>
      ) : null}

      {card.gentleNote ? (
        <Section heading="Gentle Note">
          <ThemedText variant="body" style={styles.italic}>
            {card.gentleNote}
          </ThemedText>
        </Section>
      ) : null}

      {card.anchor ? (
        <Section heading="Anchor">
          <ThemedText variant="body" style={styles.anchor}>
            {card.anchor}
          </ThemedText>
        </Section>
      ) : null}

      {locked ? null : (
        <View style={styles.doneArea}>
          {doneCount !== null && doneCount > 0 ? (
            <ThemedText variant="body" color={home.bronze} style={styles.doneNote}>
              {doneCount === 1
                ? 'You have done this card.'
                : `You have done this card ${doneCount} times.`}
            </ThemedText>
          ) : null}
          {saveFailed ? (
            <ThemedText variant="body" style={styles.doneNote}>
              We could not save that just now. Please try again.
            </ThemedText>
          ) : null}
          <PrimaryButton
            label={doneCount ? 'I’ve done this again' : 'I’ve done this'}
            variant={doneCount ? 'secondary' : 'primary'}
            onPress={markDone}
            loading={saving}
          />
        </View>
      )}
    </ScreenContainer>
  );
}

function hasPracticeContent(card: SomaticCardDetail): boolean {
  return card.practiceSteps.length > 0 || card.demonstrationSequence.length > 0;
}

const styles = createStyles(() => ({
  notFoundBody: {
    marginTop: spacing.sm,
  },
  seriesLink: {
    marginBottom: spacing.lg,
  },
  cardNumber: {
    textTransform: 'uppercase',
    marginBottom: spacing.xs,
  },
  title: {
    marginBottom: spacing.lg,
  },
  artwork: {
    maxWidth: 320,
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  heroImage: {
    marginBottom: spacing.lg,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeading: {
    marginBottom: spacing.sm,
  },
  italic: {
    fontStyle: 'italic',
  },
  anchor: {
    fontWeight: '600',
  },
  doneArea: {
    marginBottom: spacing.xl,
  },
  doneNote: {
    marginBottom: spacing.sm,
  },
}));
