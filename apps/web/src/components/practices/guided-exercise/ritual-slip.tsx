'use client';

import * as React from 'react';
import { cn } from '@tnsi/ui';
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

const focusRing = 'focus-visible:ring-2 focus-visible:ring-(--slip-ink) focus-visible:outline-none';
const field = cn(
  'font-heading block w-full rounded-lg border border-(--slip-border) bg-(--slip-box) px-3.5 py-2.5 text-xl text-(--slip-ink) italic placeholder:text-(--slip-placeholder)',
  focusRing,
);

function Paper({ name, children }: { name: string; children: React.ReactNode }) {
  const colours = {
    '--slip-paper': P.paper,
    '--slip-ink': P.ink,
    '--slip-name': P.name,
    '--slip-box': P.box,
    '--slip-border': P.border,
    '--slip-placeholder': P.placeholder,
    colorScheme: 'light',
  } as React.CSSProperties;
  return (
    <div
      style={colours}
      className="rounded-md bg-(--slip-paper) px-5 pt-5 pb-4 text-base text-(--slip-ink)"
    >
      <p className="text-xs font-semibold tracking-[0.14em] text-(--slip-name) uppercase">{name}</p>
      {children}
    </div>
  );
}

const Signature = ({ path, className }: { path: string; className?: string }) => (
  <svg
    aria-hidden
    viewBox={`0 0 ${SIGNING_PAD.width} ${SIGNING_PAD.height}`}
    className={cn('block w-full', className)}
  >
    <path
      d={path}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** The space they sign in: with a finger, a mouse or a stylus. The page stays still while they do. */
function SigningPad({
  sign,
  label,
  onSign,
}: {
  sign: string;
  label: string;
  onSign: (stroke: { x: number; y: number }[]) => void;
}) {
  // Followed in a ref, so no movement is lost between two drawings of the screen.
  const stroke = React.useRef<{ pointer: number; points: { x: number; y: number }[] } | null>(null);
  const [line, setLine] = React.useState('');
  const add = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const scale = SIGNING_PAD.width / box.width;
    const { points } = stroke.current!;
    const next = signingPoint((e.clientX - box.left) * scale, (e.clientY - box.top) * scale);
    if (!isApart(points.at(-1), next)) return;
    points.push(next);
    setLine(strokePath(points));
  };
  const lift = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stroke.current?.pointer !== e.pointerId) return;
    onSign(stroke.current.points);
    stroke.current = null;
    setLine('');
  };
  return (
    <div
      role="img"
      aria-label={label}
      data-testid="signing-pad"
      className="relative cursor-crosshair touch-none overflow-hidden rounded-lg border border-(--slip-border) bg-(--slip-box) select-none"
      onPointerDown={(e) => {
        if (stroke.current || e.button > 0) return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        stroke.current = { pointer: e.pointerId, points: [] };
        add(e);
      }}
      onPointerMove={(e) => {
        if (stroke.current?.pointer === e.pointerId) add(e);
      }}
      onPointerUp={lift}
      onPointerCancel={lift}
    >
      <span
        aria-hidden
        className="absolute inset-x-4 border-t border-dashed border-(--slip-border)"
        style={{ top: `${(100 * SIGNING_PAD.baseline) / SIGNING_PAD.height}%` }}
      />
      <Signature path={signaturePath(sign) + line} className="relative" />
    </div>
  );
}

export function RitualSlip({
  block: b,
  answers,
  setAnswers,
}: {
  block: Extract<RitualBlock, { type: 'slip' }>;
  answers: RitualAnswers;
  setAnswers: (change: (a: RitualAnswers) => RitualAnswers) => void;
}) {
  const uid = React.useId();
  const keys = slipKeys(b.id);
  const sign = answers[keys.sign] ?? '';
  const typing = isShown(b.typeWhen, answers);
  const write = (key: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { value } = e.target;
    setAnswers((a) => ({ ...a, [key]: value }));
  };
  return (
    <Paper name={b.name}>
      <label htmlFor={`${uid}-words`} className="font-heading mt-1.5 block text-2xl leading-snug">
        {b.text}
      </label>
      <textarea
        id={`${uid}-words`}
        rows={2}
        maxLength={RITUAL_INPUT_MAX}
        autoComplete="off"
        placeholder={b.placeholder ?? undefined}
        value={answers[keys.words] ?? ''}
        onChange={write(keys.words)}
        className={cn(field, 'mt-3')}
      />
      {typing ? (
        <>
          <label htmlFor={`${uid}-name`} className="mt-5 mb-2 block font-semibold">
            {b.typeText}
          </label>
          <input
            id={`${uid}-name`}
            type="text"
            maxLength={SLIP_NAME_MAX}
            autoComplete="off"
            value={answers[keys.name] ?? ''}
            onChange={write(keys.name)}
            className={cn(field, 'text-2xl')}
          />
        </>
      ) : (
        <>
          <p aria-hidden className="mt-5 mb-2 font-semibold">
            {b.signText}
          </p>
          <SigningPad
            sign={sign}
            label={sign ? `${b.signText}. ${b.signed}` : b.signText}
            onSign={(stroke) =>
              setAnswers((a) => ({ ...a, [keys.sign]: addStroke(a[keys.sign] ?? '', stroke) }))
            }
          />
        </>
      )}
      <button
        type="button"
        className={cn(
          'mt-3 inline-flex min-h-11 items-center rounded-sm underline underline-offset-4',
          focusRing,
        )}
        onClick={() => setAnswers((a) => clearSignature(a, b.id))}
      >
        {b.clearText}
      </button>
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
      <p className="font-heading mt-1.5 text-2xl leading-snug break-words">
        {b.text} <em>{words || b.otherwise}</em>
      </p>
      {sign || name ? (
        <div className="mt-4 flex items-center gap-4 border-t border-dashed border-(--slip-border) pt-3">
          <span className="font-semibold">{b.signed}</span>
          {sign ? (
            <Signature path={signaturePath(sign)} className="max-w-40" />
          ) : (
            <span className="font-heading min-w-0 text-2xl break-words italic">{name}</span>
          )}
        </div>
      ) : null}
    </Paper>
  );
}
