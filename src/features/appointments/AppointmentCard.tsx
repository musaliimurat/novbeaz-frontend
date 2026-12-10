import { useId } from 'react';
import { formatLongDate, formatTime } from '@/shared/lib/datetime';
import { formatPrice } from '@/shared/lib/format';
import type { Appointment } from '@/shared/types/api';
import { Badge, Button, Card } from '@/shared/ui';
import { checkCancellation } from './lib/cancellation';
import { STATUS_META } from './lib/status';

interface AppointmentCardProps {
  appointment: Appointment;
  now: Date;
  onCancel: (appointment: Appointment) => void;
}

export function AppointmentCard({ appointment, now, onCancel }: AppointmentCardProps) {
  const reasonId = useId();
  const status = STATUS_META[appointment.status];
  const cancellation = checkCancellation(appointment, now);
  const showCancel = appointment.status === 'Scheduled' && Date.parse(appointment.endUtc) > now.getTime();

  return (
    <Card className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4">
        <div className="flex w-16 shrink-0 flex-col items-center rounded-xl bg-brand-50 px-2 py-2 text-brand-800 dark:bg-brand-900/40 dark:text-brand-100">
          <span className="text-lg font-bold leading-none">{formatTime(appointment.startUtc)}</span>
          <span className="mt-1 text-[11px] uppercase tracking-wide opacity-80">{formatTime(appointment.endUtc)}</span>
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{appointment.serviceName}</h3>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {formatLongDate(appointment.startUtc)} · {appointment.masterName}
          </p>
          <p className="text-sm font-medium">{formatPrice(appointment.price)}</p>
        </div>
      </div>

      {showCancel && (
        <div className="flex flex-col items-stretch gap-1 sm:items-end">
          <Button
            variant="secondary"
            size="sm"
            disabled={!cancellation.allowed}
            aria-describedby={cancellation.allowed ? undefined : reasonId}
            onClick={() => onCancel(appointment)}
          >
            Ləğv et
          </Button>
          {!cancellation.allowed && (
            <p id={reasonId} className="max-w-56 text-xs text-slate-500 sm:text-right dark:text-slate-400">
              {cancellation.reason}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}
