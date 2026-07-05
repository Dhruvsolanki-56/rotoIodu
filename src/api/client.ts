/**
 * API client — talks to the FastAPI backend using Bearer-token auth.
 *
 * The web app uses an HttpOnly cookie; React Native can't hold one, so we use
 * the backend's documented Bearer fallback (see core/dependencies._extract_token).
 * The login response returns access_token in the body which we store and attach
 * as `Authorization: Bearer <token>` on every request. No backend changes.
 */
import { API_BASE_URL, DEMO_MODE } from '../config';
import { getToken, clearAuth } from './storage';
import { mockRequest } from './mock';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

// Listeners notified on a 401 so the auth layer can force a logout.
type Listener = () => void;
const sessionExpiredListeners = new Set<Listener>();
export function onSessionExpired(cb: Listener): () => void {
  sessionExpiredListeners.add(cb);
  return () => sessionExpiredListeners.delete(cb);
}
let lastFired = 0;
function notifySessionExpired() {
  const now = Date.now();
  if (now - lastFired < 2000) return; // debounce rapid 401s
  lastFired = now;
  sessionExpiredListeners.forEach((cb) => cb());
}

interface RequestOptions extends Omit<RequestInit, 'body'> {
  body?: unknown;
  /** Skip attaching the auth header (used for login / OTP endpoints). */
  noAuth?: boolean;
}

export async function apiRequest<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { body, noAuth, headers: extraHeaders, ...rest } = options;
  const method = rest.method || 'GET';

  // Demo mode: serve everything from the in-memory mock backend.
  if (DEMO_MODE) {
    return mockRequest<T>(endpoint, method, body);
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(extraHeaders as Record<string, string>),
  };

  if (!noAuth) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const MAX_RETRIES = 2;
  let attempt = 0;

  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...rest,
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });

      // Retry transient 5xx
      if (res.status >= 500 && attempt < MAX_RETRIES) {
        attempt++;
        await delay(attempt * 800);
        continue;
      }

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));

        if (res.status === 401 && !noAuth) {
          await clearAuth();
          notifySessionExpired();
        }
        throw new ApiError(extractErrorMessage(errData, res.status), res.status);
      }

      if (res.status === 204) return undefined as T;
      return (await res.json()) as T;
    } catch (err) {
      if (err instanceof ApiError) throw err;
      // Network error — retry a couple of times
      if (attempt < MAX_RETRIES) {
        attempt++;
        await delay(attempt * 800);
        continue;
      }
      throw new ApiError(
        'Network error — check that the server is reachable.',
        0,
      );
    }
  }
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Turn a backend error body into a human-readable message.
 * FastAPI 422 returns `detail` as an array of { loc, msg, type }; a plain
 * HTTPException returns `detail` as a string. Handle both.
 */
function extractErrorMessage(errData: any, status: number): string {
  const detail = errData?.detail;
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail) && detail.length) {
    const first = detail[0];
    const field = Array.isArray(first?.loc) ? first.loc[first.loc.length - 1] : undefined;
    const msg = first?.msg || 'Invalid value';
    // e.g. "email: value is not a valid email address"
    return field ? `${field}: ${msg}` : msg;
  }
  if (typeof errData?.message === 'string') return errData.message;
  if (status === 422) return 'Please check the form and try again.';
  return `Request failed (${status})`;
}
