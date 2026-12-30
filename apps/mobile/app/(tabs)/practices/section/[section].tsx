import { useCallback, useEffect, useRef } from 'react';
import { View } from 'react-native';
import { Redirect, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { isLibrarySection, LIBRARY_SECTION_TITLES, type LibrarySection } from '@tnsi/core';
import { ScreenContainer, ErrorNotice, ThemedText } from '@/components';
import { PageTitle } from '@/components/PageTitle';
import { home } from '@/components/home/homeTheme';
import { PracticeCard } from '@/components/practices/PracticeCard';
import { PracticesSkeleton } from '@/components/practices/PracticesSkeleton';
import { usePractices } from '@/hooks/usePractices';
import { countLabel } from '@/lib/practice-library';
import { spacing, createStyles } from '@/theme';

/**
 * Everything under one of Caroline's titles that is made of practices: Reflection Tools, Guided
 * Meditations, Rituals/Practices and Self-Talk Scripts. (PowerDrops and Somatic Tools have their own
 * screens.) Listed in full, not capped like the library as a whole.
 */
export default function LibrarySectionScreen() {
  const params = useLocalSearchParams<{ section?: string }>();
  if (!isLibrarySection(params.section)) return <Redirect href="/practices" />;
  return <SectionList section={params.section} />;
}

function SectionList({ section }: { section: LibrarySection }) {
  const { state, reload, refresh } = usePractices(section);
  const title = LIBRARY_SECTION_TITLES[section];

  // Coming back here after practising shows fresh progress and saved state (the first focus is
  // the mount, which already fetches). Same pattern as the Practices tab.
  const refreshList = useRef(() => {});
  useEffect(() => {
    refreshList.current = refresh;
  });
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      refreshList.current();
    }, []),
  );

  return (
    <ScreenContainer scroll underHeader inTabs background={home.ground}>
      <PageTitle title={title} />

      {state.status === 'loading' && <PracticesSkeleton />}

      {state.status === 'error' && <ErrorNotice message={state.message} onRetry={reload} />}

      {state.status === 'success' &&
        (state.practices.length === 0 ? (
          <ThemedText variant="body" color={home.ink}>
            {section === 'self-talk-scripts'
              ? 'Self-Talk Scripts are coming soon.'
              : `Nothing is listed under ${title} yet.`}
          </ThemedText>
        ) : (
          <>
            <ThemedText variant="caption" color={home.ink} style={styles.summary}>
              {countLabel(state.practices.length)}
            </ThemedText>
            <View>
              {state.practices.map((practice) => (
                <PracticeCard
                  key={`${practice.id}:${practice.saved ? 1 : 0}`}
                  practice={practice}
                />
              ))}
            </View>
          </>
        ))}
    </ScreenContainer>
  );
}

const styles = createStyles(() => ({
  summary: {
    marginBottom: spacing.md,
  },
}));
