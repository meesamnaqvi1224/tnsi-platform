import { env } from '@/lib/env';
import { ApiRequestError, type ApiResponseBody } from './types';

/** Supplies a fresh Clerk session JWT for each request; `null` means signed out. */
export type TokenGetter = () => Promise<string | null>;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
}

/** A request that has not answered by now is treated as failed rather than left hanging. */
export const REQUEST_TIMEOUT_MS = 20_000;
/** Pause before the single automatic retry of a read that failed in transit. */
export const RETRY_DELAY_MS = 800;

/**
 * A read can safely be repeated, so one that fails in transit (no connection, a timeout, a 5xx)
 * is tried once more. This is what absorbs a cold server or database on the first request, which
 * otherwise showed an error that "fixed itself" on the member's second try. Writes are never
 * retried: repeating one could save it twice.
 */
function isRetryable(error: ApiRequestError): boolean {
  return error.status === 0 || error.status >= 500;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Thin typed wrapper around the existing TNSI `/api/v1/*` routes. No
 * business logic lives here - it only attaches the bearer token, calls the
 * existing Next.js API, and unwraps the `{data}`/`{error}` envelope from
 * apps/web/src/lib/api-response.ts.
 */
export function createApiClient(getToken: TokenGetter) {
  async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const isRead = (options.method ?? 'GET') === 'GET';
    try {
      return await attempt<T>(path, options);
    } catch (error) {
      if (isRead && error instanceof ApiRequestError && isRetryable(error)) {
        await sleep(RETRY_DELAY_MS);
        return attempt<T>(path, options);
      }
      throw error;
    }
  }

  async function attempt<T>(path: string, options: RequestOptions): Promise<T> {
    // A fresh token each attempt: the first may have expired while the request was waiting.
    const token = await getToken();

    const headers: Record<string, string> = {
      Accept: 'application/json',
    };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    let response: Response;
    try {
      response = await fetch(`${env.apiBaseUrl}${path}`, {
        method: options.method ?? 'GET',
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: controller.signal,
      });
    } catch (cause) {
      clearTimeout(timer);
      throw new ApiRequestError(
        cause instanceof Error ? cause.message : 'Network request failed',
        0,
        'NETWORK_ERROR',
      );
    }

    let body: ApiResponseBody<T> | undefined;
    try {
      body = (await response.json()) as ApiResponseBody<T>;
    } catch {
      // An aborted body read (the timeout fired mid-download) is a transit failure, so it is retried.
      throw new ApiRequestError(
        'Response was not valid JSON',
        controller.signal.aborted ? 0 : response.status,
        controller.signal.aborted ? 'NETWORK_ERROR' : 'INVALID_RESPONSE',
      );
    } finally {
      clearTimeout(timer);
    }

    if (!response.ok || !('data' in body)) {
      const failure = 'error' in body ? body.error : undefined;
      throw new ApiRequestError(
        failure?.message ?? 'Request failed',
        response.status,
        failure?.code ?? 'UNKNOWN_ERROR',
        failure?.details,
      );
    }

    return body.data;
  }

  return {
    get: <T>(path: string) => request<T>(path, { method: 'GET' }),
    post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
    patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body }),
    delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;
