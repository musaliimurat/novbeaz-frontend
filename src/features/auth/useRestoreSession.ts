import { useEffect } from 'react';
import { useAppDispatch } from '@/app/hooks';
import { sessionRestoreFailed } from '@/shared/session/sessionSlice';
import { useRefreshSessionMutation } from './authApi';

// Module-level guard: StrictMode runs effects twice in development, but the refresh
// cookie must be exchanged only once (refresh tokens are usually single-use/rotated).
let restoreStarted = false;

/** On app start, exchange the httpOnly refresh cookie for an in-memory access token. */
export function useRestoreSession(): void {
  const [refresh] = useRefreshSessionMutation();
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (restoreStarted) return;
    restoreStarted = true;
    refresh()
      .unwrap()
      .catch(() => dispatch(sessionRestoreFailed()));
  }, [refresh, dispatch]);
}
