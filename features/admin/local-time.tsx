"use client";

import { useSyncExternalStore } from "react";

function subscribe(): () => void {
  return () => {};
}

// Text in the viewer's own zone once the browser has it. The server has no
// zone to go by, so until then it prints UTC, and says so when `suffix` is set.
function useLocalText(local: () => string, utc: () => string, suffix = "") {
  return useSyncExternalStore(subscribe, local, () => `${utc()}${suffix}`);
}

function format(
  iso: string,
  options: Intl.DateTimeFormatOptions,
  timeZone: string | undefined,
): string {
  return new Intl.DateTimeFormat("en-GB", { ...options, timeZone }).format(
    new Date(iso),
  );
}

const DATE_TIME: Intl.DateTimeFormatOptions = {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
};
const DAY: Intl.DateTimeFormatOptions = {
  weekday: "short",
  day: "numeric",
  month: "short",
};
const HOURS: Intl.DateTimeFormatOptions = {
  hour: "2-digit",
  minute: "2-digit",
};

export function LocalDateTime({ iso }: { iso: string }) {
  const text = useLocalText(
    () => format(iso, DATE_TIME, undefined),
    () => format(iso, DATE_TIME, "UTC"),
    " UTC",
  );

  return <time dateTime={iso}>{text}</time>;
}

// The day and then the hours of a class, one above the other.
export function LocalClassTime({
  startsAt,
  endsAt,
}: {
  startsAt: string;
  endsAt: string;
}) {
  const hours = (timeZone: string | undefined) =>
    `${format(startsAt, HOURS, timeZone)} – ${format(endsAt, HOURS, timeZone)}`;
  const day = useLocalText(
    () => format(startsAt, DAY, undefined),
    () => format(startsAt, DAY, "UTC"),
  );
  const time = useLocalText(
    () => hours(undefined),
    () => hours("UTC"),
    " UTC",
  );

  return (
    <time dateTime={startsAt}>
      {day}
      <span className="text-foreground-secondary block text-sm">{time}</span>
    </time>
  );
}
