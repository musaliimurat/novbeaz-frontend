import { configureStore, createListenerMiddleware } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query/react';
import { baseApi } from '@/shared/api/baseApi';
import { sessionEnded, sessionReducer } from '@/shared/session/sessionSlice';
import { toastReducer } from '@/shared/ui/toast';

const listener = createListenerMiddleware();

// After logout or a failed refresh, drop every cached server response of the previous user.
listener.startListening({
  actionCreator: sessionEnded,
  effect: (_action, api) => {
    api.dispatch(baseApi.util.resetApiState());
  },
});

export const store = configureStore({
  reducer: {
    session: sessionReducer,
    toast: toastReducer,
    [baseApi.reducerPath]: baseApi.reducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().prepend(listener.middleware).concat(baseApi.middleware),
});

// Enables refetchOnFocus / refetchOnReconnect.
setupListeners(store.dispatch);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
