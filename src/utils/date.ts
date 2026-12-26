/**
 * Format relative time elapsed since a timestamp.
 */
export function formatRelativeTime(timestamp: string, baseNowMs?: number): string {
  const now = baseNowMs ?? Date.now();
  const diff = now - new Date(timestamp).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (minutes < 1) return 'Just now';
  if (minutes === 1) return '1 minute ago';
  if (minutes < 60) return `${minutes} minutes ago`;
  if (hours === 1) return '1 hour ago';
  if (hours < 24) return `${hours} hours ago`;
  if (days === 1) return 'Yesterday';
  return `${days} days ago`;
}

/**
 * Get current ISO date string (YYYY-MM-DD)
 */
export function getTodayDateString(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Format timestamp into readable localized date and time string
 */
export function formatDate(timestamp: string): string {
  const d = new Date(timestamp);
  if (isNaN(d.getTime())) return timestamp;
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Generate a unique ID with optional prefix
 */
export function generateUniqueId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

export type TimestampUnit = 'auto' | 's' | 'ms';

/** From 1e11 up, a number is read as milliseconds: in seconds it would be past the year 5000. */
export const isMilliseconds = (time: number, unit: TimestampUnit = 'auto') =>
  unit === 'auto' ? Math.abs(time) >= 1e11 : unit === 'ms';

/** Turns the text of a Unix timestamp into a date. Null when it is not one. */
export function timestampToDate(text: string, unit?: TimestampUnit): Date | null {
  const time = text.trim() ? Number(text) : NaN;
  const date = new Date(isMilliseconds(time, unit) ? time : time * 1000);
  return isNaN(date.getTime()) ? null : date;
}

/** "2026-01-15 09:00:00 GMT-5" */
export function formatInZone(date: Date, timeZone: string): string {
  // Sweden writes dates as 2026-01-15 09:00:00
  const text = date.toLocaleString('sv-SE', { timeZone });
  const zone = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' }).formatToParts(date);
  return `${text} ${zone.find((part) => part.type === 'timeZoneName')?.value}`;
}

/** How far a zone is ahead of UTC at that moment, in ms. */
function zoneOffset(time: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' }).formatToParts(time);
  // "GMT-05:00", or only "GMT". Long ago there were seconds too.
  const name = parts.find((part) => part.type === 'timeZoneName')?.value ?? '';
  const [, sign, hours, minutes, seconds = 0] = /([+-])(\d+):(\d+)(?::(\d+))?/.exec(name) ?? [];
  return hours ? (sign === '-' ? -1 : 1) * (Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds)) * 1000 : 0;
}

/** Reads "2026-01-15T09:00" as the time on a clock in that zone. Null when it is not a date. */
export function zonedToDate(text: string, timeZone: string): Date | null {
  const wanted = Date.parse(`${text}Z`);
  if (isNaN(wanted)) return null;
  // The second look corrects the hours around a change to or from summer time
  return new Date(wanted - zoneOffset(wanted - zoneOffset(wanted, timeZone), timeZone));
}
