import { describe, expect, it } from 'vitest';
import { HOUR_MS, MINUTE_MS } from '@/shared/lib/datetime';
import { checkCancellation } from './cancellation';

const now = new Date('2026-12-10T08:00:00.000Z');
const startIn = (ms: number) => new Date(now.getTime() + ms).toISOString();

describe('checkCancellation', () => {
  it('allows cancelling when the start is more than 2 hours away', () => {
    expect(checkCancellation({ status: 'Scheduled', startUtc: startIn(2 * HOUR_MS + MINUTE_MS) }, now)).toEqual({ allowed: true });
  });

  it('refuses at exactly 2 hours', () => {
    expect(checkCancellation({ status: 'Scheduled', startUtc: startIn(2 * HOUR_MS) }, now).allowed).toBe(false);
  });

  it('refuses when less than 2 hours remain, with a reason', () => {
    const result = checkCancellation({ status: 'Scheduled', startUtc: startIn(HOUR_MS) }, now);
    expect(result.allowed).toBe(false);
    if (!result.allowed) expect(result.reason).toMatch(/2 saat/);
  });

  it('refuses appointments that are not scheduled', () => {
    expect(checkCancellation({ status: 'Cancelled', startUtc: startIn(5 * HOUR_MS) }, now).allowed).toBe(false);
  });
});
