import { beforeEach, describe, expect, it, vi } from 'vitest';

const joinWaitlist = vi.fn();
const attemptNow = vi.fn(async (id: string) => (id ? null : null));

vi.mock('@tnsi/db', () => ({ db: {}, appWaitlist: {} }));
vi.mock('@/lib/crm-outbox', () => ({ attemptNow: (id: string) => attemptNow(id) }));
vi.mock('@/lib/app-waitlist', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/app-waitlist')>()),
  joinWaitlist: (...args: unknown[]) => joinWaitlist(...args),
}));

const { POST } = await import('./route');

const post = (body: unknown) =>
  POST(
    new Request('http://localhost/api/app/waitlist', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  );

beforeEach(() => {
  joinWaitlist.mockReset();
  attemptNow.mockClear();
});

describe('POST /api/app/waitlist', () => {
  it('adds a new address and tries the CRM delivery straight away', async () => {
    joinWaitlist.mockResolvedValue({ created: true, outboxId: 'o1' });
    const response = await post({ email: 'Jo@Example.com' });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ joined: true });
    expect(joinWaitlist).toHaveBeenCalledWith(expect.anything(), {
      email: 'jo@example.com',
      source: 'sales_page',
    });
    expect(attemptNow).toHaveBeenCalledWith('o1');
  });

  it('answers a repeat sign-up exactly like a first one', async () => {
    joinWaitlist.mockResolvedValue({ created: false, outboxId: null });
    const response = await post({ email: 'jo@example.com' });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ joined: true });
    expect(attemptNow).not.toHaveBeenCalled();
  });

  it('rejects a bad body and a bad address without storing anything', async () => {
    expect((await post('not json')).status).toBe(400);
    expect((await post({ email: 'nope' })).status).toBe(400);
    expect((await post({})).status).toBe(400);
    expect(joinWaitlist).not.toHaveBeenCalled();
  });

  it('quietly ignores a filled honeypot: same answer, nothing stored', async () => {
    const response = await post({ email: 'bot@example.com', website: 'http://spam' });
    expect(await response.json()).toEqual({ joined: true });
    expect(joinWaitlist).not.toHaveBeenCalled();
  });

  it('tells the visitor when it could not be stored, and never logs the address', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    joinWaitlist.mockRejectedValue(
      Object.assign(new Error('boom jo@example.com'), { code: '42P01' }),
    );
    const response = await post({ email: 'jo@example.com' });
    expect(response.status).toBe(500);
    expect(JSON.stringify(log.mock.calls)).not.toContain('jo@example.com');
    log.mockRestore();
  });
});
