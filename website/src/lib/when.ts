const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;

/** "3 hours ago". How long a dog has been gone matters more than the date. */
export function ago(date: Date, now = new Date()): string {
  const passed = Math.max(0, now.getTime() - date.getTime());
  if (passed < 2 * MINUTE) return 'just now';
  if (passed < HOUR) return `${count(Math.floor(passed / MINUTE), 'minute')} ago`;
  if (passed < DAY) return `${count(Math.floor(passed / HOUR), 'hour')} ago`;
  return `${count(Math.floor(passed / DAY), 'day')} ago`;
}

/** "Tue, Dec 22, 2:14 PM" on the clock of whoever wrote it, wherever this is read. */
export function clock(date: Date, utcOffset: number): string {
  return new Date(date.getTime() + utcOffset * MINUTE).toLocaleString('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** The value a datetime-local input wants for this moment. */
export function localInput(date: Date, utcOffset: number): string {
  return new Date(date.getTime() + utcOffset * MINUTE).toISOString().slice(0, 16);
}

export function miles(value: number): string {
  if (value < 0.1) return 'right here';
  return `${value < 10 ? value.toFixed(1) : Math.round(value)} mi away`;
}
