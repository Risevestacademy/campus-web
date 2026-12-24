// A fixed locale and zone, so the server and the browser print the same day.
const UTC_DAY = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

// "3 Oct 2026". Intl throws on a date it cannot read, which would take the
// whole table down with one bad row, so that row says so instead.
export function formatUtcDay(iso: string): string {
  const date = new Date(iso);

  return Number.isNaN(date.getTime()) ? "Invalid Date" : UTC_DAY.format(date);
}
