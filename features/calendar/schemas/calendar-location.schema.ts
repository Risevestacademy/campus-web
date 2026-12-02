import { z } from "zod";

import type { CalendarView } from "../services/calendar-window";

export const CALENDAR_VIEW_PARAMETER = "view";
export const CALENDAR_DATE_PARAMETER = "date";

// Where the calendar is looking, as the address says it: the view and the day
// it is built around. A null day is today, so a page left open overnight and
// then reset still lands on the day it is.
export type CalendarLocation = Readonly<{
  view: CalendarView;
  anchor: Date | null;
}>;

export const DEFAULT_CALENDAR_VIEW: CalendarView = "week";

const viewSchema = z.enum(["day", "week", "month"]);
const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const FIRST_YEAR = 2000;
const LAST_YEAR = 2100;

function parseDay(value: string | null): Date | null {
  const text = dateSchema.safeParse(value);
  if (!text.success) return null;

  const [year = 0, month = 0, day = 0] = text.data.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  // `new Date` rolls 31 February over into March, so it is checked back.
  const real =
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day;
  return real && year >= FIRST_YEAR && year <= LAST_YEAR ? date : null;
}

// What the address names. Anything it gets wrong is the default, never an
// error: the address is the member's to edit, and a bad one still opens a page.
export function parseCalendarLocation(params: {
  get(name: string): string | null;
}): CalendarLocation {
  const view = viewSchema.safeParse(params.get(CALENDAR_VIEW_PARAMETER));
  return {
    view: view.success ? view.data : DEFAULT_CALENDAR_VIEW,
    anchor: parseDay(params.get(CALENDAR_DATE_PARAMETER)),
  };
}

// The day as the address spells it, in the member's own zone.
export function formatCalendarDate(day: Date): string {
  const month = String(day.getMonth() + 1).padStart(2, "0");
  const date = String(day.getDate()).padStart(2, "0");
  return `${day.getFullYear()}-${month}-${date}`;
}
