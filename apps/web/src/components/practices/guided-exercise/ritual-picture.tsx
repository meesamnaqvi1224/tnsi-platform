'use client';

import * as React from 'react';
import { cn } from '@tnsi/ui';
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

const SLOW = 900;
/** Moves slowly to each new look, or at once with reduced motion. */
const slowly = 'motion-reduce:!transition-none';
const over = (ms: number, what = 'opacity'): React.CSSProperties => ({
  transition: `${what} ${ms}ms ease-in-out`,
});
const pulse = 'motion-safe:animate-[pulse_3.2s_ease-in-out_infinite]';

type Props = {
  picture: Picture;
  answers: RitualAnswers;
  /** The gold lights that are lit. */
  lit: number[];
  /** Their word, for the card. */
  word: string;
  onHand: (hand: RitualHand) => void;
  onMark: (mark: string | undefined) => void;
  onDone: (mark: string | undefined) => void;
};

/**
 * A ritual's picture. The shapes and how a touch moves them are in `@tnsi/core`, shared with the app;
 * this draws them and passes the finger or the mouse on. Everything here can also be done with the
 * button under it, which is how a keyboard or a screen reader does it.
 */
export function RitualPicture({ picture, answers, lit, word, onHand, onMark, onDone }: Props) {
  const { scene } = picture;
  const state = pictureStateIndex(picture, answers);
  const mark = answers[pictureMark(picture)];
  const touch = sceneTouch(scene, state);
  const isWord = scene.startsWith('word');
  // The finger is followed in a ref, so no movement is lost between two drawings of the page.
  const finger = React.useRef<Touching | null>(null);
  const [touching, setTouching] = React.useState<Touching | null>(null);
  const follow = (next: Touching | null) => {
    finger.current = next;
    setTouching(next);
  };

  const layered = isLayeredScene(scene);
  const height = layered
    ? sceneBox(scene).height
    : scene === 'mask'
      ? MASK.height
      : scene === 'light'
        ? LIGHT.height
        : scene === 'feet'
          ? FEET.height
          : isWord
            ? WORD.height
            : CIRCLE.height;
  const point = (e: React.PointerEvent<HTMLElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const scale = box.width / PICTURE_WIDTH;
    return { x: (e.clientX - box.left) / scale, y: (e.clientY - box.top) / scale };
  };
  const moved = (next: Touching) => {
    if (next === finger.current) return;
    if (next.done) {
      follow(null);
      onHand(null);
      onDone(markWhenDone(next));
      return;
    }
    follow(next);
    if (next.touch === 'trace') onMark(next.mark);
    if (next.touch === 'stir') onHand(next.fast ? 'early' : 'during');
  };
  const letGo = (cancelled: boolean) => {
    const t = finger.current;
    if (!t) return;
    follow(null);
    const end = touchEnd(t, picture.states[state]!.early !== null, now());
    if (end.done && !cancelled) {
      onHand(null);
      onDone(end.mark);
    } else {
      onMark(end.mark);
      onHand(t.touch === 'tap' || t.touch === 'stir' ? null : 'early');
    }
  };

  const at = touching?.at ?? restingAt(scene, state, mark);
  const { describe } = picture.states[state]!;
  return (
    <div
      role="img"
      aria-label={isWord ? `${picture.label ?? ''} ${word}. ${describe}` : describe}
      data-scene={scene}
      className={cn(
        'relative mx-auto w-full max-w-md overflow-hidden select-none',
        touch && 'cursor-pointer touch-none',
      )}
      style={{ width: `${100 * sceneScale(scene)}%`, WebkitTouchCallout: 'none' }}
      onContextMenu={(e) => touch && e.preventDefault()}
      onPointerDown={(e) => {
        const next = touchStart(scene, state, mark, point(e), now());
        if (!next) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onHand(next.touch === 'tap' ? null : 'during');
        moved(next);
      }}
      onPointerMove={(e) => {
        if (finger.current) moved(touchMove(finger.current, point(e)));
      }}
      onPointerUp={() => letGo(false)}
      onPointerCancel={() => letGo(true)}
    >
      {isWord ? (
        <WordCard
          label={picture.label}
          word={word}
          offset={at.x}
          held={touching !== null}
          slides={scene === 'word-drift' || scene === 'word-return'}
          kept={scene === 'word-keep' && state === 1}
        />
      ) : (
        <svg aria-hidden viewBox={`0 0 ${PICTURE_WIDTH} ${height}`} className="block w-full">
          {layered ? (
            pictureLayers(scene, state, isPictureDone(picture, answers), {
              lit,
              at,
              warmth: warmthOf(touching?.mark ?? mark),
              held: touching !== null,
              word,
            }).map((l) => <Layer key={l.key} layer={l} />)
          ) : scene === 'mask' ? (
            <Mask state={state} />
          ) : scene === 'light' ? (
            <Light stop={lightStop(state, !!picture.other && !!answers[picture.other])} />
          ) : scene === 'feet' ? (
            <Feet full={state > 0} held={touching !== null} />
          ) : (
            <LightCircle
              look={circleLook(scene, state, lit)}
              entering={scene === 'circle-enter' && state === 0}
              at={at}
              held={touching?.touch === 'slide-in'}
            />
          )}
        </svg>
      )}
    </div>
  );
}

const now = () => Date.now();

function Layer({ layer: l }: { layer: RitualLayer }) {
  const { shape } = l;
  const time = `${l.ms ?? SLOW}ms ease-in-out ${l.delay ?? 0}ms`;
  const paint = {
    fill: l.fill ?? 'none',
    stroke: l.stroke,
    strokeWidth: l.strokeWidth,
    strokeLinejoin: l.round ? ('round' as const) : ('bevel' as const),
    strokeLinecap: l.round ? ('round' as const) : undefined,
  };
  return (
    <g
      data-layer={l.key}
      className={slowly}
      style={{
        // Two parts, so a shape can appear in a new place without travelling there.
        transition: l.live || l.jumps ? 'none' : `transform ${time}`,
        transform: `translate(${l.at.x}px, ${l.at.y}px)`,
      }}
    >
      <g
        className={slowly}
        style={{
          transition: l.live ? 'none' : `transform ${time}, opacity ${time}`,
          transform: `scale(${l.mirror ? -l.scale : l.scale}, ${l.scale})`,
          opacity: l.opacity,
        }}
      >
        <Breathing loop={l.loop}>
          {shape.type === 'ellipse' ? (
            <ellipse rx={shape.rx} ry={shape.ry} {...paint} />
          ) : shape.type === 'words' ? (
            <text
              className={shape.plain ? 'font-semibold' : 'font-heading italic'}
              textAnchor="middle"
              fontSize={shape.size}
              fill={l.fill}
            >
              {shape.lines.map((line, i) => (
                <tspan
                  key={i}
                  x={0}
                  y={shape.size * (0.28 + 1.08 * (i - (shape.lines.length - 1) / 2))}
                >
                  {line}
                </tspan>
              ))}
            </text>
          ) : (
            <path d={shape.d} transform={`translate(${-shape.w / 2} ${-shape.h / 2})`} {...paint} />
          )}
        </Breathing>
      </g>
    </g>
  );
}

/** Grows and settles for as long as it is on the screen. Still with reduced motion. */
function Breathing({ loop, children }: { loop: RitualLayer['loop']; children: React.ReactNode }) {
  const ref = React.useRef<SVGGElement>(null);
  React.useEffect(() => {
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!loop || !ref.current?.animate) return;
    const { scale, growMs, settleMs } = loop;
    const running = ref.current.animate(
      [
        { transform: 'scale(1)', easing: 'ease-in-out' },
        {
          transform: `scale(${scale})`,
          easing: 'ease-in-out',
          offset: growMs / (growMs + settleMs),
        },
        { transform: 'scale(1)' },
      ],
      { duration: growMs + settleMs, iterations: Infinity },
    );
    const follow = () => (still?.matches ? running.cancel() : running.play());
    follow();
    still?.addEventListener('change', follow);
    return () => {
      still?.removeEventListener('change', follow);
      running.cancel();
    };
  }, [loop]);
  return loop ? <g ref={ref}>{children}</g> : children;
}

const Mask = ({ state }: { state: number }) => (
  <g
    transform={`translate(${MASK.left} 0)`}
    fill="none"
    stroke={C.gold}
    strokeWidth={MASK.stroke}
    strokeLinecap="round"
  >
    {MASK.parts.map((paths, i) => (
      <g key={i} className={slowly} style={{ ...over(MASK_FADE_MS), opacity: state > i ? 0 : 1 }}>
        {paths.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
    ))}
  </g>
);

const Light = ({ stop }: { stop: { x: number; y: number } }) => (
  <>
    <circle
      cx={LIGHT.ring.x}
      cy={LIGHT.ring.y}
      r={LIGHT.ring.r}
      fill="none"
      stroke={C.gold}
      strokeWidth={LIGHT.ring.stroke}
    />
    <g
      className={slowly}
      style={{
        ...over(LIGHT_MOVE_MS, 'transform'),
        transform: `translate(${stop.x}px, ${stop.y}px)`,
      }}
    >
      <circle
        cx={LIGHT.ring.x}
        cy={LIGHT.ring.y}
        r={LIGHT.light.glow}
        fill={RITUAL_LIGHT}
        opacity={0.25}
      />
      <circle cx={LIGHT.ring.x} cy={LIGHT.ring.y} r={LIGHT.light.r} fill={RITUAL_LIGHT} />
    </g>
  </>
);

const foot = (
  <>
    <path d={FEET.sole} />
    {FEET.toes.map((t) => (
      <circle key={t.x} cx={t.x} cy={t.y} r={t.r} />
    ))}
  </>
);
const bothFeet = (
  <g transform={`translate(${FEET.left} 0)`}>
    {foot}
    <g transform={`translate(${FEET.width} 0) scale(-1 1)`}>{foot}</g>
  </g>
);

/** Golden light rises through the feet while they are held. */
const Feet = ({ full, held }: { full: boolean; held: boolean }) => (
  <>
    <g
      className={slowly}
      fill={C.gold}
      fillOpacity={0.62}
      style={{
        ...over(held ? FEET_FILL_MS : SLOW, 'clip-path'),
        // The whole picture's box, so the light rises from the bottom of the feet.
        clipPath: `inset(${full || held ? 0 : 100}% 0 0 0)`,
      }}
    >
      {bothFeet}
    </g>
    <g fill="none" stroke={C.text} strokeWidth={FEET.stroke}>
      {bothFeet}
    </g>
  </>
);

/** A gold light that is not lit yet. */
const DIM = '#7A6B4B';

function LightCircle({
  look,
  entering,
  at,
  held,
}: {
  look: ReturnType<typeof circleLook>;
  entering: boolean;
  at: { x: number; y: number };
  held: boolean;
}) {
  return (
    <>
      <circle
        cx={CIRCLE.x}
        cy={CIRCLE.y}
        r={CIRCLE.r}
        fill="none"
        stroke={C.gold}
        strokeWidth={1.6}
        opacity={0.32}
      />
      <circle
        cx={CIRCLE.x}
        cy={CIRCLE.y}
        r={CIRCLE.middle}
        fill={C.gold}
        className={slowly}
        style={{ ...over(SLOW), opacity: look.middle }}
      />
      {CIRCLE.dots.map((d, i) => (
        <g key={i} fill={C.gold}>
          <circle
            cx={d.x}
            cy={d.y}
            r={CIRCLE.glow}
            className={slowly}
            style={{ ...over(SLOW), opacity: look.lights[i] === 'glow' ? 0.38 : 0 }}
          />
          <circle
            cx={d.x}
            cy={d.y}
            r={CIRCLE.dot}
            fill={look.lights[i] === 'dim' ? DIM : C.gold}
            data-light={look.lights[i]}
          />
        </g>
      ))}
      {look.space ? (
        <circle
          cx={CIRCLE.space.x}
          cy={CIRCLE.y}
          r={CIRCLE.space.r}
          fill="none"
          stroke={C.text}
          strokeWidth={2.4}
          strokeDasharray="5.500 5.600"
          className={entering ? pulse : undefined}
          opacity={0.8}
        />
      ) : null}
      <g
        className={slowly}
        style={{
          ...(held ? {} : over(SLOW, 'transform')),
          transform: `translate(${at.x}px, ${at.y}px)`,
        }}
      >
        {look.glowing ? (
          <circle r={CIRCLE.glow} fill={C.gold} opacity={0.38} />
        ) : (
          <circle
            r={CIRCLE.self.ring}
            fill="none"
            stroke={C.text}
            strokeWidth={2.4}
            className={look.inviting ? pulse : undefined}
            opacity={look.inviting ? 0.9 : 0.5}
          />
        )}
        <circle r={CIRCLE.self.r} fill={C.text} />
      </g>
    </>
  );
}

const share = (units: number) => `${(100 * units) / PICTURE_WIDTH}cqw`;

function WordCard({
  label,
  word,
  offset,
  held,
  slides,
  kept,
}: {
  label: string | null;
  word: string;
  offset: number;
  held: boolean;
  slides: boolean;
  kept: boolean;
}) {
  const away = Math.abs(offset) > WORD.edge / 2;
  const size = { minWidth: share(WORD.width), minHeight: share(WORD.cardHeight) };
  const card = 'flex flex-col items-center justify-center rounded-2xl px-4 py-2.5 text-center';
  return (
    <div className="@container">
      <div
        className="relative flex items-center justify-center"
        style={{ minHeight: share(WORD.height) }}
      >
        {slides ? (
          <div
            aria-hidden
            className={cn('absolute border-[1.5px] border-dashed border-(--rt-soft)', card, slowly)}
            style={{ ...size, ...over(SLOW), opacity: away ? 1 : 0 }}
          />
        ) : null}
        <div
          className={cn('border-[1.5px] border-(--rt-gold) bg-[#172449]', card, slowly)}
          style={{
            ...size,
            transition: held
              ? `opacity ${SLOW}ms`
              : `transform ${SLOW}ms ease-out, opacity ${SLOW}ms, box-shadow ${SLOW}ms`,
            transform: `translateX(${share(offset)})`,
            opacity: away ? 0.55 : 1,
            boxShadow: `0 0 0 ${kept ? 11 : 0}px rgb(217 181 106 / ${kept ? 0.34 : 0})`,
          }}
        >
          <span className="text-xs font-semibold text-(--rt-gold)">{label}</span>
          <span
            className="font-heading leading-snug break-words italic"
            style={{ fontSize: `${wordSize(word) / 16}rem` }}
          >
            {word}
          </span>
        </div>
      </div>
    </div>
  );
}
