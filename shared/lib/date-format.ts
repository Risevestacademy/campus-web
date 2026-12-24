const CLOCK = new Intl.DateTimeFormat(undefined, {
  hour: "2-digit",
  minute: "2-digit",
});

// "14:20" on this device, in its own locale and zone.
export function formatClockTime(at: number | Date): string {
  return CLOCK.format(at);
}
