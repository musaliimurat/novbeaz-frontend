import type { ReactNode } from 'react';
import { Badge, Button } from '@/shared/ui';

export function ActiveBadge({ isActive }: { isActive: boolean }) {
  return <Badge tone={isActive ? 'success' : 'neutral'}>{isActive ? 'Aktiv' : 'Deaktiv'}</Badge>;
}

export function FormActions({ onCancel, isSaving, submitLabel = 'Yadda saxla' }: { onCancel: () => void; isSaving: boolean; submitLabel?: string }) {
  return (
    <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
      <Button variant="secondary" onClick={onCancel} disabled={isSaving}>
        İmtina
      </Button>
      <Button type="submit" isLoading={isSaving}>
        {submitLabel}
      </Button>
    </div>
  );
}

interface ListRowProps {
  title: ReactNode;
  meta?: ReactNode;
  badge?: ReactNode;
  onEdit: () => void;
  editLabel: string;
}

/** One row of an admin list: text on the left, status and "edit" on the right. */
export function ListRow({ title, meta, badge, onEdit, editLabel }: ListRowProps) {
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-medium">{title}</p>
        {meta && <p className="text-sm text-slate-600 dark:text-slate-400">{meta}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        {badge}
        <Button variant="secondary" size="sm" onClick={onEdit} aria-label={editLabel}>
          Redaktə et
        </Button>
      </div>
    </li>
  );
}

/** Modal state for "create" (null) or "edit" (entity). `undefined` means closed. */
export type EditorState<T> = { entity: T | null } | undefined;
