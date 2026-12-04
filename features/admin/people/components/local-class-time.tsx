"use client";

import { useSyncExternalStore } from "react";

function subscribe(): () => void {
  return () => {};
}

function day(iso: string, timeZone: string | undefined): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone,
  }).format(new Date(iso));
}

function hours(iso: string, timeZone: string | undefined): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso));
}

function text(startsAt: string, endsAt: string, timeZone?: string): string {
  return `${day(startsAt, timeZone)}|${hours(startsAt, timeZone)} – ${hours(endsAt, timeZone)}`;
}

// The day and the hours of a class in the viewer's own zone, and in UTC on the
// server so the two renderings agree until the browser takes over.
export function LocalClassTime({
  startsAt,
  endsAt,
}: {
  startsAt: string;
  endsAt: string;
}) {
  const value = useSyncExternalStore(
    subscribe,
    () => text(startsAt, endsAt),
    () => text(startsAt, endsAt, "UTC"),
  );
  const [date, time] = value.split("|");

  return (
    <time dateTime={startsAt}>
      {date}
      <span className="text-foreground-secondary block text-sm">{time}</span>
    </time>
  );
}
