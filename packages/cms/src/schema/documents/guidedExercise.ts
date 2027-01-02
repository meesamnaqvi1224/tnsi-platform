import { defineArrayMember, defineField, defineType } from 'sanity';

/**
 * A guided exercise: a short interactive practice drawn by one reusable screen on the website and
 * in the app (see `packages/core/src/exercises/exercise.ts` for the exact shape the apps accept and
 * validate). Editing this document changes the exercise everywhere, with no code change or release.
 *
 * It is the CONTENT of the exercise. The practice a member finds in the library is a separate
 * `practice` document with Content type "Interactive" and Interactive practice set to the matching
 * "Exercise: ..." option, which carries its tags, access and publish status. Nothing a member
 * types or rates is stored: answers exist only during the session.
 */
/** The blocks a reflection-tool screen is built from (see packages/core/src/exercises/screens.ts). */
const REFLECTION_BLOCKS = [
  defineArrayMember({
    name: 'reflectionCue',
    title: 'Cue (Move. / breath)',
    type: 'object',
    fields: [
      defineField({
        name: 'icon',
        type: 'string',
        options: { list: ['move', 'breath'], layout: 'radio' },
        initialValue: 'move',
      }),
      defineField({ name: 'lead', type: 'string', description: 'Bold first word, e.g. "Move."' }),
      defineField({ name: 'text', type: 'text', rows: 3 }),
    ],
    preview: { select: { title: 'text', subtitle: 'lead' } },
  }),
  defineArrayMember({
    name: 'reflectionChoice',
    title: 'Choice',
    type: 'object',
    fields: [
      defineField({ name: 'id', type: 'string', description: 'Answer id, unique in the tool.' }),
      defineField({
        name: 'label',
        type: 'string',
        description: 'Small heading above the choices.',
      }),
      defineField({
        name: 'layout',
        type: 'string',
        options: { list: ['row', 'grid', 'list', 'scale'], layout: 'radio' },
        initialValue: 'grid',
      }),
      defineField({ name: 'multiple', type: 'boolean', initialValue: false }),
      defineField({
        name: 'fromMap',
        type: 'boolean',
        description:
          'Show the names they saved in Protective Pattern Mapping first ("The Planner · from your map").',
      }),
      defineField({
        name: 'costsFromMap',
        type: 'boolean',
        description: 'Tick in advance the costs saved on the map they chose.',
      }),
      defineField({
        name: 'options',
        type: 'array',
        of: [
          defineArrayMember({
            name: 'reflectionOption',
            type: 'object',
            fields: [
              defineField({ name: 'id', type: 'string' }),
              defineField({ name: 'label', type: 'string' }),
              defineField({
                name: 'short',
                type: 'string',
                description: 'Word used in sentences, e.g. "bracing".',
              }),
              defineField({
                name: 'hint',
                type: 'string',
                description: 'Optional smaller second line under the label.',
              }),
              defineField({
                name: 'goto',
                type: 'string',
                description: 'Screen id Next goes to when chosen.',
              }),
              defineField({
                name: 'own',
                type: 'string',
                description:
                  '"Write my own": id of a written answer on this screen, shown only when chosen.',
              }),
              defineField({
                name: 'card',
                type: 'string',
                description:
                  'Optional: its words on the card. If any option has these, options without are left off that row.',
              }),
              defineField({
                name: 'filler',
                type: 'boolean',
                description:
                  'Tick for "Nothing I notice" or "Something else": not counted or listed as one of their answers.',
              }),
            ],
            preview: { select: { title: 'label', subtitle: 'id' } },
          }),
        ],
      }),
    ],
    preview: { select: { title: 'label', subtitle: 'id' } },
  }),
  defineArrayMember({
    name: 'reflectionText',
    title: 'Written answer',
    type: 'object',
    fields: [
      defineField({ name: 'id', type: 'string', description: 'Answer id, unique in the tool.' }),
      defineField({ name: 'label', type: 'string', description: 'May use {answer id}.' }),
      defineField({
        name: 'labelFallback',
        type: 'string',
        description: 'Needed when the label uses an answer: shown when that answer is not given.',
      }),
      defineField({ name: 'placeholder', type: 'string' }),
      defineField({ name: 'multiline', type: 'boolean', initialValue: false }),
    ],
    preview: { select: { title: 'label', subtitle: 'id' } },
  }),
  defineArrayMember({
    name: 'reflectionNote',
    title: 'Small note',
    type: 'object',
    fields: [
      defineField({ name: 'text', type: 'text', rows: 2 }),
      defineField({
        name: 'heading',
        type: 'boolean',
        description: 'A question in the middle of a screen, set like a heading.',
      }),
    ],
    preview: { select: { title: 'text' } },
  }),
  defineArrayMember({
    name: 'reflectionCard',
    title: 'Card',
    type: 'object',
    fields: [
      defineField({ name: 'title', type: 'string', description: 'May use {answer id}.' }),
      defineField({
        name: 'fallback',
        type: 'string',
        description: "Shown when the title's answer is missing.",
      }),
      defineField({ name: 'body', type: 'text', rows: 2 }),
      defineField({
        name: 'ifLower',
        type: 'array',
        of: [defineArrayMember({ type: 'string' })],
        description:
          'Two rating ids: the card is only shown when the first is lower than the second ("From 7 to 6.").',
      }),
    ],
    preview: { select: { title: 'title', subtitle: 'body' } },
  }),
  defineArrayMember({
    name: 'reflectionSort',
    title: 'Sort their list',
    type: 'object',
    fields: [
      defineField({ name: 'id', type: 'string', description: 'Answer id, unique in the tool.' }),
      defineField({
        name: 'from',
        type: 'array',
        of: [defineArrayMember({ type: 'string' })],
        description: 'Ids of the earlier answers the list is built from.',
      }),
      defineField({
        name: 'byGroup',
        type: 'boolean',
        description:
          'Show the whole list under each group instead, so a thing can be in more than one.',
      }),
      defineField({
        name: 'groups',
        type: 'array',
        of: [
          defineArrayMember({
            name: 'reflectionSortGroup',
            type: 'object',
            fields: [
              defineField({
                name: 'id',
                type: 'string',
                description: 'Can be used as {answer id}, e.g. {not-mine}.',
              }),
              defineField({ name: 'label', type: 'string', description: 'e.g. "Not mine".' }),
            ],
          }),
        ],
      }),
    ],
    preview: { select: { title: 'id' } },
  }),
  defineArrayMember({
    name: 'reflectionPick',
    title: 'Choose from a sorted group',
    type: 'object',
    fields: [
      defineField({ name: 'id', type: 'string', description: 'Answer id, unique in the tool.' }),
      defineField({ name: 'label', type: 'string' }),
      defineField({ name: 'from', type: 'string', description: 'Id of the sort group.' }),
      defineField({
        name: 'none',
        type: 'string',
        description: 'Optional extra choice, e.g. "Nothing today. Rest comes first."',
      }),
    ],
    preview: { select: { title: 'label', subtitle: 'id' } },
  }),
  defineArrayMember({
    name: 'reflectionBoxes',
    title: 'Boxes of what they sorted',
    type: 'object',
    fields: [
      defineField({
        name: 'boxes',
        type: 'array',
        of: [
          defineArrayMember({
            name: 'reflectionBox',
            type: 'object',
            fields: [
              defineField({ name: 'label', type: 'string', description: 'e.g. "I keep".' }),
              defineField({
                name: 'groups',
                type: 'array',
                of: [
                  defineArrayMember({
                    name: 'reflectionBoxGroup',
                    type: 'object',
                    fields: [
                      defineField({
                        name: 'from',
                        type: 'string',
                        description: 'Id of the sort group.',
                      }),
                      defineField({
                        name: 'suffix',
                        type: 'string',
                        description: 'Optional, after each item, e.g. "(shared)".',
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
    preview: { select: { title: 'boxes.0.label' } },
  }),
  defineArrayMember({
    name: 'reflectionRecap',
    title: 'Everything they chose, counted',
    type: 'object',
    fields: [
      defineField({
        name: 'from',
        type: 'array',
        of: [defineArrayMember({ type: 'string' })],
        description: 'Ids of the earlier choices.',
      }),
      defineField({
        name: 'one',
        type: 'string',
        description: 'For one: "You noticed {n} signal".',
      }),
      defineField({
        name: 'many',
        type: 'string',
        description: 'For more: "You noticed {n} signals".',
      }),
    ],
    preview: { select: { title: 'many' } },
  }),
  defineArrayMember({
    name: 'reflectionAnswers',
    title: 'Choose one of their saved answers',
    type: 'object',
    fields: [
      defineField({ name: 'id', type: 'string', description: 'Answer id, unique in the tool.' }),
      defineField({ name: 'label', type: 'string', description: 'e.g. "Your calm cues".' }),
      defineField({
        name: 'from',
        type: 'array',
        of: [defineArrayMember({ type: 'string' })],
        description: 'Ids of the answers to offer.',
      }),
    ],
    preview: { select: { title: 'label' } },
  }),
  defineArrayMember({
    name: 'reflectionTimer',
    title: 'Countdown',
    type: 'object',
    fields: [
      defineField({ name: 'seconds', type: 'number', description: 'e.g. 60 for 1:00.' }),
      defineField({ name: 'body', type: 'text', rows: 2 }),
    ],
    preview: { select: { title: 'seconds', subtitle: 'body' } },
  }),
];

/** One reflection-tool screen. */
export const reflectionScreen = defineType({
  name: 'reflectionScreen',
  title: 'Reflection screen',
  type: 'object',
  fields: [
    defineField({
      name: 'id',
      type: 'string',
      description: 'Unique in the tool, e.g. "check-in".',
    }),
    defineField({
      name: 'counted',
      type: 'boolean',
      initialValue: true,
      description: 'A numbered step ("Step 2 of 6"). Untick for side screens.',
    }),
    defineField({
      name: 'headerLabel',
      type: 'string',
      description: 'Side screens: shown instead of "Step n of N".',
    }),
    defineField({
      name: 'outlineTitle',
      type: 'string',
      description: 'Its line on the start screen.',
    }),
    defineField({ name: 'outlineHint', type: 'string' }),
    defineField({ name: 'eyebrow', type: 'string' }),
    defineField({
      name: 'heading',
      type: 'string',
      description: 'May use {answer id}, e.g. "What has {protector} done for you?".',
    }),
    defineField({
      name: 'headingFallback',
      type: 'string',
      description: 'Needed when the heading uses an answer: shown when that answer is not given.',
    }),
    defineField({ name: 'blocks', type: 'array', of: REFLECTION_BLOCKS }),
    defineField({
      name: 'next',
      type: 'string',
      description: 'Side screens: the screen id Next goes to, or "start" for the start screen.',
    }),
    defineField({
      name: 'nextLabel',
      type: 'string',
      description: 'Optional: the Next button\'s words, e.g. "Finish for today".',
    }),
    defineField({
      name: 'secondary',
      type: 'object',
      fields: [
        defineField({ name: 'label', type: 'string' }),
        defineField({ name: 'goto', type: 'string' }),
      ],
    }),
    defineField({
      name: 'skipLabel',
      type: 'string',
      description:
        'Optional: a link that goes on to the next step, shown instead of "Too much? Stop here".',
    }),
  ],
  preview: { select: { title: 'heading', subtitle: 'id' } },
});

const kindOf = (document: unknown) => (document as { kind?: string } | undefined)?.kind;
const isSelfTalk = (document: unknown) => kindOf(document) === 'self-talk';
const isRitual = (document: unknown) => kindOf(document) === 'ritual';
/** Self-Talk Scripts and rituals are their own fields, so the step-by-step ones are not needed. */
const hasOwnFields = (document: unknown) => isSelfTalk(document) || isRitual(document);
const requiredUnlessOwnFields = (value: unknown, context: { document?: unknown }) =>
  hasOwnFields(context.document) || (Array.isArray(value) ? value.length > 0 : !!value)
    ? true
    : 'Required';

/** Without these a ritual does not open, so the Studio asks for them before publishing. */
const NEEDED = new Set(['eyebrow', 'heading', 'tagline', 'useWhen', 'begin', 'label']);
const words = (name: string, title: string, description?: string) =>
  defineField({
    name,
    title,
    type: 'text',
    rows: 2,
    description,
    validation: (r) => (NEEDED.has(name) ? r.required() : r),
  });
const short = (name: string, title: string, description?: string) =>
  defineField({
    name,
    title,
    type: 'string',
    description,
    validation: (r) => (NEEDED.has(name) ? r.required() : r),
  });
const list = (
  name: string,
  title: string,
  item: string,
  fields: ReturnType<typeof defineField>[],
) =>
  defineField({
    name,
    title,
    type: 'array',
    of: [
      defineArrayMember({
        type: 'object',
        name: item,
        fields,
        preview: { select: { title: 'label', subtitle: 'message' } },
      }),
    ],
  });

/** Must match `RITUAL_SCENES` in packages/core/src/exercises/ritual-pictures.ts (a test in core checks this). */
export const RITUAL_PICTURE_SCENES = [
  'mask',
  'light',
  'feet',
  'word',
  'word-drift',
  'word-keep',
  'word-return',
  'circle-trace',
  'circle-outside',
  'circle-belong',
  'circle-enter',
  'circle-stay',
  'circle-in',
  'hand',
  'hand-circle',
  'ring',
  'water-first',
  'water-warm',
  'water-hold',
  'water-thanks',
  'water-drain',
  'water-breath',
  'water-light',
  'hands-collect',
  'hands-tap',
  'hands-away',
  'hands-hold',
  'hands-offer',
  'hands-give',
  'hands-return',
  'hands-still',
  'stone-warm',
  'stone-hold',
  'stone-ripples',
  'stone-away',
  'stone',
  'stone-water',
  'paper-door',
  'earth-stand',
  'earth-roots',
  'earth-stone',
  'held',
  'breath',
  'palms-together',
  'palms-rub',
  'palms-open',
  'palms-warm',
  'palms-warmer',
  'palms-gold',
  'fabric-scent',
  'fabric',
  'puff',
  'puff-small',
  'door-closed',
  'door-closed-small',
  'door-open',
  'mirror',
  'heart',
  'threshold-faint',
  'threshold-between',
  'threshold-warm',
  'threshold-cross',
  'threshold-bright',
  'item-warm',
  'item-hold',
  'thread-1',
  'thread-2',
  'thread-3',
  'thread-4',
  'thread-5',
  'thread-inch',
  'thread-ends',
  'steps-bank',
  'steps-first',
  'steps-back',
  'steps-second',
  'steps-third',
  'steps-rest',
  'person-tight',
  'person-soften',
  'person-rest',
  'person-faint',
  'person-arrive',
  'person-gold',
] as const;

const momentReminder = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: 'object',
    fields: [
      defineField({ name: 'minutes', title: 'How many minutes', type: 'number' }),
      defineField({
        name: 'opens',
        type: 'string',
        options: { list: ['start', 'begin', 'quick'] },
      }),
      short('heading', 'When it comes, on the "How you\'ll be invited back" screen'),
      short('title', 'Reminder: first line'),
      short('body', 'Reminder: second line'),
    ],
  });

const circlePart = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: 'object',
    fields: [
      short('label', 'Label by the time'),
      short('note', 'Small line under the label'),
      short('at', 'Suggested time', '24-hour, e.g. "07:30".'),
      short('heading', 'When it comes, on the "How you\'ll be invited back" screen'),
      short('title', 'Reminder: first line'),
      short('body', 'Reminder: second line'),
    ],
  });

/** A morning and an evening reminder, in place of the others. See ritual-circle.ts in core. */
const circleField = defineField({
  name: 'circle',
  title: 'Morning and evening',
  type: 'object',
  description: 'For a ritual done in two parts. Used in place of the reminders below.',
  fields: [
    circlePart('evening', 'Evening'),
    circlePart('morning', 'Morning'),
    defineField({
      name: 'days',
      title: 'Which days',
      type: 'object',
      fields: [
        short('text', 'Question'),
        list('options', 'Choices', 'ritualCircleDays', [
          short('id', 'Id', 'Do not change it.'),
          short('label', 'Choice'),
          defineField({ name: 'weekdaysOnly', type: 'boolean' }),
        ]),
      ],
    }),
    defineField({
      name: 'again',
      title: 'If they miss one',
      type: 'object',
      fields: [
        short('text', 'Question'),
        list('options', 'Choices', 'ritualCircleAgain', [
          short('id', 'Id', 'Do not change it.'),
          short('label', 'Choice'),
          defineField({
            name: 'minutes',
            title: 'Send it once more after this many minutes',
            type: 'number',
          }),
        ]),
      ],
    }),
    words('text', 'Small line under the choices'),
    defineField({ name: 'forDays', title: 'Stop after this many days', type: 'number' }),
    defineField({
      name: 'missedDay',
      title: 'The morning after a missed day',
      type: 'object',
      fields: [
        short('heading', 'When it comes'),
        short('title', 'Reminder: first line'),
        short('body', 'Reminder: second line'),
      ],
    }),
    defineField({
      name: 'ended',
      title: 'When they stop',
      type: 'object',
      fields: [short('title', 'Reminder: first line'), short('body', 'Reminder: second line')],
    }),
  ],
});

/** Everything a ritual says, screen by screen. See packages/core/src/exercises/ritual.ts. */
const ritualField = defineField({
  name: 'ritual',
  title: 'Ritual',
  type: 'object',
  description:
    "All of the ritual's wording. Change any words here; no new app version is needed. Put ** around words to make them bold.",
  hidden: ({ document }) => !isRitual(document),
  validation: (r) =>
    r.custom((value, context) =>
      isRitual(context.document) && !value ? 'A ritual needs its wording here.' : true,
    ),
  fields: [
    short('eyebrow', 'Small heading', 'e.g. "Safety · Ritual".'),
    short('tagline', 'Italic line under the title'),
    words('useWhen', 'When to use it'),
    words('intro', 'Opening box', 'Empty if there is no box.'),
    list('outline', 'Numbered steps on the first screen', 'ritualOutlineRow', [
      short('title', 'Step'),
      short('time', 'Time'),
      short('mark', 'Letter instead of the number'),
    ]),
    words('outlineNote', 'Small line under the steps'),
    words('outlineBox', 'Box under the steps'),
    defineField({
      name: 'opensWith',
      title: 'Screen before the first step',
      type: 'object',
      fields: [
        short('to', 'The screen it opens', 'Leave as it is.'),
        defineField({ name: 'once', title: 'Only the first time', type: 'boolean' }),
      ],
    }),
    short('begin', 'Begin button'),
    short('short', 'Short version button', 'Empty if there is no short version.'),
    short('lookBack', 'Look-back link', 'e.g. "Later that day". Empty if there is no look-back.'),
    defineField({
      name: 'lookBackButton',
      title: 'The look-back is a button, not a link',
      type: 'boolean',
    }),
    defineField({
      name: 'whyOnTop',
      title: '"Why this helps" is at the top of the first screen',
      type: 'boolean',
    }),
    short('remindersLink', 'Reminders link, if different'),
    defineField({
      name: 'link',
      title: 'Another link on the first screen',
      type: 'object',
      fields: [short('text', 'Link'), short('to', 'The screen it opens', 'Leave as it is.')],
    }),
    defineField({
      name: 'screens',
      title: 'Screens',
      type: 'array',
      of: [
        defineArrayMember({
          type: 'object',
          name: 'ritualScreen',
          preview: { select: { title: 'heading', subtitle: 'eyebrow' } },
          fields: [
            short('id', 'Id', 'A short unique name. Do not change it.'),
            defineField({
              name: 'role',
              type: 'string',
              options: {
                list: [
                  'why',
                  'step',
                  'finish',
                  'quick',
                  'look-back',
                  'look-back-end',
                  'pause',
                  'extra',
                ],
              },
            }),
            defineField({ name: 'step', title: 'Step number', type: 'number' }),
            short('eyebrow', 'Small heading'),
            words('heading', 'Heading'),
            defineField({
              name: 'otherHeading',
              title: 'Heading for another answer',
              type: 'object',
              fields: [
                short('when', 'Only show when', 'Leave as it is.'),
                words('text', 'Heading'),
                short('eyebrow', 'Small heading, if different'),
              ],
            }),
            list('otherHeadings', 'Headings for other answers', 'ritualHeading', [
              short('when', 'Only show when', 'Leave as it is.'),
              words('text', 'Heading'),
              short('eyebrow', 'Small heading, if different'),
            ]),
            short('quietWhen', 'The main button is an outline when', 'Leave as it is.'),
            defineField({
              name: 'blocks',
              title: 'On the screen',
              type: 'array',
              of: [
                defineArrayMember({
                  type: 'object',
                  name: 'ritualBlock',
                  preview: {
                    select: { title: 'text', subtitle: 'type', line: 'lines.0' },
                    prepare: ({ title, subtitle, line }) => ({
                      title: title ?? line ?? subtitle,
                      subtitle,
                    }),
                  },
                  fields: [
                    defineField({
                      name: 'type',
                      type: 'string',
                      options: {
                        list: [
                          'text',
                          'label',
                          'quote',
                          'box',
                          'line',
                          'link',
                          'notice',
                          'reason',
                          'card',
                          'picture',
                          'guide',
                          'points',
                          'taps',
                          'date',
                          'count',
                          'time',
                          'button',
                          'choice',
                          'toggle',
                          'input',
                          'counts',
                          'answers',
                          'slip',
                          'signed-slip',
                          'ticks',
                          'next-time',
                        ],
                      },
                    }),
                    short('id', 'Id', 'Choices and writing boxes only. Do not change it.'),
                    words(
                      'text',
                      'Words',
                      'The question over a choice, or the line before a writing box.',
                    ),
                    defineField({
                      name: 'lines',
                      title: 'Lines',
                      type: 'array',
                      of: [defineArrayMember({ type: 'string' })],
                      description:
                        'The words in the gold box, one line each, with their quotation marks.',
                    }),
                    short('when', 'Only show when', 'e.g. "fit=too-big-today". Leave as it is.'),
                    defineField({
                      name: 'size',
                      type: 'string',
                      options: { list: ['large', 'small'] },
                    }),
                    words('start', 'Words in the box before they choose'),
                    short('startWord', 'Word used in the gold box before they choose'),
                    defineField({
                      name: 'columns',
                      type: 'number',
                      options: { list: [1, 2, 3, 4] },
                    }),
                    list('options', 'Choices', 'ritualOption', [
                      short('id', 'Id', 'Do not change it.'),
                      short('label', 'Choice'),
                      words('message', 'Words shown when chosen'),
                      short('answer', 'Words when shown back, if different'),
                    ]),
                    defineField({
                      name: 'quotes',
                      title: 'The choices are words to say',
                      type: 'boolean',
                    }),
                    list('starts', 'Already chosen when the screen opens', 'ritualStart', [
                      short('when', 'Only when', 'Leave as it is.'),
                      short('option', 'Choice', 'Leave as it is.'),
                    ]),
                    defineField({
                      name: 'remember',
                      title: 'Remember for next time',
                      type: 'boolean',
                    }),
                    short('clearedBy', 'Switched off when this choice changes'),
                    defineField({
                      name: 'multiple',
                      title: 'They can choose more than one',
                      type: 'boolean',
                    }),
                    words('removed', 'Words shown when they take a choice away'),
                    words('several', 'Words shown when two or more are chosen'),
                    short('own', 'The writing box used instead of a choice', 'Leave as it is.'),
                    defineField({
                      name: 'today',
                      title: 'Keep until midnight on their phone',
                      type: 'boolean',
                    }),
                    defineField({ name: 'max', title: 'Most letters in the box', type: 'number' }),
                    defineField({
                      name: 'scene',
                      title: 'Picture',
                      type: 'string',
                      description:
                        'The drawing and how it is touched. Leave as it is: the app draws it.',
                      options: { list: [...RITUAL_PICTURE_SCENES] },
                    }),
                    defineField({
                      name: 'states',
                      title: 'Words that go with the picture, in order',
                      type: 'array',
                      of: [
                        defineArrayMember({
                          type: 'object',
                          name: 'ritualPictureState',
                          preview: { select: { title: 'text', subtitle: 'id' } },
                          fields: [
                            short('id', 'Id', 'Do not change it.'),
                            short('heading', 'Heading, if it changes'),
                            words('text', 'Words'),
                            short('button', 'Button'),
                            words('during', 'Words while they are holding it'),
                            words('early', 'Words if they let go too soon'),
                            words('otherText', 'Words with the other choice switched on'),
                            short('otherButton', 'Button with the other choice switched on'),
                            words('describe', 'What a screen reader says the picture is doing'),
                          ],
                        }),
                      ],
                    }),
                    defineField({ name: 'numbered', title: 'Numbered list', type: 'boolean' }),
                    defineField({
                      name: 'plain',
                      title: 'Message without the gold outline. Choice: its words without a box',
                      type: 'boolean',
                    }),
                    defineField({ name: 'big', title: 'Large list', type: 'boolean' }),
                    defineField({
                      name: 'marks',
                      title: 'Large letters instead of numbers, one for each line',
                      type: 'array',
                      of: [defineArrayMember({ type: 'string' })],
                    }),
                    defineField({
                      name: 'filled',
                      title: 'Words in a filled box, a line under each',
                      type: 'boolean',
                    }),
                    short('again', 'Count: button the second time'),
                    short('during', 'Count: words while it counts'),
                    short('note', 'Small line under it'),
                    short('end', 'Count: what a screen reader says at the end'),
                    defineField({
                      name: 'messages',
                      title: 'Words for none tapped, one tapped, and so on',
                      type: 'array',
                      of: [defineArrayMember({ type: 'string' })],
                    }),
                    list('items', 'Answers to show back', 'ritualAnswer', [
                      short('label', 'Name', "Empty uses the question's own words."),
                      defineField({
                        name: 'from',
                        title: 'The first of these with an answer',
                        type: 'array',
                        of: [defineArrayMember({ type: 'string' })],
                        description: 'Leave as it is.',
                      }),
                      words(
                        'otherwise',
                        'Words if there is no answer',
                        'Empty leaves the line out.',
                      ),
                      defineField({ name: 'quote', title: 'Words to say', type: 'boolean' }),
                    ]),
                    short('to', 'The screen this button opens', 'Leave as it is.'),
                    short('clears', 'This button opens that box again, empty', 'Leave as it is.'),
                    short('label', 'Small words on the card'),
                    short('picture', 'The picture these words go with', 'Leave as it is.'),
                    short('from', 'The choice the picture shows', 'Leave as it is.'),
                    short('other', 'The switch that changes the picture', 'Leave as it is.'),
                    short('placeholder', 'Example in the empty box'),
                    short('answerLabel', 'Name when shown back, if different'),
                    short('prefillFrom', 'Starts with what they wrote in this box'),
                    short('name', "Link: the ritual's name. Card: its small gold name"),
                    short('slug', "Link: the ritual's slug"),
                    defineField({
                      name: 'look',
                      title: 'How the choices look',
                      type: 'string',
                      options: { list: ['rows', 'dropdown'] },
                    }),
                    short('ownOption', 'The choice their own words count as', 'Leave as it is.'),
                    defineField({
                      name: 'weekly',
                      title: 'One choice for each week, moving on by itself',
                      type: 'boolean',
                    }),
                    defineField({ name: 'tall', title: 'A taller writing box', type: 'boolean' }),
                    defineField({ name: 'link', title: 'A link, not a button', type: 'boolean' }),
                    short('signText', 'Slip: over the signing space'),
                    short('typeText', 'Slip: over the box for a name'),
                    short('typeWhen', 'Slip: ask for a name when', 'Leave as it is.'),
                    short('clearText', 'Slip: the link that clears the signature'),
                    short('signed', 'Slip: the word by the signature'),
                    short('otherwise', 'Slip: the words if they wrote none'),
                    defineField({
                      name: 'last',
                      title: 'Slip: show the newest one from before',
                      type: 'boolean',
                    }),
                    list('counts', 'Breath counts', 'ritualCount', [
                      short('label', 'Label'),
                      short('number', 'Number'),
                      short('note', 'Under it'),
                      short('when', 'Only show when'),
                    ]),
                  ],
                }),
              ],
            }),
            words('note', 'Small line above the button'),
            short('next', 'Main button, if different'),
            short('second', 'Second button'),
            list('ways', 'Buttons that lead to another screen', 'ritualWay', [
              short('text', 'Button'),
              short('to', 'The screen it opens', 'Leave as it is.'),
              defineField({ name: 'second', title: 'The second button', type: 'boolean' }),
              defineField({ name: 'above', title: 'Over the main button', type: 'boolean' }),
              defineField({ name: 'link', title: 'A link, not a button', type: 'boolean' }),
              short('when', 'Only show when', 'Leave as it is.'),
              short('clears', 'Opens this choice again, empty', 'Leave as it is.'),
            ]),
            defineField({
              name: 'canStop',
              title: 'Short version: show "I need to stop". Look-back: keep "Not now" once chosen',
              type: 'boolean',
              initialValue: true,
            }),
            short('resumeAt', 'Where "Carry on" leads after a pause here', 'Leave as it is.'),
            defineField({ name: 'shade', title: 'Darkness (0 to 4)', type: 'number' }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'reminders',
      title: 'Reminders (phone app only)',
      type: 'object',
      description: 'Reminders must never name the ritual or say what it is for.',
      fields: [
        words('heading', 'Heading, if different'),
        words('note', 'Words in the box at the end'),
        words('footnote', 'Small line above the button'),
        words('setNote', 'Small line above the button once they are set'),
        defineField({
          name: 'askOnce',
          title: 'The finish offers reminders only until they are set',
          type: 'boolean',
        }),
        circleField,
        defineField({
          name: 'moment',
          title: 'Something coming up',
          type: 'object',
          description: 'One reminder before a day and time they set, and one after.',
          fields: [
            short('text', 'Question'),
            words('start', 'Words in the box before they choose'),
            list('options', 'Choices', 'ritualMomentOption', [
              short('id', 'Id', 'Do not change it.'),
              short('label', 'Choice'),
              words('message', 'Words shown when chosen'),
              defineField({ name: 'asks', title: 'Shows the day and time', type: 'boolean' }),
            ]),
            short('dayLabel', 'Label by the day'),
            short('timeLabel', 'Label by the time'),
            defineField({ name: 'boxed', title: 'First words in a box', type: 'boolean' }),
            momentReminder('before', 'Before it'),
            momentReminder('after', 'After it'),
          ],
        }),
        defineField({
          name: 'daily',
          title: 'Repeating reminder',
          type: 'object',
          fields: [
            short('text', 'Heading over the choices'),
            words('start', 'Words in the box before they choose'),
            defineField({ name: 'opens', type: 'string', options: { list: ['start', 'quick'] } }),
            short('fixed', 'Small line under it, if there is no question', 'e.g. "For two weeks".'),
            defineField({
              name: 'skipIfDone',
              title: 'Not on a day they have already done it',
              type: 'boolean',
            }),
            defineField({
              name: 'forDays',
              title: 'Stop after this many days',
              type: 'number',
              description: 'Leave empty to carry on until they stop it.',
            }),
            short('heading', 'When it comes, on the "How you\'ll be invited back" screen'),
            short('title', 'Reminder: first line'),
            short('body', 'Reminder: second line'),
            list('options', 'Choices', 'ritualDailyOption', [
              short('id', 'Id', 'Do not change it.'),
              short('label', 'Choice'),
              words('message', 'Words shown when chosen'),
              defineField({ name: 'weekdaysOnly', type: 'boolean' }),
              defineField({
                name: 'every',
                title: 'How often',
                type: 'string',
                description: '"date" is once, on a date they pick.',
                options: { list: ['day', 'week', 'month', 'date'] },
              }),
              defineField({
                name: 'firstOfMonth',
                title: 'Monthly, on the first day of the month',
                type: 'boolean',
              }),
              short('heading', 'When it comes, if different from the one above'),
              defineField({
                name: 'weekday',
                title: 'Suggested day, if they choose the day of the week',
                type: 'number',
                description: '0 is Sunday, 6 is Saturday.',
              }),
              list('times', 'Suggested times', 'ritualTime', [
                short('label', 'Label'),
                short('at', 'Time', '24-hour, e.g. "07:00".'),
                short('note', 'Small line under the label'),
              ]),
            ]),
          ],
        }),
        defineField({
          name: 'lookBack',
          title: 'Reminder sent once',
          type: 'object',
          fields: [
            short('text', 'Heading over the choices'),
            words('start', 'Words in the box before they choose'),
            defineField({
              name: 'opens',
              type: 'string',
              options: { list: ['look-back', 'quick'] },
            }),
            defineField({ name: 'first', title: 'Asked before the daily one', type: 'boolean' }),
            short('laterWhen', 'The answer that makes it a day later', 'Leave as it is.'),
            list('options', 'Choices', 'ritualLookBackOption', [
              short('id', 'Id', 'Do not change it.'),
              short('label', 'Choice'),
              words('message', 'Words shown when chosen'),
              short('timeLabel', 'Label by the time'),
              short('timeNote', 'Small line under the label'),
              short('at', 'Suggested time', '24-hour, e.g. "19:30".'),
              defineField({
                name: 'day',
                type: 'string',
                options: { list: ['today', 'tomorrow', 'chosen'] },
              }),
              defineField({ name: 'inDays', title: 'Or this many days later', type: 'number' }),
              defineField({
                name: 'minutes',
                title: 'Or this many minutes after',
                type: 'number',
              }),
              short('laterLabel', 'Choice when it is a day later'),
              defineField({ name: 'hidden', title: 'Never offered', type: 'boolean' }),
              short('ifPassed', 'If that time has passed, use this choice instead'),
              short('heading', 'When it comes'),
              short('title', 'Reminder: first line'),
              short('body', 'Reminder: second line'),
            ]),
          ],
        }),
        defineField({
          name: 'missed',
          title: 'After three missed in a row (sent once)',
          type: 'object',
          fields: [
            short('heading', 'When it comes'),
            short('title', 'Reminder: first line'),
            short('body', 'Reminder: second line'),
          ],
        }),
      ],
    }),
  ],
});

export const guidedExercise = defineType({
  name: 'guidedExercise',
  title: 'Guided Exercise',
  type: 'document',
  fields: [
    defineField({
      name: 'slug',
      type: 'slug',
      description:
        'Lowercase words joined with hyphens, e.g. early-warning-signs. Must match the practice\'s "Exercise: ..." option. Do not change it once the practice is published.',
      options: { source: 'title', maxLength: 64 },
      validation: (r) => r.required(),
    }),
    defineField({ name: 'title', type: 'string', validation: (r) => r.required().max(120) }),
    defineField({ name: 'subtitle', type: 'string', validation: (r) => r.max(160) }),
    defineField({
      name: 'intro',
      type: 'text',
      rows: 4,
      description:
        'The opening screen. Say what the exercise is for and that they can stop at any time.',
      hidden: ({ document }) => hasOwnFields(document),
      validation: (r) => [r.custom(requiredUnlessOwnFields), r.max(1200)],
    }),
    defineField({
      name: 'durationLabel',
      type: 'string',
      description: 'For example "About 3 minutes".',
      validation: (r) => r.max(40),
    }),
    defineField({
      name: 'kind',
      type: 'string',
      description:
        'A "reflection tool" is shown with the approved safety wording, an optional content note, an optional safe-place line and a "Why this works" panel (approved by Caroline, 2 Dec 2026).',
      options: {
        list: [
          { title: 'Exercise', value: 'exercise' },
          { title: 'Reflection tool', value: 'reflection' },
          { title: 'Self-Talk Script', value: 'self-talk' },
          { title: 'Ritual', value: 'ritual' },
        ],
        layout: 'radio',
      },
      initialValue: 'exercise',
    }),
    defineField({
      name: 'contentNote',
      type: 'boolean',
      description:
        'Reflection tools: show the note "This tool asks you to think about something difficult..." before the member begins. For the heavier tools.',
      initialValue: false,
    }),
    defineField({
      name: 'safePlace',
      type: 'boolean',
      description:
        'Reflection tools: show "Choose a place that feels safe..." For tools that ask someone to speak up, reach out or be more visible.',
      initialValue: false,
    }),
    defineField({
      name: 'whyThisWorks',
      type: 'text',
      rows: 4,
      description:
        'Reflection tools: a short, modest "Why this works". No claim about what the tool does to the nervous system or brain.',
      validation: (r) => r.max(1200),
    }),
    defineField({
      name: 'steps',
      type: 'array',
      description: 'Shown in this order, one at a time.',
      hidden: ({ document }) => hasOwnFields(document),
      validation: (r) => [r.custom(requiredUnlessOwnFields), r.max(40)],
      of: [
        defineArrayMember({
          type: 'object',
          name: 'exerciseStep',
          title: 'Step',
          fields: [
            defineField({
              name: 'id',
              type: 'string',
              description:
                'A short unique name for this step, letters, numbers, - or _ (for example "before"). The summary refers to steps by it.',
              validation: (r) => r.required().regex(/^[A-Za-z0-9_-]{1,64}$/),
            }),
            defineField({
              name: 'type',
              type: 'string',
              options: {
                layout: 'radio',
                list: [
                  { title: 'Prompt (just read, then continue)', value: 'prompt' },
                  { title: 'Choice (pick one or several)', value: 'choice' },
                  { title: 'Scale (1 to 5)', value: 'scale' },
                  { title: 'Written answer (optional)', value: 'text' },
                  { title: 'Pause (do something, then continue)', value: 'pause' },
                ],
              },
              validation: (r) => r.required(),
            }),
            defineField({
              name: 'title',
              type: 'string',
              description: 'Prompt and Pause only.',
              hidden: ({ parent }) => parent?.type !== 'prompt' && parent?.type !== 'pause',
            }),
            defineField({
              name: 'body',
              type: 'text',
              rows: 4,
              description: 'Prompt and Pause only: the text shown.',
              hidden: ({ parent }) => parent?.type !== 'prompt' && parent?.type !== 'pause',
            }),
            defineField({
              name: 'actionLabel',
              type: 'string',
              description:
                'Pause only: the button, e.g. "I have finished". Defaults to "Continue".',
              hidden: ({ parent }) => parent?.type !== 'pause',
            }),
            defineField({
              name: 'question',
              type: 'string',
              description: 'Choice, Scale and Written answer.',
              hidden: ({ parent }) =>
                parent?.type !== 'choice' && parent?.type !== 'scale' && parent?.type !== 'text',
            }),
            defineField({
              name: 'help',
              type: 'text',
              rows: 2,
              description: 'Optional smaller text under the question.',
              hidden: ({ parent }) =>
                parent?.type !== 'choice' && parent?.type !== 'scale' && parent?.type !== 'text',
            }),
            defineField({
              name: 'multiple',
              type: 'boolean',
              description: 'Choice only: allow more than one option.',
              initialValue: false,
              hidden: ({ parent }) => parent?.type !== 'choice',
            }),
            defineField({
              name: 'skippable',
              type: 'boolean',
              description:
                'Choice or scale: the member may move on without choosing ("Skip this step"). On for reflection tools.',
              initialValue: false,
              hidden: ({ parent }) => parent?.type !== 'choice' && parent?.type !== 'scale',
            }),
            defineField({
              name: 'options',
              type: 'array',
              description: 'Choice only: two to twelve options.',
              hidden: ({ parent }) => parent?.type !== 'choice',
              of: [
                defineArrayMember({
                  type: 'object',
                  name: 'exerciseOption',
                  fields: [
                    defineField({
                      name: 'id',
                      type: 'string',
                      description: 'A short unique name, e.g. "tight-jaw".',
                      validation: (r) => r.required().regex(/^[A-Za-z0-9_-]{1,64}$/),
                    }),
                    defineField({
                      name: 'label',
                      type: 'string',
                      validation: (r) => r.required().max(160),
                    }),
                  ],
                  preview: { select: { title: 'label' } },
                }),
              ],
            }),
            defineField({
              name: 'max',
              type: 'number',
              description: 'Scale only: the highest number, 3 to 10. Defaults to 5.',
              initialValue: 5,
              validation: (r) => r.integer().min(3).max(10),
              hidden: ({ parent }) => parent?.type !== 'scale',
            }),
            defineField({
              name: 'lowLabel',
              type: 'string',
              description: 'Scale only: what 1 means, e.g. "Not at all".',
              hidden: ({ parent }) => parent?.type !== 'scale',
            }),
            defineField({
              name: 'highLabel',
              type: 'string',
              description: 'Scale only: what the top number means, e.g. "Very".',
              hidden: ({ parent }) => parent?.type !== 'scale',
            }),
            defineField({
              name: 'placeholder',
              type: 'string',
              description: 'Written answer only: faint hint text in the box.',
              hidden: ({ parent }) => parent?.type !== 'text',
            }),
          ],
          preview: {
            select: { type: 'type', title: 'title', question: 'question', body: 'body' },
            prepare: ({ type, title, question, body }) => ({
              title: question || title || (body ? String(body).slice(0, 60) : 'Step'),
              subtitle: type,
            }),
          },
        }),
      ],
    }),
    defineField({
      name: 'summary',
      type: 'object',
      description:
        'Optional closing summary that shows the member their own answers back. Leave empty to skip it.',
      fields: [
        defineField({ name: 'heading', type: 'string', validation: (r) => r.max(160) }),
        defineField({ name: 'intro', type: 'text', rows: 2, validation: (r) => r.max(600) }),
        defineField({
          name: 'showAnswers',
          type: 'boolean',
          initialValue: true,
          description: 'Show every answer back to the member.',
        }),
        defineField({
          name: 'compare',
          type: 'array',
          description:
            'Pairs of Scale steps shown side by side (e.g. before and after). Both scales must have the same highest number.',
          of: [
            defineArrayMember({
              type: 'object',
              name: 'exerciseComparison',
              fields: [
                defineField({ name: 'label', type: 'string', validation: (r) => r.required() }),
                defineField({
                  name: 'beforeStepId',
                  type: 'string',
                  description: 'The id of the first Scale step.',
                  validation: (r) => r.required(),
                }),
                defineField({
                  name: 'afterStepId',
                  type: 'string',
                  description: 'The id of the second Scale step.',
                  validation: (r) => r.required(),
                }),
              ],
              preview: { select: { title: 'label' } },
            }),
          ],
        }),
      ],
    }),
    defineField({
      name: 'closing',
      type: 'object',
      description: 'The quiet last screen. No scores or praise: just a settled close.',
      hidden: ({ document }) => hasOwnFields(document),
      validation: (r) => r.custom(requiredUnlessOwnFields),
      fields: [
        defineField({
          name: 'heading',
          type: 'string',
          validation: (r) => [r.custom(requiredUnlessOwnFields), r.max(160)],
        }),
        defineField({
          name: 'message',
          type: 'text',
          rows: 3,
          validation: (r) => [r.custom(requiredUnlessOwnFields), r.max(1200)],
        }),
      ],
    }),
    defineField({
      name: 'selfTalk',
      title: 'Self-Talk Script',
      type: 'object',
      description:
        'Only what differs between scripts. The wording every script shares (Arrive, Settle, Pause, the shorter version, Finish) is in packages/core/src/exercises/self-talk.ts.',
      hidden: ({ document }) => !isSelfTalk(document),
      validation: (r) =>
        r.custom((value, context) =>
          isSelfTalk(context.document) && !value ? 'Add the script.' : true,
        ),
      fields: [
        defineField({
          name: 'mode',
          type: 'string',
          options: {
            list: [
              { title: 'One set of words', value: 'single' },
              { title: 'Choose a phrase, or write your own', value: 'choose' },
              { title: 'Pairs: "Instead of" / "Try"', value: 'pairs' },
            ],
            layout: 'radio',
          },
        }),
        defineField({
          name: 'eyebrow',
          type: 'string',
          description: 'e.g. "Safety · Self-talk".',
        }),
        defineField({
          name: 'meta',
          type: 'string',
          description: 'e.g. "About 3 minutes · Any time of day".',
        }),
        defineField({ name: 'whenToUse', type: 'text', rows: 2 }),
        defineField({
          name: 'wordsHint',
          type: 'string',
          description: 'Under "The words" on the start screen, e.g. "Slowly, aloud or silently."',
        }),
        defineField({
          name: 'wordsNote',
          type: 'text',
          rows: 2,
          description: 'Under the words themselves, e.g. "Say it slowly, aloud or silently."',
        }),
        defineField({
          name: 'phrases',
          type: 'array',
          of: [
            defineArrayMember({
              type: 'object',
              name: 'selfTalkPhrase',
              fields: [
                defineField({
                  name: 'id',
                  type: 'string',
                  description: 'A short unique name, e.g. "phrase-1".',
                }),
                defineField({
                  name: 'instead',
                  type: 'string',
                  description: 'Pairs only: the words after "Instead of:".',
                }),
                defineField({
                  name: 'text',
                  type: 'text',
                  rows: 2,
                  description: 'The words as "I", without quotation marks.',
                }),
                defineField({
                  name: 'you',
                  type: 'text',
                  rows: 2,
                  description:
                    'The same words as "You". The I / You switch shows once every phrase has these.',
                }),
                defineField({
                  name: 'gentler',
                  type: 'text',
                  rows: 2,
                  description: 'Shown when they answer "Not yet".',
                }),
              ],
              preview: { select: { title: 'text', subtitle: 'gentler' } },
            }),
          ],
        }),
        defineField({
          name: 'questions',
          type: 'array',
          description: 'The Reflect question, or questions.',
          of: [defineArrayMember({ type: 'string' })],
        }),
        defineField({
          name: 'wroteLabel',
          type: 'string',
          description: 'Over what they wrote, on the last screen, e.g. "What I wrote".',
        }),
      ],
    }),
    ritualField,
    defineField({
      name: 'screensDesign',
      title: 'Screen design (reflection tools)',
      type: 'object',
      description:
        'Optional. Caroline\'s screen-by-screen design from her mock-ups: a start screen listing the steps, step screens built from blocks, an optional shorter and quick version, the summary card and a "Last time" follow-up. Shown in the app when it is complete and valid; otherwise the simple steps above are shown. The website still shows the simple steps.',
      options: { collapsible: true, collapsed: true },
      fields: [
        defineField({
          name: 'start',
          type: 'object',
          fields: [
            defineField({
              name: 'eyebrow',
              type: 'string',
              description: 'e.g. "Safety · Reflection tool".',
            }),
            defineField({
              name: 'meta',
              type: 'string',
              description: 'e.g. "About 5 minutes · Quick version: 30 seconds".',
            }),
            defineField({
              name: 'tagline',
              type: 'text',
              rows: 2,
              description: 'The italic line in the box.',
            }),
            defineField({ name: 'whenToUse', type: 'text', rows: 2 }),
            defineField({
              name: 'quickLink',
              type: 'string',
              description: 'e.g. "Quick version · 30 seconds". Needs a quick version below.',
            }),
            defineField({
              name: 'privateLine',
              type: 'string',
              description: 'Optional: instead of "Private to you. You can pause at any point."',
            }),
          ],
        }),
        defineField({
          name: 'opener',
          type: 'text',
          rows: 2,
          description: 'The breath card at the top of step 1.',
        }),
        defineField({
          name: 'screens',
          type: 'array',
          description:
            'The numbered steps in order, plus any side screens (untick "Counted", e.g. the shorter version).',
          of: [defineArrayMember({ type: 'reflectionScreen' })],
        }),
        defineField({
          name: 'quick',
          title: 'Quick version',
          type: 'object',
          fields: [
            defineField({ name: 'headerLabel', type: 'string' }),
            defineField({ name: 'eyebrow', type: 'string' }),
            defineField({ name: 'heading', type: 'string' }),
            defineField({
              name: 'items',
              type: 'array',
              of: [defineArrayMember({ type: 'string' })],
              description: 'May use answers saved last time, e.g. "1. Notice {protection}".',
            }),
            defineField({
              name: 'fallbackItems',
              type: 'array',
              of: [defineArrayMember({ type: 'string' })],
              description:
                'Needed when a line uses an answer: the same lines in order, without answers.',
            }),
            defineField({ name: 'blocks', type: 'array', of: REFLECTION_BLOCKS }),
          ],
        }),
        defineField({
          name: 'card',
          title: 'Summary card',
          type: 'object',
          description:
            'Answers go into text with {answer id}, e.g. "{notice}". Add |label, |lower, |lowerfirst or |upperfirst, e.g. "{after|lower}".',
          fields: [
            defineField({
              name: 'eyebrow',
              type: 'string',
              description: 'e.g. "My alarm check". May use {answer id}.',
            }),
            defineField({ name: 'eyebrowFallback', type: 'string' }),
            defineField({
              name: 'quote',
              type: 'string',
              description: 'Leave empty for a card with only rows.',
            }),
            defineField({
              name: 'quoteFallback',
              type: 'string',
              description: "Shown when the quote's answers are missing.",
            }),
            defineField({
              name: 'rows',
              type: 'array',
              of: [
                defineArrayMember({
                  type: 'object',
                  name: 'reflectionCardRow',
                  fields: [
                    defineField({ name: 'label', type: 'string' }),
                    defineField({ name: 'labelFallback', type: 'string' }),
                    defineField({ name: 'value', type: 'string' }),
                    defineField({
                      name: 'width',
                      type: 'string',
                      options: { list: ['half', 'third'], layout: 'radio' },
                      description: 'Optional: side by side with its neighbours.',
                    }),
                    defineField({
                      name: 'fallbacks',
                      type: 'array',
                      of: [defineArrayMember({ type: 'string' })],
                      description: 'Used in order when an answer in the value was not given.',
                    }),
                  ],
                }),
              ],
            }),
            defineField({ name: 'closingLine', type: 'string' }),
            defineField({ name: 'closingLineFallback', type: 'string' }),
            defineField({
              name: 'shareLabel',
              type: 'string',
              description:
                'Optional: one share button with these words, and no "Who could you share this with?".',
            }),
            defineField({
              name: 'buttonLabel',
              type: 'string',
              description: 'The last step\'s button, e.g. "See my alarm check".',
            }),
            defineField({
              name: 'nextStep',
              type: 'object',
              fields: [
                defineField({ name: 'label', type: 'string' }),
                defineField({
                  name: 'slug',
                  type: 'string',
                  description: "The next tool's exercise slug.",
                }),
              ],
            }),
          ],
        }),
        defineField({
          name: 'followUp',
          title: 'Follow-up ("Last time")',
          type: 'object',
          fields: [
            defineField({ name: 'eyebrow', type: 'string' }),
            defineField({ name: 'heading', type: 'string' }),
            defineField({
              name: 'requires',
              type: 'array',
              description: 'Answer ids that must have been saved for this to show, e.g. "moment".',
              of: [defineArrayMember({ type: 'string' })],
            }),
            defineField({ name: 'blocks', type: 'array', of: REFLECTION_BLOCKS }),
          ],
        }),
        defineField({
          name: 'map',
          title: 'Makes a map',
          type: 'object',
          description:
            'Protective Pattern Mapping only: the answer ids other tools use as "from your map".',
          fields: [
            defineField({ name: 'name', type: 'string' }),
            defineField({ name: 'needed', type: 'string' }),
            defineField({ name: 'costs', type: 'string' }),
          ],
        }),
      ],
    }),
  ],
  preview: { select: { title: 'title', subtitle: 'durationLabel' } },
});
