export interface OverviewWeek {
  from: Date;
  to: Date;
  // "This week · 28 Sep – 4 Oct"
  label: string;
}

const DAY_OF_MONTH = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
});

// The week the overview is about: Monday to Sunday, in the zone of whoever
// asks, which for the page is the server's.
export function weekOf(now: Date): OverviewWeek {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  from.setDate(from.getDate() - ((from.getDay() + 6) % 7));
  const to = new Date(from);
  to.setDate(to.getDate() + 7);
  const last = new Date(to);
  last.setDate(last.getDate() - 1);

  return {
    from,
    to,
    label: `This week · ${DAY_OF_MONTH.format(from)} – ${DAY_OF_MONTH.format(last)}`,
  };
}
