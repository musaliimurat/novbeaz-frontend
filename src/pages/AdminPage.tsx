import type { ComponentType } from 'react';
import { useSearchParams } from 'react-router';
import { MastersPanel } from '@/features/admin/MastersPanel';
import { ServicesPanel } from '@/features/admin/ServicesPanel';
import { TodayBoard } from '@/features/admin/TodayBoard';
import { WorkingHoursPanel } from '@/features/admin/WorkingHoursPanel';
import { ChoiceChip, PageHeader } from '@/shared/ui';

const TABS = [
  { id: 'today', label: 'Bugünkü növbələr', Panel: TodayBoard },
  { id: 'hours', label: 'İş saatları', Panel: WorkingHoursPanel },
  { id: 'services', label: 'Xidmətlər', Panel: ServicesPanel },
  { id: 'masters', label: 'Ustalar', Panel: MastersPanel },
] as const satisfies ReadonlyArray<{ id: string; label: string; Panel: ComponentType }>;

export default function AdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const active = TABS.find((t) => t.id === searchParams.get('tab')) ?? TABS[0];
  const { Panel } = active;

  return (
    <>
      <PageHeader title="İdarə paneli" description="Növbələr, iş saatları, xidmətlər və ustalar." />
      <div role="group" aria-label="Bölmələr" className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
        {TABS.map((t) => (
          <ChoiceChip
            key={t.id}
            selected={t.id === active.id}
            className="shrink-0"
            onClick={() => setSearchParams(t.id === 'today' ? {} : { tab: t.id }, { replace: true })}
          >
            {t.label}
          </ChoiceChip>
        ))}
      </div>
      <Panel />
    </>
  );
}
