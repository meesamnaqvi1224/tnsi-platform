import { defineField, defineType } from 'sanity';
import { protectionPatternsField } from '../protectionPatternOptions';
import {
  PRACTICE_CONDITIONS,
  interactiveKeyProblem,
  practiceTagProblems,
} from '../../lib/practice-rules';

/**
 * Editorial source for a practice (an audio/video/meditation/breathwork/
 * movement/journal exercise, or an interactive practice rendered by a
 * client component - see `interactiveKey`). Fields are a direct 1:1 mirror of the
 * existing `practices` table (packages/db/src/schema/practices.ts) and its
 * `practice_content_type` enum — nothing here goes beyond what that
 * existing Postgres/API contract already expects.
 *
 * No `slug`, `author`, or `seo` fields: practices aren't public pages the
 * way articles/programs are, and Postgres has no columns for them.
 *
 * This schema establishes the editorial source. A Sanity → Postgres sync
 * exists via the `/api/webhooks/sanity` webhook
 * (apps/web/src/lib/sync-practice.ts, packages/cms/src/webhook/sync-plan.ts)
 * — publishing or unpublishing a practice document here updates the
 * `practices` table automatically.
 */
export const practice = defineType({
  name: 'practice',
  title: 'Practice',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      type: 'string',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'description',
      type: 'text',
      rows: 3,
    }),
    defineField({
      name: 'contentType',
      title: 'Content type',
      type: 'string',
      options: {
        list: [
          { title: 'Audio', value: 'audio' },
          { title: 'Video', value: 'video' },
          { title: 'Meditation', value: 'meditation' },
          { title: 'Breathwork', value: 'breathwork' },
          { title: 'Movement', value: 'movement' },
          { title: 'Journal', value: 'journal' },
          { title: 'Interactive', value: 'interactive' },
        ],
      },
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'interactiveKey',
      title: 'Interactive practice',
      type: 'string',
      description:
        'Which interactive practice this opens: the-return-path, 90-second-reset or the-empty-chair, or exercise:<the exercise slug> for a guided exercise or reflection tool (for example exercise:one-true-sentence). Leave Media URL empty. Its on-screen copy is edited in its own document (the exercise, or e.g. "The Return Path — content"), not here.',
      hidden: ({ document }) => document?.contentType !== 'interactive',
      // A free text field, not a dropdown: a fixed list fell behind every new exercise (45 reflection
      // tools were missing on 16 Dec 2026, which stopped them being published from the Studio).
      // `pnpm --filter @tnsi/cms content:check` confirms an exercise key points at a real exercise.
      validation: (r) =>
        r.custom((value, context) => {
          if (context.document?.contentType !== 'interactive') return true;
          if (!value) return 'Choose which interactive practice this is.';
          return interactiveKeyProblem(value) ?? true;
        }),
    }),
    defineField({
      name: 'mediaUrl',
      title: 'Media URL',
      type: 'url',
      description:
        'Direct link to the audio/video file. Whether this becomes a native Sanity asset or a Mux asset is a future decision (ARCHITECTURE.md defers Mux) — a plain URL matches what Postgres already stores.',
    }),
    defineField({
      name: 'thumbnailUrl',
      title: 'Thumbnail URL',
      type: 'url',
    }),
    defineField({
      name: 'durationSeconds',
      title: 'Duration (seconds)',
      type: 'number',
      validation: (r) => r.min(0),
    }),
    defineField({
      name: 'category',
      type: 'string',
      description:
        "The approved capacity-routing taxonomy (see packages/core/src/practices/recommendation.ts) — GET /api/v1/today's recommended-practice logic matches a user's latest capacity check-in to exactly one of these five values by an exact string match, so a value outside this list (or a free-text typo, from before this field had a fixed list) simply never gets recommended, silently. Still a plain string column in Postgres, so old non-matching values aren't invalid, just unreachable by that feature. Leave unset if the practice doesn't clearly fit one.",
      options: {
        list: [
          { title: 'Grounding', value: 'GROUNDING' },
          { title: 'Regulation', value: 'REGULATION' },
          { title: 'Centering', value: 'CENTERING' },
          { title: 'Embodiment', value: 'EMBODIMENT' },
          { title: 'Expansion', value: 'EXPANSION' },
        ],
      },
    }),
    defineField({
      name: 'librarySection',
      title: 'Practices page title',
      type: 'string',
      description:
        'Which of the six titles this practice is listed under on the Practices page. Leave empty to use the usual one: reflection tools and guided exercises go under Reflection Tools, recordings under Guided Meditations, other interactive practices under Rituals/Practices. Has no effect on what the daily check-in recommends.',
      // Same keys and titles as LIBRARY_SECTIONS in packages/core/src/practices/library-section.ts.
      options: {
        list: [
          { title: 'PowerDrops', value: 'powerdrops' },
          { title: 'Somatic Tools', value: 'somatic-tools' },
          { title: 'Reflection Tools', value: 'reflection-tools' },
          { title: 'Self-Talk Scripts', value: 'self-talk-scripts' },
          { title: 'Guided Meditations', value: 'guided-meditations' },
          { title: 'Rituals/Practices', value: 'rituals-practices' },
        ],
      },
    }),
    defineField({
      name: 'tags',
      title: 'Developmental Conditions (Human Expansion Theory)',
      type: 'array',
      // One dropdown per condition rather than tick boxes, so the order is the editor's: tick boxes
      // can reorder values, which would silently change the practice's main condition.
      of: [
        {
          type: 'string',
          options: { list: PRACTICE_CONDITIONS.map((c) => ({ title: c, value: c })) },
        },
      ],
      description:
        'Which of the five Developmental Conditions this practice supports. The FIRST is its main condition: the daily recommendation ranks it by that one. Add a second only where justified, and drag to reorder. A published practice with no condition is never recommended. Not a diagnosis or a stage.',
      validation: (r) =>
        r.custom((value, context) => {
          const problems = practiceTagProblems(value);
          if (context.document?.status === 'published' && (value ?? []).length === 0)
            problems.push(
              'A published practice needs at least one Developmental Condition; without one it is never recommended.',
            );
          return problems.length > 0 ? problems.join(' ') : true;
        }),
    }),
    protectionPatternsField,
    defineField({
      name: 'difficulty',
      type: 'number',
      initialValue: 1,
      validation: (r) => r.min(1).max(3),
    }),
    defineField({
      name: 'freeAccess',
      title: 'Free for all members',
      type: 'boolean',
      initialValue: false,
      description:
        'Regulation Suite membership: switch on to make this Practice part of the free introductory selection that every member can open. Leave off and it is part of the paid library. Has no effect until Regulation Suite membership is open. The approved model offers exactly three free PowerDrops; free Practices are a selected set. Every item must be set one way or the other (rule from 12 Dec 2026).',
      validation: (r) => r.required(),
    }),
    defineField({
      name: 'status',
      type: 'string',
      options: {
        list: [
          { title: 'Published', value: 'published' },
          { title: 'Draft', value: 'draft' },
        ],
        layout: 'radio',
      },
      initialValue: 'published',
      description: 'Maps to the `is_published` flag on the Postgres row once a sync exists.',
    }),
  ],
  preview: {
    select: { title: 'title', subtitle: 'contentType' },
  },
});
