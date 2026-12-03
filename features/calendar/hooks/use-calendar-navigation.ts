import type { Route } from "next";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { calendarHref } from "@/core/navigation";

import {
  type CalendarLocation,
  DEFAULT_CALENDAR_LOCATION,
  parseCalendarLocation,
} from "../schemas/calendar-location.schema";
import { anchorOf, searchFor } from "../services/calendar-location";
import {
  type CalendarView,
  startOfDay,
  stepAnchor,
} from "../services/calendar-window";

export type CalendarNavigation = Readonly<{
  // Whether the member is on the calendar page, where the address is the
  // calendar's place. Elsewhere the panel shows this week.
  onCalendarPage: boolean;
  location: CalendarLocation;
  setView: (view: CalendarView) => void;
  showDay: (day: Date) => void;
  openDay: (day: Date) => void;
  showToday: () => void;
  // Moves the grid a month on the calendar page, and returns the month to show.
  turnMonth: (month: Date, direction: 1 | -1) => Date;
  step: (direction: 1 | -1, now: Date) => void;
}>;

// The day and the view live in the address (`?view=month&date=2026-10-01`), so
// a reload or a shared link opens the same place. On the calendar page a change
// replaces the address in place, so it costs no request and the back button
// still leaves the page. From the panel on another page, choosing a day goes to
// the calendar page on that day.
export function useCalendarNavigation(cohortId: string): CalendarNavigation {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const page = calendarHref(cohortId);
  const onCalendarPage = pathname === page;
  const location = onCalendarPage
    ? parseCalendarLocation(params)
    : DEFAULT_CALENDAR_LOCATION;

  function go(next: CalendarLocation) {
    if (onCalendarPage) {
      const search = searchFor(next, new URLSearchParams(params));
      window.history.replaceState(null, "", `${page}${search}`);
    } else {
      router.push(`${page}${searchFor(next)}` as Route);
    }
  }

  return {
    onCalendarPage,
    location,
    setView: (view) => go({ ...location, view }),
    showDay: (day) => go({ ...location, anchor: startOfDay(day) }),
    openDay: (day) => go({ view: "day", anchor: startOfDay(day) }),
    showToday: () => go({ ...location, anchor: null }),
    turnMonth: (month, direction) => {
      const next = stepAnchor("month", month, direction);
      if (onCalendarPage) go({ ...location, anchor: startOfDay(next) });
      return next;
    },
    step: (direction, now) =>
      go({
        ...location,
        anchor: stepAnchor(location.view, anchorOf(location, now), direction),
      }),
  };
}
