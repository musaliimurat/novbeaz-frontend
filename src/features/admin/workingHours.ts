import { z } from 'zod';
import { parseTime } from '@/shared/lib/datetime';
import type { WorkingDay } from '@/shared/types/api';

/** Monday first, as people in Azerbaijan read a week. Values are .NET DayOfWeek numbers. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

export const DAY_LABELS: Record<number, string> = {
  0: 'Bazar',
  1: 'Bazar ertəsi',
  2: 'Çərşənbə axşamı',
  3: 'Çərşənbə',
  4: 'Cümə axşamı',
  5: 'Cümə',
  6: 'Şənbə',
};

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, { error: 'Vaxtı SS:dd formatında daxil edin.' });

const workingDaySchema = z
  .object({
    dayOfWeek: z.number().int().min(0).max(6),
    isWorkingDay: z.boolean(),
    startTime: time,
    endTime: time,
  })
  .refine((day) => !day.isWorkingDay || parseTime(day.endTime) > parseTime(day.startTime), {
    error: 'Bitmə vaxtı başlama vaxtından sonra olmalıdır.',
    path: ['endTime'],
  });

export const workingHoursSchema = z.object({
  days: z.array(workingDaySchema).length(7),
});

export type WorkingHoursFormValues = z.infer<typeof workingHoursSchema>;

/** Always returns 7 days in WEEK_ORDER, filling missing days as days off. */
export function toOrderedWeek(days: WorkingDay[]): WorkingDay[] {
  return WEEK_ORDER.map((dayOfWeek) => {
    const day = days.find((d) => d.dayOfWeek === dayOfWeek);
    if (!day) return { dayOfWeek, isWorkingDay: false, startTime: '09:00', endTime: '18:00' };
    // Tolerates .NET TimeOnly's default "HH:mm:ss" serialization.
    return { ...day, startTime: day.startTime.slice(0, 5), endTime: day.endTime.slice(0, 5) };
  });
}
