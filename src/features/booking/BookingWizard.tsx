import { skipToken } from '@reduxjs/toolkit/query/react';
import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router';
import { MasterAvatar, ServiceMeta } from '@/features/services/components';
import { getErrorMessage } from '@/shared/api/errors';
import { BOOKING_HORIZON_DAYS } from '@/shared/config/env';
import { addDays, formatDateKey, formatDuration, formatTime, toDateKey, todayKey, type DateKey } from '@/shared/lib/datetime';
import { cn, formatPrice } from '@/shared/lib/format';
import type { Master, Service, TimeSlot } from '@/shared/types/api';
import { AsyncContent, Button, Card, ChoiceChip, EmptyState, Skeleton, useToast } from '@/shared/ui';
import { useCreateAppointmentMutation, useGetAvailableSlotsQuery } from './bookingApi';

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  const headingId = `booking-step-${number}`;
  return (
    <section aria-labelledby={headingId} className="space-y-3">
      <h2 id={headingId} className="flex items-center gap-2 text-base font-semibold">
        <span aria-hidden="true" className="inline-flex size-6 items-center justify-center rounded-full bg-brand-600 text-xs text-white">
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function SlotGridSkeleton() {
  return (
    <div role="status" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      <span className="sr-only">Boş vaxtlar yüklənir…</span>
      {Array.from({ length: 10 }, (_, i) => (
        <Skeleton key={i} className="h-10 rounded-xl" />
      ))}
    </div>
  );
}

interface BookingWizardProps {
  service: Service;
  masters: Master[];
  initialMasterId: string | null;
}

/** Master -> date -> free slot -> confirm. Selection is local UI state; slots come from the API. */
export function BookingWizard({ service, masters, initialMasterId }: BookingWizardProps) {
  const navigate = useNavigate();
  const toast = useToast();
  const today = todayKey();
  const dates = useMemo(() => Array.from({ length: BOOKING_HORIZON_DAYS }, (_, i) => addDays(today, i)), [today]);

  const [masterId, setMasterId] = useState<string | null>(() => {
    if (initialMasterId && masters.some((m) => m.id === initialMasterId)) return initialMasterId;
    return masters.length === 1 ? (masters[0]?.id ?? null) : null;
  });
  const [date, setDate] = useState<DateKey>(today);
  const [slot, setSlot] = useState<TimeSlot | null>(null);

  const slotsQuery = useGetAvailableSlotsQuery(masterId ? { masterId, serviceId: service.id, date } : skipToken, {
    refetchOnFocus: true,
  });
  const [createAppointment, { isLoading: isBooking }] = useCreateAppointmentMutation();
  const master = masters.find((m) => m.id === masterId) ?? null;

  const chooseMaster = (id: string) => {
    setMasterId(id);
    setSlot(null);
  };
  const chooseDate = (key: DateKey) => {
    setDate(key);
    setSlot(null);
  };

  async function confirm() {
    // Guard: the chosen slot must belong to the date shown in the summary.
    if (!master || !slot || toDateKey(slot.startUtc) !== date) return;
    try {
      await createAppointment({ serviceId: service.id, masterId: master.id, startUtc: slot.startUtc }).unwrap();
      toast.success('Növbəniz təsdiqləndi.');
      navigate('/my-appointments');
    } catch (error) {
      toast.error(getErrorMessage(error));
      setSlot(null);
    }
  }

  return (
    // minmax(0,1fr) stops the horizontally scrolling date row from widening the column on phones.
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
      <div className="space-y-8">
        <Step number={1} title="Mütəxəssis seçin">
          <div role="group" aria-label="Mütəxəssislər" className="grid gap-3 sm:grid-cols-2">
            {masters.map((m) => {
              const selected = m.id === masterId;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => chooseMaster(m.id)}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors',
                    selected
                      ? 'border-brand-600 bg-brand-50 ring-1 ring-brand-600 dark:bg-brand-900/30'
                      : 'border-slate-200 bg-white hover:border-brand-400 dark:border-slate-700 dark:bg-slate-900',
                  )}
                >
                  <MasterAvatar master={m} size="sm" />
                  <span>
                    <span className="block font-medium">{m.fullName}</span>
                    <span className="block text-sm text-slate-500 dark:text-slate-400">{m.title}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </Step>

        <Step number={2} title="Tarix seçin">
          <div role="group" aria-label="Tarixlər" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            {dates.map((key) => (
              <ChoiceChip key={key} selected={key === date} onClick={() => chooseDate(key)} className="shrink-0 rounded-xl">
                {key === today ? 'Bu gün' : formatDateKey(key, 'short')}
              </ChoiceChip>
            ))}
          </div>
        </Step>

        <Step number={3} title="Saat seçin">
          {!masterId ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">Boş vaxtları görmək üçün əvvəlcə mütəxəssis seçin.</p>
          ) : (
            <AsyncContent
              query={slotsQuery}
              loading={<SlotGridSkeleton />}
              isEmpty={(slots) => slots.length === 0}
              empty={
                <EmptyState
                  title="Boş vaxt yoxdur"
                  description={`${formatDateKey(date)} tarixində ${master?.fullName ?? 'mütəxəssis'} üçün boş vaxt qalmayıb. Başqa tarix seçin.`}
                />
              }
            >
              {(slots) => (
                <div role="group" aria-label="Boş vaxtlar" className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {slots.map((s) => (
                    <ChoiceChip
                      key={s.startUtc}
                      selected={slot?.startUtc === s.startUtc}
                      onClick={() => setSlot(s)}
                      className="rounded-xl py-2"
                    >
                      {formatTime(s.startUtc)}
                    </ChoiceChip>
                  ))}
                </div>
              )}
            </AsyncContent>
          )}
        </Step>
      </div>

      <aside aria-label="Növbənin xülasəsi" className="lg:sticky lg:top-24">
        <Card className="space-y-4">
          <h2 className="text-base font-semibold">Təsdiq</h2>
          <dl className="space-y-2 text-sm">
            <SummaryRow label="Xidmət" value={service.name} />
            <SummaryRow label="Mütəxəssis" value={master?.fullName} />
            <SummaryRow label="Tarix" value={formatDateKey(date)} />
            <SummaryRow label="Saat" value={slot ? `${formatTime(slot.startUtc)} – ${formatTime(slot.endUtc)}` : undefined} />
            <SummaryRow label="Müddət" value={formatDuration(service.durationMinutes)} />
          </dl>
          <div className="flex items-center justify-between border-t border-slate-200 pt-3 dark:border-slate-800">
            <span className="text-sm text-slate-600 dark:text-slate-400">Qiymət</span>
            <span className="text-lg font-bold">{formatPrice(service.price)}</span>
          </div>
          <Button fullWidth size="lg" disabled={!master || !slot} isLoading={isBooking} onClick={() => void confirm()}>
            Növbəni təsdiqlə
          </Button>
          {(!master || !slot) && (
            <p className="text-center text-xs text-slate-500 dark:text-slate-400">Təsdiq üçün mütəxəssis və saat seçin.</p>
          )}
        </Card>
        <ServiceMeta service={service} className="mt-3 justify-center lg:hidden" />
      </aside>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string | undefined }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="text-right font-medium">{value ?? '—'}</dd>
    </div>
  );
}
