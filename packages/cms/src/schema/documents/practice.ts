import { defineField, defineType } from 'sanity';
import { protectionPatternsField } from '../protectionPatternOptions';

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
        'Which interactive component this practice opens. Leave Media URL empty and set Duration to 240 seconds. Its on-screen copy is edited in its own content document (e.g. "The Return Path — content"), not here.',
      options: {
        list: [
          { title: 'The Return Path', value: 'the-return-path' },
          { title: '90-Second Reset', value: '90-second-reset' },
          { title: 'The Empty Chair', value: 'the-empty-chair' },
          { title: 'Exercise: Early Warning Signs', value: 'exercise:early-warning-signs' },
          { title: 'Exercise: State Before / State After', value: 'exercise:state-before-after' },
          {
            title: 'Exercise: Capacity Expansion Tracker',
            value: 'exercise:capacity-expansion-tracker',
          },
          {
            title: 'Exercise: Future Self Capacity Map',
            value: 'exercise:future-self-capacity-map',
          },
          {
            title: 'Exercise: Receiving and Support Map',
            value: 'exercise:receiving-and-support-map',
          },
          {
            title: 'Exercise: Nervous System Scorecard',
            value: 'exercise:nervous-system-scorecard',
          },
          {
            title: 'Exercise: The Smallest Meaningful Movement',
            value: 'exercise:smallest-meaningful-movement',
          },
          { title: 'Exercise: Pause Before Responding', value: 'exercise:pause-before-responding' },
          { title: 'Exercise: Delegation Tracker', value: 'exercise:delegation-tracker' },
          { title: 'Exercise: Trigger Map', value: 'exercise:trigger-map' },
          {
            title: 'Exercise: Evening Regulation Reflection',
            value: 'exercise:evening-regulation-reflection',
          },
          {
            title: 'Exercise: Looking Back, Looking Forward',
            value: 'exercise:looking-back-looking-forward',
          },
          { title: 'Exercise: Support Plan', value: 'exercise:support-plan' },
          { title: 'Exercise: Participation Goals', value: 'exercise:participation-goals' },
          {
            title: 'Exercise: Participation Bridge Tracker',
            value: 'exercise:participation-bridge-tracker',
          },
          {
            title: 'Exercise: Capacity Protection Plan',
            value: 'exercise:capacity-protection-plan',
          },
          { title: 'Exercise: My Participation Plan', value: 'exercise:my-participation-plan' },
          {
            title: 'Exercise: Participation Area Check-In',
            value: 'exercise:participation-area-check-in',
          },
        ],
      },
      hidden: ({ document }) => document?.contentType !== 'interactive',
      validation: (r) =>
        r.custom((value, context) =>
          context.document?.contentType === 'interactive' && !value
            ? 'Choose which interactive practice this is.'
            : true,
        ),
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
      name: 'tags',
      type: 'array',
      of: [{ type: 'string' }],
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
