import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseGuidedExercise, type ExerciseAnswer, type ExerciseAnswers } from './exercise';
import {
  addMap,
  boxItems,
  buildCard,
  cardText,
  droppedText,
  fillTemplate,
  followUpMemory,
  giveAnswer,
  isLower,
  itemsInGroup,
  mainScreens,
  mapFrom,
  nextScreenId,
  parseMaps,
  parseReflectionDesign,
  placeItem,
  prefillFromMap,
  quickItems,
  quickMemory,
  recapItems,
  sortItems,
  splitList,
  START,
  startingAnswers,
  stepPosition,
  toggleBlockChoice,
  withMapAnswers,
  withMaps,
  type ReflectionDesign,
  type ScreenBlock,
} from './screens';

const fixture = JSON.parse(
  readFileSync(
    join(__dirname, '../../../cms/scripts/reflection-designs/orient-notice-name.json'),
    'utf8',
  ),
) as { design: unknown };

const design = parseReflectionDesign(fixture.design) as ReflectionDesign;
const choose = (optionId: string) => ({ kind: 'choice' as const, optionIds: [optionId] });
const write = (text: string) => ({ kind: 'text' as const, text });

describe('parseReflectionDesign', () => {
  it('accepts Orient, Notice, Name as written in the mock-ups', () => {
    expect(design).not.toBeNull();
    expect(mainScreens(design).map((s) => s.outlineTitle)).toEqual([
      'Check in',
      'Orient',
      'Notice',
      'Settle',
      'Name',
      'Your plan',
    ]);
    expect(design.quick?.items).toHaveLength(3);
    expect(design.start.quickLink).toBe('Quick version · 30 seconds');
  });

  it('drops a design whose jump goes nowhere, so the simple screen is shown instead', () => {
    const broken = structuredClone(fixture.design) as { screens: { next?: string }[] };
    broken.screens[6]!.next = 'missing';
    expect(parseReflectionDesign(broken)).toBeNull();
  });

  it('drops a design where two inputs share one answer id', () => {
    const broken = structuredClone(fixture.design) as {
      screens: { blocks: { id?: string }[] }[];
    };
    broken.screens[1]!.blocks[1]!.id = 'before';
    expect(parseReflectionDesign(broken)).toBeNull();
  });

  it('is only read for reflection tools, and never breaks the exercise around it', () => {
    const base = {
      slug: 'orient-notice-name',
      title: 'Orient, Notice, Name',
      intro: 'Intro',
      steps: [{ id: 'a', type: 'prompt', body: 'Body' }],
      closing: { heading: 'Done', message: 'Well done' },
    };
    expect(
      parseGuidedExercise({ ...base, kind: 'reflection', design: fixture.design })?.design,
    ).not.toBeNull();
    expect(
      parseGuidedExercise({ ...base, kind: 'exercise', design: fixture.design })?.design,
    ).toBeNull();
    const withBroken = parseGuidedExercise({ ...base, kind: 'reflection', design: { start: {} } });
    expect(withBroken).not.toBeNull();
    expect(withBroken?.design).toBeNull();
  });
});

describe('navigation', () => {
  it('counts only the numbered screens', () => {
    expect(stepPosition(design, 'check-in')).toEqual({ n: 1, total: 6 });
    expect(stepPosition(design, 'plan')).toEqual({ n: 6, total: 6 });
    expect(stepPosition(design, 'shorter')).toBeNull();
  });

  it('sends "Very on edge" to the shorter, body-first version, which then goes to Your plan', () => {
    expect(nextScreenId(design, 'check-in', { before: choose('very') })).toBe('shorter');
    expect(nextScreenId(design, 'check-in', { before: choose('on-edge') })).toBe('orient');
    expect(nextScreenId(design, 'check-in', {})).toBe('orient');
    expect(nextScreenId(design, 'shorter', {})).toBe('plan');
    expect(nextScreenId(design, 'plan', {})).toBe('card');
  });

  it('lets a single choice be changed or cleared', () => {
    const block = design.screens[0]!.blocks[0]!;
    if (block.type !== 'choice') throw new Error('expected a choice');
    const first = toggleBlockChoice(block, undefined, 'very');
    expect(first).toEqual(choose('very'));
    expect(toggleBlockChoice(block, first, 'settled')).toEqual(choose('settled'));
    expect(toggleBlockChoice(block, first, 'very')).toEqual({ kind: 'choice', optionIds: [] });
  });
});

describe('sentences and the card', () => {
  const answers: ExerciseAnswers = {
    before: choose('on-edge'),
    notice: choose('bracing'),
    after: choose('little'),
    plan: write('press my feet down, then name it.'),
    moment: write('Before the team meeting on Monday'),
  };

  it('puts the noticed word into the Name sentence (“This is scanning.”)', () => {
    expect(fillTemplate(design, '“This is {notice}.”', { notice: choose('scanning') })).toBe(
      '“This is scanning.”',
    );
  });

  it('never shows a sentence with a hole: unanswered or "Something else" falls back', () => {
    expect(fillTemplate(design, '“This is {notice}.”', {})).toBeNull();
    expect(
      fillTemplate(design, '“This is {notice}.”', { notice: choose('something-else') }),
    ).toBeNull();
    expect(buildCard(design, {}).quote).toBe(design.card.quoteFallback);
  });

  it('builds the alarm check as in the mock-up, with only answered rows', () => {
    const card = buildCard(design, answers);
    expect(card.quote).toBe('“This is bracing. It’s something my system is doing, not who I am.”');
    expect(card.rows).toEqual([
      { label: 'What I noticed', value: 'Bracing: tight shoulders, jaw or stomach' },
      { label: 'My plan', value: 'Press my feet down, then name it.' },
      { label: 'How on edge I felt', value: 'On edge, then a little on edge' },
    ]);
    expect(buildCard(design, { notice: choose('bracing') }).rows).toHaveLength(1);
    expect(cardText(design, 'Orient, Notice, Name', answers)).toContain(
      'My plan\nPress my feet down',
    );
  });

  it('keeps only what the follow-up needs, and only when it was answered', () => {
    expect(followUpMemory(design, answers)).toEqual({ moment: answers.moment });
    expect(followUpMemory(design, { notice: choose('bracing') })).toBeNull();
    expect(fillTemplate(design, design.followUp!.heading, { moment: answers.moment! })).toBe(
      'You planned to try it: before the team meeting on Monday.',
    );
  });
});

const load = (slug: string) =>
  parseReflectionDesign(
    (
      JSON.parse(
        readFileSync(
          join(__dirname, `../../../cms/scripts/reflection-designs/${slug}.json`),
          'utf8',
        ),
      ) as { design: unknown }
    ).design,
  ) as ReflectionDesign;

describe('features the other Safety and Capacity tools need', () => {
  const thank = load('thank-the-protector');
  const soften = load('softening-question');

  it('lets "Finish for today" return to the start screen', () => {
    expect(nextScreenId(thank, 'shorter', {})).toBe(START);
    expect(thank.screens.find((s) => s.id === 'shorter')?.nextLabel).toBe('Finish for today');
  });

  it('never lets a screen be called "start", since that word means the start screen', () => {
    const broken = structuredClone(fixture.design) as { screens: { id: string }[] };
    broken.screens[0]!.id = START;
    expect(parseReflectionDesign(broken)).toBeNull();
  });

  it('puts their protector’s name in a heading, with a plain heading until it is given', () => {
    const screen = thank.screens.find((s) => s.id === 'thank')!;
    expect(fillTemplate(thank, screen.heading, { protector: write('The Planner') })).toBe(
      'What has The Planner done for you?',
    );
    expect(fillTemplate(thank, screen.heading, {})).toBeNull();
    expect(screen.headingFallback).toBe('What has your protector done for you?');
  });

  it('drops a design with a personal heading and no plain fallback', () => {
    const raw = JSON.parse(
      readFileSync(
        join(__dirname, '../../../cms/scripts/reflection-designs/thank-the-protector.json'),
        'utf8',
      ),
    ) as { design: { screens: { id: string; headingFallback?: string }[] } };
    delete raw.design.screens.find((s) => s.id === 'thank')!.headingFallback;
    expect(parseReflectionDesign(raw.design)).toBeNull();
  });

  it('keeps a 1-to-10 scale and its earlier number (“Before, you said 7.”)', () => {
    const measure = soften.screens.find((s) => s.id === 'measure')!;
    const scale = measure.blocks.find((b) => b.type === 'choice');
    expect(scale?.type === 'choice' && scale.layout).toBe('scale');
    expect(scale?.type === 'choice' && scale.options).toHaveLength(10);
    expect(
      fillTemplate(soften, 'Before, you said {strength-before}.', {
        'strength-before': choose('7'),
      }),
    ).toBe('Before, you said 7.');
  });

  it('keeps the smaller second line under an option', () => {
    const scan = load('capacity-signal-scan');
    const read = scan.screens.find((s) => s.id === 'read')!;
    const choice = read.blocks.find((b) => b.type === 'choice');
    expect(choice?.type === 'choice' && choice.options[2]).toMatchObject({
      label: 'Near my limit',
      hint: 'Something needs to give soon',
    });
  });
});

describe('sorting the member’s own list, one item at a time', () => {
  const audit = load('responsibility-audit');
  const declutter = load('three-minute-mental-declutter');
  const mine = load('mine-yours-ours');
  const sortBlock = (d: ReflectionDesign) =>
    d.screens
      .flatMap((s) => s.blocks)
      .find((b): b is Extract<ScreenBlock, { type: 'sort' }> => b.type === 'sort')!;
  const place = (pairs: [string, string][]) =>
    pairs.reduce<ExerciseAnswer | undefined>((a, [item, g]) => placeItem(a, item, g), undefined)!;

  it('splits what they wrote into separate things', () => {
    expect(splitList('Reply to Sam. Book the dentist. Is the car making a noise? Rota…')).toEqual([
      'Reply to Sam',
      'Book the dentist',
      'Is the car making a noise?',
      'Rota',
    ]);
    expect(splitList('- reply to Sam\n2. book the dentist\n\n• reply to sam')).toEqual([
      'Reply to Sam',
      'Book the dentist',
    ]);
    expect(splitList('reply to Sam, book the dentist, and plan the weekend')).toEqual([
      'Reply to Sam',
      'Book the dentist',
      'Plan the weekend',
    ]);
    expect(splitList('Call Dr. Patel at 3.30pm. Mum’s party')).toEqual([
      'Call Dr. Patel at 3.30pm',
      'Mum’s party',
    ]);
    expect(splitList('  \n ')).toEqual([]);
  });

  it('builds the list from what they wrote, and the card from where they put each thing', () => {
    const answers: ExerciseAnswers = {
      everything: write('Reply to Sam. Book the dentist. The team rota. Mum’s party plans.'),
      sorted: place([
        ['Reply to Sam', 'today'],
        ['Mum’s party plans', 'not-mine'],
        ['The team rota', 'not-mine'],
        ['Book the dentist', 'later'],
      ]),
    };
    expect(sortItems(declutter, sortBlock(declutter), answers)).toHaveLength(4);
    expect(fillTemplate(declutter, 'Not mine: {not-mine}', answers)).toBe(
      'Not mine: The team rota · Mum’s party plans',
    );
    expect(buildCard(declutter, answers).rows.slice(0, 3)).toEqual([
      { label: 'Today', value: 'Reply to Sam' },
      { label: 'Later', value: 'Book the dentist' },
      { label: 'Not mine', value: 'The team rota · Mum’s party plans' },
    ]);
  });

  it('moves an item between groups, takes it out again, and forgets items they delete', () => {
    const once = placeItem(undefined, 'A', 'today');
    expect(placeItem(once, 'A', 'later')).toEqual(place([['A', 'later']]));
    expect(placeItem(once, 'A', 'today')).toEqual({ kind: 'sort', placed: [] });
    const answers = { everything: write('B'), sorted: once };
    expect(itemsInGroup(declutter, 'today', answers)).toEqual([]);
  });

  it('says the concern they chose back to them, now and next time', () => {
    const answers: ExerciseAnswers = {
      carrying: write('The team deadline. My sister’s divorce.'),
      sorted: place([['My sister’s divorce', 'concerned']]),
      held: write('My sister’s divorce'),
      'hold-how': choose('care'),
    };
    const hold = audit.screens.find((s) => s.id === 'hold')!;
    expect(fillTemplate(audit, hold.heading, answers)).toBe(
      'How will you hold your sister’s divorce now?',
    );
    const kept = followUpMemory(audit, answers)!;
    expect(fillTemplate(audit, audit.followUp!.heading, kept)).toBe(
      'You chose to hold your sister’s divorce as care, without fixing.',
    );
    // Moved out of "concerned" afterwards: the old choice no longer counts.
    const moved = { ...answers, sorted: place([['My sister’s divorce', 'responsible']]) };
    expect(fillTemplate(audit, hold.heading, moved)).toBeNull();
    expect(followUpMemory(audit, moved)).toBeNull();
  });

  it('lists chosen things and “Write my own” together', () => {
    const answers: ExerciseAnswers = {
      carrying: { kind: 'choice', optionIds: ['friend', 'own'] },
      'carrying-own': write('Mum’s health'),
    };
    expect(sortItems(mine, sortBlock(mine), answers)).toEqual([
      'My friend’s worry',
      'Mum’s health',
    ]);
    const without = { ...answers, carrying: choose('friend') };
    expect(sortItems(mine, sortBlock(mine), without)).toEqual(['My friend’s worry']);
  });

  it('shows what they keep, share and set down in boxes', () => {
    const answers: ExerciseAnswers = {
      carrying: { kind: 'choice', optionIds: ['friend', 'deadline', 'project'] },
      sorted: place([
        ['My friend’s worry', 'yours'],
        ['The team deadline', 'ours'],
        ['My own project', 'mine'],
      ]),
    };
    const block = mine.screens.flatMap((s) => s.blocks).find((b) => b.type === 'boxes');
    const boxes = block?.type === 'boxes' ? block.boxes : [];
    expect(boxes.map((b) => [b.label, boxItems(mine, b, answers)])).toEqual([
      ['I keep', ['My own project', 'The team deadline (shared)']],
      ['I set down', ['My friend’s worry']],
    ]);
  });

  it('drops a design whose sort or pick reads something that does not exist', () => {
    const raw = () =>
      JSON.parse(
        readFileSync(
          join(__dirname, '../../../cms/scripts/reflection-designs/responsibility-audit.json'),
          'utf8',
        ),
      ).design as { screens: { id: string; blocks: { from?: unknown }[] }[] };
    const badSort = raw();
    badSort.screens.find((s) => s.id === 'sort')!.blocks[0]!.from = ['nope'];
    expect(parseReflectionDesign(badSort)).toBeNull();
    const badPick = raw();
    badPick.screens.find((s) => s.id === 'feel')!.blocks[0]!.from = 'nope';
    expect(parseReflectionDesign(badPick)).toBeNull();
  });
});

describe('the member’s own words on the card', () => {
  it('uses what they wrote for “Write my own”, and nothing when it is blank', () => {
    const scan = load('capacity-signal-scan');
    const value = (a: ExerciseAnswers) =>
      buildCard(scan, a).rows.find((r) => r.label === 'My one small thing')?.value;
    expect(value({ small: choose('own'), 'small-own': write('Walk home') })).toBe('Walk home');
    expect(value({ small: choose('own') })).toBeUndefined();
    expect(value({ small: choose('say-no'), 'small-own': write('Walk home') })).toBe(
      'Say no to one thing',
    );
  });

  it('keeps written words in the main row, with or without a choice', () => {
    const limit = load('limit-translation-practice');
    const rows = (a: ExerciseAnswers) =>
      Object.fromEntries(buildCard(limit, a).rows.map((r) => [r.label, r.value]));
    expect(
      rows({
        signal: choose('fog'),
        where: choose('eyes'),
        message: choose('slow'),
        'message-own': write('I need rest.'),
      }),
    ).toMatchObject({
      'The signal': 'Brain fog, behind my eyes',
      'It’s telling me': 'Slow down. I need rest.',
    });
    expect(rows({ signal: choose('fog'), 'message-own': write('rest') })).toMatchObject({
      'The signal': 'Brain fog',
      'It’s telling me': 'Rest',
    });
  });
});

/** The examples Caroline wrote on her screens, rebuilt from the same answers. */
describe('the cards read as they do in the document', () => {
  const many = (...optionIds: string[]) => ({ kind: 'choice' as const, optionIds });
  const rowsOf = (d: ReflectionDesign, a: ExerciseAnswers) =>
    Object.fromEntries(buildCard(d, a).rows.map((r) => [r.label, r.value]));

  const mapping = load('protective-pattern-mapping')!;
  const mapped: ExerciseAnswers = {
    character: write('The Planner.'),
    where: choose('shoulders'),
    needed: write('To know mistakes were allowed.'),
    costs: many('rest', 'joy', 'something-else'),
    plan: write('let them drop and breathe out slowly.'),
  };
  const maps = [mapFrom(mapping, mapped)!];

  it('Protective Pattern Mapping: uses their name for the pattern throughout', () => {
    const card = buildCard(mapping, mapped);
    expect(card.quote).toBe(
      '“When I feel The Planner in my shoulders, I’ll let them drop and breathe out slowly.”',
    );
    expect(card.closingLine).toBe(
      'The Planner kept you safe. You can respect it and still choose differently.',
    );
    expect(buildCard(mapping, {}).closingLine).toMatch(/^This pattern kept you safe/);
    expect(quickItems(mapping, quickMemory(mapping, mapped))).toEqual([
      '1. Notice where you feel it: The Planner, in your shoulders.',
      '2. Make your gesture and breathe out slowly.',
      '3. Say: “That’s The Planner. It’s trying to keep me safe.”',
    ]);
    expect(quickItems(mapping, {})).toEqual(mapping.quick!.fallbackItems);
  });

  it('keeps their maps, newest first, and ignores anything it cannot read', () => {
    expect(maps).toEqual([
      { name: 'The Planner', needed: 'To know mistakes were allowed.', costs: ['Rest', 'Joy'] },
    ]);
    expect(mapFrom(mapping, {})).toBeNull();
    const two = addMap(maps, { name: 'The Peacekeeper', needed: null, costs: [] });
    expect(two.map((m) => m.name)).toEqual(['The Peacekeeper', 'The Planner']);
    expect(addMap(two, { name: 'the planner', needed: null, costs: [] })).toHaveLength(2);
    expect(parseMaps(JSON.parse(JSON.stringify(two)))).toEqual(two);
    expect(parseMaps('nonsense')).toEqual([]);
    expect(parseMaps([{ needed: 'x' }, null])).toEqual([]);
  });

  it('Thank the Protector: starts from the map and writes the letter', () => {
    const d = withMaps(load('thank-the-protector')!, maps);
    const given: ExerciseAnswers = {
      protector: choose('map-0'),
      where: choose('shoulders'),
      thanks: many('judged', 'school'),
      fear: choose('trouble'),
      reassure: many('mistakes', 'work-hard'),
    };
    const a = withMapAnswers(d, given, maps);
    const at = (id: string) => d.screens.find((s) => s.id === id)!;
    const list = at('find').blocks[0]!;
    expect(list.type === 'choice' && list.options.map((o) => o.label)).toEqual([
      'The Planner · from your map',
      'One I haven’t mapped yet',
    ]);
    const thanks = at('thank').blocks.find((b) => b.type === 'card')!;
    expect(thanks.type === 'card' && fillTemplate(d, thanks.title, a)).toBe(
      '“Thank you, Planner, for keeping me from being judged, and for getting me through school.”',
    );
    expect(fillTemplate(d, '{map-needed}', a)).toBe('To know mistakes were allowed.');
    expect(fillTemplate(d, at('notice').heading, a)).toBe('How do your shoulders feel now?');
    expect(fillTemplate(d, at('notice').heading, { where: choose('jaw') })).toBe(
      'How does your jaw feel now?',
    );
    const card = buildCard(d, a);
    expect(card.eyebrow).toBe('My letter to The Planner');
    expect(card.quote).toBe(
      '“Thank you, Planner. Mistakes are allowed now. You don’t have to work so hard.”',
    );
    expect(rowsOf(d, a)['It kept me from']).toBe('Being judged');
    expect(quickItems(d, quickMemory(d, a))[2]).toBe(
      '3. Say: “Thank you, Planner. Mistakes are allowed now.”',
    );
  });

  it('keeps a mapped name as words, since the list can change before the next visit', () => {
    const tool = load('thank-the-protector')!;
    const d = withMaps(tool, maps);
    const kept = followUpMemory(d, {
      protector: choose('map-0'),
      moment: write('Before Thursday’s deadline'),
    })!;
    expect(kept.protector).toEqual(write('The Planner'));
    expect(fillTemplate(tool, tool.followUp!.heading, kept)).toBe(
      'You planned to thank The Planner: before Thursday’s deadline.',
    );
  });

  it('with no map, opens the naming box and hides everything that comes from a map', () => {
    const d = withMaps(load('thank-the-protector')!, []);
    const a = { ...startingAnswers(d), 'protector-own': write('The Guard') };
    expect(a.protector).toEqual(choose('new'));
    expect(buildCard(d, a).eyebrow).toBe('My letter to The Guard');
    expect(fillTemplate(d, '{map-needed}', withMapAnswers(d, a, []))).toBeNull();
    expect(startingAnswers(load('cost-and-gift-inventory')!)).toEqual({});
  });

  it('The Cost and Gift Inventory: ticks the map’s costs, and says both are true', () => {
    const d = withMaps(load('cost-and-gift-inventory')!, maps);
    const chosen: ExerciseAnswers = { protection: choose('map-0'), gifts: many('ready') };
    const a = prefillFromMap(d, 'costs', chosen, maps);
    expect(a.costs).toEqual(many('rest', 'joy'));
    expect(buildCard(d, a).quote).toBe(
      '“The Planner kept me ready. It also cost me rest and joy. Both are true.”',
    );
    const gifts = d.screens.find((s) => s.id === 'gifts')!.blocks.find((b) => b.type === 'card')!;
    expect(
      gifts.type === 'card' &&
        fillTemplate(d, gifts.title, { ...a, gifts: many('predictability', 'ready') }),
    ).toBe('“The Planner gave me predictability, and it made sure I was ready.”');
    // Their own answer is never overwritten, and another name starts the costs again.
    const mine = { ...chosen, costs: many('play') };
    expect(prefillFromMap(d, 'costs', mine, maps).costs).toEqual(many('play'));
    expect(giveAnswer(d, mine, 'protection', choose('control')).costs).toBeUndefined();
    expect(buildCard(d, { ...a, protection: choose('control') }).quote).toMatch(
      /^“Needing to be in control kept me ready\./,
    );
  });

  it('The Softening Question: “From 7 to 6.” only when the number dropped', () => {
    const d = withMaps(load('softening-question')!, maps);
    const a = { protection: choose('map-0'), 'strength-before': choose('7') };
    const pair: [string, string] = ['strength-after', 'strength-before'];
    expect(isLower(d, pair, { ...a, 'strength-after': choose('6') })).toBe(true);
    expect(isLower(d, pair, { ...a, 'strength-after': choose('7') })).toBe(false);
    expect(isLower(d, pair, { ...a, 'strength-after': choose('10') })).toBe(false);
    expect(isLower(d, pair, a)).toBe(false);
    expect(buildCard(d, a).eyebrow).toBe('What helps The Planner soften');
    expect(buildCard(d, a).closingLine).toBe(
      'Thank The Planner for trying to keep you safe today.',
    );
  });

  it('The Daily Choice Check-In: one thing can be chosen and “had to”', () => {
    const d = load('daily-choice-check-in')!;
    let sorted = placeItem(undefined, 'Walk at lunch', 'chose', true);
    sorted = placeItem(sorted, 'Call with Mum', 'chose', true);
    sorted = placeItem(sorted, 'Call with Mum', 'had-to', true);
    const a: ExerciseAnswers = {
      day: write('Walk at lunch, call with Mum, late emails.'),
      sorted,
      again: write('A walk at lunch.'),
      could: choose('smaller'),
      which: write('late emails'),
    };
    expect(itemsInGroup(d, 'had-to', a)).toEqual(['Call with Mum']);
    const card = buildCard(d, a);
    expect(card.quote).toBe('“Tomorrow I’ll choose a walk at lunch again.”');
    expect(rowsOf(d, a)).toEqual({
      'I truly chose': 'Walk at lunch · Call with Mum',
      'I’ll make smaller': 'Late emails',
    });
    expect(placeItem(sorted, 'Call with Mum', 'had-to', true)).toEqual({
      kind: 'sort',
      placed: [
        { item: 'Walk at lunch', group: 'chose' },
        { item: 'Call with Mum', group: 'chose' },
      ],
    });
  });

  it('Capacity Signal Scan: counts signals, not “Nothing I notice” or “No change”', () => {
    const d = load('capacity-signal-scan')!;
    const a: ExerciseAnswers = {
      body: many('tired', 'tense', 'nothing'),
      mind: many('foggy'),
      people: many('no-change'),
      doing: many('rushing'),
    };
    expect(recapItems(d, ['body', 'mind', 'people', 'doing'], a)).toEqual([
      'Tired',
      'Tense',
      'Foggy',
      'Rushing',
    ]);
    expect(rowsOf(d, { body: many('tired', 'tense') }).Body).toBe('Tired · Tense');
  });

  it('Borrowed Calm Scan: the quick version uses their gesture', () => {
    const d = load('borrowed-calm-scan')!;
    const saved = quickMemory(d, { gesture: choose('chest'), who: write('Sam') });
    expect(quickItems(d, saved)[1]).toBe('2. Make your gesture: your hand on your chest.');
    expect(saved).toEqual({ gesture: choose('chest'), who: write('Sam') });
    expect(quickItems(d, {})[1]).toBe('2. Make your gesture.');
  });

  it('Mine, Yours, Ours: a card with no heading quote still shares “I’ll say”', () => {
    const d = load('mine-yours-ours')!;
    expect(buildCard(d, {}).quote).toBeNull();
    expect(cardText(d, 'Mine, Yours, Ours', {})).toBe(
      'Mine, Yours, Ours\n\nI’ll say\n“I can care about you without carrying this for you.”',
    );
  });

  it('The Limit Translation Practice: noticing counts as the adjustment', () => {
    const d = load('limit-translation-practice')!;
    const a = { message: choose('care'), adjustment: choose('noticing') };
    expect(rowsOf(d, a)['My adjustment']).toBe('Noticing the signal');
    expect(fillTemplate(d, d.followUp!.heading, a)).toBe(
      'Your signal said: I need care. You planned to notice the signal.',
    );
  });

  it('reports text the app would silently leave out for being too long', () => {
    const raw = JSON.parse(JSON.stringify(fixture.design)) as { start: { meta: string } };
    expect(droppedText(raw, parseReflectionDesign(raw)!)).toEqual([]);
    raw.start.meta = 'x'.repeat(500);
    expect(droppedText(raw, parseReflectionDesign(raw)!)).toEqual([raw.start.meta]);
  });
});
