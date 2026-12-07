import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createApiClient, RETRY_DELAY_MS } from './client';
import { ApiRequestError } from './types';

// Hoisted above the imports by vitest, so the client reads this instead of the real environment.
vi.mock('@/lib/env', () => ({
  env: { apiBaseUrl: 'https://api.test', clerkPublishableKey: 'pk' },
}));

const ok = (data: unknown) =>
  new Response(JSON.stringify({ data }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
const fail = (status: number) =>
  new Response(JSON.stringify({ error: { message: 'x', code: 'E' } }), { status });

describe('createApiClient retry and timeout', () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const client = () => createApiClient(async () => 'tok');

  it('retries a read once after a network failure and returns the second answer', async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockResolvedValueOnce(ok({ a: 1 }));
    const promise = client().get('/x');
    await vi.advanceTimersByTimeAsync(RETRY_DELAY_MS);
    await expect(promise).resolves.toEqual({ a: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('retries a read once after a 5xx', async () => {
    fetchMock.mockResolvedValueOnce(fail(503)).mockResolvedValueOnce(ok('fine'));
    const promise = client().get('/x');
    await vi.advanceTimersByTimeAsync(RETRY_DELAY_MS);
    await expect(promise).resolves.toBe('fine');
  });

  it('gives up after the one retry', async () => {
    fetchMock.mockResolvedValue(fail(500));
    const promise = client().get('/x');
    const settled = expect(promise).rejects.toBeInstanceOf(ApiRequestError);
    await vi.advanceTimersByTimeAsync(RETRY_DELAY_MS);
    await settled;
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not retry a 4xx', async () => {
    fetchMock.mockResolvedValue(fail(404));
    await expect(client().get('/x')).rejects.toMatchObject({ status: 404 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('never retries a write', async () => {
    fetchMock.mockResolvedValue(fail(503));
    await expect(client().post('/x', { a: 1 })).rejects.toMatchObject({ status: 503 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('aborts a request that never answers and treats it as a network failure', async () => {
    fetchMock.mockImplementation(
      (_url: string, init: RequestInit) =>
        new Promise((_res, rej) =>
          init.signal?.addEventListener('abort', () => rej(new Error('aborted'))),
        ),
    );
    const promise = client().get('/x');
    const settled = expect(promise).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' });
    await vi.advanceTimersByTimeAsync(20_000 + RETRY_DELAY_MS + 20_000);
    await settled;
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
