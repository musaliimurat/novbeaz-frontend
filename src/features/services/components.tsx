import { Link } from 'react-router';
import { formatDuration } from '@/shared/lib/datetime';
import { cn, formatPrice, getInitials } from '@/shared/lib/format';
import type { Category, Master, Service } from '@/shared/types/api';
import { Badge, buttonClasses, Card, ChoiceChip, Skeleton } from '@/shared/ui';

export function ServiceMeta({ service, className }: { service: Service; className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-1 text-sm', className)}>
      <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-400">
        <svg className="size-4" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
          <circle cx="10" cy="10" r="7.5" />
          <path d="M10 6v4l2.5 2" strokeLinecap="round" />
        </svg>
        {formatDuration(service.durationMinutes)}
      </span>
      <span className="font-semibold text-slate-900 dark:text-slate-100">{formatPrice(service.price)}</span>
    </div>
  );
}

export function ServiceCard({ service }: { service: Service }) {
  return (
    <Card className="relative flex flex-col gap-3 transition-shadow focus-within:ring-2 focus-within:ring-brand-600 hover:shadow-md">
      <Badge tone="brand" className="self-start">
        {service.categoryName}
      </Badge>
      <h2 className="text-lg font-semibold">
        {/* The ::after overlay makes the whole card clickable; the focus ring is drawn on the card. */}
        <Link to={`/services/${service.id}`} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">
          {service.name}
        </Link>
      </h2>
      <p className="line-clamp-2 flex-1 text-sm text-slate-600 dark:text-slate-400">{service.description}</p>
      <ServiceMeta service={service} />
    </Card>
  );
}

export function ServiceGridSkeleton() {
  return (
    <div role="status" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <span className="sr-only">Xidmətlər yüklənir…</span>
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} aria-hidden="true" className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <Skeleton className="h-5 w-24 rounded-full" />
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ))}
    </div>
  );
}

interface CategoryFilterProps {
  categories: Category[];
  selectedId: string | undefined;
  onSelect: (categoryId: string | undefined) => void;
}

export function CategoryFilter({ categories, selectedId, onSelect }: CategoryFilterProps) {
  return (
    <div role="group" aria-label="Kateqoriya üzrə süzgəc" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
      <ChoiceChip selected={!selectedId} onClick={() => onSelect(undefined)} className="shrink-0">
        Hamısı
      </ChoiceChip>
      {categories.map((category) => (
        <ChoiceChip key={category.id} selected={selectedId === category.id} onClick={() => onSelect(category.id)} className="shrink-0">
          {category.name}
        </ChoiceChip>
      ))}
    </div>
  );
}

export function MasterAvatar({ master, size = 'md' }: { master: Pick<Master, 'fullName'>; size?: 'sm' | 'md' }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-800 dark:bg-brand-900 dark:text-brand-100',
        size === 'md' ? 'size-12 text-base' : 'size-9 text-sm',
      )}
    >
      {getInitials(master.fullName)}
    </span>
  );
}

export function MasterCard({ master, serviceId }: { master: Master; serviceId: string }) {
  return (
    <Card className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="flex flex-1 items-start gap-4">
        <MasterAvatar master={master} />
        <div className="space-y-1">
          <h3 className="font-semibold">{master.fullName}</h3>
          <p className="text-sm text-brand-700 dark:text-brand-400">{master.title}</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">{master.bio}</p>
        </div>
      </div>
      <Link
        to={`/services/${serviceId}/book?masterId=${encodeURIComponent(master.id)}`}
        className={buttonClasses({ className: 'sm:self-center' })}
        aria-label={`${master.fullName} ilə növbə al`}
      >
        Növbə al
      </Link>
    </Card>
  );
}
