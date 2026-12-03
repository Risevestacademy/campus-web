import {
  CALENDAR_DATE_PARAMETER,
  CALENDAR_VIEW_PARAMETER,
  type CalendarLocation,
  DEFAULT_CALENDAR_VIEW,
} from "../schemas/calendar-location.schema";
import { isSameDay, startOfDay } from "./calendar-window";

// The day as the address spells it, in the member's own zone.
export function formatCalendarDate(day: Date): string {
  const month = String(day.getMonth() + 1).padStart(2, "0");
  const date = String(day.getDate()).padStart(2, "0");
  return `${day.getFullYear()}-${month}-${date}`;
}

export function anchorOf(location: CalendarLocation, now: Date): Date {
  return location.anchor === null ? startOfDay(now) : location.anchor;
}

// The query string for a place, leaving out what is the default so that the
// usual address stays bare, and keeping every other parameter as it was (the
// `?calendar=` outcome is taken off by its own notice). A day that is today is
// left out too, so a tab left open overnight keeps following the day it is.
export function searchFor(
  location: CalendarLocation,
  current: URLSearchParams = new URLSearchParams(),
  now: Date = new Date(),
): string {
  const next = new URLSearchParams(current);
  next.delete(CALENDAR_VIEW_PARAMETER);
  next.delete(CALENDAR_DATE_PARAMETER);
  if (location.view !== DEFAULT_CALENDAR_VIEW) {
    next.set(CALENDAR_VIEW_PARAMETER, location.view);
  }
  if (location.anchor !== null && !isSameDay(location.anchor, now)) {
    next.set(CALENDAR_DATE_PARAMETER, formatCalendarDate(location.anchor));
  }
  const search = next.toString();
  return search ? `?${search}` : "";
}
