import { describe, expect, it } from "vitest";

import { parseAttendanceClasses } from "../schemas/overview-figures.schema";
import { attendanceOf } from "./overview-api.adapter";

function run(expected: number, percentage: number, cancelled = false) {
  return {
    expected,
    percentage,
    cancelledAt: cancelled ? "2026-10-14T10:00:00.000Z" : null,
  };
}

describe("attendanceOf", () => {
  it("weighs each class by the students expected at it", () => {
    expect(attendanceOf([run(20, 90), run(10, 60)])).toEqual({
      classes: 2,
      percentage: 80,
    });
  });

  it("leaves out a cancelled class and one nobody was expected at", () => {
    expect(attendanceOf([run(10, 70), run(40, 0, true), run(0, 100)])).toEqual({
      classes: 1,
      percentage: 70,
    });
  });

  it("has no figure when there is no class to average", () => {
    expect(attendanceOf([])).toEqual({ classes: 0, percentage: undefined });
  });
});

describe("parseAttendanceClasses", () => {
  it("reads a class whose cancelledAt is left out, as one that was held", () => {
    const classes = parseAttendanceClasses({
      items: [{ expected: 10, percentage: 70 }],
    });

    expect(classes).toEqual([{ expected: 10, percentage: 70 }]);
    expect(attendanceOf(classes ?? [])).toEqual({ classes: 1, percentage: 70 });
  });

  it("reads a class that was cancelled", () => {
    const classes = parseAttendanceClasses({
      items: [
        {
          expected: 10,
          percentage: 0,
          cancelledAt: "2026-10-14T10:00:00.000Z",
        },
      ],
    });

    expect(attendanceOf(classes ?? [])).toEqual({
      classes: 0,
      percentage: undefined,
    });
  });
});
