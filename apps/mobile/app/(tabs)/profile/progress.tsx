import { useMemo } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ScreenContainer, ErrorNotice, ThemedText, PrimaryButton } from '@/components';
import { CheckInEntry } from '@/components/progress/CheckInEntry';
import { useCheckInHistory } from '@/hooks/useCheckInHistory';
import { usePractices } from '@/hooks/usePractices';
import { PageTitle } from '@/components/PageTitle';
import { home } from '@/components/home/homeTheme';
import { REFLECTION_STATES } from '@/lib/reflections-copy';
import { useFeatures } from '@/hooks/useFeatures';
import { radius, spacing, createStyles } from '@/theme';

/**
 * Progress: a chronological record of two genuinely separate activity
 * streams - check-ins and practice activity - never combined into one
 * metric, score, or trend. Check-in history and practice summary are two
 * independent data sources (separate hooks, separate loading/error states)
 * so a failure in one never hides the other. No Capacity Assessment section:
 * `assessment_submissions` rows carry no `userId` today (see the Phase 9.1
 * audit), so there is no reliable way to show "this user's" assessment
 * history without inventing an account-linking mechanism this phase
 * explicitly does not build.
 */
export default function ProgressScreen() {
  const router = useRouter();
  const features = useFeatures();
  const {
    state: checkInsState,
    reload: reloadCheckIns,
    loadMore: loadMoreCheckIns,
  } = useCheckInHistory();
  const { state: practicesState } = usePractices();

  return (
    <ScreenContainer scroll underHeader inTabs background={home.ground}>
      <PageTitle
        title="Progress"
        subtitle="A simple record of your check-ins and practice activity over time."
      />

      <CheckInsSection
        state={checkInsState}
        onRetry={reloadCheckIns}
        onLoadMore={loadMoreCheckIns}
      />
      <PracticeSummarySection
        state={practicesState}
        onViewMyLearning={() => router.push('/my-learning')}
      />
      {features.reflections ? (
        <ReflectionsSection
          onOpen={() =>
            router.push({ pathname: '/profile/reflections', params: { from: 'progress' } })
          }
        />
      ) : null}
    </ScreenContainer>
  );
}

function CheckInsSection({
  state,
  onRetry,
  onLoadMore,
}: {
  state: ReturnType<typeof useCheckInHistory>['state'];
  onRetry: () => void;
  onLoadMore: () => void;
}) {
  return (
    <View style={styles.section}>
      <View accessibilityRole="header" accessible>
        <ThemedText variant="heading" color={home.navy} style={styles.sectionTitle}>
          Your Check-Ins
        </ThemedText>
      </View>

      {state.status === 'loading' && <ProgressSkeleton />}

      {state.status === 'error' && (
        // A failed check-in fetch never affects the Practice summary below -
        // it renders from its own independent hook regardless of this state.
        <ErrorNotice message={state.message} onRetry={onRetry} />
      )}

      {state.status === 'success' && state.checkIns.length === 0 && (
        <View>
          <ThemedText variant="body" style={styles.emptyTitle}>
            No check-ins yet.
          </ThemedText>
          <ThemedText variant="body" color={home.ink}>
            Your daily check-ins will appear here as you use TNSI.
          </ThemedText>
        </View>
      )}

      {state.status === 'success' && state.checkIns.length > 0 && (
        <>
          {state.checkIns.map((checkIn) => (
            <CheckInEntry key={checkIn.id} checkIn={checkIn} />
          ))}

          {state.hasMore ? (
            <PrimaryButton
              label={state.loadingMore ? 'Loading…' : 'Load More'}
              variant="secondary"
              onPress={onLoadMore}
              loading={state.loadingMore}
              style={styles.loadMore}
            />
          ) : null}
        </>
      )}
    </View>
  );
}

function PracticeSummarySection({
  state,
  onViewMyLearning,
}: {
  state: ReturnType<typeof usePractices>['state'];
  onViewMyLearning: () => void;
}) {
  const counts = useMemo(() => {
    if (state.status !== 'success') return null;
    const completed = state.practices.filter((p) => p.progress?.completed).length;
    const inProgress = state.practices.filter((p) => {
      const pct = p.progress?.progressPct ?? 0;
      return !p.progress?.completed && pct > 0 && pct < 1;
    }).length;
    return { completed, inProgress };
  }, [state]);

  return (
    <View style={styles.section}>
      <View accessibilityRole="header" accessible>
        <ThemedText variant="heading" color={home.navy} style={styles.sectionTitle}>
          Your Practice
        </ThemedText>
      </View>

      {state.status === 'loading' && <ProgressSkeleton />}

      {state.status === 'error' && <ErrorNotice message={state.message} />}

      {state.status === 'success' && counts && (
        <>
          {counts.completed === 0 && counts.inProgress === 0 ? (
            <ThemedText variant="body" color={home.ink} style={styles.emptyTitle}>
              Your practice activity will appear here as you begin.
            </ThemedText>
          ) : (
            <View style={styles.countRow}>
              <ThemedText variant="body">
                {counts.completed} {counts.completed === 1 ? 'practice' : 'practices'} completed
              </ThemedText>
              <ThemedText variant="body">
                {counts.inProgress} {counts.inProgress === 1 ? 'practice' : 'practices'} in progress
              </ThemedText>
            </View>
          )}

          <PrimaryButton
            label="View My Learning"
            variant="secondary"
            onPress={onViewMyLearning}
            style={styles.myLearningButton}
          />
        </>
      )}
    </View>
  );
}

/**
 * A way into My Reflections. Deliberately shows nothing about what the member has written - no counts,
 * dates or previews - and never joins the check-in or practice records above: the journal is a separate,
 * private space, and fetching it here would let a journal failure or its content touch this screen.
 */
function ReflectionsSection({ onOpen }: { onOpen: () => void }) {
  return (
    <View style={styles.section}>
      <View accessibilityRole="header" accessible>
        <ThemedText variant="heading" color={home.navy} style={styles.sectionTitle}>
          {REFLECTION_STATES.progressTitle}
        </ThemedText>
      </View>
      <ThemedText variant="body" color={home.ink} style={styles.emptyTitle}>
        {REFLECTION_STATES.progressBody}
      </ThemedText>
      <PrimaryButton
        label={REFLECTION_STATES.progressButton}
        variant="secondary"
        onPress={onOpen}
        style={styles.myLearningButton}
      />
    </View>
  );
}

/** Static placeholder blocks while a section's data loads - no animation, matching HomeSkeleton/PracticesSkeleton. */
function ProgressSkeleton() {
  return (
    <View accessibilityLabel="Loading">
      <View style={styles.skeletonBlock} />
    </View>
  );
}

const styles = createStyles(() => ({
  section: {
    marginBottom: spacing.xl,
  },
  sectionTitle: {
    marginBottom: spacing.md,
  },
  emptyTitle: {
    marginBottom: spacing.xs,
  },
  countRow: {
    marginBottom: spacing.md,
  },
  myLearningButton: {
    marginTop: spacing.xs,
  },
  loadMore: {
    marginTop: spacing.sm,
  },
  skeletonBlock: {
    height: 120,
    borderRadius: radius.md,
    backgroundColor: home.cool,
    borderWidth: 1,
    borderColor: home.border,
  },
}));
