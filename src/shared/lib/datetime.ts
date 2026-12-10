/**
 * Date helpers. The API speaks UTC; the UI shows Asia/Baku time.
 * Azerbaijan has used a fixed UTC+4 offset with no daylight saving time since 2016,
 * so converting a Baku wall-clock time to UTC is a constant shift.
 */

export const APP_TIME_ZONE = 'Asia/Baku';
const BAKU_OFFSET_MINUTES = 4 * 60;
export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;

/** A calendar date in Asia/Baku, formatted "YYYY-MM-DD". */
export type DateKey = string;

function parseDateKey(key: DateKey): [number, number, number] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
  if (!match) throw new Error(`Invalid date key: ${key}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

/** "HH:mm" -> minutes since midnight. */
export function parseTime(time: string): number {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) throw new Error(`Invalid time: ${time}`);
  return Number(match[1]) * 60 + Number(match[2]);
}

/** Minutes since midnight -> "HH:mm". */
export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Baku wall-clock date + minutes since midnight -> UTC instant. */
export function bakuLocalToUtc(key: DateKey, minutesOfDay: number): Date {
  const [y, m, d] = parseDateKey(key);
  return new Date(Date.UTC(y, m - 1, d, 0, minutesOfDay) - BAKU_OFFSET_MINUTES * MINUTE_MS);
}

function shiftToBaku(value: Date | string): Date {
  return new Date(new Date(value).getTime() + BAKU_OFFSET_MINUTES * MINUTE_MS);
}

/** UTC instant -> Baku calendar date. */
export function toDateKey(value: Date | string): DateKey {
  return shiftToBaku(value).toISOString().slice(0, 10);
}

export function todayKey(now: Date = new Date()): DateKey {
  return toDateKey(now);
}

export function addDays(key: DateKey, days: number): DateKey {
  const [y, m, d] = parseDateKey(key);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/** 0 = Sunday ... 6 = Saturday (same as .NET DayOfWeek). */
export function dayOfWeek(key: DateKey): number {
  const [y, m, d] = parseDateKey(key);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

// Names are explicit instead of Intl 'az-AZ': many browsers ship without Azerbaijani locale data
// and silently fall back to output like "M12 11, Fri".
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avqust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'];
const MONTHS_SHORT = ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avq', 'sen', 'okt', 'noy', 'dek'];
const WEEKDAYS = ['bazar', 'bazar ertəsi', 'çərşənbə axşamı', 'çərşənbə', 'cümə axşamı', 'cümə', 'şənbə'];
const WEEKDAYS_SHORT = ['B.', 'B.e.', 'Ç.a.', 'Ç.', 'C.a.', 'C.', 'Ş.'];

export function formatTime(value: Date | string): string {
  const baku = shiftToBaku(value);
  return minutesToTime(baku.getUTCHours() * 60 + baku.getUTCMinutes());
}

export function formatLongDate(value: Date | string): string {
  const baku = shiftToBaku(value);
  return `${baku.getUTCDate()} ${MONTHS[baku.getUTCMonth()]}, ${WEEKDAYS[baku.getUTCDay()]}`;
}

function formatShortDate(value: Date | string): string {
  const baku = shiftToBaku(value);
  return `${WEEKDAYS_SHORT[baku.getUTCDay()]} ${baku.getUTCDate()} ${MONTHS_SHORT[baku.getUTCMonth()]}`;
}

export function formatDateTime(value: Date | string): string {
  return `${formatLongDate(value)}, ${formatTime(value)}`;
}

/** Formats a Baku calendar date (noon is used so the date never shifts). */
export function formatDateKey(key: DateKey, variant: 'short' | 'long' = 'long'): string {
  const instant = bakuLocalToUtc(key, 12 * 60);
  return variant === 'short' ? formatShortDate(instant) : formatLongDate(instant);
}

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h} saat ${m} dəq`;
  if (h) return `${h} saat`;
  return `${m} dəq`;
}
