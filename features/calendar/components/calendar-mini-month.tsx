"use client";

import { CaretLeftIcon } from "@phosphor-icons/react/dist/ssr/CaretLeft";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { cn } from "cn";
import { useState } from "react";

import { Button } from "@/shared/ui/button";

import type { CalendarNavigation } from "../hooks/use-calendar-navigation";
import {
  formatDayLong,
  formatMonthYear,
  formatWeekday,
} from "../services/calendar-labels";
import {
  type CalendarRange,
  daysOf,
  isSameDay,
  rangeOf,
  stepAnchor,
} from "../services/calendar-window";

// A small month beside the grid. Pressing a day moves the grid to it, and the
// arrows move a month; the day, week or month the grid shows is tinted. Off the
// calendar page the arrows only turn this month's page, since there is no grid
// to move, and pressing a day goes to the calendar on that day.
export function CalendarMiniMonth({
  anchor,
  visible,
  now,
  navigation,
}: Readonly<{
  anchor: Date;
  visible: CalendarRange;
  now: Date;
  navigation: CalendarNavigation;
}>) {
  // The month on show follows the day the grid is on, until the arrows turn it.
  const [shown, setShown] = useState({ anchor, month: anchor });
  const month =
    shown.anchor.getTime() === anchor.getTime() ? shown.month : anchor;
  const days = daysOf(rangeOf("month", month));

  function turn(direction: 1 | -1) {
    const next = stepAnchor("month", month, direction);
    if (navigation.onCalendarPage) navigation.showDay(next);
    else setShown({ anchor, month: next });
  }
  // The month grid also shows days of the months either side. Only the month's
  // own days are tinted.
  const monthShown = daysOf(visible).length > 7;

  return (
    <section aria-label="Month" className="grid gap-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{formatMonthYear(month)}</h3>
        <div className="flex">
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Previous month"
            onClick={() => turn(-1)}
          >
            <CaretLeftIcon aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Next month"
            onClick={() => turn(1)}
          >
            <CaretRightIcon aria-hidden />
          </Button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-y-0.5 text-center text-xs">
        {days.slice(0, 7).map((day) => (
          <span
            key={day.getTime()}
            aria-hidden
            className="text-foreground-secondary py-1"
          >
            {formatWeekday(day).slice(0, 2)}
          </span>
        ))}
        {days.map((day) => {
          const today = isSameDay(day, now);
          const shown =
            day >= visible.start &&
            day < visible.end &&
            (!monthShown || day.getMonth() === anchor.getMonth());
          return (
            <button
              key={day.getTime()}
              type="button"
              aria-label={`${formatDayLong(day)} ${day.getFullYear()}`}
              aria-current={today ? "date" : undefined}
              aria-pressed={isSameDay(day, anchor)}
              onClick={() => navigation.showDay(day)}
              className={cn(
                "focus-visible:ring-ring grid h-8 cursor-pointer place-items-center text-xs outline-none focus-visible:ring-2",
                shown && "bg-shell-hover rounded-full",
                day.getMonth() !== month.getMonth() &&
                  "text-foreground-secondary",
                today && "text-primary dark:text-cobalt-300 font-bold",
                isSameDay(day, anchor) &&
                  "bg-primary text-primary-foreground dark:text-primary-foreground rounded-full",
              )}
            >
              {day.getDate()}
            </button>
          );
        })}
      </div>
    </section>
  );
}
