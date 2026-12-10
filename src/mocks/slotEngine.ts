import { bakuLocalToUtc, MINUTE_MS, parseTime, type DateKey } from '@/shared/lib/datetime';
import type { TimeSlot, WorkingDay } from '@/shared/types/api';

/**
 * Server-side slot rules, implemented here for mock mode and described in docs/api-contract.md
 * so the ASP.NET Core domain layer can implement the same algorithm.
 */

export const SLOT_STEP_MINUTES = 30;

export interface Interval {
  startUtc: string;
  endUtc: string;
}

/** Half-open intervals [start, end): touching intervals do not overlap. */
export function overlaps(a: Interval, b: Interval): boolean {
  return Date.parse(a.startUtc) < Date.parse(b.endUtc) && Date.parse(b.startUtc) < Date.parse(a.endUtc);
}

interface GenerateSlotsInput {
  date: DateKey;
  workingDay: WorkingDay | undefined;
  durationMinutes: number;
  /** Non-cancelled appointments of the master on that day. */
  busy: Interval[];
  now: Date;
  stepMinutes?: number;
}

export function generateSlots({
  date,
  workingDay,
  durationMinutes,
  busy,
  now,
  stepMinutes = SLOT_STEP_MINUTES,
}: GenerateSlotsInput): TimeSlot[] {
  if (!workingDay?.isWorkingDay || durationMinutes <= 0) return [];

  const open = parseTime(workingDay.startTime);
  const close = parseTime(workingDay.endTime);
  const slots: TimeSlot[] = [];

  for (let minute = open; minute + durationMinutes <= close; minute += stepMinutes) {
    const start = bakuLocalToUtc(date, minute);
    if (start.getTime() <= now.getTime()) continue;

    const slot: TimeSlot = {
      startUtc: start.toISOString(),
      endUtc: new Date(start.getTime() + durationMinutes * MINUTE_MS).toISOString(),
    };
    if (!busy.some((interval) => overlaps(slot, interval))) slots.push(slot);
  }
  return slots;
}
