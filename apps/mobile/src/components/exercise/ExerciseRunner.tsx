import { useEffect, useRef, useState, type ComponentType } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useIsFocused, useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  buildJournalEntry,
  REFLECTION_JOURNAL_TEXT,
  buildSummary,
  canContinue,
  changeSentence,
  exerciseProgress,
  offersSkip,
  REFLECTION_TEXT,
  toggleChoice,
  type ExerciseAnswer,
  type ExerciseAnswers,
  type ExerciseJournalEntry,
  type ExerciseStep,
  type GuidedExercise,
} from '@tnsi/core';
import { PrimaryButton, ThemedText } from '@/components';
import { useApiClient } from '@/hooks/useApiClient';
import { useFeatures } from '@/hooks/useFeatures';
import { useJournalConsent } from '@/hooks/useJournalConsent';
import { ConsentNotice } from '@/components/reflections/ConsentNotice';
import { stepBack } from '@/lib/practices-back';
import { TAB_BAR_SPACE } from '@/lib/tab-bar-layout';
import { colors, radius, spacing, createStyles, typography } from '@/theme';

/** The words the screen itself uses. Everything else comes from the exercise. */
const UI = {
  begin: 'Begin',
  next: 'Next',
  finish: 'Finish',
  seeSummary: 'See your summary',
  back: 'Back',
  exit: 'Exit',
  backToPractices: 'Back to Practices',
  optional: 'Optional',
  yourAnswers: 'Your answers',
  onlyHere:
    'Your answers stay on this device and are not saved. Only the fact that you finished is recorded.',
  before: 'Before',
  after: 'After',
} as const;

/** The introduction's photo, below the status bar. */
const PHOTO_HEIGHT = 250;

type Phase =
  { kind: 'intro' } | { kind: 'step'; index: number } | { kind: 'summary' } | { kind: 'closing' };

/**
 * One reusable, calm screen that plays any guided exercise: an introduction, each step in turn, an
 * optional summary and a quiet close. What it says comes from the exercise (CMS content); how a step
 * may be answered and summarised comes from `@tnsi/core`, shared with the website. Answers are held in
 * memory for the session only: nothing is sent anywhere but the fact of completion.
 */
export function ExerciseRunner({
  exercise,
  photoUrl = null,
}: {
  exercise: GuidedExercise;
  /** The practice's own photo, shown at the top of the introduction. Without one the page starts plain. */
  photoUrl?: string | null;
}) {
  const router = useRouter();
  const api = useApiClient();
  const features = useFeatures();
  const journalOffered = exercise.kind === 'reflection' && features.reflections;
  const [phase, setPhase] = useState<Phase>({ kind: 'intro' });
  const [answers, setAnswers] = useState<ExerciseAnswers>({});
  const focused = useIsFocused();
  const [photoFailed, setPhotoFailed] = useState(false);
  const { top } = useSafeAreaInsets();
  const recorded = useRef(false);
  const scrollRef = useRef<ScrollView>(null);

  const total = exercise.steps.length;
  const stepIndex = phase.kind === 'step' ? phase.index : 0;
  const phaseKey = phase.kind === 'step' ? `step-${phase.index}` : phase.kind;

  // Each new screen starts at the top.
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }, [phaseKey]);

  // Completion is recorded once, when the closing screen is reached. Silent on failure: the quiet
  // close never waits on it. Only the fact of completion is sent, never an answer.
  const apiRef = useRef(api);
  useEffect(() => {
    apiRef.current = api;
  });
  useEffect(() => {
    if (phase.kind === 'closing' && !recorded.current) {
      recorded.current = true;
      void apiRef.current
        .post(`/api/v1/practices/exercise/${exercise.slug}/complete`, {
          completed: true,
          progressPct: 1,
        })
        .catch(() => {});
    }
  }, [phase.kind, exercise.slug]);

  const afterLastStep = (): Phase => (exercise.summary ? { kind: 'summary' } : { kind: 'closing' });
  const next = () =>
    setPhase((p) =>
      p.kind === 'intro'
        ? { kind: 'step', index: 0 }
        : p.kind === 'step'
          ? p.index + 1 < total
            ? { kind: 'step', index: p.index + 1 }
            : afterLastStep()
          : { kind: 'closing' },
    );
  const back = () =>
    setPhase((p) =>
      p.kind === 'step'
        ? p.index > 0
          ? { kind: 'step', index: p.index - 1 }
          : { kind: 'intro' }
        : p.kind === 'summary'
          ? { kind: 'step', index: total - 1 }
          : p,
    );
  const exit = () => stepBack(router);
  const setAnswer = (stepId: string, answer: ExerciseAnswer) =>
    setAnswers((prev) => ({ ...prev, [stepId]: answer }));

  const step = phase.kind === 'step' ? exercise.steps[stepIndex] : undefined;

  const photo = phase.kind === 'intro' && !photoFailed ? photoUrl : null;

  const topBar = (
    <View style={styles.topBar}>
      <ThemedText
        variant="label"
        color={photo ? colors.onDark : colors.bronzeText}
        style={styles.brand}
      >
        The Nervous System Institute
      </ThemedText>
      {phase.kind === 'closing' ? null : (
        <Pressable
          onPress={exit}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={UI.exit}
          style={photo ? styles.exitOnPhoto : null}
        >
          <ThemedText variant="body" color={photo ? colors.onDark : colors.charcoal}>
            {UI.exit}
          </ThemedText>
        </Pressable>
      )}
    </View>
  );

  return (
    <SafeAreaView
      style={styles.safeArea}
      edges={photo ? ['left', 'right', 'bottom'] : ['top', 'left', 'right', 'bottom']}
    >
      {photo && focused ? <StatusBar style="light" /> : null}
      {photo ? null : topBar}

      {step ? (
        <View
          style={styles.track}
          accessibilityRole="progressbar"
          accessibilityLabel="Progress"
          accessibilityValue={{ min: 0, max: total, now: stepIndex + 1 }}
        >
          <View
            style={[
              styles.fill,
              { width: `${Math.round(exerciseProgress(stepIndex + 1, total) * 100)}%` },
            ]}
          />
        </View>
      ) : null}

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.content, photo ? styles.contentUnderPhoto : null]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {photo ? (
          <View style={[styles.photo, { height: PHOTO_HEIGHT + top }]}>
            <Image
              source={{ uri: photo }}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
              onError={() => setPhotoFailed(true)}
              accessible={false}
              accessibilityIgnoresInvertColors
            />
            {/* Shaded behind the name and Exit so they read on any photo; dissolved into the page below. */}
            <LinearGradient
              colors={['rgba(11, 21, 16, 0.62)', 'rgba(11, 21, 16, 0)']}
              style={[styles.photoShade, { height: top + 96 }]}
            />
            <LinearGradient colors={[`${colors.cream}00`, colors.cream]} style={styles.photoFade} />
            <View style={{ paddingTop: top }}>{topBar}</View>
          </View>
        ) : null}

        {phase.kind === 'intro' ? (
          <>
            <ThemedText variant="label" color={colors.bronzeText} style={styles.eyebrow}>
              {exercise.kind === 'reflection' ? 'Reflection tool' : 'Guided exercise'}
              {exercise.durationLabel ? ` · ${exercise.durationLabel}` : ''}
            </ThemedText>
            <ThemedText variant="display" accessibilityRole="header">
              {exercise.title}
            </ThemedText>
            {exercise.subtitle ? (
              <ThemedText variant="heading" color={colors.bronzeText} style={styles.subtitle}>
                {exercise.subtitle}
              </ThemedText>
            ) : null}
            <ThemedText variant="body" style={styles.gap}>
              {exercise.intro}
            </ThemedText>
            {exercise.contentNote ? (
              <Note label="A note before you begin" text={REFLECTION_TEXT.contentNote} />
            ) : null}
            {exercise.safePlace ? (
              <Note label="Before you start" text={REFLECTION_TEXT.safePlace} />
            ) : null}
            <ThemedText variant="caption" style={styles.gap}>
              {journalOffered ? REFLECTION_JOURNAL_TEXT.onlyHere : UI.onlyHere}
            </ThemedText>
          </>
        ) : null}

        {step ? (
          <StepBody step={step} answer={answers[step.id]} onAnswer={(a) => setAnswer(step.id, a)} />
        ) : null}

        {phase.kind === 'summary' && exercise.summary ? (
          <SummaryBody exercise={exercise} answers={answers} journalOffered={journalOffered} />
        ) : null}

        {phase.kind === 'closing' ? (
          <View style={styles.closing}>
            <ThemedText variant="label" color={colors.bronzeText} style={styles.eyebrow}>
              {exercise.kind === 'reflection' ? 'Reflection completed' : 'Exercise completed'}
            </ThemedText>
            <ThemedText variant="display" style={styles.centerText} accessibilityRole="header">
              {exercise.closing.heading}
            </ThemedText>
            <ThemedText variant="body" style={styles.centerGap}>
              {exercise.closing.message}
            </ThemedText>
            {exercise.whyThisWorks ? <WhyThisWorks text={exercise.whyThisWorks} /> : null}
            {exercise.kind === 'reflection' ? (
              <JournalSave entry={buildJournalEntry(exercise, answers)} />
            ) : null}
            {exercise.kind === 'reflection' ? (
              <ThemedText variant="caption" style={styles.centerGap}>
                {REFLECTION_TEXT.footer}
              </ThemedText>
            ) : null}
          </View>
        ) : null}
      </ScrollView>

      <View style={styles.footer}>
        {phase.kind === 'intro' ? <PrimaryButton label={UI.begin} onPress={next} /> : null}
        {step ? (
          <>
            <PrimaryButton
              label={
                step.type === 'pause'
                  ? step.actionLabel
                  : stepIndex + 1 === total
                    ? exercise.summary
                      ? UI.seeSummary
                      : UI.finish
                    : UI.next
              }
              onPress={next}
              disabled={!canContinue(step, answers[step.id])}
            />
            {offersSkip(step, answers[step.id]) ? (
              <PrimaryButton
                label={REFLECTION_TEXT.skip}
                variant="secondary"
                onPress={next}
                style={styles.gapSm}
              />
            ) : null}
            <PrimaryButton
              label={UI.back}
              variant="secondary"
              onPress={back}
              style={styles.gapSm}
            />
          </>
        ) : null}
        {phase.kind === 'summary' ? (
          <>
            <PrimaryButton label={UI.finish} onPress={next} />
            <PrimaryButton
              label={UI.back}
              variant="secondary"
              onPress={back}
              style={styles.gapSm}
            />
          </>
        ) : null}
        {phase.kind === 'closing' ? (
          <PrimaryButton label={UI.backToPractices} onPress={exit} />
        ) : null}
      </View>
    </SafeAreaView>
  );
}

/** A random version-4 id. Only used so a retried save is recognised as the same entry; it protects nothing. */
function uuidV4(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

/**
 * "Save to my journal" on a finished reflection tool. Mounted only on the closing screen, so the journal
 * is not contacted unless a reflection tool is finished. Offered only while My Reflections is on and
 * there is something answered to save. The member chooses; nothing is saved otherwise. The journal
 * itself still checks the notice and the switch on every write, so this only decides what to show.
 */
export function JournalSave({
  entry,
  labels = REFLECTION_JOURNAL_TEXT,
  onSaved,
  SaveButton,
}: {
  entry: ExerciseJournalEntry | null;
  /** The words on the button and messages; the new reflection screens call it "My patterns". */
  labels?: {
    save: string;
    saving: string;
    saved: string;
    failed: string;
    note?: string;
    open?: string;
  };
  /** Called once the entry is saved. */
  onSaved?: () => void;
  /** Draws the save button in the caller's own style. */
  SaveButton?: ComponentType<{ label: string; onPress: () => void; disabled: boolean }>;
}) {
  const router = useRouter();
  const api = useApiClient();
  const features = useFeatures();
  const consent = useJournalConsent();
  const [state, setState] = useState<'idle' | 'consent' | 'saving' | 'saved' | 'failed'>('idle');
  // One id per run, so a retry or double tap can never create two entries.
  const entryId = useRef<string | null>(null);

  if (!features.reflections || !entry) return null;

  async function save() {
    if (!entry) return;
    setState('saving');
    entryId.current ??= uuidV4();
    try {
      await api.post('/api/v1/journal/entries', {
        id: entryId.current,
        title: entry.title,
        content: entry.content,
        status: 'saved',
        entryType: 'guided',
        promptId: entry.promptId,
        promptText: entry.promptText,
      });
      setState('saved');
      onSaved?.();
    } catch {
      setState('failed');
    }
  }

  const needsNotice = consent.view.status === 'required' || consent.view.status === 'withdrawn';

  if (state === 'saved') {
    return (
      <View style={styles.centerGap}>
        <ThemedText variant="body" style={styles.centerText}>
          {labels.saved}
        </ThemedText>
        <PrimaryButton
          label={labels.open ?? REFLECTION_JOURNAL_TEXT.open}
          variant="secondary"
          onPress={() => router.push('/profile/reflections')}
          style={styles.gapSm}
        />
      </View>
    );
  }

  if (state === 'consent' && needsNotice) {
    return (
      <View style={styles.centerGap}>
        <ConsentNotice
          busy={consent.busy}
          onNotNow={() => setState('idle')}
          onAgree={async () => {
            if (!('version' in consent.view)) return false;
            const ok = await consent.agree(consent.view.version);
            if (ok) void save();
            return ok;
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.centerGap}>
      {SaveButton ? (
        <SaveButton
          label={state === 'saving' ? labels.saving : labels.save}
          onPress={() => (needsNotice ? setState('consent') : void save())}
          disabled={state === 'saving'}
        />
      ) : (
        <PrimaryButton
          label={state === 'saving' ? labels.saving : labels.save}
          onPress={() => (needsNotice ? setState('consent') : save())}
          disabled={state === 'saving'}
        />
      )}
      {labels.note ? (
        <ThemedText variant="caption" style={styles.centerSm}>
          {labels.note}
        </ThemedText>
      ) : null}
      {state === 'failed' ? (
        <ThemedText variant="caption" style={styles.centerSm}>
          {labels.failed}
        </ThemedText>
      ) : null}
    </View>
  );
}

/** A quiet boxed note (the content note and the safe-place line). */
function Note({ label, text }: { label: string; text: string }) {
  return (
    <View style={styles.note}>
      <ThemedText variant="label" color={colors.bronzeText}>
        {label}
      </ThemedText>
      <ThemedText variant="caption" style={styles.gapSm}>
        {text}
      </ThemedText>
    </View>
  );
}

/** "Why this works": closed until the member opens it. */
function WhyThisWorks({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <View style={styles.note}>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={REFLECTION_TEXT.whyThisWorks}
      >
        <ThemedText variant="label" color={colors.bronzeText}>
          {REFLECTION_TEXT.whyThisWorks}
          {open ? ' ▴' : ' ▾'}
        </ThemedText>
      </Pressable>
      {open ? (
        <ThemedText variant="caption" style={styles.gapSm}>
          {text}
        </ThemedText>
      ) : null}
    </View>
  );
}

function StepBody({
  step,
  answer,
  onAnswer,
}: {
  step: ExerciseStep;
  answer: ExerciseAnswer | undefined;
  onAnswer: (answer: ExerciseAnswer) => void;
}) {
  if (step.type === 'prompt' || step.type === 'pause') {
    return (
      <>
        {step.title ? (
          <ThemedText variant="display" accessibilityRole="header">
            {step.title}
          </ThemedText>
        ) : null}
        <ThemedText variant="body" style={step.title ? styles.gap : undefined}>
          {step.body}
        </ThemedText>
      </>
    );
  }

  return (
    <>
      <ThemedText variant="display" accessibilityRole="header">
        {step.question}
      </ThemedText>
      {step.help ? (
        <ThemedText variant="caption" style={styles.gap}>
          {step.help}
        </ThemedText>
      ) : null}

      {step.type === 'choice' ? (
        <View style={styles.options}>
          {step.options.map((option) => {
            const selected = answer?.kind === 'choice' && answer.optionIds.includes(option.id);
            return (
              <Pressable
                key={option.id}
                onPress={() => onAnswer(toggleChoice(step, answer, option.id))}
                accessibilityRole={step.multiple ? 'checkbox' : 'radio'}
                accessibilityState={{ checked: selected }}
                accessibilityLabel={option.label}
                style={[styles.option, selected && styles.optionSelected]}
              >
                <ThemedText variant="body" color={colors.navy}>
                  {option.label}
                </ThemedText>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {step.type === 'scale' ? (
        <View style={styles.options}>
          <View style={[styles.scaleRow, step.max > 7 && styles.scaleRowWrap]}>
            {Array.from({ length: step.max }, (_, i) => i + 1).map((value) => {
              const selected = answer?.kind === 'scale' && answer.value === value;
              return (
                <Pressable
                  key={value}
                  onPress={() => onAnswer({ kind: 'scale', value })}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`${value} of ${step.max}`}
                  style={[
                    styles.scaleItem,
                    step.max > 7 && styles.scaleItemWrap,
                    selected && styles.optionSelected,
                  ]}
                >
                  <ThemedText variant="heading" color={colors.navy}>
                    {String(value)}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
          <View style={styles.scaleLabels}>
            <ThemedText variant="caption">{step.lowLabel}</ThemedText>
            <ThemedText variant="caption">{step.highLabel}</ThemedText>
          </View>
        </View>
      ) : null}

      {step.type === 'text' ? (
        <View style={styles.options}>
          <TextInput
            multiline
            maxLength={2000}
            value={answer?.kind === 'text' ? answer.text : ''}
            onChangeText={(text) => onAnswer({ kind: 'text', text })}
            placeholder={step.placeholder ?? ''}
            placeholderTextColor={colors.charcoal + '80'}
            accessibilityLabel={step.question}
            textAlignVertical="top"
            style={styles.textInput}
          />
          <ThemedText variant="caption" style={styles.gapSm}>
            {UI.optional}
          </ThemedText>
        </View>
      ) : null}
    </>
  );
}

function SummaryBody({
  exercise,
  answers,
  journalOffered,
}: {
  exercise: GuidedExercise;
  answers: ExerciseAnswers;
  journalOffered: boolean;
}) {
  const summary = exercise.summary!;
  const { rows, comparisons } = buildSummary(exercise, answers);

  return (
    <>
      <ThemedText variant="display" accessibilityRole="header">
        {summary.heading}
      </ThemedText>
      {summary.intro ? (
        <ThemedText variant="body" style={styles.gap}>
          {summary.intro}
        </ThemedText>
      ) : null}

      {comparisons.map((c) => (
        <View key={c.label} style={styles.card}>
          <ThemedText variant="label" color={colors.bronzeText} style={styles.upper}>
            {c.label}
          </ThemedText>
          <ThemedText variant="heading" style={styles.gapSm}>
            {UI.before} {c.before} of {c.max} · {UI.after} {c.after} of {c.max}
          </ThemedText>
          <ThemedText variant="caption" style={styles.gapSm}>
            {changeSentence(c.change)} Any change, or none, is useful information.
          </ThemedText>
        </View>
      ))}

      {summary.showAnswers && rows.length > 0 ? (
        <View style={styles.gap}>
          <ThemedText variant="label" color={colors.bronzeText} style={styles.upper}>
            {UI.yourAnswers}
          </ThemedText>
          {rows.map((row) => (
            <View key={row.stepId} style={styles.row}>
              <ThemedText variant="caption">{row.question}</ThemedText>
              <ThemedText variant="body" color={colors.navy} style={styles.gapXs}>
                {row.value}
              </ThemedText>
            </View>
          ))}
        </View>
      ) : null}

      <ThemedText variant="caption" style={styles.gap}>
        {journalOffered ? REFLECTION_JOURNAL_TEXT.onlyHere : UI.onlyHere}
      </ThemedText>
    </>
  );
}

const styles = createStyles(() => ({
  safeArea: { flex: 1, paddingBottom: TAB_BAR_SPACE, backgroundColor: colors.cream },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  brand: {
    flexShrink: 1,
    marginRight: spacing.sm,
    textTransform: 'uppercase',
    fontSize: 11,
    letterSpacing: 1.6,
  },
  track: {
    height: 4,
    marginHorizontal: spacing.lg,
    borderRadius: 2,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  fill: { height: 4, backgroundColor: colors.bronze },
  content: { flexGrow: 1, justifyContent: 'center', padding: spacing.lg },
  contentUnderPhoto: { justifyContent: 'flex-start', paddingTop: 0 },
  photo: { marginHorizontal: -spacing.lg, marginBottom: spacing.sm, overflow: 'hidden' },
  photoShade: { position: 'absolute', top: 0, left: 0, right: 0 },
  photoFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 96 },
  exitOnPhoto: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    backgroundColor: 'rgba(11, 21, 16, 0.35)',
  },
  eyebrow: { marginBottom: spacing.sm },
  subtitle: { marginTop: spacing.xs, fontStyle: 'italic' },
  gap: { marginTop: spacing.md },
  gapSm: { marginTop: spacing.sm },
  note: {
    marginTop: spacing.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  scaleRowWrap: { flexWrap: 'wrap' },
  scaleItemWrap: { flexBasis: '17%', flexGrow: 1 },
  gapXs: { marginTop: spacing.xs },
  upper: {},
  centerSm: { textAlign: 'center', marginTop: spacing.sm },
  centerText: { textAlign: 'center' },
  centerGap: { textAlign: 'center', marginTop: spacing.md },
  closing: { alignItems: 'center' },
  options: { marginTop: spacing.lg },
  option: {
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
  },
  optionSelected: { borderColor: colors.bronze, backgroundColor: colors.creamMuted },
  scaleRow: { flexDirection: 'row', gap: spacing.sm },
  scaleItem: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
  },
  scaleLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.sm },
  textInput: {
    minHeight: 130,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
    color: colors.navy,
    fontFamily: typography.body.fontFamily,
    fontSize: 16,
  },
  card: {
    marginTop: spacing.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.white,
  },
  row: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footer: { padding: spacing.lg, paddingTop: spacing.sm },
}));
