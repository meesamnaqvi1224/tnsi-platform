import NextLink from 'next/link';
import { notFound } from 'next/navigation';
import { isExerciseSlug } from '@tnsi/core';
import { ExerciseExperience } from '@/components/practices/guided-exercise/exercise-experience';
import { RitualExperience } from '@/components/practices/guided-exercise/ritual-experience';
import { SelfTalkExperience } from '@/components/practices/guided-exercise/self-talk-experience';
import { ResetBrand, ResetShell } from '@/components/practices/ninety-second-reset/reset-shell';
import { LockedPracticeNotice } from '@/components/dashboard/locked-practice-notice';
import { getGuidedExercise } from '@/content/cms/loaders';
import { requireMemberAccessOrRedirect } from '@/lib/auth-api';
import { getExerciseJournalState } from '@/lib/exercise-journal';
import { contentAccessFor } from '@/lib/membership';
import { getPublishedExercisePractice, withPublishedRitualLinks } from '@/lib/practices';
import { createPageMetadata } from '@/lib/seo';

interface ExercisePageProps {
  params: Promise<{ slug: string }>;
}

export const metadata = createPageMetadata({
  title: 'Guided exercise',
  description: 'A short guided exercise.',
  path: '/dashboard/practices',
  noIndex: true,
});

/**
 * A guided exercise, drawn by the reusable exercise screen from its CMS content. It exists only
 * while a published practice carries it (a draft practice is a 404), and only a member who can open
 * that practice sees the content: a locked member gets the usual membership notice and nothing else.
 */
export default async function GuidedExercisePage({ params }: ExercisePageProps) {
  const user = await requireMemberAccessOrRedirect();
  const { slug } = await params;
  if (!isExerciseSlug(slug)) notFound();

  const practice = await getPublishedExercisePractice(slug);
  if (!practice) notFound();

  if (!contentAccessFor(user.entitlements).canOpen(practice)) {
    return (
      <ResetShell>
        <header>
          <ResetBrand />
        </header>
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 py-8">
          <LockedPracticeNotice />
          <NextLink href="/dashboard/practices" className="underline underline-offset-4">
            Back to Practices
          </NextLink>
        </main>
      </ResetShell>
    );
  }

  const exercise = await getGuidedExercise(slug);
  if (!exercise) notFound();

  if (exercise.ritual) {
    const ritual = await withPublishedRitualLinks(exercise.ritual);
    return <RitualExperience exercise={exercise} ritual={ritual} memberId={user.id} />;
  }

  // Only reflection tools and Self-Talk Scripts can be saved to the journal, and only while My
  // Reflections is on.
  const journal = exercise.kind === 'exercise' ? 'off' : await getExerciseJournalState();
  if (exercise.selfTalk) {
    return (
      <SelfTalkExperience
        exercise={exercise}
        script={exercise.selfTalk}
        journal={journal}
        memberId={user.id}
      />
    );
  }
  return <ExerciseExperience exercise={exercise} journal={journal} />;
}
