'use client';

import * as React from 'react';
import NextLink from 'next/link';
import { useRouter } from 'next/navigation';
import { trackConversion } from '@/lib/conversions';
import s from './app-sales.module.css';

type Status = 'idle' | 'starting' | 'started' | 'error';

export interface StartTrialProps {
  buttonLabel: string;
  startedMessage: string;
  nextLabel: string;
  nextHref: string;
}

/**
 * /app/welcome's button: starts the member's one free trial through the same server route the
 * membership page uses (`POST /api/v1/billing/trial`). Success is shown only after the server
 * confirms; a refusal shows the server's own reason. A `trial_start` conversion is reported
 * once, on that confirmed success (consent-gated; no personal detail is sent).
 */
export function StartTrial({ buttonLabel, startedMessage, nextLabel, nextHref }: StartTrialProps) {
  const router = useRouter();
  const [status, setStatus] = React.useState<Status>('idle');
  const [message, setMessage] = React.useState<string | null>(null);

  const start = React.useCallback(async () => {
    setStatus('starting');
    setMessage(null);
    try {
      const response = await fetch('/api/v1/billing/trial', { method: 'POST' });
      const body = (await response.json().catch(() => null)) as {
        error?: { message?: string } | string;
      } | null;
      if (!response.ok) {
        const fromServer = typeof body?.error === 'string' ? body.error : body?.error?.message;
        setStatus('error');
        setMessage(
          response.status === 401
            ? 'Please sign in again to start your free trial.'
            : (fromServer ?? 'Something went wrong. Please try again.'),
        );
        return;
      }
      setStatus('started');
      trackConversion('trial_start', 'app_welcome');
      router.refresh();
    } catch {
      setStatus('error');
      setMessage('Something went wrong. Please try again.');
    }
  }, [router]);

  return (
    <div>
      {status === 'started' ? (
        <>
          <p className={s.status} role="status">
            {startedMessage}
          </p>
          <div className={s.ctas}>
            <NextLink className={`${s.btn} ${s.btnPrimary}`} href={nextHref}>
              {nextLabel}
            </NextLink>
          </div>
        </>
      ) : (
        <div className={s.ctas}>
          <button
            type="button"
            className={`${s.btn} ${s.btnPrimary}`}
            onClick={start}
            disabled={status === 'starting'}
          >
            {status === 'starting' ? 'Starting…' : buttonLabel}
          </button>
          <NextLink className={`${s.btn} ${s.btnGhost}`} href={nextHref}>
            {nextLabel}
          </NextLink>
        </div>
      )}
      {status === 'error' && message ? (
        <p className={`${s.status} ${s.statusError}`} role="alert">
          {message}
        </p>
      ) : null}
    </div>
  );
}
