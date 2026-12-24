// @vitest-environment node

import { describe, expect, it } from "vitest";

import { formatClockTime } from "./date-format";

describe("formatClockTime", () => {
  // The device locale decides the rest ("09:05", "09:05 am", "09:05 AM").
  it("pads the hour and minute", () => {
    expect(formatClockTime(new Date(2026, 8, 30, 9, 5))).toMatch(/\b09\D05\b/);
  });
});
