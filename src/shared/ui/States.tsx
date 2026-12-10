import type { ReactNode } from 'react';
import { getErrorMessage } from '@/shared/api/errors';
import { cn } from '@/shared/lib/format';
import { Button } from './Button';

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800', className)} />;
}

/** A list/grid of card-shaped skeletons with one screen-reader announcement. */
export function SkeletonCards({ count = 3, className }: { count?: number; className?: string }) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">Yüklənir…</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} aria-hidden="true" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  );
}

interface MessageStateProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({ title, description, action, icon, className }: MessageStateProps) {
  return (
    <div className={cn('flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-slate-700', className)}>
      <div aria-hidden="true" className="text-slate-400">
        {icon ?? (
          <svg className="size-10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="4" width="18" height="17" rx="3" />
            <path d="M3 9h18M8 2v4M16 2v4" strokeLinecap="round" />
          </svg>
        )}
      </div>
      <h2 className="text-base font-semibold">{title}</h2>
      {description && <p className="max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>}
      {action}
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ title = 'Məlumat yüklənmədi', message, onRetry }: ErrorStateProps) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center dark:border-red-900 dark:bg-red-950/40">
      <h2 className="text-base font-semibold text-red-800 dark:text-red-200">{title}</h2>
      <p className="max-w-md text-sm text-red-700 dark:text-red-300">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Yenidən cəhd et
        </Button>
      )}
    </div>
  );
}

interface QueryLike<T> {
  data?: T;
  /** Data for the CURRENT arguments only (RTK Query keeps `data` from the previous arguments while refetching). */
  currentData?: T;
  error?: unknown;
  isLoading: boolean;
  isFetching?: boolean;
  isError: boolean;
  isUninitialized?: boolean;
  refetch: () => unknown;
}

interface AsyncContentProps<T> {
  query: QueryLike<T>;
  loading: ReactNode;
  isEmpty?: (data: T) => boolean;
  empty?: ReactNode;
  errorTitle?: string;
  children: (data: T) => ReactNode;
}

/** One place for the loading -> error -> empty -> data branching of an RTK Query result. */
export function AsyncContent<T>({ query, loading, isEmpty, empty, errorTitle, children }: AsyncContentProps<T>) {
  if (query.isUninitialized) return null;
  // Never render stale data from previous arguments (e.g. another master's hours or another date's slots).
  const data = 'currentData' in query ? query.currentData : query.data;
  if (query.isLoading || (data === undefined && query.isFetching)) return <>{loading}</>;
  if (query.isError || data === undefined) {
    return <ErrorState title={errorTitle} message={getErrorMessage(query.error)} onRetry={() => void query.refetch()} />;
  }
  if (empty && isEmpty?.(data)) return <>{empty}</>;
  return <>{children(data)}</>;
}

/** Form-level error (e.g. a server rejection), announced to screen readers. */
export function FormAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
    >
      {message}
    </p>
  );
}

interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="text-sm text-slate-600 dark:text-slate-400">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </div>
  );
}
