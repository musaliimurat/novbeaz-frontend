import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { AppointmentCard } from '@/features/appointments/AppointmentCard';
import { useCancelAppointmentMutation, useGetMyAppointmentsQuery } from '@/features/appointments/appointmentsApi';
import { checkCancellation } from '@/features/appointments/lib/cancellation';
import { getErrorMessage } from '@/shared/api/errors';
import { formatDateTime } from '@/shared/lib/datetime';
import { useNow } from '@/shared/lib/useNow';
import type { Appointment } from '@/shared/types/api';
import { AsyncContent, Button, buttonClasses, ChoiceChip, EmptyState, Modal, PageHeader, SkeletonCards, useToast } from '@/shared/ui';

type Tab = 'upcoming' | 'past';

function splitAppointments(appointments: Appointment[], now: Date) {
  const isUpcoming = (a: Appointment) => a.status === 'Scheduled' && Date.parse(a.endUtc) > now.getTime();
  const byStart = (a: Appointment, b: Appointment) => Date.parse(a.startUtc) - Date.parse(b.startUtc);
  return {
    upcoming: appointments.filter(isUpcoming).sort(byStart),
    past: appointments.filter((a) => !isUpcoming(a)).sort((a, b) => byStart(b, a)),
  };
}

export default function MyAppointmentsPage() {
  const now = useNow(15_000);
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('upcoming');
  const [toCancel, setToCancel] = useState<Appointment | null>(null);
  const appointmentsQuery = useGetMyAppointmentsQuery();
  const [cancelAppointment, { isLoading: isCancelling }] = useCancelAppointmentMutation();

  const groups = useMemo(() => splitAppointments(appointmentsQuery.data ?? [], now), [appointmentsQuery.data, now]);

  async function confirmCancel() {
    if (!toCancel) return;
    const check = checkCancellation(toCancel, new Date());
    if (!check.allowed) {
      toast.error(check.reason);
      setToCancel(null);
      return;
    }
    try {
      await cancelAppointment(toCancel.id).unwrap();
      toast.success('Növbə ləğv edildi.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setToCancel(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Mənim növbələrim"
        actions={
          <Link to="/services" className={buttonClasses({ size: 'sm' })}>
            Yeni növbə
          </Link>
        }
      />

      <div role="group" aria-label="Növbə siyahısı" className="mb-5 flex gap-2">
        <ChoiceChip selected={tab === 'upcoming'} onClick={() => setTab('upcoming')}>
          Gələcək ({groups.upcoming.length})
        </ChoiceChip>
        <ChoiceChip selected={tab === 'past'} onClick={() => setTab('past')}>
          Keçmiş ({groups.past.length})
        </ChoiceChip>
      </div>

      <AsyncContent query={appointmentsQuery} loading={<SkeletonCards count={3} className="space-y-3" />}>
        {() => {
          const items = groups[tab];
          if (items.length === 0) {
            return tab === 'upcoming' ? (
              <EmptyState
                title="Gələcək növbəniz yoxdur"
                description="Xidmət seçin və sizə uyğun vaxtda növbə alın."
                action={
                  <Link to="/services" className={buttonClasses({ size: 'sm' })}>
                    Xidmətlərə bax
                  </Link>
                }
              />
            ) : (
              <EmptyState title="Keçmiş növbə yoxdur" description="Tamamlanmış və ləğv edilmiş növbələr burada görünəcək." />
            );
          }
          return (
            <div className="space-y-3">
              {items.map((appointment) => (
                <AppointmentCard key={appointment.id} appointment={appointment} now={now} onCancel={setToCancel} />
              ))}
            </div>
          );
        }}
      </AsyncContent>

      <Modal
        open={toCancel !== null}
        title="Növbəni ləğv etmək istəyirsiniz?"
        onClose={() => setToCancel(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setToCancel(null)}>
              İmtina
            </Button>
            <Button variant="danger" isLoading={isCancelling} onClick={() => void confirmCancel()}>
              Bəli, ləğv et
            </Button>
          </>
        }
      >
        {toCancel && (
          <p>
            <strong>{toCancel.serviceName}</strong> — {toCancel.masterName}, {formatDateTime(toCancel.startUtc)}. Bu əməliyyatı geri
            qaytarmaq olmaz.
          </p>
        )}
      </Modal>
    </>
  );
}
