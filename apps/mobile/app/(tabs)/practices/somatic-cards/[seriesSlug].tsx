import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ScreenContainer, ErrorNotice, ThemedText } from '@/components';
import { PageTitle } from '@/components/PageTitle';
import { SomaticCardListItem } from '@/components/somatic-cards/SomaticCardListItem';
import { SomaticCardsSkeleton } from '@/components/somatic-cards/SomaticCardsSkeleton';
import { useSomaticSeriesDetail } from '@/hooks/useSomaticSeriesDetail';
import { spacing, createStyles } from '@/theme';
import { home } from '@/components/home/homeTheme';

/**
 * A single Somatic Series: metadata plus its ordered published Cards (as
 * summaries - full content lives on the Card reading screen). No
 * completion/progress/lock state, and no implied required order - the
 * Core Series is editorially ordered but progression is never mandatory
 * (per this milestone's explicit instruction).
 */
export default function SomaticSeriesDetailScreen() {
  const params = useLocalSearchParams<{ seriesSlug: string }>();
  const seriesSlug = Array.isArray(params.seriesSlug) ? params.seriesSlug[0] : params.seriesSlug;
  const { state, reload } = useSomaticSeriesDetail(seriesSlug ?? '');

  if (state.status === 'loading') {
    return (
      <ScreenContainer scroll underHeader inTabs background={home.ground}>
        <SomaticCardsSkeleton />
      </ScreenContainer>
    );
  }

  if (state.status === 'not-found') {
    return (
      <ScreenContainer underHeader inTabs background={home.ground}>
        <ThemedText variant="heading">This series isn&apos;t available.</ThemedText>
        <ThemedText variant="body" color={home.ink} style={styles.notFoundBody}>
          It may have been removed or is no longer published.
        </ThemedText>
      </ScreenContainer>
    );
  }

  if (state.status === 'error') {
    return (
      <ScreenContainer underHeader inTabs background={home.ground}>
        <ErrorNotice message={state.message} onRetry={reload} />
      </ScreenContainer>
    );
  }

  const { series } = state;

  return (
    <ScreenContainer scroll underHeader inTabs background={home.ground}>
      <PageTitle
        eyebrow={`Series ${series.seriesNumber}`}
        title={series.title}
        subtitle={series.description ?? undefined}
      />

      {series.coreQuestion ? (
        <ThemedText variant="body" color={home.navy} style={styles.coreQuestion}>
          {series.coreQuestion}
        </ThemedText>
      ) : null}

      {series.cards.length === 0 ? (
        <View style={styles.emptyNotice}>
          <ThemedText variant="body" color={home.ink}>
            This series doesn&apos;t have any cards available yet.
          </ThemedText>
        </View>
      ) : (
        series.cards.map((card) => <SomaticCardListItem key={card.id} card={card} />)
      )}
    </ScreenContainer>
  );
}

const styles = createStyles(() => ({
  notFoundBody: {
    marginTop: spacing.sm,
  },
  coreQuestion: {
    fontStyle: 'italic',
    marginBottom: spacing.lg,
  },
  emptyNotice: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: home.border,
    borderRadius: 8,
    padding: spacing.lg,
  },
}));
