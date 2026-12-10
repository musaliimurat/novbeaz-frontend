import { HOUR_MS } from '@/shared/lib/datetime';
import type { Appointment } from '@/shared/types/api';

/** A customer may cancel only while the start is MORE than 2 hours away. The backend enforces the same rule. */
export const CANCELLATION_WINDOW_MS = 2 * HOUR_MS;

export type CancellationCheck = { allowed: true } | { allowed: false; reason: string };

export function checkCancellation(
  appointment: Pick<Appointment, 'status' | 'startUtc'>,
  now: Date = new Date(),
): CancellationCheck {
  if (appointment.status !== 'Scheduled') {
    return { allowed: false, reason: 'Yalnız gözlənilən növbələr ləğv edilə bilər.' };
  }
  const msUntilStart = Date.parse(appointment.startUtc) - now.getTime();
  if (msUntilStart <= CANCELLATION_WINDOW_MS) {
    return { allowed: false, reason: 'Növbəyə 2 saatdan az qaldığı üçün onu ləğv etmək mümkün deyil.' };
  }
  return { allowed: true };
}
