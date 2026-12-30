import { ScreenContainer, ErrorNotice, ThemedText } from '@/components';
import { PageTitle } from '@/components/PageTitle';
import { SomaticSeriesCard } from '@/components/somatic-cards/SomaticSeriesCard';
import { SomaticCardsSkeleton } from '@/components/somatic-cards/SomaticCardsSkeleton';
import { useSomaticSeriesList } from '@/hooks/useSomaticSeriesList';
import { home } from '@/components/home/homeTheme';

/**
 * Somatic Card Series library - the native mobile counterpart to
 * `/dashboard/somatic-cards` on web. Fetches
 * GET /api/v1/somatic-cards/series once; renders exactly what the API
 * returns, in the API's own `sortOrder` - no client-side re-sorting.
 */
export default function SomaticCardsScreen() {
  const { state, reload } = useSomaticSeriesList();

  return (
    <ScreenContainer scroll underHeader inTabs background={home.ground}>
      <PageTitle
        title="Somatic Tools"
        subtitle="A library of somatic practice cards from The Nervous System Institute."
      />

      {state.status === 'loading' && <SomaticCardsSkeleton />}

      {state.status === 'error' && <ErrorNotice message={state.message} onRetry={reload} />}

      {state.status === 'success' &&
        (state.series.length === 0 ? (
          <ThemedText variant="body" color={home.ink}>
            There are currently no published Somatic Card series available.
          </ThemedText>
        ) : (
          state.series.map((series) => <SomaticSeriesCard key={series.id} series={series} />)
        ))}
    </ScreenContainer>
  );
}
