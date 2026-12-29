import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, Share, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { Feather, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  addMap,
  buildCard,
  cardText,
  fillOr,
  fillTemplate,
  followUpMemory,
  giveAnswer,
  hasTokens,
  isLower,
  boxItems,
  hiddenTextIds,
  itemsInGroup,
  mainScreens,
  mapFrom,
  nextScreenId,
  parseMaps,
  placeItem,
  prefillFromMap,
  quickItems,
  quickMemory,
  recapItems,
  REFLECTION_JOURNAL_TEXT,
  REFLECTION_SCREEN_TEXT as T,
  REFLECTION_TEXT,
  sortItems,
  START,
  startingAnswers,
  stepPosition,
  toggleBlockChoice,
  withMapAnswers,
  withMaps,
  type ExerciseAnswer,
  type ExerciseAnswers,
  type GuidedExercise,
  type ReflectionDesign,
  type ScreenBlock,
} from '@tnsi/core';
import { ThemedText } from '@/components';
import { useApiClient } from '@/hooks/useApiClient';
import { stepBack } from '@/lib/practices-back';
import { getPalette } from '@/theme/active';
import { colors, radius, spacing, createStyles, fontFamily } from '@/theme';
import { JournalSave } from './ExerciseRunner';

type Phase =
  | { kind: 'followUp' }
  | { kind: 'start' }
  | { kind: 'screen'; id: string }
  | { kind: 'quick' }
  | { kind: 'card' };

/**
 * What is kept from a saved card, on this device only and under the member's own id, so nobody else who
 * signs in here is shown it: the answers for the "Last time" screen, those the quick version uses, and
 * the patterns named in Protective Pattern Mapping, which other tools list as "from your map".
 */
const keptKeys = (userId: string | null | undefined, slug: string) => ({
  followUp: `reflection-followup.${userId ?? 'none'}.${slug}`,
  quick: `reflection-quick.${userId ?? 'none'}.${slug}`,
  maps: `reflection-maps.${userId ?? 'none'}`,
});

function readKept(key: string): unknown {
  try {
    const raw = SecureStore.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

function readAnswers(key: string): ExerciseAnswers | null {
  const kept = readKept(key);
  return kept && typeof kept === 'object' ? (kept as ExerciseAnswers) : null;
}

function keep(key: string, value: unknown) {
  SecureStore.setItemAsync(key, JSON.stringify(value)).catch(() => undefined);
}

/**
 * A reflection tool drawn from Caroline's mock-ups: a start screen listing the steps, numbered step
 * screens with Pause and "Too much? Stop here", a shorter path and a 30-second version where the tool
 * has them, the summary card with Save to My patterns (the member's journal) and Share it, and a
 * "Last time" screen the next time the tool is opened after a save. Colours follow the app's theme.
 *
 * Privacy as before: answers stay in memory; only completion is recorded, unless the member saves.
 */
export function ReflectionScreens({
  exercise,
  design: tool,
}: {
  exercise: GuidedExercise;
  design: ReflectionDesign;
}) {
  const router = useRouter();
  const api = useApiClient();
  const { userId } = useAuth();
  const keys = keptKeys(userId, exercise.slug);
  const [remembered] = useState(() => (tool.followUp ? readAnswers(keys.followUp) : null));
  const [forQuick] = useState(() => (tool.quick ? readAnswers(keys.quick) : null) ?? {});
  const [maps] = useState(() => parseMaps(readKept(keys.maps)));
  const design = useMemo(() => withMaps(tool, maps), [tool, maps]);
  const [phase, setPhase] = useState<Phase>(
    remembered && design.followUp ? { kind: 'followUp' } : { kind: 'start' },
  );
  const [history, setHistory] = useState<Phase[]>([]);
  const [paused, setPaused] = useState(false);
  const [given, setAnswers] = useState<ExerciseAnswers>(() => startingAnswers(design));
  const answers = withMapAnswers(design, given, maps);
  // Kept here so that a countdown carries on from where it was after Pause.
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const recorded = useRef(false);
  const scrollRef = useRef<ScrollView>(null);

  const phaseKey = phase.kind === 'screen' ? `screen-${phase.id}` : phase.kind;
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [phaseKey, paused]);

  const apiRef = useRef(api);
  useEffect(() => {
    apiRef.current = api;
  });
  const recordCompletion = () => {
    if (recorded.current) return;
    recorded.current = true;
    void apiRef.current
      .post(`/api/v1/practices/exercise/${exercise.slug}/complete`, {
        completed: true,
        progressPct: 1,
      })
      .catch(() => {});
  };
  useEffect(() => {
    if (phase.kind === 'card') recordCompletion();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recorded once, guarded by the ref
  }, [phase.kind]);

  const go = (to: Phase) => {
    setHistory((h) => [...h, phase]);
    setPhase(to);
  };
  const back = () => {
    if (history.length === 0) return stepBack(router);
    setPhase(history[history.length - 1]!);
    setHistory((h) => h.slice(0, -1));
  };
  const exit = () => stepBack(router);
  const setAnswer = (key: string, a: ExerciseAnswer) =>
    setAnswers((p) => giveAnswer(design, p, key, a));
  const goToScreen = (id: string) => {
    setAnswers((p) => prefillFromMap(design, id, p, maps));
    go({ kind: 'screen', id });
  };
  const goNext = (from: string) => {
    const to = nextScreenId(design, from, answers);
    if (to === START) {
      // "Finish for today": back to the start screen, as if newly opened.
      setHistory([]);
      setPhase({ kind: 'start' });
    } else if (to === 'card') go({ kind: 'card' });
    else goToScreen(to);
  };

  const firstScreen = mainScreens(design)[0]!;

  if (paused) {
    return <PauseScreen onResume={() => setPaused(false)} onStop={exit} />;
  }

  const screen = phase.kind === 'screen' ? design.screens.find((s) => s.id === phase.id) : null;
  const position = screen ? stepPosition(design, screen.id) : null;

  let footer: React.ReactNode = null;
  let body: React.ReactNode = null;
  let header: React.ReactNode = null;

  if (phase.kind === 'start') {
    header = <Header onBack={back} />;
    body = <StartBody exercise={exercise} design={design} />;
    footer = (
      <>
        <GoldButton label={T.begin} onPress={() => goToScreen(firstScreen.id)} />
        {design.quick && design.start.quickLink ? (
          <LinkText label={design.start.quickLink} onPress={() => go({ kind: 'quick' })} center />
        ) : null}
      </>
    );
  } else if (phase.kind === 'followUp' && design.followUp && remembered) {
    header = <Header onBack={exit} label={T.shownNextTime} onPause={() => setPaused(true)} />;
    const heading = fillTemplate(design, design.followUp.heading, remembered);
    body = (
      <>
        <Eyebrow text={design.followUp.eyebrow} />
        <ThemedText variant="heading" style={styles.screenHeading} accessibilityRole="header">
          {heading ?? exercise.title}
        </ThemedText>
        <Blocks
          blocks={design.followUp.blocks}
          design={design}
          answers={answers}
          onAnswer={setAnswer}
        />
      </>
    );
    footer = (
      <GoldButton
        label={T.continue}
        onPress={() => {
          // Asked once: the follow-up is not shown again until a new card is saved.
          SecureStore.deleteItemAsync(keys.followUp).catch(() => undefined);
          setHistory([]);
          setPhase({ kind: 'start' });
        }}
      />
    );
  } else if (screen) {
    header = (
      <Header
        onBack={back}
        label={position ? T.stepOf(position.n, position.total) : screen.headerLabel}
        onPause={() => setPaused(true)}
        progress={position ?? undefined}
      />
    );
    const isLast = nextScreenId(design, screen.id, answers) === 'card';
    body = (
      <>
        {position?.n === 1 && design.opener ? (
          <Cue icon="breath" lead={null} text={design.opener} style={styles.openerGap} />
        ) : null}
        {screen.eyebrow ? <Eyebrow text={screen.eyebrow} /> : null}
        <ThemedText variant="heading" style={styles.screenHeading} accessibilityRole="header">
          {fillTemplate(design, screen.heading, answers) ??
            screen.headingFallback ??
            screen.heading}
        </ThemedText>
        <Blocks
          key={screen.id}
          blocks={screen.blocks}
          design={design}
          answers={answers}
          onAnswer={setAnswer}
          secondsLeft={secondsLeft}
          onTick={setSecondsLeft}
        />
        {screen.skipLabel ? (
          <LinkText label={screen.skipLabel} onPress={() => goNext(screen.id)} />
        ) : (
          <LinkText label={T.tooMuch} onPress={() => setPaused(true)} />
        )}
      </>
    );
    footer = (
      <>
        <GoldButton
          label={screen.nextLabel ?? (isLast ? design.card.buttonLabel : T.next)}
          onPress={() => goNext(screen.id)}
        />
        {screen.secondary ? (
          <OutlineButton
            label={screen.secondary.label}
            onPress={() => goToScreen(screen.secondary!.goto)}
          />
        ) : null}
      </>
    );
  } else if (phase.kind === 'quick' && design.quick) {
    const quick = design.quick;
    header = <Header onBack={back} label={quick.headerLabel} onPause={() => setPaused(true)} />;
    body = (
      <>
        {quick.eyebrow ? <Eyebrow text={quick.eyebrow} /> : null}
        <ThemedText variant="heading" style={styles.screenHeading} accessibilityRole="header">
          {quick.heading}
        </ThemedText>
        {quickItems(design, forQuick).map((item) => (
          <Cue key={item} icon="breath" lead={null} text={item} />
        ))}
        <Blocks
          blocks={quick.blocks}
          design={design}
          answers={{ ...forQuick, ...answers }}
          onAnswer={setAnswer}
        />
      </>
    );
    footer = (
      <GoldButton
        label={T.done}
        onPress={() => {
          recordCompletion();
          exit();
        }}
      />
    );
  } else {
    body = (
      <CardBody
        exercise={exercise}
        design={design}
        answers={answers}
        onAnswer={setAnswer}
        onNextStep={(slug) => router.replace(`/practices/exercise/${slug}`)}
        onSaved={() => {
          const forNextTime = followUpMemory(design, answers);
          if (forNextTime) keep(keys.followUp, forNextTime);
          if (design.quick) keep(keys.quick, quickMemory(design, answers));
          const map = mapFrom(design, answers);
          if (map) keep(keys.maps, addMap(parseMaps(readKept(keys.maps)), map));
        }}
      />
    );
    footer = <LinkText label={T.done} onPress={exit} center />;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      {header}
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {body}
      </ScrollView>
      <View style={styles.footer}>{footer}</View>
    </SafeAreaView>
  );
}

/* ------------------------------------------------------------------ screens */

function StartBody({ exercise, design }: { exercise: GuidedExercise; design: ReflectionDesign }) {
  const steps = mainScreens(design);
  return (
    <>
      {design.start.eyebrow ? <Eyebrow text={design.start.eyebrow} /> : null}
      <ThemedText variant="display" accessibilityRole="header">
        {exercise.title}
      </ThemedText>
      {design.start.meta ? (
        <ThemedText variant="caption" style={styles.gapXs}>
          {design.start.meta}
        </ThemedText>
      ) : null}
      <View style={[styles.outlinedCard, styles.gapMd]}>
        <ThemedText variant="body" color={colors.navy} style={styles.italicSerif}>
          {design.start.tagline}
        </ThemedText>
      </View>
      <Eyebrow text={T.whenToUse} style={styles.gapMd} />
      <ThemedText variant="caption" color={colors.navy}>
        {design.start.whenToUse}
      </ThemedText>
      <View style={styles.gapSm}>
        {steps.map((s, i) => (
          <View key={s.id} style={styles.outlineRow}>
            <View style={styles.outlineNumber}>
              <ThemedText variant="caption" color={colors.navy}>
                {String(i + 1)}
              </ThemedText>
            </View>
            <View style={styles.flex}>
              <ThemedText variant="caption" color={colors.navy} style={styles.bold}>
                {s.outlineTitle ?? s.heading}
              </ThemedText>
              {s.outlineHint ? <ThemedText variant="caption">{s.outlineHint}</ThemedText> : null}
            </View>
          </View>
        ))}
      </View>
      <ThemedText variant="caption" style={styles.gapSm}>
        {design.start.privateLine ?? T.private}
      </ThemedText>
    </>
  );
}

function CardBody({
  exercise,
  design,
  answers,
  onAnswer,
  onNextStep,
  onSaved,
}: {
  exercise: GuidedExercise;
  design: ReflectionDesign;
  answers: ExerciseAnswers;
  onAnswer: (key: string, a: ExerciseAnswer) => void;
  onNextStep: (slug: string) => void;
  onSaved: () => void;
}) {
  const card = buildCard(design, answers);
  const [whyOpen, setWhyOpen] = useState(false);
  const share = answers['share-with'];
  const text = cardText(design, exercise.title, answers);

  return (
    <>
      <Eyebrow text={card.eyebrow} />
      <View style={styles.summaryCard}>
        {card.quote ? (
          <ThemedText variant="heading" color={colors.navy}>
            {card.quote}
          </ThemedText>
        ) : null}
        {card.quote && card.rows.length > 0 ? <View style={styles.divider} /> : null}
        <View style={styles.cardRows}>
          {card.rows.map((row, i) => (
            <View
              key={row.label}
              style={[
                styles.cardRow,
                row.width === 'half' && styles.cardHalf,
                row.width === 'third' && styles.cardThird,
                // A line under rows that sit side by side.
                !row.width && !!card.rows[i - 1]?.width && styles.cardRowRuled,
              ]}
            >
              <ThemedText variant="caption" color={colors.bronze} style={styles.upper}>
                {row.label}
              </ThemedText>
              <ThemedText variant="caption" color={colors.navy}>
                {row.width === 'third' ? row.value.split(' · ').join('\n') : row.value}
              </ThemedText>
            </View>
          ))}
        </View>
      </View>
      {card.closingLine ? (
        <ThemedText variant="body" color={colors.navy} style={[styles.italicSerif, styles.gapSm]}>
          {card.closingLine}
        </ThemedText>
      ) : null}

      {exercise.whyThisWorks ? (
        <View style={styles.whyBlock}>
          <Pressable
            onPress={() => setWhyOpen((v) => !v)}
            accessibilityRole="button"
            accessibilityState={{ expanded: whyOpen }}
            style={styles.rowBetween}
          >
            <ThemedText variant="caption" color={colors.navy} style={styles.bold}>
              {T.whyThisWorks}
            </ThemedText>
            <Feather
              name={whyOpen ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={colors.bronze}
            />
          </Pressable>
          {whyOpen ? (
            <ThemedText variant="caption" style={styles.gapSm}>
              {exercise.whyThisWorks}
            </ThemedText>
          ) : null}
        </View>
      ) : null}

      {design.card.nextStep ? (
        <Pressable
          onPress={() => onNextStep(design.card.nextStep!.slug)}
          accessibilityRole="link"
          accessibilityLabel={`${T.goodNextStep}: ${design.card.nextStep.label}`}
          style={[styles.nextStep, styles.rowBetween]}
        >
          <View>
            <ThemedText variant="caption">{T.goodNextStep}</ThemedText>
            <ThemedText variant="caption" color={colors.navy} style={styles.bold}>
              {design.card.nextStep.label}
            </ThemedText>
          </View>
          <Feather name="chevron-right" size={16} color={colors.bronze} />
        </Pressable>
      ) : null}

      {design.card.shareLabel ? null : (
        <>
          <Eyebrow text={T.shareWith} style={styles.gapLg} />
          <Chips
            layout="grid"
            options={T.shareOptions.map((o) => ({ ...o, short: null, goto: null }))}
            selected={share?.kind === 'choice' ? share.optionIds : []}
            onPick={(id) =>
              onAnswer('share-with', {
                kind: 'choice',
                optionIds: share?.kind === 'choice' && share.optionIds.includes(id) ? [] : [id],
              })
            }
          />
        </>
      )}
      <View style={styles.gapSm}>
        <JournalSave
          entry={{
            title: exercise.title.slice(0, 200),
            content: text.slice(0, 20_000),
            promptId: exercise.slug,
            promptText: exercise.title,
          }}
          labels={{
            save: T.save,
            saving: T.saving,
            saved: T.saved,
            failed: T.saveFailed,
            open: REFLECTION_JOURNAL_TEXT.open,
          }}
          onSaved={onSaved}
          SaveButton={GoldButton}
        />
      </View>
      <View style={styles.gapSm} />
      <OutlineButton
        label={design.card.shareLabel ?? T.share}
        icon="share"
        onPress={() => void Share.share({ message: text }).catch(() => undefined)}
      />
      <ThemedText variant="caption" style={styles.gapLg}>
        {REFLECTION_TEXT.footer}
      </ThemedText>
    </>
  );
}

function PauseScreen({ onResume, onStop }: { onResume: () => void; onStop: () => void }) {
  const p = T.pauseScreen;
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      <ScrollView contentContainerStyle={[styles.content, styles.pauseContent]}>
        <ThemedText variant="label" color={colors.bronze} style={[styles.upper, styles.center]}>
          {p.eyebrow}
        </ThemedText>
        <ThemedText
          variant="display"
          style={[styles.center, styles.gapSm]}
          accessibilityRole="header"
        >
          {p.heading}
        </ThemedText>
        <ThemedText variant="caption" style={[styles.center, styles.gapSm]}>
          {p.sub}
        </ThemedText>
        <View style={styles.breathOuter} accessible={false}>
          <View style={styles.breathMiddle}>
            <View style={styles.breathInner} />
          </View>
        </View>
        <ThemedText variant="body" color={colors.navy} style={[styles.center, styles.bold]}>
          {p.breath}
        </ThemedText>
        <ThemedText variant="caption" style={[styles.center, styles.gapXs]}>
          {p.body}
        </ThemedText>
        <ThemedText variant="caption" style={[styles.center, styles.gapLg]}>
          {p.support}
        </ThemedText>
      </ScrollView>
      <View style={styles.footer}>
        <GoldButton label={p.resume} onPress={onResume} />
        <LinkText label={p.stop} onPress={onStop} center />
      </View>
    </SafeAreaView>
  );
}

/* ------------------------------------------------------------------- blocks */

function Blocks({
  blocks,
  design,
  answers,
  onAnswer,
  secondsLeft = null,
  onTick,
}: {
  blocks: ScreenBlock[];
  design: ReflectionDesign;
  answers: ExerciseAnswers;
  onAnswer: (key: string, a: ExerciseAnswer) => void;
  secondsLeft?: number | null;
  onTick?: (secondsLeft: number) => void;
}) {
  const hidden = hiddenTextIds(blocks, answers);
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'cue':
            return <Cue key={i} icon={b.icon} lead={b.lead} text={b.text} />;
          case 'note': {
            // A note may use answers ("Before, you said {strength-before}."); it is left out until
            // they are given, rather than shown with a gap.
            const text = hasTokens(b.text) ? fillTemplate(design, b.text, answers) : b.text;
            if (!text) return null;
            if (b.heading) {
              return (
                <ThemedText
                  key={i}
                  variant="heading"
                  style={styles.gapMd}
                  accessibilityRole="header"
                >
                  {text}
                </ThemedText>
              );
            }
            return (
              <ThemedText key={i} variant="caption" style={styles.gapSm}>
                {text}
              </ThemedText>
            );
          }
          case 'card': {
            const title = fillOr(design, b.title, b.fallback, answers);
            if (!title || (b.ifLower && !isLower(design, b.ifLower, answers))) return null;
            return (
              <View key={i} style={[styles.outlinedCard, styles.gapSm]}>
                <ThemedText variant="body" color={colors.navy} style={styles.serif}>
                  {title}
                </ThemedText>
                {b.body ? (
                  <ThemedText variant="caption" style={styles.gapXs}>
                    {b.body}
                  </ThemedText>
                ) : null}
              </View>
            );
          }
          case 'choice': {
            const a = answers[b.id];
            return (
              <View key={b.id} style={styles.gapSm}>
                {b.label ? <Eyebrow text={b.label} /> : null}
                <Chips
                  layout={b.layout}
                  options={b.options}
                  selected={a?.kind === 'choice' ? a.optionIds : []}
                  onPick={(id) => onAnswer(b.id, toggleBlockChoice(b, a, id))}
                  multiple={b.multiple}
                />
              </View>
            );
          }
          case 'sort':
            return (
              <SortList
                key={b.id}
                block={b}
                design={design}
                answers={answers}
                onAnswer={onAnswer}
              />
            );
          case 'boxes': {
            const boxes = b.boxes.map((x) => ({
              label: x.label,
              items: boxItems(design, x, answers),
            }));
            if (boxes.every((x) => x.items.length === 0)) return null;
            return (
              <View key={i} style={[styles.boxRow, styles.gapSm]}>
                {boxes.map((x) => (
                  <View key={x.label} style={[styles.outlinedCard, styles.flex]}>
                    <Eyebrow text={x.label} style={styles.boxLabel} />
                    {x.items.map((item) => (
                      <ThemedText key={item} variant="caption" color={colors.navy}>
                        {item}
                      </ThemedText>
                    ))}
                  </View>
                ))}
              </View>
            );
          }
          case 'pick': {
            const items = itemsInGroup(design, b.from, answers);
            const options = [...items, ...(b.none ? [b.none] : [])];
            if (options.length === 0) return null;
            const a = answers[b.id];
            const chosen = a?.kind === 'text' ? a.text : '';
            return (
              <View key={b.id} style={styles.gapSm}>
                {b.label ? <Eyebrow text={b.label} /> : null}
                <Chips
                  layout="list"
                  options={options.map((label) => ({ id: label, label }))}
                  selected={[chosen]}
                  onPick={(label) =>
                    onAnswer(b.id, { kind: 'text', text: label === chosen ? '' : label })
                  }
                />
              </View>
            );
          }
          case 'recap': {
            const items = recapItems(design, b.from, answers);
            if (items.length === 0) return null;
            const line = items.length === 1 ? b.one : b.many;
            return (
              <View key={i} style={styles.recap}>
                <ThemedText variant="caption" color={colors.navy} style={styles.bold}>
                  {line.replace('{n}', String(items.length))}
                </ThemedText>
                <View style={styles.recapItems}>
                  {items.map((item) => (
                    <View key={item} style={styles.recapItem}>
                      <ThemedText variant="caption" color={colors.navy}>
                        {item}
                      </ThemedText>
                    </View>
                  ))}
                </View>
              </View>
            );
          }
          case 'answers': {
            const options = b.from.flatMap(
              (key) => fillTemplate(design, `{${key}}`, answers) ?? [],
            );
            if (options.length === 0) return null;
            const a = answers[b.id];
            const chosen = a?.kind === 'text' ? a.text : '';
            return (
              <View key={b.id} style={styles.gapSm}>
                {b.label ? <Eyebrow text={b.label} /> : null}
                <Chips
                  layout="grid"
                  options={[...new Set(options)].map((label) => ({ id: label, label }))}
                  selected={[chosen]}
                  onPick={(label) =>
                    onAnswer(b.id, { kind: 'text', text: label === chosen ? '' : label })
                  }
                />
              </View>
            );
          }
          case 'timer':
            return (
              <Countdown key={i} now={secondsLeft ?? b.seconds} body={b.body} onTick={onTick} />
            );
          case 'text': {
            if (hidden.includes(b.id)) return null;
            const a = answers[b.id];
            const label = b.label ? fillOr(design, b.label, b.labelFallback, answers) : null;
            return (
              <View key={b.id} style={styles.gapSm}>
                {label ? <ThemedText variant="caption">{label}</ThemedText> : null}
                <TextInput
                  multiline={b.multiline}
                  maxLength={2000}
                  value={a?.kind === 'text' ? a.text : ''}
                  onChangeText={(text) => onAnswer(b.id, { kind: 'text', text })}
                  placeholder={b.placeholder ?? ''}
                  placeholderTextColor={colors.charcoal + 'B0'}
                  accessibilityLabel={label ?? b.placeholder ?? 'Your answer'}
                  textAlignVertical="top"
                  style={[styles.input, b.multiline && styles.inputMultiline]}
                />
              </View>
            );
          }
        }
      })}
    </>
  );
}

/**
 * One line per thing the member listed, each with a button per group. If they listed nothing, the
 * question they skipped is asked here first, so the step is never empty.
 */
function SortList({
  block,
  design,
  answers,
  onAnswer,
}: {
  block: Extract<ScreenBlock, { type: 'sort' }>;
  design: ReflectionDesign;
  answers: ExerciseAnswers;
  onAnswer: (key: string, a: ExerciseAnswer) => void;
}) {
  const items = sortItems(design, block, answers);
  // Decided once, so the box does not vanish at the first letter typed into it.
  const [askHere] = useState(items.length === 0);
  const a = answers[block.id];
  const placed = a?.kind === 'sort' ? a.placed : [];
  const source = askHere
    ? design.screens
        .flatMap((s) => s.blocks)
        .filter((b) => (b.type === 'text' || b.type === 'choice') && block.from.includes(b.id))
    : [];
  return (
    <>
      {source.length > 0 ? (
        <Blocks blocks={source} design={design} answers={answers} onAnswer={onAnswer} />
      ) : null}
      {block.byGroup
        ? items.length > 0 &&
          block.groups.map((group) => (
            <View key={group.id} style={styles.gapSm}>
              <Eyebrow text={group.label} />
              <Chips
                layout="grid"
                multiple
                options={items.map((item) => ({ id: item, label: item }))}
                selected={placed.filter((p) => p.group === group.id).map((p) => p.item)}
                onPick={(item) => onAnswer(block.id, placeItem(a, item, group.id, true))}
                describe={(label) => `${group.label}: ${label}`}
              />
            </View>
          ))
        : null}
      {(block.byGroup ? [] : items).map((item) => (
        <View key={item} style={styles.gapSm}>
          <ThemedText variant="caption" color={colors.navy} style={styles.bold}>
            {item}
          </ThemedText>
          <Chips
            layout="row"
            options={block.groups}
            selected={placed.filter((p) => p.item === item).map((p) => p.group)}
            onPick={(group) => onAnswer(block.id, placeItem(a, item, group))}
            describe={(label) => `${item}: ${label}`}
          />
        </View>
      ))}
    </>
  );
}

/** Counts down quietly while they write. It asks for nothing at zero and never moves them on. */
function Countdown({
  now,
  body,
  onTick,
}: {
  now: number;
  body: string | null;
  onTick?: (secondsLeft: number) => void;
}) {
  useEffect(() => {
    if (now <= 0 || !onTick) return;
    const timer = setTimeout(() => onTick(now - 1), 1000);
    return () => clearTimeout(timer);
  }, [now, onTick]);
  return (
    <View style={[styles.outlinedCard, styles.gapSm]}>
      <ThemedText variant="body" color={colors.navy} style={styles.serif}>
        {`${Math.floor(now / 60)}:${String(now % 60).padStart(2, '0')}`}
      </ThemedText>
      {body ? (
        <ThemedText variant="caption" style={styles.gapXs}>
          {body}
        </ThemedText>
      ) : null}
    </View>
  );
}

export function Chips({
  layout,
  options,
  selected,
  onPick,
  multiple = false,
  describe = (label) => label,
}: {
  layout: 'row' | 'grid' | 'list' | 'scale';
  options: { id: string; label: string; hint?: string | null }[];
  selected: string[];
  onPick: (id: string) => void;
  multiple?: boolean;
  /** What a screen reader says for an option, when its label needs more context. */
  describe?: (label: string) => string;
}) {
  return (
    <View
      style={
        layout === 'list' ? undefined : layout === 'scale' ? styles.chipScaleWrap : styles.chipWrap
      }
    >
      {options.map((o) => {
        const on = selected.includes(o.id);
        return (
          <Pressable
            key={o.id}
            onPress={() => onPick(o.id)}
            accessibilityRole={multiple ? 'checkbox' : 'radio'}
            accessibilityState={{ checked: on }}
            accessibilityLabel={describe(o.label)}
            style={[
              styles.chip,
              layout === 'row' && styles.chipRow,
              layout === 'grid' && styles.chipGrid,
              layout === 'list' && styles.chipList,
              layout === 'scale' && styles.chipScale,
              on && styles.chipOn,
            ]}
          >
            <ThemedText
              variant="caption"
              color={colors.navy}
              style={[layout === 'list' ? undefined : styles.center, on && styles.bold]}
            >
              {o.label}
            </ThemedText>
            {o.hint ? (
              <ThemedText
                variant="caption"
                color={colors.navy}
                style={[layout === 'list' ? undefined : styles.center, styles.optionHint]}
              >
                {o.hint}
              </ThemedText>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------- pieces (shared with SelfTalkScreens) */

export function Header({
  onBack,
  label,
  onPause,
  progress,
}: {
  onBack: () => void;
  label?: string | null;
  onPause?: () => void;
  progress?: { n: number; total: number };
}) {
  return (
    <View style={styles.header}>
      <View style={styles.rowBetween}>
        <Pressable
          onPress={onBack}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={T.back}
          style={styles.row}
        >
          <Feather name="chevron-left" size={18} color={colors.navy} />
          <ThemedText variant="caption" color={colors.navy}>
            {T.back}
          </ThemedText>
        </Pressable>
        <View style={styles.row}>
          {label ? (
            <ThemedText variant="caption" style={styles.headerLabel}>
              {label}
            </ThemedText>
          ) : null}
          {onPause ? (
            <Pressable
              onPress={onPause}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={T.pause}
              style={styles.pausePill}
            >
              <Feather name="pause" size={11} color={colors.bronze} />
              <ThemedText variant="caption" color={colors.navy}>
                {T.pause}
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      </View>
      {progress ? (
        <View
          style={styles.segments}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: progress.total, now: progress.n }}
        >
          {Array.from({ length: progress.total }, (_, i) => (
            <View key={i} style={[styles.segment, i < progress.n && styles.segmentOn]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function Eyebrow({ text, style }: { text: string; style?: object }) {
  return (
    <ThemedText variant="caption" color={colors.bronze} style={[styles.eyebrow, style]}>
      {text}
    </ThemedText>
  );
}

export function Cue({
  icon,
  lead,
  text,
  style,
}: {
  icon: 'breath' | 'move';
  lead: string | null;
  text: string;
  style?: object;
}) {
  return (
    <View style={[styles.cue, style]}>
      <MaterialCommunityIcons
        name={icon === 'move' ? 'human-handsdown' : 'record-circle-outline'}
        size={18}
        color={colors.bronze}
      />
      <ThemedText variant="caption" color={colors.navy} style={styles.flex}>
        {lead ? (
          <ThemedText
            variant="caption"
            color={colors.navy}
            style={styles.bold}
          >{`${lead} `}</ThemedText>
        ) : null}
        {text}
      </ThemedText>
    </View>
  );
}

export function GoldButton({
  label,
  onPress,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.gold, disabled && styles.dim, pressed && styles.pressed]}
    >
      <ThemedText variant="body" color={colors.navyDark} style={styles.bold}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function OutlineButton({
  label,
  onPress,
  icon,
}: {
  label: string;
  onPress: () => void;
  icon?: 'share';
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.outline, pressed && styles.pressed]}
    >
      {icon ? <Feather name="share" size={14} color={colors.navy} /> : null}
      <ThemedText variant="caption" color={colors.navy} style={styles.bold}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

export function LinkText({
  label,
  onPress,
  center = false,
}: {
  label: string;
  onPress: () => void;
  center?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      style={[styles.link, center && styles.linkCenter]}
    >
      <ThemedText variant="caption" color={colors.bronze} style={styles.underline}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** The soft fill of cards and inputs: a step off the page colour, in either theme. */
const surface = () => getPalette().creamMuted;
const tint = () => getPalette().home.bronzeTint;

export const styles = createStyles(() => ({
  safeArea: { flex: 1, backgroundColor: colors.cream },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerLabel: { marginRight: spacing.sm },
  pausePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 5,
  },
  segments: { flexDirection: 'row', gap: 6, marginTop: spacing.md },
  segment: { flex: 1, height: 3, borderRadius: 2, backgroundColor: colors.border },
  segmentOn: { backgroundColor: colors.bronze },
  content: { flexGrow: 1, padding: spacing.lg, paddingTop: spacing.sm },
  footer: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.sm },
  eyebrow: { textTransform: 'uppercase', letterSpacing: 1.2, fontWeight: '700', marginBottom: 4 },
  screenHeading: { marginBottom: spacing.xs },
  openerGap: { marginTop: 0, marginBottom: spacing.md },
  gapXs: { marginTop: spacing.xs },
  gapSm: { marginTop: spacing.sm + 2 },
  gapMd: { marginTop: spacing.md },
  gapLg: { marginTop: spacing.lg },
  flex: { flex: 1 },
  bold: { fontWeight: '700' },
  upper: { textTransform: 'uppercase', letterSpacing: 1 },
  center: { textAlign: 'center' },
  serif: { fontFamily: fontFamily.serif, fontSize: 16, lineHeight: 22 },
  italicSerif: { fontFamily: fontFamily.serif, fontStyle: 'italic', fontSize: 16, lineHeight: 23 },
  underline: { textDecorationLine: 'underline' },
  outlinedCard: {
    borderWidth: 1,
    borderColor: colors.bronze,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  outlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    backgroundColor: surface(),
    borderRadius: radius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm + 2,
    marginTop: 6,
  },
  outlineNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.bronze,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cue: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'flex-start',
    backgroundColor: surface(),
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.sm + 2,
  },
  boxRow: { flexDirection: 'row', gap: spacing.sm },
  boxLabel: { marginTop: 0 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chipScaleWrap: { flexDirection: 'row', gap: 4 },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
    minHeight: 44,
  },
  chipRow: { flexGrow: 1, flexBasis: '20%' },
  chipGrid: { flexBasis: '47%', flexGrow: 1 },
  chipScale: { flexBasis: 0, flexGrow: 1, paddingHorizontal: 0, minWidth: 0 },
  chipList: { marginTop: spacing.sm, paddingHorizontal: spacing.md },
  optionHint: { fontSize: 12, marginTop: 2, opacity: 0.75 },
  chipOn: { borderColor: colors.bronze, borderWidth: 1.5, backgroundColor: tint() },
  input: {
    backgroundColor: surface(),
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginTop: 6,
    color: colors.navy,
    fontSize: 14,
  },
  inputMultiline: { minHeight: 64 },
  link: { marginTop: spacing.md },
  linkCenter: { alignSelf: 'center', marginTop: spacing.xs },
  gold: {
    minHeight: 50,
    borderRadius: radius.lg,
    backgroundColor: colors.bronze,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  outline: {
    minHeight: 46,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.bronze,
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  dim: { opacity: 0.5 },
  pressed: { opacity: 0.85 },
  summaryCard: {
    backgroundColor: tint(),
    borderWidth: 1.5,
    borderColor: colors.bronze,
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.xs,
  },
  divider: { height: 1, backgroundColor: colors.border, marginTop: spacing.md },
  cardRows: { flexDirection: 'row', flexWrap: 'wrap', columnGap: spacing.sm },
  cardRow: { width: '100%', marginTop: spacing.sm + 2 },
  cardRowRuled: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: spacing.sm + 2,
  },
  cardHalf: { width: '47%' },
  cardThird: { width: '30%' },
  recap: {
    backgroundColor: surface(),
    borderRadius: radius.md,
    padding: spacing.md,
    marginTop: spacing.sm + 2,
    gap: spacing.sm,
  },
  recapItems: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  recapItem: {
    borderRadius: 999,
    backgroundColor: colors.cream,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  whyBlock: {
    marginTop: spacing.md,
    paddingVertical: spacing.sm + 2,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  nextStep: {
    marginTop: spacing.sm + 2,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.sm + 2,
  },
  pauseContent: { justifyContent: 'center', alignItems: 'stretch' },
  breathOuter: {
    alignSelf: 'center',
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: spacing.xl,
  },
  breathMiddle: {
    width: 118,
    height: 118,
    borderRadius: 59,
    borderWidth: 1.5,
    borderColor: colors.bronze,
    alignItems: 'center',
    justifyContent: 'center',
  },
  breathInner: { width: 70, height: 70, borderRadius: 35, backgroundColor: tint() },
}));
