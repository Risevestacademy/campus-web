import { describe, expect, it } from "vitest";

import {
  formatCalendarDate,
  parseCalendarLocation,
} from "./calendar-location.schema";

function parse(query: string) {
  return parseCalendarLocation(new URLSearchParams(query));
}

describe("parseCalendarLocation", () => {
  it("opens on this week when the address says nothing", () => {
    expect(parse("")).toEqual({ view: "week", anchor: null });
  });

  it.each(["day", "week", "month"] as const)("reads the %s view", (view) => {
    expect(parse(`view=${view}`).view).toBe(view);
  });

  it("reads the day as a day of the member's own, not a moment", () => {
    const { anchor } = parse("date=2026-10-15");

    expect(anchor).toEqual(new Date(2026, 9, 15));
  });

  it.each([
    "year",
    "WEEK",
    "",
    "week,month",
    "javascript:alert(1)",
    "<script>",
  ])("falls back to the week for the view %j", (view) => {
    expect(parse(`view=${encodeURIComponent(view)}`).view).toBe("week");
  });

  it.each([
    "2026-02-31",
    "2026-13-01",
    "2026-00-10",
    "2026-10-00",
    "1999-12-31",
    "2101-01-01",
    "2026-1-5",
    "26-10-15",
    "today",
    "2026-10-15T10:00",
    "",
    "9".repeat(5000),
  ])("falls back to today for the day %j", (date) => {
    expect(parse(`date=${encodeURIComponent(date)}`).anchor).toBeNull();
  });

  it("uses only the first value when a parameter is repeated", () => {
    expect(
      parse("view=month&view=day&date=2026-10-15&date=2026-11-01"),
    ).toEqual({ view: "month", anchor: new Date(2026, 9, 15) });
  });

  it("reads a leap day", () => {
    expect(parse("date=2028-02-29").anchor).toEqual(new Date(2028, 1, 29));
    expect(parse("date=2026-02-29").anchor).toBeNull();
  });
});

describe("formatCalendarDate", () => {
  it("spells a day as the address does, with its own zeros", () => {
    expect(formatCalendarDate(new Date(2026, 0, 5))).toBe("2026-01-05");
    expect(formatCalendarDate(new Date(2026, 11, 31, 23, 59))).toBe(
      "2026-12-31",
    );
  });
});
