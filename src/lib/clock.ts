/**
 * Wall clock time for the Australian offices without `Intl`, whose time zone
 * data takes a phone tens of milliseconds to load at page start.
 */
const zones: Record<string, { hours: number; summer: boolean }> = {
  'Australia/Sydney': { hours: 10, summer: true },
  'Australia/Melbourne': { hours: 10, summer: true },
  'Australia/Brisbane': { hours: 10, summer: false },
  'Australia/Perth': { hours: 8, summer: false },
};

/** First Sunday of a month at 2 am standard time, when daylight saving changes. */
function change(year: number, month: number): number {
  const weekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  return Date.UTC(year, month, 1 + ((7 - weekday) % 7), 2);
}

/** A date whose UTC getters read local time in the given zone. */
export function wall(tz: string, at: Date): Date {
  const zone = zones[tz];
  if (!zone) throw new Error(`Unknown time zone: ${tz}`);
  const standard = at.getTime() + zone.hours * 3_600_000;
  const year = new Date(standard).getUTCFullYear();
  const summer = zone.summer && (standard < change(year, 3) || standard >= change(year, 9));
  return new Date(standard + (summer ? 3_600_000 : 0));
}

const pad = (n: number) => String(n).padStart(2, '0');

/** 19:04:32 */
export function time24(local: Date): string {
  return [local.getUTCHours(), local.getUTCMinutes(), local.getUTCSeconds()].map(pad).join(':');
}

/** 7:04 pm */
export function time12(local: Date): string {
  const hour = local.getUTCHours();
  return `${hour % 12 || 12}:${pad(local.getUTCMinutes())} ${hour < 12 ? 'am' : 'pm'}`;
}
