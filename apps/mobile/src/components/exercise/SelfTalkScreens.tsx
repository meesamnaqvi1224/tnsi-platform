import { useEffect, useRef, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuth } from '@clerk/clerk-expo';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import {
  afterStep,
  canLeaveStep,
  chosenWords,
  emptySelfTalkAnswers,
  gentlerWords,
  howIFelt,
  offersYou,
  OWN_PHRASE,
  parsePlace,
  phraseText,
  placeToKeep,
  SELF_TALK_SAVE_TEXT,
  SELF_TALK_STEPS,
  SELF_TALK_TEXT as T,
  selfTalkEntry,
  writtenNotes,
  type GuidedExercise,
  type SelfTalkAnswers,
  type SelfTalkScript,
  type SelfTalkStep,
} from '@tnsi/core';
import { ThemedText } from '@/components';
import { useApiClient } from '@/hooks/useApiClient';
import { stepBack } from '@/lib/practices-back';
import { colors, spacing, createStyles } from '@/theme';
import { JournalSave } from './ExerciseRunner';
import {
  Chips,
  Cue,
  Eyebrow,
  GoldButton,
  Header,
  LinkText,
  OutlineButton,
  styles as shared,
} from './ReflectionScreens';

type Screen = 'start' | SelfTalkStep | 'shorter' | 'finish';

/**
 * A Self-Talk Script, screen by screen as in Caroline's design. The wording, the order of the screens
 * and what is saved come from `@tnsi/core`, shared with the website; this only draws them.
 *
 * Answers stay in memory. "Finish for now" keeps the member's place on this device under their own id,
 * without anything they wrote; "Save to My scripts" writes to their journal only when they choose it.
 */
export function SelfTalkScreens({
  exercise,
  script,
}: {
  exercise: GuidedExercise;
  script: SelfTalkScript;
}) {
  const router = useRouter();
  const api = useApiClient();
  const { userId } = useAuth();
  const placeKey = `self-talk-place.${userId ?? 'none'}.${exercise.slug}`;
  const [screen, setScreen] = useState<Screen>('start');
  const [history, setHistory] = useState<Screen[]>([]);
  const [paused, setPaused] = useState(false);
  const [answers, setAnswers] = useState<SelfTalkAnswers>(emptySelfTalkAnswers);
  const recorded = useRef(false);
  const scrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [screen, paused]);

  const set = (change: Partial<SelfTalkAnswers>) => setAnswers((a) => ({ ...a, ...change }));
  const exit = () => stepBack(router);
  const complete = () => {
    SecureStore.deleteItemAsync(placeKey).catch(() => undefined);
    if (recorded.current) return;
    recorded.current = true;
    void api
      .post(`/api/v1/practices/exercise/${exercise.slug}/complete`, {
        completed: true,
        progressPct: 1,
      })
      .catch(() => {});
  };
  const go = (to: Screen) => {
    setHistory((h) => [...h, screen]);
    setScreen(to);
    setPaused(false);
    if (to === 'finish') complete();
  };
  const back = () => {
    if (history.length === 0) return exit();
    setScreen(history[history.length - 1]!);
    setHistory((h) => h.slice(0, -1));
  };
  const begin = () => {
    const kept = readPlace(placeKey, script);
    if (kept) setAnswers(kept.answers);
    go(kept?.step ?? 'arrive');
  };

  const step = SELF_TALK_STEPS.find((s) => s === screen);
  const finishForNow = () => {
    if (step) {
      SecureStore.setItemAsync(placeKey, JSON.stringify(placeToKeep(step, answers))).catch(
        () => undefined,
      );
    }
    exit();
  };

  let header: React.ReactNode = null;
  let body: React.ReactNode;
  let footer: React.ReactNode;

  if (paused) {
    body = <PauseBody />;
    footer = (
      <>
        <GoldButton label={T.pauseScreen.resume} onPress={() => setPaused(false)} />
        <OutlineButton label={T.pauseScreen.stop} onPress={finishForNow} />
        <LinkText label={T.pauseScreen.shorter} onPress={() => go('shorter')} center />
      </>
    );
  } else if (screen === 'start') {
    header = <Header onBack={back} />;
    body = <StartBody exercise={exercise} script={script} />;
    footer = <GoldButton label={T.begin} onPress={begin} />;
  } else if (screen === 'shorter') {
    header = <Header onBack={back} />;
    body = (
      <>
        <Eyebrow text={T.shorter.eyebrow} />
        <Title text={T.shorter.heading} />
        {T.shorter.steps.map((line, i) => (
          <NumberedLine key={line} n={i + 1} text={line} />
        ))}
        <Small text={T.shorter.lead} />
        <Quote text={chosenWords(script, answers)} />
        <Small text={T.shorter.note} />
      </>
    );
    footer = (
      <GoldButton
        label={T.shorter.finish}
        onPress={() => {
          complete();
          exit();
        }}
      />
    );
  } else if (screen === 'finish') {
    const felt = howIFelt(answers);
    const wrote = writtenNotes(answers);
    body = (
      <>
        <Eyebrow text={T.finish.eyebrow} />
        <Title text={T.finish.heading} />
        <View style={[shared.summaryCard, shared.gapSm]}>
          {script.mode === 'choose' ? <Eyebrow text={T.finish.chosen} /> : null}
          <ThemedText variant="body" color={colors.navy} style={styles.quote}>
            {`“${chosenWords(script, answers)}”`}
          </ThemedText>
          {felt ? <CardRow label={T.finish.felt} value={felt} /> : null}
          {wrote.length > 0 ? <CardRow label={script.wroteLabel} value={wrote.join('\n')} /> : null}
        </View>
        <Small text={T.finish.note} />
        <Small text={T.finish.support} />
      </>
    );
    footer = (
      <>
        <JournalSave
          entry={selfTalkEntry(exercise, script, answers)}
          labels={SELF_TALK_SAVE_TEXT}
          SaveButton={GoldButton}
        />
        <OutlineButton label={T.finish.done} onPress={exit} />
      </>
    );
  } else {
    const n = SELF_TALK_STEPS.indexOf(screen) + 1;
    const total = SELF_TALK_STEPS.length;
    header = (
      <Header
        onBack={back}
        label={T.stepOf(n, total)}
        onPause={() => setPaused(true)}
        progress={{ n, total }}
      />
    );
    body = (
      <StepBody
        step={screen}
        script={script}
        answers={answers}
        set={set}
        onStop={() => setPaused(true)}
      />
    );
    footer = (
      <>
        <GoldButton
          label={T.next}
          disabled={!canLeaveStep(script, screen, answers)}
          onPress={() => go(afterStep(screen, answers))}
        />
        {screen === 'reflect' ? (
          <OutlineButton
            label={T.skip}
            onPress={() => {
              set({ notes: [] });
              go('finish');
            }}
          />
        ) : null}
      </>
    );
  }

  return (
    <SafeAreaView style={shared.safeArea} edges={['top', 'left', 'right', 'bottom']}>
      {header}
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[shared.content, header ? null : styles.noHeader]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
        {body}
      </ScrollView>
      <View style={shared.footer}>{footer}</View>
    </SafeAreaView>
  );
}

function readPlace(key: string, script: SelfTalkScript) {
  try {
    return parsePlace(JSON.parse(SecureStore.getItem(key) ?? 'null'), script);
  } catch {
    return null;
  }
}

/* ------------------------------------------------------------------ screens */

function StartBody({ exercise, script }: { exercise: GuidedExercise; script: SelfTalkScript }) {
  const hint = (s: SelfTalkStep) =>
    s === 'words'
      ? script.wordsHint
      : s === 'reflect' && script.questions.length > 1
        ? T.reflect.several
        : T.outline[s].hint;
  return (
    <>
      <Eyebrow text={script.eyebrow} />
      <ThemedText variant="display" accessibilityRole="header">
        {exercise.title}
      </ThemedText>
      <ThemedText variant="caption" style={shared.gapXs}>
        {script.meta}
      </ThemedText>
      <Eyebrow text={T.whenToUse} style={shared.gapMd} />
      <ThemedText variant="caption" color={colors.navy}>
        {script.whenToUse}
      </ThemedText>
      <View style={shared.gapSm}>
        {SELF_TALK_STEPS.map((s, i) => (
          <View key={s} style={shared.outlineRow}>
            <View style={shared.outlineNumber}>
              <ThemedText variant="caption" color={colors.navy}>
                {String(i + 1)}
              </ThemedText>
            </View>
            <View style={shared.flex}>
              <ThemedText variant="caption" color={colors.navy} style={shared.bold}>
                {s === 'words' ? T.words.title : T.outline[s].title}
              </ThemedText>
              <ThemedText variant="caption">{hint(s)}</ThemedText>
            </View>
          </View>
        ))}
      </View>
      <Small text={T.private} />
    </>
  );
}

function StepBody({
  step,
  script,
  answers,
  set,
  onStop,
}: {
  step: SelfTalkStep;
  script: SelfTalkScript;
  answers: SelfTalkAnswers;
  set: (change: Partial<SelfTalkAnswers>) => void;
  onStop: () => void;
}) {
  const level = (v: string) => T.levels.find((l) => l.id === v)?.id ?? null;
  switch (step) {
    case 'arrive':
      return (
        <>
          <Cue icon="breath" lead={null} text={T.arrive.opener} style={shared.openerGap} />
          <Eyebrow text={T.outline.arrive.title} />
          <Title text={T.arrive.heading} />
          <Row
            options={T.levels}
            value={answers.arrive}
            onPick={(v) => set({ arrive: level(v) })}
          />
          <Small text={T.arrive.note} />
        </>
      );
    case 'settle':
      return (
        <>
          <Eyebrow text={T.outline.settle.title} />
          <Title text={T.settle.heading} />
          <Eyebrow text={T.settle.label} style={shared.gapXs} />
          <Row
            options={T.settle.gestures}
            value={answers.gesture}
            onPick={(gesture) => set({ gesture })}
          />
          <Cue icon="move" lead={T.settle.cueLead} text={T.settle.cue} />
          <LinkText label={T.settle.tooMuch} onPress={onStop} />
        </>
      );
    case 'words':
      return (
        <>
          <Title text={T.words.kindness} />
          <Eyebrow text={T.words.title} style={shared.gapMd} />
          {script.mode === 'choose' ? (
            <ThemedText variant="caption" color={colors.navy}>
              {T.words.choose}
            </ThemedText>
          ) : null}
          {offersYou(script) ? (
            <View style={[shared.row, shared.gapSm]}>
              <ThemedText variant="caption">{T.words.showAs}</ThemedText>
              <View style={styles.showAs}>
                <Chips
                  layout="row"
                  options={[
                    { id: 'i', label: T.words.i },
                    { id: 'you', label: T.words.you },
                  ]}
                  selected={[answers.asYou ? 'you' : 'i']}
                  onPick={(v) => set({ asYou: v === 'you' })}
                />
              </View>
            </View>
          ) : null}
          {script.mode === 'choose' ? (
            <>
              <Chips
                layout="list"
                options={script.phrases.map((p) => ({
                  id: p.id,
                  label: `“${phraseText(p, answers)}”`,
                }))}
                selected={answers.phrase ? [answers.phrase] : []}
                onPick={(phrase) => set({ phrase })}
              />
              <Small text={T.words.ownLabel} />
              <TextInput
                style={[
                  shared.input,
                  answers.phrase === OWN_PHRASE && { borderColor: colors.bronze },
                ]}
                value={answers.own}
                maxLength={300}
                placeholder={T.words.ownPlaceholder}
                placeholderTextColor={colors.charcoal}
                accessibilityLabel={T.words.ownLabel}
                // Writing chooses their own words; emptying the box un-chooses them.
                onChangeText={(own) =>
                  set({
                    own,
                    phrase: own.trim()
                      ? OWN_PHRASE
                      : answers.phrase === OWN_PHRASE
                        ? null
                        : answers.phrase,
                  })
                }
              />
            </>
          ) : (
            script.phrases.map((p) => (
              <Quote
                key={p.id}
                text={phraseText(p, answers)}
                lead={p.instead ? T.words.try : null}
                above={p.instead ? `${T.words.insteadOf} “${p.instead}”` : null}
              />
            ))
          )}
          <Small text={script.wordsNote} />
        </>
      );
    case 'truth': {
      const gentler = answers.truth === 'not-yet' ? gentlerWords(script, answers) : [];
      return (
        <>
          <Eyebrow text={T.outline.truth.title} />
          <Title text={T.truth.heading} />
          <Row options={T.truth.options} value={answers.truth} onPick={(truth) => set({ truth })} />
          <Message text={messageFor(T.truth.options, answers.truth)} />
          {gentler.length > 0 ? <Small text={T.truth.gentler[script.mode]} announce /> : null}
          {gentler.map((g) => (
            <Quote key={g} text={g} dashed />
          ))}
          <Small text={T.truth.note} />
        </>
      );
    }
    case 'body':
      return (
        <>
          <Eyebrow text={T.outline.body.title} />
          <Title text={T.body.heading} />
          <Row options={T.body.options} value={answers.body} onPick={(v) => set({ body: v })} />
          <Message text={messageFor(T.body.options, answers.body)} />
          <View style={shared.gapLg}>
            <Title text={T.body.nowLabel} />
          </View>
          <Row options={T.levels} value={answers.now} onPick={(v) => set({ now: level(v) })} />
          <Message text={answers.now ? T.body.now[answers.now] : null} />
        </>
      );
    case 'reflect':
      return (
        <>
          <Eyebrow text={T.outline.reflect.title} />
          {script.questions.map((question, i) => (
            <View key={question} style={i > 0 ? shared.gapLg : undefined}>
              <Title text={question} />
              <Small text={T.reflect.label} />
              <TextInput
                style={[shared.input, shared.inputMultiline]}
                value={answers.notes[i] ?? ''}
                maxLength={2000}
                multiline
                textAlignVertical="top"
                placeholder={T.reflect.placeholder}
                placeholderTextColor={colors.charcoal}
                accessibilityLabel={question}
                onChangeText={(text) =>
                  set({
                    notes: script.questions.map((_, n) =>
                      n === i ? text : (answers.notes[n] ?? ''),
                    ),
                  })
                }
              />
            </View>
          ))}
          <Small text={T.reflect.note} />
        </>
      );
  }
}

function PauseBody() {
  const [help, setHelp] = useState<string | null>(null);
  const p = T.pauseScreen;
  return (
    <>
      <Eyebrow text={p.eyebrow} />
      <ThemedText variant="display" accessibilityRole="header">
        {p.heading}
      </ThemedText>
      <Small text={p.sub} />
      <Eyebrow text={p.label} style={shared.gapLg} />
      <Chips
        layout="list"
        options={p.options}
        selected={help ? [help] : []}
        onPick={(id) => setHelp(id)}
      />
      <Message text={messageFor(p.options, help)} />
      <Small text={p.saved} />
      <Small text={p.support} />
    </>
  );
}

/* ------------------------------------------------------------------- pieces */

const messageFor = (
  options: readonly { id: string; message: string | null }[],
  id: string | null,
): string | null => options.find((o) => o.id === id)?.message || null;

function Title({ text }: { text: string }) {
  return (
    <ThemedText variant="heading" style={shared.screenHeading} accessibilityRole="header">
      {text}
    </ThemedText>
  );
}

function Small({ text, announce = false }: { text: string; announce?: boolean }) {
  return (
    <ThemedText
      variant="caption"
      style={shared.gapSm}
      accessibilityLiveRegion={announce ? 'polite' : undefined}
    >
      {text}
    </ThemedText>
  );
}

function Row({
  options,
  value,
  onPick,
}: {
  options: readonly { id: string; label: string }[];
  value: string | null;
  onPick: (id: string) => void;
}) {
  return (
    <View style={shared.gapSm}>
      <Chips
        layout="row"
        options={options.map(({ id, label }) => ({ id, label }))}
        selected={value ? [value] : []}
        onPick={onPick}
      />
    </View>
  );
}

function Message({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <View style={shared.cue} accessibilityLiveRegion="polite">
      <ThemedText variant="caption" color={colors.navy} style={shared.flex}>
        {text}
      </ThemedText>
    </View>
  );
}

function Quote({
  text,
  lead = null,
  above = null,
  dashed = false,
}: {
  text: string;
  lead?: string | null;
  above?: string | null;
  dashed?: boolean;
}) {
  return (
    <View style={[shared.outlinedCard, shared.gapSm, dashed && styles.dashed]}>
      {above ? <ThemedText variant="caption">{above}</ThemedText> : null}
      <ThemedText variant="body" color={colors.navy} style={styles.quote}>
        {`${lead ? `${lead} ` : ''}“${text}”`}
      </ThemedText>
    </View>
  );
}

function CardRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={[shared.cardRowRuled, shared.gapSm]}>
      <ThemedText variant="caption" color={colors.bronzeText} style={shared.upper}>
        {label}
      </ThemedText>
      <ThemedText variant="caption" color={colors.navy}>
        {value}
      </ThemedText>
    </View>
  );
}

function NumberedLine({ n, text }: { n: number; text: string }) {
  return (
    <View style={shared.cue}>
      <ThemedText variant="caption" color={colors.bronzeText} style={shared.bold}>
        {String(n)}
      </ThemedText>
      <ThemedText variant="caption" color={colors.navy} style={shared.flex}>
        {text}
      </ThemedText>
    </View>
  );
}

const styles = createStyles(() => ({
  noHeader: { paddingTop: spacing.xl },
  showAs: { width: 130 },
  dashed: { borderStyle: 'dashed' },
  quote: { ...shared.italicSerif, fontSize: 19, lineHeight: 27 },
}));
