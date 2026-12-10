import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';
import { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { cn } from '@/shared/lib/format';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: string;
  kind: ToastKind;
  message: string;
}

const MAX_TOASTS = 4;
const TOAST_LIFETIME_MS = 4500;

const toastSlice = createSlice({
  name: 'toast',
  initialState: { items: [] as Toast[] },
  reducers: {
    toastShown: {
      reducer(state, action: PayloadAction<Toast>) {
        state.items.push(action.payload);
        if (state.items.length > MAX_TOASTS) state.items.shift();
      },
      prepare(kind: ToastKind, message: string) {
        return { payload: { id: nanoid(), kind, message } };
      },
    },
    toastDismissed(state, action: PayloadAction<string>) {
      state.items = state.items.filter((toast) => toast.id !== action.payload);
    },
  },
  selectors: {
    selectToasts: (state) => state.items,
  },
});

export const toastReducer = toastSlice.reducer;
export const { toastShown, toastDismissed } = toastSlice.actions;
const { selectToasts } = toastSlice.selectors;

export function useToast() {
  const dispatch = useDispatch();
  return useMemo(
    () => ({
      success: (message: string) => dispatch(toastShown('success', message)),
      error: (message: string) => dispatch(toastShown('error', message)),
      info: (message: string) => dispatch(toastShown('info', message)),
    }),
    [dispatch],
  );
}

const kindClasses: Record<ToastKind, string> = {
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100',
  error: 'border-red-200 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100',
  info: 'border-slate-200 bg-white text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
};

function ToastItem({ toast }: { toast: Toast }) {
  const dispatch = useDispatch();

  useEffect(() => {
    const id = window.setTimeout(() => dispatch(toastDismissed(toast.id)), TOAST_LIFETIME_MS);
    return () => window.clearTimeout(id);
  }, [dispatch, toast.id]);

  return (
    <li
      role={toast.kind === 'error' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg', kindClasses[toast.kind])}
    >
      <p className="flex-1">{toast.message}</p>
      <button
        type="button"
        onClick={() => dispatch(toastDismissed(toast.id))}
        className="-m-1 rounded p-1 opacity-60 hover:opacity-100"
        aria-label="Bildirişi bağla"
      >
        <svg className="size-4" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
          <path d="M6.3 5 5 6.3 8.7 10 5 13.7 6.3 15l3.7-3.7 3.7 3.7 1.3-1.3-3.7-3.7L15 6.3 13.7 5 10 8.7z" />
        </svg>
      </button>
    </li>
  );
}

export function Toaster() {
  const toasts = useSelector(selectToasts);
  return (
    <ol
      aria-label="Bildirişlər"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-96 [&>li]:pointer-events-auto"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </ol>
  );
}
