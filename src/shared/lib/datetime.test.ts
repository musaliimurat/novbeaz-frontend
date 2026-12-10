import { describe, expect, it } from 'vitest';
import { addDays, bakuLocalToUtc, dayOfWeek, formatLongDate, formatTime, parseTime, toDateKey } from './datetime';

describe('datetime (Asia/Baku, UTC+4)', () => {
  it('converts Baku wall-clock time to UTC', () => {
    expect(bakuLocalToUtc('2026-12-10', parseTime('09:30')).toISOString()).toBe('2026-12-10T05:30:00.000Z');
  });

  it('uses the Baku calendar date, not the UTC one', () => {
    // 21:30 UTC on the 10th is already 01:30 on the 11th in Baku.
    expect(toDateKey('2026-12-10T21:30:00.000Z')).toBe('2026-12-11');
  });

  it('adds days across month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('returns .NET-style day of week (0 = Sunday)', () => {
    expect(dayOfWeek('2026-12-13')).toBe(0);
    expect(dayOfWeek('2026-12-14')).toBe(1);
  });

  it('formats in Azerbaijani regardless of browser locale data', () => {
    expect(formatLongDate('2026-12-10T21:30:00.000Z')).toBe('11 dekabr, cümə');
    expect(formatTime('2026-12-10T21:30:00.000Z')).toBe('01:30');
  });

  it('rejects invalid times', () => {
    expect(() => parseTime('24:00')).toThrow();
  });
});
