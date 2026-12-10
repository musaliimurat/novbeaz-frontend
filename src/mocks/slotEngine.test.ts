import { describe, expect, it } from 'vitest';
import { generateSlots, overlaps } from './slotEngine';

const workingDay = { dayOfWeek: 3, isWorkingDay: true, startTime: '10:00', endTime: '12:00' };
// 2026-12-09 is a Wednesday. 10:00 Baku = 06:00 UTC.
const date = '2026-12-09';
const longAgo = new Date('2026-01-01T00:00:00Z');

describe('overlaps', () => {
  it('treats touching intervals as not overlapping', () => {
    expect(
      overlaps(
        { startUtc: '2026-12-09T06:00:00.000Z', endUtc: '2026-12-09T07:00:00.000Z' },
        { startUtc: '2026-12-09T07:00:00.000Z', endUtc: '2026-12-09T08:00:00.000Z' },
      ),
    ).toBe(false);
  });

  it('detects a partial overlap', () => {
    expect(
      overlaps(
        { startUtc: '2026-12-09T06:00:00.000Z', endUtc: '2026-12-09T07:00:00.000Z' },
        { startUtc: '2026-12-09T06:30:00.000Z', endUtc: '2026-12-09T07:30:00.000Z' },
      ),
    ).toBe(true);
  });
});

describe('generateSlots', () => {
  it('returns slots on a 30-minute grid that fit inside working hours (UTC)', () => {
    const slots = generateSlots({ date, workingDay, durationMinutes: 60, busy: [], now: longAgo });
    expect(slots.map((s) => s.startUtc)).toEqual([
      '2026-12-09T06:00:00.000Z',
      '2026-12-09T06:30:00.000Z',
      '2026-12-09T07:00:00.000Z',
    ]);
    expect(slots[2]?.endUtc).toBe('2026-12-09T08:00:00.000Z');
  });

  it('never returns a slot that overlaps a busy appointment', () => {
    const busy = [{ startUtc: '2026-12-09T06:30:00.000Z', endUtc: '2026-12-09T07:00:00.000Z' }];
    const slots = generateSlots({ date, workingDay, durationMinutes: 60, busy, now: longAgo });
    expect(slots.map((s) => s.startUtc)).toEqual(['2026-12-09T07:00:00.000Z']);
    for (const slot of slots) expect(busy.some((b) => overlaps(slot, b))).toBe(false);
  });

  it('skips slots in the past', () => {
    const now = new Date('2026-12-09T06:15:00.000Z');
    const slots = generateSlots({ date, workingDay, durationMinutes: 30, busy: [], now });
    expect(slots[0]?.startUtc).toBe('2026-12-09T06:30:00.000Z');
  });

  it('returns nothing on a day off', () => {
    const slots = generateSlots({ date, workingDay: { ...workingDay, isWorkingDay: false }, durationMinutes: 30, busy: [], now: longAgo });
    expect(slots).toEqual([]);
  });
});
