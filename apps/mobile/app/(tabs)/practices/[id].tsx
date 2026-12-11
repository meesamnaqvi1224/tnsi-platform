import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { Redirect, useLocalSearchParams } from 'expo-router';
import { guidedExerciseSlug, RETURN_PATH_KEY, standaloneGuidedKey } from '@tnsi/core';
import { ScreenContainer, ErrorNotice, ThemedText } from '@/components';
import { PracticeThumbnail } from '@/components/practices/PracticeThumbnail';
import { PracticeDetailSkeleton } from '@/components/practices/PracticeDetailSkeleton';
import { AudioPlayer } from '@/components/practices/AudioPlayer';
import { VideoPlayer } from '@/components/practices/VideoPlayer';
import { ExternalMediaNotice } from '@/components/practices/ExternalMediaNotice';
import { MediaUnavailableNotice } from '@/components/practices/MediaUnavailableNotice';
import { MarkCompleteButton } from '@/components/practices/CompletionSection';
import { MembershipLockedNotice } from '@/components/membership/MembershipLockedNotice';
import { ReturnPathSection } from '@/components/return-path/ReturnPathSection';
import { PostPracticeReflection } from '@/components/practices/PostPracticeReflection';
import { SaveToggleButton } from '@/components/practices/SaveToggleButton';
import { usePracticeDetail } from '@/hooks/usePracticeDetail';
import { resolveMediaKind } from '@/lib/media';
import { capitalize, formatDuration } from '@/lib/format';
import { categoryLabel } from '@/lib/practice-library';
import { spacing, createStyles } from '@/theme';
import { home } from '@/components/home/homeTheme';

export default function PracticeDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { state, reload, submitCompletion, submitReflection } = usePracticeDetail(id);
  const [submitting, setSubmitting] = useState(false);
  // Bumped to force the audio/video player to fully remount (a fresh
  // native player instance, a fresh load attempt) when the member taps
  // "Try Again" after a playback error.
  const [mediaAttempt, setMediaAttempt] = useState(0);
  const completedThisVisit = useRef(false);
  // Set once the member completes the practice on this screen (not when they re-open one already done).
  const [justCompleted, setJustCompleted] = useState(false);

  const handleMarkComplete = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      await submitCompletion({ completed: true, progressPct: 1 });
      completedThisVisit.current = true;
      setJustCompleted(true);
    } catch {
      // The completion request failed; the practice stays in its current
      // state and the button remains available to try again. No separate
      // error banner - a calm, silent retry-by-tapping-again is enough for
      // a low-stakes action like this.
    } finally {
      setSubmitting(false);
    }
  }, [submitCompletion, submitting]);

  const handlePlaybackComplete = useCallback(() => {
    // Already recorded (the member tapped "Mark as Complete" before the end): don't count it twice.
    if (completedThisVisit.current) return;
    completedThisVisit.current = true;
    setJustCompleted(true);
    submitCompletion({ completed: true, progressPct: 1 }).catch(() => {
      // Best-effort: playback already finished for the user regardless of
      // whether this save succeeds; a failed save just means the
      // "complete" state won't be reflected until they revisit the screen.
    });
  }, [submitCompletion]);

  // Saves the member's last playback position when they leave an
  // unfinished practice, so it can resume from there next time - reusing
  // the existing progressPct/positionSeconds fields the completion API
  // already accepts (see PracticeCompletionInput). `playCount` is passed
  // through unchanged so a position save is never mistaken for a new play
  // - only real completions (handlePlaybackComplete/handleMarkComplete)
  // advance it, exactly as before this change.
  //
  // `positionSeconds <= 1` is treated as "didn't actually play" and
  // skipped entirely - opening a practice and leaving without pressing
  // play (or reopening an already-completed one without playing) must not
  // create or overwrite a practice_completions row. This mirrors the same
  // threshold the resume logic already uses.
  const handleProgress = useCallback(
    (positionSeconds: number, durationSeconds: number) => {
      // Once finished this visit (at the end, or by tapping Mark as Complete), leaving mid-track must
      // not open a fresh in-progress session.
      if (completedThisVisit.current) return;
      if (state.status !== 'success' || durationSeconds <= 0 || positionSeconds <= 1) return;
      const progressPct = Math.min(1, Math.max(0, positionSeconds / durationSeconds));
      submitCompletion({
        progressPct,
        positionSeconds: Math.round(positionSeconds),
        playCount: state.practice.progress?.playCount ?? 0,
      }).catch(() => {
        // Best-effort: the member is already navigating away; a failed
        // save just means resume-from-position won't be available next
        // time, not a broken experience now.
      });
    },
    [state, submitCompletion],
  );

  const handleMediaRetry = useCallback(() => {
    setMediaAttempt((attempt) => attempt + 1);
  }, []);

  if (state.status === 'loading') {
    return (
      <ScreenContainer scroll underHeader inTabs background={home.page}>
        <PracticeDetailSkeleton />
      </ScreenContainer>
    );
  }

  if (state.status === 'not-found') {
    return (
      <ScreenContainer underHeader inTabs background={home.page}>
        <ThemedText variant="heading">This practice isn&apos;t available.</ThemedText>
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

  const { practice } = state;
  // A standalone guided practice (90-Second Reset, The Empty Chair) opens its own experience.
  const standalone = standaloneGuidedKey(practice);
  if (standalone) return <Redirect href={`/practices/${standalone}`} />;
  // A guided exercise opens the reusable exercise screen, drawn from its CMS content.
  const exerciseSlug = guidedExerciseSlug(practice);
  if (exerciseSlug) return <Redirect href={`/practices/exercise/${exerciseSlug}`} />;
  const title = practice.title.trim();
  const meta = [capitalize(practice.contentType)];
  if (practice.durationSeconds) meta.push(formatDuration(practice.durationSeconds));

  // Decided by the server; when locked it has also withheld `mediaUrl`.
  const locked = practice.locked === true;
  const mediaKind = resolveMediaKind(practice.mediaUrl, practice.contentType);
  const completed = practice.progress?.completed ?? false;
  // `journal` genuinely has no media by design; the other five content
  // types are meant to carry a recording - if one doesn't yet (today, only
  // one Sanity practice actually does), that's a real content gap worth
  // saying out loud rather than leaving a silent empty space.
  const expectsMedia = practice.contentType !== 'journal';
  // An interactive practice is its own native experience, chosen by its key;
  // it has no recording and saves its own completion.
  const isReturnPath =
    practice.contentType === 'interactive' && practice.interactiveKey === RETURN_PATH_KEY;

  return (
    <ScreenContainer scroll underHeader inTabs background={home.page}>
      <PracticeThumbnail
        thumbnailUrl={practice.thumbnailUrl}
        contentType={practice.contentType}
        height={220}
        showLabel={false}
        style={styles.hero}
      />
      {practice.category ? (
        <ThemedText variant="label" color={home.bronze} style={styles.eyebrow}>
          {categoryLabel(practice.category)}
        </ThemedText>
      ) : null}

      <View style={styles.titleRow}>
        <ThemedText variant="display" color={home.navy} style={styles.title}>
          {title}
        </ThemedText>
        {locked ? null : (
          <SaveToggleButton practiceId={practice.id} initialSaved={practice.saved ?? false} />
        )}
      </View>
      <ThemedText variant="caption" color={home.ink} style={styles.meta}>
        {meta.join(' · ')}
      </ThemedText>

      {practice.description ? (
        <ThemedText variant="body" color={home.ink} style={styles.description}>
          {practice.description}
        </ThemedText>
      ) : null}

      {locked ? <MembershipLockedNotice /> : null}

      {!locked && mediaKind === 'audio' && practice.mediaUrl ? (
        <AudioPlayer
          key={mediaAttempt}
          uri={practice.mediaUrl}
          initialPositionSeconds={completed ? 0 : (practice.progress?.positionSeconds ?? 0)}
          onComplete={handlePlaybackComplete}
          onProgress={handleProgress}
          onRetry={handleMediaRetry}
        />
      ) : null}
      {!locked && mediaKind === 'video' && practice.mediaUrl ? (
        <VideoPlayer
          key={mediaAttempt}
          uri={practice.mediaUrl}
          initialPositionSeconds={completed ? 0 : (practice.progress?.positionSeconds ?? 0)}
          onComplete={handlePlaybackComplete}
          onProgress={handleProgress}
          onRetry={handleMediaRetry}
        />
      ) : null}
      {!locked && mediaKind === 'external' && practice.mediaUrl ? (
        <ExternalMediaNotice mediaUrl={practice.mediaUrl} />
      ) : null}
      {!locked && isReturnPath ? (
        <ReturnPathSection
          onComplete={() => {
            setJustCompleted(true);
            return submitCompletion({ completed: true, progressPct: 1 });
          }}
        />
      ) : null}
      {!locked && !isReturnPath && mediaKind === 'none' && expectsMedia ? (
        <MediaUnavailableNotice />
      ) : null}

      <View style={styles.completionArea}>
        {locked ? null : completed && practice.progress?.id && !justCompleted ? (
          // Re-opened a practice already done: no prompt, just a quiet note.
          <ThemedText variant="caption" color={home.ink}>
            You have completed this practice.
          </ThemedText>
        ) : completed && practice.progress?.id ? (
          <PostPracticeReflection
            completionId={practice.progress.id}
            initialReflection={practice.reflection}
            onSubmit={submitReflection}
          />
        ) : isReturnPath ? null : (
          <MarkCompleteButton submitting={submitting} onPress={handleMarkComplete} />
        )}
      </View>
    </ScreenContainer>
  );
}

const styles = createStyles(() => ({
  hero: {
    marginBottom: spacing.lg,
  },
  eyebrow: {
    textTransform: 'uppercase',
    letterSpacing: 1.4,
    marginBottom: spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
    marginBottom: spacing.xs,
  },
  meta: {
    marginBottom: spacing.lg,
  },
  description: {
    marginBottom: spacing.lg,
  },
  completionArea: {
    marginBottom: spacing.xl,
  },
  notFoundBody: {
    marginTop: spacing.sm,
  },
}));
