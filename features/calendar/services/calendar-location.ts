import {
  CALENDAR_DATE_PARAMETER,
  CALENDAR_VIEW_PARAMETER,
  type CalendarLocation,
  DEFAULT_CALENDAR_VIEW,
  formatCalendarDate,
} from "../schemas/calendar-location.schema";
import { startOfDay } from "./calendar-window";

export function anchorOf(location: CalendarLocation, now: Date): Date {
  return location.anchor === null ? startOfDay(now) : location.anchor;
}

// The query string for a place, leaving out what is the default so that the
// usual address stays bare, and keeping every other parameter as it was (the
// `?calendar=` outcome is taken off by its own notice).
export function searchFor(
  location: CalendarLocation,
  current: URLSearchParams = new URLSearchParams(),
): string {
  const next = new URLSearchParams(current);
  next.delete(CALENDAR_VIEW_PARAMETER);
  next.delete(CALENDAR_DATE_PARAMETER);
  if (location.view !== DEFAULT_CALENDAR_VIEW) {
    next.set(CALENDAR_VIEW_PARAMETER, location.view);
  }
  if (location.anchor !== null) {
    next.set(CALENDAR_DATE_PARAMETER, formatCalendarDate(location.anchor));
  }
  const search = next.toString();
  return search ? `?${search}` : "";
}
