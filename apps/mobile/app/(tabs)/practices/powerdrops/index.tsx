import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { ScreenContainer, ErrorNotice, ThemedText } from '@/components';
import { PageTitle } from '@/components/PageTitle';
import { SectionHeading } from '@/components/SectionHeading';
import { PowerDropCard } from '@/components/powerdrops/PowerDropCard';
import { PowerDropCategoryBar } from '@/components/powerdrops/PowerDropCategoryBar';
import { PowerDropsSkeleton } from '@/components/powerdrops/PowerDropsSkeleton';
import { usePowerDrops } from '@/hooks/usePowerDrops';
import { usePractices } from '@/hooks/usePractices';
import { PracticeCard } from '@/components/practices/PracticeCard';
import { spacing, createStyles } from '@/theme';
import { home } from '@/components/home/homeTheme';

/**
 * The PowerDrops library: small interventions for the moment you're in -
 * not the Practices library (a set of things to learn and practise over
 * time). Fetches GET /api/v1/powerdrops once; category filtering happens
 * client-side against the already-fetched list, same as
 * PracticeFilterBar/usePractices. `category` can arrive pre-selected via
 * a route param (Home's QuickPracticeRow tiles); the category bar still
 * lets the user change or clear it from there like any other selection.
 */
export default function PowerDropsLibraryScreen() {
  const { state, reload } = usePowerDrops();
  // Practices Caroline lists under PowerDrops too (set per practice in the CMS). Shown after the
  // PowerDrops themselves; nothing is shown while they load or if they fail, as the page's own
  // content does not depend on them.
  const { state: practicesState } = usePractices('powerdrops');
  const sectionPractices = practicesState.status === 'success' ? practicesState.practices : [];
  const params = useLocalSearchParams<{ category?: string }>();
  const [category, setCategory] = useState<string | null>(params.category ?? null);

  const powerDrops = useMemo(() => (state.status === 'success' ? state.powerDrops : []), [state]);

  const featured = useMemo(() => powerDrops.find((p) => p.featured) ?? null, [powerDrops]);

  const availableCategories = useMemo(() => {
    const seen = new Set<string>();
    for (const p of powerDrops) if (p.category) seen.add(p.category);
    return Array.from(seen);
  }, [powerDrops]);

  const browsable = featured ? powerDrops.filter((p) => p.id !== featured.id) : powerDrops;
  const filtered = category ? browsable.filter((p) => p.category === category) : browsable;

  return (
    <ScreenContainer scroll underHeader inTabs background={home.page}>
      <PageTitle title="PowerDrops" subtitle="Small practices for real moments." />

      {state.status === 'loading' && <PowerDropsSkeleton />}

      {state.status === 'error' && <ErrorNotice message={state.message} onRetry={reload} />}

      {state.status === 'success' && (
        <>
          {featured ? (
            <View style={styles.section}>
              <SectionHeading>Featured</SectionHeading>
              <PowerDropCard powerDrop={featured} />
            </View>
          ) : null}

          {availableCategories.length > 1 ? (
            <View style={styles.section}>
              <SectionHeading>Browse by category</SectionHeading>
              <PowerDropCategoryBar
                availableCategories={availableCategories}
                selected={category}
                onSelect={setCategory}
              />
            </View>
          ) : null}

          <SectionHeading>All PowerDrops</SectionHeading>
          {filtered.length === 0 ? (
            <ThemedText variant="body" color={home.ink}>
              {powerDrops.length === 0
                ? 'No PowerDrops are available yet.'
                : 'No PowerDrops match this category.'}
            </ThemedText>
          ) : (
            filtered.map((powerDrop) => <PowerDropCard key={powerDrop.id} powerDrop={powerDrop} />)
          )}
        </>
      )}

      {sectionPractices.length > 0 ? (
        <View style={styles.practices}>
          <SectionHeading>More practices</SectionHeading>
          {sectionPractices.map((practice) => (
            <PracticeCard key={`${practice.id}:${practice.saved ? 1 : 0}`} practice={practice} />
          ))}
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = createStyles(() => ({
  eyebrow: {
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  heading: {
    marginBottom: spacing.xl,
  },
  section: {
    marginBottom: spacing.xl,
  },
  practices: {
    marginTop: spacing.xl,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
}));
