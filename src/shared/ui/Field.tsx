import { useId, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/shared/lib/format';

export const controlClasses =
  'block w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm ' +
  'placeholder:text-slate-400 focus:border-brand-600 focus:outline-2 focus:outline-brand-600/30 ' +
  'read-only:bg-slate-100 read-only:text-slate-400 ' +
  'dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:read-only:bg-slate-800';

const invalidClasses = 'border-red-500 focus:border-red-600 focus:outline-red-600/30';

interface FieldIds {
  controlId: string;
  describedBy: string | undefined;
  invalid: boolean;
}

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
  hideLabel?: boolean;
  children: (ids: FieldIds) => ReactNode;
}

/** Label + control + hint + error, wired with ids and aria for every form control. */
export function Field({ label, hint, error, id, hideLabel = false, children }: FieldProps) {
  const autoId = useId();
  const controlId = id ?? autoId;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className="space-y-1.5">
      <label htmlFor={controlId} className={cn('block text-sm font-medium text-slate-700 dark:text-slate-200', hideLabel && 'sr-only')}>
        {label}
      </label>
      {children({ controlId, describedBy, invalid: Boolean(error) })}
      {hint && !error && (
        <p id={hintId} className="text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

type FieldOwnProps = Omit<FieldProps, 'children' | 'id'>;

export interface InputProps extends Omit<ComponentProps<'input'>, 'children'>, FieldOwnProps {}

export function Input({ label, hint, error, hideLabel, id, className, ...rest }: InputProps) {
  return (
    <Field label={label} hint={hint} error={error} id={id} hideLabel={hideLabel}>
      {({ controlId, describedBy, invalid }) => (
        <input
          id={controlId}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn(controlClasses, invalid && invalidClasses, className)}
          {...rest}
        />
      )}
    </Field>
  );
}

export interface TextareaProps extends Omit<ComponentProps<'textarea'>, 'children'>, FieldOwnProps {}

export function Textarea({ label, hint, error, hideLabel, id, className, rows = 3, ...rest }: TextareaProps) {
  return (
    <Field label={label} hint={hint} error={error} id={id} hideLabel={hideLabel}>
      {({ controlId, describedBy, invalid }) => (
        <textarea
          id={controlId}
          rows={rows}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn(controlClasses, 'resize-y', invalid && invalidClasses, className)}
          {...rest}
        />
      )}
    </Field>
  );
}

export interface SelectProps extends ComponentProps<'select'>, FieldOwnProps {}

export function Select({ label, hint, error, hideLabel, id, className, children, ...rest }: SelectProps) {
  return (
    <Field label={label} hint={hint} error={error} id={id} hideLabel={hideLabel}>
      {({ controlId, describedBy, invalid }) => (
        <select
          id={controlId}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn(controlClasses, 'pr-8', invalid && invalidClasses, className)}
          {...rest}
        >
          {children}
        </select>
      )}
    </Field>
  );
}

interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type'> {
  label: string;
}

export function Checkbox({ label, className, ...rest }: CheckboxProps) {
  return (
    <label className={cn('inline-flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200', className)}>
      <input type="checkbox" className="size-4 rounded border-slate-300 accent-brand-600" {...rest} />
      {label}
    </label>
  );
}
