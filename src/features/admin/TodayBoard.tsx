import { useMemo } from 'react';
import { STATUS_META } from '@/features/appointments/lib/status';
import { MasterAvatar } from '@/features/services/components';
import { getErrorMessage } from '@/shared/api/errors';
import { formatDateKey, formatTime, toDateKey } from '@/shared/lib/datetime';
import { useNow } from '@/shared/lib/useNow';
import type { AdminStatusChange, Appointment, Master } from '@/shared/types/api';
import { AsyncContent, Badge, Button, Card, SkeletonCards, useToast } from '@/shared/ui';
import { useGetAdminAppointmentsQuery, useGetAdminMastersQuery, useUpdateAppointmentStatusMutation } from './adminApi';

interface MasterGroup {
  master: Master;
  appointments: Appointment[];
}

function groupByMaster(masters: Master[], appointments: Appointment[]): MasterGroup[] {
  return masters.map((master) => ({
    master,
    appointments: appointments.filter((a) => a.masterId === master.id),
  }));
}

function markBlockedReason(appointment: Appointment, now: Date): string | null {
  if (appointment.status !== 'Scheduled') return null;
  if (Date.parse(appointment.startUtc) > now.getTime()) return 'Növbə başlayandan sonra qeyd etmək olar.';
  return null;
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
      <p className="mt-1 text-2xl font-bold">{value}</p>
    </Card>
  );
}

export function TodayBoard() {
  const now = useNow();
  const date = toDateKey(now);
  const appointmentsQuery = useGetAdminAppointmentsQuery({ date }, { pollingInterval: 60_000 });
  const mastersQuery = useGetAdminMastersQuery();
  const [updateStatus] = useUpdateAppointmentStatusMutation();
  const toast = useToast();

  const groups = useMemo(
    () => groupByMaster(mastersQuery.data ?? [], appointmentsQuery.data ?? []),
    [mastersQuery.data, appointmentsQuery.data],
  );

  async function mark(appointment: Appointment, status: AdminStatusChange) {
    try {
      await updateStatus({ id: appointment.id, status, date }).unwrap();
      toast.success(`${appointment.customerName}: ${STATUS_META[status].label.toLowerCase()}.`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  return (
    <div className="space-y-6">
      <p className="text-sm text-slate-600 dark:text-slate-400">{formatDateKey(date)}</p>

      <AsyncContent query={mastersQuery} loading={<SkeletonCards count={2} className="grid gap-4 md:grid-cols-2" />}>
        {() => (
          <AsyncContent query={appointmentsQuery} loading={<SkeletonCards count={2} className="grid gap-4 md:grid-cols-2" />}>
            {(appointments) => (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Stat label="Cəmi" value={appointments.filter((a) => a.status !== 'Cancelled').length} />
                  <Stat label="Gözlənilir" value={appointments.filter((a) => a.status === 'Scheduled').length} />
                  <Stat label="Tamamlandı" value={appointments.filter((a) => a.status === 'Completed').length} />
                  <Stat label="Gəlmədi" value={appointments.filter((a) => a.status === 'NoShow').length} />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {groups.map(({ master, appointments: items }) => (
                    <Card key={master.id} className="space-y-4">
                      <div className="flex items-center gap-3">
                        <MasterAvatar master={master} size="sm" />
                        <div>
                          <h3 className="font-semibold">{master.fullName}</h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400">{items.length} növbə</p>
                        </div>
                      </div>

                      {items.length === 0 ? (
                        <p className="rounded-xl bg-slate-50 px-3 py-4 text-center text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                          Bu gün növbə yoxdur.
                        </p>
                      ) : (
                        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                          {items.map((appointment) => {
                            const meta = STATUS_META[appointment.status];
                            const blocked = markBlockedReason(appointment, now);
                            const canMark = appointment.status === 'Scheduled' && !blocked;
                            return (
                              <li key={appointment.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold">
                                    {formatTime(appointment.startUtc)}–{formatTime(appointment.endUtc)}{' '}
                                    <Badge tone={meta.tone} className="ml-1 align-middle">
                                      {meta.label}
                                    </Badge>
                                  </p>
                                  <p className="truncate text-sm text-slate-600 dark:text-slate-400">
                                    {appointment.customerName} · {appointment.serviceName}
                                  </p>
                                  {blocked && <p className="text-xs text-slate-500 dark:text-slate-400">{blocked}</p>}
                                </div>
                                {appointment.status === 'Scheduled' && (
                                  <div className="flex shrink-0 gap-2">
                                    <Button size="sm" disabled={!canMark} onClick={() => void mark(appointment, 'Completed')}>
                                      Tamamlandı
                                    </Button>
                                    <Button size="sm" variant="secondary" disabled={!canMark} onClick={() => void mark(appointment, 'NoShow')}>
                                      Gəlmədi
                                    </Button>
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </Card>
                  ))}
                </div>
              </>
            )}
          </AsyncContent>
        )}
      </AsyncContent>
    </div>
  );
}
