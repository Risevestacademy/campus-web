// @vitest-environment node

import { describe, expect, it } from "vitest";

import { formatClockTime, formatUtcDay } from "./date-format";

describe("formatUtcDay", () => {
  it("prints the UTC day whatever zone the machine is in", () => {
    expect(formatUtcDay("2026-10-03T23:30:00.000Z")).toBe("3 Oct 2026");
  });
});

describe("formatClockTime", () => {
  // The device locale decides the rest ("09:05", "09:05 am", "09:05 AM").
  it("pads the hour and minute", () => {
    expect(formatClockTime(new Date(2026, 8, 30, 9, 5))).toMatch(/\b09\D05\b/);
  });
});
