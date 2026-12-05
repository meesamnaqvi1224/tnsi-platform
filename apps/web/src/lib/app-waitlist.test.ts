import { describe, expect, it, vi } from 'vitest';
import { joinWaitlist, normaliseWaitlistEmail, waitlistRequestSchema } from './app-waitlist';

vi.mock('@tnsi/db', () => ({ appWaitlist: { email: 'email' } }));
vi.mock('@/lib/crm-outbox', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/crm-outbox')>()),
  enqueueCrmEvent: vi.fn(async () => 'outbox-1'),
}));
const { enqueueCrmEvent } = await import('@/lib/crm-outbox');

describe('waitlistRequestSchema', () => {
  it('normalises the address and defaults the source', () => {
    const parsed = waitlistRequestSchema.parse({ email: '  Jo@Example.COM ' });
    expect(parsed).toEqual({ email: 'jo@example.com', source: 'sales_page' });
    expect(normaliseWaitlistEmail(' A@B.co ')).toBe('a@b.co');
  });

  it('rejects things that are not an email, an unknown source and an over-long address', () => {
    expect(waitlistRequestSchema.safeParse({ email: 'nope' }).success).toBe(false);
    expect(waitlistRequestSchema.safeParse({ email: '' }).success).toBe(false);
    expect(waitlistRequestSchema.safeParse({ email: 'a@b.co', source: 'elsewhere' }).success).toBe(
      false,
    );
    expect(waitlistRequestSchema.safeParse({ email: `${'a'.repeat(250)}@b.co` }).success).toBe(
      false,
    );
  });
});

function fakeDb(insertedRows: { id: string }[]) {
  const returning = vi.fn(async () => insertedRows);
  const onConflictDoNothing = vi.fn(() => ({ returning }));
  const values = vi.fn(() => ({ onConflictDoNothing }));
  const tx = { insert: vi.fn(() => ({ values })) };
  const database = { transaction: vi.fn(async (fn: (t: typeof tx) => unknown) => fn(tx)) };
  return { database, tx, values, onConflictDoNothing };
}

describe('joinWaitlist', () => {
  it('stores a new address and queues it for the CRM in the same transaction', async () => {
    const { database, tx, values } = fakeDb([{ id: 'row-1' }]);
    const result = await joinWaitlist(database as never, { email: 'a@b.co', source: 'sales_page' });
    expect(result).toEqual({ created: true, outboxId: 'outbox-1' });
    expect(values).toHaveBeenCalledWith({ email: 'a@b.co', source: 'sales_page' });
    expect(enqueueCrmEvent).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({ kind: 'app_waitlist', email: 'a@b.co' }),
    );
  });

  it('does nothing for an address already on the list', async () => {
    vi.mocked(enqueueCrmEvent).mockClear();
    const { database } = fakeDb([]);
    const result = await joinWaitlist(database as never, { email: 'a@b.co', source: 'ad_landing' });
    expect(result).toEqual({ created: false, outboxId: null });
    expect(enqueueCrmEvent).not.toHaveBeenCalled();
  });
});
