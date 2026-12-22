// A fixed locale and zone, so the server and the browser print the same day.
const UTC_DAY = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const CLOCK = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
});

// "3 Oct 2026"
export function formatUtcDay(iso: string): string {
  return UTC_DAY.format(new Date(iso));
}

// "14:20" on this device, in its own locale and zone.
export function formatClockTime(at: number | Date): string {
  return CLOCK.format(at);
}
