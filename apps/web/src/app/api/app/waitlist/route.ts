import { NextResponse } from 'next/server';
import { db } from '@tnsi/db';
import { attemptNow } from '@/lib/crm-outbox';
import { joinWaitlist, waitlistRequestSchema } from '@/lib/app-waitlist';

export const runtime = 'nodejs';

const SAFE_NAME = /^[A-Za-z][A-Za-z0-9]{0,39}$/;
const SAFE_CODE = /^[A-Z0-9_]{3,32}$/;

/** Why storing failed: error class and machine code only - never the message, never the address. */
function describeStorageFailure(error: unknown): string {
  if (typeof error !== 'object' || error === null) return 'UnknownError';
  const { name, code } = error as { name?: unknown; code?: unknown };
  const safeName = typeof name === 'string' && SAFE_NAME.test(name) ? name : 'UnknownError';
  return typeof code === 'string' && SAFE_CODE.test(code) ? `${safeName} ${code}` : safeName;
}

/**
 * Launch-list sign-up for the TNSI app sales page (and the /app/start ad page).
 *
 * Stores the address in Postgres with a timestamp (`app_waitlist`), and queues it for the
 * CRM in the same transaction (see `joinWaitlist`). The visitor is told they are on the
 * list only after it is stored. A repeat sign-up gets the same answer as a first one.
 * A filled honeypot gets the same answer too, but nothing is stored - a bot learns nothing.
 * The address is never logged.
 */
export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }

  const honeypot = (body as { website?: unknown } | null)?.website;
  if (typeof honeypot === 'string' && honeypot.length > 0) {
    return NextResponse.json({ joined: true });
  }

  const parsed = waitlistRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter a valid email address.' }, { status: 400 });
  }

  try {
    const result = await joinWaitlist(db, parsed.data);
    if (result.outboxId) await attemptNow(result.outboxId).catch(() => undefined);
    return NextResponse.json({ joined: true });
  } catch (error) {
    console.error(`[app-waitlist] could not store the sign-up: ${describeStorageFailure(error)}`);
    return NextResponse.json(
      { error: 'We could not add you just now. Please try again.' },
      { status: 500 },
    );
  }
}
