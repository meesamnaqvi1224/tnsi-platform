'use client';

import * as React from 'react';
import { trackConversion } from '@/lib/conversions';
import type { WaitlistSource } from '@/lib/app-waitlist';
import s from './app-sales.module.css';

export interface WaitlistFormProps {
  /** Which form on the page this is, for the analytics event only (never any personal detail). */
  location: 'hero' | 'final' | 'ad_landing';
  source: WaitlistSource;
  id?: string;
  className?: string;
  labels: {
    emailLabel: string;
    emailPlaceholder: string;
    button: string;
    busyButton: string;
    thankYouHeading: string;
    thankYouBody: string;
    errorMessage: string;
    invalidEmailMessage: string;
  };
  /** Heading level of the thank-you message: the hero's sits under the page h1. */
  thanksHeadingAs?: 'h2' | 'h3' | 'p';
}

type Status = 'idle' | 'sending' | 'joined' | 'error' | 'invalid';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The launch-list sign-up. Posts to /api/app/waitlist and shows the thank-you only after the
 * server has stored the address. On success it reports a `waitlist_signup` conversion (a no-op
 * unless the visitor has accepted analytics) - the address itself is never sent to analytics.
 */
export function WaitlistForm({
  location,
  source,
  id,
  className,
  labels,
  thanksHeadingAs = 'h2',
}: WaitlistFormProps) {
  const [status, setStatus] = React.useState<Status>('idle');
  const [email, setEmail] = React.useState('');
  const [website, setWebsite] = React.useState('');
  const errorId = React.useId();

  const submit = React.useCallback(
    async (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (status === 'sending') return;
      if (!EMAIL_PATTERN.test(email.trim())) {
        setStatus('invalid');
        return;
      }
      setStatus('sending');
      try {
        const response = await fetch('/api/app/waitlist', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), source, website }),
        });
        if (response.status === 400) {
          setStatus('invalid');
          return;
        }
        if (!response.ok) {
          setStatus('error');
          return;
        }
        setStatus('joined');
        trackConversion('waitlist_signup', location);
      } catch {
        setStatus('error');
      }
    },
    [email, location, source, status, website],
  );

  if (status === 'joined') {
    const Heading = thanksHeadingAs;
    return (
      <div id={id} className={s.thanks} role="status">
        <Heading>{labels.thankYouHeading}</Heading>
        <p>{labels.thankYouBody}</p>
      </div>
    );
  }

  const problem =
    status === 'invalid'
      ? labels.invalidEmailMessage
      : status === 'error'
        ? labels.errorMessage
        : null;

  return (
    <form id={id} className={className ?? s.wlForm} method="post" onSubmit={submit} noValidate>
      <input
        className={s.input}
        type="email"
        name="email"
        autoComplete="email"
        inputMode="email"
        required
        placeholder={labels.emailPlaceholder}
        aria-label={labels.emailLabel}
        aria-invalid={status === 'invalid' ? true : undefined}
        aria-describedby={problem ? errorId : undefined}
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      {/* Honeypot: hidden from people and assistive tech; a bot that fills it is quietly ignored. */}
      <div className={s.honey} aria-hidden>
        <label>
          Leave this field empty
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
          />
        </label>
      </div>
      <button className={`${s.btn} ${s.btnPrimary}`} type="submit" disabled={status === 'sending'}>
        {status === 'sending' ? labels.busyButton : labels.button}
      </button>
      {problem ? (
        <p id={errorId} className={s.formError} role="alert">
          {problem}
        </p>
      ) : null}
    </form>
  );
}
