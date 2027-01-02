import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PixelRatio,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Svg, { Circle, Ellipse, G, Path } from 'react-native-svg';
import {
  CIRCLE,
  circleLook,
  FEET,
  FEET_FILL_MS,
  isLayeredScene,
  isPictureDone,
  LIGHT,
  LIGHT_MOVE_MS,
  lightStop,
  markWhenDone,
  MASK,
  MASK_FADE_MS,
  PICTURE_WIDTH,
  pictureLayers,
  pictureMark,
  pictureStateIndex,
  restingAt,
  RITUAL_COLORS as C,
  RITUAL_LIGHT,
  sceneBox,
  sceneScale,
  sceneTouch,
  touchEnd,
  touchMove,
  touchStart,
  warmthOf,
  WORD,
  wordSize,
  type RitualAnswers,
  type RitualHand,
  type RitualLayer,
  type RitualPicture as Picture,
  type Touching,
} from '@tnsi/core';
import { brandFont, fontFamily } from '@/theme';

const SLOW = 900;

type Props = {
  picture: Picture;
  answers: RitualAnswers;
  /** The gold lights that are lit. */
  lit: number[];
  /** Their word, for the card. */
  word: string;
  reduceMotion: boolean;
  /** While a finger is on the picture, the page must not scroll. */
  onTouching: (touching: boolean) => void;
  onHand: (hand: RitualHand) => void;
  onMark: (mark: string | undefined) => void;
  onDone: (mark: string | undefined) => void;
};

/**
 * A ritual's picture. The shapes and how a touch moves them are in `@tnsi/core`; this draws them and
 * passes the finger on. Everything here can also be done with the button under it.
 */
export function RitualPicture(props: Props) {
  const { picture, answers, reduceMotion, onTouching, onHand, onMark, onDone } = props;
  const { scene } = picture;
  const state = pictureStateIndex(picture, answers);
  const mark = answers[pictureMark(picture)];
  const [width, setWidth] = useState(0);
  const scale = (width / PICTURE_WIDTH) * sceneScale(scene);
  // The finger is followed in a ref, so no touch is lost between two drawings of the screen.
  const finger = useRef<Touching | null>(null);
  const [touching, setTouching] = useState<Touching | null>(null);

  const release = useRef(onTouching);
  useEffect(() => {
    release.current = onTouching;
  });
  useEffect(() => () => release.current(false), []);

  const point = (e: GestureResponderEvent) => ({
    x: e.nativeEvent.locationX / scale,
    y: e.nativeEvent.locationY / scale,
  });
  const follow = (next: Touching | null) => {
    finger.current = next;
    setTouching(next);
  };
  const letGo = (cancelled: boolean) => {
    const t = finger.current;
    if (!t) return;
    follow(null);
    onTouching(false);
    const end = touchEnd(t, picture.states[state]!.early !== null, Date.now());
    if (end.done && !cancelled) {
      onHand(null);
      onDone(end.mark);
    } else {
      onMark(end.mark);
      onHand(t.touch === 'tap' || t.touch === 'stir' ? null : 'early');
    }
  };
  const moved = (next: Touching) => {
    if (next === finger.current) return;
    if (next.done) {
      follow(null);
      onTouching(false);
      onHand(null);
      onDone(markWhenDone(next));
      return;
    }
    follow(next);
    if (next.touch === 'trace') onMark(next.mark);
    if (next.touch === 'stir') onHand(next.fast ? 'early' : 'during');
  };
  const touch = sceneTouch(scene, state);

  const layered = isLayeredScene(scene);
  const drawing = layered ? (
    pictureLayers(scene, state, isPictureDone(picture, answers), {
      lit: props.lit,
      at: touching?.at ?? restingAt(scene, state, mark),
      warmth: warmthOf(touching?.mark ?? mark),
      held: touching !== null,
      word: props.word,
    }).map((l) => <Layer key={l.key} layer={l} scale={scale} reduceMotion={reduceMotion} />)
  ) : scene === 'mask' ? (
    <Mask state={state} scale={scale} reduceMotion={reduceMotion} />
  ) : scene === 'light' ? (
    <Light
      state={state}
      staysNear={!!picture.other && !!answers[picture.other]}
      scale={scale}
      reduceMotion={reduceMotion}
    />
  ) : scene === 'feet' ? (
    <Feet full={state > 0} held={!!touching} scale={scale} reduceMotion={reduceMotion} />
  ) : scene.startsWith('word') ? (
    <WordCard {...props} state={state} scale={scale} touching={touching} mark={mark} />
  ) : (
    <LightCircle {...props} state={state} scale={scale} touching={touching} mark={mark} />
  );
  const height = layered
    ? sceneBox(scene).height
    : scene === 'mask'
      ? MASK.height
      : scene === 'light'
        ? LIGHT.height
        : scene === 'feet'
          ? FEET.height
          : scene.startsWith('word')
            ? WORD.height
            : CIRCLE.height;

  return (
    <View style={styles.across} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <View
        accessible
        accessibilityRole="image"
        accessibilityLabel={
          scene.startsWith('word')
            ? `${picture.label ?? ''} ${props.word}. ${picture.states[state]!.describe}`
            : picture.states[state]!.describe
        }
        style={[
          styles.picture,
          {
            width: PICTURE_WIDTH * scale,
            minHeight: height * scale,
            opacity: width > 0 ? 1 : 0,
          },
        ]}
        onStartShouldSetResponder={() => touch !== null}
        onMoveShouldSetResponder={() => touch !== null}
        onResponderGrant={(e) => {
          const now = Date.now();
          const next = touchStart(scene, state, mark, point(e), now);
          if (!next) return;
          onTouching(true);
          onHand(next.touch === 'tap' ? null : 'during');
          moved(next);
        }}
        onResponderMove={(e) => {
          if (finger.current) moved(touchMove(finger.current, point(e)));
        }}
        onResponderRelease={() => letGo(false)}
        onResponderTerminate={() => letGo(true)}
        // Once they have hold of it, nothing else may take the touch.
        onResponderTerminationRequest={() => finger.current === null}
      >
        <View pointerEvents="none" style={styles.fill}>
          {width > 0 ? drawing : null}
        </View>
      </View>
    </View>
  );
}

/* ----------------------------------------------------------------- movement */

/** Moves to `to` slowly, or at once with reduced motion. */
function useSlow(to: number, duration: number, reduceMotion: boolean, native = true) {
  const [value] = useState(() => new Animated.Value(to));
  useEffect(() => {
    const move = Animated.timing(value, {
      toValue: to,
      duration: reduceMotion ? 0 : duration,
      easing: Easing.inOut(Easing.ease),
      useNativeDriver: native,
    });
    move.start();
    return () => move.stop();
  }, [value, to, duration, reduceMotion, native]);
  return value;
}

function Fade({
  to,
  duration = SLOW,
  reduceMotion,
  style,
  children,
}: {
  to: number;
  duration?: number;
  reduceMotion: boolean;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
}) {
  const opacity = useSlow(to, duration, reduceMotion);
  return <Animated.View style={[style, { opacity }]}>{children}</Animated.View>;
}

/** Slowly brightens and fades while `on`: this can be touched. */
function Pulse({
  on,
  rest,
  reduceMotion,
  style,
}: {
  on: boolean;
  rest: number;
  reduceMotion: boolean;
  style: StyleProp<ViewStyle>;
}) {
  const [opacity] = useState(() => new Animated.Value(rest));
  useEffect(() => {
    if (!on || reduceMotion) {
      opacity.setValue(on ? 0.9 : rest);
      return;
    }
    const to = (toValue: number) =>
      Animated.timing(opacity, {
        toValue,
        duration: 1600,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      });
    const loop = Animated.loop(Animated.sequence([to(1), to(0.35)]));
    loop.start();
    return () => loop.stop();
  }, [on, rest, opacity, reduceMotion]);
  return <Animated.View style={[style, { opacity }]} />;
}

/** A round shape with its middle at x, y. */
const round = (x: number, y: number, r: number, scale: number): ViewStyle => ({
  position: 'absolute',
  left: (x - r) * scale,
  top: (y - r) * scale,
  width: 2 * r * scale,
  height: 2 * r * scale,
  borderRadius: r * scale,
});

/* ----------------------------------------------------------------- drawings */

function Layer({
  layer: l,
  scale,
  reduceMotion,
}: {
  layer: RitualLayer;
  scale: number;
  reduceMotion: boolean;
}) {
  const [now] = useState(() => ({
    at: new Animated.ValueXY(l.at),
    size: new Animated.Value(l.scale),
    opacity: new Animated.Value(l.opacity),
  }));
  const { x, y } = l.at;
  const { scale: size, opacity, live = false, jumps = false, ms = SLOW, delay = 0 } = l;
  useEffect(() => {
    const atOnce = live || reduceMotion;
    const to = (
      value: Animated.Value | Animated.ValueXY,
      toValue: number | { x: number; y: number },
    ) =>
      Animated.timing(value, {
        toValue,
        duration: ms,
        delay,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      });
    if (atOnce || jumps) now.at.setValue({ x, y });
    if (atOnce) {
      now.size.setValue(size);
      now.opacity.setValue(opacity);
      return;
    }
    const move = Animated.parallel([
      ...(jumps ? [] : [to(now.at, { x, y })]),
      to(now.size, size),
      to(now.opacity, opacity),
    ]);
    move.start();
    return () => move.stop();
  }, [now, x, y, size, opacity, live, jumps, ms, delay, reduceMotion]);

  const { loop, shape } = l;
  const [breath] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!loop || reduceMotion) return breath.setValue(1);
    const to = (toValue: number, duration: number) =>
      Animated.timing(breath, {
        toValue,
        duration,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      });
    const running = Animated.loop(
      Animated.sequence([to(loop.scale, loop.growMs), to(1, loop.settleMs)]),
    );
    running.start();
    return () => running.stop();
    // Its numbers never change while it is on the screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [breath, !loop, reduceMotion]);
  // Room for the line round the edge.
  const room = l.strokeWidth ?? 0;
  const w = (shape.type === 'ellipse' ? 2 * shape.rx : shape.w) + 2 * room;
  const h = (shape.type === 'ellipse' ? 2 * shape.ry : shape.h) + 2 * room;
  const paint = {
    fill: l.fill ?? 'none',
    stroke: l.stroke,
    strokeWidth: l.strokeWidth,
    strokeLinejoin: l.round ? ('round' as const) : ('bevel' as const),
    strokeLinecap: l.round ? ('round' as const) : undefined,
  };
  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: (-w / 2) * scale,
        top: (-h / 2) * scale,
        opacity: now.opacity,
        transform: [
          { translateX: Animated.multiply(now.at.x, scale) },
          { translateY: Animated.multiply(now.at.y, scale) },
          { scale: loop ? breath : now.size },
        ],
      }}
    >
      {shape.type === 'words' ? (
        <View style={[styles.words, { width: w * scale, height: h * scale }]}>
          {shape.lines.map((line, i) => (
            <Text
              key={i}
              numberOfLines={1}
              // Part of the drawing: the box under it has the same words at the phone's text size.
              allowFontScaling={false}
              style={brandFont({
                ...(shape.plain
                  ? { fontWeight: '600' as const }
                  : { fontFamily: fontFamily.serif, fontStyle: 'italic' as const }),
                fontSize: shape.size * scale,
                lineHeight: 1.08 * shape.size * scale,
                color: l.fill,
              })}
            >
              {line}
            </Text>
          ))}
        </View>
      ) : (
        <Svg
          width={w * scale}
          height={h * scale}
          viewBox={
            shape.type === 'ellipse'
              ? `${-w / 2} ${-h / 2} ${w} ${h}`
              : `${-room} ${-room} ${w} ${h}`
          }
        >
          {shape.type === 'ellipse' ? (
            <Ellipse cx={0} cy={0} rx={shape.rx} ry={shape.ry} {...paint} />
          ) : (
            <G transform={l.mirror ? `translate(${shape.w} 0) scale(-1 1)` : undefined}>
              <Path d={shape.d} {...paint} />
            </G>
          )}
        </Svg>
      )}
    </Animated.View>
  );
}

type Drawn = { state: number; scale: number; reduceMotion: boolean };

function Mask({ state, scale, reduceMotion }: Drawn) {
  return MASK.parts.map((paths, i) => (
    <Fade
      key={i}
      to={state > i ? 0 : 1}
      duration={MASK_FADE_MS}
      reduceMotion={reduceMotion}
      style={StyleSheet.absoluteFill}
    >
      <Svg
        width={PICTURE_WIDTH * scale}
        height={MASK.height * scale}
        viewBox={`${-MASK.left} 0 ${PICTURE_WIDTH} ${MASK.height}`}
      >
        {paths.map((d) => (
          <Path
            key={d}
            d={d}
            fill="none"
            stroke={C.gold}
            strokeWidth={MASK.stroke}
            strokeLinecap="round"
          />
        ))}
      </Svg>
    </Fade>
  ));
}

function Light({ state, staysNear, scale, reduceMotion }: Drawn & { staysNear: boolean }) {
  const stop = lightStop(state, staysNear);
  const x = useSlow(stop.x, LIGHT_MOVE_MS, reduceMotion);
  const y = useSlow(stop.y, LIGHT_MOVE_MS, reduceMotion);
  const { ring, light } = LIGHT;
  const move = {
    transform: [
      { translateX: Animated.multiply(x, scale) },
      { translateY: Animated.multiply(y, scale) },
    ],
  };
  return (
    <>
      <View
        style={[
          round(ring.x, ring.y, ring.r, scale),
          { borderWidth: ring.stroke * scale, borderColor: C.gold },
        ]}
      />
      <Animated.View style={[StyleSheet.absoluteFill, move]}>
        <View style={[round(ring.x, ring.y, light.glow, scale), styles.softGlow]} />
        <View style={[round(ring.x, ring.y, light.r, scale), { backgroundColor: RITUAL_LIGHT }]} />
      </Animated.View>
    </>
  );
}

const FeetShape = ({ scale, filled }: { scale: number; filled: boolean }) => {
  const paint = filled
    ? { fill: C.gold, fillOpacity: 0.62 }
    : { fill: 'none', stroke: C.text, strokeWidth: FEET.stroke };
  const foot = (
    <>
      <Path d={FEET.sole} {...paint} />
      {FEET.toes.map((t) => (
        <Circle key={t.x} cx={t.x} cy={t.y} r={t.r} {...paint} />
      ))}
    </>
  );
  return (
    <Svg
      width={PICTURE_WIDTH * scale}
      height={FEET.height * scale}
      viewBox={`${-FEET.left} 0 ${PICTURE_WIDTH} ${FEET.height}`}
    >
      {foot}
      <G transform={`translate(${FEET.width} 0) scale(-1 1)`}>{foot}</G>
    </Svg>
  );
};

/** Golden light rises through the feet while they are held. */
function Feet({
  full,
  held,
  scale,
  reduceMotion,
}: {
  full: boolean;
  held: boolean;
  scale: number;
  reduceMotion: boolean;
}) {
  const up = full || held;
  const level = useSlow(up ? 1 : 0, held ? FEET_FILL_MS : SLOW, reduceMotion, false);
  const height = FEET.height * scale;
  return (
    <>
      <Animated.View
        style={[
          styles.rising,
          { height: level.interpolate({ inputRange: [0, 1], outputRange: [0, height] }) },
        ]}
      >
        <View style={styles.bottom}>
          <FeetShape scale={scale} filled />
        </View>
      </Animated.View>
      <FeetShape scale={scale} filled={false} />
    </>
  );
}

type Moving = Drawn & Props & { touching: Touching | null; mark: string | undefined };

/** Follows the finger exactly, and settles slowly when they let go. */
function useFollow(at: { x: number; y: number }, held: boolean, reduceMotion: boolean) {
  const [value] = useState(() => new Animated.ValueXY(at));
  const { x, y } = at;
  useEffect(() => {
    if (held || reduceMotion) {
      value.setValue({ x, y });
      return;
    }
    const move = Animated.timing(value, {
      toValue: { x, y },
      duration: SLOW,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    });
    move.start();
    return () => move.stop();
  }, [value, x, y, held, reduceMotion]);
  return value;
}

function WordCard({ picture, state, scale, touching, mark, word, reduceMotion }: Moving) {
  const { scene } = picture;
  const at = touching?.at ?? restingAt(scene, state, mark);
  const position = useFollow(at, touching !== null, reduceMotion);
  const slides = scene === 'word-drift' || scene === 'word-return';
  const away = Math.abs(at.x) > WORD.edge / 2;
  const kept = scene === 'word-keep' && state === 1;
  const card = { minWidth: WORD.width * scale, minHeight: WORD.cardHeight * scale };
  const size = wordSize(word);
  return (
    <View style={[styles.cardArea, { minHeight: WORD.height * scale }]}>
      {slides ? (
        <Fade to={away ? 1 : 0} reduceMotion={reduceMotion} style={styles.centred}>
          <View style={[styles.wordCard, styles.dashed, card]} />
        </Fade>
      ) : null}
      <Animated.View style={{ transform: [{ translateX: Animated.multiply(position.x, scale) }] }}>
        <Fade to={kept ? 1 : 0} reduceMotion={reduceMotion} style={styles.cardGlow} />
        <Fade to={away ? 0.55 : 1} reduceMotion={reduceMotion}>
          <View style={[styles.wordCard, styles.wordCardGold, card]}>
            <Text style={brandFont(styles.wordLabel)}>{picture.label}</Text>
            <Text
              style={brandFont({
                ...styles.word,
                fontSize: size,
                lineHeight: Math.round(size * 1.3) * PixelRatio.getFontScale(),
              })}
            >
              {word}
            </Text>
          </View>
        </Fade>
      </Animated.View>
    </View>
  );
}

function LightCircle({ picture, state, scale, touching, mark, lit, reduceMotion }: Moving) {
  const { scene } = picture;
  const look = circleLook(scene, state, lit);
  const at = touching?.touch === 'slide-in' ? touching.at : restingAt(scene, state, mark);
  const position = useFollow(at, touching?.touch === 'slide-in', reduceMotion);
  const entering = scene === 'circle-enter' && state === 0;
  const self = CIRCLE.self;
  return (
    <>
      <View
        style={[
          round(CIRCLE.x, CIRCLE.y, CIRCLE.r, scale),
          styles.circleLine,
          { borderWidth: Math.max(1, 1.6 * scale) },
        ]}
      />
      <Fade
        to={look.middle}
        reduceMotion={reduceMotion}
        style={[round(CIRCLE.x, CIRCLE.y, CIRCLE.middle, scale), { backgroundColor: C.gold }]}
      />
      {CIRCLE.dots.map((d, i) => (
        <View key={i} style={StyleSheet.absoluteFill}>
          <Fade
            to={look.lights[i] === 'glow' ? 0.38 : 0}
            reduceMotion={reduceMotion}
            style={[round(d.x, d.y, CIRCLE.glow, scale), { backgroundColor: C.gold }]}
          />
          <View
            style={[
              round(d.x, d.y, CIRCLE.dot, scale),
              { backgroundColor: look.lights[i] === 'dim' ? DIM : C.gold },
            ]}
          />
        </View>
      ))}
      {look.space ? (
        <Pulse
          on={entering}
          rest={0.75}
          reduceMotion={reduceMotion}
          style={[round(CIRCLE.space.x, CIRCLE.y, CIRCLE.space.r, scale), styles.dashed]}
        />
      ) : null}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            transform: [
              { translateX: Animated.multiply(position.x, scale) },
              { translateY: Animated.multiply(position.y, scale) },
            ],
          },
        ]}
      >
        {look.glowing ? (
          <View
            style={[round(0, 0, CIRCLE.glow, scale), { backgroundColor: C.gold, opacity: 0.38 }]}
          />
        ) : (
          <Pulse
            on={look.inviting}
            rest={0.5}
            reduceMotion={reduceMotion}
            style={[
              round(0, 0, self.ring, scale),
              { borderWidth: Math.max(1, 2.4 * scale), borderColor: C.text },
            ]}
          />
        )}
        <View style={[round(0, 0, self.r, scale), { backgroundColor: C.text }]} />
      </Animated.View>
    </>
  );
}

/** A gold light that is not lit yet. */
const DIM = '#7A6B4B';

const styles = StyleSheet.create({
  words: { alignItems: 'center', justifyContent: 'center' },
  across: { alignItems: 'center' },
  picture: { overflow: 'hidden' },
  fill: { flexGrow: 1 },
  softGlow: { backgroundColor: RITUAL_LIGHT, opacity: 0.25 },
  rising: { position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden' },
  bottom: { position: 'absolute', left: 0, bottom: 0 },
  circleLine: { borderColor: C.gold, opacity: 0.32 },
  cardArea: { alignItems: 'center', justifyContent: 'center', paddingVertical: 16 },
  centred: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  wordCard: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  wordCardGold: { borderWidth: 1.5, borderColor: C.gold, backgroundColor: '#172449' },
  dashed: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.soft },
  cardGlow: {
    position: 'absolute',
    top: -11,
    bottom: -11,
    left: -11,
    right: -11,
    borderRadius: 25,
    backgroundColor: 'rgba(217, 181, 106, 0.34)',
  },
  wordLabel: {
    fontFamily: fontFamily.system,
    fontWeight: '700',
    fontSize: 12,
    color: C.gold,
    textAlign: 'center',
  },
  word: {
    fontFamily: fontFamily.serif,
    fontStyle: 'italic',
    color: C.text,
    textAlign: 'center',
  },
});
