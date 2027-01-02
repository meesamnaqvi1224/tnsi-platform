import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  BackHandler,
  findNodeHandle,
  Image,
  KeyboardAvoidingView,
  Linking,
  PixelRatio,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import { useIsFocused, useFocusEffect, useNavigation, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@clerk/clerk-expo';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { Icon } from '@/components/Icon';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import {
  backFrom,
  boldParts,
  boxWords,
  canMiss,
  circleCards,
  circleChoice,
  chosenOptions,
  choiceFromSaved,
  choiceMessage,
  chooseDaily,
  chooseLookBack,
  chooseOption,
  fullDate,
  isPictureDone,
  isShown,
  keepFromScreen,
  keepToday,
  filledScreen,
  isOnDate,
  litLights,
  localDay,
  lookBackDone,
  momentReminders,
  offersItNow,
  asksForMoment,
  ritualDone,
  lookBackMoved,
  markPicture,
  movePicture,
  moveTo,
  newVisit,
  nextMorning,
  parseRitualKept,
  parseSavedReminders,
  pauseVisit,
  pictureSpoken,
  pictureWords,
  plannedReminders,
  placeAfterBegin,
  placeToOpen,
  quoteLines,
  reminderProblem,
  remindersFor,
  resumeVisit,
  RITUAL_COLORS as C,
  RITUAL_INPUT_MAX,
  RITUAL_SHADES,
  RITUAL_TEXT as T,
  ritualButtons,
  ritualScreen,
  saveCircleReminders,
  saveReminders,
  sceneHasSoftButton,
  screenEyebrow,
  screenHeading,
  switchToggle,
  tapCount,
  tickedLines,
  tickLine,
  type ReminderProblem,
  wordOnCard,
  writeWords,
  writtenAnswers,
  type GuidedExercise,
  type Ritual,
  type RitualAnswers,
  type RitualBlock,
  type RitualButton,
  type RitualCircle,
  type RitualHand,
  type RitualKept,
  type RitualPicture as Picture,
  type RitualScreen,
  type RitualVisit,
  type SavedReminders,
} from '@tnsi/core';
import { RitualPicture } from './RitualPicture';
import { RitualSlip, SignedSlip } from './RitualSlip';
import { useApiClient } from '@/hooks/useApiClient';
import { markReminderOpened } from '@/hooks/useRitualReminders';
import { stepBack } from '@/lib/practices-back';
import { allowReminders, syncAllRitualReminders } from '@/lib/ritual-notifications';
import { keepRitualReminders, readRitual, ritualKeptKey } from '@/lib/ritual-store';
import { useHideTabBar } from '@/lib/tab-bar-hidden';
import { brandFont, fontFamily, spacing } from '@/theme';

/**
 * A ritual, screen by screen as in Caroline's design. The wording, the order of the screens, what an
 * answer changes and the reminder rules come from `@tnsi/core`, shared with the website; this only
 * draws them, in the ritual's own dark colours whatever the app's theme.
 *
 * What they choose and write stays in memory. Only what `keepFromScreen` names is kept, in the phone's
 * secure storage, under the member's own id.
 */
export function RitualScreens({
  exercise,
  ritual,
  open,
}: {
  exercise: GuidedExercise;
  ritual: Ritual;
  /** The screen a reminder opens. */
  open?: string;
}) {
  const router = useRouter();
  const navigation = useNavigation();
  const api = useApiClient();
  const { userId } = useAuth();
  const member = userId ?? 'none';
  const slug = exercise.slug;
  const keptKey = ritualKeptKey(member, slug);
  const [kept, setKept] = useState<RitualKept>(() => readKept(keptKey, ritual));
  const [visit, setVisit] = useState<RitualVisit>(() =>
    newVisit(ritual, kept, placeToOpen(ritual, open)),
  );
  const [saved, setSaved] = useState<SavedReminders | null>(() =>
    parseSavedReminders(readRitual(member, slug)?.reminders, ritual.reminders),
  );
  const recorded = useRef(false);
  /** They said no to notifications, so what is due waits on the app's first screen instead. */
  const [refused, setRefused] = useState(false);
  const { circle } = ritual.reminders;
  const scrollRef = useRef<ScrollView>(null);
  const headingRef = useRef<Text>(null);
  useHideTabBar();

  // A new screen starts at the top, and a screen reader goes to its heading.
  const opened = useRef(false);
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    const node = opened.current ? findNodeHandle(headingRef.current) : null;
    if (node) AccessibilityInfo.setAccessibilityFocus(node);
    opened.current = true;
  }, [visit.place, visit.paused]);

  const screen = visit.paused
    ? ritualScreen(ritual, 'pause')
    : (ritual.screens.find((s) => s.id === visit.place) ?? null);

  const store = (next: RitualKept) => {
    setKept(next);
    SecureStore.setItemAsync(keptKey, JSON.stringify(next)).catch(() => undefined);
  };
  /** Keeps what this screen may keep, before leaving it. */
  const keep = (change: Partial<RitualKept> = {}): RitualKept => {
    const next = {
      ...(screen ? keepFromScreen(ritual, screen, visit.answers, kept, Date.now()) : kept),
      ...change,
    };
    store(next);
    return next;
  };
  const complete = () => {
    if (recorded.current) return;
    recorded.current = true;
    void api
      .post(`/api/v1/practices/exercise/${slug}/complete`, { completed: true, progressPct: 1 })
      .catch(() => {});
  };
  const changeReminders = (next: SavedReminders | null): Promise<void> => {
    setSaved(next);
    keepRitualReminders(member, slug, next);
    return syncAllRitualReminders(userId ?? null).catch(() => undefined);
  };
  /** Doing the ritual without tapping today's reminder does not count as missing it. */
  const didItToday = () => {
    markReminderOpened(member, slug, new Date());
    setSaved(parseSavedReminders(readRitual(member, slug)?.reminders, ritual.reminders));
  };

  const follow = (to: RitualButton['to'], clears?: string) => {
    if (to === 'resume') return setVisit((v) => resumeVisit(ritual, v));
    if (to === 'begin') {
      const next = placeAfterBegin(ritual, kept);
      keep({ seenWhy: true });
      didItToday();
      return setVisit((v) => moveTo(ritual, v, next));
    }
    const isDone =
      (to === 'start' && screen?.role === 'quick') ||
      ritual.screens.find((s) => s.id === to)?.role === 'finish';
    const now = keep(isDone ? { doneOn: localDay(new Date()) } : {});
    if (isDone && saved?.circle) void changeReminders(ritualDone(saved, new Date()));
    if (to === 'start') {
      if (screen?.role === 'quick') complete();
      recorded.current = false;
      return setVisit(newVisit(ritual, now));
    }
    if (ritual.screens.find((s) => s.id === to)?.role === 'finish') {
      complete();
      if (saved?.daily && ritual.reminders.daily.skipIfDone) {
        void changeReminders(ritualDone(saved, new Date()));
      }
    }
    if (ritual.screens.find((s) => s.id === to)?.role === 'quick') didItToday();
    if (
      (saved?.lookBack || saved?.moment || saved?.circle) &&
      ritual.screens.find((s) => s.id === to)?.role === 'look-back-end'
    ) {
      void changeReminders(lookBackDone(saved, new Date()));
    }
    setVisit((v) => moveTo(ritual, v, to, clears));
  };
  const back = () => {
    if (!visit.paused) keep();
    const before = backFrom(ritual, visit);
    if (before) setVisit(before);
    else stepBack(router);
  };
  const pause = () => setVisit((v) => pauseVisit(ritual, v));
  const setAnswers = (change: (a: RitualAnswers) => RitualAnswers) => {
    setVisit((v) => ({ ...v, answers: change(v.answers) }));
    // Today's word is kept as soon as they choose or type it.
    const today = keepToday(ritual, change(visit.answers), kept, new Date());
    if (today) store(today);
  };
  /** While a finger is on a picture, the page stays still and a swipe does not go back. */
  const [touching, setTouching] = useState(false);
  const onTouching = (now: boolean) => {
    // Straight to the page first: a quick finger would scroll it before the screen is drawn again.
    scrollRef.current?.setNativeProps({ scrollEnabled: !now });
    setTouching(now);
    if (Platform.OS === 'ios') navigation.setOptions({ gestureEnabled: !now });
  };

  // The phone's own back button does what Back does.
  const backRef = useRef(back);
  useEffect(() => {
    backRef.current = back;
  });
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        backRef.current();
        return true;
      });
      return () => subscription.remove();
    }, []),
  );

  const heading = (text: string) => (
    <Words
      innerRef={headingRef}
      size={29}
      style={[styles.serif, styles.heading]}
      accessibilityRole="header"
    >
      {text}
    </Words>
  );
  const shade = RITUAL_SHADES[screen?.shade ?? 0] ?? RITUAL_SHADES[0];

  let right: React.ReactNode = null;
  let body: React.ReactNode;
  let footer: React.ReactNode;

  if (visit.place === 'reminders' && !visit.paused && circle) {
    return (
      <CircleReminderScreen
        ritual={ritual}
        circle={circle}
        saved={saved}
        done={kept.doneOn}
        shell={(content, buttons) => (
          <Shell scrollRef={scrollRef} onBack={back}>
            {{ body: content, footer: buttons }}
          </Shell>
        )}
        heading={heading(ritual.reminders.heading ?? T.reminders.heading)}
        onSaved={async (next, allowed) => {
          setRefused(!allowed);
          await changeReminders(next);
          setVisit((v) => moveTo(ritual, v, 'reminders-set'));
        }}
        onNotNow={() => {
          // This is also how they stop them.
          if (saved) void changeReminders(null);
          follow('start');
        }}
      />
    );
  }
  if (visit.place === 'reminders' && !visit.paused) {
    return (
      <ReminderScreen
        ritual={ritual}
        answers={visit.answers}
        saved={saved}
        shell={(content, buttons) => (
          <Shell scrollRef={scrollRef} onBack={back}>
            {{ body: content, footer: buttons }}
          </Shell>
        )}
        heading={heading(ritual.reminders.heading ?? T.reminders.heading)}
        onSaved={async (next) => {
          await changeReminders(next);
          if (next) setVisit((v) => moveTo(ritual, v, 'reminders-set'));
          else setVisit(newVisit(ritual, kept));
        }}
        onNotNow={() => {
          // With no "No thank you" to choose, this is how they stop them.
          if (saved && ritual.reminders.daily.fixed) void changeReminders(null);
          follow('start');
        }}
      />
    );
  }
  if (visit.place === 'reminders-set' && !visit.paused) {
    body = (
      <>
        <Eyebrow>{T.reminders.setEyebrow}</Eyebrow>
        {heading(T.reminders.setHeading)}
        {refused && ritual.reminders.note ? (
          <View style={[styles.box, styles.gold]}>
            <Words live>{ritual.reminders.note}</Words>
          </View>
        ) : null}
        {saved ? <ReminderCards ritual={ritual} answers={visit.answers} saved={saved} /> : null}
      </>
    );
    const now = saved && offersItNow(ritual.reminders, saved, new Date());
    footer = (
      <>
        <Footnote text={ritual.reminders.setNote} />
        <MainButton label={T.done} onPress={() => follow('start')} />
        {now === 'quick' && ritual.short ? (
          <SecondButton
            label={ritual.short}
            onPress={() => follow(ritualScreen(ritual, 'quick').id)}
          />
        ) : null}
        {now === 'start' ? (
          <SecondButton label={ritual.begin} onPress={() => follow('begin')} />
        ) : null}
        {now === 'begin' ? (
          <SecondButton
            label={ritual.begin}
            onPress={() => {
              didItToday();
              follow(placeToOpen(ritual, 'begin'));
            }}
          />
        ) : null}
      </>
    );
  } else if (screen === null) {
    const why = (
      <TextLink label={T.whyThisHelps} onPress={() => follow(ritualScreen(ritual, 'why').id)} />
    );
    right = ritual.lookBack || ritual.whyOnTop ? why : null;
    body = (
      <>
        <Eyebrow>{ritual.eyebrow}</Eyebrow>
        {heading(exercise.title)}
        <Words size={19} style={[styles.serif, styles.italic]}>
          {ritual.tagline}
        </Words>
        <Words color={C.soft}>{ritual.useWhen}</Words>
        {ritual.intro ? (
          <View style={[styles.box, { backgroundColor: shade.box }]}>
            <Bold text={ritual.intro} />
          </View>
        ) : null}
        <View style={[styles.box, styles.outline, { backgroundColor: shade.box }]}>
          {ritual.outline.map((row, i) => (
            <View key={row.title} style={[styles.outlineRow, i > 0 && styles.outlineRuled]}>
              <Words
                size={row.mark ? 20 : undefined}
                color={C.gold}
                style={row.mark ? [styles.serif, styles.outlineMark] : styles.outlineNumber}
              >
                {row.mark ?? i + 1}
              </Words>
              <Words size={16} style={styles.flex}>
                {row.title}
              </Words>
              <Words size={13} color={C.soft}>
                {row.time}
              </Words>
            </View>
          ))}
        </View>
        {ritual.outlineNote ? <Words color={C.soft}>{ritual.outlineNote}</Words> : null}
        {ritual.outlineBox ? (
          <View style={[styles.box, { backgroundColor: shade.box }]}>
            <Bold text={ritual.outlineBox} />
          </View>
        ) : null}
      </>
    );
    footer = (
      <>
        {ritual.remindersLink ? (
          <TextLink label={ritual.remindersLink} onPress={() => follow('reminders')} />
        ) : null}
        <MainButton label={ritual.begin} onPress={() => follow('begin')} />
        {ritual.lookBack && ritual.lookBackButton ? (
          <SecondButton
            label={ritual.lookBack}
            onPress={() => follow(ritualScreen(ritual, 'look-back').id)}
          />
        ) : null}
        {ritual.short ? (
          <SecondButton
            label={ritual.short}
            onPress={() => follow(ritualScreen(ritual, 'quick').id)}
          />
        ) : null}
        <View style={styles.links}>
          {ritual.lookBackButton ? null : ritual.lookBack ? (
            <TextLink
              label={ritual.lookBack}
              onPress={() => follow(ritualScreen(ritual, 'look-back').id)}
            />
          ) : ritual.whyOnTop ? (
            <View />
          ) : (
            why
          )}
          {ritual.link ? (
            <TextLink label={ritual.link.text} onPress={() => follow(ritual.link!.to)} />
          ) : null}
          {ritual.remindersLink ? null : (
            <TextLink label={T.myReminders} onPress={() => follow('reminders')} />
          )}
        </View>
      </>
    );
  } else {
    const isSet = !!saved && plannedReminders(ritual.reminders, saved, new Date()).length > 0;
    const canRemind = !(ritual.reminders.askOnce && isSet);
    const buttons = ritualButtons(ritual, screen, visit.answers, canRemind);
    const shown = filledScreen(ritual, screen, visit.answers);
    if (screen.role === 'step') {
      right = (
        <View style={styles.headerRight}>
          <Words size={13} color={C.soft}>
            {T.stepOf(screen.step!, ritual.outline.length)}
          </Words>
          <Pressable
            onPress={pause}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={T.pause}
            style={({ pressed }) => [styles.pause, pressed && styles.pressed]}
          >
            <Icon name="pause" size={13} color={C.gold} />
            <Words size={14}>{T.pause}</Words>
          </Pressable>
        </View>
      );
    }
    body = (
      <>
        <Eyebrow>{screenEyebrow(screen, visit.answers)}</Eyebrow>
        {heading(screenHeading(shown, visit.answers))}
        <Blocks
          key={screen.id}
          ritual={ritual}
          screen={shown}
          boxColour={shade.box}
          answers={visit.answers}
          setAnswers={setAnswers}
          onTouching={onTouching}
          onGo={follow}
          saved={saved}
          onLink={(to) =>
            router.push({ pathname: '/practices/exercise/[slug]', params: { slug: to } })
          }
        />
      </>
    );
    footer = (
      <>
        {screen.note ? (
          <Words size={14} color={C.soft}>
            {screen.note}
          </Words>
        ) : null}
        {buttons.linksAbove.map((l) => (
          <TextLink key={l.label} label={l.label} onPress={() => follow(l.to, l.clears)} />
        ))}
        {buttons.above ? (
          <SecondButton
            label={buttons.above.label}
            onPress={() => follow(buttons.above!.to, buttons.above!.clears)}
          />
        ) : null}
        {buttons.main ? (
          <MainButton
            label={buttons.main.label}
            quiet={buttons.quiet}
            onPress={() => follow(buttons.main!.to, buttons.main!.clears)}
          />
        ) : null}
        {buttons.second ? (
          <SecondButton
            label={buttons.second.label}
            onPress={() => follow(buttons.second!.to, buttons.second!.clears)}
          />
        ) : null}
        {buttons.links.map((l) => (
          <TextLink key={l.label} label={l.label} onPress={() => follow(l.to, l.clears)} />
        ))}
        {buttons.canStop ? <TextLink label={T.needToStop} onPress={pause} /> : null}
      </>
    );
  }

  return (
    <Shell
      scrollRef={scrollRef}
      onBack={back}
      right={right}
      still={touching}
      background={shade.background}
      progress={
        screen?.role === 'step'
          ? {
              n: screen.step!,
              total: ritual.outline.length,
              marks: ritual.outline.map((o) => o.mark),
            }
          : undefined
      }
    >
      {{ body, footer }}
    </Shell>
  );
}

function readKept(key: string, ritual: Ritual): RitualKept {
  let raw: unknown = null;
  try {
    raw = JSON.parse(SecureStore.getItem(key) ?? 'null');
  } catch {
    // Unreadable: start with nothing kept.
  }
  return parseRitualKept(raw, ritual, Date.now());
}

/* ---------------------------------------------------------------- the frame */

function Shell({
  scrollRef,
  onBack,
  right,
  progress,
  background = RITUAL_SHADES[0].background,
  still = false,
  children,
}: {
  scrollRef: React.RefObject<ScrollView | null>;
  onBack: () => void;
  right?: React.ReactNode;
  progress?: { n: number; total: number; marks: (string | null)[] };
  background?: string;
  /** Holds the page still while a finger is on a picture. */
  still?: boolean;
  children: { body: React.ReactNode; footer: React.ReactNode };
}) {
  const focused = useIsFocused();
  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: background }]}>
      {focused ? <StatusBar style="light" /> : null}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <View style={styles.header}>
          <Pressable
            onPress={onBack}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={T.back}
            style={({ pressed }) => [styles.back, pressed && styles.pressed]}
          >
            <Icon name="chevronLeft" size={20} color={C.text} />
            <Words>{T.back}</Words>
          </Pressable>
          {right}
        </View>
        {progress ? (
          <View
            style={styles.segments}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: progress.total, now: progress.n }}
          >
            {Array.from({ length: progress.total }, (_, i) => (
              <View key={i} style={styles.segmentPart}>
                {progress.marks[i] ? (
                  <Words
                    size={17}
                    color={i < progress.n ? C.gold : C.placeholder}
                    style={[styles.serif, styles.center]}
                  >
                    {progress.marks[i]}
                  </Words>
                ) : null}
                <View style={[styles.segment, i < progress.n && styles.segmentOn]} />
              </View>
            ))}
          </View>
        ) : null}
        {/* The buttons scroll with the words, so nothing is cut off at the largest text sizes. */}
        <ScrollView
          ref={scrollRef}
          scrollEnabled={!still}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.body}>{children.body}</View>
          <View style={styles.footer}>{children.footer}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Text whose line height grows with the phone's text size, like the rest of the app's. */
function Words({
  children,
  size = 15,
  color = C.text,
  style,
  innerRef,
  accessibilityRole,
  live = false,
}: {
  children: React.ReactNode;
  size?: number;
  color?: string;
  style?: StyleProp<TextStyle>;
  innerRef?: React.RefObject<Text | null>;
  accessibilityRole?: 'header';
  live?: boolean;
}) {
  const lineHeight = Math.round(size * (size > 17 ? 1.3 : 1.5)) * PixelRatio.getFontScale();
  return (
    <Text
      ref={innerRef}
      accessibilityRole={accessibilityRole}
      accessibilityLiveRegion={live ? 'polite' : 'none'}
      style={brandFont(
        StyleSheet.flatten([
          { fontFamily: fontFamily.system, fontSize: size, lineHeight, color },
          style,
        ]),
      )}
    >
      {children}
    </Text>
  );
}

const Eyebrow = ({ children }: { children: string }) => (
  <Words size={12} color={C.gold} style={styles.eyebrow}>
    {children}
  </Words>
);

/** The bold face of whichever typeface the words around it are in. */
const strongFace = (style: StyleProp<TextStyle>) => ({
  fontFamily:
    StyleSheet.flatten(style)?.fontFamily === fontFamily.serif
      ? fontFamily.serifStrong
      : fontFamily.systemStrong,
});

const Bold = ({ text, ...rest }: { text: string } & Partial<Parameters<typeof Words>[0]>) => (
  <Words {...rest}>
    {boldParts(text).map((p) => (
      <Text key={p.text} style={p.bold && strongFace(rest.style)}>
        {p.text}
      </Text>
    ))}
  </Words>
);

const MainButton = ({
  label,
  onPress,
  disabled = false,
  quiet = false,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** An outline until it is the next thing to do. The same size, so nothing moves. */
  quiet?: boolean;
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityState={{ disabled }}
    style={({ pressed }) => [
      styles.main,
      quiet && styles.quiet,
      (pressed || disabled) && styles.pressed,
    ]}
  >
    <Words size={17} color={quiet ? C.text : C.onButton} style={[styles.bold, styles.center]}>
      {label}
    </Words>
  </Pressable>
);

const SecondButton = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    style={({ pressed }) => [styles.second, pressed && styles.pressed]}
  >
    <Words size={16} style={styles.center}>
      {label}
    </Words>
  </Pressable>
);

/** The button that does what touching the picture does. */
const GuideButton = ({
  label,
  quiet,
  onPress,
}: {
  label: string;
  quiet: boolean;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    style={({ pressed }) => [styles.main, quiet && styles.quiet, pressed && styles.pressed]}
  >
    <Words
      size={15}
      color={quiet ? C.text : C.onButton}
      style={[styles.center, !quiet && styles.bold]}
    >
      {label}
    </Words>
  </Pressable>
);

const TextLink = ({ label, onPress }: { label: string; onPress: () => void }) => (
  <Pressable
    onPress={onPress}
    hitSlop={10}
    accessibilityRole="button"
    style={({ pressed }) => [styles.link, pressed && styles.pressed]}
  >
    <Words color={C.gold} style={styles.underline}>
      {label}
    </Words>
  </Pressable>
);

/** Small words over the buttons. */
const Footnote = ({ text }: { text: string | null }) =>
  text ? (
    <Words size={14} color={C.soft}>
      {text}
    </Words>
  ) : null;

/** Ten seconds, only if they want it. A screen reader hears when it starts and when it ends. */
function CountDown({ block: b }: { block: Extract<RitualBlock, { type: 'count' }> }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!left) return;
    const timer = setTimeout(() => {
      setLeft(left - 1);
      if (left === 1) AccessibilityInfo.announceForAccessibility(b.end);
    }, 1000);
    return () => clearTimeout(timer);
  }, [left, b.end]);
  return (
    <View style={styles.countDown}>
      {left ? (
        <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Words size={60} color={C.gold} style={[styles.serif, styles.center]}>
            {left}
          </Words>
          <Words style={styles.center}>{b.during}</Words>
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setLeft(10);
            AccessibilityInfo.announceForAccessibility(b.during);
          }}
          style={({ pressed }) => [styles.second, styles.gold, pressed && styles.pressed]}
        >
          <Words size={16} color={C.gold} style={styles.center}>
            {left === null ? b.text : b.again}
          </Words>
        </Pressable>
      )}
      {!left && (
        <Words size={14} color={C.soft} style={styles.center}>
          {b.note}
        </Words>
      )}
    </View>
  );
}

/** The words under a choice, read out when they change. */
const Message = ({
  text,
  boxColour,
  plain = false,
}: {
  text: string | null;
  boxColour: string;
  plain?: boolean;
}) =>
  text && plain ? (
    <Words size={14} color={C.soft} live>
      {text}
    </Words>
  ) : text ? (
    <View style={[styles.box, { backgroundColor: boxColour }]}>
      <Words live>{text}</Words>
    </View>
  ) : null;

/** Selected shows as a heavier border and bolder words, not colour alone. */
function Option({
  label,
  on,
  onPress,
  boxColour,
  style,
  toggle = false,
  quote = false,
  name,
}: {
  label: string;
  /** What a screen reader says, where the button has only a short form. */
  name?: string;
  on: boolean;
  onPress: () => void;
  boxColour: string;
  style?: object;
  toggle?: boolean;
  /** Words to say, written like them. */
  quote?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={toggle ? 'togglebutton' : 'button'}
      accessibilityLabel={name}
      accessibilityState={toggle ? { checked: on } : { selected: on }}
      style={[styles.option, on && [styles.optionOn, { backgroundColor: boxColour }], style]}
    >
      {quote ? (
        <Words size={19} style={[styles.serif, styles.italic, styles.quoteOption]}>
          {label}
        </Words>
      ) : (
        <Words size={14} style={[styles.center, on && styles.bold]}>
          {label}
        </Words>
      )}
    </Pressable>
  );
}

/** A circle to tick, with the words beside it. `role`: one of several, or each on its own. */
function TickRow({
  label,
  on,
  onPress,
  boxColour,
  role,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
  boxColour: string;
  role: 'radio' | 'checkbox';
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityState={{ checked: on }}
      style={[
        styles.option,
        styles.tickRow,
        on && [styles.optionOn, styles.tickRowOn, { backgroundColor: boxColour }],
      ]}
    >
      <View style={styles.tick}>{on ? <Icon name="check" size={13} color={C.gold} /> : null}</View>
      <Words style={styles.flex}>{label}</Words>
    </Pressable>
  );
}

/** One box with what is chosen, which opens the whole list under it. */
function DropDown({
  label,
  options,
  value,
  onChange,
  boxColour,
}: {
  label: string;
  options: readonly { id: string; label: string }[];
  value: string | undefined;
  onChange: (id: string) => void;
  boxColour: string;
}) {
  const [open, setOpen] = useState(false);
  const chosen = options.find((o) => o.id === value)?.label ?? '';
  return (
    <View style={styles.gap}>
      <Words style={styles.bold}>{label}</Words>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${chosen}`}
        accessibilityState={{ expanded: open }}
        style={[styles.option, styles.dropDown, { backgroundColor: boxColour }]}
      >
        <Words size={16} style={styles.flex}>
          {chosen}
        </Words>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} size={16} color={C.text} />
      </Pressable>
      {open
        ? options.map((o) => (
            <TickRow
              key={o.id}
              role="radio"
              label={o.label}
              on={o.id === value}
              boxColour={boxColour}
              onPress={() => {
                onChange(o.id);
                setOpen(false);
              }}
            />
          ))
        : null}
    </View>
  );
}

function useReduceMotion(): boolean {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduce)
      .catch(() => undefined);
    const changed = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduce);
    return () => changed.remove();
  }, []);
  return reduce;
}

/** Fewer choices in a row at larger text sizes, so no word is cut in two. */
function useColumns() {
  const { fontScale } = useWindowDimensions();
  const fewer = fontScale >= 1.7 ? 2 : fontScale >= 1.3 ? 1 : 0;
  return (columns: 1 | 2 | 3 | 4): object => {
    const fit = Math.max(1, columns - fewer);
    return { flexBasis: fit === 1 ? '100%' : fit === 2 ? '45%' : fit === 3 ? '29%' : '21%' };
  };
}

/* --------------------------------------------------------------- the screens */

function Blocks({
  ritual,
  screen,
  boxColour,
  answers,
  setAnswers,
  onTouching,
  onGo,
  onLink,
  saved,
}: {
  ritual: Ritual;
  screen: RitualScreen;
  boxColour: string;
  answers: RitualAnswers;
  setAnswers: (change: (a: RitualAnswers) => RitualAnswers) => void;
  onTouching: (touching: boolean) => void;
  onGo: (to: string, clears?: string) => void;
  onLink: (slug: string) => void;
  saved: SavedReminders | null;
}) {
  const column = useColumns();
  const reduceMotion = useReduceMotion();
  // What a finger is doing to the picture just now, which can change the words under it.
  const [hand, setHand] = useState<RitualHand>(null);
  const move = (picture: Picture, mark?: string) => {
    setHand(null);
    setAnswers((a) => movePicture(picture, a, mark));
    const next = movePicture(picture, answers, mark);
    AccessibilityInfo.announceForAccessibility(pictureSpoken(ritual, screen, picture, next));
  };
  const draw = (b: RitualBlock) => {
    switch (b.type) {
      case 'text':
        return b.size === 'large' ? (
          <Bold text={b.text} size={21} style={styles.serif} />
        ) : (
          <Bold text={b.text} size={16} color={C.soft} />
        );
      case 'label':
        return <Words style={[styles.bold, styles.label]}>{b.text}</Words>;
      case 'quote':
        return (
          <View style={[styles.quote, b.filled && [styles.filled, { backgroundColor: boxColour }]]}>
            {quoteLines(ritual, b.lines, answers).map((line, i) => (
              <View
                key={line}
                style={b.filled && [styles.filledLine, i > 0 && styles.outlineRuled]}
              >
                <Words
                  size={b.size === 'small' || (b.size === 'large' && i > 0) ? 19 : 23}
                  style={[styles.serif, styles.italic]}
                  live
                >
                  {line}
                </Words>
              </View>
            ))}
          </View>
        );
      case 'box': {
        const text = boxWords(ritual, b.text, answers);
        return text ? (
          <View style={[styles.box, { backgroundColor: boxColour }]}>
            <Bold text={text} />
          </View>
        ) : null;
      }
      case 'line':
        return (
          <View style={styles.line}>
            <Words size={20} color={C.gold} style={[styles.serif, styles.italic]}>
              {b.text}
            </Words>
          </View>
        );
      case 'reason':
        return (
          <Words color={C.gold}>
            <Text style={strongFace(null)}>{T.whyThisStep}</Text> {b.text}
          </Words>
        );
      case 'card':
        return (
          <View style={[styles.box, styles.gold]}>
            <Words size={14} color={C.gold} style={styles.bold}>
              {b.name}
            </Words>
            <Bold text={b.text} size={20} style={styles.serif} />
          </View>
        );
      case 'picture':
        return (
          <RitualPicture
            picture={b}
            answers={answers}
            lit={litLights(ritual, b, answers)}
            word={wordOnCard(ritual, b, answers)}
            reduceMotion={reduceMotion}
            onTouching={onTouching}
            onHand={setHand}
            onMark={(mark) => setAnswers((a) => markPicture(b, a, mark))}
            onDone={(mark) => move(b, mark)}
          />
        );
      case 'guide': {
        const picture = screen.blocks.find(
          (x): x is Picture => x.type === 'picture' && x.id === b.picture,
        );
        if (!picture) return null;
        const { text, button } = pictureWords(picture, answers, hand);
        const done = isPictureDone(picture, answers);
        return text || button ? (
          <View style={styles.gap}>
            {text ? <Bold text={text} size={21} style={styles.serif} /> : null}
            {button ? (
              <GuideButton
                label={button}
                quiet={done || sceneHasSoftButton(picture.scene)}
                onPress={() => move(picture)}
              />
            ) : null}
          </View>
        ) : null;
      }
      case 'link': {
        const [before, after] = b.text.split(b.name);
        return (
          <Pressable
            style={styles.line}
            onPress={() => onLink(b.slug)}
            accessibilityRole="link"
            accessibilityLabel={b.text}
          >
            <Words size={20} color={C.gold} style={[styles.serif, styles.italic]}>
              {before}
              <Text style={styles.underline}>{b.name}</Text>
              {after}
            </Words>
          </Pressable>
        );
      }
      case 'notice':
        return (
          <View style={[styles.box, b.plain ? styles.plain : styles.gold]}>
            <Bold text={b.text} />
          </View>
        );
      case 'points':
        if (b.marks) {
          return (
            <View style={styles.bigPoints}>
              {b.lines.map((line, i) => (
                <View key={line} style={styles.bigPoint} accessible>
                  <View
                    style={styles.mark}
                    importantForAccessibility="no-hide-descendants"
                    accessibilityElementsHidden
                  >
                    <Words size={42} color={C.gold} style={styles.serif}>
                      {b.marks![i]}
                    </Words>
                  </View>
                  <View style={styles.flex}>
                    {boldParts(line).map((p) =>
                      p.bold ? (
                        <Words key={p.text} size={21} style={styles.serif}>
                          {p.text.trim()}
                        </Words>
                      ) : (
                        <Words key={p.text} color={C.soft}>
                          {p.text.trim()}
                        </Words>
                      ),
                    )}
                  </View>
                </View>
              ))}
            </View>
          );
        }
        if (b.big) {
          return (
            <View style={styles.bigPoints}>
              {b.lines.map((line, i) => (
                <View key={line} style={styles.bigPoint} accessible>
                  <View style={styles.bigNumber}>
                    <Words color={C.gold} style={styles.bold}>
                      {i + 1}
                    </Words>
                  </View>
                  <View style={styles.flex}>
                    <Bold text={line} size={21} style={styles.serif} />
                  </View>
                </View>
              ))}
            </View>
          );
        }
        return (
          <View
            style={
              b.text ? [styles.box, styles.gapSmall, { backgroundColor: boxColour }] : styles.gap
            }
          >
            {b.text ? (
              <Words color={C.gold} style={styles.bold}>
                {b.text}
              </Words>
            ) : null}
            {b.lines.map((line, i) => (
              <View key={line} style={styles.point} accessible>
                <Words color={b.numbered ? C.gold : C.text} style={b.numbered && styles.number}>
                  {b.numbered ? i + 1 : '•'}
                </Words>
                <View style={styles.flex}>
                  <Bold text={line} />
                </View>
              </View>
            ))}
          </View>
        );
      case 'taps': {
        const count = Number(answers[b.id] ?? 0);
        return (
          <View style={styles.gap}>
            <Words style={styles.bold}>{b.text}</Words>
            <View style={styles.options}>
              {b.labels.map((label, i) => (
                <Option
                  key={label}
                  toggle
                  label={label}
                  on={i < count}
                  boxColour={boxColour}
                  style={column(3)}
                  onPress={() => setAnswers((a) => tapCount(a, b.id, i))}
                />
              ))}
            </View>
            <Message text={b.messages[count] ?? null} boxColour={boxColour} />
          </View>
        );
      }
      case 'date':
        return answers[b.id] ? (
          <View style={[styles.second, styles.gold]}>
            <Words size={16} style={[styles.bold, styles.center]} live>
              {fullDate(new Date())}
            </Words>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => setAnswers((a) => ({ ...a, [b.id]: 'on' }))}
            style={({ pressed }) => [styles.second, styles.gold, pressed && styles.pressed]}
          >
            <Words size={16} color={C.gold} style={styles.center}>
              {b.text}
            </Words>
          </Pressable>
        );
      case 'count':
        return <CountDown block={b} />;
      case 'time':
        return (
          <TimeBox
            label={b.text}
            note={b.note}
            value={answers[b.id] ?? null}
            onChange={(at) => setAnswers((a) => ({ ...a, [b.id]: at }))}
          />
        );
      case 'button':
        return b.link ? (
          <TextLink label={b.text} onPress={() => onGo(b.to, b.clears ?? undefined)} />
        ) : (
          <SecondButton label={b.text} onPress={() => onGo(b.to, b.clears ?? undefined)} />
        );
      case 'ticks':
        return (
          <View style={styles.gap}>
            {b.lines.map((line, i) => (
              <TickRow
                key={line}
                role="checkbox"
                label={line}
                on={tickedLines(answers, b.id).includes(i)}
                boxColour={boxColour}
                onPress={() => setAnswers((a) => tickLine(a, b.id, i))}
              />
            ))}
          </View>
        );
      case 'next-time': {
        const { circle } = ritual.reminders;
        const next = circle && saved?.circle ? nextMorning(circle, saved.circle, new Date()) : null;
        if (!next) return null;
        const day = next.tomorrow
          ? T.reminders.tomorrow.toLowerCase()
          : T.reminders.dayNames[next.day.getDay()]!;
        return (
          <View style={[styles.box, styles.nextTime, { backgroundColor: boxColour }]}>
            <Words>{b.text.replace('{day}', day).replace('{time}', saved!.circle!.morning)}</Words>
            <TextLink label={b.label} onPress={() => onGo('reminders')} />
          </View>
        );
      }
      case 'choice':
        if (b.look === 'dropdown') {
          return (
            <DropDown
              label={b.text ?? screen.heading}
              options={b.options}
              value={answers[b.id]}
              boxColour={boxColour}
              onChange={(o) => setAnswers((a) => chooseOption(ritual, screen, a, b.id, o))}
            />
          );
        }
        return (
          <View style={styles.gap}>
            {b.text ? <Words style={styles.bold}>{b.text}</Words> : null}
            <View style={styles.options}>
              {b.options.map((o) => {
                const on = chosenOptions(b, answers).includes(o);
                const choose = () => setAnswers((a) => chooseOption(ritual, screen, a, b.id, o.id));
                return b.look === 'rows' ? (
                  <TickRow
                    key={o.id}
                    role="radio"
                    label={o.label}
                    on={on}
                    boxColour={boxColour}
                    onPress={choose}
                  />
                ) : (
                  <Option
                    key={o.id}
                    label={o.label}
                    on={on}
                    boxColour={boxColour}
                    style={column(b.columns)}
                    quote={b.quotes}
                    onPress={choose}
                  />
                );
              })}
            </View>
            <Message text={choiceMessage(b, answers)} boxColour={boxColour} plain={b.plain} />
          </View>
        );
      case 'toggle': {
        const on = !!answers[b.id];
        return (
          <View style={styles.gap}>
            <Option
              toggle
              label={b.text}
              on={on}
              boxColour={boxColour}
              onPress={() => setAnswers((a) => switchToggle(a, b.id))}
            />
            <Message text={on ? b.message : null} boxColour={boxColour} />
          </View>
        );
      }
      case 'input':
        return (
          <View style={styles.gapSmall}>
            <Words style={styles.bold}>{b.text}</Words>
            <TextInput
              multiline={!b.max}
              maxLength={b.max ?? RITUAL_INPUT_MAX}
              accessibilityLabel={b.text}
              placeholder={b.placeholder ?? undefined}
              placeholderTextColor={C.placeholder}
              selectionColor={C.gold}
              value={answers[b.id] ?? ''}
              onChangeText={(value) => setAnswers((a) => writeWords(screen, a, b.id, value))}
              style={[
                styles.input,
                b.max ? styles.oneLine : null,
                b.tall && styles.tall,
                { backgroundColor: boxColour },
              ]}
            />
          </View>
        );
      case 'counts':
        return (
          <View style={styles.counts}>
            {b.items
              .filter((i) => isShown(i.when, answers))
              .map((i) => (
                <View
                  key={i.label}
                  accessible
                  style={[styles.count, { backgroundColor: boxColour }]}
                >
                  <Words>{i.label}</Words>
                  <Words size={30} color={C.gold} style={styles.serif}>
                    {i.number}
                  </Words>
                  <Words size={13} color={C.soft} style={styles.center}>
                    {i.note}
                  </Words>
                </View>
              ))}
          </View>
        );
      case 'slip':
        return (
          <RitualSlip block={b} answers={answers} setAnswers={setAnswers} onTouching={onTouching} />
        );
      case 'signed-slip':
        return <SignedSlip block={b} answers={answers} />;
      case 'answers': {
        const written = writtenAnswers(ritual, b.items, answers);
        return written.length > 0 ? (
          <View style={styles.quote}>
            {written.map((w) => (
              <View key={w.id}>
                <Words color={C.gold} style={styles.bold}>
                  {w.label}
                </Words>
                <Words size={w.quote ? 19 : 16} style={w.quote && [styles.serif, styles.italic]}>
                  {w.value}
                </Words>
              </View>
            ))}
          </View>
        ) : null;
      }
    }
  };
  return screen.blocks.map((b, i) =>
    isShown(b.when, answers) ? <View key={i}>{draw(b)}</View> : null,
  );
}

/* --------------------------------------------------------------- reminders */

function ReminderScreen({
  ritual,
  answers,
  saved,
  shell,
  heading,
  onSaved,
  onNotNow,
}: {
  ritual: Ritual;
  /** What they have chosen on this visit, which can move the look-back a day. */
  answers: RitualAnswers;
  saved: SavedReminders | null;
  shell: (body: React.ReactNode, footer: React.ReactNode) => React.ReactElement;
  heading: React.ReactNode;
  onSaved: (next: SavedReminders | null) => Promise<void>;
  onNotNow: () => void;
}) {
  const [r] = useState(() => remindersFor(ritual.reminders, answers, saved, new Date()));
  const column = useColumns();
  const largeText = useWindowDimensions().fontScale >= 1.3;
  const [choice, setChoice] = useState(() => choiceFromSaved(r, saved, new Date()));
  const [off, setOff] = useState(false);
  const [problem, setProblem] = useState<ReminderProblem | null>(null);
  const [saving, setSaving] = useState(false);
  const box = RITUAL_SHADES[0].box;
  const daily = r.daily.options.find((o) => o.id === choice.daily);
  const look = r.lookBack.options.find((o) => o.id === choice.lookBack);

  const save = async () => {
    const wrong = reminderProblem(r, choice, new Date());
    setProblem(wrong);
    if (wrong) return;
    setSaving(true);
    try {
      const next = saveReminders(r, choice, new Date(), saved);
      // Permission is asked for only now, and only when there is something to send.
      if (next && !(await allowReminders())) return setOff(true);
      setOff(false);
      await onSaved(next);
    } finally {
      setSaving(false);
    }
  };

  const problemBox = problem ? (
    <View style={[styles.box, styles.gold]}>
      <Words live>{T.reminders[problem]}</Words>
    </View>
  ) : null;
  const asks = asksForMoment(r, choice);
  const momentChosen = r.moment?.options.find((o) => o.id === choice.moment);
  const moment = r.moment ? (
    <>
      <Words style={styles.bold}>{r.moment.text}</Words>
      <View style={styles.options}>
        {r.moment.options.map((o) => (
          <Option
            key={o.id}
            label={o.label}
            on={choice.moment === o.id}
            boxColour={box}
            style={column(2)}
            onPress={() => {
              setProblem(null);
              setChoice((c) => ({ ...c, moment: o.id }));
            }}
          />
        ))}
      </View>
      {asks ? (
        <DateBox
          label={r.moment.dayLabel}
          value={choice.momentDay}
          stacked={false}
          onChange={(day) => setChoice((c) => ({ ...c, momentDay: day }))}
        >
          <TimeBox
            label={r.moment.timeLabel}
            note={r.moment.boxed ? momentChosen?.message : null}
            value={choice.momentAt}
            onChange={(at) => setChoice((c) => ({ ...c, momentAt: at }))}
          />
        </DateBox>
      ) : null}
      {asks ? problemBox : null}
      {r.moment.boxed ? (
        <Message text={momentChosen ? null : r.moment.start} boxColour={box} />
      ) : momentChosen?.message || r.moment.start ? (
        <Words size={14} color={C.soft} live>
          {momentChosen?.message ?? r.moment.start}
        </Words>
      ) : null}
    </>
  ) : null;
  const fixed = r.daily.fixed ? (
    <TimeBox
      label={r.daily.text}
      note={r.daily.fixed}
      value={choice.times[0] ?? r.daily.options[0]!.times[0]!.at}
      onChange={(at) => setChoice((c) => ({ ...c, times: [at] }))}
    />
  ) : null;
  const repeating = (
    <>
      <Words style={styles.bold}>{r.daily.text}</Words>
      <View style={styles.options}>
        {r.daily.options.map((o) => (
          <Option
            key={o.id}
            label={o.label}
            on={choice.daily === o.id}
            boxColour={box}
            style={column(r.daily.options.length === 2 || r.daily.options.some(isOnDate) ? 2 : 3)}
            onPress={() => {
              setProblem(null);
              setChoice((c) => chooseDaily(r, c, o.id));
            }}
          />
        ))}
        {/* Three in two columns: the last stays as wide as the others. */}
        {r.daily.options.length === 3 && r.daily.options.some(isOnDate) ? (
          <View style={[styles.optionSpace, column(2)]} />
        ) : null}
      </View>
      <Message text={daily ? daily.message : r.daily.start} boxColour={box} />
      {daily && daily.weekday !== null ? (
        <View style={styles.days}>
          {[1, 2, 3, 4, 5, 6, 0].map((day) => (
            <Option
              key={day}
              label={T.reminders.days[day]!}
              name={T.reminders.dayNames[day]}
              on={choice.weekday === day}
              boxColour={box}
              style={largeText ? styles.dayWide : styles.day}
              onPress={() => setChoice((c) => ({ ...c, weekday: day }))}
            />
          ))}
        </View>
      ) : null}
      {isOnDate(daily) ? (
        <>
          <DateBox
            value={choice.dailyDay}
            stacked={!largeText}
            onChange={(day) => setChoice((c) => ({ ...c, dailyDay: day }))}
          >
            <TimeBox
              label={daily.times[0]!.label}
              note={daily.times[0]!.note}
              value={choice.times[0] ?? daily.times[0]!.at}
              stacked={!largeText}
              onChange={(at) => setChoice((c) => ({ ...c, times: [at] }))}
            />
          </DateBox>
          {problemBox}
        </>
      ) : daily && daily.times.length > 0 ? (
        <View style={largeText || daily.times.length === 1 ? styles.gap : styles.counts}>
          {daily.times.map((t, i) => (
            <TimeBox
              key={t.label}
              label={t.label}
              note={t.note}
              value={choice.times[i] ?? t.at}
              stacked={daily.times.length > 1 && !largeText}
              onChange={(at) =>
                setChoice((c) => ({ ...c, times: c.times.map((x, n) => (n === i ? at : x)) }))
              }
            />
          ))}
        </View>
      ) : null}
    </>
  );
  const onceTime = look?.time ? (
    <TimeBox
      label={look.time.label}
      note={look.time.note}
      value={choice.lookBackAt ?? look.time.at}
      stacked={look.day === 'chosen' && !largeText}
      onChange={(at) => setChoice((c) => ({ ...c, lookBackAt: at }))}
    />
  ) : null;
  const once = (
    <>
      <Words style={styles.bold}>{r.lookBack.text}</Words>
      <View style={styles.options}>
        {r.lookBack.options
          .filter((o) => !o.hidden)
          .map((o) => (
            <Option
              key={o.id}
              label={o.label}
              on={choice.lookBack === o.id}
              boxColour={box}
              style={column(r.lookBack.options.filter((x) => !x.hidden).length === 2 ? 2 : 3)}
              onPress={() => setChoice((c) => chooseLookBack(r, c, o.id))}
            />
          ))}
      </View>
      <Message text={look ? look.message : r.lookBack.start} boxColour={box} />
      {look?.day === 'chosen' ? (
        <DateBox
          value={choice.lookBackDay}
          stacked={!largeText}
          onChange={(day) => setChoice((c) => ({ ...c, lookBackDay: day }))}
        >
          {onceTime}
        </DateBox>
      ) : (
        onceTime
      )}
      {asks || isOnDate(daily) ? null : problemBox}
    </>
  );
  const questions = r.lookBack.options.length > 0 ? once : null;
  const onceFirst = r.lookBack.opens === 'quick' || r.lookBack.first;
  return shell(
    <>
      <Eyebrow>{T.reminders.eyebrow}</Eyebrow>
      {heading}
      {/* The one that is sent once comes first when it is the ritual itself, not a look-back. */}
      {onceFirst ? questions : null}
      {fixed ?? (r.daily.options.length > 0 ? repeating : null)}
      {moment}
      {onceFirst ? null : questions}
      {r.note ? (
        <View style={[styles.box, { backgroundColor: box }]}>
          <Words>{r.note}</Words>
        </View>
      ) : null}
      {off ? (
        <View style={[styles.box, styles.gold, styles.gapSmall]}>
          <Words live>{T.reminders.off}</Words>
          <TextLink
            label={T.reminders.openSettings}
            onPress={() => void Linking.openSettings().catch(() => undefined)}
          />
        </View>
      ) : null}
    </>,
    <>
      <Footnote text={r.footnote} />
      <MainButton label={T.reminders.save} onPress={() => void save()} disabled={saving} />
      <SecondButton label={T.notNow} onPress={onNotNow} />
    </>,
  );
}

/** For a ritual with a morning and an evening part: a time for each, the days, and one more try. */
function CircleReminderScreen({
  ritual,
  circle,
  saved,
  done,
  shell,
  heading,
  onSaved,
  onNotNow,
}: {
  ritual: Ritual;
  circle: RitualCircle;
  saved: SavedReminders | null;
  /** The last day they did the morning part. */
  done: string | null;
  shell: (body: React.ReactNode, footer: React.ReactNode) => React.ReactElement;
  heading: React.ReactNode;
  onSaved: (next: SavedReminders, allowed: boolean) => Promise<void>;
  onNotNow: () => void;
}) {
  const column = useColumns();
  const [choice, setChoice] = useState(() => circleChoice(circle, saved?.circle ?? null));
  const [saving, setSaving] = useState(false);
  const box = RITUAL_SHADES[0].box;
  const save = async () => {
    setSaving(true);
    try {
      // Saved even when they say no: what is due then waits on the app's first screen.
      const allowed = await allowReminders();
      await onSaved(saveCircleReminders(circle, choice, new Date(), done, saved), allowed);
    } finally {
      setSaving(false);
    }
  };
  const question = (key: 'days' | 'again') => (
    <>
      <Words style={styles.bold}>{circle[key].text}</Words>
      <View style={styles.options}>
        {circle[key].options.map((o) => (
          <Option
            key={o.id}
            label={o.label}
            on={choice[key] === o.id}
            boxColour={box}
            style={column(2)}
            onPress={() => setChoice((c) => ({ ...c, [key]: o.id }))}
          />
        ))}
      </View>
    </>
  );
  return shell(
    <>
      <Eyebrow>{T.reminders.eyebrow}</Eyebrow>
      {heading}
      {(['evening', 'morning'] as const).map((part) => (
        <TimeBox
          key={part}
          label={circle[part].label}
          note={circle[part].note}
          value={choice[part]}
          onChange={(at) => setChoice((c) => ({ ...c, [part]: at }))}
        />
      ))}
      {question('days')}
      {question('again')}
      <Words size={14} color={C.soft}>
        {circle.text}
      </Words>
      {ritual.reminders.note ? (
        <View style={[styles.box, { backgroundColor: box }]}>
          <Words>{ritual.reminders.note}</Words>
        </View>
      ) : null}
    </>,
    <>
      <MainButton label={T.reminders.save} onPress={() => void save()} disabled={saving} />
      <SecondButton label={T.notNow} onPress={onNotNow} />
    </>,
  );
}

const asDate = (at: string): Date => {
  const [h, m] = at.split(':').map(Number) as [number, number];
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
};
const asTime = (d: Date): string =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

/**
 * A date, picked with the phone's own calendar, with its time beside it. Empty until they pick one,
 * and never in the past.
 */
function DateBox({
  label = T.reminders.date,
  value,
  stacked,
  onChange,
  children,
}: {
  label?: string;
  value: string | null;
  stacked: boolean;
  onChange: (day: string) => void;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const date = value ? new Date(`${value}T12:00:00`) : null;
  const text = date ? date.toLocaleDateString() : '';
  const pick = () => {
    if (Platform.OS === 'ios') return setOpen(true);
    DateTimePickerAndroid.open({
      mode: 'date',
      minimumDate: new Date(),
      value: date ?? new Date(),
      onChange: (event, d) => {
        if (event.type === 'set' && d) onChange(localDay(d));
      },
    });
  };
  return (
    <>
      <View style={stacked ? styles.counts : styles.gap}>
        <View
          style={[
            styles.box,
            { backgroundColor: RITUAL_SHADES[0].box },
            stacked ? [styles.timeStacked, styles.date] : styles.timeRow,
          ]}
        >
          <Words style={styles.bold}>{label}</Words>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label} ${text}`}
            style={({ pressed }) => [styles.time, pressed && styles.pressed]}
            onPress={pick}
          >
            <Words size={16}>{text}</Words>
            <Icon name="calendar" size={14} color={C.text} />
          </Pressable>
        </View>
        {children}
      </View>
      {open ? (
        <DateTimePicker
          mode="date"
          display="inline"
          themeVariant="dark"
          accentColor={C.gold}
          minimumDate={new Date()}
          value={date ?? new Date()}
          onChange={(_, d) => {
            setOpen(false);
            if (d) onChange(localDay(d));
          }}
        />
      ) : null}
    </>
  );
}

/** The hour an empty time box opens on. */
const EMPTY_TIME = '12:00';

/** A time, changed with the phone's own time picker. */
function TimeBox({
  label,
  note,
  value,
  stacked = false,
  onChange,
}: {
  label: string;
  /** A small line under the name. */
  note?: string | null;
  /** `null`: empty until they set it. */
  value: string | null;
  stacked?: boolean;
  onChange: (at: string) => void;
}) {
  // The iPhone's own box always shows a time, so an empty one is ours until they tap it.
  const picker =
    Platform.OS === 'ios' && value !== null ? (
      <DateTimePicker
        mode="time"
        display="compact"
        themeVariant="dark"
        accentColor={C.gold}
        accessibilityLabel={label}
        value={asDate(value)}
        onChange={(_, d) => d && onChange(asTime(d))}
      />
    ) : (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value ?? ''}`}
        style={({ pressed }) => [styles.time, pressed && styles.pressed]}
        onPress={() => {
          if (Platform.OS === 'ios') return onChange(EMPTY_TIME);
          DateTimePickerAndroid.open({
            mode: 'time',
            is24Hour: true,
            value: asDate(value ?? EMPTY_TIME),
            onChange: (event, d) => {
              if (event.type === 'set' && d) onChange(asTime(d));
            },
          });
        }}
      >
        <Words size={16}>{value ?? ''}</Words>
        <Icon name="clock" size={14} color={C.text} />
      </Pressable>
    );
  return (
    <View
      style={[
        styles.box,
        { backgroundColor: RITUAL_SHADES[0].box },
        stacked ? styles.timeStacked : styles.timeRow,
      ]}
    >
      <View style={styles.timeName}>
        <Words style={styles.bold}>{label}</Words>
        {note ? (
          <Words size={14} color={C.soft}>
            {note}
          </Words>
        ) : null}
      </View>
      {picker}
    </View>
  );
}

/** What each reminder they chose will look like when it arrives. */
function ReminderCards({
  ritual,
  answers,
  saved,
}: {
  ritual: Ritual;
  answers: RitualAnswers;
  saved: SavedReminders;
}) {
  const [now] = useState(() => new Date());
  const reminders = remindersFor(ritual.reminders, answers, saved, now);
  const { daily, lookBack, missed, circle } = reminders;
  if (circle && saved.circle) {
    return circleCards(circle, missed, saved.circle, saved.done, now).map(({ at, ...words }) => (
      <Card key={words.heading} words={words} time={at} />
    ));
  }
  const shown = lookBack.options.find((o) => o.id === saved.lookBack?.shown);
  const repeated = daily.options.find((o) => o.id === saved.daily?.option);
  const moved = lookBackMoved(reminders, saved, now);
  const once =
    saved.lookBack && shown?.heading && shown.title && shown.body ? (
      <>
        <Card
          words={{
            // "Later today" would no longer be true of the same time tomorrow.
            heading:
              moved && saved.lookBack.shown === saved.lookBack.option
                ? T.reminders.tomorrow
                : shown.heading,
            title: shown.title,
            body: shown.body,
          }}
          time={asTime(new Date(saved.lookBack.at))}
        />
        {moved ? <Words color={C.soft}>{T.reminders.moved}</Words> : null}
      </>
    ) : null;
  return (
    <>
      {lookBack.opens === 'quick' ? once : null}
      {saved.daily ? (
        <Card
          words={{ ...daily, heading: repeated?.heading ?? daily.heading }}
          time={saved.daily.times.join(' · ')}
        />
      ) : null}
      {momentReminders(reminders, saved, now).map((m) => (
        <Card key={m.id} words={m.words} time={asTime(m.at)} />
      ))}
      {lookBack.opens === 'quick' ? null : once}
      {canMiss(reminders, saved) ? <Card words={missed} time={saved.daily!.times[0]!} /> : null}
    </>
  );
}

const Card = ({
  words,
  time,
}: {
  words: { heading: string; title: string; body: string };
  time: string;
}) => (
  <View style={styles.gapSmall}>
    <Words style={styles.bold}>{words.heading}</Words>
    <View style={styles.card} accessible>
      <Image source={require('../../../assets/images/icon.png')} style={styles.cardIcon} />
      <View style={styles.flex}>
        <View style={styles.cardTop}>
          <Words size={13} color={C.onCard}>
            {T.reminders.from}
          </Words>
          <Words size={13} color={C.onCard}>
            {time}
          </Words>
        </View>
        <Words size={16} color={C.onCard} style={styles.bold}>
          {words.title}
        </Words>
        <Words size={14} color={C.onCard}>
          {words.body}
        </Words>
      </View>
    </View>
  </View>
);

const styles = StyleSheet.create({
  optionSpace: { flexGrow: 1 },
  bigPoints: { gap: 18, marginTop: 6 },
  bigPoint: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  bigNumber: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeName: { flexShrink: 1 },
  countDown: { gap: 8 },
  quoteOption: { paddingHorizontal: 7, paddingVertical: 4 },
  filled: { borderWidth: 0, gap: 0, paddingVertical: 6 },
  filledLine: { paddingVertical: 12 },
  mark: { minWidth: 40, alignItems: 'center' },
  outlineMark: { minWidth: 20 },
  segmentPart: { flex: 1, justifyContent: 'flex-end', gap: 3 },
  plain: { borderWidth: 1, borderColor: 'rgba(255,255,255,0.4)' },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  bold: { fontWeight: '700' },
  italic: { fontStyle: 'italic' },
  underline: { textDecorationLine: 'underline' },
  serif: { fontFamily: fontFamily.serif },
  pressed: { opacity: 0.7 },
  gap: { gap: 12 },
  gapSmall: { gap: 8 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44 },
  pause: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 40,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 999,
    paddingHorizontal: 14,
  },
  segments: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
  },
  segment: { height: 3, borderRadius: 2, backgroundColor: C.border },
  segmentOn: { backgroundColor: C.gold },
  content: { flexGrow: 1, paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  body: { gap: 14, flexGrow: 1 },
  footer: { gap: 12, paddingTop: spacing.lg },
  eyebrow: { fontWeight: '700', letterSpacing: 1.4, textTransform: 'uppercase' },
  heading: { marginTop: -8, marginBottom: 4 },
  label: { marginBottom: -4 },
  box: { borderRadius: 14, paddingHorizontal: 16, paddingVertical: 13 },
  gold: { borderWidth: 1, borderColor: C.gold },
  outline: { paddingVertical: 4 },
  outlineRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 9 },
  outlineRuled: { borderTopWidth: 1, borderTopColor: C.border },
  outlineNumber: { fontWeight: '700', minWidth: 12 },
  quote: { borderWidth: 1, borderColor: C.gold, borderRadius: 16, padding: 18, gap: 12 },
  line: { borderTopWidth: 2, borderTopColor: C.button, paddingTop: 14, marginTop: 4 },
  point: { flexDirection: 'row', gap: 10 },
  number: { fontWeight: '700', minWidth: 14 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  option: {
    flexGrow: 1,
    minHeight: 48,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 12,
    // One less when selected, so the heavier border moves nothing.
    padding: 9,
  },
  tall: { minHeight: 132 },
  days: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  day: { flexBasis: '11%', paddingHorizontal: 0 },
  dayWide: { flexBasis: '29%' },
  optionOn: { borderWidth: 2, borderColor: C.gold, padding: 8 },
  tickRow: {
    flexBasis: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 14,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  tickRowOn: { paddingHorizontal: 14, paddingVertical: 11 },
  tick: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.gold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropDown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderColor: C.gold,
    paddingHorizontal: 15,
  },
  nextTime: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  input: {
    minHeight: 72,
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: fontFamily.system,
    fontSize: 16,
    color: C.text,
    textAlignVertical: 'top',
  },
  oneLine: { minHeight: 50, textAlignVertical: 'center' },
  counts: { flexDirection: 'row', gap: 9 },
  count: { flex: 1, alignItems: 'center', borderRadius: 14, padding: 10 },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  date: { flex: 1.4 },
  timeStacked: { flex: 1, gap: 8, paddingHorizontal: 9, paddingVertical: 10 },
  time: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    minHeight: 44,
    borderWidth: 1,
    borderColor: C.gold,
    borderRadius: 10,
    paddingHorizontal: 9,
    backgroundColor: RITUAL_SHADES[0].background,
  },
  card: {
    flexDirection: 'row',
    gap: 12,
    borderRadius: 16,
    backgroundColor: C.card,
    padding: 14,
  },
  cardIcon: { width: 38, height: 38, borderRadius: 9 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  quiet: { backgroundColor: 'transparent', borderColor: C.border },
  main: {
    minHeight: 54,
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.button,
    backgroundColor: C.button,
    paddingHorizontal: 18,
  },
  second: {
    minHeight: 50,
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 18,
  },
  links: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    columnGap: 16,
  },
  link: { minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' },
});
