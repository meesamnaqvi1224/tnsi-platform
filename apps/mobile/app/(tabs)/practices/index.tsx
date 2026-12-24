import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ScreenContainer, ErrorNotice, PrimaryButton, ThemedText } from '@/components';
import { PageTitle } from '@/components/PageTitle';
import { SectionHeading } from '@/components/SectionHeading';
import { home } from '@/components/home/homeTheme';
import { PracticeCard } from '@/components/practices/PracticeCard';
import { PracticeFilterBar } from '@/components/practices/PracticeFilterBar';
import { PracticeSearchField } from '@/components/practices/PracticeSearchField';
import { PracticesSkeleton } from '@/components/practices/PracticesSkeleton';
import {
  LibrarySectionTiles,
  librarySectionHref,
} from '@/components/practices/LibrarySectionTiles';
import {
  LIBRARY_SECTIONS,
  LIBRARY_SECTION_TITLES,
  isLibrarySection,
  type LibrarySection,
} from '@tnsi/core';
import { usePractices } from '@/hooks/usePractices';
import {
  NO_FILTERS,
  filterPractices,
  isSearching,
  resultSummary,
  type LibraryFilters,
} from '@/lib/practice-library';
import { spacing, linkHitSlop, createStyles } from '@/theme';

const SECTION_OPTIONS = LIBRARY_SECTIONS.map((key) => ({
  key,
  label: LIBRARY_SECTION_TITLES[key],
}));

/**
 * The Practices page, organised under Caroline's six titles (her corrections of 23 Dec 2026):
 *
 * - The six titles, each opening its own list: PowerDrops, Somatic Tools, Reflection Tools,
 *   Self-Talk Scripts, Guided Meditations, Rituals/Practices.
 * - Practice library: GET /api/v1/practices. "All" is the library as a whole (capped at 50, as the
 *   app is guided by the check-in); choosing a title fetches everything under it.
 *
 * Search runs over what is already loaded; nothing extra is fetched. See src/lib/practice-library.ts.
 */
export default function PracticesScreen() {
  const router = useRouter();
  const [section, setSection] = useState<LibrarySection | null>(null);
  const { state, reload, refresh } = usePractices(section);
  const [filters, setFilters] = useState<LibraryFilters>(NO_FILTERS);

  // Coming back to this tab (after practising or saving) shows what the server says now, so the
  // progress and saved state on the cards stay true. The first focus is skipped: the hook already
  // fetches on mount. The API client changes identity every render (see useApiClient), so the
  // refresh lives in a ref and the focus callback stays stable.
  const refreshLibrary = useRef(() => {});
  useEffect(() => {
    refreshLibrary.current = refresh;
  });
  const firstFocus = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      refreshLibrary.current();
    }, []),
  );

  const practices = useMemo(() => (state.status === 'success' ? state.practices : []), [state]);
  const results = useMemo(() => filterPractices(practices, filters), [practices, filters]);

  // A card is rebuilt when a filter hides it and shows it again, so a save made on it is kept here
  // until fresh data from the server (which already includes it) replaces the list. The kept
  // values are tied to the list they were made against, so a newer list discards them.
  const [mine, setMine] = useState<{ list: typeof practices; saved: Record<string, boolean> }>({
    list: practices,
    saved: {},
  });
  const savedByMe = mine.list === practices ? mine.saved : {};

  const searching = isSearching(filters);
  const narrowed = section !== null;
  const query = filters.query.trim();
  const sectionTitle = section ? LIBRARY_SECTION_TITLES[section] : null;

  return (
    <ScreenContainer scroll underHeader inTabs keyboardPersistTaps background={home.page}>
      <PageTitle title="Practices" subtitle="A library to support your nervous system." />

      <View style={styles.linkRow}>
        <Pressable
          onPress={() => router.push('/practices/saved')}
          accessibilityRole="link"
          hitSlop={linkHitSlop}
          accessibilityLabel="View Saved Practices"
        >
          <ThemedText variant="label" color={home.bronze}>
            Saved →
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={() => router.push('/practices/journey')}
          accessibilityRole="link"
          hitSlop={linkHitSlop}
          accessibilityLabel="View My Journey"
        >
          <ThemedText variant="label" color={home.bronze}>
            My Journey →
          </ThemedText>
        </Pressable>
        <Pressable
          onPress={() => router.push('/practices/history')}
          accessibilityRole="link"
          hitSlop={linkHitSlop}
          accessibilityLabel="View Practice History"
        >
          <ThemedText variant="label" color={home.bronze}>
            Practice History →
          </ThemedText>
        </Pressable>
      </View>

      {searching ? null : <LibrarySectionTiles />}

      <PracticeSearchField
        value={filters.query}
        onChangeText={(text) => setFilters((current) => ({ ...current, query: text }))}
      />

      <SectionHeading>Practice library</SectionHeading>

      <PracticeFilterBar
        label="Show"
        options={SECTION_OPTIONS}
        selected={section}
        onSelect={(key) => setSection(isLibrarySection(key) ? key : null)}
      />

      {state.status === 'loading' && <PracticesSkeleton />}

      {state.status === 'error' && <ErrorNotice message={state.message} onRetry={reload} />}

      {state.status === 'success' && (
        <>
          {section === 'powerdrops' || section === 'somatic-tools' ? (
            <View style={styles.collectionLink}>
              <HintLink
                label={`All ${LIBRARY_SECTION_TITLES[section]} →`}
                onPress={() => router.push(librarySectionHref(section))}
              />
            </View>
          ) : null}

          {practices.length > 0 ? (
            <ThemedText
              variant="caption"
              color={home.ink}
              accessibilityLiveRegion="polite"
              style={styles.summary}
            >
              {resultSummary(results.length, practices.length)}
            </ThemedText>
          ) : null}

          {results.length === 0 ? (
            <View style={styles.empty}>
              <ThemedText variant="body" color={home.ink}>
                {practices.length === 0
                  ? section === 'self-talk-scripts'
                    ? 'Self-Talk Scripts are coming soon.'
                    : section === 'somatic-tools' || section === 'powerdrops'
                      ? `${sectionTitle} have their own page.`
                      : sectionTitle
                        ? `Nothing is listed under ${sectionTitle} yet.`
                        : 'No practices are available yet.'
                  : `No practices match “${query}”${narrowed ? ` in ${sectionTitle}` : ''}.`}
              </ThemedText>
              {practices.length > 0 ? (
                <PrimaryButton
                  label="Clear search"
                  variant="secondary"
                  onPress={() => setFilters(NO_FILTERS)}
                  style={styles.emptyButton}
                />
              ) : null}
            </View>
          ) : (
            results.map((practice) => (
              // Keyed by its saved state too, so a refresh that changes it elsewhere (for example
              // un-saving in My Learning) rebuilds the card and its Save control stays true.
              <PracticeCard
                key={`${practice.id}:${practice.saved ? 1 : 0}`}
                practice={{ ...practice, saved: savedByMe[practice.id] ?? practice.saved }}
                onSavedChange={(saved) =>
                  setMine({ list: practices, saved: { ...savedByMe, [practice.id]: saved } })
                }
              />
            ))
          )}
        </>
      )}

      {searching ? (
        <View style={styles.collectionsHint}>
          <ThemedText variant="caption" color={home.ink}>
            Looking for a PowerDrop or a Somatic Tool? They have their own pages.
          </ThemedText>
          <View style={styles.hintLinks}>
            <HintLink label="PowerDrops →" onPress={() => router.push('/practices/powerdrops')} />
            <HintLink
              label="Somatic Tools →"
              onPress={() => router.push('/practices/somatic-cards')}
            />
          </View>
        </View>
      ) : null}
    </ScreenContainer>
  );
}

function HintLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={label.replace(' →', '')}
      style={styles.hintLink}
    >
      <ThemedText variant="label" color={home.bronze}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = createStyles(() => ({
  linkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  summary: {
    marginBottom: spacing.md,
  },
  empty: {
    marginBottom: spacing.lg,
  },
  emptyButton: {
    marginTop: spacing.md,
  },
  collectionLink: {
    marginBottom: spacing.sm,
  },
  collectionsHint: {
    marginTop: spacing.lg,
    marginBottom: spacing.lg,
  },
  hintLinks: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  hintLink: {
    minHeight: 48,
    justifyContent: 'center',
  },
}));
