import type { UnknownAction } from '@reduxjs/toolkit';
import { baseApi } from '@/shared/api/baseApi';
import { sessionEnded, sessionStarted } from '@/shared/session/sessionSlice';
import type { AuthResponse, LoginRequest, RegisterRequest } from '@/shared/types/api';

interface SessionLifecycle {
  dispatch: (action: UnknownAction) => unknown;
  queryFulfilled: Promise<{ data: AuthResponse }>;
}

/** Stores the in-memory access token when an auth call succeeds. Errors reach the caller via unwrap(). */
async function startSessionOnSuccess(_arg: unknown, { dispatch, queryFulfilled }: SessionLifecycle) {
  try {
    const { data } = await queryFulfilled;
    dispatch(sessionStarted(data));
  } catch {
    // Handled by the component that triggered the mutation.
  }
}

export const authApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    login: build.mutation<AuthResponse, LoginRequest>({
      query: (body) => ({ url: '/auth/login', method: 'POST', body }),
      onQueryStarted: startSessionOnSuccess,
    }),
    register: build.mutation<AuthResponse, RegisterRequest>({
      query: (body) => ({ url: '/auth/register', method: 'POST', body }),
      onQueryStarted: startSessionOnSuccess,
    }),
    /** Uses the httpOnly refresh cookie; the response carries a new access token. */
    refreshSession: build.mutation<AuthResponse, void>({
      query: () => ({ url: '/auth/refresh', method: 'POST' }),
      onQueryStarted: startSessionOnSuccess,
    }),
    logout: build.mutation<null, void>({
      query: () => ({ url: '/auth/logout', method: 'POST' }),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
        } catch {
          // Even if the server call fails, the local session must end.
        } finally {
          dispatch(sessionEnded());
        }
      },
    }),
  }),
});

export const { useLoginMutation, useRegisterMutation, useRefreshSessionMutation, useLogoutMutation } = authApi;
