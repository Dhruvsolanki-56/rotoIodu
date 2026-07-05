/**
 * Runtime configuration.
 *
 * API_BASE_URL points at the FastAPI backend. The backend binds to the
 * machine's LAN IP on port 8000 (see Backend/main.py). A physical device on
 * the same Wi-Fi reaches it at http://<LAN-IP>:8000. An Android emulator would
 * use http://10.0.2.2:8000 instead.
 *
 * Override without touching code by setting EXPO_PUBLIC_API_BASE_URL in the
 * environment before `expo start`.
 */
/**
 * DEMO_MODE runs the whole app on in-memory mock data with no backend at all —
 * ideal for a UI demo in Expo Go without any server or network to a PC.
 * Set to false to talk to the real FastAPI backend again.
 */
export const DEMO_MODE = true;

const DEFAULT_LAN = 'http://192.168.29.70:8000';

export const API_HOST =
  process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/+$/, '') || DEFAULT_LAN;

export const API_BASE_URL = `${API_HOST}/api/v1`;

// Resolve a possibly-relative file URL returned by the backend (e.g. logos,
// document scans served under /static/...) into an absolute URL.
export function resolveUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  return `${API_HOST}${url.startsWith('/') ? '' : '/'}${url}`;
}
