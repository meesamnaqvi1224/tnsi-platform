import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  PixelRatio,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type TextStyle,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import {
  addStroke,
  clearSignature,
  isApart,
  isShown,
  RITUAL_INPUT_MAX,
  signaturePath,
  SIGNING_PAD,
  signingPoint,
  SLIP_COLORS as P,
  SLIP_NAME_MAX,
  slipKeys,
  slipToShow,
  strokePath,
  type RitualAnswers,
  type RitualBlock,
} from '@tnsi/core';
import { brandFont, fontFamily } from '@/theme';

function Ink({
  children,
  size = 15,
  style,
  hidden = false,
}: {
  children: ReactNode;
  size?: number;
  style?: StyleProp<TextStyle>;
  /** Said by something else, so a screen reader does not say it twice. */
  hidden?: boolean;
}) {
  const lineHeight = Math.round(size * (size > 17 ? 1.3 : 1.5)) * PixelRatio.getFontScale();
  return (
    <Text
      importantForAccessibility={hidden ? 'no' : 'auto'}
      accessibilityElementsHidden={hidden}
      style={brandFont(
        StyleSheet.flatten([
          { fontFamily: fontFamily.system, fontSize: size, lineHeight, color: P.ink },
          style,
        ]),
      )}
    >
      {children}
    </Text>
  );
}

const Paper = ({ name, children }: { name: string; children: ReactNode }) => (
  <View style={styles.paper}>
    <Ink size={12} style={styles.name}>
      {name}
    </Ink>
    {children}
  </View>
);

const Signature = ({ path, width }: { path: string; width: number }) => (
  <Svg
    width={width}
    height={(width * SIGNING_PAD.height) / SIGNING_PAD.width}
    viewBox={`0 0 ${SIGNING_PAD.width} ${SIGNING_PAD.height}`}
  >
    <Path
      d={path}
      fill="none"
      stroke={P.ink}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
);

/** How long the page stays still after a stroke, so the next one of the same signature is whole. */
const BETWEEN_STROKES_MS = 1200;

/** The space they sign in. The page stays still while they do, and they can lift and carry on. */
function SigningPad({
  sign,
  label,
  onTouching,
  onSign,
}: {
  sign: string;
  label: string;
  onTouching: (touching: boolean) => void;
  onSign: (stroke: { x: number; y: number }[]) => void;
}) {
  const [width, setWidth] = useState(0);
  // Followed in a ref, so no movement is lost between two drawings of the screen.
  const stroke = useRef<{ x: number; y: number }[] | null>(null);
  const [line, setLine] = useState('');
  const release = useRef(onTouching);
  useEffect(() => {
    release.current = onTouching;
  });
  const pause = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hold = () => {
    if (pause.current) clearTimeout(pause.current);
    else onTouching(true);
    pause.current = null;
  };
  useEffect(
    () => () => {
      if (pause.current) clearTimeout(pause.current);
      release.current(false);
    },
    [],
  );

  const add = (e: GestureResponderEvent) => {
    if (!stroke.current || width === 0) return;
    const scale = SIGNING_PAD.width / width;
    const { locationX, locationY } = e.nativeEvent;
    const next = signingPoint(locationX * scale, locationY * scale);
    if (!isApart(stroke.current.at(-1), next)) return;
    stroke.current.push(next);
    setLine(strokePath(stroke.current));
  };
  const lift = () => {
    if (!stroke.current) return;
    onSign(stroke.current);
    stroke.current = null;
    setLine('');
    pause.current = setTimeout(() => {
      pause.current = null;
      release.current(false);
    }, BETWEEN_STROKES_MS);
  };
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={label}
      style={[styles.box, styles.pad]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width - 2)}
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderGrant={(e) => {
        stroke.current = [];
        hold();
        add(e);
      }}
      onResponderMove={add}
      onResponderRelease={lift}
      onResponderTerminate={lift}
      // Once they have started, nothing else may take the touch.
      onResponderTerminationRequest={() => false}
    >
      <View pointerEvents="none">
        <View
          style={[
            styles.baseline,
            { top: `${(100 * SIGNING_PAD.baseline) / SIGNING_PAD.height}%` },
          ]}
        />
        {width > 0 ? <Signature path={signaturePath(sign) + line} width={width} /> : null}
      </View>
    </View>
  );
}

export function RitualSlip({
  block: b,
  answers,
  setAnswers,
  onTouching,
}: {
  block: Extract<RitualBlock, { type: 'slip' }>;
  answers: RitualAnswers;
  setAnswers: (change: (a: RitualAnswers) => RitualAnswers) => void;
  onTouching: (touching: boolean) => void;
}) {
  const keys = slipKeys(b.id);
  const sign = answers[keys.sign] ?? '';
  const write = (key: string) => (value: string) => setAnswers((a) => ({ ...a, [key]: value }));
  return (
    <Paper name={b.name}>
      <Ink size={20} style={styles.serif}>
        {b.text}
      </Ink>
      <TextInput
        multiline
        maxLength={RITUAL_INPUT_MAX}
        accessibilityLabel={b.text}
        placeholder={b.placeholder ?? undefined}
        placeholderTextColor={P.placeholder}
        selectionColor={P.name}
        value={answers[keys.words] ?? ''}
        onChangeText={write(keys.words)}
        style={[styles.box, styles.field, styles.words]}
      />
      {isShown(b.typeWhen, answers) ? (
        <>
          <Ink style={styles.label} hidden>
            {b.typeText}
          </Ink>
          <TextInput
            maxLength={SLIP_NAME_MAX}
            accessibilityLabel={b.typeText}
            autoComplete="off"
            selectionColor={P.name}
            value={answers[keys.name] ?? ''}
            onChangeText={write(keys.name)}
            style={[styles.box, styles.field, styles.typed]}
          />
        </>
      ) : (
        <>
          <Ink style={styles.label} hidden>
            {b.signText}
          </Ink>
          <SigningPad
            sign={sign}
            label={sign ? `${b.signText}. ${b.signed}` : b.signText}
            onTouching={onTouching}
            onSign={(stroke) =>
              setAnswers((a) => ({ ...a, [keys.sign]: addStroke(a[keys.sign] ?? '', stroke) }))
            }
          />
        </>
      )}
      <Pressable
        accessibilityRole="button"
        hitSlop={6}
        onPress={() => setAnswers((a) => clearSignature(a, b.id))}
        style={({ pressed }) => [styles.clear, pressed && styles.pressed]}
      >
        <Ink style={styles.underline}>{b.clearText}</Ink>
      </Pressable>
    </Paper>
  );
}

export function SignedSlip({
  block: b,
  answers,
}: {
  block: Extract<RitualBlock, { type: 'signed-slip' }>;
  answers: RitualAnswers;
}) {
  const { words, sign, name } = slipToShow(answers, b.id, b.last);
  return (
    <Paper name={b.name}>
      <Ink size={20} style={styles.serif}>
        {b.text} <Text style={styles.italic}>{words || b.otherwise}</Text>
      </Ink>
      {sign || name ? (
        <View style={styles.signed}>
          <Ink style={styles.bold}>{b.signed}</Ink>
          {sign ? (
            <Signature path={signaturePath(sign)} width={150} />
          ) : (
            <View style={styles.flex}>
              <Ink size={22} style={[styles.serif, styles.slanted]}>
                {name}
              </Ink>
            </View>
          )}
        </View>
      ) : null}
    </Paper>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  serif: { fontFamily: fontFamily.serif },
  italic: { fontFamily: fontFamily.serifItalic },
  slanted: { fontStyle: 'italic' },
  bold: { fontWeight: '600' },
  underline: { textDecorationLine: 'underline' },
  pressed: { opacity: 0.6 },
  paper: { backgroundColor: P.paper, borderRadius: 6, padding: 18, gap: 8 },
  name: { color: P.name, fontWeight: '600', letterSpacing: 1.6, textTransform: 'uppercase' },
  label: { fontWeight: '600', marginTop: 8 },
  box: { backgroundColor: P.box, borderWidth: 1, borderColor: P.border, borderRadius: 8 },
  field: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    fontFamily: fontFamily.serifItalic,
    color: P.ink,
  },
  words: { minHeight: 72, fontSize: 21, textAlignVertical: 'top' },
  typed: { minHeight: 52, fontSize: 25 },
  pad: { overflow: 'hidden', minHeight: 60 },
  baseline: {
    position: 'absolute',
    left: 16,
    right: 16,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: P.border,
  },
  clear: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  signed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginTop: 6,
    paddingTop: 10,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: P.border,
  },
});
