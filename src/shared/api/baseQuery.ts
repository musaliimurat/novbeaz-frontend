import { fetchBaseQuery, type BaseQueryFn, type FetchArgs, type FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { env } from '@/shared/config/env';
import { Mutex } from '@/shared/lib/mutex';
import { sessionEnded, sessionStarted, type StateWithSession } from '@/shared/session/sessionSlice';
import type { AuthResponse } from '@/shared/types/api';

type AppBaseQuery = BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError>;

const fetchQuery: AppBaseQuery = fetchBaseQuery({
  baseUrl: env.apiBaseUrl,
  // Sends the httpOnly refresh cookie. The API must allow credentials for this exact origin (CORS).
  credentials: 'include',
  timeout: 15_000,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as StateWithSession).session.accessToken;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    headers.set('Accept', 'application/json');
    return headers;
  },
});

/**
 * Mock or real transport. `import.meta.env.VITE_USE_MOCK` is replaced at build time, so in a
 * real-API build the mock module is never bundled.
 */
const rawBaseQuery: AppBaseQuery =
  import.meta.env.VITE_USE_MOCK === 'true'
    ? async (args, api, extraOptions) => {
        const { mockBaseQuery } = await import('@/mocks/mockBaseQuery');
        return mockBaseQuery(args, api, extraOptions);
      }
    : fetchQuery;

const refreshMutex = new Mutex();

function urlOf(args: string | FetchArgs): string {
  return typeof args === 'string' ? args : args.url;
}

/** Auth endpoints never trigger a refresh (prevents loops and keeps "wrong password" a plain 401). */
function isAuthEndpoint(args: string | FetchArgs): boolean {
  return urlOf(args).startsWith('/auth/');
}

/**
 * On 401: refresh the access token once (mutex shared by all parallel requests), retry the
 * original request, or end the session when the refresh fails.
 */
export const baseQueryWithReauth: AppBaseQuery = async (args, api, extraOptions) => {
  await refreshMutex.waitForUnlock();
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error?.status !== 401 || isAuthEndpoint(args)) return result;

  if (!refreshMutex.isLocked()) {
    const release = await refreshMutex.acquire();
    try {
      const refresh = await rawBaseQuery({ url: '/auth/refresh', method: 'POST' }, api, extraOptions);
      if (refresh.data) {
        api.dispatch(sessionStarted(refresh.data as AuthResponse));
        result = await rawBaseQuery(args, api, extraOptions);
      } else {
        api.dispatch(sessionEnded());
      }
    } finally {
      release();
    }
  } else {
    // Another request is already refreshing: wait for it, then retry with the new token.
    await refreshMutex.waitForUnlock();
    const hasSession = (api.getState() as StateWithSession).session.accessToken !== null;
    if (hasSession) result = await rawBaseQuery(args, api, extraOptions);
  }

  return result;
};
