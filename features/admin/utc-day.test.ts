// @vitest-environment node

import { describe, expect, it } from "vitest";

import { formatUtcDay } from "./utc-day";

describe("formatUtcDay", () => {
  it("prints the UTC day whatever zone the machine is in", () => {
    expect(formatUtcDay("2026-10-03T23:30:00.000Z")).toBe("3 Oct 2026");
  });

  it.each(["", "not a date", "2026-13-45"])(
    "says %j is not a date and does not throw",
    (value) => {
      expect(formatUtcDay(value)).toBe("Invalid Date");
    },
  );
});
