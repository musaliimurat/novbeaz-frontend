import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthResponse, User } from '@/shared/types/api';

export type SessionStatus = 'restoring' | 'authenticated' | 'anonymous';

export interface SessionState {
  /** Kept in memory only (never localStorage). Lost on reload, then restored via the httpOnly refresh cookie. */
  accessToken: string | null;
  user: User | null;
  status: SessionStatus;
}

const initialState: SessionState = {
  accessToken: null,
  user: null,
  status: 'restoring',
};

const sessionSlice = createSlice({
  name: 'session',
  initialState,
  reducers: {
    sessionStarted(state, action: PayloadAction<AuthResponse>) {
      state.accessToken = action.payload.accessToken;
      state.user = action.payload.user;
      state.status = 'authenticated';
    },
    /** No valid refresh cookie on start-up: the visitor is a guest. */
    sessionRestoreFailed(state) {
      state.accessToken = null;
      state.user = null;
      state.status = 'anonymous';
    },
    /** Logout or refresh failure: clear the session (the store also resets the API cache). */
    sessionEnded(state) {
      state.accessToken = null;
      state.user = null;
      state.status = 'anonymous';
    },
  },
  selectors: {
    selectAccessToken: (state) => state.accessToken,
    selectCurrentUser: (state) => state.user,
    selectSessionStatus: (state) => state.status,
    selectIsAdmin: (state) => state.user?.role === 'Admin',
  },
});

export const sessionReducer = sessionSlice.reducer;
export const { sessionStarted, sessionRestoreFailed, sessionEnded } = sessionSlice.actions;
export const { selectAccessToken, selectCurrentUser, selectSessionStatus, selectIsAdmin } = sessionSlice.selectors;

/** Minimal state shape the API layer needs, so `shared` never imports the app store. */
export interface StateWithSession {
  session: SessionState;
}
