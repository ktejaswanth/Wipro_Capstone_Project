import type { Session } from './types';

const STORAGE_KEY = 'stockpilot.session';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

type Listener = (session: Session | null) => void;
const listeners = new Set<Listener>();

export const sessionStore = {
  get(): Session | null {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as Session | null;
    } catch {
      return null;
    }
  },
  set(session: Session | null) {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
    else localStorage.removeItem(STORAGE_KEY);
    listeners.forEach((listener) => listener(session));
  },
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export type Params = Record<string, string | number | boolean | null | undefined>;

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  params?: Params;
  signal?: AbortSignal;
}

function buildUrl(path: string, params?: Params) {
  const query = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') query.set(key, String(value));
  });
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}

function send(path: string, options: Options, token?: string) {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  return fetch(buildUrl(path, options.params), {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
    signal: options.signal,
  });
}

let refreshing: Promise<Session | null> | null = null;

/** Refresh tokens are single use, so concurrent 401s must share one refresh. */
function refreshSession(staleToken: string): Promise<Session | null> {
  const current = sessionStore.get();
  if (!current) return Promise.resolve(null);
  // Another tab may already have refreshed.
  if (current.accessToken !== staleToken) return Promise.resolve(current);

  refreshing ??= send('/api/auth/refresh', { method: 'POST', body: { refreshToken: current.refreshToken } })
    .then(async (response) => {
      const next = response.ok ? ((await response.json()) as Session) : null;
      if (next) sessionStore.set(next);
      else if (response.status === 401) sessionStore.set(null);
      return next;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/** Fetch with the access token attached, refreshing it once if it has expired. */
export async function authorizedFetch(path: string, options: Options = {}): Promise<Response> {
  const token = sessionStore.get()?.accessToken;
  const response = await send(path, options, token);
  if (response.status !== 401 || !token || path.startsWith('/api/auth/login')) return response;

  const session = await refreshSession(token);
  return session ? send(path, options, session.accessToken) : response;
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  let response: Response;
  try {
    response = await authorizedFetch(path, options);
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    throw new ApiError('Cannot reach the server. Check that the backend is running.', 0);
  }
  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // A proxy error page is not JSON; fall through to the status message.
  }
  if (!response.ok) {
    const body = data as { message?: string; fieldErrors?: Record<string, string> } | null;
    throw new ApiError(
      body?.message ?? `The server is not responding (${response.status})`,
      response.status,
      body?.fieldErrors ?? {},
    );
  }
  return data as T;
}
